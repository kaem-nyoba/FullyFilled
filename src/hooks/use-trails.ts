import { useEffect, useState } from 'react';

import { ApiService, type LatLng, type TourPlace, type Trail, type TrailsResult } from '@/services/ApiService';
import { readCache, writeCache } from '@/services/cache';

export type TrailsState =
  | { status: 'loading' }
  /** `cachedAt` terisi bila datanya cadangan dari HP (server/API Salma sedang tidak bisa dihubungi). */
  | { status: 'ready'; places: TourPlace[]; trails: Trail[]; cachedAt?: number }
  | { status: 'unavailable'; message: string };

/** Tempat terdekat di atas. */
const sortPlaces = (places: TourPlace[]) => [...places].sort((a, b) => a.distanceM - b.distanceM);

/**
 * Tempat wisata dalam `radiusM` dari `near` + trek wisata terukur, dari API kelompok Salma
 * (lewat backend kita). Gagal → status "unavailable", layar lain tetap bisa dipakai.
 * `reloadKey` diganti untuk memuat ulang (tombol "Coba lagi").
 */
export function useTrails(near: LatLng, radiusM: number, reloadKey = 0): TrailsState {
  const [state, setState] = useState<TrailsState>({ status: 'loading' });
  // Dibulatkan supaya geseran GPS beberapa meter tidak memicu request baru.
  const lat = near.lat.toFixed(3);
  const lng = near.lng.toFixed(3);
  const cacheKey = `trails:${lat},${lng},${radiusM}`;

  useEffect(() => {
    const controller = new AbortController();
    setState({ status: 'loading' });
    ApiService.trails({ lat: Number(lat), lng: Number(lng) }, radiusM, controller.signal)
      .then((result) => {
        if (controller.signal.aborted) return;
        setState({ status: 'ready', places: sortPlaces(result.places), trails: result.trails });
        void writeCache(cacheKey, result);
      })
      .catch(async (error: unknown) => {
        if (controller.signal.aborted) return;
        // Gagal: pakai jawaban terakhir yang tersimpan di HP bila ada, supaya layar tetap berguna.
        const cached = await readCache<TrailsResult>(cacheKey);
        if (controller.signal.aborted) return;
        if (cached) {
          setState({
            status: 'ready',
            places: sortPlaces(cached.value.places),
            trails: cached.value.trails,
            cachedAt: cached.savedAt,
          });
          return;
        }
        const message = error instanceof Error ? error.message : 'Data wisata belum bisa dimuat.';
        setState({ status: 'unavailable', message });
      });
    return () => controller.abort();
  }, [lat, lng, radiusM, reloadKey, cacheKey]);

  return state;
}
