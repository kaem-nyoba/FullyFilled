import { MapPin } from 'lucide-react-native';
import { View } from 'react-native';
import Svg, { Circle, Path, Rect } from 'react-native-svg';

import { cardSurface } from '@/components/ui/card';
import { Text } from '@/components/ui/text';
import { colors, radius } from '@/constants/theme';

/**
 * Ilustrasi peta dengan label lokasi. Sementara berupa gambar vektor statis;
 * ganti dengan peta sungguhan memakai `route.geometry` dari core service.
 */
export function MapCard({ label, height = 172 }: { label: string; height?: number }) {
  return (
    <View
      accessibilityLabel={`Ilustrasi peta, ${label}`}
      style={{ height, borderRadius: radius.xl, overflow: 'hidden' }}
    >
      <Svg height="100%" preserveAspectRatio="xMidYMid slice" viewBox="0 0 350 172" width="100%">
        <Rect fill={colors.primarySoft} height="172" width="350" />
        <Path d="M0 51H350M0 123H350M97 0V172M251 0V172" stroke="#FFFFFF" strokeWidth="10" />
        <Rect fill={colors.sunSoft} height="42" rx="10" width="64" x="16" y="66" />
        <Rect fill={colors.muted} height="42" rx="10" width="56" x="116" y="66" />
        <Rect fill={colors.skySoft} height="42" rx="10" width="50" x="184" y="66" />
        <Rect fill={colors.mint} height="48" rx="10" width="68" x="268" y="62" />
        <Path
          d="M97 122V24H301V58"
          fill="none"
          stroke={colors.primary}
          strokeDasharray="2 9"
          strokeLinecap="round"
          strokeWidth="5"
        />
        <Circle cx="97" cy="123" fill={colors.primary} r="9" stroke="#FFFFFF" strokeWidth="3" />
        <Circle cx="301" cy="59" fill={colors.accent} r="9" stroke="#FFFFFF" strokeWidth="3" />
      </Svg>
      <View
        style={[
          cardSurface,
          {
            position: 'absolute',
            left: 12,
            bottom: 12,
            flexDirection: 'row',
            alignItems: 'center',
            gap: 6,
            paddingHorizontal: 12,
            paddingVertical: 8,
            borderRadius: radius.full,
          },
        ]}
      >
        <MapPin color={colors.primary} size={16} strokeWidth={2.4} />
        <Text variant="caption">{label}</Text>
      </View>
    </View>
  );
}
