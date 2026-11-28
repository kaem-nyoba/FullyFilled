import { useRouter } from 'expo-router';
import { MapPin, Sparkles, Utensils } from 'lucide-react-native';

import { BubbleHero, ListRow } from '@/components/blocks';
import { Screen } from '@/components/screen';
import { Button } from '@/components/ui/button';
import { Text } from '@/components/ui/text';
import { colors } from '@/constants/theme';

export default function WelcomeScreen() {
  const router = useRouter();

  return (
    <Screen
      footer={
        <>
          <Button label="Mulai sekarang" onPress={() => router.push('/daftar')} testID="start" />
          <Button
            label="Aku sudah punya akun"
            onPress={() => router.push('/masuk')}
            testID="have-account"
            variant="ghost"
          />
        </>
      }
      testID="welcome"
      title="Kenalan"
      tone="auth"
    >
      <BubbleHero mood="cheer" />
      <Text accessibilityRole="header" center variant="display">
        Tumbuh bareng Nyam
      </Text>
      <Text center color={colors.mutedForeground}>
        Pilih makanan dari bahan yang ada, gerak santai di sekitarmu, dan lihat Nyam ikut berubah.
      </Text>
      <ListRow
        icon={Utensils}
        subtitle="Tanpa perlu belanja yang ribet"
        title="Ide makan dari bahanmu"
        tone="sun"
      />
      <ListRow
        icon={MapPin}
        subtitle="Taman, gym, dan faskes"
        title="Tempat gerak terdekat"
        tone="sky"
      />
      <ListRow
        icon={Sparkles}
        subtitle="Dari ulat menuju kupu-kupu"
        title="Transformasi Nyam"
        tone="accent"
      />
    </Screen>
  );
}
