import type { BodyProfile } from '@/services/ApiService';
export type User = {
  /** ID akun di server (PocketBase). */
  id: string;
  email: string;
  name: string;
  /** Token JWT dari POST /auth/login atau /auth/register. */
  token: string;
};
export type Reminders = {
  water: boolean;
  move: boolean;
  cook: boolean;
};

export type Profile = {
  currentKg: number;
  goalKg: number;
  ingredients: string[];
  activities: string[];
  /** Pantangan makan; menu yang mengandungnya tidak ditawarkan. */
  restrictions: string[];
  reminders: Reminders;
  /** Waktu simpan (ms). Dipakai sebagai pemicu animasi celebrate Nyam. */
  savedAt: number;
    /** Data tubuh opsional untuk kalori personal. null = pakai estimasi umum. */
  body: BodyProfile | null;
};

export type FavoriteKind = 'meals' | 'places';

export type Favorites = Record<FavoriteKind, string[]>;

export type ChosenMeal = {
  id: string;
  /** Tanggal lokal, mis. "2026-11-28". */
  date: string;
};

/** Titik awal rute: GPS HP, atau titik yang ditandai sendiri di peta. */
export type StartChoice = { mode: 'gps' } | { mode: 'manual'; lat: number; lng: number };

export type PersistedState = {
  user: User | null;
  profile: Profile | null;
  favorites: Favorites;
  chosenMeal: ChosenMeal | null;
  startChoice: StartChoice;
};

export type AppState = PersistedState & { hydrated: boolean };

export type AppAction =
  | { type: 'hydrate'; payload: PersistedState | null }
  | { type: 'sign-in'; user: User }
  | { type: 'sign-out' }
  | { type: 'save-profile'; profile: Profile }
  | { type: 'toggle-favorite'; kind: FavoriteKind; id: string }
  | { type: 'choose-meal'; meal: ChosenMeal }
  | { type: 'set-start'; choice: StartChoice };
