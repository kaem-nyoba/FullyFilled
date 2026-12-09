import type { Profile } from "./account";
import { DomainError } from "./errors";

// ===== Rute =====

export type LatLng = { lat: number; lng: number };

export type RouteResult = {
  distanceM: number;
  geometry: { type: "LineString"; coordinates: number[][] };
};


export const MIN_DISTANCE_M = 200;
export const MAX_DISTANCE_M = 15000;

/** Aturan: rute harus ada dan jaraknya 200 m–15 km. Jarak dibulatkan ke meter. */
export function checkRoute(route: RouteResult | null): RouteResult {
  if (!route || route.distanceM < MIN_DISTANCE_M || route.distanceM > MAX_DISTANCE_M) {
    throw new DomainError("ROUTE_NOT_FOUND", "Rute jalan kaki ke tujuan ini tidak tersedia.");
  }
  return { distanceM: Math.round(route.distanceM), geometry: route.geometry };
}

// ===== Aktivitas dan kalori =====

export type ActivityType = "walk" | "jog" | "run";

export type ActivityProfile = {
  type: ActivityType;
  label: string;
  speedKmh: number; // kecepatan rata-rata
  met: number; // berapa kali lipat energi dibanding duduk diam
};

// Sumber: Compendium of Physical Activities (Ainsworth dkk., 2011)
export const ACTIVITY_PROFILES: readonly ActivityProfile[] = [
  { type: "walk", label: "Jalan santai", speedKmh: 4.8, met: 3.5 },
  { type: "jog", label: "Lari pelan", speedKmh: 8.0, met: 8.3 },
  { type: "run", label: "Lari sedang", speedKmh: 9.7, met: 9.8 },
];

export type Sex = "male" | "female";
export type BodyProfile = { heightCm: number; ageYears: number; sex: Sex };

// Template bila pengguna tidak mengirim data tubuh.
export const STANDARD_BODY: BodyProfile = { heightCm: 170, ageYears: 25, sex: "male" };

/** Data tubuh dari profil, hanya bila ketiganya terisi. */
export function bodyFromProfile(profile: Profile): BodyProfile | undefined {
  if (profile.heightCm === null || profile.ageYears === null || profile.sex === null) return undefined;
  return { heightCm: profile.heightCm, ageYears: profile.ageYears, sex: profile.sex };
}

// Metabolisme istirahat per hari, rumus Mifflin-St Jeor (1990).
export function bmrKcalPerDay(weightKg: number, body: BodyProfile): number {
  const base = 10 * weightKg + 6.25 * body.heightCm - 5 * body.ageYears;
  return body.sex === "male" ? base + 5 : base - 161;
}

export type ActivityEstimate = {
  activity: ActivityType;
  label: string;
  speedKmh: number;
  paceMinPerKm: number;
  durationMin: number;
  caloriesKcal: number;
};

export function estimateActivity(
  profile: ActivityProfile,
  distanceM: number,
  weightKg: number,
  body: BodyProfile,
): ActivityEstimate {
  const hours = distanceM / 1000 / profile.speedKmh;
  const restKcalPerHour = bmrKcalPerDay(weightKg, body) / 24; // energi saat diam, per jam
  return {
    activity: profile.type,
    label: profile.label,
    speedKmh: profile.speedKmh,
    paceMinPerKm: Math.round((60 / profile.speedKmh) * 10) / 10,
    durationMin: Math.max(1, Math.round(hours * 60)),
    caloriesKcal: Math.round(profile.met * restKcalPerHour * hours), // corrected MET
  };
}

// ===== Trek: landai atau berbukit =====


export const MAX_ELEVATION_POINTS = 100; // batas Open-Meteo per request

// Ambang batas: naik-turun (meter) per km jarak.
const LEVELS = [
  { level: "flat", label: "Landai", maxChangePerKm: 20, recommended: true },
  { level: "moderate", label: "Sedang", maxChangePerKm: 40, recommended: false },
  { level: "hilly", label: "Berbukit", maxChangePerKm: Infinity, recommended: false },
] as const;

// Ambil maksimal `max` titik yang tersebar merata di sepanjang rute.
export function pickPoints(points: LatLng[], max = MAX_ELEVATION_POINTS): LatLng[] {
  if (points.length <= max) return points;
  return Array.from({ length: max }, (_, i) => points[Math.round((i * (points.length - 1)) / (max - 1))]);
}

export function assessTerrain(elevations: number[], distanceM: number) {
  let gain = 0; // total naik
  let loss = 0; // total turun
  for (let i = 1; i < elevations.length; i++) {
    const diff = elevations[i] - elevations[i - 1];
    if (diff > 0) gain += diff;
    else loss -= diff;
  }

  const changePerKm = (gain + loss) / (distanceM / 1000);
  const found = LEVELS.find((l) => changePerKm <= l.maxChangePerKm) ?? LEVELS[LEVELS.length - 1];

  return {
    level: found.level,
    label: found.label,
    recommended: found.recommended,
    elevationGainM: Math.round(gain),
    elevationLossM: Math.round(loss),
    elevationChangePerKm: Math.round(changePerKm * 10) / 10,
  };
}