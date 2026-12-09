import { LocateFixed, MapPin, Navigation } from 'lucide-react-native';
import { useState } from 'react';
import { View } from 'react-native';

import { OsmMap, type MapMarker, type MapPoint } from '@/components/osm-map';
import { Skeleton } from '@/components/skeleton';
import { Button } from '@/components/ui/button';
import { PressableScale } from '@/components/ui/pressable-scale';
import { Sheet } from '@/components/ui/sheet';
import { Text } from '@/components/ui/text';
import { colors, radius, shadows } from '@/constants/theme';
import type { StartChoice } from '@/state/types';

const MINI_MAP_HEIGHT = 90;
const PICK_MAP_HEIGHT = 340;

/**
 * Kartu titik awal (peta mini + label + "Ganti") dan pop-up peta untuk menggantinya:
 * ketuk peta untuk menaruh titik sendiri, atau pakai GPS lewat tombol "Pakai lokasi saya".
 */
export function StartPicker({
  choice,
  label,
  locating,
  notice,
  center,
  onChoose,
}: {
  choice: StartChoice;
  label: string;
  locating: boolean;
  notice?: string;
  /** Titik awal yang sedang dipakai; tampil di peta mini dan jadi pusat peta saat memilih. */
  center: MapPoint;
  onChoose: (choice: StartChoice) => void;
}) {
  const [open, setOpen] = useState(false);
  const [picked, setPicked] = useState<MapPoint | null>(null);

  const close = () => {
    setOpen(false);
    setPicked(null);
  };
  const choose = (next: StartChoice) => {
    close();
    onChoose(next);
  };

  const Icon = choice.mode === 'gps' ? Navigation : MapPin;
  const currentMarker: MapMarker = { id: 'origin', kind: 'origin', label: label || 'Titik awal', ...center };
  const pickMarkers: MapMarker[] = picked
    ? [{ id: 'picked', kind: 'origin', label: 'Titik awal baru', ...picked }]
    : locating
      ? []
      : [currentMarker];

  return (
    <View style={{ gap: 6 }}>
      <PressableScale
        accessibilityLabel={`Titik awal: ${locating ? 'sedang mencari lokasi' : label}. Ketuk untuk mengganti.`}
        accessibilityRole="button"
        onPress={() => setOpen(true)}
        style={{
          gap: 10,
          padding: 8,
          borderRadius: radius.xl + 8,
          backgroundColor: colors.background,
          borderWidth: 1,
          borderColor: colors.border,
          boxShadow: shadows.soft,
        }}
        testID="start-picker"
      >
        {locating ? (
          <Skeleton height={MINI_MAP_HEIGHT} radius={radius.xl} />
        ) : (
          <OsmMap
            accessibilityLabel={`Peta mini titik awal: ${label}`}
            center={center}
            height={MINI_MAP_HEIGHT}
            markers={[currentMarker]}
            preview
            testID="start-mini-map"
            viewKey={`start-mini-${center.lat},${center.lng}`}
          />
        )}
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10, paddingHorizontal: 6 }}>
          <Icon color={colors.primary} size={18} strokeWidth={2.4} />
          <View style={{ flex: 1 }}>
            <Text color={colors.mutedForeground} variant="caption">
              Mulai dari
            </Text>
            <Text numberOfLines={1} variant="label">
              {locating ? 'Mencari lokasimu…' : label}
            </Text>
          </View>
          <View
            style={{
              paddingVertical: 6,
              paddingHorizontal: 14,
              borderRadius: radius.full,
              backgroundColor: colors.primarySoft,
            }}
          >
            <Text color={colors.primary} variant="label">
              Ganti
            </Text>
          </View>
        </View>
      </PressableScale>
      {notice ? (
        <Text color={colors.mutedForeground} testID="start-notice" variant="caption">
          {notice}
        </Text>
      ) : null}

      <Sheet onClose={close} testID="start-sheet" visible={open}>
        <View style={{ gap: 10 }}>
          <Text accessibilityRole="header" variant="h3">
            Mulai dari mana?
          </Text>
          <Text color={colors.mutedForeground} variant="caption">
            Ketuk peta untuk menaruh titik awal. Ketuk lagi untuk memindahkan.
          </Text>
          <View style={{ height: PICK_MAP_HEIGHT }}>
            <OsmMap
              accessibilityLabel="Peta untuk menandai titik awal"
              center={center}
              height={PICK_MAP_HEIGHT}
              markers={pickMarkers}
              onPress={setPicked}
              testID="start-pick-map"
              viewKey="start-picker"
            />
            <PressableScale
              accessibilityLabel="Pakai lokasi saya dari GPS"
              accessibilityRole="button"
              onPress={() => choose({ mode: 'gps' })}
              style={{
                position: 'absolute',
                top: 12,
                right: 12,
                zIndex: 1,
                elevation: 4,
                flexDirection: 'row',
                alignItems: 'center',
                gap: 6,
                paddingVertical: 8,
                paddingHorizontal: 12,
                borderRadius: radius.full,
                backgroundColor: colors.background,
                boxShadow: shadows.floating,
              }}
              testID="start-gps"
            >
              <LocateFixed color={colors.primary} size={16} strokeWidth={2.6} />
              <Text color={colors.primary} variant="label">
                Pakai lokasi saya
              </Text>
            </PressableScale>
          </View>
          <Button
            disabled={!picked}
            label="Pakai titik ini"
            onPress={() => {
              if (picked) choose({ mode: 'manual', lat: picked.lat, lng: picked.lng });
            }}
            testID="start-pick-confirm"
          />
        </View>
      </Sheet>
    </View>
  );
}
