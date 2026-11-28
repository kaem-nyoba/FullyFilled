import AsyncStorage from '@react-native-async-storage/async-storage';

import { emptyData } from '@/state/reducer';
import type { PersistedState, Profile } from '@/state/types';

const STORAGE_KEY = 'fullyfilled:state:v1';

/** Profil dari versi aplikasi sebelumnya belum punya pantangan dan pengingat. */
function upgradeProfile(profile: Partial<Profile> | null | undefined): Profile | null {
  if (!profile || typeof profile.currentKg !== 'number' || typeof profile.goalKg !== 'number') {
    return null;
  }
  return {
    currentKg: profile.currentKg,
    goalKg: profile.goalKg,
    ingredients: profile.ingredients ?? [],
    activities: profile.activities ?? [],
    restrictions: profile.restrictions ?? [],
    reminders: profile.reminders ?? { water: true, move: true, cook: false },
    savedAt: profile.savedAt ?? 0,
  };
}

export async function loadPersistedState(): Promise<PersistedState | null> {
  try {
    const raw = await AsyncStorage.getItem(STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<PersistedState>;
    return {
      user: parsed.user ?? null,
      profile: upgradeProfile(parsed.profile),
      favorites: { ...emptyData.favorites, ...parsed.favorites },
      chosenMeal: parsed.chosenMeal ?? null,
    };
  } catch {
    // Data rusak atau penyimpanan tidak tersedia: mulai dari kosong.
    return null;
  }
}

export async function savePersistedState(state: PersistedState): Promise<void> {
  try {
    await AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch {
    // Gagal menyimpan tidak boleh menghentikan aplikasi.
  }
}
