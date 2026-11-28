import type { LatLng } from "./walk";

// Kontrak "penyedia elevasi". Domain tidak tahu datanya dari mana.
export interface ElevationProvider {
  // Ketinggian (meter) untuk tiap titik, urutan sama dengan input.
  elevations(points: LatLng[]): Promise<number[]>;
}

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