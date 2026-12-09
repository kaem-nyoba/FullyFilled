import { LinearGradient } from 'expo-linear-gradient';
import { Check, Flame } from 'lucide-react-native';
import { View } from 'react-native';

import { Text } from '@/components/ui/text';
import { colors, gradients, radius, shadows } from '@/constants/theme';

/**
 * Sementara masih angka tetap di frontend. Nantinya dihitung dari semua aktivitas di aplikasi:
 * mencari ide makan, berjalan atau berolahraga, dan membuka aplikasi.
 */
const STREAK_DAYS = 5;
const WEEK = ['Sen', 'Sel', 'Rab', 'Kam', 'Jum', 'Sab', 'Min'];
const DONE_THIS_WEEK = 5;

/** Kartu runtutan hari aktif di Beranda. */
export function StreakCard() {
  return (
    <View
      accessibilityLabel={`Activity streaks: ${STREAK_DAYS} hari berturut-turut. Aktif ${DONE_THIS_WEEK} dari 7 hari minggu ini.`}
      accessible
      style={{ borderRadius: radius.xl, boxShadow: shadows.glow }}
      testID="streak-card"
    >
      <LinearGradient
        colors={gradients.hero}
        end={{ x: 1, y: 1 }}
        start={{ x: 0, y: 0 }}
        style={{ borderRadius: radius.xl, paddingHorizontal: 16, paddingVertical: 16, gap: 12 }}
      >
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
          <View style={{ flex: 1, gap: 2 }}>
            <Text color="rgba(255,255,255,0.85)" variant="label">
              Activity Streaks
            </Text>
            <Text
              color={colors.primaryForeground}
              // Nunito Black lebih lebar; 22 pt muat satu baris di samping ikon api pada HP 360 pt.
              style={{ fontSize: 22, lineHeight: 28 }}
              variant="h1"
            >
              {/* Tanda hubung tak-putus (U+2011) supaya kata ulang tidak terbelah di dua baris. */}
              {`${STREAK_DAYS} hari berturut‑turut`}
            </Text>
          </View>
          <View
            style={{
              width: 54,
              height: 54,
              borderRadius: 27,
              alignItems: 'center',
              justifyContent: 'center',
              backgroundColor: colors.background,
            }}
          >
            <Flame color={colors.accent} fill={colors.accent} size={28} />
          </View>
        </View>
        <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
          {WEEK.map((day, index) => {
            const done = index < DONE_THIS_WEEK;
            return (
              <View key={day} style={{ alignItems: 'center', gap: 4 }}>
                <View
                  style={{
                    width: 28,
                    height: 28,
                    borderRadius: 14,
                    alignItems: 'center',
                    justifyContent: 'center',
                    backgroundColor: done ? colors.background : 'rgba(255,255,255,0.2)',
                  }}
                >
                  {done ? <Check color={colors.primary} size={16} strokeWidth={3} /> : null}
                </View>
                <Text color="rgba(255,255,255,0.9)" variant="caption">
                  {day}
                </Text>
              </View>
            );
          })}
        </View>
      </LinearGradient>
    </View>
  );
}
