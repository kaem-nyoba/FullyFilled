import type { Profile } from "./account";
import { DomainError } from "./errors";
import type { ActivityType, LatLng } from "./walk";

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

// ===== Aturan rencana jalan =====

/** Aturan: rencana jalan hanya bisa dibuat kalau berat badan di profil sudah diisi. */
export function weightForPlan(profile: Profile): number {
  if (profile.currentKg === null) {
    throw new DomainError("PROFILE_INCOMPLETE", "Isi berat badan di profil dulu sebelum menyimpan rencana jalan.");
  }
  return profile.currentKg;
}

/** Aturan: hanya pemilik yang boleh menandai selesai, dan hanya sekali. */
export function checkCanComplete(plan: WalkPlan | null, userId: string): void {
  if (!plan) throw new DomainError("WALK_PLAN_NOT_FOUND", "Rencana jalan tidak ditemukan.");
  if (plan.userId !== userId) throw new DomainError("FORBIDDEN", "Kamu tidak punya akses ke rencana jalan ini.");
  if (plan.status === "completed") {
    throw new DomainError("WALK_PLAN_ALREADY_COMPLETED", "Rencana jalan ini sudah selesai.");
  }
}

// ===== Progres harian =====

/** Target jalan harian bila pengguna belum mengaturnya. */
export const DEFAULT_DAILY_WALK_TARGET_M = 3000;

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

