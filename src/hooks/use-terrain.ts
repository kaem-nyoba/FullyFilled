import { useEffect, useState } from 'react';

import type { LatLng } from '@/services/ApiService';
import { fetchTerrain, type RouteDestination, type Terrain } from '@/services/route-service';

/** Penilaian trek (landai/berbukit) dari `origin` ke `destination`. null = belum ada atau gagal. */
export function useTerrain(
  destination: RouteDestination | null,
  origin: LatLng | null,
): Terrain | null {
  const [terrain, setTerrain] = useState<Terrain | null>(null);

  useEffect(() => {
    setTerrain(null);
    if (!origin || !destination) return;
    const controller = new AbortController();

    fetchTerrain(destination, origin, controller.signal)
      .then((result) => {
        if (!controller.signal.aborted) setTerrain(result);
      })
      .catch(() => {
        // Fitur tambahan: kalau gagal, kartu trek cukup tidak ditampilkan.
      });

    return () => controller.abort();
  }, [destination, origin]);

  return terrain;
}
