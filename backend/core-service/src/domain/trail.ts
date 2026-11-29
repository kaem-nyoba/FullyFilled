import type { LatLng } from "./walk";

/**
 * Trek wisata jalan kaki yang dikurasi (dari layanan Trails kelompok Salma).
 * Field yang tidak diberikan penyedia bernilai null, bukan 0.
 */
export type Trail = {
  id: string;
  name: string;
  theme: string | null;
  city: string | null;
  description: string | null;
  distanceM: number | null;
  durationMin: number | null;
  steps: number | null;
  caloriesKcal: number | null;
  priceIdr: number | null;
  /** Jarak garis lurus dari lokasi pengguna ke trek. Hanya ada bila `near` dikirim. */
  distanceFromUserM: number | null;
  curatorName: string | null;
  /** Titik awal trek, bila penyedia memberikannya. */
  start: LatLng | null;
};

export type TrailQuery = {
  theme?: string;
  city?: string;
  maxDurationMin?: number;
  near?: LatLng;
};

// Kontrak "penyedia trek". Domain hanya kenal ini, tidak kenal API kelompok Salma.
export interface TrailProvider {
  search(query: TrailQuery): Promise<{ total: number; trails: Trail[] }>;
}
