import { useRouter } from 'expo-router';
import { Search, X } from 'lucide-react-native';
import { useMemo, useState } from 'react';
import { TextInput, View } from 'react-native';

import { NyamHeadline, NyamMascot, SectionTitle } from '@/components/blocks';
import { MenuCard } from '@/components/cards';
import { MenuNutrition } from '@/components/ingredient-nutrition';
import { Screen } from '@/components/screen';
import { Button } from '@/components/ui/button';
import { cardSurface } from '@/components/ui/card';
import { Chip } from '@/components/ui/chip';
import { IconButton } from '@/components/ui/icon-button';
import { Sheet } from '@/components/ui/sheet';
import { Text } from '@/components/ui/text';
import { colors, fonts, radius } from '@/constants/theme';
import type { Recipe } from '@/data/recipes';
import { useIngredientNutrition } from '@/hooks/use-ingredient-nutrition';
import { useAppState } from '@/state/app-state';
import {
  matchesMeal,
  MEAL_FILTERS,
  recommendMeals,
  type MealFilter,
} from '@/utils/recommend';

/** Pop up menu: gizi per porsi dihitung dari API gizi kelompok Dani saat menu dibuka. */
function MealSheet({
  recipe,
  onClose,
  onOpenRecipe,
}: {
  recipe: Recipe;
  onClose: () => void;
  onOpenRecipe: () => void;
}) {
  const [reloadKey, setReloadKey] = useState(0);
  const nutrition = useIngredientNutrition(recipe.items, reloadKey);

  return (
    <View style={{ gap: 16 }} testID="menu-detail">
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
        <Text accessibilityRole="header" style={{ flex: 1 }} variant="h1">
          {recipe.name}
        </Text>
        <IconButton accessibilityLabel="Tutup" icon={X} onPress={onClose} testID="close-sheet" />
      </View>
      <MenuNutrition onRetry={() => setReloadKey((key) => key + 1)} recipe={recipe} state={nutrition} />
      <Button label="Lihat resep lengkap" onPress={onOpenRecipe} testID="open-recipe" />
    </View>
  );
}

export default function MealsScreen() {
  const router = useRouter();
  const { profile } = useAppState();
  const [query, setQuery] = useState('');
  const [filter, setFilter] = useState<MealFilter>('Semua');
  const [selectedId, setSelectedId] = useState<string | null>(null);

  const meals = useMemo(
    () => (profile ? recommendMeals(profile.restrictions) : []),
    [profile],
  );
  const selected = meals.find((recipe) => recipe.id === selectedId) ?? null;
  const searching = query.trim() !== '' || filter !== 'Semua';
  const results = meals.filter((recipe) => matchesMeal(recipe, query, filter));

  if (!profile) {
    return (
      <Screen dock testID="meals-empty" title="Ide Makan">
        <NyamHeadline
          message="Nyam perlu tahu target dan pantanganmu supaya ide makannya pas."
          mood="thinking"
          title="Atur targetmu dulu"
        />
        <Button label="Atur targetku" onPress={() => router.navigate('/target')} />
      </Screen>
    );
  }

  const card = (recipe: Recipe) => (
    <MenuCard key={recipe.id} onPress={() => setSelectedId(recipe.id)} recipe={recipe} />
  );

  return (
    <Screen dock testID="meals" title="Ide Makan">
      <NyamMascot mood="cooking" />

      <View
        style={[
          cardSurface,
          {
            height: 52,
            flexDirection: 'row',
            alignItems: 'center',
            gap: 12,
            paddingHorizontal: 16,
            borderRadius: radius.md,
          },
        ]}
      >
        <Search color={colors.mutedForeground} size={20} strokeWidth={2.2} />
        <TextInput
          accessibilityLabel="Cari menu atau bahan"
          onChangeText={setQuery}
          placeholder="Cari Nama Menu Atau Bahan…"
          placeholderTextColor={colors.mutedForeground}
          returnKeyType="search"
          style={{
            flex: 1,
            minWidth: 0,
            height: '100%',
            padding: 0,
            fontFamily: fonts.bold,
            fontSize: 15,
            color: colors.foreground,
          }}
          testID="meal-search"
          value={query}
        />
      </View>

      <SectionTitle title="Saring menu" />
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
        {MEAL_FILTERS.map((option) => (
          <Chip
            key={option}
            label={option}
            onPress={() => setFilter(option)}
            selected={filter === option}
          />
        ))}
      </View>

      {searching ? (
        <>
          <SectionTitle title={`${results.length} menu ditemukan`} />
          {results.map(card)}
          {results.length === 0 ? (
            <NyamHeadline
              message="Coba kata lain atau ganti saringannya."
              mood="searching"
              title="Belum ketemu"
              width={220}
            />
          ) : null}
        </>
      ) : (
        <>
          <SectionTitle action={`${meals.length} menu`} title="Semua menu" />
          {meals.map(card)}
          <NyamMascot mood="eating" />
          <Button label="Lihat favoritku" onPress={() => router.push('/favorit')} variant="soft" />
        </>
      )}

      <Sheet onClose={() => setSelectedId(null)} visible={selected !== null}>
        {selected ? (
          <MealSheet
            onClose={() => setSelectedId(null)}
            onOpenRecipe={() => {
              setSelectedId(null);
              router.push({ pathname: '/resep/[id]', params: { id: selected.id } });
            }}
            recipe={selected}
          />
        ) : null}
      </Sheet>
    </Screen>
  );
}
