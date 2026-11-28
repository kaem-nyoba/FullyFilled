export type User = {
  email: string;
  name: string;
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
};

export type FavoriteKind = 'meals' | 'places';

export type Favorites = Record<FavoriteKind, string[]>;

export type ChosenMeal = {
  id: string;
  /** Tanggal lokal, mis. "2026-11-28". */
  date: string;
};

export type PersistedState = {
  user: User | null;
  profile: Profile | null;
  favorites: Favorites;
  chosenMeal: ChosenMeal | null;
};

export type AppState = PersistedState & { hydrated: boolean };

export type AppAction =
  | { type: 'hydrate'; payload: PersistedState | null }
  | { type: 'sign-in'; user: User }
  | { type: 'sign-out' }
  | { type: 'save-profile'; profile: Profile }
  | { type: 'toggle-favorite'; kind: FavoriteKind; id: string }
  | { type: 'choose-meal'; meal: ChosenMeal };
