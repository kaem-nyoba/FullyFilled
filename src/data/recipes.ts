import type { Tone } from '@/constants/theme';

/**
 * Satu bahan menu. Angka gizinya tidak ditulis di sini: diambil dari API gizi kelompok Dani
 * (USDA FoodData Central) memakai kata kunci `usda`, lalu dikalikan `grams / 100`.
 */
export type RecipeItem = {
  name: string;
  grams: number;
  /** Kata kunci pencarian USDA (bahasa Inggris). Sudah dicek ke server asli. */
  usda: string;
};

export type RecipeStep = {
  title: string;
  detail: string;
};

export type Recipe = {
  id: string;
  name: string;
  /** Foto asli menu (Wikimedia Commons), dipotong 4:3 dan 720x540. */
  /** Hasil `require` aset lokal (id modul Metro). */
  image: number;
  tone: Tone;
  tagline: string;
  minutes: number;
  /** Nilai pantangan yang membuat menu ini tidak ditawarkan. */
  contains: readonly string[];
  items: readonly RecipeItem[];
  steps: readonly RecipeStep[];
};

const step = (title: string, detail: string): RecipeStep => ({ title, detail });

/** Bahan yang dipakai di banyak menu, supaya kata kunci USDA-nya seragam. */
const nasi = (grams: number): RecipeItem => ({
  name: 'Nasi',
  grams,
  usda: 'rice white long-grain regular cooked',
});
const telurRebus = (grams: number): RecipeItem => ({
  name: 'Telur rebus',
  grams,
  usda: 'egg whole hard-boiled',
});
const dadaAyam = (grams: number): RecipeItem => ({
  name: 'Dada ayam',
  grams,
  usda: 'chicken breast raw',
});
const bawangPutih = (grams: number): RecipeItem => ({
  name: 'Bawang putih',
  grams,
  usda: 'garlic raw',
});
const bawangMerah = (grams: number): RecipeItem => ({
  name: 'Bawang merah',
  grams,
  usda: 'shallots raw',
});
const minyak = (grams: number): RecipeItem => ({ name: 'Minyak', grams, usda: 'vegetable oil' });
const bumbuKacang = (grams: number): RecipeItem => ({
  name: 'Bumbu kacang',
  grams,
  usda: 'peanut butter',
});
const tauge = (grams: number): RecipeItem => ({
  name: 'Tauge',
  grams,
  usda: 'mung bean sprouts raw',
});
const kol = (grams: number): RecipeItem => ({ name: 'Kol', grams, usda: 'cabbage raw' });
const tomat = (grams: number): RecipeItem => ({ name: 'Tomat', grams, usda: 'tomatoes raw' });

/** Katalog menu populer Indonesia. Berat porsi = jumlah gram semua bahan. */
export const RECIPES: readonly Recipe[] = [
  {
    id: 'nasi-goreng-telur',
    name: 'Nasi goreng telur',
    image: require('@/assets/images/menu/nasi-goreng-telur.jpg'),
    tone: 'sun',
    tagline: 'Menu sejuta umat yang jadi dalam sekejap.',
    minutes: 15,
    contains: ['Telur'],
    items: [
      nasi(200),
      { name: 'Telur', grams: 50, usda: 'egg whole raw' },
      bawangMerah(10),
      bawangPutih(5),
      minyak(10),
    ],
    steps: [
      step('Tumis bumbu', 'Tumis bawang merah dan bawang putih cincang sampai harum.'),
      step('Masak telur', 'Pinggirkan bumbu, masukkan telur, lalu orak-arik sebentar.'),
      step('Masukkan nasi', 'Aduk nasi bersama telur dan bumbu, beri garam secukupnya.'),
      step('Sajikan', 'Masak dengan api besar sebentar supaya wangi, lalu sajikan.'),
    ],
  },
  {
    id: 'gado-gado',
    name: 'Gado-gado',
    image: require('@/assets/images/menu/gado-gado.jpg'),
    tone: 'primary',
    tagline: 'Sayur rebus segar dengan bumbu kacang.',
    minutes: 25,
    contains: ['Telur', 'Kedelai'],
    items: [
      kol(50),
      tauge(50),
      { name: 'Kentang', grams: 75, usda: 'potatoes boiled flesh without salt' },
      { name: 'Tahu', grams: 50, usda: 'tofu raw regular' },
      telurRebus(50),
      bumbuKacang(40),
    ],
    steps: [
      step('Rebus sayur', 'Rebus kol, tauge, dan kentang sampai empuk, lalu tiriskan.'),
      step('Siapkan lauk', 'Goreng atau kukus tahu, lalu belah telur rebus.'),
      step('Buat bumbu', 'Encerkan bumbu kacang dengan sedikit air hangat.'),
      step('Tata', 'Susun sayur dan lauk di piring, siram dengan bumbu kacang.'),
    ],
  },
  {
    id: 'soto-ayam',
    name: 'Soto ayam',
    image: require('@/assets/images/menu/soto-ayam.jpg'),
    tone: 'sun',
    tagline: 'Kuah kuning hangat yang ringan di perut.',
    minutes: 40,
    contains: ['Telur'],
    items: [dadaAyam(100), nasi(150), tauge(30), telurRebus(50), bawangPutih(5)],
    steps: [
      step('Rebus ayam', 'Rebus dada ayam dengan bumbu kuning sampai matang, lalu suwir.'),
      step('Siapkan isi', 'Seduh tauge dengan air panas, belah telur rebus.'),
      step('Tata mangkuk', 'Masukkan nasi, ayam suwir, tauge, dan telur ke mangkuk.'),
      step('Siram kuah', 'Tuang kuah panas, beri bawang goreng dan perasan jeruk.'),
    ],
  },
  {
    id: 'sate-ayam-lontong',
    name: 'Sate ayam + lontong',
    image: require('@/assets/images/menu/sate-ayam-lontong.jpg'),
    tone: 'accent',
    tagline: 'Dibakar, gurih, dan kaya protein.',
    minutes: 35,
    contains: [],
    items: [
      dadaAyam(100),
      { name: 'Lontong', grams: 150, usda: 'rice white long-grain regular cooked' },
      bumbuKacang(30),
    ],
    steps: [
      step('Potong ayam', 'Potong dadu dada ayam, lalu tusuk dengan tusukan sate.'),
      step('Bumbui', 'Lumuri dengan sedikit bumbu kacang dan kecap.'),
      step('Bakar', 'Bakar sambil dibolak-balik sampai matang merata.'),
      step('Sajikan', 'Sajikan dengan lontong dan sisa bumbu kacang.'),
    ],
  },
  {
    id: 'ayam-bakar-nasi',
    name: 'Ayam bakar + nasi',
    image: require('@/assets/images/menu/ayam-bakar-nasi.jpg'),
    tone: 'accent',
    tagline: 'Mengenyangkan dengan lalapan segar.',
    minutes: 45,
    contains: [],
    items: [dadaAyam(120), nasi(150), { name: 'Timun', grams: 50, usda: 'cucumber raw' }],
    steps: [
      step('Ungkep ayam', 'Masak ayam dengan bumbu halus dan sedikit air sampai meresap.'),
      step('Bakar', 'Bakar ayam sambil dioles sisa bumbu sampai kecokelatan.'),
      step('Sajikan', 'Sajikan dengan nasi hangat dan irisan timun.'),
    ],
  },
  {
    id: 'ikan-kembung-bakar',
    name: 'Ikan kembung bakar',
    image: require('@/assets/images/menu/ikan-kembung-bakar.jpg'),
    tone: 'sky',
    tagline: 'Ikan laut berlemak baik, dibakar sederhana.',
    minutes: 30,
    contains: ['Seafood'],
    items: [{ name: 'Ikan kembung', grams: 120, usda: 'mackerel raw' }, nasi(150), tomat(30)],
    steps: [
      step('Bersihkan ikan', 'Bersihkan ikan, lumuri garam dan perasan jeruk nipis.'),
      step('Bakar', 'Bakar di atas api sedang sampai kedua sisi matang.'),
      step('Sajikan', 'Sajikan dengan nasi dan irisan tomat.'),
    ],
  },
  {
    id: 'tumis-kangkung',
    name: 'Tumis kangkung',
    image: require('@/assets/images/menu/tumis-kangkung.jpg'),
    tone: 'primary',
    tagline: 'Renyah, hijau, dan cepat dimasak.',
    minutes: 10,
    contains: [],
    items: [
      { name: 'Kangkung', grams: 150, usda: 'water convolvulus raw' },
      bawangPutih(5),
      bawangMerah(10),
      { name: 'Cabai', grams: 5, usda: 'hot chili peppers red raw' },
      minyak(10),
    ],
    steps: [
      step('Siapkan bahan', 'Petik kangkung, iris bawang dan cabai.'),
      step('Tumis bumbu', 'Tumis bawang dan cabai sampai harum.'),
      step('Masak kangkung', 'Masukkan kangkung, aduk dengan api besar sebentar saja.'),
    ],
  },
  {
    id: 'sayur-asem',
    name: 'Sayur asem',
    image: require('@/assets/images/menu/sayur-asem.jpg'),
    tone: 'sky',
    tagline: 'Kuah segar asam manis yang rendah kalori.',
    minutes: 30,
    contains: [],
    items: [
      { name: 'Labu siam', grams: 60, usda: 'chayote raw' },
      { name: 'Jagung', grams: 50, usda: 'sweet corn raw' },
      { name: 'Kacang panjang', grams: 40, usda: 'yardlong bean raw' },
      tomat(30),
    ],
    steps: [
      step('Didihkan kuah', 'Rebus air dengan bumbu halus dan asam jawa.'),
      step('Masukkan sayur keras', 'Masukkan jagung dan labu siam, masak sampai setengah empuk.'),
      step('Tambah sisanya', 'Masukkan kacang panjang dan tomat, masak sebentar lagi.'),
    ],
  },
  {
    id: 'tempe-bacem',
    name: 'Tempe bacem',
    image: require('@/assets/images/menu/tempe-bacem.jpg'),
    tone: 'sun',
    tagline: 'Manis gurih, protein nabati andalan.',
    minutes: 35,
    contains: ['Kedelai'],
    items: [
      { name: 'Tempe', grams: 100, usda: 'tempeh' },
      { name: 'Gula merah', grams: 10, usda: 'brown sugar' },
      bawangPutih(5),
    ],
    steps: [
      step('Siapkan bumbu', 'Haluskan bawang putih, campur dengan gula merah dan air.'),
      step('Ungkep tempe', 'Rebus tempe dalam bumbu sampai airnya menyusut.'),
      step('Panggang', 'Panggang atau goreng sebentar supaya kecokelatan.'),
    ],
  },
  {
    id: 'capcay',
    name: 'Capcay',
    image: require('@/assets/images/menu/capcay.jpg'),
    tone: 'primary',
    tagline: 'Aneka sayur warna-warni dalam satu wajan.',
    minutes: 20,
    contains: [],
    items: [
      { name: 'Brokoli', grams: 50, usda: 'broccoli raw' },
      { name: 'Wortel', grams: 40, usda: 'carrots raw' },
      kol(50),
      { name: 'Sawi', grams: 50, usda: 'bok choy raw' },
      bawangPutih(5),
      minyak(10),
    ],
    steps: [
      step('Potong sayur', 'Potong semua sayur seukuran sekali suap.'),
      step('Tumis bawang', 'Tumis bawang putih sampai harum.'),
      step('Masak sayur', 'Masukkan wortel dan brokoli dulu, lalu kol dan sawi.'),
      step('Beri kuah', 'Tambahkan sedikit air dan garam, masak sampai sayur layu.'),
    ],
  },
];

/** Berat satu porsi (g) = jumlah gram semua bahan. */
export function portionGrams(recipe: Recipe): number {
  return recipe.items.reduce((sum, item) => sum + item.grams, 0);
}

export function findRecipeById(id: string): Recipe | undefined {
  return RECIPES.find((recipe) => recipe.id === id);
}
