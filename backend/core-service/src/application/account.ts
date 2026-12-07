import { EMPTY_PROFILE, type Profile, type User } from "../domain/account";
import { DomainError } from "../domain/errors";
import { createUser, findProfile, findUser, saveProfile, verifyPassword } from "../infrastructure/pocketbase/repositories";

/** Daftar akun baru. Berat badan opsional langsung disimpan ke profil. */
export async function register(input: { name: string; email: string; password: string; weightKg?: number }): Promise<User> {
  const user = await createUser({ name: input.name, email: input.email, password: input.password });
  if (input.weightKg !== undefined) {
    await saveProfile(user.id, { ...EMPTY_PROFILE, currentKg: input.weightKg });
  }
  return user;
}

/** Masuk dengan email dan kata sandi. Pesan error sama untuk email maupun sandi yang salah. */
export async function login(input: { email: string; password: string }): Promise<User> {
  const user = await verifyPassword(input.email, input.password);
  if (!user) throw new DomainError("INVALID_CREDENTIALS", "Email atau kata sandi salah.");
  return user;
}

/** Data akun + profil milik pengguna yang sedang masuk. */
export async function getMe(userId: string): Promise<{ user: User; profile: Profile }> {
  const user = await findUser(userId);
  if (!user) throw new DomainError("FORBIDDEN", "Akun tidak ditemukan. Silakan masuk lagi.");
  const profile = (await findProfile(userId)) ?? EMPTY_PROFILE;
  return { user, profile };
}