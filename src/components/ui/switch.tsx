import { Pressable } from 'react-native';
import Animated, { useAnimatedStyle, withSpring } from 'react-native-reanimated';

import { colors } from '@/constants/theme';

export function Switch({
  value,
  onValueChange,
  accessibilityLabel,
}: {
  value: boolean;
  onValueChange: (value: boolean) => void;
  accessibilityLabel: string;
}) {
  const knob = useAnimatedStyle(
    () => ({
      transform: [{ translateX: withSpring(value ? 18 : 0, { damping: 18, stiffness: 240 }) }],
    }),
    [value],
  );

  return (
    <Pressable
      accessibilityLabel={accessibilityLabel}
      accessibilityRole="switch"
      accessibilityState={{ checked: value }}
      hitSlop={10}
      onPress={() => onValueChange(!value)}
      style={{
        width: 46,
        height: 28,
        borderRadius: 14,
        padding: 3,
        backgroundColor: value ? colors.primary : colors.input,
      }}
    >
      <Animated.View
        style={[
          { width: 22, height: 22, borderRadius: 11, backgroundColor: colors.background },
          knob,
        ]}
      />
    </Pressable>
  );
}
