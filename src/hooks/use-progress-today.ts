import { useFocusEffect } from 'expo-router';
import { useCallback, useState } from 'react';

import { ApiError, ApiService, type DailyProgress } from '@/services/ApiService';

export type ProgressState =
  | { status: 'loading' }
  | { status: 'ready'; progress: DailyProgress }
  | { status: 'unavailable'; message: string };

/**
 * Progres jalan hari ini dari akun (GET /progress/today). Dimuat ulang setiap kali layar
 * kembali dibuka, supaya langsung bertambah setelah sampai di tujuan pada mode jalan.
 */
export function useProgressToday(): ProgressState {
  const [state, setState] = useState<ProgressState>({ status: 'loading' });

  useFocusEffect(
    useCallback(() => {
      const controller = new AbortController();
      ApiService.progressToday(controller.signal)
        .then((progress) => setState({ status: 'ready', progress }))
        .catch((error: unknown) => {
          if (controller.signal.aborted) return;
          const message =
            error instanceof ApiError ? error.message : 'Ada masalah saat menghubungi server.';
          setState({ status: 'unavailable', message: `Progres belum bisa dimuat. ${message}` });
        });
      return () => controller.abort();
    }, []),
  );

  return state;
}
