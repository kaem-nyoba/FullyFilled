import { Check, MapPin, MousePointerClick, Navigation } from 'lucide-react-native';
import { useState } from 'react';
import { View } from 'react-native';

import { ListRow } from '@/components/blocks';
import { OsmMap, type MapMarker, type MapPoint } from '@/components/osm-map';
import { PressableScale } from '@/components/ui/pressable-scale';
import { Sheet } from '@/components/ui/sheet';
import { Button } from '@/components/ui/button';
import { Text } from '@/components/ui/text';
import { colors, radius } from '@/constants/theme';
import type { StartChoice } from '@/state/types';

const checkMark = <Check color={colors.primary} size={20} strokeWidth={2.6} />;

/**
 * Tombol "Dari: …" + pop-up untuk memilih titik awal:
 * GPS HP, atau titik yang ditandai sendiri dengan mengetuk peta.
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
  /** Titik awal yang sedang dipakai; jadi pusat peta saat menandai titik baru. */
  center: MapPoint;
  onChoose: (choice: StartChoice) => void;
}) {
  const [open, setOpen] = useState(false);
  const [step, setStep] = useState<'menu' | 'map'>('menu');
  const [picked, setPicked] = useState<MapPoint | null>(null);

  const close = () => {
    setOpen(false);
    setStep('menu');
    setPicked(null);
  };
  const choose = (next: StartChoice) => {
    close();
    onChoose(next);
  };
  const Icon = choice.mode === 'gps' ? Navigation : MapPin;
  const pickedMarkers: MapMarker[] = picked
    ? [{ id: 'picked', kind: 'origin', label: 'Titik awal baru', ...picked }]
    : [];

  return (
    <View style={{ gap: 6 }}>
      <PressableScale
        accessibilityLabel={`Titik awal: ${locating ? 'sedang mencari lokasi' : label}. Ketuk untuk mengganti.`}
        accessibilityRole="button"
        onPress={() => setOpen(true)}
        style={{
          flexDirection: 'row',
          alignItems: 'center',
          gap: 10,
          paddingVertical: 10,
          paddingHorizontal: 14,
          borderRadius: radius.full,
          backgroundColor: colors.muted,
          borderWidth: 1,
          borderColor: colors.border,
        }}
        testID="start-picker"
      >
        <Icon color={colors.primary} size={18} strokeWidth={2.4} />
        <Text numberOfLines={1} style={{ flex: 1 }} variant="label">
          {locating ? 'Mencari lokasimu…' : `Dari: ${label}`}
        </Text>
        <Text color={colors.primary} variant="label">
          Ganti
        </Text>
      </PressableScale>
      {notice ? (
        <Text color={colors.mutedForeground} testID="start-notice" variant="caption">
          {notice}
        </Text>
      ) : null}

      <Sheet onClose={close} testID="start-sheet" visible={open}>
        {step === 'menu' ? (
          <View style={{ gap: 10 }}>
            <Text accessibilityRole="header" variant="h3">
              Mulai dari mana?
            </Text>
            <ListRow
              icon={Navigation}
              onPress={() => choose({ mode: 'gps' })}
              subtitle="Pakai GPS HP, perlu izin lokasi"
              testID="start-gps"
              title="Lokasi saya"
              tone="primary"
              trailing={choice.mode === 'gps' ? checkMark : undefined}
            />
            <ListRow
              icon={MousePointerClick}
              onPress={() => setStep('map')}
              subtitle="Ketuk peta untuk menaruh titik awal sendiri"
              testID="start-map"
              title="Tandai di peta"
              tone="sky"
              trailing={choice.mode === 'manual' ? checkMark : undefined}
            />
          </View>
        ) : (
          <View style={{ gap: 10 }}>
            <Text accessibilityRole="header" variant="h3">
              Tandai titik awal
            </Text>
            <Text color={colors.mutedForeground} variant="caption">
              Ketuk peta di tempat kamu mau mulai. Ketuk lagi untuk memindahkan.
            </Text>
            <OsmMap
              accessibilityLabel="Peta untuk menandai titik awal"
              center={center}
              height={320}
              markers={pickedMarkers}
              onPress={setPicked}
              testID="start-pick-map"
              viewKey="start-picker"
            />
            <Button
              disabled={!picked}
              label="Pakai titik ini"
              onPress={() => {
                if (picked) choose({ mode: 'manual', lat: picked.lat, lng: picked.lng });
              }}
              testID="start-pick-confirm"
            />
            <Button label="Kembali" onPress={() => setStep('menu')} variant="white" />
          </View>
        )}
      </Sheet>
    </View>
  );
}
