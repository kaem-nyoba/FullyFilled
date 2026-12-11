import { LinearGradient } from 'expo-linear-gradient';
import { useState, type ReactNode } from 'react';
import { View, type LayoutChangeEvent } from 'react-native';
import Animated, {
  Extrapolation,
  interpolate,
  useAnimatedScrollHandler,
  useAnimatedStyle,
  useSharedValue,
  type SharedValue,
} from 'react-native-reanimated';

import { PressableScale } from '@/components/ui/pressable-scale';
import { colors, gradients, radius, shadows } from '@/constants/theme';

export type CarouselItem = {
  key: string;
  /** Teks lengkap untuk pembaca layar (judul, angka, dan keterangan kartu). */
  label: string;
  onPress?: () => void;
  /** Gradasi dua warna kartu ini. Kosong → hijau bawaan. */
  colors?: readonly [string, string];
  children: ReactNode;
};

const SIDE = 20;
const GAP = 12;
/** Bagian kartu berikutnya yang mengintip, sebagai tanda bisa digeser. */
const PEEK = 28;
const DOT = 8;

/** Titik penanda: mengikuti posisi geser secara langsung, tanpa menunggu geseran selesai. */
function Dot({ index, step, scrollX }: { index: number; step: number; scrollX: SharedValue<number> }) {
  const style = useAnimatedStyle(() => {
    const distance = Math.abs(scrollX.value / step - index);
    return {
      opacity: interpolate(distance, [0, 1], [1, 0.3], Extrapolation.CLAMP),
      transform: [{ scale: interpolate(distance, [0, 1], [1, 0.75], Extrapolation.CLAMP) }],
    };
  });
  return (
    <Animated.View
      style={[
        { width: DOT, height: DOT, borderRadius: DOT / 2, backgroundColor: colors.primary },
        style,
      ]}
    />
  );
}

/**
 * Deretan kartu berwarna yang digeser ke samping dan berhenti tepat di tiap kartu. Kartu berikutnya
 * sedikit mengintip supaya jelas bisa digeser.
 */
export function CardCarousel({
  items,
  cardHeight,
  testID,
}: {
  items: CarouselItem[];
  cardHeight: number;
  testID?: string;
}) {
  const [width, setWidth] = useState(0);
  const scrollX = useSharedValue(0);
  const cardWidth = Math.max(0, width - SIDE * 2 - PEEK);
  const step = cardWidth + GAP;

  const onScroll = useAnimatedScrollHandler((event) => {
    scrollX.value = event.contentOffset.x;
  });

  return (
    <View
      onLayout={(event: LayoutChangeEvent) => setWidth(event.nativeEvent.layout.width)}
      style={{ gap: 4 }}
      testID={testID}
    >
      {width > 0 ? (
        <Animated.ScrollView
          contentContainerStyle={{
            paddingHorizontal: SIDE,
            paddingTop: 4,
            paddingBottom: 20,
            gap: GAP,
          }}
          decelerationRate="fast"
          horizontal
          onScroll={onScroll}
          scrollEventThrottle={16}
          showsHorizontalScrollIndicator={false}
          snapToInterval={step}
        >
          {items.map((item) => (
            <PressableScale
              accessibilityLabel={item.label}
              accessibilityRole={item.onPress ? 'button' : undefined}
              disabled={!item.onPress}
              key={item.key}
              onPress={item.onPress}
              style={{ width: cardWidth, borderRadius: radius.xl, boxShadow: shadows.soft }}
            >
              <LinearGradient
                colors={item.colors ?? gradients.primary}
                end={{ x: 1, y: 1 }}
                start={{ x: 0, y: 0 }}
                style={{ height: cardHeight, borderRadius: radius.xl, padding: 16, overflow: 'hidden' }}
              >
                {item.children}
              </LinearGradient>
            </PressableScale>
          ))}
        </Animated.ScrollView>
      ) : (
        <View style={{ height: cardHeight + 22 }} />
      )}
      <View
        accessibilityElementsHidden
        importantForAccessibility="no-hide-descendants"
        style={{ flexDirection: 'row', justifyContent: 'center', gap: 8 }}
      >
        {width > 0
          ? items.map((item, index) => (
              <Dot index={index} key={item.key} scrollX={scrollX} step={step} />
            ))
          : null}
      </View>
    </View>
  );
}
