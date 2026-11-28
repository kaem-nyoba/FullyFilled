import { useLocalSearchParams, useRouter } from 'expo-router';
import {
  ArrowUp,
  Clock,
  CornerUpRight,
  Flag,
  Flame,
  Heart,
  Route as RouteIcon,
  type LucideIcon,
} from 'lucide-react-native';
import { View } from 'react-native';

import {
  ListRow,
  NyamHeadline,
  NyamSays,
  SectionTitle,
  StatRow,
  type Stat,
} from '@/components/blocks';
import { MapCard } from '@/components/map-card';
import { Nyam } from '@/components/nyam';
import { Screen } from '@/components/screen';
import { Skeleton } from '@/components/skeleton';
import { Button } from '@/components/ui/button';
import { Card, cardSurface } from '@/components/ui/card';
import { Text } from '@/components/ui/text';
import { colors, radius } from '@/constants/theme';
import { findPlaceById, formatDistance } from '@/data/places';
import { useRoute } from '@/hooks/use-route';
import type { RouteStepKind } from '@/services/route-service';
import { useAppState } from '@/state/app-state';
import { notify } from '@/utils/dialog';

const STEP_ICONS: Record<RouteStepKind, LucideIcon> = {
  straight: ArrowUp,
  'turn-right': CornerUpRight,
  arrive: Flag,
};

export default function RouteScreen() {
  const router = useRouter();
  const { id } = useLocalSearchParams<{ id: string }>();
  const { favorites, toggleFavorite } = useAppState();
  const place = findPlaceById(id);
  const { state, retry } = useRoute(id);
  const saved = favorites.places.includes(id);

  const backToList = () => (router.canGoBack() ? router.back() : router.replace('/sekitar'));

  const heading = (
    <View style={{ gap: 2 }}>
      <Text accessibilityRole="header" center variant="h1">
        {place ? `Rute ke ${place.name}` : 'Rute'}
      </Text>
      <Text center color={colors.mutedForeground} variant="caption">
        {place?.address ?? ''}
      </Text>
    </View>
  );

  if (state.status === 'error') {
    return (
      <Screen
        back
        footer={
          <>
            <Button label="Coba lagi" onPress={retry} testID="retry" />
            <Button label="Kembali ke daftar" onPress={backToList} variant="white" />
          </>
        }
        testID="route-error"
        title="Rute"
      >
        {heading}
        <NyamHeadline message={state.message} mood="sad" title="Rutenya belum ketemu" />
      </Screen>
    );
  }

  if (state.status === 'loading') {
    return (
      <Screen
        back
        footer={<Button disabled label="Mulai jalan" variant="soft" />}
        testID="route-loading"
        title="Rute"
      >
        {heading}
        <Card style={{ alignItems: 'center', gap: 4 }}>
          <Nyam mood="run" width={236} />
          <Text center variant="h1">
            Lagi cari rute…
          </Text>
          <Text center color={colors.mutedForeground}>
            Aku cek jalan kaki paling nyaman.
          </Text>
        </Card>
        {[0, 1, 2].map((key) => (
          <View
            key={key}
            style={[
              cardSurface,
              {
                flexDirection: 'row',
                alignItems: 'center',
                gap: 12,
                padding: 14,
                borderRadius: radius.lg,
              },
            ]}
          >
            <Skeleton height={32} radius={16} width={32} />
            <Skeleton height={12} radius={6} width={180} />
          </View>
        ))}
      </Screen>
    );
  }

  const { route } = state;
  const stats: Stat[] = [
    {
      label: 'Jarak rute',
      value: formatDistance(route.distanceMeters),
      icon: RouteIcon,
      tone: 'primary',
    },
    { label: 'Jalan kaki', value: `±${route.minutes} mnt`, icon: Clock, tone: 'sun' },
  ];
  if (route.caloriesKcal !== undefined) {
    stats.push({
      label: 'Kalori',
      value: `${Math.round(route.caloriesKcal)} kkal`,
      icon: Flame,
      tone: 'accent',
    });
  }

  return (
    <Screen
      back
      footer={
        <Button
          label="Mulai jalan"
          onPress={() =>
            notify('Selamat jalan!', 'Panduan langkah demi langkah belum tersedia di versi ini.')
          }
          testID="start-walking"
        />
      }
      right={{
        icon: Heart,
        filled: saved,
        label: saved ? 'Hapus dari favorit' : 'Simpan ke favorit',
        onPress: () => toggleFavorite('places', id),
        testID: 'toggle-favorite',
      }}
      testID="route-ready"
      title="Rute"
    >
      {heading}
      <MapCard height={220} label={route.destinationName} />
      <StatRow stats={stats} />
      <SectionTitle action={`${route.steps.length} langkah`} title="Petunjuk jalan" />
      {route.steps.map((step) => (
        <ListRow
          icon={STEP_ICONS[step.kind]}
          key={step.id}
          subtitle={formatDistance(step.distanceMeters)}
          title={step.instruction}
          tone={step.kind === 'arrive' ? 'accent' : 'primary'}
        />
      ))}
      <NyamSays
        message="Pakai sepatu yang nyaman, dan bawa air minum."
        mood="walk"
        title="Siap jalan?"
      />
    </Screen>
  );
}
