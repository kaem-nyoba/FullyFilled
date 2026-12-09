import type { LatLng, SavedWalkPlan } from '@/services/ApiService';

/** Data yang dibawa dari layar rute ke layar jalan. */
export type ActiveWalk = {
  plan: SavedWalkPlan;
  /** Garis rute GeoJSON, urutan koordinat [lng, lat]. */
  geometry: number[][];
  destination: LatLng & { name: string };
};

/**
 * Penyimpanan di memori untuk sesi jalan yang sedang berlangsung. Cukup selama aplikasi
 * terbuka; garis rute terlalu besar untuk dikirim lewat parameter URL.
 */
const walks = new Map<string, ActiveWalk>();

export function putActiveWalk(walk: ActiveWalk): void {
  walks.clear();
  walks.set(walk.plan.id, walk);
}

export function getActiveWalk(planId: string): ActiveWalk | undefined {
  return walks.get(planId);
}
