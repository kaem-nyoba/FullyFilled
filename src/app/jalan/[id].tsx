import * as Location from 'expo-location';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { Clock, Flame, Footprints, Route as RouteIcon } from 'lucide-react-native';
import { useEffect, useRef, useState } from 'react';
import { BackHandler, StyleSheet, View, useWindowDimensions } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { StatRow } from '@/components/blocks';
import { Nyam } from '@/components/nyam';
import { OsmMap, type MapMarker } from '@/components/osm-map';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Sheet } from '@/components/ui/sheet';
import { Text } from '@/components/ui/text';
import { colors } from '@/constants/theme';
import { formatDistance } from '@/data/places';
import { walkErrorText } from '@/hooks/use-walk-session';
import { ApiService, type DailyProgress, type LatLng, type SavedWalkPlan } from '@/services/ApiService';
import { getActiveWalk, type ActiveWalk } from '@/state/walk-store';
import { confirmAction } from '@/utils/dialog';

/** Dianggap sampai bila jarak ke tujuan kurang dari ini. */
const ARRIVE_RADIUS_M = 30;
/** Posisi GPS yang lebih kabur dari ini diabaikan, supaya jarak tempuh tidak melonjak. */
const MAX_ACCURACY_M = 50;

// ---------- Geometri ----------

/** Jarak dua titik di permukaan bumi (rumus haversine), dalam meter. */
function haversine(a: LatLng, b: LatLng): number {
  const R = 6371000;
  const rad = Math.PI / 180;
  const dLat = (b.lat - a.lat) * rad;
  const dLng = (b.lng - a.lng) * rad;
  const h =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(a.lat * rad) * Math.cos(b.lat * rad) * Math.sin(dLng / 2) ** 2;
  return 2 * R * Math.asin(Math.sqrt(h));
}

const toLatLng = ([lng, lat]: number[]): LatLng => ({ lat, lng });

function lineLength(line: number[][]): number {
  let total = 0;
  for (let i = 1; i < line.length; i += 1) total += haversine(toLatLng(line[i - 1]), toLatLng(line[i]));
  return total;
}

/**
 * Potongan garis rute dari titik terdekat dengan pengguna sampai finish. Titik terdekat dicari
 * per segmen (proyeksi tegak lurus), dengan pendekatan datar yang cukup untuk jarak pendek.
 */
function remainingLine(geometry: number[][], user: LatLng): number[][] {
  const mPerLat = 110540;
  const mPerLng = 111320 * Math.cos((user.lat * Math.PI) / 180);
  const toXY = ([lng, lat]: number[]) => [(lng - user.lng) * mPerLng, (lat - user.lat) * mPerLat];

  let best = { index: 0, point: geometry[0], dist: Infinity };
  for (let i = 0; i < geometry.length - 1; i += 1) {
    const [ax, ay] = toXY(geometry[i]);
    const [bx, by] = toXY(geometry[i + 1]);
    const dx = bx - ax;
    const dy = by - ay;
    const len2 = dx * dx + dy * dy;
    const t = len2 === 0 ? 0 : Math.min(1, Math.max(0, -(ax * dx + ay * dy) / len2));
    const px = ax + t * dx;
    const py = ay + t * dy;
    const dist = Math.hypot(px, py);
    if (dist < best.dist) {
      best = {
        index: i,
        point: [user.lng + px / mPerLng, user.lat + py / mPerLat],
        dist,
      };
    }
  }
  return [best.point, ...geometry.slice(best.index + 1)];
}

function formatElapsed(totalSeconds: number): string {
  const h = Math.floor(totalSeconds / 3600);
  const m = Math.floor((totalSeconds % 3600) / 60);
  const s = totalSeconds % 60;
  const pad = (n: number) => String(n).padStart(2, '0');
  return h > 0 ? `${h}:${pad(m)}:${pad(s)}` : `${pad(m)}:${pad(s)}`;
}

// ---------- Layar ----------

type Phase =
  | { kind: 'locating' }
  | { kind: 'tracking' }
  | { kind: 'denied' }
  | { kind: 'finishing' }
  | { kind: 'finished'; walkPlan: SavedWalkPlan; progress: DailyProgress }
  | { kind: 'finish-failed'; message: string }
  | { kind: 'stopped' };

export default function WalkScreen() {
  const router = useRouter();
  const { id } = useLocalSearchParams<{ id: string }>();
  const walk = getActiveWalk(id);

  const leave = () => (router.canGoBack() ? router.back() : router.replace('/sekitar'));

  if (!walk) {
    return (
      <View style={[styles.center, { backgroundColor: colors.background }]}>
        <Nyam mood="confused" width={180} />
        <Text center variant="h3">
          Sesi jalan ini sudah berakhir
        </Text>
        <Text center color={colors.mutedForeground}>
          Buka lagi rutenya, lalu tekan Mulai jalan.
        </Text>
        <Button label="Kembali" onPress={leave} />
      </View>
    );
  }
  return <WalkSessionView onLeave={leave} walk={walk} />;
}

function WalkSessionView({ walk, onLeave }: { walk: ActiveWalk; onLeave: () => void }) {
  const insets = useSafeAreaInsets();
  const { height } = useWindowDimensions();
  const { plan, geometry, destination } = walk;

  const [phase, setPhase] = useState<Phase>({ kind: 'locating' });
  const [position, setPosition] = useState<LatLng | null>(null);
  const [walkedM, setWalkedM] = useState(0);
  const [elapsed, setElapsed] = useState(0);

  const startedAt = useRef(Date.now());
  const lastFix = useRef<LatLng | null>(null);
  // Ref supaya callback GPS tahu fase terbaru tanpa berlangganan ulang.
  const active = useRef(true);

  const finish = () => {
    if (!active.current) return;
    active.current = false;
    setPhase({ kind: 'finishing' });
    ApiService.completeWalkPlan(plan.id)
      .then(({ walkPlan, progress }) => setPhase({ kind: 'finished', walkPlan, progress }))
      .catch((error: unknown) => setPhase({ kind: 'finish-failed', message: walkErrorText(error) }));
  };
  const finishRef = useRef(finish);
  finishRef.current = finish;

  // Lacak posisi selama layar terbuka.
  useEffect(() => {
    let subscription: Location.LocationSubscription | null = null;
    let cancelled = false;

    (async () => {
      const permission = await Location.requestForegroundPermissionsAsync();
      if (cancelled) return;
      if (!permission.granted) {
        setPhase({ kind: 'denied' });
        return;
      }
      setPhase({ kind: 'tracking' });
      const sub = await Location.watchPositionAsync(
        { accuracy: Location.Accuracy.High, distanceInterval: 5 },
        ({ coords }) => {
          if (!active.current) return;
          if (coords.accuracy !== null && coords.accuracy > MAX_ACCURACY_M) return;
          const here = { lat: coords.latitude, lng: coords.longitude };
          if (lastFix.current) {
            const step = haversine(lastFix.current, here);
            setWalkedM((total) => total + step);
          }
          lastFix.current = here;
          setPosition(here);
          if (haversine(here, destination) < ARRIVE_RADIUS_M) finishRef.current();
        },
      );
      if (cancelled) sub.remove();
      else subscription = sub;
    })().catch(() => {
      if (!cancelled) setPhase({ kind: 'denied' });
    });

    return () => {
      cancelled = true;
      subscription?.remove();
    };
  }, [destination]);

  // Waktu berjalan, berhenti saat sesi selesai.
  const ticking = phase.kind === 'tracking' || phase.kind === 'locating';
  useEffect(() => {
    if (!ticking) return;
    const timer = setInterval(
      () => setElapsed(Math.floor((Date.now() - startedAt.current) / 1000)),
      1000,
    );
    return () => clearInterval(timer);
  }, [ticking]);

  const askStop = () => {
    confirmAction(
      'Akhiri sesi?',
      'Jalan yang belum sampai tujuan tidak ditambahkan ke progres harian.',
      'Akhiri',
      () => {
        active.current = false;
        setPhase({ kind: 'stopped' });
      },
    );
  };

  // Tombol kembali Android: tanya dulu selama sesi masih berjalan.
  const backRef = useRef<() => boolean>(() => false);
  backRef.current = () => {
    if (active.current) {
      askStop();
      return true;
    }
    onLeave();
    return true;
  };
  useEffect(() => {
    const sub = BackHandler.addEventListener('hardwareBackPress', () => backRef.current());
    return () => sub.remove();
  }, []);

  const line = position ? remainingLine(geometry, position) : geometry;
  const remainingM = position ? haversine(position, toLatLng(line[0])) + lineLength(line) : lineLength(geometry);
  // Kalori sebanding dengan jarak yang sudah ditempuh (cukup untuk tugas).
  const caloriesSoFar = plan.distanceM > 0 ? (plan.caloriesKcal * walkedM) / plan.distanceM : 0;

  const markers: MapMarker[] = [
    { id: 'destination', kind: 'destination', label: destination.name, ...destination },
  ];
  if (position) markers.unshift({ id: 'me', kind: 'origin', label: 'Posisimu', ...position });

  const activityLabel = plan.activity === 'walk' ? 'Jalan' : 'Lari';

  return (
    <View style={{ flex: 1, backgroundColor: colors.background }} testID="walk-screen">
      <View style={StyleSheet.absoluteFill}>
        <OsmMap
          accessibilityLabel={`Peta ${activityLabel.toLowerCase()} ke ${destination.name}`}
          center={position ?? destination}
          fit={!position}
          height={height}
          line={line}
          markers={markers}
          testID="walk-map"
          viewKey={
            // Peta mengikuti posisimu (dibulatkan ±10 m), atau menampilkan seluruh rute dulu.
            position ? `${position.lat.toFixed(4)}:${position.lng.toFixed(4)}` : 'route'
          }
          zoom={17}
        />
      </View>

      <View style={[styles.top, { top: insets.top + 12 }]}>
        <Card style={{ gap: 10 }} testID="walk-stats">
          <Text numberOfLines={1} variant="h3">
            {`${activityLabel} ke ${destination.name}`}
          </Text>
          <View style={{ flexDirection: 'row' }}>
            <Stat label="Sisa jarak" value={formatDistance(remainingM)} />
            <Stat label="Ditempuh" value={formatDistance(walkedM)} />
            <Stat label="Waktu" value={formatElapsed(elapsed)} />
          </View>
          {phase.kind === 'locating' ? (
            <Text color={colors.mutedForeground} variant="caption">
              Lagi cari posisimu…
            </Text>
          ) : null}
        </Card>
      </View>

      <View style={[styles.bottom, { bottom: insets.bottom + 16 }]}>
        {phase.kind === 'denied' ? (
          <Card style={{ gap: 6 }}>
            <Text variant="h3">Lokasi belum diizinkan</Text>
            <Text color={colors.mutedForeground}>
              Mode jalan butuh lokasimu untuk melacak jarak. Izinkan akses lokasi, lalu mulai lagi.
            </Text>
            <Button label="Kembali" onPress={onLeave} variant="white" />
          </Card>
        ) : phase.kind === 'finish-failed' ? (
          <Card style={{ gap: 6 }}>
            <Text variant="h3">Kamu sampai, tapi belum tercatat</Text>
            <Text color={colors.mutedForeground}>{phase.message}</Text>
            <Button
              label="Coba lagi"
              onPress={() => {
                active.current = true;
                finishRef.current();
              }}
            />
            <Button label="Kembali" onPress={onLeave} variant="white" />
          </Card>
        ) : (
          <Button
            disabled={phase.kind !== 'tracking' && phase.kind !== 'locating'}
            label={phase.kind === 'finishing' ? 'Menyimpan…' : 'Akhiri'}
            onPress={askStop}
            testID="stop-walking"
            variant="white"
          />
        )}
      </View>

      <Sheet onClose={onLeave} testID="walk-finished" visible={phase.kind === 'finished'}>
        {phase.kind === 'finished' ? (
          <Finished
            elapsed={elapsed}
            onLeave={onLeave}
            plan={phase.walkPlan}
            progress={phase.progress}
          />
        ) : null}
      </Sheet>

      <Sheet onClose={onLeave} testID="walk-stopped" visible={phase.kind === 'stopped'}>
        <View style={{ alignItems: 'center', gap: 8 }}>
          <Nyam mood="cheer" width={170} />
          <Text center variant="h1">
            {`Lumayan, kamu sudah jalan ${formatDistance(walkedM)}`}
          </Text>
          <Text center color={colors.mutedForeground}>
            {`Sekitar ${Math.round(caloriesSoFar)} kkal terbakar dalam ${formatElapsed(elapsed)}. Karena belum sampai tujuan, progres hari ini tidak bertambah.`}
          </Text>
          <Button label="Kembali" onPress={onLeave} style={{ alignSelf: 'stretch', marginTop: 8 }} />
        </View>
      </Sheet>
    </View>
  );
}

function Stat({ label, value }: { label: string; value: string }) {
  return (
    <View style={{ flex: 1, gap: 2 }}>
      <Text color={colors.mutedForeground} variant="caption">
        {label}
      </Text>
      <Text variant="h3">{value}</Text>
    </View>
  );
}

function Finished({
  plan,
  progress,
  elapsed,
  onLeave,
}: {
  plan: SavedWalkPlan;
  progress: DailyProgress;
  elapsed: number;
  onLeave: () => void;
}) {
  const share = progress.dailyTargetM > 0 ? Math.min(1, progress.walkedM / progress.dailyTargetM) : 1;
  return (
    <View style={{ gap: 12 }}>
      <View style={{ alignItems: 'center', gap: 4 }}>
        <Nyam celebrateKey={plan.id} mood="happy" width={190} />
        <Text center variant="h1">
          Kamu sampai! 🎉
        </Text>
      </View>
      <StatRow
        stats={[
          { label: 'Kalori', value: `${Math.round(plan.caloriesKcal)} kkal`, icon: Flame, tone: 'accent' },
          { label: 'Jarak', value: formatDistance(plan.distanceM), icon: RouteIcon, tone: 'primary' },
          { label: 'Waktu', value: formatElapsed(elapsed), icon: Clock, tone: 'sun' },
        ]}
      />
      <Card style={{ gap: 8 }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
          <Footprints color={colors.primary} size={18} />
          <Text style={{ flex: 1 }} variant="label">
            Progres hari ini
          </Text>
          <Text color={colors.mutedForeground} variant="caption">
            {`${formatDistance(progress.walkedM)} dari ${formatDistance(progress.dailyTargetM)}`}
          </Text>
        </View>
        <View style={{ height: 10, borderRadius: 5, backgroundColor: colors.muted, overflow: 'hidden' }}>
          <View style={{ width: `${share * 100}%`, height: '100%', backgroundColor: colors.primary }} />
        </View>
        <Text color={colors.mutedForeground} variant="caption">
          {progress.remainingM > 0
            ? `Tinggal ${formatDistance(progress.remainingM)} lagi menuju target harian.`
            : 'Target jalan hari ini sudah tercapai!'}
        </Text>
      </Card>
      <Button label="Kembali" onPress={onLeave} />
    </View>
  );
}

const styles = StyleSheet.create({
  center: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: 10, padding: 24 },
  top: { position: 'absolute', left: 16, right: 16 },
  bottom: { position: 'absolute', left: 16, right: 16, gap: 8 },
});
