import { useFocusEffect } from 'expo-router';
import { useCallback, useState } from 'react';

import { ApiService, type DailyProgress } from '@/services/ApiService';

export type ProgressState =
  | { status: 'loading' }
  | { status: 'ready'; progress: DailyProgress }
  | { status: 'unavailable' };

/**
 * Progres jalan hari ini dari akun (GET /progress/today). Dimuat ulang setiap kali layar
 * kembali dibuka, supaya langsung bertambah setelah menekan "Selesai" di layar rute.
 */
export function useProgressToday(): ProgressState {
  const [state, setState] = useState<ProgressState>({ status: 'loading' });

  useFocusEffect(
    useCallback(() => {
      const controller = new AbortController();
      ApiService.progressToday(controller.signal)
        .then((progress) => setState({ status: 'ready', progress }))
        .catch(() => {
          if (!controller.signal.aborted) setState({ status: 'unavailable' });
        });
      return () => controller.abort();
    }, []),
  );

  return state;
}
