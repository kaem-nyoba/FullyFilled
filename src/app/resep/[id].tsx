import { Image } from 'expo-image';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { Heart } from 'lucide-react-native';
import { useState } from 'react';
import { View } from 'react-native';
import Animated, { Easing, FadeInDown, ReduceMotion } from 'react-native-reanimated';

import { NyamHeadline, NyamMascot, SectionTitle } from '@/components/blocks';
import { MenuNutrition } from '@/components/ingredient-nutrition';
import { Screen } from '@/components/screen';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { cardSurface } from '@/components/ui/card';
import { Text } from '@/components/ui/text';
import { colors, radius } from '@/constants/theme';
import { findRecipeById, portionGrams } from '@/data/recipes';
import { useIngredientNutrition } from '@/hooks/use-ingredient-nutrition';
import { useAppState } from '@/state/app-state';

export default function RecipeScreen() {
  const router = useRouter();
  const { id } = useLocalSearchParams<{ id: string }>();
  const { favorites, toggleFavorite, chooseMeal } = useAppState();
  const recipe = findRecipeById(id);
  // Hook harus dipanggil sebelum `return` mana pun; resep tidak dikenal → daftar bahan kosong.
  const [reloadKey, setReloadKey] = useState(0);
  const nutrition = useIngredientNutrition(recipe?.items ?? [], reloadKey);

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

  const saved = favorites.meals.includes(recipe.id);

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
        {/* Foto asli selebar kolom, rasio 4:3 (salah satu rasio kontainer Material). */}
        <Image
          accessibilityLabel={`Foto ${recipe.name}`}
          accessibilityRole="image"
          accessible
          contentFit="cover"
          source={recipe.image}
          style={{
            width: '100%',
            aspectRatio: 4 / 3,
            borderRadius: radius.xl,
            backgroundColor: colors.muted,
          }}
          transition={200}
        />
      </Animated.View>

      <Text accessibilityRole="header" variant="display">
        {recipe.name}
      </Text>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
        <Badge label={`${recipe.minutes} menit`} tone="sky" />
        <Badge label={`1 porsi · ${portionGrams(recipe)} g`} />
      </View>

      <MenuNutrition onRetry={() => setReloadKey((key) => key + 1)} recipe={recipe} state={nutrition} />

      <SectionTitle action={`${recipe.steps.length} langkah`} title="Cara masak" />
      {recipe.steps.map((step, index) => (
        <View
          key={step.title}
          style={[
            cardSurface,
            { flexDirection: 'row', gap: 12, padding: 16, borderRadius: radius.lg },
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

      <NyamMascot mood="happy" />
    </Screen>
  );
}
