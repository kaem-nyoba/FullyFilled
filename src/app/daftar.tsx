import { useRouter } from 'expo-router';
import { Heart, Lock, Mail } from 'lucide-react-native';
import { useState } from 'react';
import { Pressable } from 'react-native';

import { NyamHeadline } from '@/components/blocks';
import { Screen } from '@/components/screen';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Text } from '@/components/ui/text';
import { colors } from '@/constants/theme';
import { useAppState } from '@/state/app-state';
import { validateRegister, type RegisterErrors } from '@/utils/validation';

export default function RegisterScreen() {
  const router = useRouter();
  const { signIn } = useAppState();
  const [form, setForm] = useState({ name: '', email: '', password: '', confirm: '' });
  const [errors, setErrors] = useState<RegisterErrors>({});

  const field = (key: keyof typeof form) => ({
    value: form[key],
    error: errors[key],
    onChangeText: (value: string) => {
      setForm((current) => ({ ...current, [key]: value }));
      setErrors((current) => ({ ...current, [key]: undefined }));
    },
    testID: `register-${key}`,
  });

  const submit = () => {
    const found = validateRegister(form.name, form.email, form.password, form.confirm);
    setErrors(found);
    if (Object.keys(found).length > 0) return;
    signIn({ email: form.email.trim(), name: form.name.trim() });
  };

  return (
    <Screen back testID="register" title="Daftar" tone="auth">
      <NyamHeadline
        message="Satu menit saja, sisanya Nyam yang bantu."
        mood="happy"
        title="Yuk, mulai!"
        width={216}
      />
      <Card style={{ gap: 12 }}>
        <Input {...field('name')} icon={Heart} label="Nama panggilan" placeholder="Nama kamu" />
        <Input
          {...field('email')}
          autoCapitalize="none"
          autoComplete="email"
          icon={Mail}
          keyboardType="email-address"
          label="Email"
          placeholder="kamu@email.com"
        />
        <Input
          {...field('password')}
          autoCapitalize="none"
          autoComplete="new-password"
          icon={Lock}
          label="Kata sandi"
          placeholder="Minimal 8 karakter"
          secure
        />
        <Input
          {...field('confirm')}
          autoCapitalize="none"
          icon={Lock}
          label="Ulangi kata sandi"
          onSubmitEditing={submit}
          placeholder="Ketik sekali lagi"
          secure
        />
        <Button label="Buat akun" onPress={submit} testID="register-submit" />
      </Card>
      <Pressable accessibilityRole="link" hitSlop={12} onPress={() => router.replace('/masuk')}>
        <Text center color={colors.primary} variant="label">
          Sudah punya akun? Masuk
        </Text>
      </Pressable>
    </Screen>
  );
}
