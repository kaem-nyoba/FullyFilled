import { Footprints } from 'lucide-react-native';
import { View } from 'react-native';

import { Skeleton } from '@/components/skeleton';
import { Badge } from '@/components/ui/badge';
import { Card } from '@/components/ui/card';
import { Text } from '@/components/ui/text';
import { colors } from '@/constants/theme';
import { formatDistance } from '@/data/places';
import type { ProgressState } from '@/hooks/use-progress-today';

/** Kartu "Jalan hari ini" di beranda: jarak menuju target harian + kalori terbakar. */
export function ProgressCard({ state }: { state: ProgressState }) {
  return (
    <Card style={{ gap: 10 }} testID="progress-card">
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
        <Footprints color={colors.primary} size={20} strokeWidth={2.4} />
        <Text style={{ flex: 1 }} variant="h3">
          Jalan hari ini
        </Text>
        {state.status === 'ready' ? (
          <Badge
            label={state.progress.remainingM === 0 ? 'Target tercapai' : `${state.progress.completedWalks}× selesai`}
            tone={state.progress.remainingM === 0 ? 'primary' : 'sun'}
          />
        ) : null}
      </View>

      {state.status === 'loading' ? <Skeleton height={12} radius={6} /> : null}

      {state.status === 'unavailable' ? (
        <Text color={colors.mutedForeground} variant="caption">
          Progres belum bisa dimuat. Periksa koneksi internetmu.
        </Text>
      ) : null}

      {state.status === 'ready' ? (
        <>
          <View
            accessibilityLabel={`${formatDistance(state.progress.walkedM)} dari ${formatDistance(state.progress.dailyTargetM)}`}
            style={{ height: 12, borderRadius: 6, backgroundColor: colors.mint, overflow: 'hidden' }}
          >
            <View
              style={{
                width: `${Math.min(100, (state.progress.walkedM / state.progress.dailyTargetM) * 100)}%`,
                height: '100%',
                borderRadius: 6,
                backgroundColor: colors.primary,
              }}
            />
          </View>
          <Text color={colors.mutedForeground} variant="caption">
            {`${formatDistance(state.progress.walkedM)} dari ${formatDistance(state.progress.dailyTargetM)} · ${state.progress.burnedKcal} kkal terbakar`}
          </Text>
        </>
      ) : null}
    </Card>
  );
}
