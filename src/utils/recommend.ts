import { RECIPES, type Recipe } from '@/data/recipes';

export const MEAL_FILTERS = ['Semua', 'Cepat dimasak'] as const;
export type MealFilter = (typeof MEAL_FILTERS)[number];

const QUICK_MINUTES = 15;

const normalize = (value: string) => value.trim().toLowerCase();

/** Seluruh katalog menu, kecuali yang kena pantangan. Urutan mengikuti katalog. */
export function recommendMeals(restrictions: readonly string[] = []): Recipe[] {
  return RECIPES.filter((recipe) => !recipe.contains.some((item) => restrictions.includes(item)));
}

/** Pencarian nama menu atau bahan, plus saringan waktu masak. */
export function matchesMeal(recipe: Recipe, query: string, filter: MealFilter): boolean {
  const needle = normalize(query);
  const text = normalize([recipe.name, ...recipe.items.map((item) => item.name)].join(' '));
  if (needle && !text.includes(needle)) return false;
  if (filter === 'Cepat dimasak') return recipe.minutes <= QUICK_MINUTES;
  return true;
}
