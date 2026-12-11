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
  NyamMascot,
  ProLock,
  SectionTitle,
  StatRow,
  type Stat,
} from '@/components/blocks';
import { LiveRun, readPositionNearStart } from '@/components/live-run';
import { Nyam } from '@/components/nyam';
import { OsmMap, type MapMarker, type MapPoint } from '@/components/osm-map';
import { Screen } from '@/components/screen';
import { Skeleton } from '@/components/skeleton';
import { Button } from '@/components/ui/button';
import { Card, cardSurface } from '@/components/ui/card';
import { Sheet } from '@/components/ui/sheet';
import { Text } from '@/components/ui/text';
import { colors, radius, tones, type Tone } from '@/constants/theme';
import { formatDistance } from '@/data/places';
import { useRoute } from '@/hooks/use-route';
import { useStartLocation } from '@/hooks/use-start-location';
import { useTerrain } from '@/hooks/use-terrain';
import { useWalkSession } from '@/hooks/use-walk-session';
import type { ActivityType, SavedWalkPlan } from '@/services/ApiService';
import {
  CUSTOM_DESTINATION_ID,
  destinationFromParams,
  type RouteStepKind,
} from '@/services/route-service';
import { useAppState } from '@/state/app-state';
import { notify } from '@/utils/dialog';

const STEP_ICONS: Record<RouteStepKind, LucideIcon> = {
  straight: ArrowUp,
  'turn-right': CornerUpRight,
  arrive: Flag,
};

type TerrainLevel = 'flat' | 'moderate' | 'hilly';

/** Hasil tombol "Simpan rencana", ditampilkan di pop up. */
type SaveResult = { kind: 'saved'; plan: SavedWalkPlan } | { kind: 'failed'; message: string };

const TERRAIN_TONES: Record<TerrainLevel, Tone> = {
  flat: 'primary',
  moderate: 'sun',
  hilly: 'accent',
};

/** Kesimpulan keadaan trek di kotak besar: "RUTE DATAR", "RUTE MENANJAK", "RUTE BERBUKIT". */
const TERRAIN_TITLES: Record<TerrainLevel, string> = {
  flat: 'DATAR',
  moderate: 'MENANJAK',
  hilly: 'BERBUKIT',
};

const TERRAIN_MESSAGES: Record<TerrainLevel, string> = {
  flat: 'Jalurnya cenderung datar. Nyaman untuk jalan santai maupun lari.',
  moderate: 'Ada beberapa tanjakan dan turunan. Aktivitasmu terasa sedikit lebih berat.',
  hilly: 'Elevasinya naik-turun cukup banyak. Atur tempo dan istirahat bila perlu.',
};

export default function RouteScreen() {
  const router = useRouter();
  const { id, lat, lng, name } = useLocalSearchParams<{ id: string; lat?: string; lng?: string; name?: string }>();
  const { favorites, toggleFavorite, isPro } = useAppState();
  // useMemo: objek tujuan hanya dibuat ulang bila parameternya berubah, supaya rute tidak dimuat ulang terus.
  const destination = useMemo(() => destinationFromParams(id, lat, lng, name), [id, lat, lng, name]);
  const isCustom = destination?.id === CUSTOM_DESTINATION_ID;
  // Nama tujuan yang disimpan: tempat dari daftar, atau titik bernama (mis. tempat wisata Salma).
  let placeName: string | undefined = destination?.name;
  if (isCustom && !name) placeName = undefined;
  const start = useStartLocation();
  const origin = start.status === 'ready' ? start.origin : null;
  const { state, retry } = useRoute(destination, origin);
  // Penilaian trek fitur Pro: pengguna gratis tidak memanggil API trek.
  const terrain = useTerrain(isPro ? destination : null, origin);
  const [activity, setActivity] = useState<ActivityType>('walk');
  // Aktivitas yang rencananya sudah disimpan; tombol nonaktif sampai aktivitas diganti.
  const [savedActivity, setSavedActivity] = useState<ActivityType | null>(null);
  const [saveResult, setSaveResult] = useState<SaveResult | null>(null);
  const session = useWalkSession();
  // Posisi saat mulai lari; diisi → layar lari peta penuh terbuka.
  const [runStart, setRunStart] = useState<MapPoint | null>(null);
  const [checkingStart, setCheckingStart] = useState(false);
  const saved = favorites.places.includes(id);

  const backToList = () => (router.canGoBack() ? router.back() : router.replace('/sekitar'));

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
        footer={<Button disabled label="Simpan rencana" variant="soft" />}
        testID="route-loading"
        title="Rute"
      >
        <Card style={{ alignItems: 'center', gap: 4 }}>
          <Nyam mood="run" width={236} />
          <Text center variant="h1">
            {start.status === 'locating' ? 'Lagi cari lokasimu…' : 'Lagi cari rute…'}
          </Text>
          <Text center color={colors.mutedForeground}>
            {start.status === 'locating'
              ? 'Izinkan akses lokasi, atau pilih titik awal di tab Sekitar.'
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
  const currentActivity: ActivityType = selected?.activity ?? 'walk';
  const alreadySaved = savedActivity === currentActivity;
  let saveLabel = 'Simpan rencana';
  if (alreadySaved) saveLabel = 'Rencana tersimpan';
  if (session.busy) saveLabel = 'Menyimpan…';
  const activityLabel = selected?.label ?? 'Jalan santai';

  // Simpan rencana olahraga ke akun pengguna (POST /walk-plans → koleksi walk_plans).
  const savePlan = () => {
    if (!origin) return;
    session.start(
      {
        origin,
        destination: { lat: destination.lat, lng: destination.lng },
        destinationName: placeName,
        activity: currentActivity,
      },
      (plan) => {
        setSavedActivity(currentActivity);
        setSaveResult({ kind: 'saved', plan });
      },
      (message) => setSaveResult({ kind: 'failed', message }),
    );
  };

  // Langsung lari: hanya bila pengguna sedang dekat titik awal rute.
  const startRun = () => {
    setCheckingStart(true);
    readPositionNearStart(route.geometry)
      .then(setRunStart)
      .catch((error: unknown) => {
        const message = error instanceof Error ? error.message : 'Lokasimu belum terbaca.';
        notify('Belum bisa mulai lari', message);
      })
      .finally(() => setCheckingStart(false));
  };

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
  const markers: MapMarker[] = [
    {
      id: destination.id,
      kind: 'destination',
      label: placeName ?? 'Titik akhir',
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
        <>
          <Button
            disabled={checkingStart || route.geometry.length === 0}
            label={checkingStart ? 'Cek lokasimu…' : 'Mulai sekarang'}
            onPress={startRun}
            testID="start-run"
          />
          <Button
            disabled={session.busy || !origin || alreadySaved}
            label={saveLabel}
            onPress={savePlan}
            testID="save-plan"
            variant="white"
          />
        </>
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
        <Card style={{ flexDirection: 'row', alignItems: 'stretch', gap: 12 }} testID="terrain">
          {/* Kotak besar: kesimpulan keadaan trek. */}
          <View
            style={{
              width: 116,
              justifyContent: 'center',
              alignItems: 'center',
              paddingVertical: 16,
              paddingHorizontal: 8,
              borderRadius: radius.lg,
              backgroundColor: tones[TERRAIN_TONES[terrain.level]].bg,
            }}
          >
            <Text center color={tones[TERRAIN_TONES[terrain.level]].fg} variant="label">
              RUTE
            </Text>
            <Text center color={tones[TERRAIN_TONES[terrain.level]].fg} variant="h3">
              {TERRAIN_TITLES[terrain.level]}
            </Text>
          </View>
          {/* Kanan: penjelasan singkat. */}
          <View style={{ flex: 1, gap: 8, justifyContent: 'center' }}>
            <Text>{TERRAIN_MESSAGES[terrain.level]}</Text>
            <Text color={colors.mutedForeground} variant="caption">
              {`Elevation gain: ${terrain.elevationGainM} m\nElevation loss: ${terrain.elevationLossM} m`}
            </Text>
          </View>
        </Card>
      ) : null}
      {isPro ? null : <ProLock testID="terrain-locked" title="Penilaian trek rute" />}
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
      <NyamMascot mood="walk" />
      {runStart ? (
        <LiveRun
          activityLabel={activityLabel}
          destination={{ lat: destination.lat, lng: destination.lng, name: placeName ?? 'Titik akhir' }}
          line={route.geometry}
          onClose={() => setRunStart(null)}
          start={runStart}
          totalKcal={calories ?? 0}
          totalM={route.distanceMeters}
        />
      ) : null}
      <Sheet onClose={() => setSaveResult(null)} testID="save-result" visible={saveResult !== null}>
        {saveResult ? (
          <SaveResultContent
            activityLabel={activityLabel}
            onClose={() => setSaveResult(null)}
            onRetry={() => {
              setSaveResult(null);
              savePlan();
            }}
            result={saveResult}
          />
        ) : null}
      </Sheet>
    </Screen>
  );
}

/** Isi pop up setelah "Simpan rencana": ringkasan rencana bila berhasil, atau pesan gagal. */
function SaveResultContent({
  result,
  activityLabel,
  onClose,
  onRetry,
}: {
  result: SaveResult;
  activityLabel: string;
  onClose: () => void;
  onRetry: () => void;
}) {
  if (result.kind === 'failed') {
    return (
      <View style={{ gap: 16 }}>
        <NyamHeadline message={result.message} mood="sad" title="Rencana belum tersimpan" width={170} />
        <Button label="Coba lagi" onPress={onRetry} testID="save-retry" />
        <Button label="Tutup" onPress={onClose} variant="white" />
      </View>
    );
  }

  const { plan } = result;
  const place = plan.destinationName ?? 'titik pilihanmu';
  const stats: Stat[] = [
    { label: 'Jarak', value: formatDistance(plan.distanceM), icon: RouteIcon, tone: 'primary' },
    { label: 'Durasi', value: `±${plan.durationMin} mnt`, icon: Clock, tone: 'sun' },
    { label: 'Kalori', value: `${Math.round(plan.caloriesKcal)} kkal`, icon: Flame, tone: 'accent' },
  ];

  return (
    <View style={{ gap: 16 }}>
      <NyamHeadline
        celebrateKey={plan.id}
        message={`Rencana ${activityLabel.toLowerCase()} ke ${place} sudah masuk ke akunmu.`}
        mood="cheer"
        title="Rencana tersimpan!"
        width={170}
      />
      <StatRow stats={stats} />
      <Button label="Oke, sip!" onPress={onClose} testID="save-ok" />
    </View>
  );
}
