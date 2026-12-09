import { useEffect, useRef, useState, type ReactNode } from 'react';
import {
  Modal,
  PanResponder,
  Pressable,
  ScrollView,
  StyleSheet,
  View,
  useWindowDimensions,
} from 'react-native';
import Animated, {
  Easing,
  interpolate,
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withSpring,
  withTiming,
} from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Glass } from '@/components/ui/glass';
import { colors, radius } from '@/constants/theme';

export type SheetProps = {
  visible: boolean;
  onClose: () => void;
  children: ReactNode;
  testID?: string;
};

/** Masuk: critically damped (tanpa memantul), karena tidak ada lemparan dari jari. */
const OPEN_SPRING = { duration: 420, dampingRatio: 1 } as const;
/** Keluar lebih cepat dari masuk: sistem merespons, pengguna tidak sedang menunggu. */
const CLOSE_MS = 220;
const EASE_OUT = Easing.bezier(0.23, 1, 0.32, 1);
const EASE_IN_OUT = Easing.bezier(0.77, 0, 0.175, 1);

/** Proyeksi momentum ala iOS: ke mana sheet akan berhenti bila dilempar dengan kecepatan ini. */
function project(velocityPxPerMs: number, decelerationRate = 0.998) {
  return (velocityPxPerMs * decelerationRate) / (1 - decelerationRate);
}

/** Tarikan ke atas melewati batas makin berat, bukan berhenti mendadak. */
function rubberband(overshoot: number, dimension: number, constant = 0.55) {
  return (overshoot * dimension * constant) / (dimension + constant * Math.abs(overshoot));
}

/**
 * Pop-up bawah berbahan kaca. Tutup dengan mengetuk area gelap, tombol kembali Android,
 * atau menarik pegangan ke bawah. Keluar lewat jalur yang sama dengan saat masuk.
 */
export function Sheet({ visible, onClose, children, testID }: SheetProps) {
  const insets = useSafeAreaInsets();
  const { height: windowHeight } = useWindowDimensions();
  const reduceMotion = useReducedMotion();

  // Modal tetap terpasang sampai animasi keluar selesai.
  const [mounted, setMounted] = useState(visible);
  // Isi terakhir dipertahankan selama keluar, karena layar biasanya mengosongkannya bersamaan.
  const lastChildren = useRef(children);
  if (visible) lastChildren.current = children;

  const sheetHeight = useSharedValue(windowHeight);
  const offset = useSharedValue(windowHeight);
  const onCloseRef = useRef(onClose);
  onCloseRef.current = onClose;

  useEffect(() => {
    if (visible) {
      if (!mounted) {
        // Mulai tepat di bawah tepi sheet (tinggi terakhir yang diukur), lalu naik.
        offset.set(sheetHeight.value);
        setMounted(true);
        return;
      }
      // Juga dipakai bila dibuka lagi saat sedang turun: lanjut dari posisi sekarang.
      offset.set(reduceMotion ? 0 : withSpring(0, OPEN_SPRING));
      return;
    }
    if (!mounted) return;
    if (reduceMotion) {
      setMounted(false);
      return;
    }
    // Lanjut dari posisi sekarang (bisa sedang ditarik), turun lewat jalur masuknya.
    offset.set(withTiming(sheetHeight.value, { duration: CLOSE_MS, easing: EASE_IN_OUT }));
    const timer = setTimeout(() => setMounted(false), CLOSE_MS);
    return () => clearTimeout(timer);
  }, [visible, mounted, reduceMotion, offset, sheetHeight]);

  const pan = useRef(
    PanResponder.create({
      onStartShouldSetPanResponder: () => true,
      // Ambang kecil supaya ketukan biasa tidak dianggap tarikan.
      onMoveShouldSetPanResponder: (_, g) => Math.abs(g.dy) > 6,
      onPanResponderMove: (_, g) => {
        offset.set(g.dy >= 0 ? g.dy : rubberband(g.dy, sheetHeight.value));
      },
      onPanResponderRelease: (_, g) => {
        const landing = g.dy + project(g.vy);
        if (landing > sheetHeight.value * 0.5) {
          onCloseRef.current();
          return;
        }
        // Kembali dengan sedikit pantulan, karena gerakannya datang dari lemparan jari.
        offset.set(withSpring(0, { duration: 380, dampingRatio: 0.85, velocity: g.vy * 1000 }));
      },
      onPanResponderTerminate: () => offset.set(withSpring(0, OPEN_SPRING)),
    }),
  ).current;

  const sheetStyle = useAnimatedStyle(() => ({ transform: [{ translateY: offset.value }] }));
  const scrimStyle = useAnimatedStyle(() => ({
    opacity: interpolate(offset.value, [0, sheetHeight.value], [1, 0], 'clamp'),
  }));

  return (
    <Modal
      animationType="none"
      onRequestClose={onClose}
      statusBarTranslucent
      transparent
      visible={mounted}
    >
      <View pointerEvents={visible ? 'auto' : 'none'} style={styles.root} testID={testID}>
        <Animated.View style={[StyleSheet.absoluteFill, scrimStyle]}>
          <Pressable
            accessibilityLabel="Tutup"
            accessibilityRole="button"
            onPress={onClose}
            style={[StyleSheet.absoluteFill, { backgroundColor: colors.scrim }]}
          />
        </Animated.View>
        <Animated.View
          onLayout={(event) =>
            sheetHeight.set(event.nativeEvent.layout.height + Math.max(insets.bottom, 8))
          }
          style={[{ marginHorizontal: 8, marginBottom: Math.max(insets.bottom, 8) }, sheetStyle]}
        >
          <Glass intensity={50} opacity={0.84} radius={radius.xl}>
            <View
              accessibilityHint="Tarik ke bawah untuk menutup"
              accessibilityLabel="Pegangan pop-up"
              style={styles.handleArea}
              {...pan.panHandlers}
            >
              <View style={styles.grabber} />
            </View>
            <ScrollView
              bounces={false}
              contentContainerStyle={styles.content}
              style={{ maxHeight: windowHeight * 0.84 }}
            >
              {visible ? children : lastChildren.current}
            </ScrollView>
          </Glass>
        </Animated.View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, justifyContent: 'flex-end' },
  content: { paddingHorizontal: 20, paddingTop: 2, paddingBottom: 20 },
  // Area tarik setinggi 32 px agar mudah diraih, pegangannya tetap kecil.
  handleArea: {
    alignItems: 'center',
    justifyContent: 'center',
    height: 32,
    marginTop: 4,
    userSelect: 'none',
  },
  grabber: { width: 44, height: 5, borderRadius: 3, backgroundColor: colors.input },
});
