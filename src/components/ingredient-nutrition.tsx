import { Flame } from 'lucide-react-native';
import { View } from 'react-native';

import { Skeleton } from '@/components/skeleton';
import { Button } from '@/components/ui/button';
import { Text } from '@/components/ui/text';
import { colors, radius, tones, type Tone } from '@/constants/theme';
import { portionGrams, type Recipe } from '@/data/recipes';
import type { NutritionState } from '@/hooks/use-ingredient-nutrition';

/** 7.46 → "7,5"; 192 → "192". */
function formatNumber(value: number, digits = 1): string {
  const rounded = Math.round(value * 10 ** digits) / 10 ** digits;
  return String(rounded).replace('.', ',');
}

function MacroTile({ label, grams, tone }: { label: string; grams: number; tone: Tone }) {
  return (
    <View
      style={{
        flex: 1,
        paddingHorizontal: 12,
        paddingVertical: 12,
        borderRadius: radius.md,
        backgroundColor: tones[tone].bg,
      }}
    >
      <Text color={tones[tone].fg} variant="metric">
        {`${formatNumber(grams)} g`}
      </Text>
      <Text color={tones[tone].fg} variant="caption">
        {label}
      </Text>
    </View>
  );
}

/** Ringkasan gizi satu porsi: total kalori + protein, lemak, karbo. */
function Summary({
  recipe,
  state,
  onRetry,
}: {
  recipe: Recipe;
  state: NutritionState;
  onRetry?: () => void;
}) {
  const grams = portionGrams(recipe);

  if (state.status === 'loading') {
    return (
      <View style={{ gap: 12 }} testID="nutrition-loading">
        <Skeleton height={22} width="55%" />
        <View style={{ flexDirection: 'row', gap: 12 }}>
          {[0, 1, 2].map((index) => (
            <View key={index} style={{ flex: 1 }}>
              <Skeleton height={62} radius={radius.md} />
            </View>
          ))}
        </View>
      </View>
    );
  }

  if (state.status === 'unavailable') {
    return (
      <View
        style={{ padding: 16, borderRadius: radius.md, backgroundColor: colors.muted }}
        testID="nutrition-unavailable"
      >
        <Text variant="bodyStrong">Data gizi sedang tidak tersedia</Text>
        <Text color={colors.mutedForeground} variant="caption">
          {`1 porsi (${grams} g). Cek koneksimu, lalu coba lagi.`}
        </Text>
        {onRetry ? (
          <View style={{ marginTop: 12 }}>
            <Button label="Coba lagi" onPress={onRetry} testID="nutrition-retry" variant="soft" />
          </View>
        ) : null}
      </View>
    );
  }

  const { total } = state;
  return (
    <View style={{ gap: 12 }} testID="nutrition-summary">
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
        <Flame color={colors.accent} size={16} strokeWidth={2.4} />
        <Text variant="bodyStrong">{`${formatNumber(total.caloriesKcal, 0)} kkal`}</Text>
        <Text color={colors.mutedForeground} variant="caption">
          {`· 1 porsi (${grams} g)`}
        </Text>
      </View>
      <View style={{ flexDirection: 'row', gap: 12 }}>
        <MacroTile grams={total.proteinG} label="Protein" tone="primary" />
        <MacroTile grams={total.fatG} label="Lemak" tone="accent" />
        <MacroTile grams={total.carbsG} label="Karbo" tone="sun" />
      </View>
    </View>
  );
}

/** Tabel bahan: gram dan kalori tiap bahan. Bahan selalu tampil, walau gizinya gagal dimuat. */
function ItemTable({ recipe, state }: { recipe: Recipe; state: NutritionState }) {
  return (
    <View
      style={{ borderRadius: radius.md, borderWidth: 1, borderColor: colors.border, overflow: 'hidden' }}
      testID="nutrition-table"
    >
      {recipe.items.map((item, index) => {
        const row = state.status === 'ready' ? state.items[index] : undefined;
        return (
          <View
            key={`${item.name}-${index}`}
            style={{
              flexDirection: 'row',
              alignItems: 'center',
              gap: 12,
              paddingHorizontal: 12,
              paddingVertical: 12,
              borderTopWidth: index === 0 ? 0 : 1,
              borderTopColor: colors.border,
            }}
          >
            <Text style={{ flex: 1 }} variant="bodyStrong">
              {item.name}
            </Text>
            <Text color={colors.mutedForeground} variant="caption">
              {`${item.grams} g`}
            </Text>
            <View style={{ width: 72, alignItems: 'flex-end' }}>
              {state.status === 'loading' ? (
                <Skeleton height={14} width={48} />
              ) : (
                <Text color={row?.food ? colors.foreground : colors.mutedForeground} variant="label">
                  {row?.food ? `${formatNumber(row.food.nutrients.caloriesKcal)} kkal` : '–'}
                </Text>
              )}
            </View>
          </View>
        );
      })}
    </View>
  );
}

/** Gizi menu dari USDA (lewat API Intakely kelompok Dani), dihitung dari gram tiap bahan. */
export function MenuNutrition({
  recipe,
  state,
  onRetry,
}: {
  recipe: Recipe;
  state: NutritionState;
  onRetry?: () => void;
}) {
  const missing = state.status === 'ready' && state.items.some((row) => row.food === null);
  return (
    <View style={{ gap: 12 }} testID="menu-nutrition">
      <Summary onRetry={onRetry} recipe={recipe} state={state} />
      <Text variant="h3">Bahan</Text>
      <ItemTable recipe={recipe} state={state} />
      {missing ? (
        <Text color={colors.mutedForeground} variant="caption">
          Bahan bertanda “–” tidak ditemukan di USDA dan tidak ikut dijumlah.
        </Text>
      ) : null}
      <Text color={colors.mutedForeground} variant="caption">
        Sumber: USDA FoodData Central, lewat API Intakely (kelompok Dani).
      </Text>
    </View>
  );
}
