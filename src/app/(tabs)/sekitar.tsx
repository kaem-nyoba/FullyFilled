import { BlurView } from 'expo-blur';
import { useRouter } from 'expo-router';
import { Activity, Flag, Landmark, LocateFixed, Lock, X } from 'lucide-react-native';
import { useState } from 'react';
import { Platform, ScrollView, StyleSheet, useWindowDimensions, View } from 'react-native';

import {
  NyamHeadline,
  NyamMascot,
  PRO_LOCK_COLOR,
  PRO_MESSAGE,
  ProSheet,
  SectionTitle,
} from '@/components/blocks';
import { TourPlaceCard, TrailCard, tourCategory } from '@/components/cards';
import { OsmMap, type MapMarker, type MapPoint } from '@/components/osm-map';
import { Screen } from '@/components/screen';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Skeleton } from '@/components/skeleton';
import { PressableScale } from '@/components/ui/pressable-scale';
import { Chip } from '@/components/ui/chip';
import { Segmented } from '@/components/ui/segmented';
import { Switch } from '@/components/ui/switch';
import { Text } from '@/components/ui/text';
import { colors, radius, shadows } from '@/constants/theme';
import { distanceBetweenM, formatDistance, USER_LOCATION } from '@/data/places';
import { useStartLocation } from '@/hooks/use-start-location';
import { useTrails } from '@/hooks/use-trails';
import type { TourPlace } from '@/services/ApiService';
import { ageLabel } from '@/services/cache';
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

/** Pilihan radius pencarian tempat wisata, meter. */
const TOUR_RADIUS_M = [1000, 3000, 5000] as const;

export default function ExploreScreen() {
  const router = useRouter();
  const { startChoice, setStartChoice, isPro } = useAppState();
  const start = useStartLocation();
  const [mode, setMode] = useState<Mode>('Olahraga');
  const [target, setTarget] = useState<MapPoint | null>(null);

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
      ) : null}

      {mode === 'Wisata' && !isPro ? <TourLocked origin={origin} originMarker={originMarker} /> : null}

      {mode === 'Wisata' && isPro ? (
        <TourMode
          onOpenPlace={(place) =>
            router.push({
              pathname: '/rute/[id]',
              params: {
                id: CUSTOM_DESTINATION_ID,
                lat: String(place.lat),
                lng: String(place.lng),
                name: place.name,
              },
            })
          }
          origin={origin}
          originLabel={originLabel}
          originMarker={originMarker}
        />
      ) : null}
    </Screen>
  );
}

/**
 * Mode Wisata untuk pengguna gratis: peta disamarkan satu layar, dengan tanda "dikunci" di tengah.
 * Android tidak memakai blur (tidak andal di sana), cukup lapisan putih yang lebih pekat.
 */
function TourLocked({ origin, originMarker }: { origin: MapPoint; originMarker: MapMarker }) {
  const { height } = useWindowDimensions();
  const [open, setOpen] = useState(false);
  const lockedHeight = Math.max(420, height - 280);
  const veil = Platform.OS === 'android' ? 'rgba(255,255,255,0.8)' : 'rgba(255,255,255,0.35)';

  return (
    <View
      style={{ height: lockedHeight, borderRadius: radius.xl, overflow: 'hidden' }}
      testID="tour-locked"
    >
      <OsmMap
        accessibilityLabel="Peta wisata jalan kaki (terkunci)"
        center={origin}
        height={lockedHeight}
        markers={[originMarker]}
        preview
        viewKey="tour-locked"
      />
      {Platform.OS !== 'android' ? (
        <BlurView intensity={30} style={StyleSheet.absoluteFill} tint="light" />
      ) : null}
      <View
        style={[
          StyleSheet.absoluteFill,
          { backgroundColor: veil, alignItems: 'center', justifyContent: 'center', padding: 24 },
        ]}
      >
        <Card style={{ alignItems: 'center', gap: 12, maxWidth: 320 }}>
          <Lock color={PRO_LOCK_COLOR} size={48} strokeWidth={2.4} />
          <Text accessibilityRole="header" center variant="h3">
            Wisata jalan kaki dikunci
          </Text>
          <Text center color={colors.mutedForeground}>
            {PRO_MESSAGE}
          </Text>
          <Button label="Coba Pro" onPress={() => setOpen(true)} testID="tour-unlock" />
        </Card>
      </View>
      <ProSheet onClose={() => setOpen(false)} visible={open} />
    </View>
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
        <NyamMascot mood="workout" />
      )}
    </>
  );
}

/** Garis lurus antar titik singgah satu trek, urut sesuai ID (wp-xxx-01, -02, ...). */
function trailLine(stops: TourPlace[]): number[][] {
  const ordered = [...stops].sort((a, b) => a.id.localeCompare(b.id));
  return ordered.map((stop) => [stop.lng, stop.lat]);
}

/**
 * Mode wisata jalan kaki: tempat wisata dan trek terukur dari API kelompok Salma (NusaJalur).
 * Ketuk penanda untuk detail + promo UMKM, ketuk kartu trek untuk melihat titik singgahnya.
 */
function TourMode({
  origin,
  originLabel,
  originMarker,
  onOpenPlace,
}: {
  origin: MapPoint;
  originLabel: string;
  originMarker: MapMarker;
  onOpenPlace: (place: TourPlace) => void;
}) {
  const [radiusM, setRadiusM] = useState<number>(3000);
  const [category, setCategory] = useState('semua');
  const [selectedPlaceId, setSelectedPlaceId] = useState<string | null>(null);
  const [selectedTrailId, setSelectedTrailId] = useState<string | null>(null);
  const [reloadKey, setReloadKey] = useState(0);
  const data = useTrails(origin, radiusM, reloadKey);

  const radiusChips = (
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
      <Text color={colors.mutedForeground} variant="label">
        Radius
      </Text>
      {TOUR_RADIUS_M.map((value) => (
        <Chip
          key={value}
          label={`${value / 1000} km`}
          onPress={() => {
            setRadiusM(value);
            setSelectedPlaceId(null);
            setSelectedTrailId(null);
          }}
          selected={radiusM === value}
          testID={`tour-radius-${value}`}
        />
      ))}
    </View>
  );

  if (data.status === 'loading') {
    return (
      <>
        {radiusChips}
        <Skeleton height={340} radius={radius.xl} />
        <Skeleton height={150} radius={24} />
        <Skeleton height={150} radius={24} />
      </>
    );
  }

  if (data.status === 'unavailable') {
    return (
      <>
        {radiusChips}
        <NyamHeadline
          message={`${data.message} Mode olahraga tetap bisa dipakai.`}
          mood="sad"
          title="Data wisata belum bisa dimuat"
          width={200}
        />
        <Button label="Coba lagi" onPress={() => setReloadKey((key) => key + 1)} testID="tour-retry" />
      </>
    );
  }

  const { places, trails } = data;
  const radiusKm = radiusM / 1000;

  // Kategori yang benar-benar ada di sekitar, beserta jumlahnya.
  const counts: Record<string, number> = {};
  for (const place of places) counts[place.category] = (counts[place.category] ?? 0) + 1;
  const categories = Object.keys(counts).sort((a, b) => counts[b] - counts[a]);

  let shownPlaces = places;
  if (category !== 'semua') shownPlaces = places.filter((place) => place.category === category);

  const selectedTrail = trails.find((trail) => trail.id === selectedTrailId) ?? null;
  const selectedPlace = places.find((place) => place.id === selectedPlaceId) ?? null;

  // Peta: semua tempat sesuai kategori, atau hanya titik singgah trek yang dipilih.
  let mapPlaces = shownPlaces;
  let line: number[][] = [];
  if (selectedTrail) {
    mapPlaces = places.filter((place) => place.trailId === selectedTrail.id);
    line = trailLine(mapPlaces);
  }
  const markers: MapMarker[] = [originMarker];
  for (const place of mapPlaces) {
    const kind = place.id === selectedPlaceId ? 'destination' : 'place';
    markers.push({ id: place.id, kind, label: place.name, lat: place.lat, lng: place.lng });
  }

  // Trek yang punya titik singgah di sekitar (sesuai kategori), urut dari yang terdekat.
  const nearbyTrails = trails
    .map((trail) => {
      const stops = shownPlaces.filter((place) => place.trailId === trail.id);
      let nearest: TourPlace | null = null;
      for (const stop of stops) {
        if (!nearest || stop.distanceM < nearest.distanceM) nearest = stop;
      }
      return { trail, stops, nearest };
    })
    .filter((item) => item.stops.length > 0)
    .sort((a, b) => (a.nearest?.distanceM ?? 0) - (b.nearest?.distanceM ?? 0));

  const showTrail = (trailId: string) => {
    setCategory('semua');
    setSelectedTrailId(trailId);
    // Detail tempat dari trek lain ditutup supaya tidak membingungkan.
    if (selectedPlace && selectedPlace.trailId !== trailId) setSelectedPlaceId(null);
  };

  if (places.length === 0) {
    const bigger = TOUR_RADIUS_M.find((value) => value > radiusM);
    return (
      <>
        {radiusChips}
        <NyamHeadline
          message={`Aku belum nemu tempat wisata dalam ${radiusKm} km dari ${originLabel}.`}
          mood="sad"
          title="Belum ada wisata di dekatmu"
          width={200}
        />
        {bigger ? (
          <Button label={`Cari sampai ${bigger / 1000} km`} onPress={() => setRadiusM(bigger)} testID="tour-expand" />
        ) : null}
      </>
    );
  }

  return (
    <>
      <SectionTitle action={`${places.length} tempat · ${radiusKm} km`} title="Wisata jalan kaki" />
      {data.cachedAt !== undefined ? (
        <View
          accessibilityRole="alert"
          style={{ padding: 12, borderRadius: radius.md, backgroundColor: colors.muted, gap: 8 }}
          testID="tour-cached"
        >
          <Text color={colors.mutedForeground} variant="caption">
            {`Server wisata sedang tidak bisa dihubungi. Ini data tersimpan (${ageLabel(data.cachedAt)}), mungkin sudah berubah.`}
          </Text>
          <Button
            label="Muat ulang"
            onPress={() => setReloadKey((key) => key + 1)}
            testID="tour-refresh"
            variant="soft"
          />
        </View>
      ) : null}
      {radiusChips}
      <ScrollView
        contentContainerStyle={{ gap: 8, paddingVertical: 2 }}
        horizontal
        showsHorizontalScrollIndicator={false}
      >
        <Chip
          label={`Semua · ${places.length}`}
          onPress={() => {
            setCategory('semua');
            setSelectedTrailId(null);
          }}
          selected={category === 'semua' && !selectedTrail}
          testID="tour-cat-semua"
        />
        {categories.map((key) => {
          const info = tourCategory(key);
          return (
            <Chip
              key={key}
              label={`${info.emoji} ${info.label} · ${counts[key]}`}
              onPress={() => {
                setCategory(key);
                setSelectedTrailId(null);
                setSelectedPlaceId(null);
              }}
              selected={category === key && !selectedTrail}
              testID={`tour-cat-${key}`}
            />
          );
        })}
      </ScrollView>

      {selectedTrail ? (
        <View
          style={{
            flexDirection: 'row',
            alignItems: 'center',
            gap: 8,
            paddingVertical: 8,
            paddingLeft: 16,
            paddingRight: 8,
            borderRadius: radius.full,
            backgroundColor: colors.primarySoft,
          }}
          testID="tour-trail-filter"
        >
          <Text color={colors.primary} numberOfLines={1} style={{ flex: 1 }} variant="label">
            {`Trek: ${selectedTrail.name}`}
          </Text>
          <PressableScale
            accessibilityLabel="Tampilkan semua tempat"
            accessibilityRole="button"
            onPress={() => setSelectedTrailId(null)}
            style={{ padding: 4, borderRadius: radius.full, backgroundColor: colors.background }}
          >
            <X color={colors.primary} size={14} strokeWidth={2.8} />
          </PressableScale>
        </View>
      ) : null}

      <OsmMap
        accessibilityLabel={`Peta tempat wisata di sekitar ${originLabel}`}
        center={origin}
        fit={markers.length > 1}
        height={340}
        line={line}
        markers={markers}
        onMarkerPress={setSelectedPlaceId}
        testID="tour-map"
        viewKey={`${origin.lat},${origin.lng}:${radiusM}:${category}:${selectedTrailId}`}
        zoom={14}
      />

      {selectedPlace ? (
        <TourPlaceCard
          onClose={() => setSelectedPlaceId(null)}
          onRoute={() => onOpenPlace(selectedPlace)}
          onShowTrail={() => showTrail(selectedPlace.trailId)}
          place={selectedPlace}
        />
      ) : (
        <Text color={colors.mutedForeground} variant="caption">
          Ketuk penanda di peta untuk melihat detail tempat dan promo UMKM-nya.
        </Text>
      )}

      <SectionTitle action={`${nearbyTrails.length} trek`} title="Trek wisata terukur" />
      {nearbyTrails.map(({ trail, stops, nearest }) => (
        <TrailCard
          key={trail.id}
          nearestM={nearest ? nearest.distanceM : null}
          onShowOnMap={() => showTrail(trail.id)}
          selected={trail.id === selectedTrailId}
          stopCount={stops.length}
          trail={trail}
        />
      ))}
      <Text color={colors.mutedForeground} variant="caption">
        Data wisata, trek, dan promo dari NusaJalur (API kelompok Salma).
      </Text>
    </>
  );
}
