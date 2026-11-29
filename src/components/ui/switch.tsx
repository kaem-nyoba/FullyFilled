import { Pressable } from 'react-native';
import Animated, {
  interpolateColor,
  ReduceMotion,
  useAnimatedStyle,
  useDerivedValue,
  withSpring,
} from 'react-native-reanimated';

import { colors, shadows } from '@/constants/theme';

/** Kenop dan warna jalur bergerak dari satu nilai yang sama, jadi selalu sinkron. */
const SPRING = { duration: 300, dampingRatio: 1, reduceMotion: ReduceMotion.System } as const;
const TRAVEL = 18;

export function Switch({
  value,
  onValueChange,
  accessibilityLabel,
}: {
  value: boolean;
  onValueChange: (value: boolean) => void;
  accessibilityLabel: string;
}) {
  const progress = useDerivedValue(() => withSpring(value ? 1 : 0, SPRING), [value]);

  const track = useAnimatedStyle(() => ({
    backgroundColor: interpolateColor(progress.value, [0, 1], [colors.input, colors.primary]),
  }));
  const knob = useAnimatedStyle(() => ({
    transform: [{ translateX: progress.value * TRAVEL }],
  }));

  return (
    <Pressable
      accessibilityLabel={accessibilityLabel}
      accessibilityRole="switch"
      accessibilityState={{ checked: value }}
      hitSlop={10}
      onPress={() => onValueChange(!value)}
    >
      <Animated.View style={[{ width: 46, height: 28, borderRadius: 14, padding: 3 }, track]}>
        <Animated.View
          style={[
            {
              width: 22,
              height: 22,
              borderRadius: 11,
              backgroundColor: colors.background,
              boxShadow: shadows.knob,
            },
            knob,
          ]}
        />
      </Animated.View>
    </Pressable>
  );
}
