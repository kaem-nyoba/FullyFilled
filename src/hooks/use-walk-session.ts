import { useState } from 'react';

import {
  ApiError,
  ApiService,
  type ActivityType,
  type LatLng,
  type SavedWalkPlan,
} from '@/services/ApiService';

export type WalkSession = {
  busy: boolean;
  /**
   * Simpan rencana olahraga ke akun (POST /walk-plans). Berhasil → `onSaved(plan)`,
   * gagal → `onFailed(pesan)`. Layar yang menampilkan pop up-nya.
   */
  start: (
    input: { origin: LatLng; destination: LatLng; destinationName?: string; activity: ActivityType },
    onSaved: (plan: SavedWalkPlan) => void,
    onFailed: (message: string) => void,
  ) => void;
};

export const walkErrorText = (error: unknown) =>
  error instanceof ApiError ? error.message : 'Ada masalah saat menghubungi server. Coba lagi sebentar.';

/** Tombol "Simpan rencana" di layar rute, tersimpan di akun pengguna. */
export function useWalkSession(): WalkSession {
  const [busy, setBusy] = useState(false);

  const start: WalkSession['start'] = (input, onSaved, onFailed) => {
    if (busy) return;
    setBusy(true);
    ApiService.createWalkPlan(input)
      .then(onSaved)
      .catch((error: unknown) => onFailed(walkErrorText(error)))
      .finally(() => setBusy(false));
  };

  return { busy, start };
}
