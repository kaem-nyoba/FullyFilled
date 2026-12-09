import { config } from "../config";
import { DomainError } from "../domain/errors";
import type { TourPlace, Trail, TrailQuery } from "../domain/trail";

const TIMEOUT_MS = 8000;

// Bentuk response NusaJalur (API kelompok Salma). Hanya dipakai di file ini.
type SalmaDestination = {
  waypoint_id: string;
  name: string;
  category: string;
  description: string;
  lat: number;
  lon: number;
  distance_m: number;
  trail_id: string;
  trail_title: string;
  umkm_name?: string | null;
  promo_teaser?: string | null;
};
type SalmaTrail = {
  trail_id: string;
  title: string;
  theme: string;
  description: string;
  city: string;
  distance_km: number;
  est_duration_min: number;
  est_steps: number;
  est_kcal: number;
  difficulty: string;
};
type SalmaPlacesResponse = { destinations?: SalmaDestination[] };
type SalmaTrailsResponse = { trails?: SalmaTrail[] };

function unavailable() {
  return new DomainError("TRAILS_UNAVAILABLE", "Layanan wisata jalan kaki sedang tidak tersedia, coba lagi nanti.");
}

/** Terjemahkan satu lokasi dari format Salma (snake_case, lon) ke format kita (camelCase, lng). */
function toPlace(raw: SalmaDestination): TourPlace {
  return {
    id: raw.waypoint_id,
    name: raw.name,
    category: raw.category,
    description: raw.description,
    lat: raw.lat,
    lng: raw.lon,
    distanceM: Math.round(raw.distance_m),
    trailId: raw.trail_id,
    trailTitle: raw.trail_title,
    umkmName: raw.umkm_name ?? null,
    promo: raw.promo_teaser ?? null,
  };
}

/** Terjemahkan satu trek dari format Salma (km, est_*) ke format kita (meter). */
function toTrail(raw: SalmaTrail): Trail {
  return {
    id: raw.trail_id,
    name: raw.title,
    theme: raw.theme,
    description: raw.description,
    city: raw.city,
    distanceM: Math.round(raw.distance_km * 1000),
    durationMin: raw.est_duration_min,
    steps: raw.est_steps,
    caloriesKcal: raw.est_kcal,
    difficulty: raw.difficulty,
  };
}

/**
 * GET ke endpoint publik Salma dengan X-API-Key (kunci hanya ada di server ini).
 * Server Salma kadang menjawab 502, jadi khusus 502 dicoba ulang sekali.
 */
async function getFromSalma(path: string): Promise<unknown> {
  if (!config.salmaApiKey) throw unavailable();

  for (let attempt = 1; attempt <= 2; attempt++) {
    const startedAt = Date.now();
    let status: number | string = "gagal";
    try {
      const response = await fetch(`${config.salmaBaseUrl}${path}`, {
        headers: { "X-API-Key": config.salmaApiKey },
        signal: AbortSignal.timeout(TIMEOUT_MS),
      });
      status = response.status;
      if (response.ok) return await response.json();
    } catch {
      // Timeout, jaringan putus, atau JSON rusak.
    } finally {
      // Bukti integrasi untuk laporan. Kunci tidak ikut dicatat.
      console.log(`[salma] GET ${path} → ${status} (${Date.now() - startedAt} ms)`);
    }
    if (status !== 502) break;
  }
  throw unavailable();
}

/** Lokasi wisata di sekitar + rute wisata terukur dari Salma, dalam format kita. */
export async function searchTrails(query: TrailQuery): Promise<{ places: TourPlace[]; trails: Trail[] }> {
  const placeParams = new URLSearchParams({
    lat: String(query.near.lat),
    lon: String(query.near.lng), // Salma memakai "lon", kita "lng"
    radius_m: String(query.radiusM),
  });
  const trailParams = new URLSearchParams();
  if (query.minKcal !== undefined) trailParams.set("min_kcal", String(query.minKcal));
  if (query.maxKcal !== undefined) trailParams.set("max_kcal", String(query.maxKcal));
  let trailPath = "/public/measured-trails";
  if (trailParams.size > 0) trailPath += `?${trailParams}`;

  // Dua endpoint dipanggil bersamaan supaya lebih cepat. Salah satu gagal → 503.
  const [placeData, trailData] = await Promise.all([
    getFromSalma(`/public/destinations-nearby?${placeParams}`),
    getFromSalma(trailPath),
  ]);
  const destinations = (placeData as SalmaPlacesResponse).destinations;
  const trails = (trailData as SalmaTrailsResponse).trails;
  if (!Array.isArray(destinations) || !Array.isArray(trails)) throw unavailable();

  return { places: destinations.map(toPlace), trails: trails.map(toTrail) };
}
