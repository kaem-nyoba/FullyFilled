import { Text as RNText, type TextProps as RNTextProps } from 'react-native';

import { colors, textStyles, type TextVariant } from '@/constants/theme';

export type TextProps = RNTextProps & {
  variant?: TextVariant;
  color?: string;
  center?: boolean;
};

export function Text({
  variant = 'body',
  color = colors.foreground,
  center,
  style,
  ...rest
}: TextProps) {
  return (
    <RNText
      style={[textStyles[variant], { color }, center && { textAlign: 'center' }, style]}
      {...rest}
    />
  );
}
