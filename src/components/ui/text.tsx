import { Children, type ReactNode } from 'react';
import { Text as RNText, type TextProps as RNTextProps } from 'react-native';

import { colors, textStyles, type TextVariant } from '@/constants/theme';
import { toTitleCase } from '@/utils/title-case';

export type TextProps = RNTextProps & {
  variant?: TextVariant;
  color?: string;
  center?: boolean;
  /** 'title' (bawaan): setiap kata diawali huruf kapital. 'none': teks ditampilkan apa adanya. */
  casing?: 'title' | 'none';
};

function titleCaseChildren(children: ReactNode): ReactNode {
  if (typeof children === 'string') return toTitleCase(children);
  if (Array.isArray(children)) {
    return Children.map(children, (child) =>
      typeof child === 'string' ? toTitleCase(child) : child,
    );
  }
  return children;
}

export function Text({
  variant = 'body',
  color = colors.foreground,
  center,
  casing = 'title',
  style,
  children,
  ...rest
}: TextProps) {
  return (
    <RNText
      style={[textStyles[variant], { color }, center && { textAlign: 'center' }, style]}
      {...rest}
    >
      {casing === 'title' ? titleCaseChildren(children) : children}
    </RNText>
  );
}
