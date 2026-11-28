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