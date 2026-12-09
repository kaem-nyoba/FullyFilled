import { useRouter } from 'expo-router';
import { Activity, Flag, Landmark, LocateFixed, X } from 'lucide-react-native';
import { useState } from 'react';
import { View } from 'react-native';

import { NyamHeadline, NyamSays, SectionTitle } from '@/components/blocks';
import { CATEGORY_ICONS, PlaceCard, TrailCard } from '@/components/cards';
import { OsmMap, type MapMarker, type MapPoint } from '@/components/osm-map';
import { Screen } from '@/components/screen';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Skeleton } from '@/components/skeleton';
import { PressableScale } from '@/components/ui/pressable-scale';
import { Segmented } from '@/components/ui/segmented';
import { Switch } from '@/components/ui/switch';
import { Text } from '@/components/ui/text';
import { colors, radius, shadows } from '@/constants/theme';
import {
  distanceBetweenM,
  formatDistance,
  SEARCH_RADIUS_KM,
  searchPlaces,
  USER_LOCATION,
  type PlaceCategory,
} from '@/data/places';
import { useStartLocation } from '@/hooks/use-start-location';
import { useTrails } from '@/hooks/use-trails';
import { CUSTOM_DESTINATION_ID } from '@/services/route-service';
import { useAppState } from '@/state/app-state';
import type { StartChoice } from '@/state/types';

type Mode = 'Olahraga' | 'Wisata';

/** Langkah memilih titik di peta: idle = ketukan menaruh titik akhir. */
type PickStep = 'idle' | 'start' | 'end';

const MODES = [
  { value: 'Olahraga', icon: Activity },
  { value: 'Wisata', icon: Landmark },
] as const;

const CATEGORIES = (['Gym', 'Taman', 'Faskes'] as const).map((value) => ({
  value,
  icon: CATEGORY_ICONS[value],
}));
const RADIUS_STEPS_KM = [SEARCH_RADIUS_KM, 5, 10] as const;

export default function ExploreScreen() {
  const router = useRouter();
  const { startChoice, setStartChoice } = useAppState();
  const start = useStartLocation();
  const [mode, setMode] = useState<Mode>('Olahraga');
  const [target, setTarget] = useState<MapPoint | null>(null);
  const [category, setCategory] = useState<PlaceCategory>('Taman');
  const [radiusIndex, setRadiusIndex] = useState(0);

  // Selama lokasi belum ketemu, peta dan daftar sementara memakai titik bawaan.
  const origin: MapPoint = start.status === 'ready' ? start.origin : USER_LOCATION;
  const originLabel = start.status === 'ready' ? start.label : 'lokasimu';
  const originMarker: MapMarker = { id: 'origin', kind: 'origin', label: `Mulai: ${originLabel}`, ...origin };

  return (
    <Screen dock testID="explore" title="Sekitar">
      <Segmented onChange={setMode} options={MODES} value={mode} />

      {mode === 'Olahraga' ? (
        <SportMode
          onClear={() => setTarget(null)}
          onOpenRoute={(point) =>
            router.push({
              pathname: '/rute/[id]',
              params: { id: CUSTOM_DESTINATION_ID, lat: String(point.lat), lng: String(point.lng) },
            })
          }
          onPickTarget={setTarget}
          onChooseStart={setStartChoice}
          startChoice={startChoice}
          locating={start.status === 'locating'}
          notice={start.status === 'ready' ? start.notice : undefined}
          origin={origin}
          originMarker={originMarker}
          target={target}
        />
      ) : (
        <TourMode
          category={category}
          onCategory={setCategory}
          onExpand={() => setRadiusIndex((index) => index + 1)}
          onOpenPlace={(id) => router.push({ pathname: '/rute/[id]', params: { id } })}
          onOpenPoint={(point) =>
            router.push({
              pathname: '/rute/[id]',
              params: { id: CUSTOM_DESTINATION_ID, lat: String(point.lat), lng: String(point.lng) },
            })
          }
          origin={origin}
          originLabel={originLabel}
          originMarker={originMarker}
          radiusIndex={radiusIndex}
        />
      )}

    </Screen>
  );
}

/** Tinggi peta mode olahraga. */
const SPORT_MAP_HEIGHT = 520;

/**
 * Mode olahraga. Toggle "Gunakan lokasi saat ini" di pojok kanan atas peta:
 * ON = titik mulai dari GPS, OFF = ketuk titik mulai di peta, lalu titik akhir.
 */
function SportMode({
  origin,
  originMarker,
  target,
  startChoice,
  locating,
  notice,
  onChooseStart,
  onPickTarget,
  onClear,
  onOpenRoute,
}: {
  origin: MapPoint;
  originMarker: MapMarker;
  target: MapPoint | null;
  startChoice: StartChoice;
  locating: boolean;
  notice?: string;
  onChooseStart: (choice: StartChoice) => void;
  onPickTarget: (point: MapPoint) => void;
  onClear: () => void;
  onOpenRoute: (point: MapPoint) => void;
}) {
  const [step, setStep] = useState<PickStep>('idle');

  // Ketuk penanda titik awal/akhir → pop up "Titik awal/akhir [Ganti]".
  const startMarker: MapMarker = { ...originMarker, label: 'Titik awal', action: 'Ganti' };
  const markers: MapMarker[] = target
    ? [startMarker, { id: 'target', kind: 'destination', label: 'Titik akhir', action: 'Ganti', ...target }]
    : [startMarker];

  // Tombol "Ganti" di pop up penanda: pilih ulang titik itu.
  const handleMarkerPress = (id: string) => {
    if (id === 'origin') setStep('start');
    if (id === 'target') setStep('end');
  };

  // Ketukan peta sesuai langkah: 'start' = titik mulai, 'end' = titik akhir.
  // Saat 'idle', ketukan hanya menaruh titik akhir pertama; memindahkannya lewat tombol "Ganti".
  const handleMapPress = (point: MapPoint) => {
    if (step === 'start') {
      onChooseStart({ mode: 'manual', lat: point.lat, lng: point.lng });
      if (target) {
        setStep('idle');
      } else {
        setStep('end');
      }
      return;
    }
    if (step === 'idle' && target) return;
    onPickTarget(point);
    setStep('idle');
  };

  const toggleCurrentLocation = (on: boolean) => {
    if (!on) {
      // OFF: pengguna menandai titik mulai sendiri.
      setStep('start');
      return;
    }
    onChooseStart({ mode: 'gps' });
    if (target) {
      setStep('idle');
    } else {
      setStep('end');
    }
  };

  let banner = '';
  if (step === 'start') banner = 'Silahkan pilih titik lokasi mulai';
  if (step === 'end') banner = 'Silahkan pilih titik lokasi akhir';

  return (
    <>
      <View style={{ height: SPORT_MAP_HEIGHT }}>
        <OsmMap
          accessibilityLabel="Peta olahraga. Ketuk peta untuk menaruh titik akhir."
          center={origin}
          height={SPORT_MAP_HEIGHT}
          markers={markers}
          onMarkerPress={handleMarkerPress}
          onPress={handleMapPress}
          testID="sport-map"
          viewKey={`${origin.lat},${origin.lng}`}
        />

        {step === 'idle' ? (
          <View
            style={{
              position: 'absolute',
              top: 12,
              right: 12,
              zIndex: 1,
              elevation: 4,
              flexDirection: 'row',
              alignItems: 'center',
              gap: 8,
              paddingVertical: 8,
              paddingLeft: 12,
              paddingRight: 8,
              borderRadius: radius.md,
              backgroundColor: colors.background,
              boxShadow: shadows.floating,
            }}
            testID="current-location-toggle"
          >
            <LocateFixed color={colors.primary} size={16} strokeWidth={2.6} />
            <Text color={colors.primary} variant="label">
              Gunakan lokasi saat ini
            </Text>
            <Switch
              accessibilityLabel="Gunakan lokasi saat ini"
              onValueChange={toggleCurrentLocation}
              value={startChoice.mode === 'gps'}
            />
          </View>
        ) : (
          // Pesan di atas tengah peta; sisi kiri dikosongkan untuk tombol zoom Leaflet.
          <View
            style={{
              position: 'absolute',
              top: 12,
              left: 56,
              right: 12,
              zIndex: 1,
              elevation: 4,
              alignItems: 'center',
              pointerEvents: 'box-none',
            }}
          >
            <View
              style={{
                flexDirection: 'row',
                alignItems: 'center',
                gap: 8,
                paddingVertical: 8,
                paddingLeft: 16,
                paddingRight: 8,
                borderRadius: radius.md,
                backgroundColor: colors.background,
                boxShadow: shadows.floating,
              }}
              testID="pick-banner"
            >
              <Text style={{ flexShrink: 1 }} variant="label">
                {banner}
              </Text>
              <PressableScale
                accessibilityLabel="Batal memilih titik"
                accessibilityRole="button"
                onPress={() => setStep('idle')}
                style={{ padding: 4, borderRadius: radius.full, backgroundColor: colors.primarySoft }}
                testID="pick-cancel"
              >
                <X color={colors.primary} size={14} strokeWidth={2.8} />
              </PressableScale>
            </View>
          </View>
        )}
      </View>

      {locating ? (
        <Text color={colors.mutedForeground} variant="caption">
          Mencari lokasimu…
        </Text>
      ) : null}
      {notice ? (
        <Text color={colors.mutedForeground} testID="start-notice" variant="caption">
          {notice}
        </Text>
      ) : null}

      {target ? (
        <Card style={{ gap: 12 }} testID="target-card">
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
            <Flag color={colors.accent} size={20} strokeWidth={2.4} />
            <View style={{ flex: 1, gap: 2 }}>
              <Text variant="bodyStrong">Titik akhir sudah dipilih</Text>
              <Text color={colors.mutedForeground} variant="caption">
                {`±${formatDistance(distanceBetweenM(origin, target))} garis lurus dari titik awal. Ketuk titik di peta lalu "Ganti" untuk memindahkan.`}
              </Text>
            </View>
          </View>
          <Button
            label="Lihat rute, pace & kalori"
            onPress={() => onOpenRoute(target)}
            testID="open-target-route"
          />
          <Button label="Hapus titik akhir" onPress={onClear} testID="clear-target" variant="white" />
        </Card>
      ) : (
        <NyamSays
          message="Ketuk peta untuk menaruh titik akhir. Mau mulai dari tempat lain? Pakai tombol di pojok peta."
          mood="workout"
          title="Mau olahraga ke mana?"
        />
      )}
    </>
  );
}

/** Trek wisata jalan kaki terkurasi dari API kelompok Salma. */
function TrailSection({ origin, onOpenPoint }: { origin: MapPoint; onOpenPoint: (point: MapPoint) => void }) {
  const trails = useTrails(origin);

  return (
    <>
      <SectionTitle
        action={trails.status === 'ready' ? `${trails.trails.length} trek` : undefined}
        title="Trek wisata jalan kaki"
      />
      {trails.status === 'loading' ? (
        <View style={{ gap: 12 }} testID="trails-loading">
          <Skeleton height={92} radius={radius.xl} />
          <Skeleton height={92} radius={radius.xl} />
        </View>
      ) : trails.status === 'unavailable' ? (
        <Card testID="trails-unavailable">
          <Text color={colors.mutedForeground} variant="caption">
            {`Trek wisata belum bisa dimuat. ${trails.message}`}
          </Text>
        </Card>
      ) : trails.trails.length === 0 ? (
        <Text color={colors.mutedForeground} variant="caption">
          Belum ada trek wisata di sekitarmu.
        </Text>
      ) : (
        trails.trails.map((trail) => (
          <TrailCard
            key={trail.id || trail.name}
            onRoute={trail.start ? () => onOpenPoint(trail.start!) : undefined}
            trail={trail}
          />
        ))
      )}
      <Text color={colors.mutedForeground} variant="caption">
        Trek terkurasi dari API kelompok Salma.
      </Text>
    </>
  );
}

/** Mode wisata jalan kaki: trek terkurasi dari API kelompok Salma, lalu tempat di sekitar (data contoh). */
function TourMode({
  origin,
  originLabel,
  originMarker,
  category,
  onCategory,
  radiusIndex,
  onExpand,
  onOpenPlace,
  onOpenPoint,
}: {
  origin: MapPoint;
  originLabel: string;
  originMarker: MapMarker;
  category: PlaceCategory;
  onCategory: (category: PlaceCategory) => void;
  radiusIndex: number;
  onExpand: () => void;
  onOpenPlace: (id: string) => void;
  onOpenPoint: (point: MapPoint) => void;
}) {
  const radiusKm = RADIUS_STEPS_KM[radiusIndex] ?? SEARCH_RADIUS_KM;
  const canExpand = radiusIndex < RADIUS_STEPS_KM.length - 1;
  const places = searchPlaces(category, radiusKm, origin);
  const noun = category.toLowerCase();
  const markers: MapMarker[] = [
    originMarker,
    ...places.map((place) => ({
      id: place.id,
      kind: 'place' as const,
      label: place.name,
      lat: place.lat,
      lng: place.lng,
    })),
  ];

  return (
    <>
      <TrailSection onOpenPoint={onOpenPoint} origin={origin} />

      <SectionTitle title="Tempat di sekitar" />
      <Segmented onChange={onCategory} options={CATEGORIES} value={category} />
      <OsmMap
        accessibilityLabel={`Peta ${noun} di sekitar ${originLabel}`}
        center={origin}
        fit={places.length > 0}
        height={280}
        markers={markers}
        onMarkerPress={onOpenPlace}
        testID="tour-map"
        viewKey={`${origin.lat},${origin.lng}:${category}:${radiusKm}`}
        zoom={14}
      />
      <Text color={colors.mutedForeground} variant="caption">
        Data tempat di sekitar masih contoh.
      </Text>

      {places.length === 0 ? (
        <>
          <NyamHeadline
            message={`Aku belum nemu ${noun} dalam ${radiusKm} km. ${
              canExpand ? 'Coba perluas pencarian, atau ' : 'Coba '
            }pindah ke mode olahraga.`}
            mood="sad"
            title={`Belum ada ${noun} di dekatmu`}
          />
          {canExpand ? (
            <Button label="Cari lebih jauh" onPress={onExpand} testID="expand-search" />
          ) : null}
          {category !== 'Taman' ? (
            <Button
              label="Lihat taman saja"
              onPress={() => onCategory('Taman')}
              testID="show-parks"
              variant="white"
            />
          ) : null}
        </>
      ) : (
        <>
          <SectionTitle action={`≤ ${radiusKm} km`} title={`${category} dekat ${originLabel}`} />
          {places.map((place) => (
            <PlaceCard key={place.id} onRoute={() => onOpenPlace(place.id)} place={place} />
          ))}
        </>
      )}
    </>
  );
}
