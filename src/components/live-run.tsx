import * as Location from 'expo-location';
import { Flame, Route as RouteIcon } from 'lucide-react-native';
import { useEffect, useState } from 'react';
import { Modal, useWindowDimensions, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { StatRow } from '@/components/blocks';
import { OsmMap, type MapMarker, type MapPoint } from '@/components/osm-map';
import { Button } from '@/components/ui/button';
import { cardSurface } from '@/components/ui/card';
import { Text } from '@/components/ui/text';
import { colors, radius, shadows } from '@/constants/theme';
import { distanceBetweenM, formatDistance } from '@/data/places';

/** Boleh langsung lari bila posisimu sejauh ini (atau kurang) dari titik awal rute. */
const NEAR_START_M = 200;
/** Dianggap sudah sampai bila sisa jarak tinggal segini. */
const ARRIVED_M = 30;

/** Titik garis rute GeoJSON [lng, lat] → { lat, lng }. */
function toPoint(coord: number[]): MapPoint {
  return { lat: coord[1], lng: coord[0] };
}

/**
 * Sisa jarak menyusuri rute: dari posisimu ke titik rute terdekat, lalu ikuti garis rute sampai akhir.
 */
function remainingAlongRouteM(position: MapPoint, line: number[][]): number {
  let nearestIndex = 0;
  let nearestDistance = Number.POSITIVE_INFINITY;
  for (let i = 0; i < line.length; i++) {
    const distance = distanceBetweenM(position, toPoint(line[i]));
    if (distance < nearestDistance) {
      nearestDistance = distance;
      nearestIndex = i;
    }
  }

  let remaining = nearestDistance;
  for (let i = nearestIndex; i < line.length - 1; i++) {
    remaining += distanceBetweenM(toPoint(line[i]), toPoint(line[i + 1]));
  }
  return remaining;
}

/**
 * Baca GPS sekarang dan pastikan pengguna dekat titik awal rute.
 * Berhasil → posisi sekarang. Gagal → Error berisi pesan untuk pengguna.
 */
export async function readPositionNearStart(line: number[][]): Promise<MapPoint> {
  const permission = await Location.requestForegroundPermissionsAsync();
  if (permission.status !== 'granted') {
    throw new Error('Izinkan akses lokasi supaya progres larimu bisa diikuti.');
  }
  const position = await Location.getCurrentPositionAsync({ accuracy: Location.Accuracy.High });
  const here = { lat: position.coords.latitude, lng: position.coords.longitude };
  const distance = distanceBetweenM(here, toPoint(line[0]));
  if (distance > NEAR_START_M) {
    throw new Error(
      `Kamu masih ${formatDistance(distance)} dari titik awal rute. Mendekatlah dulu (maksimal ${NEAR_START_M} m), atau simpan sebagai rencana.`,
    );
  }
  return here;
}

/**
 * Layar lari peta penuh: posisimu diikuti GPS menuju titik akhir. Di bawah ada sisa jarak dan
 * kalori terbakar. Kalori dihitung sebanding jarak yang sudah ditempuh dari estimasi rute.
 */
export function LiveRun({
  start,
  line,
  destination,
  totalM,
  totalKcal,
  activityLabel,
  onClose,
}: {
  start: MapPoint;
  /** Garis rute GeoJSON [lng, lat] dari estimasi. */
  line: number[][];
  destination: MapPoint & { name: string };
  totalM: number;
  totalKcal: number;
  activityLabel: string;
  onClose: () => void;
}) {
  const insets = useSafeAreaInsets();
  const { height } = useWindowDimensions();
  const [position, setPosition] = useState<MapPoint>(start);
  const [remainingM, setRemainingM] = useState(() => remainingAlongRouteM(start, line));

  // Ikuti posisi GPS selama layar ini terbuka. Sisa jarak hanya boleh berkurang (GPS bisa goyang).
  useEffect(() => {
    let subscription: Location.LocationSubscription | null = null;
    let active = true;
    Location.watchPositionAsync(
      { accuracy: Location.Accuracy.High, distanceInterval: 5 },
      (location) => {
        const here = { lat: location.coords.latitude, lng: location.coords.longitude };
        setPosition(here);
        setRemainingM((previous) => Math.min(previous, remainingAlongRouteM(here, line)));
      },
    ).then((created) => {
      if (active) subscription = created;
      else created.remove();
    });
    return () => {
      active = false;
      subscription?.remove();
    };
  }, [line]);

  const arrived = remainingM <= ARRIVED_M;
  const walkedM = Math.max(0, totalM - remainingM);
  let burnedKcal = 0;
  if (totalM > 0) burnedKcal = Math.round((walkedM / totalM) * totalKcal);

  const markers: MapMarker[] = [
    { id: 'me', kind: 'origin', label: 'Posisimu', ...position },
    { id: 'end', kind: 'destination', label: destination.name, lat: destination.lat, lng: destination.lng },
  ];

  return (
    <Modal animationType="slide" onRequestClose={onClose} statusBarTranslucent visible>
      <View style={{ flex: 1, backgroundColor: colors.background }} testID="live-run">
        {/* viewKey berubah tiap posisi baru → peta selalu mengikuti posisimu. */}
        <OsmMap
          accessibilityLabel={`Peta lari ke ${destination.name}`}
          center={position}
          height={height}
          line={line}
          markers={markers}
          testID="live-run-map"
          viewKey={`${position.lat.toFixed(5)},${position.lng.toFixed(5)}`}
          zoom={17}
        />
        <View
          style={[
            cardSurface,
            {
              position: 'absolute',
              left: 16,
              right: 16,
              bottom: insets.bottom + 16,
              gap: 12,
              padding: 16,
              borderRadius: radius.xl,
              boxShadow: shadows.floating,
            },
          ]}
        >
          <Text variant="h3">{arrived ? 'Kamu sudah sampai!' : `${activityLabel} ke ${destination.name}`}</Text>
          <StatRow
            stats={[
              { label: 'Sisa jarak', value: formatDistance(remainingM), icon: RouteIcon, tone: 'primary' },
              { label: 'Kalori terbakar', value: `${burnedKcal} kkal`, icon: Flame, tone: 'accent' },
            ]}
          />
          <Button
            label={arrived ? 'Selesai' : 'Berhenti'}
            onPress={onClose}
            testID="live-run-stop"
            variant={arrived ? 'default' : 'white'}
          />
        </View>
      </View>
    </Modal>
  );
}
