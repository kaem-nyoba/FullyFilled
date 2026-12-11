import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useReducer,
  useState,
  type ReactNode,
} from 'react';

import {
  ApiService,
  setAuthToken,
  setUnauthorizedHandler,
  type ServerProfile,
} from '@/services/ApiService';
import { appReducer, initialState } from '@/state/reducer';
import { loadPersistedState, savePersistedState } from '@/state/storage';
import type { AppState, FavoriteKind, Profile, StartChoice, User } from '@/state/types';
import { todayKey } from '@/utils/date';

/** Status sinkron profil ke server setelah "Simpan target". */
export type ProfileSync = 'idle' | 'syncing' | 'synced' | 'failed';

type AppStateValue = AppState & {
  /** Masuk dengan akun dari server. Profil server (bila ada) dipakai untuk mengisi profil lokal. */
  signIn: (user: User, serverProfile?: ServerProfile | null) => void;
  signOut: () => void;
  saveProfile: (profile: Omit<Profile, 'savedAt'>) => Profile;
  profileSync: ProfileSync;
  toggleFavorite: (kind: FavoriteKind, id: string) => void;
  chooseMeal: (id: string) => void;
  setStartChoice: (choice: StartChoice) => void;
  /** Placeholder pembelian: langsung menjadikan pengguna Pro. */
  becomePro: () => void;
};

const AppStateContext = createContext<AppStateValue | null>(null);

/** Profil lokal → bentuk profil di server (pantangan tetap di HP). */
function toServerProfile(profile: Omit<Profile, 'savedAt'>): ServerProfile {
  return {
    currentKg: profile.currentKg,
    goalKg: profile.goalKg,
    heightCm: profile.body?.heightCm ?? null,
    ageYears: profile.body?.ageYears ?? null,
    sex: profile.body?.sex ?? null,
    dailyWalkTargetM: null,
  };
}

/** Profil server → profil lokal. null bila berat sekarang atau target belum diisi di server. */
function fromServerProfile(server: ServerProfile, local: Profile | null): Profile | null {
  if (server.currentKg === null || server.goalKg === null) return null;
  const body =
    server.heightCm !== null && server.ageYears !== null && server.sex !== null
      ? { heightCm: server.heightCm, ageYears: server.ageYears, sex: server.sex }
      : null;
  return {
    currentKg: server.currentKg,
    goalKg: server.goalKg,
    restrictions: local?.restrictions ?? [],
    body,
    savedAt: 0, // 0 = tidak memicu animasi "tersimpan"
  };
}

export function AppStateProvider({ children }: { children: ReactNode }) {
  const [state, dispatch] = useReducer(appReducer, initialState);
  const [profileSync, setProfileSync] = useState<ProfileSync>('idle');

  useEffect(() => {
    let active = true;
    loadPersistedState().then((persisted) => {
      if (active) dispatch({ type: 'hydrate', payload: persisted });
    });
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    if (!state.hydrated) return;
    const { user, profile, favorites, chosenMeal, startChoice, isPro } = state;
    void savePersistedState({ user, profile, favorites, chosenMeal, startChoice, isPro });
  }, [state]);

  // Setiap request ke API membawa token pengguna yang sedang masuk.
  useEffect(() => {
    setAuthToken(state.user?.token ?? null);
  }, [state.user]);

  const signOut = useCallback(() => {
    setAuthToken(null);
    setProfileSync('idle');
    dispatch({ type: 'sign-out' });
  }, []);

  // Token kedaluwarsa atau ditolak server → keluar otomatis, pengguna diminta masuk lagi.
  useEffect(() => {
    setUnauthorizedHandler(signOut);
    return () => setUnauthorizedHandler(null);
  }, [signOut]);

  const signIn = useCallback(
    (user: User, serverProfile?: ServerProfile | null) => {
      setAuthToken(user.token);
      dispatch({ type: 'sign-in', user });
      const profile = serverProfile ? fromServerProfile(serverProfile, state.profile) : null;
      if (profile) dispatch({ type: 'save-profile', profile });
    },
    [state.profile],
  );

  const saveProfile = useCallback((profile: Omit<Profile, 'savedAt'>) => {
    const saved: Profile = { ...profile, savedAt: Date.now() };
    dispatch({ type: 'save-profile', profile: saved });
    // Simpan juga ke akun di server. Gagal pun tidak apa-apa: data tetap tersimpan di HP.
    setProfileSync('syncing');
    ApiService.updateProfile(toServerProfile(profile))
      .then(() => setProfileSync('synced'))
      .catch(() => setProfileSync('failed'));
    return saved;
  }, []);

  const toggleFavorite = useCallback(
    (kind: FavoriteKind, id: string) => dispatch({ type: 'toggle-favorite', kind, id }),
    [],
  );
  const chooseMeal = useCallback(
    (id: string) => dispatch({ type: 'choose-meal', meal: { id, date: todayKey() } }),
    [],
  );
  const setStartChoice = useCallback(
    (choice: StartChoice) => dispatch({ type: 'set-start', choice }),
    [],
  );
  const becomePro = useCallback(() => dispatch({ type: 'become-pro' }), []);

  const value = useMemo(
    () => ({
      ...state,
      signIn,
      signOut,
      saveProfile,
      profileSync,
      toggleFavorite,
      chooseMeal,
      setStartChoice,
      becomePro,
    }),
    [state, signIn, signOut, saveProfile, profileSync, toggleFavorite, chooseMeal, setStartChoice, becomePro],
  );

  return <AppStateContext.Provider value={value}>{children}</AppStateContext.Provider>;
}

export function useAppState(): AppStateValue {
  const value = useContext(AppStateContext);
  if (!value) throw new Error('useAppState harus dipakai di dalam <AppStateProvider>.');
  return value;
}
