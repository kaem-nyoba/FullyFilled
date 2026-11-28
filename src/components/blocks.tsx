import type { LucideIcon } from 'lucide-react-native';
import type { ReactNode } from 'react';
import { Pressable, View } from 'react-native';

import { Nyam, type NyamMood } from '@/components/nyam';
import { cardSurface } from '@/components/ui/card';
import { PressableScale } from '@/components/ui/pressable-scale';
import { Text } from '@/components/ui/text';
import { colors, radius, tones, type Tone } from '@/constants/theme';

export function SectionTitle({
  title,
  action,
  onAction,
}: {
  title: string;
  action?: string;
  onAction?: () => void;
}) {
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
      <Text accessibilityRole="header" style={{ flex: 1 }} variant="h3">
        {title}
      </Text>
      {action ? (
        onAction ? (
          <Pressable accessibilityRole="link" hitSlop={14} onPress={onAction}>
            <Text color={colors.primary} variant="label">
              {action}
            </Text>
          </Pressable>
        ) : (
          <Text color={colors.primary} variant="label">
            {action}
          </Text>
        )
      ) : null}
    </View>
  );
}

export function IconTile({
  icon: Icon,
  tone,
  size = 44,
}: {
  icon: LucideIcon;
  tone: Tone;
  size?: number;
}) {
  return (
    <View
      style={{
        width: size,
        height: size,
        borderRadius: radius.md,
        alignItems: 'center',
        justifyContent: 'center',
        backgroundColor: tones[tone].bg,
      }}
    >
      <Icon color={tones[tone].fg} size={Math.round(size * 0.5)} strokeWidth={2.2} />
    </View>
  );
}

export type ListRowProps = {
  icon: LucideIcon;
  tone: Tone;
  title: string;
  subtitle: string;
  trailing?: ReactNode;
  onPress?: () => void;
  testID?: string;
};

/** Baris ikon + judul + keterangan, dengan isian kanan opsional. */
export function ListRow({
  icon,
  tone,
  title,
  subtitle,
  trailing,
  onPress,
  testID,
}: ListRowProps) {
  const body = (
    <>
      <IconTile icon={icon} tone={tone} />
      <View style={{ flex: 1, gap: 2 }}>
        <Text variant="bodyStrong">{title}</Text>
        <Text color={colors.mutedForeground} variant="caption">
          {subtitle}
        </Text>
      </View>
      {typeof trailing === 'string' ? (
        <Text color={colors.primary} variant="label">
          {trailing}
        </Text>
      ) : (
        trailing
      )}
    </>
  );
  const style = [
    cardSurface,
    {
      flexDirection: 'row' as const,
      alignItems: 'center' as const,
      gap: 12,
      padding: 12,
      borderRadius: radius.lg,
    },
  ];

  return onPress ? (
    <PressableScale onPress={onPress} style={style} testID={testID}>
      {body}
    </PressableScale>
  ) : (
    <View style={style} testID={testID}>
      {body}
    </View>
  );
}

export type Stat = {
  label: string;
  value: string;
  icon: LucideIcon;
  tone: Tone;
};

export function StatRow({ stats }: { stats: readonly Stat[] }) {
  return (
    <View style={{ flexDirection: 'row', gap: 10 }}>
      {stats.map((stat) => (
        <View
          key={stat.label}
          style={[cardSurface, { flex: 1, gap: 5, padding: 12, borderRadius: radius.lg }]}
        >
          <IconTile icon={stat.icon} size={34} tone={stat.tone} />
          <Text adjustsFontSizeToFit numberOfLines={1} variant="metric">
            {stat.value}
          </Text>
          <Text color={colors.mutedForeground} variant="caption">
            {stat.label}
          </Text>
        </View>
      ))}
    </View>
  );
}

/** Nyam dengan balon ucapan. */
export function NyamSays({
  mood,
  title,
  message,
  width = 140,
}: {
  mood: NyamMood;
  title: string;
  message: string;
  width?: number;
}) {
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4 }}>
      <Nyam mood={mood} width={width} />
      <View
        style={[
          cardSurface,
          {
            flex: 1,
            gap: 2,
            paddingHorizontal: 14,
            paddingVertical: 12,
            borderRadius: radius.lg,
            borderBottomLeftRadius: 6,
          },
        ]}
      >
        <Text variant="h3">{title}</Text>
        <Text color={colors.mutedForeground} variant="caption">
          {message}
        </Text>
      </View>
    </View>
  );
}

/** Nyam besar di tengah, diikuti judul dan penjelasan. */
export function NyamHeadline({
  mood,
  title,
  message,
  width = 260,
  celebrateKey,
}: {
  mood: NyamMood;
  title: string;
  message: string;
  width?: number;
  celebrateKey?: number | string;
}) {
  return (
    <View style={{ alignItems: 'center', gap: 8 }}>
      <Nyam celebrateKey={celebrateKey} mood={mood} width={width} />
      <Text accessibilityRole="header" center variant="display">
        {title}
      </Text>
      <Text center color={colors.mutedForeground}>
        {message}
      </Text>
    </View>
  );
}

const BUBBLES = [
  { emoji: '🥗', left: '2%', top: 24, rotate: '-8deg' },
  { emoji: '🚶', left: '84%', top: 6, rotate: '9deg' },
  { emoji: '🍎', left: '85%', top: 140, rotate: '-7deg' },
  { emoji: '🥚', left: '1%', top: 140, rotate: '7deg' },
] as const;

/** Nyam dikelilingi gelembung makanan (halaman kenalan dan masuk). */
export function BubbleHero({ mood }: { mood: NyamMood }) {
  return (
    <View style={{ height: 204, alignItems: 'center' }}>
      <Nyam mood={mood} width={246} />
      {BUBBLES.map((bubble) => (
        <View
          accessibilityElementsHidden
          importantForAccessibility="no-hide-descendants"
          key={bubble.emoji}
          style={[
            cardSurface,
            {
              position: 'absolute',
              left: bubble.left,
              top: bubble.top,
              width: 46,
              height: 46,
              borderRadius: radius.md,
              alignItems: 'center',
              justifyContent: 'center',
              transform: [{ rotate: bubble.rotate }],
            },
          ]}
        >
          <Text style={{ fontSize: 23, lineHeight: 30 }}>{bubble.emoji}</Text>
        </View>
      ))}
    </View>
  );
}
