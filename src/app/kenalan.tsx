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
    >
      <BubbleHero mood="cheer" />
      <Text accessibilityRole="header" center variant="display">
        Tumbuh bareng Nyam
      </Text>
      <Text center color={colors.mutedForeground}>
        Temukan menu sehari-hari lengkap dengan gizinya, gerak santai di sekitarmu, dan lihat Nyam ikut berubah.
      </Text>
      <ListRow
        icon={Utensils}
        subtitle="Kalori dan gizinya dari data USDA"
        title="Ide makan khas Indonesia"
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
