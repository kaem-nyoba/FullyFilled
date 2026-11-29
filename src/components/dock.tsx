import { Compass, House, Target, Utensils, type LucideIcon } from 'lucide-react-native';
import type { BottomTabBarProps } from 'expo-router/js-tabs';
import { useState } from 'react';
import { View, useWindowDimensions, type LayoutChangeEvent } from 'react-native';
import Animated, {
  ReduceMotion,
  useAnimatedStyle,
  withSpring,
  withTiming,
} from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Glass } from '@/components/ui/glass';
import { PressableScale } from '@/components/ui/pressable-scale';
import { Text } from '@/components/ui/text';
import { colors } from '@/constants/theme';

const TABS: Record<string, { label: string; icon: LucideIcon }> = {
  index: { label: 'Beranda', icon: House },
  'ide-makan': { label: 'Ide makan', icon: Utensils },
  sekitar: { label: 'Sekitar', icon: Compass },
  target: { label: 'Target', icon: Target },
};

const CIRCLE = 52;
const PADDING = 8;
const GAP = 5;
const LABEL_HEIGHT = 20;
/** Pindah tab terjadi puluhan kali sehari: tanpa pantulan supaya tenang. */
const SPRING = { duration: 360, dampingRatio: 1, reduceMotion: ReduceMotion.System } as const;

type DockItemProps = {
  label: string;
  icon: LucideIcon;
  focused: boolean;
  activeWidth: number;
  onPress: () => void;
  testID: string;
};

/** Satu tombol menu. Lingkaran memulur menjadi pil saat aktif, lalu labelnya muncul. */
function DockItem({
  label,
  icon: Icon,
  focused,
  activeWidth,
  onPress,
  testID,
}: DockItemProps) {
  const [labelWidth, setLabelWidth] = useState(64);

  const pill = useAnimatedStyle(
    () => ({
      width: withSpring(focused ? activeWidth : CIRCLE, SPRING),
      backgroundColor: withTiming(focused ? colors.foreground : 'rgba(255,255,255,0.62)', {
        duration: 220,
      }),
    }),
    [focused, activeWidth],
  );
  const text = useAnimatedStyle(
    () => ({
      width: withSpring(focused ? labelWidth : 0, SPRING),
      marginLeft: withSpring(focused ? 8 : 0, SPRING),
      opacity: withTiming(focused ? 1 : 0, { duration: focused ? 260 : 100 }),
    }),
    [focused, labelWidth],
  );

  return (
    <PressableScale
      accessibilityLabel={label}
      accessibilityRole="tab"
      accessibilityState={{ selected: focused }}
      onPress={onPress}
      pressedScale={0.93}
      testID={testID}
    >
      <Animated.View
        style={[
          {
            height: CIRCLE,
            borderRadius: CIRCLE / 2,
            flexDirection: 'row',
            alignItems: 'center',
            justifyContent: 'center',
            overflow: 'hidden',
          },
          pill,
        ]}
      >
        <Icon
          color={focused ? colors.lime : colors.mutedForeground}
          size={22}
          strokeWidth={focused ? 2.4 : 2.1}
        />
        <Animated.View style={[{ height: LABEL_HEIGHT, overflow: 'hidden' }, text]}>
          {/* Lebar tetap supaya label bisa diukur saat wadahnya masih tertutup. */}
          <View style={{ position: 'absolute', top: 0, left: 0, width: 120 }}>
            <Text
              color={colors.primaryForeground}
              numberOfLines={1}
              onLayout={(event: LayoutChangeEvent) =>
                setLabelWidth(Math.ceil(event.nativeEvent.layout.width) + 1)
              }
              style={{ alignSelf: 'flex-start' }}
              variant="label"
            >
              {label}
            </Text>
          </View>
        </Animated.View>
      </Animated.View>
    </PressableScale>
  );
}

/** Menu bawah melayang berbahan kaca. */
export function Dock({ state, emitter, navigateToTab }: BottomTabBarProps) {
  const insets = useSafeAreaInsets();
  const { width } = useWindowDimensions();
  const routes = state.routes.filter((route) => TABS[route.name]);
  const total = Math.min(342, width - 28);
  const activeWidth =
    total - PADDING * 2 - CIRCLE * (routes.length - 1) - GAP * (routes.length - 1);

  return (
    <View
      style={{
        position: 'absolute',
        left: 0,
        right: 0,
        bottom: Math.max(insets.bottom, 10) + 8,
        alignItems: 'center',
        pointerEvents: 'box-none',
      }}
    >
      <Glass
        contentStyle={{ flexDirection: 'row', gap: GAP, padding: PADDING }}
        intensity={36}
        opacity={0.46}
        radius={34}
        style={{ width: total }}
      >
        {routes.map((route) => {
          const tab = TABS[route.name]!;
          const focused = state.routes[state.index]?.key === route.key;
          return (
            <DockItem
              activeWidth={activeWidth}
              focused={focused}
              icon={tab.icon}
              key={route.key}
              label={tab.label}
              onPress={() => {
                const event = emitter.emit({
                  type: 'tabPress',
                  target: route.key,
                  canPreventDefault: true,
                });
                if (!focused && !event.defaultPrevented) navigateToTab(route.key);
              }}
              testID={`tab-${route.name}`}
            />
          );
        })}
      </Glass>
    </View>
  );
}
