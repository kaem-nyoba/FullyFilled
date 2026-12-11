import type { AppAction, AppState, PersistedState } from '@/state/types';

export const emptyData: PersistedState = {
  user: null,
  profile: null,
  favorites: { meals: [], places: [] },
  chosenMeal: null,
  startChoice: { mode: 'gps' },
  isPro: false,
};

export const initialState: AppState = { hydrated: false, ...emptyData };

export function appReducer(state: AppState, action: AppAction): AppState {
  switch (action.type) {
    case 'hydrate':
      return { hydrated: true, ...(action.payload ?? emptyData) };
    case 'sign-in':
      return { ...state, user: action.user };
    case 'sign-out':
      // Data milik akun ikut dihapus agar tidak bocor ke akun berikutnya.
      return { hydrated: true, ...emptyData };
    case 'save-profile':
      return { ...state, profile: action.profile };
    case 'toggle-favorite': {
      const list = state.favorites[action.kind];
      const next = list.includes(action.id)
        ? list.filter((id) => id !== action.id)
        : [...list, action.id];
      return { ...state, favorites: { ...state.favorites, [action.kind]: next } };
    }
    case 'choose-meal':
      return { ...state, chosenMeal: action.meal };
    case 'set-start':
      return { ...state, startChoice: action.choice };
    case 'become-pro':
      return { ...state, isPro: true };
  }
}
