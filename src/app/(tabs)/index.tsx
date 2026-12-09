import { useRouter } from 'expo-router';
import { Bell, Footprints, Heart, Target, Utensils, type LucideIcon } from 'lucide-react-native';
import { useEffect, useRef } from 'react';
import { ScrollView, StyleSheet, View, useWindowDimensions } from 'react-native';
import Animated, { Easing, FadeInDown, ReduceMotion } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { CardCarousel, type CarouselItem } from '@/components/card-carousel';
import { NyamMark } from '@/components/nyam/nyam-mark';
import type { NyamPeekHandle } from '@/components/nyam/nyam-peek';
import { NyamScene } from '@/components/nyam-scene';
import { StreakCard } from '@/components/streak-card';
import { IconButton } from '@/components/ui/icon-button';
import { Text } from '@/components/ui/text';
import { colors, DOCK_SPACE } from '@/constants/theme';
import { formatDistance } from '@/data/places';
import { findRecipeById } from '@/data/recipes';
import { useProgressToday, type ProgressState } from '@/hooks/use-progress-today';
import { useAppState } from '@/state/app-state';
import type { Favorites, Profile } from '@/state/types';
import { formatKg, weeksToGoal } from '@/utils/target';

/** Lebar kolom maksimum, sama dengan halaman lain. */
const COLUMN = 520;
/** Setelah tidak disentuh sekian lama, Nyam kembali melirik ke atas. */
const RELAX_MS = 4000;
const CARD_HEIGHT = 148;
const WHITE_SOFT = 'rgba(255,255,255,0.85)';
/** Satu-satunya animasi masuk di halaman ini: cepat, ease-out kuat, tanpa memantul. */
const ENTER = FadeInDown.duration(280)
  .easing(Easing.bezier(0.23, 1, 0.32, 1))
  .reduceMotion(ReduceMotion.System);

/** Isi satu kartu history. `share` (0–1) menampilkan bar progres. */
type HistoryEntry = {
  icon: LucideIcon;
  title: string;
  value: string;
  note: string;
  share?: number;
};

function HistoryCard({ icon: Icon, title, value, note, share }: HistoryEntry) {
  return (
    <View style={{ flex: 1, justifyContent: 'space-between' }}>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
        <View style={styles.cardIcon}>
          <Icon color={colors.primaryForeground} size={18} strokeWidth={2.4} />
        </View>
        <Text color={WHITE_SOFT} variant="label">
          {title}
        </Text>
      </View>
      <View style={{ gap: 6 }}>
        <Text adjustsFontSizeToFit color={colors.primaryForeground} numberOfLines={1} variant="h1">
          {value}
        </Text>
        {share !== undefined ? (
          <View style={styles.track}>
            <View style={[styles.fill, { width: `${Math.min(1, Math.max(0, share)) * 100}%` }]} />
          </View>
        ) : null}
        <Text color={WHITE_SOFT} numberOfLines={2} variant="caption">
          {note}
        </Text>
      </View>
    </View>
  );
}

/** Jalan hari ini, dari server (GET /progress/today). */
function walkEntry(state: ProgressState): HistoryEntry {
  const base = { icon: Footprints, title: 'Jalan hari ini' };
  if (state.status === 'loading') return { ...base, value: '–', note: 'Memuat progres hari ini…' };
  if (state.status === 'unavailable') {
    return { ...base, value: '–', note: 'Progres belum bisa dimuat. Coba lagi nanti.' };
  }
  const { walkedM, dailyTargetM, burnedKcal, completedWalks } = state.progress;
  return {
    ...base,
    value: formatDistance(walkedM),
    share: dailyTargetM > 0 ? walkedM / dailyTargetM : 1,
    note: `dari ${formatDistance(dailyTargetM)} · ${burnedKcal} kkal · ${completedWalks}× selesai`,
  };
}

/** Target berat dari profil (tab Target, tersimpan juga di server). */
function targetEntry(profile: Profile | null): HistoryEntry {
  const base = { icon: Target, title: 'Target berat' };
  if (!profile) {
    return { ...base, value: 'Belum diatur', note: 'Atur berat sekarang dan targetmu, cuma 1 menit.' };
  }
  const weeks = weeksToGoal(profile.currentKg, profile.goalKg);
  return {
    ...base,
    value: `${formatKg(profile.currentKg)} → ${formatKg(profile.goalKg)}`,
    note: weeks === 0 ? 'Beratmu sudah sesuai target.' : `Perkiraan ±${weeks} minggu lagi`,
  };
}

function favoritesEntry(favorites: Favorites): HistoryEntry {
  const base = { icon: Heart, title: 'Favorit' };
  const meals = favorites.meals.flatMap((id) => findRecipeById(id) ?? []);
  if (meals.length === 0 && favorites.places.length === 0) {
    return { ...base, value: 'Belum ada', note: 'Tekan ikon hati di menu atau tempat yang kamu suka.' };
  }
  return {
    ...base,
    value: `${meals.length} menu · ${favorites.places.length} tempat`,
    note: meals.length > 0 ? `Terbaru: ${meals[meals.length - 1].name}` : 'Lihat tempat yang kamu simpan',
  };
}

/** Kartu carousel dari satu entri, dengan label pembaca layar yang memuat seluruh isinya. */
function toItem(key: string, entry: HistoryEntry, onPress: () => void): CarouselItem {
  return {
    key,
    label: `${entry.title}: ${entry.value}. ${entry.note}`,
    onPress,
    children: <HistoryCard {...entry} />,
  };
}

export default function HomeScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { width } = useWindowDimensions();
  const { user, profile, favorites, chosenMeal } = useAppState();
  const progress = useProgressToday();
  const name = user?.name ?? 'Teman';

  const nyam = useRef<NyamPeekHandle>(null);
  const relaxTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  useEffect(
    () => () => {
      if (relaxTimer.current) clearTimeout(relaxTimer.current);
    },
    [],
  );

  // Dipanggil saat jari menyentuh (fase capture), lalu mengembalikan false supaya tombol dan
  // carousel di bawahnya tetap menerima sentuhan seperti biasa.
  const watchTouch = (x: number, y: number) => {
    nyam.current?.lookAt(x, y);
    if (relaxTimer.current) clearTimeout(relaxTimer.current);
    relaxTimer.current = setTimeout(() => nyam.current?.relax(), RELAX_MS);
    return false;
  };

  const lastMeal = chosenMeal ? findRecipeById(chosenMeal.id) : undefined;
  const mealEntry: HistoryEntry = {
    icon: Utensils,
    title: 'Menu terakhir',
    value: lastMeal?.name ?? 'Belum ada',
    note: lastMeal ? `${lastMeal.minutes} mnt · ${lastMeal.tagline}` : 'Pilih satu menu di Ide Makan.',
  };

  const history: CarouselItem[] = [
    toItem('walk', walkEntry(progress), () => router.navigate('/sekitar')),
    toItem('target', targetEntry(profile), () => router.navigate('/target')),
    toItem('last-meal', mealEntry, () =>
      lastMeal
        ? router.push({ pathname: '/resep/[id]', params: { id: lastMeal.id } })
        : router.navigate('/ide-makan'),
    ),
    toItem('favorites', favoritesEntry(favorites), () => router.push('/favorit')),
  ];

  const columnWidth = Math.min(width, COLUMN) - 40;

  return (
    <View
      onStartShouldSetResponderCapture={(event) =>
        watchTouch(event.nativeEvent.pageX, event.nativeEvent.pageY)
      }
      style={styles.root}
      testID="home-ready"
    >
      <ScrollView
        contentContainerStyle={{
          paddingTop: Math.max(insets.top, 12) + 8,
          paddingBottom: DOCK_SPACE + insets.bottom,
        }}
        showsVerticalScrollIndicator={false}
      >
        <View style={styles.column}>
          <View style={styles.header}>
            <View accessibilityLabel="FullyFilled" accessibilityRole="header" accessible style={styles.brand}>
              <NyamMark size={44} />
              <Text color={colors.primaryDeep} style={styles.brandText} variant="h1">
                FullyFilled
              </Text>
            </View>
            <IconButton
              accessibilityLabel="Notifikasi"
              icon={Bell}
              onPress={() => router.push('/notifikasi')}
              testID="open-notifications"
            />
          </View>

          <Animated.View entering={ENTER} style={{ gap: 12, marginTop: 20 }}>
            <Text
              accessibilityRole="header"
              adjustsFontSizeToFit
              numberOfLines={1}
              style={styles.greeting}
              variant="display"
            >
              {`Hai, ${name}!`}
            </Text>
            <NyamScene ref={nyam} width={columnWidth} />
          </Animated.View>

          <View style={{ marginTop: 16 }}>
            <StreakCard />
          </View>

          <Text accessibilityRole="header" style={{ marginTop: 28, marginBottom: 8 }} variant="h3">
            History
          </Text>
        </View>

        <View style={styles.wide}>
          <CardCarousel cardHeight={CARD_HEIGHT} items={history} testID="history" />
        </View>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.background },
  column: { width: '100%', maxWidth: COLUMN, alignSelf: 'center', paddingHorizontal: 20 },
  wide: { width: '100%', maxWidth: COLUMN, alignSelf: 'center' },
  header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  brand: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  // Judul besar: tracking sedikit dirapatkan supaya huruf tidak terasa renggang.
  brandText: { letterSpacing: -0.3 },
  greeting: { letterSpacing: -0.6 },
  cardIcon: {
    width: 32,
    height: 32,
    borderRadius: 16,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: 'rgba(255,255,255,0.18)',
  },
  track: { height: 8, borderRadius: 4, backgroundColor: 'rgba(255,255,255,0.25)', overflow: 'hidden' },
  fill: { height: '100%', borderRadius: 4, backgroundColor: colors.background },
});
