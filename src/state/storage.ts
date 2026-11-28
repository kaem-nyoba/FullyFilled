import AsyncStorage from '@react-native-async-storage/async-storage';

import { emptyData } from '@/state/reducer';
import type { PersistedState, Profile, StartChoice, User } from '@/state/types';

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
    body: profile.body ?? null,
    savedAt: profile.savedAt ?? 0,
  };
}

/** Pilihan titik awal yang rusak atau belum ada → kembali ke bawaan (GPS). */
function readStartChoice(value: unknown): StartChoice {
  const choice = value as Partial<{ mode: string; lat: unknown; lng: unknown }> | null | undefined;
  const { lat, lng } = choice ?? {};
  // Versi lama menyimpan `pointId` (daftar titik); bentuk itu tidak lolos dan kembali ke GPS.
  if (
    choice?.mode === 'manual' &&
    typeof lat === 'number' &&
    typeof lng === 'number' &&
    Math.abs(lat) <= 90 &&
    Math.abs(lng) <= 180
  ) {
    return { mode: 'manual', lat, lng };
  }
  return emptyData.startChoice;
}
/** Sesi dari versi lama (login tiruan, tanpa token) dianggap tidak valid: harus masuk lagi. */
function readUser(value: unknown): User | null {
  const user = value as Partial<User> | null | undefined;
  if (
    typeof user?.id === 'string' &&
    typeof user.token === 'string' &&
    typeof user.email === 'string' &&
    typeof user.name === 'string'
  ) {
    return { id: user.id, token: user.token, email: user.email, name: user.name };
  }
  return null;
}

export async function loadPersistedState(): Promise<PersistedState | null> {
  try {
    const raw = await AsyncStorage.getItem(STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<PersistedState>;
    const user = readUser(parsed.user);
    // Belum masuk dengan akun sungguhan: data lokal milik sesi tiruan tidak dibawa.
    if (!user) return null;
    return {
      user,
      profile: upgradeProfile(parsed.profile),
      favorites: { ...emptyData.favorites, ...parsed.favorites },
      chosenMeal: parsed.chosenMeal ?? null,
      startChoice: readStartChoice(parsed.startChoice),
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
