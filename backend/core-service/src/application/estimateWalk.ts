import { ACTIVITY_PROFILES, estimateActivity, STANDARD_BODY, type BodyProfile } from "../domain/activity";
import { DomainError } from "../domain/errors";
import { MAX_DISTANCE_M, MIN_DISTANCE_M, type LatLng, type RouteProvider } from "../domain/walk";

export type EstimateInput = { origin: LatLng; destination: LatLng; weightKg: number; body?: BodyProfile };

export async function estimateWalk(routes: RouteProvider, input: EstimateInput) {
  const route = await routes.walkingRoute(input.origin, input.destination);
  if (!route || route.distanceM < MIN_DISTANCE_M || route.distanceM > MAX_DISTANCE_M) {
    throw new DomainError("ROUTE_NOT_FOUND", "Rute jalan kaki ke tujuan ini tidak tersedia.");
  }

  const distanceM = Math.round(route.distanceM);
  const body = input.body ?? STANDARD_BODY;
  const calorieMethod = input.body ? "personalized" : "standard";
  const activities = ACTIVITY_PROFILES.map((p) => estimateActivity(p, distanceM, input.weightKg, body));
  const walk = activities[0]; // jalan santai

  return {
    distanceM,
    durationMin: walk.durationMin, // field lama, dipertahankan supaya app tidak rusak
    estimatedCaloriesKcal: walk.caloriesKcal, // field lama, dipertahankan supaya app tidak rusak
    calorieMethod,
    activities,
    route: { provider: "osrm" as const, geometry: route.geometry },
  };
}