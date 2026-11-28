import { useEffect, useState } from 'react';

import { usdaQueryFor } from '@/data/usda-names';
import { ApiService, type NutrientsPer100g } from '@/services/ApiService';

export type IngredientNutrition = {
  ingredient: string;
  /** Nama makanan di katalog USDA, mis. "Tempeh". */
  usdaName: string;
  per100g: NutrientsPer100g;
};

export type NutritionState =
  | { status: 'loading' }
  | { status: 'ready'; items: IngredientNutrition[] }
  | { status: 'unavailable' };

/**
 * Gizi per 100 g untuk bahan-bahan resep, dari USDA lewat API kelompok Dani (dipanggil lewat
 * backend kita). Bahan yang tidak ada di kamus dilewati. Kalau layanan gizi gagal, status
 * menjadi "unavailable" dan layar tetap memakai angka perkiraan lokal.
 */
export function useIngredientNutrition(ingredients: readonly string[]): NutritionState {
  const [state, setState] = useState<NutritionState>({ status: 'loading' });
  // String sebagai dependency, supaya efek tidak berjalan ulang hanya karena array baru.
  const key = ingredients.join('|');

  useEffect(() => {
    const controller = new AbortController();
    setState({ status: 'loading' });

    (async () => {
      const items: IngredientNutrition[] = [];
      // Satu per satu, bukan sekaligus: API Dani membatasi 2 request per detik.
      for (const ingredient of key.split('|')) {
        const query = usdaQueryFor(ingredient);
        if (!query) continue;
        const result = await ApiService.nutrition(query, controller.signal);
        const food = result.items.find((item) => typeof item.per100g.caloriesKcal === 'number');
        if (food) items.push({ ingredient, usdaName: food.name, per100g: food.per100g });
      }
      return items;
    })()
      .then((items) => {
        if (!controller.signal.aborted) setState({ status: 'ready', items });
      })
      .catch(() => {
        if (!controller.signal.aborted) setState({ status: 'unavailable' });
      });

    return () => controller.abort();
  }, [key]);

  return state;
}
