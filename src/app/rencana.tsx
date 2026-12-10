import { useRouter } from 'expo-router';
import { useState } from 'react';
import { View } from 'react-native';

import { ACTIVITY_ICONS, ACTIVITY_LABELS } from '@/components/activity-picker';
import { IconTile, NyamHeadline, SectionTitle } from '@/components/blocks';
import { Nyam } from '@/components/nyam';
import { Screen } from '@/components/screen';
import { Skeleton } from '@/components/skeleton';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { cardSurface } from '@/components/ui/card';
import { Text } from '@/components/ui/text';
import { colors, radius } from '@/constants/theme';
import { formatDistance } from '@/data/places';
import { useWalkPlans } from '@/hooks/use-walk-plans';
import { walkErrorText } from '@/hooks/use-walk-session';
import { ApiService, type SavedWalkPlan } from '@/services/ApiService';
import { confirmAction, notify } from '@/utils/dialog';

const DATE = new Intl.DateTimeFormat('id-ID', { day: 'numeric', month: 'short', year: 'numeric' });

type PlanCardProps = {
  plan: SavedWalkPlan;
  /** Hanya dikirim untuk rencana yang belum selesai: memunculkan tombol "Tandai selesai". */
  onComplete?: () => void;
  /** true saat rencana ini sedang dikirim ke server. */
  completing?: boolean;
};

function PlanCard({ plan, onComplete, completing }: PlanCardProps) {
  const done = plan.status === 'completed';
  const place = plan.destinationName ?? 'Titik pilihanmu';
  const activity = ACTIVITY_LABELS[plan.activity];
  const facts = `${formatDistance(plan.distanceM)} · ±${plan.durationMin} mnt · ${plan.caloriesKcal} kkal`;
  const date = DATE.format(new Date(done && plan.completedAt ? plan.completedAt : plan.createdAt));

  return (
    <View style={[cardSurface, { gap: 12, padding: 12, borderRadius: radius.xl }]} testID={`plan-${plan.id}`}>
      <View
        accessibilityLabel={`${activity} ke ${place}, ${facts}. ${done ? `Selesai ${date}` : `Disimpan ${date}`}.`}
        accessible
        style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}
      >
        <IconTile icon={ACTIVITY_ICONS[plan.activity]} tone={done ? 'primary' : 'sky'} />
        <View style={{ flex: 1, gap: 4 }}>
          <Text numberOfLines={1} variant="bodyStrong">
            {place}
          </Text>
          <Text color={colors.mutedForeground} variant="caption">
            {`${activity} · ${facts}`}
          </Text>
          <Text color={colors.mutedForeground} variant="caption">
            {done ? `Selesai ${date}` : `Disimpan ${date}`}
          </Text>
        </View>
        <Badge label={done ? 'Selesai' : 'Rencana'} tone={done ? 'primary' : 'sun'} />
      </View>
      {onComplete ? (
        <Button
          disabled={completing}
          label={completing ? 'Menyimpan…' : 'Tandai selesai'}
          onPress={onComplete}
          testID={`plan-complete-${plan.id}`}
          variant="soft"
        />
      ) : null}
    </View>
  );
}

/** Rencana lari dan jalan yang tersimpan di akun. Dibuka dari carousel History di Beranda. */
export default function PlansScreen() {
  const router = useRouter();
  const { state, reload } = useWalkPlans();
  // ID rencana yang sedang dikirim ke server (null = tidak ada). Mencegah klik dobel.
  const [completingId, setCompletingId] = useState<string | null>(null);

  // PATCH /walk-plans/:id/complete. Server yang mengecek pemilik dan mencegah selesai dua kali.
  const completePlan = (plan: SavedWalkPlan) => {
    if (completingId !== null) return;
    setCompletingId(plan.id);
    ApiService.completeWalkPlan(plan.id)
      .then((result) => {
        const progress = result.progress;
        notify(
          'Rencana selesai',
          `Hari ini kamu sudah jalan ${formatDistance(progress.walkedM)} dari target ${formatDistance(progress.dailyTargetM)} dan membakar ${progress.burnedKcal} kkal.`,
        );
        reload(); // muat ulang daftar: rencana pindah ke bagian "Sudah selesai"
      })
      .catch((error: unknown) => notify('Belum bisa ditandai selesai', walkErrorText(error)))
      .finally(() => setCompletingId(null));
  };

  // Minta konfirmasi dulu, karena status "selesai" tidak bisa dibatalkan.
  const askComplete = (plan: SavedWalkPlan) => {
    confirmAction(
      'Tandai selesai?',
      'Jarak dan kalori rencana ini akan masuk ke progres hari ini, dan tidak bisa dibatalkan.',
      'Selesai',
      () => completePlan(plan),
    );
  };

  if (state.status === 'loading') {
    return (
      <Screen back testID="plans-loading" title="Rencanamu">
        {/* Nyam berlari selama rencana dimuat; animasinya mengikuti pengaturan kurangi gerakan. */}
        <View accessibilityLiveRegion="polite" style={{ alignItems: 'center', gap: 8 }}>
          <Nyam mood="run" width={260} />
          <Text center variant="h1">
            Lagi ambil rencanamu…
          </Text>
        </View>
        {[0, 1, 2].map((key) => (
          <Skeleton height={88} key={key} radius={radius.xl} />
        ))}
      </Screen>
    );
  }

  if (state.status === 'unavailable') {
    return (
      <Screen
        back
        footer={<Button label="Coba lagi" onPress={reload} testID="plans-retry" />}
        testID="plans-error"
        title="Rencanamu"
      >
        <NyamHeadline message={state.message} mood="sad" title="Rencanamu belum bisa dimuat" />
      </Screen>
    );
  }

  const planned = state.plans.filter((plan) => plan.status === 'planned');
  const completed = state.plans.filter((plan) => plan.status === 'completed');

  if (state.plans.length === 0) {
    return (
      <Screen
        back
        footer={
          <Button label="Cari tempat olahraga" onPress={() => router.navigate('/sekitar')} />
        }
        testID="plans-empty"
        title="Rencanamu"
      >
        <NyamHeadline
          message="Pilih tujuan di tab Sekitar, lalu simpan rencananya. Semuanya akan muncul di sini."
          mood="run"
          title="Belum ada rencana"
        />
      </Screen>
    );
  }

  return (
    <Screen back testID="plans" title="Rencanamu">
      {planned.length > 0 ? (
        <>
          <SectionTitle action={`${planned.length} rencana`} title="Akan dilakukan" />
          {planned.map((plan) => (
            <PlanCard
              completing={completingId === plan.id}
              key={plan.id}
              onComplete={() => askComplete(plan)}
              plan={plan}
            />
          ))}
        </>
      ) : null}
      {completed.length > 0 ? (
        <>
          <SectionTitle action={`${completed.length} selesai`} title="Sudah selesai" />
          {completed.map((plan) => (
            <PlanCard key={plan.id} plan={plan} />
          ))}
        </>
      ) : null}
    </Screen>
  );
}
