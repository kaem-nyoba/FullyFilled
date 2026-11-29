import type { ReactNode } from 'react';
import { Pressable, type PressableProps, type StyleProp, type ViewStyle } from 'react-native';
import Animated, {
  Easing,
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withSpring,
  withTiming,
} from 'react-native-reanimated';

/** Tekan: cepat dan pasti, langsung saat jari menyentuh. */
const PRESS = { duration: 110, easing: Easing.bezier(0.23, 1, 0.32, 1) } as const;
/** Lepas: spring tanpa pantulan, lanjut mulus dari skala saat ini walau ditekan berulang. */
const RELEASE = { duration: 320, dampingRatio: 1 } as const;

export type PressableScaleProps = Omit<PressableProps, 'style' | 'children'> & {
  style?: StyleProp<ViewStyle>;
  /** Skala saat ditekan. */
  pressedScale?: number;
  children: ReactNode;
};

/**
 * Satu-satunya umpan balik tekan di aplikasi: sedikit mengecil. Dengan reduce motion,
 * gerakan diganti redup sesaat supaya tekanan tetap terasa.
 */
export function PressableScale({
  style,
  pressedScale = 0.97,
  children,
  onPressIn,
  onPressOut,
  ...rest
}: PressableScaleProps) {
  const pressed = useSharedValue(0);
  const reduceMotion = useReducedMotion();
  const animated = useAnimatedStyle(() =>
    reduceMotion
      ? { opacity: 1 - pressed.value * 0.25 }
      : { transform: [{ scale: 1 - pressed.value * (1 - pressedScale) }] },
  );

  return (
    <Pressable
      accessibilityRole="button"
      onPressIn={(event) => {
        pressed.set(withTiming(1, PRESS));
        onPressIn?.(event);
      }}
      onPressOut={(event) => {
        pressed.set(withSpring(0, RELEASE));
        onPressOut?.(event);
      }}
      {...rest}
    >
      <Animated.View style={[style, animated]}>{children}</Animated.View>
    </Pressable>
  );
}
