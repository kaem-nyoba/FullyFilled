import { LinearGradient } from 'expo-linear-gradient';
import { useRouter } from 'expo-router';
import {
  Bell,
  Check,
  Clock,
  Flame,
  Footprints,
  Heart,
  MapPin,
  Target,
  Utensils,
} from 'lucide-react-native';
import { View } from 'react-native';
import Animated, { Easing, FadeInDown, ReduceMotion } from 'react-native-reanimated';
import Svg, { Defs, Ellipse, RadialGradient, Stop } from 'react-native-svg';

import { ListRow, NyamHeadline, NyamSays, SectionTitle, StatRow } from '@/components/blocks';
import { MenuCard, PlaceCard } from '@/components/cards';
import { Nyam } from '@/components/nyam';
import { ProgressCard } from '@/components/progress-card';
import { Screen, type ScreenProps } from '@/components/screen';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { PressableScale } from '@/components/ui/pressable-scale';
import { Text } from '@/components/ui/text';
import { colors, gradients, radius, shadows } from '@/constants/theme';
import { searchPlaces } from '@/data/places';
import { useProgressToday } from '@/hooks/use-progress-today';
import { buildRoute } from '@/services/route-service';
import { useAppState } from '@/state/app-state';
import { todayKey } from '@/utils/date';
import { recommendMeals } from '@/utils/recommend';
import { formatKg, paceNote, WEEKLY_PACE_KG, weeksToGoal } from '@/utils/target';

function Hero({ name, onPress }: { name: string; onPress: () => void }) {
  return (
    // Satu-satunya animasi masuk di halaman ini.
    <Animated.View
      entering={FadeInDown.duration(300)
        .easing(Easing.bezier(0.23, 1, 0.32, 1))
        .reduceMotion(ReduceMotion.System)}
      style={{ borderRadius: 32, boxShadow: shadows.glow }}
    >
      <LinearGradient
        colors={gradients.hero}
        end={{ x: 1, y: 1 }}
        start={{ x: 0, y: 0 }}
        style={{ height: 188, borderRadius: 32, overflow: 'hidden', padding: 20 }}
      >
        <View style={{ position: 'absolute', right: -30, top: -14, width: 232, height: 232 }}>
          <Svg height="100%" viewBox="0 0 100 100" width="100%">
            <Defs>
              <RadialGradient cx="50%" cy="50%" id="hero-halo" r="50%">
                <Stop offset="0" stopColor="#FFFCE6" stopOpacity={0.62} />
                <Stop offset="0.6" stopColor="#FFF7D8" stopOpacity={0.2} />
                <Stop offset="1" stopColor="#FFF7D8" stopOpacity={0} />
              </RadialGradient>
            </Defs>
            <Ellipse cx="50" cy="50" fill="url(#hero-halo)" rx="50" ry="50" />
          </Svg>
        </View>
        <View style={{ position: 'absolute', right: 0, bottom: 4 }}>
          <Nyam mood="wave" width={172} />
        </View>
        <Text
          adjustsFontSizeToFit
          color={colors.primaryForeground}
          numberOfLines={1}
          style={{ maxWidth: '62%' }}
          variant="h1"
        >
          {`Hai, ${name}!`}
        </Text>
        <Text color={colors.primaryForeground} style={{ marginTop: 6, maxWidth: '55%' }}>
          {'Mau makan apa\nhari ini?'}
        </Text>
        <Button
          label="Cari ide makan"
          onPress={onPress}
          style={{ alignSelf: 'flex-start', marginTop: 'auto' }}
          testID="home-primary"
          variant="white"
        />
      </LinearGradient>
    </Animated.View>
  );
}

const JOURNEY = [
  { stage: 'Ulat', note: 'Sekarang', current: true },
  { stage: 'Kepompong', note: 'Segera', current: false },
  { stage: 'Kupu-kupu', note: 'Segera', current: false },
];

export default function HomeScreen() {
  const router = useRouter();
  const { user, profile, chosenMeal } = useAppState();
  const progress = useProgressToday();
  const name = user?.name ?? 'Teman';

  const header: Pick<ScreenProps, 'title' | 'left' | 'right' | 'dock'> = {
    title: 'Beranda',
    dock: true,
    left: {
      icon: Bell,
      label: 'Notifikasi',
      onPress: () => router.push('/notifikasi'),
      testID: 'open-notifications',
    },
    right: {
      icon: Heart,
      label: 'Favorit',
      onPress: () => router.push('/favorit'),
      testID: 'open-favorites',
    },
  };

  if (!profile) {
    return (
      <Screen {...header} testID="home-empty">
        <NyamHeadline
          message="Aku Nyam. Kasih tahu targetmu dulu, nanti aku bantu cari makan dan tempat gerak yang pas."
          mood="wave"
          title={`Hai, ${name}!`}
        />
        <ListRow
          icon={Target}
          onPress={() => router.navigate('/target')}
          subtitle="Cuma 1 menit, bisa diubah kapan saja"
          title="Target belum diisi"
          tone="sun"
        />
        <Button label="Atur targetku" onPress={() => router.navigate('/target')} />
        <Button
          label="Jelajahi sekitar"
          onPress={() => router.navigate('/sekitar')}
          variant="white"
        />
        <SectionTitle title="Yang bisa kamu lakukan" />
        <ListRow icon={Utensils} subtitle="Dari bahan pilihanmu" title="Dapat ide makan" tone="sun" />
        <ListRow icon={MapPin} subtitle="Lengkap dengan rute" title="Cari tempat gerak" tone="sky" />
      </Screen>
    );
  }

  const parks = searchPlaces('Taman');
  const nearest = parks[0];
  const walkMinutes = nearest ? buildRoute(nearest).minutes : 0;
  const weeks = weeksToGoal(profile.currentKg, profile.goalKg);
  const ideas = recommendMeals(profile.ingredients, profile.restrictions);

  const openNearestRoute = () => {
    if (nearest) router.push({ pathname: '/rute/[id]', params: { id: nearest.id } });
  };

  const hasIngredients = profile.ingredients.length > 0;
  const cooked = chosenMeal?.date === todayKey();
  const done = Number(hasIngredients) + Number(cooked);

  return (
    <Screen {...header} testID="home-ready">
      <Hero name={name} onPress={() => router.navigate('/ide-makan')} />

      <StatRow
        stats={[
          { label: 'Sekarang', value: formatKg(profile.currentKg), icon: Flame, tone: 'sky' },
          { label: 'Target', value: formatKg(profile.goalKg), icon: Target, tone: 'primary' },
          { label: 'Jalan kaki', value: `${walkMinutes} mnt`, icon: Footprints, tone: 'sun' },
        ]}
      />

      <PressableScale onPress={() => router.navigate('/target')} testID="target-card">
        <Card>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
            <Text style={{ flex: 1 }} variant="h3">
              {`Menuju ${formatKg(profile.goalKg)}`}
            </Text>
            <Badge label={weeks === 0 ? 'Sudah pas' : `±${weeks} minggu`} tone="sun" />
          </View>
          {weeks > 0 ? (
            // Rencana per minggu; segmen berwarna adalah minggu pertama.
            <View style={{ flexDirection: 'row', gap: 5 }}>
              {Array.from({ length: Math.min(weeks, 10) }, (_, index) => (
                <View
                  key={index}
                  style={{
                    flex: 1,
                    height: 12,
                    borderRadius: 6,
                    backgroundColor: index === 0 ? colors.accent : colors.mint,
                  }}
                />
              ))}
            </View>
          ) : null}
          <Text color={colors.mutedForeground} variant="caption">
            {paceNote(profile.currentKg, profile.goalKg)}
          </Text>
        </Card>
      </PressableScale>

      <ProgressCard state={progress} />

      <SectionTitle action={`${done} dari 2 selesai`} title="Rencana hari ini" />
      <ListRow
        icon={Check}
        onPress={() => router.navigate('/target')}
        subtitle={hasIngredients ? profile.ingredients.join(', ') : 'Belum ada yang dipilih'}
        title="Pilih bahan"
        tone="primary"
        trailing={hasIngredients ? 'Selesai' : 'Pilih'}
      />
      <ListRow
        icon={Utensils}
        onPress={() => router.navigate('/ide-makan')}
        subtitle={cooked ? 'Menu hari ini sudah dipilih' : `${Math.min(ideas.length, 3)} ide sudah siap`}
        title="Masak satu ide makan"
        tone="sun"
        trailing={cooked ? 'Selesai' : 'Mulai'}
      />
      <ListRow
        icon={Clock}
        onPress={openNearestRoute}
        subtitle={nearest ? `Ke ${nearest.name}` : 'Cari taman terdekat'}
        title={`Jalan santai ±${walkMinutes} mnt`}
        tone="sky"
        trailing="Rute"
      />

      <SectionTitle
        action="Lihat semua"
        onAction={() => router.navigate('/ide-makan')}
        title="Ide hari ini"
      />
      {ideas.slice(0, 2).map((meal) => (
        <MenuCard
          key={meal.recipe.id}
          meal={meal}
          onPress={() => router.push({ pathname: '/resep/[id]', params: { id: meal.recipe.id } })}
        />
      ))}

      <SectionTitle
        action="Jelajahi"
        onAction={() => router.navigate('/sekitar')}
        title="Dekat kamu"
      />
      {parks.slice(0, 2).map((place) => (
        <PlaceCard
          key={place.id}
          onRoute={() => router.push({ pathname: '/rute/[id]', params: { id: place.id } })}
          place={place}
        />
      ))}

      <NyamSays
        message="Jangan lupa minum, ya. Sedikit-sedikit juga boleh."
        mood="drinking"
        title="Kata Nyam"
      />

      <Card style={{ borderRadius: radius.xl, gap: 12 }}>
        <Text variant="h3">Perjalanan Nyam</Text>
        <Text color={colors.mutedForeground} variant="caption">
          Makin konsisten, makin dekat Nyam jadi kupu-kupu.
        </Text>
        <View style={{ alignItems: 'center' }}>
          <Nyam mood="eating" width={176} />
        </View>
        <View style={{ flexDirection: 'row', gap: 8 }}>
          {JOURNEY.map((item) => (
            <View
              key={item.stage}
              style={{
                flex: 1,
                alignItems: 'center',
                paddingVertical: 10,
                borderRadius: radius.md,
                backgroundColor: item.current ? colors.accentSoft : colors.muted,
              }}
            >
              <Text
                color={item.current ? colors.accentForeground : colors.mutedForeground}
                variant="label"
              >
                {item.stage}
              </Text>
              <Text color={colors.mutedForeground} variant="caption">
                {item.note}
              </Text>
            </View>
          ))}
        </View>
      </Card>
      <Text center color={colors.mutedForeground} variant="caption">
        {`Perkiraan memakai laju ${String(WEEKLY_PACE_KG).replace('.', ',')} kg per minggu.`}
      </Text>
    </Screen>
  );
}
