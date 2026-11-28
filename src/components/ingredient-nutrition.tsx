import { Leaf } from 'lucide-react-native';
import { View } from 'react-native';

import { ListRow, SectionTitle } from '@/components/blocks';
import { Skeleton } from '@/components/skeleton';
import { Text } from '@/components/ui/text';
import { colors } from '@/constants/theme';
import type { NutritionState } from '@/hooks/use-ingredient-nutrition';

/** 20.3 → "20,3"; null → "–". */
function formatNumber(value: number | null, digits = 1): string {
  if (value === null) return '–';
  const rounded = Math.round(value * 10 ** digits) / 10 ** digits;
  return String(rounded).replace('.', ',');
}

/** Bagian "Gizi bahan dari USDA" di layar resep. */
export function IngredientNutritionSection({ state }: { state: NutritionState }) {
  return (
    <View style={{ gap: 10 }} testID="usda-nutrition">
      <SectionTitle action="per 100 g" title="Gizi bahan (USDA)" />

      {state.status === 'loading' ? (
        <>
          <Text color={colors.mutedForeground} variant="caption">
            Mengambil data gizi dari USDA…
          </Text>
          <Skeleton height={56} radius={18} width="100%" />
        </>
      ) : null}

      {state.status === 'unavailable' ? (
        <Text color={colors.mutedForeground} testID="usda-unavailable" variant="caption">
          Data gizi USDA sedang tidak tersedia. Angka gizi di atas masih perkiraan.
        </Text>
      ) : null}

      {state.status === 'ready' && state.items.length === 0 ? (
        <Text color={colors.mutedForeground} variant="caption">
          Bahan resep ini belum ada di data USDA.
        </Text>
      ) : null}

      {state.status === 'ready'
        ? state.items.map((item) => (
            <ListRow
              icon={Leaf}
              key={item.ingredient}
              subtitle={`${item.usdaName}\nProtein ${formatNumber(item.per100g.proteinG)} g · Lemak ${formatNumber(item.per100g.fatG)} g · Karbo ${formatNumber(item.per100g.carbsG)} g`}
              title={item.ingredient}
              tone="primary"
              trailing={`${formatNumber(item.per100g.caloriesKcal, 0)} kkal`}
            />
          ))
        : null}

      <Text color={colors.mutedForeground} variant="caption">
        Sumber: USDA FoodData Central, lewat API Intakely (kelompok Dani).
      </Text>
    </View>
  );
}
