export const MIN_PASSWORD_LENGTH = 8;
export const MIN_WEIGHT_KG = 30;
import type { BodyProfile } from '@/services/ApiService';

export const MAX_WEIGHT_KG = 300;

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

export type LoginErrors = { email?: string; password?: string };

/** Validasi form masuk. Pesan mengikuti layar error Figma (0b). */
export function validateLogin(email: string, password: string): LoginErrors {
  const errors: LoginErrors = {};

  if (email.trim() === '') {
    errors.email = 'Isi email dulu ya.';
  } else if (!EMAIL_PATTERN.test(email.trim())) {
    errors.email = 'Format email belum lengkap, contoh: nama@email.com';
  }

  if (password === '') {
    errors.password = 'Isi kata sandi dulu ya.';
  } else if (password.length < MIN_PASSWORD_LENGTH) {
    errors.password = `Minimal ${MIN_PASSWORD_LENGTH} karakter. Sekarang baru ${password.length}.`;
  }

  return errors;
}

/** "kenneth@email.com" -> "Kenneth"; "demo.user@x.id" -> "Demo". */
export function displayNameFromEmail(email: string): string {
  const local = email.trim().split('@')[0] ?? '';
  const first = local.split(/[._-]/)[0] ?? '';
  if (first === '') return 'Teman';
  return first.charAt(0).toUpperCase() + first.slice(1).toLowerCase();
}

/** Mengubah "68,5" atau "68.5" menjadi angka; null jika bukan berat yang masuk akal. */
export function parseWeight(input: string): number | null {
  const value = Number.parseFloat(input.trim().replace(',', '.'));
  if (!Number.isFinite(value)) return null;
  if (value < MIN_WEIGHT_KG || value > MAX_WEIGHT_KG) return null;
  return Math.round(value * 10) / 10;
}

export type RegisterErrors = {
  name?: string;
  email?: string;
  password?: string;
  confirm?: string;
};

export function validateRegister(
  name: string,
  email: string,
  password: string,
  confirm: string,
): RegisterErrors {
  const errors: RegisterErrors = { ...validateLogin(email, password) };
  if (name.trim() === '') errors.name = 'Isi nama panggilanmu dulu ya.';
  if (confirm !== password) errors.confirm = 'Kata sandinya belum sama.';
  return errors;
}


/** Batas yang sama dengan backend (POST /walk-plans/estimate). */
export const MIN_HEIGHT_CM = 100;
export const MAX_HEIGHT_CM = 250;
export const MIN_AGE_YEARS = 13;
export const MAX_AGE_YEARS = 100;

export type BodyErrors = { heightCm?: string; ageYears?: string; sex?: string };

/**
 * Data tubuh opsional: diisi ketiganya atau dikosongkan semua.
 * Semua kosong → body null tanpa error (API memakai estimasi umum).
 */
export function parseBody(
  heightText: string,
  ageText: string,
  sex: BodyProfile['sex'] | null,
): { body: BodyProfile | null; errors: BodyErrors } {
  const errors: BodyErrors = {};
  const height = heightText.trim();
  const age = ageText.trim();

  if (height === '' && age === '' && sex === null) return { body: null, errors };

  const heightCm = Number.parseFloat(height.replace(',', '.'));
  const ageYears = Number.parseInt(age, 10);

  if (height === '') errors.heightCm = 'Isi tinggi juga, atau kosongkan ketiganya.';
  else if (!Number.isFinite(heightCm) || heightCm < MIN_HEIGHT_CM || heightCm > MAX_HEIGHT_CM)
    errors.heightCm = `Tinggi ${MIN_HEIGHT_CM}–${MAX_HEIGHT_CM} cm.`;

  if (age === '') errors.ageYears = 'Isi umur juga, atau kosongkan ketiganya.';
  else if (!Number.isFinite(ageYears) || ageYears < MIN_AGE_YEARS || ageYears > MAX_AGE_YEARS)
    errors.ageYears = `Umur ${MIN_AGE_YEARS}–${MAX_AGE_YEARS} tahun.`;

  if (sex === null) errors.sex = 'Pilih jenis kelamin juga, atau kosongkan ketiganya.';

  if (Object.keys(errors).length > 0 || sex === null) return { body: null, errors };
  return { body: { heightCm: Math.round(heightCm), ageYears, sex }, errors };
}