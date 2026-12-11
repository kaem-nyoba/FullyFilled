import { Lock, type LucideIcon } from 'lucide-react-native';
import { useState, type ReactNode } from 'react';
import { Pressable, View } from 'react-native';

import { Nyam, type NyamMood } from '@/components/nyam';
import { cardSurface } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { PressableScale } from '@/components/ui/pressable-scale';
import { Sheet } from '@/components/ui/sheet';
import { Text } from '@/components/ui/text';
import { colors, radius, tones, type Tone } from '@/constants/theme';
import { useAppState } from '@/state/app-state';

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
  /** Diisi → ikon tampil polos dengan warna ini, tanpa kotak latar. */
  iconColor?: string;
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
  iconColor,
  onPress,
  testID,
}: ListRowProps) {
  const Icon = icon;
  const body = (
    <>
      {iconColor ? (
        <Icon color={iconColor} size={28} strokeWidth={2.4} />
      ) : (
        <IconTile icon={icon} tone={tone} />
      )}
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
    <View style={{ flexDirection: 'row', gap: 12 }}>
      {stats.map((stat) => (
        <View
          key={stat.label}
          style={[cardSurface, { flex: 1, gap: 4, padding: 12, borderRadius: radius.lg }]}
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

/** Nyam saja, besar dan di tengah halaman, tanpa balon ucapan. Hiasan, jadi disembunyikan dari pembaca layar. */
export function NyamMascot({ mood, width = 220 }: { mood: NyamMood; width?: number }) {
  return (
    <View
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
      style={{ alignItems: 'center' }}
    >
      <Nyam mood={mood} width={width} />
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

/** Teks ajakan yang sama di semua fitur Pro yang terkunci. */
export const PRO_MESSAGE = 'Buka fitur ini dan fitur lainnya dengan membeli versi pro';
/** Warna gembok fitur Pro: oranye-kuning badan Nyam. */
export const PRO_LOCK_COLOR = '#FF9A26';

/**
 * Pop up "Coba versi Pro". Tombol utamanya langsung menjadikan pengguna Pro
 * (placeholder: belum ada pembayaran sungguhan).
 */
export function ProSheet({ visible, onClose }: { visible: boolean; onClose: () => void }) {
  const { becomePro } = useAppState();

  const tryPro = () => {
    becomePro();
    onClose();
  };

  return (
    <Sheet onClose={onClose} testID="pro-sheet" visible={visible}>
      <View style={{ gap: 16 }}>
        <NyamHeadline
          message="Dapatkan penilaian trek rute dan wisata jalan kaki di sekitarmu."
          mood="cheer"
          title="Coba versi Pro"
          width={170}
        />
        <Button label="Coba Pro sekarang" onPress={tryPro} testID="pro-try" />
        <Button label="Nanti saja" onPress={onClose} variant="white" />
      </View>
    </Sheet>
  );
}

/** Baris pengganti fitur Pro untuk pengguna gratis. Ketuk → pop up "Coba versi Pro". */
export function ProLock({ title, testID }: { title: string; testID?: string }) {
  const [open, setOpen] = useState(false);

  return (
    <>
      <ListRow
        icon={Lock}
        iconColor={PRO_LOCK_COLOR}
        onPress={() => setOpen(true)}
        subtitle={PRO_MESSAGE}
        testID={testID}
        title={title}
        tone="sun"
      />
      <ProSheet onClose={() => setOpen(false)} visible={open} />
    </>
  );
}
