import { DomainError } from "../domain/errors";
import {
  EMPTY_PROFILE,
  type Profile,
  type ProfileRepository,
  type User,
  type UserRepository,
} from "../domain/user";

export type AccountDeps = { users: UserRepository; profiles: ProfileRepository };

/** Daftar akun baru. Berat badan opsional langsung disimpan ke profil. */
export async function register(
  deps: AccountDeps,
  input: { name: string; email: string; password: string; weightKg?: number },
): Promise<User> {
  const user = await deps.users.create({ name: input.name, email: input.email, password: input.password });
  if (input.weightKg !== undefined) {
    await deps.profiles.save(user.id, { ...EMPTY_PROFILE, currentKg: input.weightKg });
  }
  return user;
}

/** Masuk dengan email dan kata sandi. Pesan error sama untuk email maupun sandi yang salah. */
export async function login(deps: AccountDeps, input: { email: string; password: string }): Promise<User> {
  const user = await deps.users.verifyPassword(input.email, input.password);
  if (!user) throw new DomainError("INVALID_CREDENTIALS", "Email atau kata sandi salah.");
  return user;
}

/** Data akun + profil milik pengguna yang sedang masuk. */
export async function getMe(deps: AccountDeps, userId: string): Promise<{ user: User; profile: Profile }> {
  const user = await deps.users.findById(userId);
  if (!user) throw new DomainError("FORBIDDEN", "Akun tidak ditemukan. Silakan masuk lagi.");
  const profile = (await deps.profiles.findByUser(userId)) ?? EMPTY_PROFILE;
  return { user, profile };
}

/** Ganti seluruh profil (nilai null = dikosongkan). */
export async function updateProfile(deps: AccountDeps, userId: string, profile: Profile): Promise<Profile> {
  return deps.profiles.save(userId, profile);
}
