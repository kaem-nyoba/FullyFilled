import type { ReactNode } from 'react';
import { Modal, Pressable, ScrollView, StyleSheet, View, useWindowDimensions } from 'react-native';
import Animated, { FadeIn, ReduceMotion, SlideInDown } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Glass } from '@/components/ui/glass';
import { colors } from '@/constants/theme';

export type SheetProps = {
  visible: boolean;
  onClose: () => void;
  children: ReactNode;
  testID?: string;
};

/** Pop-up bawah berbahan kaca. Ketuk area gelap atau tombol kembali Android untuk menutup. */
export function Sheet({ visible, onClose, children, testID }: SheetProps) {
  const insets = useSafeAreaInsets();
  const { height } = useWindowDimensions();

  return (
    <Modal
      animationType="none"
      onRequestClose={onClose}
      statusBarTranslucent
      transparent
      visible={visible}
    >
      <View style={styles.root} testID={testID}>
        <Animated.View
          entering={FadeIn.duration(180).reduceMotion(ReduceMotion.System)}
          style={StyleSheet.absoluteFill}
        >
          <Pressable
            accessibilityLabel="Tutup"
            accessibilityRole="button"
            onPress={onClose}
            style={[StyleSheet.absoluteFill, { backgroundColor: colors.scrim }]}
          />
        </Animated.View>
        <Animated.View
          entering={SlideInDown.springify()
            .damping(22)
            .stiffness(220)
            .reduceMotion(ReduceMotion.System)}
          style={{ marginHorizontal: 8, marginBottom: Math.max(insets.bottom, 8) }}
        >
          <Glass intensity={50} opacity={0.84} radius={36}>
            <View style={styles.grabber} />
            <ScrollView
              bounces={false}
              contentContainerStyle={styles.content}
              style={{ maxHeight: height * 0.84 }}
            >
              {children}
            </ScrollView>
          </Glass>
        </Animated.View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, justifyContent: 'flex-end' },
  content: { paddingHorizontal: 20, paddingTop: 6, paddingBottom: 20 },
  grabber: {
    alignSelf: 'center',
    width: 44,
    height: 5,
    borderRadius: 3,
    marginTop: 12,
    marginBottom: 8,
    backgroundColor: colors.input,
  },
});
