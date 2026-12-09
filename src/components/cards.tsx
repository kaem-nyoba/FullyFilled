import { Image } from 'expo-image';
import { Dumbbell, Map as MapIcon, Navigation, SquarePlus, Trees } from 'lucide-react-native';
import type { LucideIcon } from 'lucide-react-native';
import { View } from 'react-native';

import { Badge } from '@/components/ui/badge';
import { cardSurface } from '@/components/ui/card';
import { IconButton } from '@/components/ui/icon-button';
import { PressableScale } from '@/components/ui/pressable-scale';
import { Text } from '@/components/ui/text';
import { colors, radius, tones, type Tone } from '@/constants/theme';
import { formatDistance, type Place, type PlaceCategory } from '@/data/places';
import { portionGrams, type Recipe } from '@/data/recipes';
import type { Trail } from '@/services/ApiService';
import { buildRoute } from '@/services/route-service';

export const CATEGORY_ICONS: Record<PlaceCategory, LucideIcon> = {
  Gym: Dumbbell,
  Taman: Trees,
  Faskes: SquarePlus,
};

const CATEGORY_TONES: Record<PlaceCategory, Tone> = {
  Gym: 'sun',
  Taman: 'primary',
  Faskes: 'accent',
};

/** Kartu menu di katalog. Gizinya baru diambil dari API saat menu dibuka. */
export function MenuCard({ recipe, onPress }: { recipe: Recipe; onPress: () => void }) {
  const summary = `${recipe.minutes} menit · ${recipe.items.length} bahan · ${portionGrams(recipe)} g`;

  return (
    <PressableScale
      accessibilityLabel={`${recipe.name}, ${summary}`}
      onPress={onPress}
      style={[
        cardSurface,
        { flexDirection: 'row', alignItems: 'center', gap: 16, padding: 12, borderRadius: radius.xl },
      ]}
      testID={`menu-${recipe.id}`}
    >
      {/* Foto 4:3, sudut 8: lebih kecil dari sudut kartu (16) dikurangi padding (12) agar tetap sejajar. */}
      <Image
        accessible={false}
        contentFit="cover"
        source={recipe.image}
        style={{ width: 96, height: 72, borderRadius: radius.sm, backgroundColor: tones[recipe.tone].bg }}
        transition={150}
      />
      <View style={{ flex: 1, gap: 4 }}>
        <Text variant="h3">{recipe.name}</Text>
        <Text color={colors.mutedForeground} variant="caption">
          {summary}
        </Text>
        <Text color={colors.mutedForeground} numberOfLines={1} variant="caption">
          {recipe.tagline}
        </Text>
      </View>
    </PressableScale>
  );
}

export function PlaceCard({ place, onRoute }: { place: Place; onRoute: () => void }) {
  const Icon = CATEGORY_ICONS[place.category];
  const tone = tones[CATEGORY_TONES[place.category]];

  return (
    <View
      style={[
        cardSurface,
        { flexDirection: 'row', alignItems: 'center', gap: 12, padding: 12, borderRadius: radius.xl },
      ]}
      testID={`place-${place.id}`}
    >
      <View
        style={{
          width: 56,
          height: 56,
          borderRadius: radius.md,
          alignItems: 'center',
          justifyContent: 'center',
          backgroundColor: tone.bg,
        }}
      >
        <Icon color={tone.fg} size={26} strokeWidth={2.2} />
      </View>
      <View style={{ flex: 1, gap: 4 }}>
        <Text variant="bodyStrong">{place.name}</Text>
        <Text color={colors.mutedForeground} variant="caption">
          {`${formatDistance(place.distanceMeters)} · jalan ±${buildRoute(place).minutes} mnt`}
        </Text>
      </View>
      <IconButton
        accessibilityLabel={`Lihat rute ke ${place.name}`}
        icon={Navigation}
        onPress={onRoute}
        testID={`place-${place.id}-route`}
        variant="primary"
      />
    </View>
  );
}

const rupiah = (value: number) => (value === 0 ? 'Gratis' : `Rp${value.toLocaleString('id-ID')}`);

/** Trek wisata jalan kaki dari API kelompok Salma. Tombol rute hanya ada bila titik awalnya diketahui. */
export function TrailCard({ trail, onRoute }: { trail: Trail; onRoute?: () => void }) {
  const tone = tones.sky;
  const facts = [
    trail.distanceM !== null ? formatDistance(trail.distanceM) : null,
    trail.durationMin !== null ? `±${trail.durationMin} mnt` : null,
    trail.caloriesKcal !== null ? `±${trail.caloriesKcal} kkal` : null,
    trail.steps !== null ? `${trail.steps.toLocaleString('id-ID')} langkah` : null,
  ].filter(Boolean);
  const meta = [
    trail.distanceFromUserM !== null ? `${formatDistance(trail.distanceFromUserM)} darimu` : null,
    trail.curatorName ? `Kurator ${trail.curatorName}` : null,
  ].filter(Boolean);

  return (
    <View
      style={[
        cardSurface,
        { flexDirection: 'row', alignItems: 'center', gap: 12, padding: 12, borderRadius: radius.xl },
      ]}
      testID={`trail-${trail.id}`}
    >
      <View
        style={{
          width: 56,
          height: 56,
          borderRadius: radius.md,
          alignItems: 'center',
          justifyContent: 'center',
          backgroundColor: tone.bg,
        }}
      >
        <MapIcon color={tone.fg} size={26} strokeWidth={2.2} />
      </View>
      <View style={{ flex: 1, gap: 4 }}>
        <Text variant="bodyStrong">{trail.name}</Text>
        {facts.length > 0 ? (
          <Text color={colors.mutedForeground} variant="caption">
            {facts.join(' · ')}
          </Text>
        ) : null}
        {meta.length > 0 ? (
          <Text color={colors.mutedForeground} variant="caption">
            {meta.join(' · ')}
          </Text>
        ) : null}
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginTop: 2 }}>
          {trail.priceIdr !== null ? <Badge label={rupiah(trail.priceIdr)} tone="sun" /> : null}
          {trail.theme ? <Badge label={trail.theme} tone="sky" /> : null}
        </View>
      </View>
      {onRoute ? (
        <IconButton
          accessibilityLabel={`Lihat rute ke awal trek ${trail.name}`}
          icon={Navigation}
          onPress={onRoute}
          testID={`trail-${trail.id}-route`}
          variant="primary"
        />
      ) : null}
    </View>
  );
}
