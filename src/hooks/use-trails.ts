import { useEffect, useState } from 'react';

import { ApiService, type LatLng, type TourPlace, type Trail } from '@/services/ApiService';

export type TrailsState =
  | { status: 'loading' }
  | { status: 'ready'; places: TourPlace[]; trails: Trail[] }
  | { status: 'unavailable'; message: string };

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

  useEffect(() => {
    const controller = new AbortController();
    setState({ status: 'loading' });
    ApiService.trails({ lat: Number(lat), lng: Number(lng) }, radiusM, controller.signal)
      .then((result) => {
        if (controller.signal.aborted) return;
        // Tempat terdekat di atas.
        const places = [...result.places].sort((a, b) => a.distanceM - b.distanceM);
        setState({ status: 'ready', places, trails: result.trails });
      })
      .catch((error: unknown) => {
        if (controller.signal.aborted) return;
        const message = error instanceof Error ? error.message : 'Data wisata belum bisa dimuat.';
        setState({ status: 'unavailable', message });
      });
    return () => controller.abort();
  }, [lat, lng, radiusM, reloadKey]);

  return state;
}
