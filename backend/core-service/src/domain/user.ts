import type { BodyProfile, Sex } from "./activity";
import type { ActivityType } from "./activity";
import type { LatLng } from "./walk";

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

/** Target jalan harian bila pengguna belum mengaturnya. */
export const DEFAULT_DAILY_WALK_TARGET_M = 3000;

/** Data tubuh untuk kalori personal, hanya bila ketiganya terisi. */
export function bodyFromProfile(profile: Profile): BodyProfile | undefined {
  if (profile.heightCm === null || profile.ageYears === null || profile.sex === null) return undefined;
  return { heightCm: profile.heightCm, ageYears: profile.ageYears, sex: profile.sex };
}

export type WalkPlanStatus = "planned" | "completed";

export type WalkPlan = {
  id: string;
  userId: string;
  destinationName: string | null;
  origin: LatLng;
  destination: LatLng;
  distanceM: number;
  activity: ActivityType;
  durationMin: number;
  caloriesKcal: number;
  status: WalkPlanStatus;
  createdAt: string;
  completedAt: string | null;
};

export type NewWalkPlan = Omit<WalkPlan, "id" | "createdAt" | "completedAt" | "status">;

export type DailyProgress = {
  date: string; // YYYY-MM-DD, zona waktu Asia/Jakarta
  walkedM: number;
  burnedKcal: number;
  completedWalks: number;
  dailyTargetM: number;
  remainingM: number;
};

/** Ringkas rencana jalan yang sudah selesai hari ini menjadi progres harian. */
export function summarizeProgress(date: string, completed: WalkPlan[], dailyTargetM: number): DailyProgress {
  const walkedM = completed.reduce((sum, plan) => sum + plan.distanceM, 0);
  const burnedKcal = completed.reduce((sum, plan) => sum + plan.caloriesKcal, 0);
  return {
    date,
    walkedM,
    burnedKcal,
    completedWalks: completed.length,
    dailyTargetM,
    remainingM: Math.max(0, dailyTargetM - walkedM),
  };
}

const JAKARTA_OFFSET_MS = 7 * 60 * 60 * 1000;

/** Awal hari ini menurut Asia/Jakarta (UTC+7), dalam UTC. */
export function jakartaDayStart(now: Date): { date: string; startUtc: Date } {
  const local = new Date(now.getTime() + JAKARTA_OFFSET_MS);
  const date = local.toISOString().slice(0, 10);
  const startUtc = new Date(Date.parse(`${date}T00:00:00.000Z`) - JAKARTA_OFFSET_MS);
  return { date, startUtc };
}

// Kontrak penyimpanan. Domain tidak tahu datanya disimpan di PocketBase.
export interface UserRepository {
  create(input: { name: string; email: string; password: string }): Promise<User>;
  /** User bila email + kata sandi cocok, null bila tidak. */
  verifyPassword(email: string, password: string): Promise<User | null>;
  findById(id: string): Promise<User | null>;
}

export interface ProfileRepository {
  findByUser(userId: string): Promise<Profile | null>;
  save(userId: string, profile: Profile): Promise<Profile>;
}

export interface WalkPlanRepository {
  create(plan: NewWalkPlan): Promise<WalkPlan>;
  findById(id: string): Promise<WalkPlan | null>;
  listByUser(userId: string, options: { status?: WalkPlanStatus; limit: number }): Promise<WalkPlan[]>;
  markCompleted(id: string, at: Date): Promise<WalkPlan>;
  listCompletedSince(userId: string, since: Date): Promise<WalkPlan[]>;
}
