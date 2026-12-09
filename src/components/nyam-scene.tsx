import { useEffect, useId, useState, type Ref } from 'react';
import { StyleSheet, View } from 'react-native';
import Svg, { Circle, Defs, G, LinearGradient, Path, RadialGradient, Rect, Stop } from 'react-native-svg';

import { NyamPeek, type NyamPeekHandle } from '@/components/nyam/nyam-peek';
import { radius, shadows } from '@/constants/theme';

export type DayPeriod = 'pagi' | 'siang' | 'malam';

/** Pagi 04.00–10.59, siang 11.00–17.59, malam 18.00–03.59. */
export function dayPeriod(date = new Date()): DayPeriod {
  const hour = date.getHours();
  if (hour >= 4 && hour < 11) return 'pagi';
  if (hour >= 11 && hour < 18) return 'siang';
  return 'malam';
}

type Palette = {
  sky: [string, string];
  hills: [string, string];
};

const PALETTES: Record<DayPeriod, Palette> = {
  pagi: {
    sky: ['#9ED8FF', '#FFE2B8'],
    hills: ['#B5E8A8', '#86D08C'],
  },
  siang: {
    sky: ['#4FB3FF', '#C9ECFF'],
    hills: ['#9BE08F', '#5FBF6C'],
  },
  malam: {
    sky: ['#101B36', '#34467A'],
    hills: ['#2F5C4B', '#22463A'],
  },
};

const STARS = [
  [40, 40, 1.6], [92, 86, 1.2], [140, 30, 1.8], [196, 64, 1.1], [236, 24, 1.4],
  [280, 110, 1.2], [370, 140, 1.5], [24, 130, 1.1], [120, 140, 1.3], [350, 24, 1.2],
] as const;

function Cloud({ x, y, s, opacity = 0.9 }: { x: number; y: number; s: number; opacity?: number }) {
  return (
    <G opacity={opacity}>
      <Rect fill="#FFFFFF" height={18 * s} rx={9 * s} width={70 * s} x={x} y={y} />
      <Circle cx={x + 22 * s} cy={y + 2 * s} fill="#FFFFFF" r={14 * s} />
      <Circle cx={x + 44 * s} cy={y} fill="#FFFFFF" r={18 * s} />
    </G>
  );
}

/** Latar langit sesuai waktu: matahari pagi yang rendah, matahari siang, atau bulan dan bintang. */
function Sky({ period }: { period: DayPeriod }) {
  const id = useId().replace(/[^a-zA-Z0-9]/g, '');
  const palette = PALETTES[period];
  return (
    <Svg
      height="100%"
      preserveAspectRatio="xMidYMid slice"
      style={StyleSheet.absoluteFill}
      viewBox="0 0 400 320"
      width="100%"
    >
      <Defs>
        <LinearGradient id={`sky-${id}`} x1="0" x2="0" y1="0" y2="1">
          <Stop offset="0" stopColor={palette.sky[0]} />
          <Stop offset="1" stopColor={palette.sky[1]} />
        </LinearGradient>
        <RadialGradient cx="50%" cy="50%" id={`glow-${id}`} r="50%">
          <Stop offset="0" stopColor="#FFF3B0" stopOpacity={0.9} />
          <Stop offset="1" stopColor="#FFF3B0" stopOpacity={0} />
        </RadialGradient>
      </Defs>
      <Rect fill={`url(#sky-${id})`} height={320} width={400} />

      {period === 'pagi' ? (
        <>
          <Circle cx={64} cy={150} fill={`url(#glow-${id})`} r={80} />
          <Circle cx={64} cy={150} fill="#FFC857" r={32} />
          <Cloud s={1} x={300} y={100} />
          <Cloud opacity={0.75} s={0.7} x={176} y={62} />
        </>
      ) : null}

      {period === 'siang' ? (
        <>
          <Circle cx={336} cy={58} fill={`url(#glow-${id})`} r={84} />
          <Circle cx={336} cy={58} fill="#FFE066" r={30} />
          <Cloud s={1.1} x={40} y={72} />
          <Cloud opacity={0.8} s={0.75} x={210} y={112} />
        </>
      ) : null}

      {period === 'malam' ? (
        <>
          {STARS.map(([x, y, r]) => (
            <Circle cx={x} cy={y} fill="#FFFFFF" key={`${x}-${y}`} opacity={0.85} r={r} />
          ))}
          <Circle cx={330} cy={64} fill={`url(#glow-${id})`} opacity={0.4} r={64} />
          {/* Bulan sabit: lingkaran r24 di (330,64) dikurangi lingkaran r21 di (342,56). */}
          <Path
            d="M328.3 40.1 A24 24 0 1 0 351.5 74.7 A21 21 0 1 1 328.3 40.1 Z"
            fill="#FFF4C2"
          />
        </>
      ) : null}

      <Path d="M0 250 C 80 200, 160 210, 240 240 C 300 262, 360 230, 400 220 L400 320 L0 320 Z" fill={palette.hills[0]} />
      <Path d="M0 280 C 90 250, 200 262, 290 286 C 340 298, 380 286, 400 280 L400 320 L0 320 Z" fill={palette.hills[1]} />
    </Svg>
  );
}

const LABELS: Record<DayPeriod, string> = {
  pagi: 'Ilustrasi pagi: Nyam mengintip di bawah langit pagi',
  siang: 'Ilustrasi siang: Nyam mengintip di bawah langit cerah',
  malam: 'Ilustrasi malam: Nyam mengintip di bawah bulan dan bintang',
};

type NyamSceneProps = {
  width: number;
  ref?: Ref<NyamPeekHandle>;
};

/**
 * Kartu ilustrasi di Beranda: langit sesuai jam di HP (pagi, siang, malam) dengan kepala Nyam
 * mengintip dari bawah. Matanya mengikuti sentuhan lewat `ref.lookAt`.
 */
export function NyamScene({ width, ref }: NyamSceneProps) {
  const [period, setPeriod] = useState(() => dayPeriod());

  // Jam lokal HP dicek ulang tiap menit, supaya latar berganti sendiri saat waktunya lewat.
  useEffect(() => {
    const timer = setInterval(() => setPeriod(dayPeriod()), 60_000);
    return () => clearInterval(timer);
  }, []);

  const height = Math.round(width * 0.8);
  const nyamWidth = Math.round(width * 0.82);

  return (
    // Bayangan di pembungkus luar, karena `overflow: hidden` di dalam akan memotongnya.
    <View style={{ borderRadius: radius.xl, boxShadow: shadows.soft }}>
      <View
        accessibilityLabel={LABELS[period]}
        accessibilityRole="image"
        accessible
        style={{ width, height, borderRadius: radius.xl, overflow: 'hidden' }}
        testID={`nyam-scene-${period}`}
      >
        <Sky period={period} />
        {/* Kepala menempel di dasar kartu: sisinya melengkung turun, jadi tidak ada potongan. */}
        <View style={{ position: 'absolute', left: (width - nyamWidth) / 2, bottom: 0 }}>
          <NyamPeek ref={ref} testID="nyam-peek" width={nyamWidth} />
        </View>
      </View>
    </View>
  );
}
