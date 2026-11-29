import type { LucideIcon } from 'lucide-react-native';
import { useState } from 'react';
import { View } from 'react-native';
import Animated, { ReduceMotion, useAnimatedStyle, withSpring } from 'react-native-reanimated';

import { PressableScale } from '@/components/ui/pressable-scale';
import { Text } from '@/components/ui/text';
import { colors, radius, shadows } from '@/constants/theme';

/** Penanda bergeser tanpa memantul: ini ketukan, bukan lemparan. */
const SPRING = { duration: 340, dampingRatio: 1, reduceMotion: ReduceMotion.System } as const;

export type SegmentedOption<T extends string> = { value: T; icon: LucideIcon };

/** Tab bersegmen dengan penanda yang bergeser mulus. */
export function Segmented<T extends string>({
  options,
  value,
  onChange,
}: {
  options: readonly SegmentedOption<T>[];
  value: T;
  onChange: (value: T) => void;
}) {
  const [width, setWidth] = useState(0);
  const item = width / options.length;
  const index = Math.max(
    0,
    options.findIndex((option) => option.value === value),
  );
  const indicator = useAnimatedStyle(
    () => ({
      transform: [{ translateX: withSpring(index * item, SPRING) }],
    }),
    [index, item],
  );

  return (
    <View
      accessibilityRole="radiogroup"
      style={{
        padding: 5,
        borderRadius: radius.full,
        backgroundColor: colors.muted,
        borderWidth: 1,
        borderColor: colors.border,
      }}
    >
      <View
        onLayout={(event) => setWidth(event.nativeEvent.layout.width)}
        style={{ flexDirection: 'row' }}
      >
        {width > 0 ? (
          <Animated.View
            style={[
              {
                position: 'absolute',
                top: 0,
                bottom: 0,
                width: item,
                borderRadius: radius.full,
                backgroundColor: colors.primary,
                boxShadow: shadows.glow,
              },
              indicator,
            ]}
          />
        ) : null}
        {options.map(({ value: key, icon: Icon }) => {
          const on = key === value;
          const color = on ? colors.primaryForeground : colors.mutedForeground;
          return (
            <View key={key} style={{ flex: 1 }}>
              <PressableScale
                accessibilityLabel={key}
                accessibilityRole="radio"
                accessibilityState={{ selected: on }}
                onPress={() => onChange(key)}
                style={{
                  height: 44,
                  flexDirection: 'row',
                  gap: 6,
                  alignItems: 'center',
                  justifyContent: 'center',
                }}
                testID={`segment-${key}`}
              >
                <Icon color={color} size={18} strokeWidth={2.2} />
                <Text color={color} variant="label">
                  {key}
                </Text>
              </PressableScale>
            </View>
          );
        })}
      </View>
    </View>
  );
}
