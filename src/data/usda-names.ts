/**
 * Nama bahan di app (bahasa Indonesia) → kata kunci pencarian USDA (bahasa Inggris).
 * Dipakai untuk API gizi kelompok Dani (Intakely), yang datanya dari USDA FoodData Central.
 * Kata "raw" membuat USDA mengutamakan bahan mentah, bukan produk olahan.
 */
const USDA_QUERIES: Record<string, string> = {
  tempe: 'tempeh',
  tahu: 'tofu',
  telur: 'egg whole raw',
  bayam: 'spinach raw',
  ayam: 'chicken breast raw',
  'ikan kembung': 'mackerel raw',
  kangkung: 'water spinach raw',
  'bawang putih': 'garlic raw',
  'bawang merah': 'shallots raw',
  kemangi: 'basil fresh',
};

/** undefined bila bahan belum ada di kamus (tidak ditanyakan ke USDA). */
export function usdaQueryFor(ingredient: string): string | undefined {
  return USDA_QUERIES[ingredient.trim().toLowerCase()];
}
