import { useLocalSearchParams, useRouter } from 'expo-router';
import {
  ArrowUp,
  Clock,
  CornerUpRight,
  Flag,
  Flame,
  Heart,
  Route as RouteIcon,
  Ruler,
  type LucideIcon,
} from 'lucide-react-native';
import { useMemo, useState } from 'react';
import { View } from 'react-native';

import { ActivityPicker } from '@/components/activity-picker';
import {
  ListRow,
  NyamHeadline,
  NyamSays,
  SectionTitle,
  StatRow,
  type Stat,
} from '@/components/blocks';
import { Nyam } from '@/components/nyam';
import { OsmMap, type MapMarker } from '@/components/osm-map';
import { Screen } from '@/components/screen';
import { Skeleton } from '@/components/skeleton';
import { StartPicker } from '@/components/start-picker';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, cardSurface } from '@/components/ui/card';
import { Text } from '@/components/ui/text';
import { colors, radius, type Tone } from '@/constants/theme';
import { formatDistance, USER_LOCATION } from '@/data/places';
import { useRoute } from '@/hooks/use-route';
import { useStartLocation } from '@/hooks/use-start-location';
import { useTerrain } from '@/hooks/use-terrain';
import { useWalkSession } from '@/hooks/use-walk-session';
import type { ActivityType } from '@/services/ApiService';
import {
  CUSTOM_DESTINATION_ID,
  destinationFromParams,
  type RouteStepKind,
} from '@/services/route-service';
import { useAppState } from '@/state/app-state';
import { putActiveWalk } from '@/state/walk-store';

const STEP_ICONS: Record<RouteStepKind, LucideIcon> = {
  straight: ArrowUp,
  'turn-right': CornerUpRight,
  arrive: Flag,
};

type TerrainLevel = 'flat' | 'moderate' | 'hilly';

const TERRAIN_TONES: Record<TerrainLevel, Tone> = {
  flat: 'primary',
  moderate: 'sun',
  hilly: 'accent',
};

const TERRAIN_BADGES: Record<TerrainLevel, string> = {
  flat: 'Rute landai · cocok untuk trek',
  moderate: 'Ada tanjakan',
  hilly: 'Rute berbukit',
};

const TERRAIN_MESSAGES: Record<TerrainLevel, string> = {
  flat: 'Rute yang kamu pilih cenderung datar, jadi nyaman untuk jalan santai maupun lari.',
  moderate:
    'Rute yang kamu pilih punya beberapa tanjakan dan turunan. Aktivitasmu akan terasa sedikit lebih berat.',
  hilly:
    'Rute yang kamu pilih memiliki elevasi yang tidak rata, ini akan memperberat aktivitasmu. Atur tempo dan istirahat bila perlu.',
};

export default function RouteScreen() {
  const router = useRouter();
  const { id, lat, lng } = useLocalSearchParams<{ id: string; lat?: string; lng?: string }>();
  const { favorites, toggleFavorite, startChoice, setStartChoice } = useAppState();
  // useMemo: objek tujuan hanya dibuat ulang bila parameternya berubah, supaya rute tidak dimuat ulang terus.
  const destination = useMemo(() => destinationFromParams(id, lat, lng), [id, lat, lng]);
  const isCustom = destination?.id === CUSTOM_DESTINATION_ID;
  const start = useStartLocation();
  const origin = start.status === 'ready' ? start.origin : null;
  const { state, retry } = useRoute(destination, origin);
  const terrain = useTerrain(destination, origin);
  const [activity, setActivity] = useState<ActivityType>('walk');
  const session = useWalkSession();
  const saved = favorites.places.includes(id);

  const backToList = () => (router.canGoBack() ? router.back() : router.replace('/sekitar'));

  const heading = (
    <View style={{ gap: 12 }}>
      <View style={{ gap: 2 }}>
        <Text accessibilityRole="header" center variant="h1">
          {destination ? `Rute ke ${destination.name}` : 'Rute'}
        </Text>
        <Text center color={colors.mutedForeground} variant="caption">
          {destination?.address ?? ''}
        </Text>
      </View>
      <StartPicker
        choice={startChoice}
        label={start.status === 'ready' ? start.label : ''}
        locating={start.status === 'locating'}
        center={origin ?? { lat: destination?.lat ?? USER_LOCATION.lat, lng: destination?.lng ?? USER_LOCATION.lng }}
        notice={start.status === 'ready' ? start.notice : undefined}
        onChoose={setStartChoice}
      />
    </View>
  );

  if (!destination || state.status === 'error') {
    return (
      <Screen
        back
        footer={
          <>
            {destination ? <Button label="Coba lagi" onPress={retry} testID="retry" /> : null}
            <Button label="Kembali" onPress={backToList} variant="white" />
          </>
        }
        testID="route-error"
        title="Rute"
      >
        {heading}
        <NyamHeadline
          message={
            state.status === 'error' && destination
              ? state.message
              : 'Tujuannya tidak dikenali. Pilih lagi dari peta atau daftar tempat.'
          }
          mood="sad"
          title="Rutenya belum ketemu"
        />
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
            {start.status === 'locating' ? 'Lagi cari lokasimu…' : 'Lagi cari rute…'}
          </Text>
          <Text center color={colors.mutedForeground}>
            {start.status === 'locating'
              ? 'Izinkan akses lokasi, atau ganti titik awal di atas.'
              : 'Aku cek jalan kaki paling nyaman.'}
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
                padding: 16,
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
  const selected =
    route.activities.find((item) => item.activity === activity) ?? route.activities[0];
  const minutes = selected?.durationMin ?? route.minutes;
  const calories = selected?.caloriesKcal ?? route.caloriesKcal;
  const stats: Stat[] = [
    {
      label: 'Jarak rute',
      value: formatDistance(route.distanceMeters),
      icon: RouteIcon,
      tone: 'primary',
    },
    { label: selected?.label ?? 'Jalan kaki', value: `±${minutes} mnt`, icon: Clock, tone: 'sun' },
  ];
  if (calories !== undefined) {
    stats.push({
      label: 'Kalori',
      value: `${Math.round(calories)} kkal`,
      icon: Flame,
      tone: 'accent',
    });
  }
  const running = selected !== undefined && selected.activity !== 'walk';
  const markers: MapMarker[] = [
    {
      id: destination.id,
      kind: 'destination',
      label: isCustom ? 'Titik akhir' : destination.name,
      lat: destination.lat,
      lng: destination.lng,
    },
  ];
  if (start.status === 'ready') {
    markers.unshift({ id: 'origin', kind: 'origin', label: `Mulai: ${start.label}`, ...start.origin });
  }

  return (
    <Screen
      back
      footer={
        <Button
          disabled={session.busy || !origin}
          label={session.busy ? 'Menyimpan…' : running ? 'Mulai lari' : 'Mulai jalan'}
          onPress={() => {
            if (!origin) return;
            const target = { lat: destination.lat, lng: destination.lng };
            session.start(
              {
                origin,
                destination: target,
                destinationName: isCustom ? undefined : destination.name,
                activity: selected?.activity ?? 'walk',
              },
              (plan) => {
                // Tanpa garis dari server (rute cadangan), pakai garis lurus awal → tujuan.
                const geometry =
                  route.geometry.length > 1
                    ? route.geometry
                    : [
                        [origin.lng, origin.lat],
                        [target.lng, target.lat],
                      ];
                putActiveWalk({
                  plan,
                  geometry,
                  destination: { ...target, name: isCustom ? 'Titik akhir' : destination.name },
                });
                router.push({ pathname: '/jalan/[id]', params: { id: plan.id } });
              },
            );
          }}
          testID="start-walking"
        />
      }
      right={
        isCustom
          ? undefined
          : {
              icon: Heart,
              filled: saved,
              label: saved ? 'Hapus dari favorit' : 'Simpan ke favorit',
              onPress: () => toggleFavorite('places', id),
              testID: 'toggle-favorite',
            }
      }
      testID="route-ready"
      title="Rute"
    >
      {heading}
      <OsmMap
        accessibilityLabel={`Peta rute ke ${destination.name}`}
        center={{ lat: destination.lat, lng: destination.lng }}
        fit
        height={260}
        line={route.geometry}
        markers={markers}
        testID="route-map"
        viewKey={`${route.geometry.length}:${destination.lat},${destination.lng}:${origin?.lat},${origin?.lng}`}
      />
      {terrain ? (
        <Card style={{ gap: 8 }} testID="terrain">
          <Badge label={TERRAIN_BADGES[terrain.level]} tone={TERRAIN_TONES[terrain.level]} />
          <Text>{TERRAIN_MESSAGES[terrain.level]}</Text>
          <Text color={colors.mutedForeground} variant="caption">
            {`Total naik ${terrain.elevationGainM} m dan turun ${terrain.elevationLossM} m sepanjang ${formatDistance(route.distanceMeters)}. Data elevasi: Open-Meteo.com`}
          </Text>
        </Card>
      ) : null}
      {route.activities.length > 0 ? (
        <>
          <SectionTitle title="Mau jalan atau lari?" />
          <ActivityPicker
            activities={route.activities}
            onChange={setActivity}
            value={selected?.activity ?? 'walk'}
          />
        </>
      ) : null}
      <StatRow stats={stats} />
      {route.calorieMethod === 'personalized' ? (
        <Text color={colors.mutedForeground} testID="calorie-method" variant="caption">
          Kalori dihitung dari berat, tinggi, umur, dan jenis kelaminmu.
        </Text>
      ) : (
        <ListRow
          icon={Ruler}
          onPress={() => router.navigate('/target')}
          subtitle="Isi tinggi, umur, dan jenis kelamin di tab Target"
          testID="calorie-method"
          title="Kalori masih estimasi umum"
          tone="sky"
          trailing="Isi"
        />
      )}
      {route.steps.length > 0 ? (
        <>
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
        </>
      ) : null}
      <NyamSays
        message="Pakai sepatu yang nyaman, dan bawa air minum."
        mood="walk"
        title="Siap jalan?"
      />
    </Screen>
  );
}
