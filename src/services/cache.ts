import AsyncStorage from '@react-native-async-storage/async-storage';

const PREFIX = 'fullyfilled:cache:v1:';

export type Cached<T> = { value: T; savedAt: number };

/**
 * Menyimpan jawaban API terakhir yang berhasil di HP. Dipakai sebagai cadangan saat server atau
 * API kelompok lain mati. Gagal menyimpan tidak boleh mengganggu aplikasi.
 */
export async function writeCache<T>(key: string, value: T, now = Date.now()): Promise<void> {
  try {
    const entry: Cached<T> = { value, savedAt: now };
    await AsyncStorage.setItem(PREFIX + key, JSON.stringify(entry));
  } catch {
    // Penyimpanan penuh atau tidak tersedia: abaikan.
  }
}

/** Membaca cadangan. Tidak ada, rusak, atau lebih tua dari `maxAgeMs` → null. */
export async function readCache<T>(
  key: string,
  maxAgeMs = Number.POSITIVE_INFINITY,
  now = Date.now(),
): Promise<Cached<T> | null> {
  try {
    const raw = await AsyncStorage.getItem(PREFIX + key);
    if (!raw) return null;
    const entry = JSON.parse(raw) as Partial<Cached<T>>;
    if (typeof entry.savedAt !== 'number' || entry.value === undefined) return null;
    if (now - entry.savedAt > maxAgeMs) return null;
    return { value: entry.value, savedAt: entry.savedAt };
  } catch {
    return null;
  }
}

/** "baru saja", "5 menit lalu", "3 jam lalu", "2 hari lalu". */
export function ageLabel(savedAt: number, now = Date.now()): string {
  const minutes = Math.floor(Math.max(0, now - savedAt) / 60000);
  if (minutes < 1) return 'baru saja';
  if (minutes < 60) return `${minutes} menit lalu`;
  const hours = Math.floor(minutes / 60);
  if (hours < 24) return `${hours} jam lalu`;
  return `${Math.floor(hours / 24)} hari lalu`;
}
