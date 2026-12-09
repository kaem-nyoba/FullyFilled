import { useRouter } from 'expo-router';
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
import type { SavedWalkPlan } from '@/services/ApiService';

const DATE = new Intl.DateTimeFormat('id-ID', { day: 'numeric', month: 'short', year: 'numeric' });

function PlanCard({ plan }: { plan: SavedWalkPlan }) {
  const done = plan.status === 'completed';
  const place = plan.destinationName ?? 'Titik pilihanmu';
  const activity = ACTIVITY_LABELS[plan.activity];
  const facts = `${formatDistance(plan.distanceM)} · ±${plan.durationMin} mnt · ${plan.caloriesKcal} kkal`;
  const date = DATE.format(new Date(done && plan.completedAt ? plan.completedAt : plan.createdAt));

  return (
    <View
      accessibilityLabel={`${activity} ke ${place}, ${facts}. ${done ? `Selesai ${date}` : `Disimpan ${date}`}.`}
      accessible
      style={[
        cardSurface,
        { flexDirection: 'row', alignItems: 'center', gap: 12, padding: 12, borderRadius: radius.xl },
      ]}
      testID={`plan-${plan.id}`}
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
  );
}

/** Rencana lari dan jalan yang tersimpan di akun. Dibuka dari carousel History di Beranda. */
export default function PlansScreen() {
  const router = useRouter();
  const { state, reload } = useWalkPlans();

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
            <PlanCard key={plan.id} plan={plan} />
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
