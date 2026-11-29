import { useEffect, useState } from 'react';

import { ApiService, type LatLng, type Trail } from '@/services/ApiService';

export type TrailsState =
  | { status: 'loading' }
  | { status: 'ready'; trails: Trail[] }
  | { status: 'unavailable'; message: string };

/**
 * Trek wisata jalan kaki di sekitar `near`, dari API kelompok Salma (lewat backend kita).
 * Kalau layanan gagal, status "unavailable" dan layar tetap bisa dipakai tanpa trek.
 */
export function useTrails(near: LatLng): TrailsState {
  const [state, setState] = useState<TrailsState>({ status: 'loading' });
  // Dibulatkan supaya geseran GPS beberapa meter tidak memicu request baru.
  const lat = near.lat.toFixed(3);
  const lng = near.lng.toFixed(3);

  useEffect(() => {
    const controller = new AbortController();
    setState({ status: 'loading' });
    ApiService.trails({ near: { lat: Number(lat), lng: Number(lng) } }, controller.signal)
      .then((result) => {
        if (controller.signal.aborted) return;
        const trails = [...result.trails].sort(
          (a, b) => (a.distanceFromUserM ?? Infinity) - (b.distanceFromUserM ?? Infinity),
        );
        setState({ status: 'ready', trails });
      })
      .catch((error: unknown) => {
        if (controller.signal.aborted) return;
        const message = error instanceof Error ? error.message : 'Trek wisata belum bisa dimuat.';
        setState({ status: 'unavailable', message });
      });
    return () => controller.abort();
  }, [lat, lng]);

  return state;
}
