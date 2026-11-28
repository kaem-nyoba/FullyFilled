import { RECIPES, type Recipe, type RecipeItem } from '@/data/recipes';

export type RecommendedItem = RecipeItem & { owned: boolean };

export type Recommendation = {
  recipe: Recipe;
  items: RecommendedItem[];
  ownedCount: number;
  total: number;
  /** Alasan konkret yang tampil di kartu menu. */
  reason: string;
};

export const MEAL_FILTERS = ['Semua', 'Tinggi protein', '< 300 kkal', 'Cepat dimasak'] as const;
export type MealFilter = (typeof MEAL_FILTERS)[number];

const normalize = (value: string) => value.trim().toLowerCase();

export function describeMeal(recipe: Recipe, ownedIngredients: readonly string[]): Recommendation {
  const owned = new Set(ownedIngredients.map(normalize));
  const items = recipe.items.map((item) => ({ ...item, owned: owned.has(normalize(item.name)) }));
  const ownedCount = items.filter((item) => item.owned).length;
  const total = items.length;
  const reason =
    ownedCount === total
      ? 'Semua bahan ada'
      : ownedCount > 0
        ? `${ownedCount} dari ${total} bahan ada`
        : `Protein ${recipe.proteinG} g`;

  return { recipe, items, ownedCount, total, reason };
}

/**
 * Menyusun ide makan: menu yang kena pantangan dibuang, lalu diurutkan dari yang paling banyak
 * bahan utamanya sudah ada. Kalau seri, yang bahan kurangnya lebih sedikit lebih dulu,
 * lalu urutan katalog.
 */
export function recommendMeals(
  ownedIngredients: readonly string[],
  restrictions: readonly string[] = [],
): Recommendation[] {
  return RECIPES.filter((recipe) => !recipe.contains.some((item) => restrictions.includes(item)))
    .map((recipe, index) => ({ meal: describeMeal(recipe, ownedIngredients), index }))
    .sort(
      (a, b) =>
        b.meal.ownedCount - a.meal.ownedCount ||
        a.meal.total - b.meal.total ||
        a.index - b.index,
    )
    .map((entry) => entry.meal);
}

export function matchesMeal(meal: Recommendation, query: string, filter: MealFilter): boolean {
  const { recipe } = meal;
  const needle = normalize(query);
  const text = normalize([recipe.name, ...recipe.items.map((item) => item.name)].join(' '));
  if (needle && !text.includes(needle)) return false;

  if (filter === 'Tinggi protein') return recipe.proteinG >= 22;
  if (filter === '< 300 kkal') return recipe.kcal < 300;
  if (filter === 'Cepat dimasak') return recipe.minutes <= 15;
  return true;
}
