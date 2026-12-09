import { todayKey } from '@/utils/date';
import { changeSummary, formatKg, formatNumber, paceNote, weeksToGoal } from '@/utils/target';

describe('format angka', () => {
  it('memakai koma desimal dan membulatkan 1 angka', () => {
    expect(formatNumber(68.54)).toBe('68,5');
    expect(formatKg(62)).toBe('62 kg');
  });
});

describe('target berat', () => {
  it('changeSummary menyebut turun, naik, atau sudah sama', () => {
    expect(changeSummary(68, 62)).toMatch(/^Turun 6 kg/);
    expect(changeSummary(55, 58.5)).toMatch(/^Naik 3,5 kg/);
    expect(changeSummary(60, 60)).toMatch(/sudah sama/);
  });

  it('paceNote menyesuaikan arah target', () => {
    expect(paceNote(68, 62)).toMatch(/Turun 0,5 kg per minggu/);
    expect(paceNote(60, 60)).toMatch(/sudah pas/);
  });

  it('weeksToGoal = selisih ÷ 0,5 kg per minggu, dibulatkan ke atas', () => {
    expect(weeksToGoal(68, 62)).toBe(12);
    expect(weeksToGoal(62.3, 62)).toBe(1);
    expect(weeksToGoal(62, 62)).toBe(0);
  });
});

describe('todayKey', () => {
  it('menghasilkan YYYY-MM-DD dengan nol di depan', () => {
    expect(todayKey(new Date(2026, 0, 5))).toBe('2026-01-05');
    expect(todayKey(new Date(2026, 11, 31))).toBe('2026-12-31');
  });
});
