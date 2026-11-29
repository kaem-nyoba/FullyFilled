import { LinearGradient } from 'expo-linear-gradient';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { Heart } from 'lucide-react-native';
import { View } from 'react-native';
import Animated, { Easing, FadeInDown, ReduceMotion } from 'react-native-reanimated';

import { NyamHeadline, NyamSays, SectionTitle } from '@/components/blocks';
import { Ingredients, Macros, MenuCard } from '@/components/cards';
import { IngredientNutritionSection } from '@/components/ingredient-nutrition';
import { Nyam } from '@/components/nyam';
import { Screen } from '@/components/screen';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { cardSurface } from '@/components/ui/card';
import { Text } from '@/components/ui/text';
import { colors, gradients, radius } from '@/constants/theme';
import { findRecipeById, RECIPES } from '@/data/recipes';
import { useIngredientNutrition } from '@/hooks/use-ingredient-nutrition';
import { useAppState } from '@/state/app-state';
import { describeMeal } from '@/utils/recommend';

export default function RecipeScreen() {
  const router = useRouter();
  const { id } = useLocalSearchParams<{ id: string }>();
  const { profile, favorites, toggleFavorite, chooseMeal } = useAppState();
  const recipe = findRecipeById(id);
  // Hook harus dipanggil sebelum `return` mana pun; resep tidak dikenal → daftar bahan kosong.
  const nutrition = useIngredientNutrition(recipe?.items.map((item) => item.name) ?? []);

  if (!recipe) {
    return (
      <Screen back title="Resep">
        <NyamHeadline
          message="Menu ini tidak ada di daftar."
          mood="confused"
          title="Resepnya tidak ketemu"
        />
      </Screen>
    );
  }

  const owned = profile?.ingredients ?? [];
  const meal = describeMeal(recipe, owned);
  const saved = favorites.meals.includes(recipe.id);
  // Menu lain yang paling banyak berbagi bahan dan tidak kena pantangan.
  const similar = RECIPES.filter(
    (other) =>
      other.id !== recipe.id &&
      !other.contains.some((item) => profile?.restrictions.includes(item)),
  )
    .map((other) => ({
      other,
      shared: other.items.filter((item) => recipe.items.some((own) => own.name === item.name))
        .length,
    }))
    .sort((a, b) => b.shared - a.shared)[0]?.other;

  return (
    <Screen
      back
      footer={
        <Button
          label="Pilih menu ini"
          onPress={() => {
            chooseMeal(recipe.id);
            router.dismissTo('/');
          }}
          testID="choose-recipe"
        />
      }
      right={{
        icon: Heart,
        filled: saved,
        label: saved ? 'Hapus dari favorit' : 'Simpan ke favorit',
        onPress: () => toggleFavorite('meals', recipe.id),
        testID: 'toggle-favorite',
      }}
      testID="recipe"
      title="Resep"
    >
      <Animated.View entering={FadeInDown.duration(300)
        .easing(Easing.bezier(0.23, 1, 0.32, 1))
        .reduceMotion(ReduceMotion.System)}>
        <LinearGradient
          colors={gradients.recipe}
          end={{ x: 1, y: 1 }}
          start={{ x: 0, y: 0 }}
          style={{
            height: 200,
            borderRadius: 32,
            flexDirection: 'row',
            alignItems: 'center',
            justifyContent: 'space-between',
            paddingLeft: 24,
            overflow: 'hidden',
          }}
        >
          <Text style={{ fontSize: 80, lineHeight: 100 }}>{recipe.emoji}</Text>
          <Nyam mood="eating" width={196} />
        </LinearGradient>
      </Animated.View>

      <View style={{ gap: 6 }}>
        <Text accessibilityRole="header" variant="display">
          {recipe.name}
        </Text>
        <Text color={colors.mutedForeground}>{recipe.tagline}</Text>
      </View>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
        <Badge label={`${recipe.kcal} kkal`} tone="sun" />
        <Badge label={`${recipe.minutes} menit`} tone="sky" />
        <Badge label={`1 porsi · ${recipe.grams} g`} />
      </View>

      <Macros meal={meal} />
      <SectionTitle action={`${meal.ownedCount} dari ${meal.total} ada`} title="Bahan" />
      <Ingredients meal={meal} />
      <IngredientNutritionSection state={nutrition} />

      <SectionTitle action={`${recipe.steps.length} langkah`} title="Cara masak" />
      {recipe.steps.map((step, index) => (
        <View
          key={step.title}
          style={[
            cardSurface,
            { flexDirection: 'row', gap: 12, padding: 14, borderRadius: radius.lg },
          ]}
        >
          <View
            style={{
              width: 32,
              height: 32,
              borderRadius: 16,
              alignItems: 'center',
              justifyContent: 'center',
              backgroundColor: colors.primary,
            }}
          >
            <Text color={colors.primaryForeground} variant="label">
              {index + 1}
            </Text>
          </View>
          <View style={{ flex: 1, gap: 2 }}>
            <Text variant="bodyStrong">{step.title}</Text>
            <Text color={colors.mutedForeground} variant="caption">
              {step.detail}
            </Text>
          </View>
        </View>
      ))}

      <NyamSays
        message="Sesuaikan bumbunya dengan seleramu."
        mood="happy"
        title="Selamat masak!"
      />
      <Text color={colors.mutedForeground} variant="caption">
        Angka gizi per porsi adalah perkiraan ilustratif. Gizi per bahan diambil dari USDA.
      </Text>

      {similar ? (
        <>
          <SectionTitle title="Mirip dengan ini" />
          <MenuCard
            meal={describeMeal(similar, owned)}
            onPress={() => router.push({ pathname: '/resep/[id]', params: { id: similar.id } })}
          />
        </>
      ) : null}
    </Screen>
  );
}
