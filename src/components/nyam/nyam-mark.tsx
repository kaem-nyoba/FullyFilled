import { useId } from 'react';
import Svg, { Defs, Ellipse, Path, RadialGradient, Stop } from 'react-native-svg';

import { INK } from '@/components/nyam/poses';

/** Versi kecil untuk logo: wajah Nyam di dalam lingkaran. */
export function NyamMark({ size = 46 }: { size?: number }) {
  const gradientId = `nyam-mark-${useId().replace(/[^a-zA-Z0-9]/g, '')}`;
  return (
    <Svg height={size} viewBox="0 0 100 100" width={size}>
      <Defs>
        <RadialGradient cx="34%" cy="28%" id={gradientId} r="80%">
          <Stop offset="0" stopColor="#FFC25C" />
          <Stop offset="0.5" stopColor="#FF9A26" />
          <Stop offset="1" stopColor="#FA7A0F" />
        </RadialGradient>
      </Defs>
      <Ellipse cx={50} cy={50} fill={`url(#${gradientId})`} rx={50} ry={50} />
      <Ellipse cx={34} cy={48} fill="#FFFFFF" rx={13} ry={14} />
      <Ellipse cx={66} cy={48} fill="#FFFFFF" rx={13} ry={14} />
      <Ellipse cx={35} cy={43} fill={INK} rx={7.5} ry={7.5} />
      <Ellipse cx={67} cy={43} fill={INK} rx={7.5} ry={7.5} />
      <Path d="M40 70 Q50 78 60 70" fill="none" stroke={INK} strokeLinecap="round" strokeWidth={4} />
    </Svg>
  );
}
