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

import { IconButton } from '@/components/ui/icon-button';
import { Text } from '@/components/ui/text';
import { colors, DOCK_SPACE, HEADER_HEIGHT } from '@/constants/theme';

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
  /** Halaman tab: beri ruang agar konten tidak tertutup menu melayang. */
  dock?: boolean;
  footer?: ReactNode;
  scrollRef?: Ref<ScrollViewInstance>;
  children: ReactNode;
  testID?: string;
};

/** Penutup bar atas: putih solid di belakang judul, lalu memudar ke konten. */
const TOP_FADE = ['#FFFFFF', '#FFFFFF', 'rgba(255,255,255,0)'] as const;

/**
 * Kerangka semua halaman: latar putih, konten yang bisa digulir, judul di tengah atas dengan tombol
 * kaca di kiri dan kanan (tetap di tempat), dan footer opsional.
 */
export function Screen({
  title,
  back = false,
  onBack,
  left,
  right,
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
            colors={TOP_FADE}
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
  content: { ...column, paddingHorizontal: 20, gap: 16 },
  footer: { ...column, paddingHorizontal: 20, paddingTop: 12, gap: 12 },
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
