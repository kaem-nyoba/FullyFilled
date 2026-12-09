import { Footprints, Wind, Zap, type LucideIcon } from 'lucide-react-native';
import { View } from 'react-native';

import { PressableScale } from '@/components/ui/pressable-scale';
import { Text } from '@/components/ui/text';
import { colors, radius, shadows } from '@/constants/theme';
import type { ActivityEstimate, ActivityType } from '@/services/ApiService';

export const ACTIVITY_ICONS: Record<ActivityType, LucideIcon> = {
  walk: Footprints,
  jog: Wind,
  run: Zap,
};

/** Nama aktivitas, sama dengan label dari server di layar rute. */
export const ACTIVITY_LABELS: Record<ActivityType, string> = {
  walk: 'Jalan santai',
  jog: 'Lari pelan',
  run: 'Lari sedang',
};

/** 7.5 → "7:30/km". */
export function formatPace(minPerKm: number): string {
  let minutes = Math.floor(minPerKm);
  let seconds = Math.round((minPerKm - minutes) * 60);
  if (seconds === 60) {
    minutes += 1;
    seconds = 0;
  }
  return `${minutes}:${String(seconds).padStart(2, '0')}/km`;
}

/** Tiga kartu pilihan aktivitas (jalan santai, lari pelan, lari sedang). */
export function ActivityPicker({
  activities,
  value,
  onChange,
}: {
  activities: readonly ActivityEstimate[];
  value: ActivityType;
  onChange: (value: ActivityType) => void;
}) {
  return (
    <View accessibilityRole="radiogroup" style={{ flexDirection: 'row', gap: 8 }}>
      {activities.map((item) => {
        const on = item.activity === value;
        const Icon = ACTIVITY_ICONS[item.activity];
        const strong = on ? colors.primaryForeground : colors.foreground;
        const soft = on ? colors.primaryForeground : colors.mutedForeground;
        return (
          <View key={item.activity} style={{ flex: 1 }}>
            <PressableScale
              accessibilityLabel={`${item.label}, ${item.durationMin} menit, ${item.caloriesKcal} kilokalori`}
              accessibilityRole="radio"
              accessibilityState={{ selected: on }}
              onPress={() => onChange(item.activity)}
              style={{
                alignItems: 'center',
                gap: 4,
                paddingVertical: 12,
                paddingHorizontal: 8,
                borderRadius: radius.lg,
                borderWidth: 1.25,
                borderColor: on ? colors.primary : colors.border,
                backgroundColor: on ? colors.primary : colors.background,
                boxShadow: on ? shadows.glow : shadows.soft,
              }}
              testID={`activity-${item.activity}`}
            >
              <Icon color={on ? colors.primaryForeground : colors.primary} size={22} strokeWidth={2.2} />
              <Text center color={strong} numberOfLines={1} variant="label">
                {item.label}
              </Text>
              <Text center color={strong} variant="bodyStrong">
                {`${item.durationMin} mnt`}
              </Text>
              <Text center color={soft} variant="caption">
                {`${item.caloriesKcal} kkal`}
              </Text>
              <Text center color={soft} variant="caption">
                {formatPace(item.paceMinPerKm)}
              </Text>
            </PressableScale>
          </View>
        );
      })}
    </View>
  );
}
