import { useRouter } from 'expo-router';
import { Activity, Flag, Footprints, Landmark, Sparkles } from 'lucide-react-native';
import { useState } from 'react';
import { View } from 'react-native';

import { ListRow, NyamHeadline, NyamSays, SectionTitle } from '@/components/blocks';
import { CATEGORY_ICONS, PlaceCard, TrailCard } from '@/components/cards';
import { OsmMap, type MapMarker, type MapPoint } from '@/components/osm-map';
import { Screen } from '@/components/screen';
import { StartPicker } from '@/components/start-picker';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Skeleton } from '@/components/skeleton';
import { Segmented } from '@/components/ui/segmented';
import { Text } from '@/components/ui/text';
import { colors } from '@/constants/theme';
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

type Mode = 'Olahraga' | 'Wisata';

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
  const { profile, startChoice, setStartChoice } = useAppState();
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
      <StartPicker
        choice={startChoice}
        label={start.status === 'ready' ? start.label : ''}
        locating={start.status === 'locating'}
        center={origin}
        notice={start.status === 'ready' ? start.notice : undefined}
        onChoose={setStartChoice}
      />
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

      <SectionTitle title="Ide gerak ringan" />
      <ListRow
        icon={Footprints}
        subtitle={
          profile?.activities.length
            ? `Kamu suka: ${profile.activities.join(', ').toLowerCase()}`
            : 'Cocok buat mulai pelan-pelan'
        }
        title="Jalan santai 15 menit"
        tone="sun"
      />
      <ListRow
        icon={Sparkles}
        subtitle="Sekitar 5 menit sebelum jalan"
        title="Peregangan ringan"
        tone="accent"
      />
    </Screen>
  );
}

/** Mode olahraga: ketuk peta untuk menaruh titik akhir, lalu hitung rute dari titik awal. */
function SportMode({
  origin,
  originMarker,
  target,
  onPickTarget,
  onClear,
  onOpenRoute,
}: {
  origin: MapPoint;
  originMarker: MapMarker;
  target: MapPoint | null;
  onPickTarget: (point: MapPoint) => void;
  onClear: () => void;
  onOpenRoute: (point: MapPoint) => void;
}) {
  const markers: MapMarker[] = target
    ? [originMarker, { id: 'target', kind: 'destination', label: 'Titik akhir', ...target }]
    : [originMarker];

  return (
    <>
      <OsmMap
        accessibilityLabel="Peta olahraga. Ketuk peta untuk menaruh titik akhir."
        center={origin}
        height={360}
        markers={markers}
        onPress={onPickTarget}
        testID="sport-map"
        viewKey={`${origin.lat},${origin.lng}`}
      />
      {target ? (
        <Card style={{ gap: 10 }} testID="target-card">
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
            <Flag color={colors.accent} size={20} strokeWidth={2.4} />
            <View style={{ flex: 1, gap: 2 }}>
              <Text variant="bodyStrong">Titik akhir sudah dipilih</Text>
              <Text color={colors.mutedForeground} variant="caption">
                {`±${formatDistance(distanceBetweenM(origin, target))} garis lurus dari titik awal. Ketuk peta lagi untuk memindahkan.`}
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
          message="Ketuk peta untuk menaruh titik akhir. Rutenya dihitung dari titik awalmu."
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
        <View style={{ gap: 10 }} testID="trails-loading">
          <Skeleton height={92} radius={24} />
          <Skeleton height={92} radius={24} />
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
