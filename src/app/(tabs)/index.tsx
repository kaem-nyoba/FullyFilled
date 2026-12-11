import { useRouter } from 'expo-router';
import { Heart, Route, Target, Utensils, type LucideIcon } from 'lucide-react-native';
import { useEffect, useRef } from 'react';
import { ScrollView, StyleSheet, View, useWindowDimensions } from 'react-native';
import Animated, { Easing, FadeInDown, ReduceMotion } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { BrandLogo } from '@/components/brand-logo';
import { CardCarousel, type CarouselItem } from '@/components/card-carousel';
import type { NyamPeekHandle } from '@/components/nyam/nyam-peek';
import { NyamScene } from '@/components/nyam-scene';
import { StreakCard } from '@/components/streak-card';
import { Text } from '@/components/ui/text';
import { colors, DOCK_SPACE } from '@/constants/theme';
import { formatDistance } from '@/data/places';
import { findRecipeById } from '@/data/recipes';
import { useWalkPlans, type WalkPlansState } from '@/hooks/use-walk-plans';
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

/**
 * Warna gradasi tiap kartu History: [warna kiri atas, warna kanan bawah].
 * Semua cukup gelap supaya teks putih tetap terbaca.
 */
const CARD_COLORS = {
  plans: ['#168B41', '#0B5D2E'], // hijau
  target: ['#0E7490', '#164E63'], // biru toska
  'last-meal': ['#C2410C', '#7C2D12'], // oranye bata
  favorites: ['#9F1239', '#4C0519'], // merah marun
} as const;

/** Isi satu kartu history. */
type HistoryEntry = {
  icon: LucideIcon;
  title: string;
  value: string;
  note: string;
};

function HistoryCard({ icon: Icon, title, value, note }: HistoryEntry) {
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
      <View style={{ gap: 8 }}>
        <Text adjustsFontSizeToFit color={colors.primaryForeground} numberOfLines={1} variant="h1">
          {value}
        </Text>
        <Text color={WHITE_SOFT} numberOfLines={2} variant="caption">
          {note}
        </Text>
      </View>
    </View>
  );
}

/** Pintu ke halaman Rencanamu: ringkasan rencana yang tersimpan di akun (GET /walk-plans). */
function plansEntry(state: WalkPlansState): HistoryEntry {
  const base = { icon: Route, title: 'Rencanamu' };
  if (state.status === 'loading') return { ...base, value: '–', note: 'Memuat rencanamu…' };
  if (state.status === 'unavailable') {
    return { ...base, value: 'Lihat rencana', note: 'Ketuk untuk memuat ulang rencanamu.' };
  }
  const planned = state.plans.filter((plan) => plan.status === 'planned');
  if (state.plans.length === 0) {
    return { ...base, value: 'Belum ada', note: 'Simpan rencana lari dari tab Sekitar.' };
  }
  const latest = state.plans[0];
  return {
    ...base,
    value: planned.length > 0 ? `${planned.length} rencana` : 'Semua selesai',
    note: `Terbaru: ${latest.destinationName ?? 'titik pilihanmu'} · ${formatDistance(latest.distanceM)}`,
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
function toItem(key: keyof typeof CARD_COLORS, entry: HistoryEntry, onPress: () => void): CarouselItem {
  return {
    key,
    label: `${entry.title}: ${entry.value}. ${entry.note}`,
    onPress,
    colors: CARD_COLORS[key],
    children: <HistoryCard {...entry} />,
  };
}

export default function HomeScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { width } = useWindowDimensions();
  const { user, profile, favorites, chosenMeal } = useAppState();
  const plans = useWalkPlans();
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
    note: lastMeal ? `${lastMeal.minutes} menit · Ketuk untuk lihat resep` : 'Pilih satu menu di Ide Makan.',
  };

  const history: CarouselItem[] = [
    toItem('plans', plansEntry(plans.state), () => router.push('/rencana')),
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
          {/* Tinggi 40 menyamai tinggi baris header sebelumnya (ikon 44 dikurangi ruang optiknya). */}
          <View accessibilityRole="header" style={styles.header}>
            <BrandLogo height={40} />
          </View>

          <Animated.View entering={ENTER} style={{ gap: 12, marginTop: 20 }}>
            <Text
              accessibilityRole="header"
              adjustsFontSizeToFit
              numberOfLines={1}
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
  header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center' },
  cardIcon: {
    width: 32,
    height: 32,
    borderRadius: 16,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: 'rgba(255,255,255,0.18)',
  },
});
