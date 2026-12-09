import { useEffect, useState } from 'react';

import type { RecipeItem } from '@/data/recipes';
import { ApiService, type NutrientsPer100g } from '@/services/ApiService';

export type Nutrients = {
  caloriesKcal: number;
  proteinG: number;
  fatG: number;
  carbsG: number;
};

export type ItemNutrition = {
  item: RecipeItem;
  /** null = bahan tidak ditemukan di USDA: tampil "–" dan tidak ikut dijumlah. */
  food: { usdaName: string; nutrients: Nutrients } | null;
};

export type NutritionState =
  | { status: 'loading' }
  | { status: 'ready'; items: ItemNutrition[]; total: Nutrients }
  | { status: 'unavailable' };

type Food = { usdaName: string; per100g: NutrientsPer100g } | null;

/**
 * Hasil pencarian USDA per kata kunci, disimpan selama aplikasi berjalan supaya membuka menu
 * yang sama tidak memanggil API lagi. Hanya jawaban yang berhasil yang disimpan.
 */
const foodCache = new Map<string, Food>();

async function findFood(query: string, signal: AbortSignal): Promise<Food> {
  const cached = foodCache.get(query);
  if (cached !== undefined) return cached;
  const result = await ApiService.nutrition(query, signal);
  const match = result.items.find((food) => typeof food.per100g.caloriesKcal === 'number');
  const food = match ? { usdaName: match.name, per100g: match.per100g } : null;
  foodCache.set(query, food);
  return food;
}

/** Gizi per 100 g × gram / 100. Nilai yang kosong dari USDA dihitung 0. */
function scale(per100g: NutrientsPer100g, grams: number): Nutrients {
  const factor = grams / 100;
  return {
    caloriesKcal: (per100g.caloriesKcal ?? 0) * factor,
    proteinG: (per100g.proteinG ?? 0) * factor,
    fatG: (per100g.fatG ?? 0) * factor,
    carbsG: (per100g.carbsG ?? 0) * factor,
  };
}

const ZERO: Nutrients = { caloriesKcal: 0, proteinG: 0, fatG: 0, carbsG: 0 };

function sum(a: Nutrients, b: Nutrients): Nutrients {
  return {
    caloriesKcal: a.caloriesKcal + b.caloriesKcal,
    proteinG: a.proteinG + b.proteinG,
    fatG: a.fatG + b.fatG,
    carbsG: a.carbsG + b.carbsG,
  };
}

/**
 * Gizi satu porsi menu, dari USDA lewat API kelompok Dani (dipanggil lewat backend kita).
 * Semua bahan ditanyakan sekaligus: batas API Dani 10 request/detik, satu menu 3–6 bahan.
 * Satu permintaan gagal → status "unavailable"; daftar menu tetap tampil.
 */
export function useIngredientNutrition(items: readonly RecipeItem[]): NutritionState {
  const [state, setState] = useState<NutritionState>({ status: 'loading' });
  // String sebagai dependency, supaya efek tidak berjalan ulang hanya karena array baru.
  const key = items.map((item) => `${item.name}:${item.grams}:${item.usda}`).join('|');

  useEffect(() => {
    if (items.length === 0) {
      setState({ status: 'ready', items: [], total: ZERO });
      return;
    }
    const controller = new AbortController();
    setState({ status: 'loading' });

    Promise.all(items.map((item) => findFood(item.usda, controller.signal)))
      .then((foods) => {
        if (controller.signal.aborted) return;
        const rows: ItemNutrition[] = items.map((item, index) => {
          const food = foods[index];
          return {
            item,
            food: food ? { usdaName: food.usdaName, nutrients: scale(food.per100g, item.grams) } : null,
          };
        });
        const total = rows.reduce((acc, row) => (row.food ? sum(acc, row.food.nutrients) : acc), ZERO);
        setState({ status: 'ready', items: rows, total });
      })
      .catch(() => {
        if (!controller.signal.aborted) setState({ status: 'unavailable' });
      });

    return () => controller.abort();
    // `key` mewakili isi `items`.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key]);

  return state;
}
