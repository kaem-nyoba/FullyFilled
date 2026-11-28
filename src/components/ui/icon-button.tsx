import type { LucideIcon } from 'lucide-react-native';
import { View } from 'react-native';

import { Glass } from '@/components/ui/glass';
import { PressableScale } from '@/components/ui/pressable-scale';
import { colors, shadows } from '@/constants/theme';

export type IconButtonProps = {
  icon: LucideIcon;
  accessibilityLabel: string;
  onPress?: () => void;
  /** `glass` untuk header dan pop-up, `primary` untuk aksi di dalam kartu. */
  variant?: 'glass' | 'primary';
  /** Ikon terisi warna aksen, mis. hati yang sudah disimpan. */
  filled?: boolean;
  testID?: string;
};

const SIZE = 46;
const center = {
  width: SIZE,
  height: SIZE,
  alignItems: 'center',
  justifyContent: 'center',
} as const;

export function IconButton({
  icon: Icon,
  accessibilityLabel,
  onPress,
  variant = 'glass',
  filled = false,
  testID,
}: IconButtonProps) {
  const color = variant === 'primary' ? colors.primaryForeground : colors.foreground;
  const glyph = (
    <Icon
      color={filled ? colors.accent : color}
      fill={filled ? colors.accent : 'none'}
      size={20}
      strokeWidth={2.2}
    />
  );

  return (
    <PressableScale
      accessibilityLabel={accessibilityLabel}
      onPress={onPress}
      pressedScale={0.9}
      testID={testID}
    >
      {variant === 'glass' ? (
        <Glass contentStyle={center} opacity={0.5} radius={SIZE / 2}>
          {glyph}
        </Glass>
      ) : (
        <View
          style={[
            center,
            { borderRadius: SIZE / 2, backgroundColor: colors.primary, boxShadow: shadows.glow },
          ]}
        >
          {glyph}
        </View>
      )}
    </PressableScale>
  );
}
