import { useFocusEffect } from 'expo-router';
import { useCallback, useState } from 'react';

import { ApiError, ApiService, type SavedWalkPlan } from '@/services/ApiService';

export type WalkPlansState =
  | { status: 'loading' }
  | { status: 'ready'; plans: SavedWalkPlan[] }
  | { status: 'unavailable'; message: string };

/**
 * Rencana olahraga yang tersimpan di akun (GET /walk-plans). Dimuat ulang setiap kali layar
 * dibuka lagi, supaya rencana yang baru disimpan dari halaman rute langsung muncul.
 */
export function useWalkPlans(): { state: WalkPlansState; reload: () => void } {
  const [state, setState] = useState<WalkPlansState>({ status: 'loading' });
  const [attempt, setAttempt] = useState(0);

  useFocusEffect(
    useCallback(() => {
      const controller = new AbortController();
      ApiService.listWalkPlans(controller.signal)
        .then(({ items }) => setState({ status: 'ready', plans: items }))
        .catch((error: unknown) => {
          if (controller.signal.aborted) return;
          const message =
            error instanceof ApiError ? error.message : 'Ada masalah saat menghubungi server.';
          setState({ status: 'unavailable', message });
        });
      return () => controller.abort();
    }, [attempt]),
  );

  return {
    state,
    reload: () => {
      setState({ status: 'loading' });
      setAttempt((value) => value + 1);
    },
  };
}
