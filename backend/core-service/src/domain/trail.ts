import type { LatLng } from "./walk";

/** Lokasi wisata jalan kaki di sekitar pengguna (dari NusaJalur, API kelompok Salma). */
export type TourPlace = {
  id: string;
  name: string;
  /** Kategori dari Salma, mis. "taman", "kuliner", "heritage", "sejarah". */
  category: string;
  description: string;
  lat: number;
  lng: number;
  /** Jarak dari titik pencarian. */
  distanceM: number;
  /** Trek tempat lokasi ini berada; sama dengan `Trail.id`. */
  trailId: string;
  trailTitle: string;
  umkmName: string | null;
  promo: string | null;
};

/** Rute wisata jalan kaki yang sudah diukur (dari NusaJalur, API kelompok Salma). */
export type Trail = {
  id: string;
  name: string;
  theme: string;
  description: string;
  city: string;
  distanceM: number;
  durationMin: number;
  steps: number;
  caloriesKcal: number;
  /** "Mudah", "Sedang", ... */
  difficulty: string;
};

export type TrailQuery = {
  near: LatLng;
  radiusM: number;
  minKcal?: number;
  maxKcal?: number;
};
