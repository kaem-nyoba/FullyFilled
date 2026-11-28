import { config } from "../../config";
import { DomainError } from "../../domain/errors";

/** Error dari PocketBase yang sudah diterjemahkan: status HTTP + isi `data` per field. */
export class PocketBaseError extends Error {
  constructor(
    public status: number,
    public data: Record<string, { code?: string; message?: string }> = {},
  ) {
    super(`PocketBase menjawab ${status}`);
  }
}

const TIMEOUT_MS = 5000;
const TOKEN_TTL_MS = 30 * 60 * 1000; // token superuser disimpan 30 menit lalu diperbarui

const unavailable = () =>
  new DomainError("DATABASE_UNAVAILABLE", "Database sedang tidak bisa dihubungi, coba lagi nanti.");

/**
 * Klien REST PocketBase untuk core-service. Login sebagai superuser sekali, menyimpan tokennya,
 * lalu memakainya untuk setiap permintaan. Semua error jaringan menjadi DATABASE_UNAVAILABLE.
 */
export class PocketBaseClient {
  private token: string | null = null;
  private tokenExpiresAt = 0;

  async request<T>(path: string, options: { method?: string; body?: unknown; asSuperuser?: boolean } = {}): Promise<T> {
    const { method = "GET", body, asSuperuser = true } = options;
    const send = async (token: string | null) => {
      try {
        return await fetch(`${config.pbUrl}${path}`, {
          method,
          headers: {
            "Content-Type": "application/json",
            ...(token ? { Authorization: token } : {}),
          },
          body: body === undefined ? undefined : JSON.stringify(body),
          signal: AbortSignal.timeout(TIMEOUT_MS),
        });
      } catch {
        throw unavailable();
      }
    };

    let res = await send(asSuperuser ? await this.superuserToken() : null);
    if (res.status === 401 && asSuperuser) {
      // Token superuser kedaluwarsa atau dicabut: login ulang sekali.
      this.token = null;
      res = await send(await this.superuserToken());
    }

    const data = (await res.json().catch(() => null)) as (T & { data?: PocketBaseError["data"] }) | null;
    if (res.status >= 500) throw unavailable();
    if (!res.ok) throw new PocketBaseError(res.status, data?.data ?? {});
    return data as T;
  }

  private async superuserToken(): Promise<string> {
    if (this.token && Date.now() < this.tokenExpiresAt) return this.token;
    if (!config.pbAdminEmail || !config.pbAdminPassword) {
      throw new DomainError("AUTH_UNAVAILABLE", "Fitur akun belum dikonfigurasi di server.");
    }

    const auth = await this.request<{ token: string }>("/api/collections/_superusers/auth-with-password", {
      method: "POST",
      body: { identity: config.pbAdminEmail, password: config.pbAdminPassword },
      asSuperuser: false,
    }).catch((error: unknown) => {
      if (error instanceof PocketBaseError) {
        console.error("[pocketbase] login superuser gagal: periksa PB_ADMIN_EMAIL dan PB_ADMIN_PASSWORD");
        throw new DomainError("AUTH_UNAVAILABLE", "Fitur akun belum dikonfigurasi di server.");
      }
      throw error;
    });

    this.token = auth.token;
    this.tokenExpiresAt = Date.now() + TOKEN_TTL_MS;
    return auth.token;
  }
}

/** Tanggal untuk filter PocketBase: "2026-11-29 00:00:00.000Z". */
export function toPbDate(date: Date): string {
  return date.toISOString().replace("T", " ");
}

/** Tanggal dari PocketBase ("2026-11-29 01:02:03.456Z") ke ISO 8601, atau null bila kosong. */
export function fromPbDate(value: string | undefined | null): string | null {
  return value ? value.replace(" ", "T") : null;
}

/** ID PocketBase: 15 karakter huruf kecil dan angka. Dicek sebelum dimasukkan ke filter. */
export function isPbId(value: string): boolean {
  return /^[a-z0-9]{15}$/.test(value);
}
