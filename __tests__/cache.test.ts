import AsyncStorage from '@react-native-async-storage/async-storage';

import { ageLabel, readCache, writeCache } from '@/services/cache';

beforeEach(async () => {
  await AsyncStorage.clear();
});

describe('cache', () => {
  it('menyimpan lalu membaca kembali nilai yang sama', async () => {
    await writeCache('trails:a', { places: [1, 2] }, 1000);
    expect(await readCache('trails:a')).toEqual({ value: { places: [1, 2] }, savedAt: 1000 });
  });

  it('kunci yang belum pernah disimpan → null', async () => {
    expect(await readCache('tidak-ada')).toBeNull();
  });

  it('data yang lebih tua dari batas umur dianggap kedaluwarsa', async () => {
    await writeCache('x', 'nilai', 1000);
    expect(await readCache('x', 500, 2000)).toBeNull();
    expect(await readCache('x', 5000, 2000)).not.toBeNull();
  });

  it('data rusak → null, tidak melempar error', async () => {
    await AsyncStorage.setItem('fullyfilled:cache:v1:rusak', '{bukan json');
    expect(await readCache('rusak')).toBeNull();
  });
});

describe('ageLabel', () => {
  const now = 10 * 24 * 3600 * 1000;
  it('menyebut selisih waktu dengan satuan yang pas', () => {
    expect(ageLabel(now - 20_000, now)).toBe('baru saja');
    expect(ageLabel(now - 5 * 60_000, now)).toBe('5 menit lalu');
    expect(ageLabel(now - 3 * 3600_000, now)).toBe('3 jam lalu');
    expect(ageLabel(now - 2 * 24 * 3600_000, now)).toBe('2 hari lalu');
  });
});
