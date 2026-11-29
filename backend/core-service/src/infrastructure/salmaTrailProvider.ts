import { config } from "../config";
import { DomainError } from "../domain/errors";
import type { Trail, TrailProvider, TrailQuery } from "../domain/trail";
import type { LatLng } from "../domain/walk";

const TIMEOUT_MS = 8000;

type Raw = Record<string, unknown>;

/** Nilai pertama yang terisi dari beberapa kemungkinan nama field. */
function pick(obj: Raw, ...keys: string[]): unknown {
  for (const key of keys) {
    const value = obj[key];
    if (value !== undefined && value !== null && value !== "") return value;
  }
  return undefined;
}

function num(value: unknown): number | null {
  const n = typeof value === "string" ? Number(value) : value;
  return typeof n === "number" && Number.isFinite(n) ? n : null;
}

function text(value: unknown): string | null {
  return typeof value === "string" && value.trim() !== "" ? value.trim() : typeof value === "number" ? String(value) : null;
}

const round = (n: number | null) => (n === null ? null : Math.round(n));

function readStart(raw: Raw): LatLng | null {
  const nested = pick(raw, "start_point", "start", "location", "coordinates");
  const source = nested && typeof nested === "object" ? (nested as Raw) : raw;
  const lat = num(pick(source, "lat", "latitude", "start_lat"));
  const lng = num(pick(source, "lon", "lng", "longitude", "start_lon", "start_lng"));
  if (lat === null || lng === null || Math.abs(lat) > 90 || Math.abs(lng) > 180) return null;
  return { lat, lng };
}

/**
 * Anti-Corruption Layer: menerjemahkan satu trek dari format kelompok Salma (snake_case, km, lon)
 * ke model kita (camelCase, meter, lng). Beberapa nama field dicoba karena kontraknya belum pasti.
 */
function toTrail(raw: Raw): Trail {
  const curator = pick(raw, "curator", "curator_name");
  const curatorName =
    curator && typeof curator === "object"
      ? text(pick(curator as Raw, "name", "full_name", "display_name"))
      : text(curator);

  const distanceKm = num(pick(raw, "distance_km", "total_distance_km", "length_km"));
  const distanceM = num(pick(raw, "distance_m", "total_distance_m"));
  const fromUserKm = num(pick(raw, "distance_from_user_km"));

  return {
    id: text(pick(raw, "id", "trail_id")) ?? "",
    name: text(pick(raw, "name", "title", "trail_name")) ?? "Trek tanpa nama",
    theme: text(pick(raw, "theme")),
    city: text(pick(raw, "city")),
    description: text(pick(raw, "description", "summary", "short_description")),
    distanceM: round(distanceM ?? (distanceKm === null ? null : distanceKm * 1000)),
    durationMin: round(num(pick(raw, "duration_min", "estimated_duration_min", "duration_minutes"))),
    steps: round(num(pick(raw, "estimated_steps", "steps", "step_estimate"))),
    caloriesKcal: round(
      num(pick(raw, "estimated_calories", "estimated_kcal", "calories_kcal", "calories", "kcal")),
    ),
    priceIdr: round(num(pick(raw, "price_idr", "base_price_idr", "final_price_idr", "price"))),
    distanceFromUserM: round(fromUserKm === null ? null : fromUserKm * 1000),
    curatorName,
    start: readStart(raw),
  };
}

let loggedFields = false;

/**
 * Penyedia trek dari API kelompok Salma. Endpoint /trails butuh Bearer token, jadi server ini
 * masuk dengan akun layanan kita di sana, menyimpan token di memori, dan masuk ulang sekali
 * bila token ditolak.
 */
export class SalmaTrailProvider implements TrailProvider {
  private token: Promise<string> | null = null;

  private unavailable() {
    return new DomainError("TRAILS_UNAVAILABLE", "Layanan trek wisata sedang tidak tersedia, coba lagi nanti.");
  }

  private async login(): Promise<string> {
    if (!config.salmaEmail || !config.salmaPassword) throw this.unavailable();
    const response = await fetch(`${config.salmaBaseUrl}/auth/login`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ email: config.salmaEmail, password: config.salmaPassword }),
      signal: AbortSignal.timeout(TIMEOUT_MS),
    });
    console.log(`[salma] POST /auth/login → ${response.status}`);
    const data = (await response.json().catch(() => null)) as Raw | null;
    const token = data ? text(data.access_token) : null;
    if (!response.ok || !token) throw this.unavailable();
    return token;
  }

  /** Token tersimpan, atau masuk dulu. Permintaan bersamaan berbagi satu proses masuk. */
  private getToken(): Promise<string> {
    if (!this.token) {
      this.token = this.login().catch((error) => {
        this.token = null;
        throw error;
      });
    }
    return this.token;
  }

  async search(query: TrailQuery): Promise<{ total: number; trails: Trail[] }> {
    const params = new URLSearchParams();
    if (query.theme) params.set("theme", query.theme);
    if (query.city) params.set("city", query.city);
    if (query.maxDurationMin !== undefined) params.set("max_duration_min", String(query.maxDurationMin));
    if (query.near) {
      params.set("lat", String(query.near.lat));
      params.set("lon", String(query.near.lng)); // Salma memakai "lon", kita "lng"
    }
    const search = params.toString();
    const path = `/trails${search ? `?${search}` : ""}`;

    const startedAt = Date.now();
    let status: number | string = "gagal";
    try {
      let response = await this.fetchTrails(path, await this.getToken());
      if (response.status === 401) {
        // Token kedaluwarsa: masuk ulang sekali lalu coba lagi.
        this.token = null;
        response = await this.fetchTrails(path, await this.getToken());
      }
      status = response.status;
      if (!response.ok) throw this.unavailable();

      const data = (await response.json()) as Raw;
      const rawTrails = Array.isArray(data.trails) ? (data.trails as Raw[]) : Array.isArray(data) ? (data as Raw[]) : [];
      if (!loggedFields && rawTrails[0]) {
        // Membantu menyesuaikan pemetaan field bila kontrak Salma berubah.
        console.log(`[salma] field trek: ${Object.keys(rawTrails[0]).join(", ")}`);
        loggedFields = true;
      }
      const trails = rawTrails.filter((t) => t && typeof t === "object").map(toTrail);
      return { total: num(data.total) ?? trails.length, trails };
    } catch {
      // Server Salma mati, timeout, akun belum diatur, atau JSON rusak: cukup satu error ini.
      throw this.unavailable();
    } finally {
      // Bukti integrasi untuk laporan. Token dan kata sandi tidak ikut dicatat.
      console.log(`[salma] GET ${path} → ${status} (${Date.now() - startedAt} ms)`);
    }
  }

  private fetchTrails(path: string, token: string) {
    return fetch(`${config.salmaBaseUrl}${path}`, {
      headers: { Authorization: `Bearer ${token}` },
      signal: AbortSignal.timeout(TIMEOUT_MS),
    });
  }
}
