import {
  ChevronRight,
  Clock,
  Dumbbell,
  Flame,
  Footprints,
  Navigation,
  Route as RouteIcon,
  SquarePlus,
  Trees,
  X,
} from 'lucide-react-native';
import type { LucideIcon } from 'lucide-react-native';
import { View } from 'react-native';

import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { cardSurface } from '@/components/ui/card';
import { IconButton } from '@/components/ui/icon-button';
import { PressableScale } from '@/components/ui/pressable-scale';
import { Text } from '@/components/ui/text';
import { colors, radius, tones, type Tone } from '@/constants/theme';
import { formatDistance, type Place, type PlaceCategory } from '@/data/places';
import { portionGrams, type Recipe } from '@/data/recipes';
import type { TourPlace, Trail } from '@/services/ApiService';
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

/** Tampilan kategori/tema wisata dari API Salma. Kategori baru yang belum dikenal tetap tampil. */
const TOUR_CATEGORIES: Record<string, { label: string; emoji: string; tone: Tone }> = {
  kuliner: { label: 'Kuliner', emoji: '🍜', tone: 'accent' },
  taman: { label: 'Taman', emoji: '🌳', tone: 'primary' },
  alam: { label: 'Alam', emoji: '🌿', tone: 'primary' },
  heritage: { label: 'Heritage', emoji: '🏛️', tone: 'sun' },
  sejarah: { label: 'Sejarah', emoji: '📜', tone: 'sun' },
  arsitektur: { label: 'Arsitektur', emoji: '🏢', tone: 'sky' },
};

export function tourCategory(key: string): { label: string; emoji: string; tone: Tone } {
  const known = TOUR_CATEGORIES[key];
  if (known) return known;
  const label = key.charAt(0).toUpperCase() + key.slice(1);
  return { label, emoji: '📍', tone: 'muted' };
}

const DIFFICULTY_TONES: Record<string, Tone> = { Mudah: 'primary', Sedang: 'sun', Menantang: 'accent' };

/** Kotak angka kecil di kartu trek. */
function MiniStat({ icon: Icon, value }: { icon: LucideIcon; value: string }) {
  return (
    <View
      style={{
        flex: 1,
        alignItems: 'center',
        gap: 2,
        paddingVertical: 8,
        borderRadius: radius.md,
        backgroundColor: colors.muted,
      }}
    >
      <Icon color={colors.primary} size={16} strokeWidth={2.4} />
      <Text numberOfLines={1} variant="label">
        {value}
      </Text>
    </View>
  );
}

/**
 * Trek wisata terukur dari API Salma. "Lihat di peta" menampilkan titik singgahnya di peta;
 * tombol panah membuka rute ke titik singgah terdekat.
 */
export function TrailCard({
  trail,
  stopCount,
  nearestM,
  selected,
  onShowOnMap,
  onRoute,
}: {
  trail: Trail;
  stopCount: number;
  /** Jarak titik singgah terdekat dari titik awal, atau null bila tidak ada di sekitar. */
  nearestM: number | null;
  selected: boolean;
  onShowOnMap: () => void;
  onRoute?: () => void;
}) {
  const theme = tourCategory(trail.theme);
  let meta = `${stopCount} titik singgah di sekitarmu`;
  if (nearestM !== null) meta += ` · terdekat ${formatDistance(nearestM)} darimu`;

  return (
    <View
      style={[
        cardSurface,
        { gap: 10, padding: 14, borderRadius: radius.xl },
        selected ? { borderWidth: 2, borderColor: colors.primary } : null,
      ]}
      testID={`trail-${trail.id}`}
    >
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
        <View
          style={{
            width: 52,
            height: 52,
            borderRadius: radius.md,
            alignItems: 'center',
            justifyContent: 'center',
            backgroundColor: tones[theme.tone].bg,
          }}
        >
          <Text style={{ fontSize: 26, lineHeight: 32 }}>{theme.emoji}</Text>
        </View>
        <View style={{ flex: 1, gap: 4 }}>
          <Text numberOfLines={2} variant="bodyStrong">
            {trail.name}
          </Text>
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 6 }}>
            <Badge label={trail.difficulty} tone={DIFFICULTY_TONES[trail.difficulty] ?? 'muted'} />
            <Badge label={theme.label} tone={theme.tone} />
          </View>
        </View>
      </View>
      <Text color={colors.mutedForeground} numberOfLines={2} variant="caption">
        {trail.description}
      </Text>
      <View style={{ flexDirection: 'row', gap: 6 }}>
        <MiniStat icon={RouteIcon} value={formatDistance(trail.distanceM)} />
        <MiniStat icon={Clock} value={`${trail.durationMin} mnt`} />
        <MiniStat icon={Flame} value={`${trail.caloriesKcal} kkal`} />
        <MiniStat icon={Footprints} value={trail.steps.toLocaleString('id-ID')} />
      </View>
      <Text color={colors.mutedForeground} variant="caption">
        {meta}
      </Text>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
        <View style={{ flex: 1 }}>
          <Button
            label={selected ? 'Sedang di peta' : 'Lihat di peta'}
            onPress={onShowOnMap}
            testID={`trail-${trail.id}-map`}
            variant="soft"
          />
        </View>
        {onRoute ? (
          <IconButton
            accessibilityLabel={`Lihat rute ke titik singgah terdekat trek ${trail.name}`}
            icon={Navigation}
            onPress={onRoute}
            testID={`trail-${trail.id}-route`}
            variant="primary"
          />
        ) : null}
      </View>
    </View>
  );
}

/** Detail tempat wisata yang dipilih di peta: deskripsi, promo UMKM, trek, dan tombol rute. */
export function TourPlaceCard({
  place,
  onRoute,
  onShowTrail,
  onClose,
}: {
  place: TourPlace;
  onRoute: () => void;
  onShowTrail: () => void;
  onClose: () => void;
}) {
  const category = tourCategory(place.category);

  return (
    <View style={[cardSurface, { gap: 10, padding: 16, borderRadius: radius.xl }]} testID="tour-place">
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
        <Badge label={`${category.emoji} ${category.label}`} tone={category.tone} />
        <Badge label={`${formatDistance(place.distanceM)} darimu`} tone="muted" />
        <View style={{ flex: 1 }} />
        <IconButton accessibilityLabel="Tutup detail tempat" icon={X} onPress={onClose} testID="tour-place-close" />
      </View>
      <Text variant="h3">{place.name}</Text>
      <Text color={colors.mutedForeground}>{place.description}</Text>

      {place.promo ? (
        <View
          style={{
            flexDirection: 'row',
            alignItems: 'center',
            gap: 10,
            padding: 12,
            borderRadius: radius.lg,
            backgroundColor: tones.sun.bg,
          }}
          testID="tour-place-promo"
        >
          <Text style={{ fontSize: 24, lineHeight: 30 }}>🎁</Text>
          <View style={{ flex: 1, gap: 2 }}>
            <Text color={tones.sun.fg} variant="label">
              {place.promo}
            </Text>
            {place.umkmName ? (
              <Text color={tones.sun.fg} variant="caption">
                {`di ${place.umkmName}`}
              </Text>
            ) : null}
          </View>
        </View>
      ) : null}

      <PressableScale
        accessibilityLabel={`Lihat trek ${place.trailTitle} di peta`}
        accessibilityRole="button"
        onPress={onShowTrail}
        style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}
        testID="tour-place-trail"
      >
        <Text color={colors.mutedForeground} style={{ flexShrink: 0 }} variant="caption">
          Bagian dari trek
        </Text>
        <Text color={colors.primary} numberOfLines={1} style={{ flexShrink: 1 }} variant="label">
          {place.trailTitle}
        </Text>
        <ChevronRight color={colors.primary} size={16} strokeWidth={2.6} />
      </PressableScale>

      <Button label="Lihat rute ke sini" onPress={onRoute} testID="tour-place-route" />
    </View>
  );
}
