
import { DomainError } from "../../domain/errors";
import type { BodyProfile, LatLng } from "../../domain/walk";

/** Satu kesalahan validasi per field, dikumpulkan lalu dikirim bersama. */
export type Detail = { field: string; message: string };

export function readNumber(value: unknown, field: string, min: number, max: number, details: Detail[]): number {
  if (typeof value !== "number" || !Number.isFinite(value) || value < min || value > max) {
    details.push({ field, message: `Harus angka antara ${min} dan ${max}.` });
    return NaN;
  }
  return value;
}

/** Angka opsional: null/undefined → null (dikosongkan). */
export function readOptionalNumber(
  value: unknown,
  field: string,
  min: number,
  max: number,
  details: Detail[],
): number | null {
  if (value === undefined || value === null) return null;
  return readNumber(value, field, min, max, details);
}

export function readLatLng(value: unknown, field: string, details: Detail[]): LatLng {
  const v = (value ?? {}) as { lat?: unknown; lng?: unknown };
  return {
    lat: readNumber(v.lat, `${field}.lat`, -90, 90, details),
    lng: readNumber(v.lng, `${field}.lng`, -180, 180, details),
  };
}

export function readString(value: unknown, field: string, min: number, max: number, details: Detail[]): string {
  const text = typeof value === "string" ? value.trim() : "";
  if (text.length < min || text.length > max) {
    details.push({ field, message: `Harus teks ${min}–${max} karakter.` });
  }
  return text;
}

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

export function readEmail(value: unknown, details: Detail[]): string {
  const email = typeof value === "string" ? value.trim().toLowerCase() : "";
  if (!EMAIL_PATTERN.test(email) || email.length > 100) {
    details.push({ field: "email", message: "Format email tidak valid." });
  }
  return email;
}

const BODY_FIELDS = ["heightCm", "ageYears", "sex"] as const;

/** Data tubuh opsional: dikirim ketiganya atau tidak sama sekali. */
export function readBody(b: Record<string, unknown>, details: Detail[]): BodyProfile | undefined {
  const sent = BODY_FIELDS.filter((f) => b[f] !== undefined && b[f] !== null);
  if (sent.length === 0) return undefined;

  if (sent.length < BODY_FIELDS.length) {
    for (const f of BODY_FIELDS) {
      if (!sent.includes(f)) {
        details.push({ field: f, message: "Wajib diisi bila heightCm, ageYears, atau sex dikirim." });
      }
    }
    return undefined;
  }

  const heightCm = readNumber(b.heightCm, "heightCm", 100, 250, details);
  const ageYears = readNumber(b.ageYears, "ageYears", 13, 100, details);
  if (b.sex !== "male" && b.sex !== "female") {
    details.push({ field: "sex", message: 'Harus "male" atau "female".' });
  }
  return { heightCm, ageYears, sex: b.sex as BodyProfile["sex"] };
}

/** Lempar VALIDATION_ERROR bila ada kesalahan yang terkumpul. */
export function assertValid(details: Detail[]): void {
  if (details.length > 0) {
    throw new DomainError("VALIDATION_ERROR", "Data yang dikirim tidak valid.", details);
  }
}


/** Teks dari query string (opsional): tidak dikirim → undefined. */
export function readQueryText(value: unknown, field: string, details: Detail[]): string | undefined {
  if (value === undefined) return undefined;
  const text = typeof value === "string" ? value.trim() : "";
  if (text.length < 1 || text.length > 50) details.push({ field, message: "Harus teks 1–50 karakter." });
  return text;
}

/** Angka dari query string (opsional): query selalu berupa teks, jadi diubah ke angka dulu. */
export function readQueryNumber(
  value: unknown,
  field: string,
  min: number,
  max: number,
  details: Detail[],
): number | undefined {
  if (value === undefined) return undefined;
  const n = typeof value === "string" && value.trim() !== "" ? Number(value) : NaN;
  if (!Number.isFinite(n) || n < min || n > max) details.push({ field, message: `Harus angka antara ${min} dan ${max}.` });
  return n;
}