import { EMPTY_PROFILE } from "../domain/account";
import { bodyFromProfile, type ActivityType, type LatLng } from "../domain/walk";
import {
  checkCanComplete,
  DEFAULT_DAILY_WALK_TARGET_M,
  jakartaDayStart,
  summarizeProgress,
  weightForPlan,
  type DailyProgress,
  type WalkPlan,
} from "../domain/walkPlan";
import {
  findProfile,
  findWalkPlan,
  listCompletedWalkPlansSince,
  markWalkPlanCompleted,
  saveWalkPlan,
} from "../infrastructure/pocketbase/repositories";
import { estimateWalk } from "./walk";

/**
 * Buat rencana jalan. Jarak, durasi, dan kalori dihitung ulang di server (bukan dipercaya dari
 * app), memakai berat dan data tubuh dari profil pengguna.
 */
export async function createWalkPlan(
  userId: string,
  input: { origin: LatLng; destination: LatLng; destinationName?: string; activity: ActivityType },
): Promise<WalkPlan> {
  const profile = (await findProfile(userId)) ?? EMPTY_PROFILE;
  const weightKg = weightForPlan(profile);

  const estimate = await estimateWalk({
    origin: input.origin,
    destination: input.destination,
    weightKg,
    body: bodyFromProfile(profile),
  });
  const chosen = estimate.activities.find((item) => item.activity === input.activity) ?? estimate.activities[0];

  return saveWalkPlan({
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

/** Progres hari ini (zona waktu Asia/Jakarta). */
export async function progressToday(userId: string, now = new Date()): Promise<DailyProgress> {
  const { date, startUtc } = jakartaDayStart(now);
  const [completed, profile] = await Promise.all([
    listCompletedWalkPlansSince(userId, startUtc),
    findProfile(userId),
  ]);
  return summarizeProgress(date, completed, profile?.dailyWalkTargetM ?? DEFAULT_DAILY_WALK_TARGET_M);
}

/** Tandai selesai (aturannya ada di domain: checkCanComplete). */
export async function completeWalkPlan(
  userId: string,
  planId: string,
): Promise<{ walkPlan: WalkPlan; progress: DailyProgress }> {
  const plan = await findWalkPlan(planId);
  checkCanComplete(plan, userId);

  const walkPlan = await markWalkPlanCompleted(planId, new Date());
  const progress = await progressToday(userId);
  return { walkPlan, progress };
}