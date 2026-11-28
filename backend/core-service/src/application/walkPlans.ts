import type { ActivityType } from "../domain/activity";
import { DomainError } from "../domain/errors";
import {
  bodyFromProfile,
  DEFAULT_DAILY_WALK_TARGET_M,
  EMPTY_PROFILE,
  jakartaDayStart,
  summarizeProgress,
  type DailyProgress,
  type ProfileRepository,
  type WalkPlan,
  type WalkPlanRepository,
  type WalkPlanStatus,
} from "../domain/user";
import type { LatLng, RouteProvider } from "../domain/walk";
import { estimateWalk } from "./estimateWalk";

export type WalkPlanDeps = {
  routes: RouteProvider;
  profiles: ProfileRepository;
  walkPlans: WalkPlanRepository;
};

/**
 * Buat rencana jalan. Jarak, durasi, dan kalori dihitung ulang di server (bukan dipercaya dari
 * app), memakai berat dan data tubuh dari profil pengguna.
 */
export async function createWalkPlan(
  deps: WalkPlanDeps,
  userId: string,
  input: { origin: LatLng; destination: LatLng; destinationName?: string; activity: ActivityType },
): Promise<WalkPlan> {
  const profile = (await deps.profiles.findByUser(userId)) ?? EMPTY_PROFILE;
  if (profile.currentKg === null) {
    throw new DomainError("PROFILE_INCOMPLETE", "Isi berat badan di profil dulu sebelum menyimpan rencana jalan.");
  }

  const estimate = await estimateWalk(deps.routes, {
    origin: input.origin,
    destination: input.destination,
    weightKg: profile.currentKg,
    body: bodyFromProfile(profile),
  });
  const chosen = estimate.activities.find((item) => item.activity === input.activity) ?? estimate.activities[0];

  return deps.walkPlans.create({
    userId,
    destinationName: input.destinationName ?? null,
    origin: input.origin,
    destination: input.destination,
    distanceM: estimate.distanceM,
    activity: chosen.activity,
    durationMin: chosen.durationMin,
    caloriesKcal: chosen.caloriesKcal,
  });
}

export async function listWalkPlans(
  deps: WalkPlanDeps,
  userId: string,
  options: { status?: WalkPlanStatus; limit: number },
): Promise<WalkPlan[]> {
  return deps.walkPlans.listByUser(userId, options);
}

/** Progres hari ini (zona waktu Asia/Jakarta). */
export async function progressToday(deps: WalkPlanDeps, userId: string, now = new Date()): Promise<DailyProgress> {
  const { date, startUtc } = jakartaDayStart(now);
  const [completed, profile] = await Promise.all([
    deps.walkPlans.listCompletedSince(userId, startUtc),
    deps.profiles.findByUser(userId),
  ]);
  return summarizeProgress(date, completed, profile?.dailyWalkTargetM ?? DEFAULT_DAILY_WALK_TARGET_M);
}

/** Tandai selesai. Hanya pemilik rencana yang boleh, dan hanya sekali. */
export async function completeWalkPlan(
  deps: WalkPlanDeps,
  userId: string,
  planId: string,
): Promise<{ walkPlan: WalkPlan; progress: DailyProgress }> {
  const plan = await deps.walkPlans.findById(planId);
  if (!plan) throw new DomainError("WALK_PLAN_NOT_FOUND", "Rencana jalan tidak ditemukan.");
  if (plan.userId !== userId) throw new DomainError("FORBIDDEN", "Kamu tidak punya akses ke rencana jalan ini.");
  if (plan.status === "completed") {
    throw new DomainError("WALK_PLAN_ALREADY_COMPLETED", "Rencana jalan ini sudah selesai.");
  }

  const walkPlan = await deps.walkPlans.markCompleted(planId, new Date());
  const progress = await progressToday(deps, userId);
  return { walkPlan, progress };
}
