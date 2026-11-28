import { useRouter } from 'expo-router';
import { Footprints, MapPin, Sparkles } from 'lucide-react-native';
import { useState } from 'react';

import { ListRow, NyamHeadline, NyamSays, SectionTitle } from '@/components/blocks';
import { CATEGORY_ICONS, PlaceCard } from '@/components/cards';
import { MapCard } from '@/components/map-card';
import { Screen } from '@/components/screen';
import { Button } from '@/components/ui/button';
import { Segmented } from '@/components/ui/segmented';
import {
  DEFAULT_LOCATION_LABEL,
  SEARCH_RADIUS_KM,
  searchPlaces,
  type PlaceCategory,
} from '@/data/places';
import { useAppState } from '@/state/app-state';
import { notify } from '@/utils/dialog';

const CATEGORIES = (['Gym', 'Taman', 'Faskes'] as const).map((value) => ({
  value,
  icon: CATEGORY_ICONS[value],
}));
const RADIUS_STEPS_KM = [SEARCH_RADIUS_KM, 5, 10] as const;

export default function ExploreScreen() {
  const router = useRouter();
  const { profile } = useAppState();
  const [category, setCategory] = useState<PlaceCategory>('Taman');
  const [radiusIndex, setRadiusIndex] = useState(0);

  const radiusKm = RADIUS_STEPS_KM[radiusIndex] ?? SEARCH_RADIUS_KM;
  const canExpand = radiusIndex < RADIUS_STEPS_KM.length - 1;
  const places = searchPlaces(category, radiusKm);
  const noun = category.toLowerCase();
  const changeLocation = () =>
    notify('Ubah lokasi', 'Pengaturan lokasi belum tersedia di versi ini.');

  return (
    <Screen
      dock
      right={{ icon: MapPin, label: 'Ubah lokasi', onPress: changeLocation }}
      testID="explore"
      title="Sekitar"
    >
      <Segmented onChange={setCategory} options={CATEGORIES} value={category} />

      {places.length === 0 ? (
        <>
          <NyamHeadline
            message={`Aku belum nemu ${noun} dalam ${radiusKm} km. ${
              canExpand ? 'Coba perluas pencarian, atau ' : 'Coba '
            }mulai dari jalan kaki di taman.`}
            mood="sad"
            title={`Belum ada ${noun} di dekatmu`}
          />
          {canExpand ? (
            <Button
              label="Cari lebih jauh"
              onPress={() => setRadiusIndex((index) => index + 1)}
              testID="expand-search"
            />
          ) : null}
          <Button
            label="Lihat taman saja"
            onPress={() => setCategory('Taman')}
            testID="show-parks"
            variant="white"
          />
        </>
      ) : (
        <>
          <MapCard label={DEFAULT_LOCATION_LABEL} />
          <NyamSays
            message="Mulai dari yang paling dekat dulu, ya."
            mood="searching"
            title={`Ketemu ${places.length} ${noun}!`}
          />
          <SectionTitle action="Ubah lokasi" onAction={changeLocation} title={`${category} dekatmu`} />
          {places.map((place) => (
            <PlaceCard
              key={place.id}
              onRoute={() => router.push({ pathname: '/rute/[id]', params: { id: place.id } })}
              place={place}
            />
          ))}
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
        </>
      )}
    </Screen>
  );
}
