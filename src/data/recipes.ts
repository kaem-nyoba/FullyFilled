import type { Tone } from '@/constants/theme';

export type RecipeItem = {
  name: string;
  amount: string;
};

export type RecipeStep = {
  title: string;
  detail: string;
};

export type Recipe = {
  id: string;
  name: string;
  emoji: string;
  tone: Tone;
  tagline: string;
  kcal: number;
  minutes: number;
  grams: number;
  proteinG: number;
  carbsG: number;
  fatG: number;
  /** Nilai pantangan yang membuat menu ini tidak ditawarkan. */
  contains: readonly string[];
  /** Bahan di sini dianggap bahan utama. */
  items: readonly RecipeItem[];
  steps: readonly RecipeStep[];
};

const step = (title: string, detail: string): RecipeStep => ({ title, detail });

/** Katalog contoh sampai ada layanan resep. Angka gizi adalah perkiraan ilustratif. */
export const RECIPES: readonly Recipe[] = [
  {
    id: 'tumis-tempe-bayam',
    name: 'Tumis tempe bayam',
    emoji: '🥬',
    tone: 'primary',
    tagline: 'Gurih, cepat, dan pas buat targetmu.',
    kcal: 380,
    minutes: 15,
    grams: 250,
    proteinG: 22,
    carbsG: 30,
    fatG: 18,
    contains: ['Kedelai'],
    items: [
      { name: 'Tempe', amount: '100 g' },
      { name: 'Bayam', amount: '1 ikat' },
      { name: 'Bawang putih', amount: '2 siung' },
    ],
    steps: [
      step('Siapkan bahan', 'Potong tempe dadu, petik daun bayam, lalu cincang bawang putih.'),
      step('Tumis bawang', 'Panaskan sedikit minyak, tumis bawang putih sampai harum.'),
      step('Masukkan tempe', 'Aduk sampai tempe kecokelatan, beri sedikit garam.'),
      step('Tambahkan bayam', 'Masak sebentar saja sampai bayam layu, lalu sajikan.'),
    ],
  },
  {
    id: 'telur-dadar-sayur',
    name: 'Telur dadar sayur',
    emoji: '🍳',
    tone: 'sun',
    tagline: 'Sarapan hangat yang jadi dalam sekejap.',
    kcal: 290,
    minutes: 10,
    grams: 180,
    proteinG: 17,
    carbsG: 9,
    fatG: 20,
    contains: ['Telur'],
    items: [
      { name: 'Telur', amount: '2 butir' },
      { name: 'Bayam', amount: '½ ikat' },
    ],
    steps: [
      step('Kocok telur', 'Kocok telur dengan sedikit garam dan merica.'),
      step('Campur sayur', 'Iris halus bayam, lalu aduk bersama telur.'),
      step('Dadar', 'Tuang ke wajan panas, masak dengan api kecil di kedua sisi.'),
    ],
  },
  {
    id: 'pepes-tahu-kemangi',
    name: 'Pepes tahu kemangi',
    emoji: '🌿',
    tone: 'primary',
    tagline: 'Dikukus, wangi, dan ringan di perut.',
    kcal: 240,
    minutes: 30,
    grams: 200,
    proteinG: 18,
    carbsG: 12,
    fatG: 14,
    contains: ['Kedelai'],
    items: [
      { name: 'Tahu', amount: '150 g' },
      { name: 'Kemangi', amount: '1 ikat' },
      { name: 'Bawang putih', amount: '2 siung' },
    ],
    steps: [
      step('Haluskan tahu', 'Remas tahu sampai halus, buang airnya.'),
      step('Bumbui', 'Campur dengan bawang putih cincang, garam, dan daun kemangi.'),
      step('Bungkus dan kukus', 'Bungkus daun pisang, lalu kukus sekitar 20 menit.'),
    ],
  },
  {
    id: 'orak-arik-tempe',
    name: 'Orak-arik tempe telur',
    emoji: '🍲',
    tone: 'accent',
    tagline: 'Dua sumber protein dalam satu wajan.',
    kcal: 340,
    minutes: 15,
    grams: 220,
    proteinG: 24,
    carbsG: 16,
    fatG: 19,
    contains: ['Telur', 'Kedelai'],
    items: [
      { name: 'Tempe', amount: '80 g' },
      { name: 'Telur', amount: '2 butir' },
      { name: 'Bawang merah', amount: '2 siung' },
    ],
    steps: [
      step('Tumis bawang', 'Tumis irisan bawang merah sampai wangi.'),
      step('Goreng tempe', 'Masukkan tempe potong kecil, masak sampai kecokelatan.'),
      step('Orak-arik', 'Tuang telur, aduk cepat sampai matang.'),
    ],
  },
  {
    id: 'pepes-ikan-kembung',
    name: 'Pepes ikan kembung',
    emoji: '🐟',
    tone: 'sky',
    tagline: 'Kaya protein dengan rempah yang segar.',
    kcal: 310,
    minutes: 35,
    grams: 230,
    proteinG: 29,
    carbsG: 6,
    fatG: 19,
    contains: ['Seafood'],
    items: [
      { name: 'Ikan kembung', amount: '1 ekor' },
      { name: 'Kemangi', amount: '1 ikat' },
    ],
    steps: [
      step('Bersihkan ikan', 'Bersihkan ikan, lumuri garam dan perasan jeruk.'),
      step('Beri bumbu', 'Isi dan lapisi dengan bumbu halus serta kemangi.'),
      step('Kukus lalu panggang', 'Kukus 20 menit, panggang sebentar agar daunnya harum.'),
    ],
  },
  {
    id: 'tumis-kangkung-tahu',
    name: 'Tumis kangkung tahu',
    emoji: '🥦',
    tone: 'sun',
    tagline: 'Renyah, hijau, dan di bawah 300 kkal.',
    kcal: 260,
    minutes: 12,
    grams: 240,
    proteinG: 15,
    carbsG: 14,
    fatG: 15,
    contains: ['Kedelai'],
    items: [
      { name: 'Kangkung', amount: '1 ikat' },
      { name: 'Tahu', amount: '100 g' },
      { name: 'Bawang putih', amount: '2 siung' },
    ],
    steps: [
      step('Goreng tahu', 'Goreng tahu potong dadu dengan sedikit minyak.'),
      step('Tumis bawang', 'Tumis bawang putih sampai harum.'),
      step('Masak kangkung', 'Masukkan kangkung dan tahu, aduk dengan api besar sebentar.'),
    ],
  },
  {
    id: 'ayam-panggang-bayam',
    name: 'Ayam panggang bayam rebus',
    emoji: '🍗',
    tone: 'accent',
    tagline: 'Mengenyangkan dengan protein paling tinggi.',
    kcal: 360,
    minutes: 30,
    grams: 260,
    proteinG: 34,
    carbsG: 10,
    fatG: 19,
    contains: [],
    items: [
      { name: 'Ayam', amount: '120 g' },
      { name: 'Bayam', amount: '1 ikat' },
    ],
    steps: [
      step('Marinasi ayam', 'Lumuri ayam dengan garam, bawang, dan sedikit kecap.'),
      step('Panggang', 'Panggang sampai matang merata di kedua sisi.'),
      step('Rebus bayam', 'Rebus bayam sebentar, tiriskan, lalu sajikan bersama ayam.'),
    ],
  },
];

export function findRecipeById(id: string): Recipe | undefined {
  return RECIPES.find((recipe) => recipe.id === id);
}
