/** Pilihan di layar Target. */
export const INGREDIENT_OPTIONS = [
  'Tempe',
  'Tahu',
  'Telur',
  'Bayam',
  'Ayam',
  'Ikan kembung',
  'Kangkung',
] as const;

export const ACTIVITY_OPTIONS = ['Jalan kaki', 'Bersepeda', 'Lari', 'Senam'] as const;

export const NO_RESTRICTION = 'Tidak ada';
export const RESTRICTION_OPTIONS = [NO_RESTRICTION, 'Seafood', 'Telur', 'Kedelai'] as const;

/** Akun demo yang tampil di layar masuk. Akun ini harus sudah terdaftar di backend (lihat README). */
export const DEMO_ACCOUNT = { email: 'demo@fullyfilled.app', password: 'Demo1234' } as const;
