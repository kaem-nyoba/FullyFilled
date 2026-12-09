import { useState } from 'react';

import {
  ApiError,
  ApiService,
  type ActivityType,
  type LatLng,
  type SavedWalkPlan,
} from '@/services/ApiService';
import { notify } from '@/utils/dialog';

export type WalkSession = {
  busy: boolean;
  /**
   * Simpan rencana jalan ke akun (POST /walk-plans), lalu panggil `onSaved` untuk membuka
   * layar jalan. Penyelesaian (PATCH /walk-plans/:id/complete) ada di layar jalan.
   */
  start: (
    input: { origin: LatLng; destination: LatLng; destinationName?: string; activity: ActivityType },
    onSaved: (plan: SavedWalkPlan) => void,
  ) => void;
};

export const walkErrorText = (error: unknown) =>
  error instanceof ApiError ? error.message : 'Ada masalah saat menghubungi server. Coba lagi sebentar.';

/** Tombol "Mulai jalan/lari" di layar rute, tersimpan di akun pengguna. */
export function useWalkSession(): WalkSession {
  const [busy, setBusy] = useState(false);

  const start: WalkSession['start'] = (input, onSaved) => {
    if (busy) return;
    setBusy(true);
    ApiService.createWalkPlan(input)
      .then(onSaved)
      .catch((error: unknown) => notify('Rencana belum tersimpan', walkErrorText(error)))
      .finally(() => setBusy(false));
  };

  return { busy, start };
}
