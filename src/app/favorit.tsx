import { useRouter } from 'expo-router';
import { useState } from 'react';
import { View } from 'react-native';

import { NyamHeadline, NyamSays, SectionTitle } from '@/components/blocks';
import { MenuCard, PlaceCard } from '@/components/cards';
import { Screen } from '@/components/screen';
import { Button } from '@/components/ui/button';
import { Chip } from '@/components/ui/chip';
import { findPlaceById } from '@/data/places';
import { findRecipeById } from '@/data/recipes';
import { useAppState } from '@/state/app-state';
import { describeMeal } from '@/utils/recommend';

const VIEWS = ['Semua', 'Menu', 'Tempat'] as const;

export default function FavoritesScreen() {
  const router = useRouter();
  const { favorites, profile } = useAppState();
  const [view, setView] = useState<(typeof VIEWS)[number]>('Semua');

  const meals = favorites.meals.flatMap((id) => {
    const recipe = findRecipeById(id);
    return recipe ? [describeMeal(recipe, profile?.ingredients ?? [])] : [];
  });
  const places = favorites.places.flatMap((id) => findPlaceById(id) ?? []);
  const empty = meals.length + places.length === 0;

  return (
    <Screen back testID="favorites" title="Favorit">
      {empty ? (
        <>
          <NyamHeadline
            message="Ketuk ikon hati di halaman resep atau rute untuk menyimpannya di sini."
            mood="searching"
            title="Belum ada favorit"
          />
          <Button label="Cari ide makan" onPress={() => router.navigate('/ide-makan')} />
          <Button
            label="Jelajahi sekitar"
            onPress={() => router.navigate('/sekitar')}
            variant="white"
          />
        </>
      ) : (
        <>
          <NyamSays
            message="Menu dan tempat yang kamu simpan."
            mood="love"
            title="Ini kesukaanmu"
          />
          <View style={{ flexDirection: 'row', gap: 8 }}>
            {VIEWS.map((option) => (
              <Chip
                key={option}
                label={option}
                onPress={() => setView(option)}
                selected={view === option}
              />
            ))}
          </View>
          {view !== 'Tempat' && meals.length > 0 ? (
            <>
              <SectionTitle action={`${meals.length} tersimpan`} title="Menu favorit" />
              {meals.map((meal) => (
                <MenuCard
                  key={meal.recipe.id}
                  meal={meal}
                  onPress={() =>
                    router.push({ pathname: '/resep/[id]', params: { id: meal.recipe.id } })
                  }
                />
              ))}
            </>
          ) : null}
          {view !== 'Menu' && places.length > 0 ? (
            <>
              <SectionTitle action={`${places.length} tersimpan`} title="Tempat favorit" />
              {places.map((place) => (
                <PlaceCard
                  key={place.id}
                  onRoute={() => router.push({ pathname: '/rute/[id]', params: { id: place.id } })}
                  place={place}
                />
              ))}
            </>
          ) : null}
        </>
      )}
    </Screen>
  );
}
