import {
  ACTIVITY_PROFILES,
  assessTerrain,
  checkRoute,
  estimateActivity,
  pickPoints,
  STANDARD_BODY,
  type BodyProfile,
  type LatLng,
} from "../domain/walk";
import { elevations } from "../infrastructure/openMeteo";
import { walkingRoute } from "../infrastructure/osrm";

/** Rute jalan kaki + durasi dan kalori untuk jalan santai, lari pelan, dan lari sedang. */
export async function estimateWalk(input: { origin: LatLng; destination: LatLng; weightKg: number; body?: BodyProfile }) {
  const route = checkRoute(await walkingRoute(input.origin, input.destination));
  const distanceM = route.distanceM;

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

/** Nilai trek sebuah rute: landai, sedang, atau berbukit. */
export async function assessRouteTerrain(input: { origin: LatLng; destination: LatLng }) {
  const route = checkRoute(await walkingRoute(input.origin, input.destination));
  const distanceM = route.distanceM;

  // GeoJSON memakai urutan [lng, lat]; ubah ke LatLng milik kita.
  const points = route.geometry.coordinates.map(([lng, lat]) => ({ lat, lng }));
  const heights = await elevations(pickPoints(points));

  return {
    distanceM,
    terrain: { ...assessTerrain(heights, distanceM), source: "open-meteo" },
  };
}