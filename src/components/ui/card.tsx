import type { ReactNode } from 'react';
import { View, type StyleProp, type ViewStyle } from 'react-native';

import { colors, radius, shadows } from '@/constants/theme';

export const cardSurface: ViewStyle = {
  backgroundColor: colors.background,
  borderWidth: 1.25,
  borderColor: colors.border,
  boxShadow: shadows.soft,
};

export type CardProps = {
  children: ReactNode;
  radius?: number;
  style?: StyleProp<ViewStyle>;
  testID?: string;
};

/** Kartu solid putih. Kaca sengaja tidak dipakai di kartu. */
export function Card({ children, radius: corner = radius.xl, style, testID }: CardProps) {
  return (
    <View
      style={[cardSurface, { borderRadius: corner, padding: 16, gap: 12 }, style]}
      testID={testID}
    >
      {children}
    </View>
  );
}
