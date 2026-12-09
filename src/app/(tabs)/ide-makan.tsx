import { useRouter } from 'expo-router';
import { Search, Sparkles, X } from 'lucide-react-native';
import { useMemo, useState } from 'react';
import { TextInput, View } from 'react-native';

import { NyamHeadline, NyamSays, SectionTitle } from '@/components/blocks';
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
import { notify } from '@/utils/dialog';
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
  onChoose,
}: {
  recipe: Recipe;
  onClose: () => void;
  onOpenRecipe: () => void;
  onChoose: () => void;
}) {
  const nutrition = useIngredientNutrition(recipe.items);

  return (
    <View style={{ gap: 14 }} testID="menu-detail">
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
        <View style={{ flex: 1, gap: 4 }}>
          <Text accessibilityRole="header" variant="h1">
            {recipe.name}
          </Text>
          <Text color={colors.mutedForeground} variant="caption">
            {recipe.tagline}
          </Text>
        </View>
        <IconButton accessibilityLabel="Tutup" icon={X} onPress={onClose} testID="close-sheet" />
      </View>
      <MenuNutrition recipe={recipe} state={nutrition} />
      <Button label="Lihat resep lengkap" onPress={onOpenRecipe} testID="open-recipe" />
      <Button label="Pilih menu ini" onPress={onChoose} testID="choose-menu" variant="white" />
    </View>
  );
}

export default function MealsScreen() {
  const router = useRouter();
  const { profile, chooseMeal } = useAppState();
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
    <Screen
      dock
      right={{
        icon: Sparkles,
        label: 'Tentang ide makan',
        onPress: () =>
          notify(
            'Cara Nyam memilih',
            'Semua menu di katalog ditampilkan, kecuali yang kena pantanganmu. Gizinya dihitung dari data USDA saat menu dibuka.',
          ),
      }}
      testID="meals"
      title="Ide Makan"
    >
      <NyamSays
        message="Ketuk menu untuk lihat gizinya per porsi."
        mood="cooking"
        title="Masak apa kita?"
      />

      <View
        style={[
          cardSurface,
          {
            height: 52,
            flexDirection: 'row',
            alignItems: 'center',
            gap: 10,
            paddingHorizontal: 16,
            borderRadius: radius.full,
          },
        ]}
      >
        <Search color={colors.mutedForeground} size={20} strokeWidth={2.2} />
        <TextInput
          accessibilityLabel="Cari menu atau bahan"
          onChangeText={setQuery}
          placeholder="Cari nama menu atau bahan…"
          placeholderTextColor={colors.mutedForeground}
          returnKeyType="search"
          style={{
            flex: 1,
            minWidth: 0,
            height: '100%',
            padding: 0,
            fontFamily: fonts.semiBold,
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
          <NyamSays
            message="Tambah sayur dulu, porsi nasi menyesuaikan."
            mood="eating"
            title="Tips Nyam"
          />
          <Button label="Lihat favoritku" onPress={() => router.push('/favorit')} variant="soft" />
        </>
      )}

      <Sheet onClose={() => setSelectedId(null)} visible={selected !== null}>
        {selected ? (
          <MealSheet
            onChoose={() => {
              chooseMeal(selected.id);
              setSelectedId(null);
            }}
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
