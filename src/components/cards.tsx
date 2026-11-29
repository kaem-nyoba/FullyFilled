import { Check, Dumbbell, Map as MapIcon, Navigation, Plus, SquarePlus, Trees } from 'lucide-react-native';
import type { LucideIcon } from 'lucide-react-native';
import { View } from 'react-native';

import { Badge } from '@/components/ui/badge';
import { cardSurface } from '@/components/ui/card';
import { IconButton } from '@/components/ui/icon-button';
import { PressableScale } from '@/components/ui/pressable-scale';
import { Text } from '@/components/ui/text';
import { colors, radius, tones, type Tone } from '@/constants/theme';
import { formatDistance, type Place, type PlaceCategory } from '@/data/places';
import type { Trail } from '@/services/ApiService';
import { buildRoute } from '@/services/route-service';
import type { Recommendation } from '@/utils/recommend';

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

export function MenuCard({ meal, onPress }: { meal: Recommendation; onPress: () => void }) {
  const { recipe, reason, ownedCount, total } = meal;
  const tone: Tone = ownedCount === total ? 'primary' : ownedCount > 0 ? 'sun' : 'sky';

  return (
    <PressableScale
      accessibilityLabel={`${recipe.name}, ${recipe.kcal} kilokalori, ${reason}`}
      onPress={onPress}
      style={[
        cardSurface,
        { flexDirection: 'row', alignItems: 'center', gap: 14, padding: 12, borderRadius: radius.xl },
      ]}
      testID={`menu-${recipe.id}`}
    >
      <View
        style={{
          width: 80,
          height: 86,
          borderRadius: radius.lg,
          alignItems: 'center',
          justifyContent: 'center',
          backgroundColor: tones[recipe.tone].bg,
        }}
      >
        <Text style={{ fontSize: 40, lineHeight: 50 }}>{recipe.emoji}</Text>
      </View>
      <View style={{ flex: 1, gap: 5 }}>
        <Text variant="h3">{recipe.name}</Text>
        <Text color={colors.mutedForeground} variant="caption">
          {`${recipe.kcal} kkal · ${recipe.minutes} menit`}
        </Text>
        <Badge label={reason} tone={tone} />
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
      <View style={{ flex: 1, gap: 3 }}>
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
      <View style={{ flex: 1, gap: 3 }}>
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
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 6, marginTop: 2 }}>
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

export function Macros({ meal }: { meal: Recommendation }) {
  const items: { label: string; value: number; tone: Tone }[] = [
    { label: 'Protein', value: meal.recipe.proteinG, tone: 'primary' },
    { label: 'Karbo', value: meal.recipe.carbsG, tone: 'sun' },
    { label: 'Lemak', value: meal.recipe.fatG, tone: 'accent' },
  ];

  return (
    <View style={{ flexDirection: 'row', gap: 10 }}>
      {items.map((item) => (
        <View
          key={item.label}
          style={{
            flex: 1,
            paddingHorizontal: 12,
            paddingVertical: 10,
            borderRadius: radius.md,
            backgroundColor: tones[item.tone].bg,
          }}
        >
          <Text color={tones[item.tone].fg} variant="metric">
            {`${item.value} g`}
          </Text>
          <Text color={tones[item.tone].fg} variant="caption">
            {item.label}
          </Text>
        </View>
      ))}
    </View>
  );
}

export function Ingredients({ meal }: { meal: Recommendation }) {
  return (
    <View style={{ gap: 8 }}>
      {meal.items.map((item) => (
        <View
          key={item.name}
          style={{
            flexDirection: 'row',
            alignItems: 'center',
            gap: 10,
            paddingHorizontal: 12,
            paddingVertical: 11,
            borderRadius: radius.md,
            borderWidth: 1,
            borderColor: colors.border,
            backgroundColor: item.owned ? colors.background : colors.sunSoft,
          }}
        >
          {item.owned ? (
            <Check color={colors.primary} size={16} strokeWidth={3} />
          ) : (
            <Plus color={colors.sunForeground} size={16} strokeWidth={3} />
          )}
          <Text style={{ flex: 1 }} variant="bodyStrong">
            {item.name}
          </Text>
          <Text color={colors.mutedForeground} variant="caption">
            {item.amount}
          </Text>
          <Text color={item.owned ? colors.primary : colors.sunForeground} variant="label">
            {item.owned ? 'Ada' : 'Perlu beli'}
          </Text>
        </View>
      ))}
    </View>
  );
}
