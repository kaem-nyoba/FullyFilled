import { useRouter } from 'expo-router';
import { Flame, Search, Sparkles, X } from 'lucide-react-native';
import { useMemo, useState } from 'react';
import { TextInput, View } from 'react-native';

import { NyamHeadline, NyamSays, SectionTitle } from '@/components/blocks';
import { Ingredients, Macros, MenuCard } from '@/components/cards';
import { Screen } from '@/components/screen';
import { Button } from '@/components/ui/button';
import { cardSurface } from '@/components/ui/card';
import { Chip } from '@/components/ui/chip';
import { IconButton } from '@/components/ui/icon-button';
import { Sheet } from '@/components/ui/sheet';
import { Text } from '@/components/ui/text';
import { colors, fonts, radius } from '@/constants/theme';
import { useAppState } from '@/state/app-state';
import { notify } from '@/utils/dialog';
import {
  matchesMeal,
  MEAL_FILTERS,
  recommendMeals,
  type MealFilter,
  type Recommendation,
} from '@/utils/recommend';
import { formatKg } from '@/utils/target';

function MealSheet({
  meal,
  onClose,
  onOpenRecipe,
  onChoose,
}: {
  meal: Recommendation;
  onClose: () => void;
  onOpenRecipe: () => void;
  onChoose: () => void;
}) {
  const { recipe } = meal;

  return (
    <View style={{ gap: 14 }} testID="menu-detail">
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
        <View style={{ flex: 1, gap: 4 }}>
          <Text accessibilityRole="header" variant="h1">
            {recipe.name}
          </Text>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
            <Flame color={colors.accent} size={15} strokeWidth={2.4} />
            <Text color={colors.mutedForeground} variant="caption">
              {`${recipe.kcal} kkal · 1 porsi (${recipe.grams} g)`}
            </Text>
          </View>
        </View>
        <IconButton accessibilityLabel="Tutup" icon={X} onPress={onClose} testID="close-sheet" />
      </View>
      <Macros meal={meal} />
      <Text variant="h3">Bahan</Text>
      <Ingredients meal={meal} />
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
    () => (profile ? recommendMeals(profile.ingredients, profile.restrictions) : []),
    [profile],
  );
  const selected = meals.find((meal) => meal.recipe.id === selectedId) ?? null;
  const searching = query.trim() !== '' || filter !== 'Semua';
  const results = meals.filter((meal) => matchesMeal(meal, query, filter));

  if (!profile) {
    return (
      <Screen dock testID="meals-empty" title="Ide Makan">
        <NyamHeadline
          message="Nyam perlu tahu bahan yang kamu punya supaya ide makannya pas."
          mood="thinking"
          title="Atur targetmu dulu"
        />
        <Button label="Atur targetku" onPress={() => router.navigate('/target')} />
      </Screen>
    );
  }

  const card = (meal: Recommendation) => (
    <MenuCard key={meal.recipe.id} meal={meal} onPress={() => setSelectedId(meal.recipe.id)} />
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
            'Menu diurutkan dari yang bahan utamanya paling banyak kamu punya. Menu yang kena pantanganmu tidak ditampilkan.',
          ),
      }}
      testID="meals"
      title="Ide Makan"
    >
      <NyamSays
        message={`Disusun dari bahanmu dan target ${formatKg(profile.goalKg)}.`}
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
          placeholder="Cari menu atau bahan…"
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

      <SectionTitle action="Ubah" onAction={() => router.navigate('/target')} title="Bahanmu" />
      <Text color={colors.mutedForeground}>
        {profile.ingredients.length > 0 ? profile.ingredients.join(', ') : 'Belum ada bahan dipilih'}
      </Text>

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
          <SectionTitle action={`${Math.min(3, meals.length)} ide`} title="Paling cocok" />
          {meals.slice(0, 3).map(card)}
          <NyamSays
            message="Tambah sayur dulu, porsi nasi menyesuaikan."
            mood="eating"
            title="Tips Nyam"
          />
          {meals.length > 3 ? <SectionTitle title="Pilihan lainnya" /> : null}
          {meals.slice(3).map(card)}
          <Button label="Lihat favoritku" onPress={() => router.push('/favorit')} variant="soft" />
        </>
      )}

      <Sheet onClose={() => setSelectedId(null)} visible={selected !== null}>
        {selected ? (
          <MealSheet
            meal={selected}
            onChoose={() => {
              chooseMeal(selected.recipe.id);
              setSelectedId(null);
            }}
            onClose={() => setSelectedId(null)}
            onOpenRecipe={() => {
              setSelectedId(null);
              router.push({ pathname: '/resep/[id]', params: { id: selected.recipe.id } });
            }}
          />
        ) : null}
      </Sheet>
    </Screen>
  );
}
