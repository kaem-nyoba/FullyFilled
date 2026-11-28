import { LinearGradient } from 'expo-linear-gradient';
import { StyleSheet, type StyleProp, type ViewStyle } from 'react-native';

import { PressableScale } from '@/components/ui/pressable-scale';
import { Text } from '@/components/ui/text';
import { colors, fonts, gradients, radius, shadows } from '@/constants/theme';

export type ButtonVariant = 'default' | 'white' | 'soft' | 'ghost';

export type ButtonProps = {
  label: string;
  onPress?: () => void;
  variant?: ButtonVariant;
  disabled?: boolean;
  style?: StyleProp<ViewStyle>;
  testID?: string;
};

const LOOK: Record<ButtonVariant, { box: ViewStyle; text: string }> = {
  default: { box: { boxShadow: shadows.glow }, text: colors.primaryForeground },
  white: {
    box: {
      backgroundColor: colors.background,
      borderWidth: 1.25,
      borderColor: colors.border,
      boxShadow: shadows.soft,
    },
    text: colors.primaryDeep,
  },
  soft: { box: { backgroundColor: colors.primarySoft }, text: colors.secondaryForeground },
  ghost: { box: {}, text: colors.primary },
};

export function Button({
  label,
  onPress,
  variant = 'default',
  disabled,
  style,
  testID,
}: ButtonProps) {
  const look = LOOK[variant];

  return (
    <PressableScale
      accessibilityLabel={label}
      accessibilityState={{ disabled: !!disabled }}
      disabled={disabled}
      onPress={onPress}
      style={[
        {
          height: 52,
          paddingHorizontal: 22,
          borderRadius: radius.full,
          alignItems: 'center',
          justifyContent: 'center',
        },
        look.box,
        disabled && { opacity: 0.45 },
        style,
      ]}
      testID={testID}
    >
      {variant === 'default' ? (
        <LinearGradient
          colors={gradients.primary}
          style={[StyleSheet.absoluteFill, { borderRadius: radius.full }]}
        />
      ) : null}
      <Text color={look.text} style={{ fontFamily: fonts.extraBold, fontSize: 15 }}>
        {label}
      </Text>
    </PressableScale>
  );
}
