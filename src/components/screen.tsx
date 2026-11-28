import { LinearGradient } from 'expo-linear-gradient';
import { useRouter } from 'expo-router';
import { ChevronLeft, type LucideIcon } from 'lucide-react-native';
import type { ReactNode, Ref } from 'react';
import {
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  StyleSheet,
  View,
  type ScrollViewInstance,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Svg, { Defs, Ellipse, RadialGradient, Stop } from 'react-native-svg';

import { IconButton } from '@/components/ui/icon-button';
import { Text } from '@/components/ui/text';
import { colors, DOCK_SPACE, gradients, HEADER_HEIGHT } from '@/constants/theme';

export type HeaderAction = {
  icon: LucideIcon;
  label: string;
  onPress: () => void;
  filled?: boolean;
  testID?: string;
};

export type ScreenProps = {
  title: string;
  /** Tombol kembali. Hanya untuk halaman turunan, tidak untuk halaman tab. */
  back?: boolean;
  /** Aksi kembali khusus; bawaan: kembali di riwayat, atau ke Beranda. */
  onBack?: () => void;
  left?: HeaderAction;
  right?: HeaderAction;
  /** `auth` memakai gradasi penuh (kenalan, masuk, daftar). */
  tone?: 'soft' | 'auth';
  /** Halaman tab: beri ruang agar konten tidak tertutup menu melayang. */
  dock?: boolean;
  footer?: ReactNode;
  scrollRef?: Ref<ScrollViewInstance>;
  children: ReactNode;
  testID?: string;
};

const BLOBS = [
  { id: 'mint', cx: 40, cy: 40, r: 210, color: '#8FF0B0', opacity: 0.75 },
  { id: 'lime', cx: 360, cy: 30, r: 180, color: '#D9F99D', opacity: 0.85 },
  { id: 'leaf', cx: -20, cy: 470, r: 170, color: '#22C55E', opacity: 0.2 },
  { id: 'coral', cx: 400, cy: 540, r: 150, color: '#FF7A59', opacity: 0.14 },
] as const;

/** Warnanya mengikuti bagian atas latar tiap nada. */
const TOP_FADE = {
  soft: ['#DAF6E3', '#DEF7E6', 'rgba(222,247,230,0)'],
  auth: ['#C2F0D1', '#CBF3D9', 'rgba(203,243,217,0)'],
} as const;

function Backdrop({ tone }: { tone: 'soft' | 'auth' }) {
  const gradient = gradients[tone];
  return (
    <View style={[StyleSheet.absoluteFill, { pointerEvents: 'none' }]}>
      <LinearGradient
        colors={gradient.colors}
        locations={gradient.locations}
        style={StyleSheet.absoluteFill}
      />
      {tone === 'auth' ? (
        <Svg height="100%" preserveAspectRatio="xMidYMin slice" viewBox="0 0 390 844" width="100%">
          <Defs>
            {BLOBS.map((blob) => (
              <RadialGradient cx="50%" cy="50%" id={`blob-${blob.id}`} key={blob.id} r="50%">
                <Stop offset="0" stopColor={blob.color} stopOpacity={blob.opacity} />
                <Stop offset="1" stopColor={blob.color} stopOpacity={0} />
              </RadialGradient>
            ))}
          </Defs>
          {BLOBS.map((blob) => (
            <Ellipse
              cx={blob.cx}
              cy={blob.cy}
              fill={`url(#blob-${blob.id})`}
              key={blob.id}
              rx={blob.r}
              ry={blob.r}
            />
          ))}
        </Svg>
      ) : null}
    </View>
  );
}

/**
 * Kerangka semua halaman: latar, konten yang bisa digulir, judul di tengah atas dengan tombol
 * kaca di kiri dan kanan (tetap di tempat), dan footer opsional.
 */
export function Screen({
  title,
  back = false,
  onBack,
  left,
  right,
  tone = 'soft',
  dock = false,
  footer,
  scrollRef,
  children,
  testID,
}: ScreenProps) {
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const top = Math.max(insets.top, 12);

  const goBack =
    onBack ?? (() => (router.canGoBack() ? router.back() : router.replace('/')));
  const leftAction: HeaderAction | undefined = back
    ? { icon: ChevronLeft, label: 'Kembali', onPress: goBack, testID: 'back' }
    : left;

  const slot = (action?: HeaderAction) => (
    <View style={styles.slot}>
      {action ? (
        <IconButton
          accessibilityLabel={action.label}
          filled={action.filled}
          icon={action.icon}
          onPress={action.onPress}
          testID={action.testID}
        />
      ) : null}
    </View>
  );

  return (
    <KeyboardAvoidingView
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      style={styles.root}
    >
      <View style={styles.root} testID={testID}>
        <Backdrop tone={tone} />
        <ScrollView
          contentContainerStyle={[
            styles.content,
            {
              paddingTop: top + HEADER_HEIGHT + 6,
              paddingBottom: dock ? DOCK_SPACE + insets.bottom : footer ? 12 : insets.bottom + 32,
            },
          ]}
          keyboardShouldPersistTaps="handled"
          ref={scrollRef}
          showsVerticalScrollIndicator={false}
          style={styles.flex}
        >
          {children}
        </ScrollView>
        {footer ? (
          <View style={[styles.footer, { paddingBottom: Math.max(insets.bottom, 16) }]}>
            {footer}
          </View>
        ) : null}

        <View style={[styles.topBar, { height: top + HEADER_HEIGHT + 8 }]}>
          {/* Penutup bar atas: solid di belakang judul, lalu memudar ke konten. */}
          <LinearGradient
            colors={TOP_FADE[tone]}
            locations={[0, 0.8, 1]}
            style={[StyleSheet.absoluteFill, { pointerEvents: 'none' }]}
          />
          <View style={[styles.header, { marginTop: top + 4 }]}>
            {slot(leftAction)}
            <Text center numberOfLines={1} style={styles.flex} variant="pageTitle">
              {title}
            </Text>
            {slot(right)}
          </View>
        </View>
      </View>
    </KeyboardAvoidingView>
  );
}

const column = { width: '100%', maxWidth: 520, alignSelf: 'center' } as const;

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.background },
  flex: { flex: 1 },
  content: { ...column, paddingHorizontal: 20, gap: 14 },
  footer: { ...column, paddingHorizontal: 20, paddingTop: 10, gap: 10 },
  topBar: { position: 'absolute', top: 0, left: 0, right: 0 },
  header: {
    ...column,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingHorizontal: 20,
  },
  slot: { width: 46, height: 46 },
});
