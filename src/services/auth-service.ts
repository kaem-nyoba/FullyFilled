import {
  ApiError,
  ApiService,
  setAuthToken,
  type AuthResponse,
  type ServerProfile,
} from '@/services/ApiService';
import type { User } from '@/state/types';

export type AuthResult = { user: User; profile: ServerProfile | null };

/** Setelah dapat token: ambil profil dari server (boleh gagal, profil lalu diisi ulang di app). */
async function withProfile(auth: AuthResponse): Promise<AuthResult> {
  const user: User = { ...auth.user, token: auth.token };
  setAuthToken(auth.token);
  const profile = await ApiService.me()
    .then((me) => me.profile)
    .catch(() => null);
  return { user, profile };
}

export async function loginWithPassword(email: string, password: string): Promise<AuthResult> {
  return withProfile(await ApiService.login(email.trim(), password));
}

export async function registerAccount(input: {
  name: string;
  email: string;
  password: string;
}): Promise<AuthResult> {
  return withProfile(
    await ApiService.register({ name: input.name.trim(), email: input.email.trim(), password: input.password }),
  );
}

/** Pesan ramah untuk ditampilkan di layar masuk/daftar. */
export function authErrorMessage(error: unknown): string {
  if (error instanceof ApiError) return error.message;
  return 'Ada masalah saat menghubungi server. Coba lagi sebentar.';
}

export function isApiError(error: unknown, code: string): boolean {
  return error instanceof ApiError && error.code === code;
}
