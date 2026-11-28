import { View } from 'react-native';

import { Text } from '@/components/ui/text';
import { radius, tones, type Tone } from '@/constants/theme';

export function Badge({ label, tone = 'primary' }: { label: string; tone?: Tone }) {
  return (
    <View
      style={{
        alignSelf: 'flex-start',
        paddingHorizontal: 12,
        paddingVertical: 5,
        borderRadius: radius.full,
        backgroundColor: tones[tone].bg,
      }}
    >
      <Text color={tones[tone].fg} variant="caption">
        {label}
      </Text>
    </View>
  );
}
