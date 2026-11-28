import { Check } from 'lucide-react-native';

import { cardSurface } from '@/components/ui/card';
import { PressableScale } from '@/components/ui/pressable-scale';
import { Text } from '@/components/ui/text';
import { colors, radius, shadows } from '@/constants/theme';

export type ChipProps = {
  label: string;
  selected?: boolean;
  onPress?: () => void;
  testID?: string;
};

/** Terpilih = hijau dan centang, bukan hanya warna. */
export function Chip({ label, selected = false, onPress, testID }: ChipProps) {
  return (
    <PressableScale
      accessibilityLabel={label}
      accessibilityRole="checkbox"
      accessibilityState={{ checked: selected }}
      onPress={onPress}
      pressedScale={0.95}
      style={[
        {
          height: 44,
          paddingHorizontal: 16,
          borderRadius: radius.full,
          flexDirection: 'row',
          alignItems: 'center',
          gap: 6,
        },
        selected ? { backgroundColor: colors.primary, boxShadow: shadows.glow } : cardSurface,
      ]}
      testID={testID}
    >
      {selected ? <Check color={colors.primaryForeground} size={16} strokeWidth={3} /> : null}
      <Text color={selected ? colors.primaryForeground : colors.foreground} variant="label">
        {label}
      </Text>
    </PressableScale>
  );
}
