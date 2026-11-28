/**
 * "Otak" animasi Nyam: dari waktu, mood, dan progres celebrate menjadi gerak tiap bagian tubuh.
 * Fungsi murni yang berjalan di UI thread. Satuan koordinat SVG, sudut dalam derajat.
 */
import type { NyamMood } from '@/components/nyam/types';

export type Motion = {
  rootY: number;
  rootScaleX: number;
  rootScaleY: number;
  rootRotate: number;
  shadowScale: number;
  /** Naik-turun tiap ruas; fasenya berurutan sehingga terasa merayap. */
  segmentY: [number, number, number];
  headY: number;
  headRotate: number;
  antennaBack: number;
  antennaFront: number;
  eyeScaleY: number;
  mouthScale: number;
  armBack: number;
  armFront: number;
  legRotate: [number, number, number, number, number];
  fxY: number;
  fxOpacity: number;
  fxScale: number;
};

const TAU = Math.PI * 2;

function wave(t: number, period: number, lag = 0) {
  'worklet';
  return Math.sin(((t - lag) / period) * TAU);
}

function clamp01(value: number) {
  'worklet';
  return value < 0 ? 0 : value > 1 ? 1 : value;
}

/** Kedipan tiap 3,4 detik, dengan kedip ganda sesekali. 1 = terbuka. */
function blink(t: number) {
  'worklet';
  const close = (phase: number) => {
    'worklet';
    return phase >= 0 && phase < 0.16 ? Math.sin((phase / 0.16) * Math.PI) : 0;
  };
  return 1 - 0.9 * Math.max(close((t % 3.4) - 2.6), close((t % 10.2) - 2.95));
}

/** Lompatan satu siklus (p = 0..1): ancang-ancang, melayang, mendarat gepeng. */
function hop(p: number, height: number) {
  'worklet';
  const air = p > 0.14 && p < 0.62 ? (p - 0.14) / 0.48 : -1;
  const y = air >= 0 ? -height * 4 * air * (1 - air) : 0;
  const bump = (center: number, width: number) => {
    'worklet';
    const x = (p - center) / width;
    return Math.abs(x) < 1 ? 0.5 + 0.5 * Math.cos(x * Math.PI) : 0;
  };
  const stretch = 1 - 0.11 * bump(0.09, 0.09) + 0.08 * bump(0.2, 0.1) - 0.13 * bump(0.67, 0.09);
  return { y, stretch };
}

/**
 * @param t waktu berjalan (detik)
 * @param celebrate progres perayaan 0..1; di luar rentang itu berarti tidak ada
 */
export function computeMotion(mood: NyamMood, t: number, celebrate: number): Motion {
  'worklet';
  const breath = wave(t, 2.8);
  const m: Motion = {
    rootY: 0,
    rootScaleX: 1,
    rootScaleY: 1,
    rootRotate: 0,
    shadowScale: 1,
    // Dasar: gelombang napas pelan dari kepala ke ekor.
    segmentY: [wave(t, 2.8, 0.25) * -1.6, wave(t, 2.8, 0.5) * -1.6, wave(t, 2.8, 0.75) * -1.6],
    headY: wave(t, 2.8, 0.1) * -1.4,
    headRotate: wave(t, 5.6) * 1.4,
    antennaBack: wave(t, 2.3, 0.35) * 4,
    antennaFront: wave(t, 2.3, 0.15) * 4,
    eyeScaleY: blink(t),
    mouthScale: 1,
    armBack: breath * 2.5,
    armFront: -breath * 2.5,
    legRotate: [0, 0, 0, 0, 0],
    fxY: wave(t, 1.8) * 2,
    fxOpacity: 1,
    fxScale: 1,
  };

  if (mood === 'walk' || mood === 'run') {
    const period = mood === 'run' ? 0.56 : 0.96;
    const lift = mood === 'run' ? 9 : 8;
    const crawl = (i: number) => {
      'worklet';
      return -lift * Math.max(0, wave(t, period, i * period * 0.22));
    };
    m.segmentY = [crawl(1), crawl(2), crawl(3)];
    m.headY = crawl(0) * 0.45;
    m.headRotate = wave(t, period, 0.1) * 2.5;
    const swing = mood === 'run' ? 20 : 13;
    m.legRotate = [
      wave(t, period / 2) * swing,
      wave(t, period / 2, period / 4) * swing,
      wave(t, period / 2) * swing * 0.7,
      wave(t, period / 2, period / 4) * swing * 0.7,
      wave(t, period / 2) * swing * 0.7,
    ];
    m.armBack = wave(t, period) * 16;
    m.armFront = wave(t, period) * -16;
    m.antennaBack = wave(t, period / 2, 0.08) * 9;
    m.antennaFront = wave(t, period / 2, 0.04) * 9;
    m.fxY = 0;
    m.fxOpacity = 0.55 + 0.45 * wave(t, period / 2);
  } else if (mood === 'wave') {
    m.armFront = wave(t, 0.62) * 15;
    m.headRotate = wave(t, 1.24) * 2.5;
    m.antennaFront = wave(t, 0.62, 0.1) * 6;
    m.fxOpacity = 0.65 + 0.35 * wave(t, 0.62, 0.1);
    m.fxScale = 1 + 0.04 * wave(t, 0.62, 0.1);
  } else if (mood === 'happy') {
    m.rootY = -Math.abs(wave(t, 1.2)) * 5;
    m.headRotate = wave(t, 1.2) * 4.5;
    m.armBack = wave(t, 0.6) * 9;
    m.armFront = wave(t, 0.6) * -9;
    m.eyeScaleY = 1;
  } else if (mood === 'jump' || mood === 'cheer') {
    const p = (t % 1.5) / 1.5;
    const h = hop(p, 16);
    m.rootY = h.y;
    m.rootScaleY = h.stretch;
    m.armBack = wave(t, 0.5) * 10;
    m.armFront = wave(t, 0.5) * -10;
    const lag = hop((p + 0.9) % 1, 16).y;
    m.antennaBack = lag * 0.9;
    m.antennaFront = -lag * 0.9;
    m.segmentY = [-lag * 0.18, -lag * 0.28, -lag * 0.38];
    m.fxScale = 1 + 0.08 * wave(t, 0.75);
    m.fxOpacity = 0.75 + 0.25 * wave(t, 0.75, 0.2);
    m.eyeScaleY = 1;
  } else if (mood === 'sad') {
    m.headRotate = wave(t, 4.4) * 2;
    m.headY = 1.5 + wave(t, 4.4) * 1.5;
    m.antennaBack = wave(t, 4.4, 0.5) * 2;
    m.antennaFront = wave(t, 4.4, 0.3) * 2;
    const p = (t % 2.4) / 2.4;
    m.fxY = p * 18;
    m.fxOpacity = clamp01(p * 6) * clamp01((1 - p) * 3);
  } else if (mood === 'sleeping') {
    m.segmentY = [wave(t, 4.2, 0.3) * -2.4, wave(t, 4.2, 0.6) * -2.4, wave(t, 4.2, 0.9) * -2.4];
    m.headY = wave(t, 4.2) * 2.4;
    m.headRotate = wave(t, 4.2, 0.4) * 2;
    const p = (t % 2.8) / 2.8;
    m.fxY = -p * 12;
    m.fxOpacity = clamp01(p * 5) * clamp01((1 - p) * 3);
    m.armBack = 0;
    m.armFront = 0;
    m.eyeScaleY = 1;
  } else if (mood === 'eating') {
    m.mouthScale = 1 + 0.28 * wave(t, 0.36);
    m.headRotate = wave(t, 0.72) * 2.4;
    m.armFront = wave(t, 0.72) * 2.5;
    m.eyeScaleY = 1;
    m.fxY = ((t % 0.9) / 0.9) * 9;
    m.fxOpacity = 1 - (t % 0.9) / 0.9;
  } else if (mood === 'surprised') {
    const p = t % 2.2;
    m.rootRotate = p < 0.5 ? wave(t, 0.13) * 2.4 * (1 - p * 2) : 0;
    m.rootY = p < 0.3 ? -Math.sin((p / 0.3) * Math.PI) * 7 : 0;
    m.fxScale = 1 + 0.12 * wave(t, 0.55);
  } else if (mood === 'love') {
    m.headRotate = wave(t, 2.2) * 5.5;
    m.fxY = -4 + wave(t, 1.6) * 5;
    m.fxScale = 1 + 0.07 * wave(t, 0.8);
    m.eyeScaleY = 1;
  } else if (mood === 'thinking') {
    m.headRotate = wave(t, 3.4) * 3;
    m.fxOpacity = 0.6 + 0.4 * wave(t, 1.4);
    m.fxY = wave(t, 1.4, 0.3) * 3;
  } else if (mood === 'searching') {
    m.armFront = wave(t, 1.9) * 6;
    m.headRotate = wave(t, 1.9, 0.12) * 3;
  } else if (mood === 'pointing') {
    m.armFront = wave(t, 1.3) * 4.5;
    m.headRotate = wave(t, 2.6) * 2;
  } else if (mood === 'workout') {
    const lift = Math.max(0, wave(t, 1.15));
    m.armFront = -lift * 15;
    m.rootScaleY = 1 - lift * 0.025;
    m.fxY = ((t % 1.15) / 1.15) * 10;
    m.fxOpacity = 1 - (t % 1.15) / 1.15;
    m.eyeScaleY = 1;
  } else if (mood === 'drinking') {
    const sip = Math.max(0, wave(t, 2.4));
    m.armFront = -sip * 6;
    m.headRotate = -sip * 3;
    m.eyeScaleY = 1;
  } else if (mood === 'cooking') {
    m.armFront = wave(t, 0.85) * 9;
    m.headRotate = wave(t, 1.7) * 2.5;
    const p = (t % 1.7) / 1.7;
    m.fxY = -p * 10;
    m.fxOpacity = 1 - p;
    m.eyeScaleY = 1;
  } else if (mood === 'confused') {
    m.headRotate = wave(t, 2.6) * 6;
    m.fxY = wave(t, 1.3) * 3.5;
  } else if (mood === 'peek') {
    // Sesekali menunduk di balik tebing lalu muncul lagi.
    const p = (t % 4.2) / 4.2;
    m.rootY = p > 0.62 && p < 0.9 ? Math.sin(((p - 0.62) / 0.28) * Math.PI) * 24 : wave(t, 2.1);
  }

  if (celebrate >= 0 && celebrate < 1) {
    const h = hop(celebrate, 30);
    m.rootY = h.y;
    m.rootScaleY = h.stretch;
    const trail = hop(clamp01(celebrate - 0.07), 30).y;
    m.antennaBack += trail * 0.7;
    m.antennaFront -= trail * 0.7;
    m.segmentY = [-trail * 0.12, -trail * 0.2, -trail * 0.28];
  }

  // Volume dijaga: makin gepeng makin lebar. Bayangan mengecil saat melayang.
  m.rootScaleX = 1 + (1 - m.rootScaleY) * 0.7;
  m.shadowScale = 1 + Math.max(-30, Math.min(0, m.rootY)) / 95;
  return m;
}
