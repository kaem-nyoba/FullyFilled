import { useRouter } from 'expo-router';
import { Lock, Mail } from 'lucide-react-native';
import { useState } from 'react';
import { Pressable, View } from 'react-native';

import { BubbleHero } from '@/components/blocks';
import { Screen } from '@/components/screen';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Text } from '@/components/ui/text';
import { colors } from '@/constants/theme';
import { DEMO_ACCOUNT } from '@/data/options';
import { authErrorMessage, isApiError, loginWithPassword } from '@/services/auth-service';
import { useAppState } from '@/state/app-state';
import { notify } from '@/utils/dialog';
import { validateLogin, type LoginErrors } from '@/utils/validation';

export default function LoginScreen() {
  const router = useRouter();
  const { signIn } = useAppState();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [errors, setErrors] = useState<LoginErrors>({});
  const [busy, setBusy] = useState(false);
  const [serverError, setServerError] = useState<string | null>(null);
  const errorCount = Object.values(errors).filter(Boolean).length;
  const hasErrors = errorCount > 0;

  const enter = async (address: string, secret: string) => {
    const found = validateLogin(address, secret);
    setErrors(found);
    setServerError(null);
    if (Object.keys(found).length > 0 || busy) return;

    setBusy(true);
    try {
      const { user, profile } = await loginWithPassword(address, secret);
      signIn(user, profile);
    } catch (error) {
      if (isApiError(error, 'INVALID_CREDENTIALS')) {
        setErrors({ password: 'Email atau kata sandi salah.' });
      } else {
        setServerError(authErrorMessage(error));
      }
    } finally {
      setBusy(false);
    }
  };

  return (
    <Screen testID="login" title="Masuk" tone="auth">
      <BubbleHero mood={hasErrors ? 'confused' : 'wave'} />
      <View style={{ gap: 4 }}>
        <Text accessibilityRole="header" center variant="display">
          {hasErrors ? 'Hampir bisa masuk!' : 'Halo, aku Nyam!'}
        </Text>
        <Text center color={colors.mutedForeground}>
          {hasErrors
            ? `Cek lagi ${errorCount === 1 ? 'satu' : 'dua'} isian di bawah ya.`
            : 'Teman kecilmu buat makan enak dan gerak santai.'}
        </Text>
      </View>

      <Card style={{ gap: 12 }}>
        <Input
          autoCapitalize="none"
          autoComplete="email"
          error={errors.email}
          icon={Mail}
          keyboardType="email-address"
          label="Email"
          onChangeText={(value) => {
            setEmail(value);
            setErrors((current) => ({ ...current, email: undefined }));
          }}
          placeholder="kamu@email.com"
          testID="login-email"
          value={email}
        />
        <Input
          autoCapitalize="none"
          autoComplete="current-password"
          error={errors.password}
          icon={Lock}
          label="Kata sandi"
          onChangeText={(value) => {
            setPassword(value);
            setErrors((current) => ({ ...current, password: undefined }));
          }}
          onSubmitEditing={() => enter(email, password)}
          placeholder="Minimal 8 karakter"
          secure
          testID="login-password"
          value={password}
        />
        <Pressable
          accessibilityRole="link"
          hitSlop={12}
          onPress={() =>
            notify('Lupa kata sandi?', 'Pengaturan ulang kata sandi belum tersedia di versi ini.')
          }
          style={{ alignSelf: 'flex-end' }}
        >
          <Text color={colors.primary} variant="label">
            Lupa kata sandi?
          </Text>
        </Pressable>
        {serverError ? (
          <Text color={colors.destructive} testID="login-server-error" variant="caption">
            {serverError}
          </Text>
        ) : null}
        <Button
          disabled={busy}
          label={busy ? 'Sedang masuk…' : 'Masuk'}
          onPress={() => enter(email, password)}
          testID="login-submit"
        />
        <Button
          disabled={busy}
          label="Pakai akun demo"
          onPress={() => {
            setEmail(DEMO_ACCOUNT.email);
            setPassword(DEMO_ACCOUNT.password);
            void enter(DEMO_ACCOUNT.email, DEMO_ACCOUNT.password);
          }}
          testID="login-demo"
          variant="ghost"
        />
        <Text center color={colors.mutedForeground} variant="caption">
          {`${DEMO_ACCOUNT.email} · ${DEMO_ACCOUNT.password}`}
        </Text>
      </Card>

      <Pressable accessibilityRole="link" hitSlop={12} onPress={() => router.push('/daftar')}>
        <Text center color={colors.primary} variant="label">
          Belum punya akun? Daftar
        </Text>
      </Pressable>
    </Screen>
  );
}
