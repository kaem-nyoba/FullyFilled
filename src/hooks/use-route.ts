import { useCallback, useEffect, useState } from 'react';

import type { LatLng } from '@/services/ApiService';
import { fetchRoute, type RouteDestination, type RouteResult } from '@/services/route-service';
import { useAppState } from '@/state/app-state';

export type RouteState =
  | { status: 'loading' }
  | { status: 'ready'; route: RouteResult }
  | { status: 'error'; message: string };

/**
 * Memuat rute dari `origin` ke `destination`, dengan status memuat, siap, dan gagal, plus coba lagi.
 * Selama `origin` atau `destination` masih null, status tetap "loading".
 */
export function useRoute(
  destination: RouteDestination | null,
  origin: LatLng | null,
): { state: RouteState; retry: () => void } {
  const [state, setState] = useState<RouteState>({ status: 'loading' });
  const [attempt, setAttempt] = useState(0);
  const { profile } = useAppState();
  const weightKg = profile?.currentKg;
  const body = profile?.body ?? null;

  useEffect(() => {
    if (!origin || !destination) return;
    const controller = new AbortController();
    setState({ status: 'loading' });

    fetchRoute(destination, { origin, signal: controller.signal, weightKg, body })
      .then((route) => setState({ status: 'ready', route }))
      .catch((error: unknown) => {
        if (controller.signal.aborted) return;
        setState({
          status: 'error',
          message: error instanceof Error ? error.message : 'Rutenya belum ketemu.',
        });
      });

    return () => controller.abort();
  }, [destination, origin, attempt, weightKg, body]);

  const retry = useCallback(() => {
    setState({ status: 'loading' });
    setAttempt((value) => value + 1);
  }, []);

  return { state, retry };
}
