import { RECIPES } from '@/data/recipes';
import { matchesMeal, recommendMeals } from '@/utils/recommend';

describe('recommendMeals', () => {
  it('tanpa pantangan menampilkan seluruh katalog', () => {
    expect(recommendMeals([])).toHaveLength(RECIPES.length);
  });

  it('menyaring menu yang mengandung pantangan', () => {
    const result = recommendMeals(['Telur']);
    expect(result.length).toBeLessThan(RECIPES.length);
    expect(result.every((recipe) => !recipe.contains.includes('Telur'))).toBe(true);
  });
});

describe('matchesMeal', () => {
  const first = RECIPES[0]!;

  it('mencocokkan nama menu tanpa peduli huruf besar-kecil', () => {
    expect(matchesMeal(first, first.name.toUpperCase(), 'Semua')).toBe(true);
  });

  it('menolak kata yang tidak ada', () => {
    expect(matchesMeal(first, 'zzzzzz', 'Semua')).toBe(false);
  });

  it('saringan "Cepat dimasak" hanya meloloskan menu ≤ 15 menit', () => {
    for (const recipe of RECIPES) {
      expect(matchesMeal(recipe, '', 'Cepat dimasak')).toBe(recipe.minutes <= 15);
    }
  });
});
