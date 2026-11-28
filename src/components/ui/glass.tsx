import { BlurView } from 'expo-blur';
import { GlassView, isLiquidGlassAvailable } from 'expo-glass-effect';
import type { ReactNode } from 'react';
import { Platform, StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native';

import { shadows } from '@/constants/theme';

export type GlassProps = {
  children?: ReactNode;
  radius: number;
  /** Seberapa putih lapisan kacanya; pop-up memakai nilai lebih besar agar teks terbaca. */
  opacity?: number;
  intensity?: number;
  style?: StyleProp<ViewStyle>;
  contentStyle?: StyleProp<ViewStyle>;
};

const liquid = Platform.OS === 'ios' && isLiquidGlassAvailable();

/**
 * Permukaan kaca. Hanya dipakai untuk menu bawah, tombol header, dan pop-up.
 * - iOS yang mendukung: Liquid Glass asli.
 * - iOS lain dan web: frosted glass (blur latar).
 * - Android: blur latar tidak andal, jadi memakai putih yang lebih pekat.
 */
export function Glass({
  children,
  radius,
  opacity = 0.55,
  intensity = 28,
  style,
  contentStyle,
}: GlassProps) {
  const fill = Platform.OS === 'android' ? Math.min(0.96, opacity + 0.38) : opacity;

  return (
    <View style={[{ borderRadius: radius, boxShadow: shadows.floating }, style]}>
      <View style={[StyleSheet.absoluteFill, { borderRadius: radius, overflow: 'hidden' }]}>
        {liquid ? (
          <GlassView
            glassEffectStyle="regular"
            style={[StyleSheet.absoluteFill, { borderRadius: radius }]}
          />
        ) : (
          <>
            {Platform.OS !== 'android' ? (
              <BlurView intensity={intensity} style={StyleSheet.absoluteFill} tint="light" />
            ) : null}
            <View
              style={[StyleSheet.absoluteFill, { backgroundColor: `rgba(255,255,255,${fill})` }]}
            />
          </>
        )}
        {liquid ? null : (
          <View
            style={[
              StyleSheet.absoluteFill,
              {
                pointerEvents: 'none',
                borderRadius: radius,
                borderWidth: 1,
                borderColor: 'rgba(255,255,255,0.95)',
                boxShadow: 'inset 0 0 0 1px rgba(21,128,61,0.10)',
              },
            ]}
          />
        )}
      </View>
      <View style={contentStyle}>{children}</View>
    </View>
  );
}
