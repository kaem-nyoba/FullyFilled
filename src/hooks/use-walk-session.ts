import { useState } from 'react';

import { formatDistance } from '@/data/places';
import {
  ApiError,
  ApiService,
  type ActivityType,
  type LatLng,
  type SavedWalkPlan,
} from '@/services/ApiService';
import { notify } from '@/utils/dialog';

export type WalkSession = {
  plan: SavedWalkPlan | null;
  busy: boolean;
  /** Simpan rencana jalan ke akun (POST /walk-plans). */
  start: (input: { origin: LatLng; destination: LatLng; destinationName?: string; activity: ActivityType }) => void;
  /** Tandai selesai (PATCH /walk-plans/:id/complete) lalu tampilkan progres hari ini. */
  complete: () => void;
};

const errorText = (error: unknown) =>
  error instanceof ApiError ? error.message : 'Ada masalah saat menghubungi server. Coba lagi sebentar.';

/** Alur "Mulai jalan" → "Selesai" di layar rute, tersimpan di akun pengguna. */
export function useWalkSession(): WalkSession {
  const [plan, setPlan] = useState<SavedWalkPlan | null>(null);
  const [busy, setBusy] = useState(false);

  const start: WalkSession['start'] = (input) => {
    if (busy) return;
    setBusy(true);
    ApiService.createWalkPlan(input)
      .then((saved) => {
        setPlan(saved);
        notify(
          saved.activity === 'walk' ? 'Selamat jalan!' : 'Selamat lari!',
          `Rencana ${formatDistance(saved.distanceM)} tersimpan di akunmu. Tekan "Selesai" setelah sampai.`,
        );
      })
      .catch((error: unknown) => notify('Rencana belum tersimpan', errorText(error)))
      .finally(() => setBusy(false));
  };

  const complete: WalkSession['complete'] = () => {
    if (!plan || busy) return;
    setBusy(true);
    ApiService.completeWalkPlan(plan.id)
      .then(({ walkPlan, progress }) => {
        setPlan(walkPlan);
        const left =
          progress.remainingM > 0
            ? `Tinggal ${formatDistance(progress.remainingM)} lagi menuju target harian.`
            : 'Target jalan hari ini sudah tercapai!';
        notify(
          'Mantap, selesai!',
          `Hari ini: ${formatDistance(progress.walkedM)} dari ${formatDistance(progress.dailyTargetM)}, ${progress.burnedKcal} kkal terbakar. ${left}`,
        );
      })
      .catch((error: unknown) => notify('Belum bisa ditandai selesai', errorText(error)))
      .finally(() => setBusy(false));
  };

  return { plan, busy, start, complete };
}
