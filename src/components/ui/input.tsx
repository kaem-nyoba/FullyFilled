import { CircleAlert, Eye, EyeOff, type LucideIcon } from 'lucide-react-native';
import { useState } from 'react';
import { Pressable, TextInput, View, type TextInputProps } from 'react-native';

import { Text } from '@/components/ui/text';
import { colors, fonts, radius, shadows } from '@/constants/theme';
import { toTitleCase } from '@/utils/title-case';

export type InputProps = Omit<TextInputProps, 'style' | 'secureTextEntry'> & {
  label: string;
  icon?: LucideIcon;
  error?: string;
  /** Mode kata sandi dengan tombol lihat/sembunyikan. */
  secure?: boolean;
  testID?: string;
};

export function Input({
  label,
  icon: Icon,
  error,
  secure = false,
  onFocus,
  onBlur,
  testID,
  placeholder,
  ...inputProps
}: InputProps) {
  const [focused, setFocused] = useState(false);
  const [hidden, setHidden] = useState(true);
  const borderColor = error ? colors.destructive : focused ? colors.ring : colors.border;

  return (
    <View style={{ gap: 8 }}>
      <Text variant="label">{label}</Text>
      <View
        style={{
          height: 54,
          flexDirection: 'row',
          alignItems: 'center',
          gap: 12,
          paddingHorizontal: 16,
          borderRadius: radius.md,
          backgroundColor: colors.background,
          borderWidth: error || focused ? 2 : 1.25,
          borderColor,
          boxShadow: shadows.soft,
        }}
      >
        {Icon ? <Icon color={colors.mutedForeground} size={20} strokeWidth={2.2} /> : null}
        <TextInput
          accessibilityLabel={label}
          placeholder={placeholder ? toTitleCase(placeholder) : undefined}
          placeholderTextColor={colors.mutedForeground}
          secureTextEntry={secure && hidden}
          style={{
            flex: 1,
            // Tanpa minWidth, input web memakai lebar bawaannya dan mendorong ikon keluar.
            minWidth: 0,
            height: '100%',
            padding: 0,
            fontFamily: fonts.bold,
            fontSize: 16,
            color: colors.foreground,
          }}
          testID={testID}
          {...inputProps}
          onBlur={(event) => {
            setFocused(false);
            onBlur?.(event);
          }}
          onFocus={(event) => {
            setFocused(true);
            onFocus?.(event);
          }}
        />
        {secure ? (
          <Pressable
            accessibilityLabel={hidden ? 'Tampilkan kata sandi' : 'Sembunyikan kata sandi'}
            accessibilityRole="button"
            hitSlop={12}
            onPress={() => setHidden((value) => !value)}
          >
            {hidden ? (
              <Eye color={colors.mutedForeground} size={20} />
            ) : (
              <EyeOff color={colors.mutedForeground} size={20} />
            )}
          </Pressable>
        ) : null}
      </View>
      {error ? (
        <View accessibilityLiveRegion="polite" style={{ flexDirection: 'row', gap: 8 }}>
          <CircleAlert color={colors.destructive} size={15} style={{ marginTop: 1 }} />
          <Text color={colors.destructive} style={{ flex: 1 }} variant="caption">
            {error}
          </Text>
        </View>
      ) : null}
    </View>
  );
}
