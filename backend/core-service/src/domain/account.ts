import type { Sex } from "./walk";

export type User = { id: string; name: string; email: string };

/** Profil pengguna. null = belum diisi. */
export type Profile = {
  currentKg: number | null;
  goalKg: number | null;
  heightCm: number | null;
  ageYears: number | null;
  sex: Sex | null;
  dailyWalkTargetM: number | null;
};

export const EMPTY_PROFILE: Profile = {
  currentKg: null,
  goalKg: null,
  heightCm: null,
  ageYears: null,
  sex: null,
  dailyWalkTargetM: null,
};
