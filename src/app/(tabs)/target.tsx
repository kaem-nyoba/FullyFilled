import { useRouter } from 'expo-router';
import {
  ArrowRight,
  Clock,
  Footprints,
  GlassWater,
  Pencil,
  Target,
  Utensils,
} from 'lucide-react-native';
import { useRef, useState, type Ref } from 'react';
import { TextInput, View, type ScrollViewInstance, type TextInputInstance } from 'react-native';
import { Input } from '@/components/ui/input';
import type { BodyProfile } from '@/services/ApiService';

import { ListRow, NyamSays, SectionTitle, StatRow } from '@/components/blocks';
import { Nyam } from '@/components/nyam';
import { Screen } from '@/components/screen';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Chip } from '@/components/ui/chip';
import { Sheet } from '@/components/ui/sheet';
import { Switch } from '@/components/ui/switch';
import { Text } from '@/components/ui/text';
import { colors, fonts, radius } from '@/constants/theme';
import {
  ACTIVITY_OPTIONS,
  INGREDIENT_OPTIONS,
  NO_RESTRICTION,
  RESTRICTION_OPTIONS,
} from '@/data/options';
import { useAppState } from '@/state/app-state';
import type { Profile, Reminders } from '@/state/types';
import { confirmAction } from '@/utils/dialog';
import { formatKg, formatNumber, WEEKLY_PACE_KG, weeksToGoal } from '@/utils/target';
import { MAX_WEIGHT_KG, MIN_WEIGHT_KG, parseBody, parseWeight } from '@/utils/validation';

/** Menjaga urutan sesuai daftar pilihan, bukan urutan ketukan. */
function toggle(selected: readonly string[], value: string, order: readonly string[]) {
  const next = selected.includes(value)
    ? selected.filter((item) => item !== value)
    : [...selected, value];
  return order.filter((item) => next.includes(item));
}

function ChipGroup({
  title,
  options,
  selected,
  onToggle,
}: {
  title: string;
  options: readonly string[];
  selected: readonly string[];
  onToggle: (value: string) => void;
}) {
  return (
    <View style={{ gap: 10 }}>
      <SectionTitle title={title} />
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
        {options.map((option) => (
          <Chip
            key={option}
            label={option}
            onPress={() => onToggle(option)}
            selected={selected.includes(option)}
            testID={`chip-${title}-${option}`}
          />
        ))}
      </View>
    </View>
  );
}

function WeightTile({
  label,
  value,
  onChangeText,
  inputRef,
  highlight,
  testID,
}: {
  label: string;
  value: string;
  onChangeText: (value: string) => void;
  inputRef?: Ref<TextInputInstance>;
  highlight?: boolean;
  testID: string;
}) {
  const color = highlight ? colors.primary : colors.foreground;
  return (
    <View
      style={{
        flex: 1,
        alignItems: 'center',
        paddingVertical: 10,
        borderRadius: radius.lg,
        backgroundColor: highlight ? colors.primarySoft : colors.muted,
      }}
    >
      <Text color={colors.mutedForeground} variant="caption">
        {label}
      </Text>
      <View style={{ flexDirection: 'row', alignItems: 'baseline', justifyContent: 'center' }}>
        <TextInput
          accessibilityLabel={`${label} dalam kilogram`}
          inputMode="decimal"
          keyboardType="decimal-pad"
          maxLength={5}
          onChangeText={onChangeText}
          placeholder="–"
          placeholderTextColor={colors.mutedForeground}
          ref={inputRef}
          style={{
            width: Math.max(2, value.length) * 19,
            minWidth: 0,
            padding: 0,
            textAlign: 'right',
            fontFamily: fonts.brandExtraBold,
            fontSize: 32,
            color,
          }}
          testID={testID}
          value={value}
        />
        <Text color={color} style={{ fontFamily: fonts.brandExtraBold, fontSize: 18 }}>
          {' kg'}
        </Text>
      </View>
    </View>
  );
}

const SEX_OPTIONS = [
  { value: 'male', label: 'Laki-laki' },
  { value: 'female', label: 'Perempuan' },
] as const;

const REMINDERS = [
  {
    key: 'water',
    icon: GlassWater,
    tone: 'sky',
    title: 'Pengingat minum',
    subtitle: 'Setiap 2 jam',
  },
  {
    key: 'move',
    icon: Footprints,
    tone: 'sun',
    title: 'Pengingat gerak',
    subtitle: 'Setiap sore pukul 16.00',
  },
  {
    key: 'cook',
    icon: Utensils,
    tone: 'accent',
    title: 'Pengingat masak',
    subtitle: 'Pagi pukul 07.00',
  },
] as const;

export default function TargetScreen() {
  const router = useRouter();
  const { profile, saveProfile, profileSync, signOut } = useAppState();
  const scrollRef = useRef<ScrollViewInstance>(null);
  const currentRef = useRef<TextInputInstance>(null);

  const [currentText, setCurrentText] = useState(profile ? formatNumber(profile.currentKg) : '');
  const [goalText, setGoalText] = useState(profile ? formatNumber(profile.goalKg) : '');
  const [ingredients, setIngredients] = useState<string[]>(profile?.ingredients ?? []);
  const [activities, setActivities] = useState<string[]>(profile?.activities ?? []);
  const [restrictions, setRestrictions] = useState<string[]>(profile?.restrictions ?? []);
  const [reminders, setReminders] = useState<Reminders>(
    profile?.reminders ?? { water: true, move: true, cook: false },
  );
  const [heightText, setHeightText] = useState(profile?.body ? String(profile.body.heightCm) : '');
  const [ageText, setAgeText] = useState(profile?.body ? String(profile.body.ageYears) : '');
  const [sex, setSex] = useState<BodyProfile['sex'] | null>(profile?.body?.sex ?? null);
  const [saved, setSaved] = useState<Profile | null>(null);

  const currentKg = parseWeight(currentText);
  const goalKg = parseWeight(goalText);
  const valid = currentKg !== null && goalKg !== null;
  const { body, errors: bodyErrors } = parseBody(heightText, ageText, sex);
  const bodyValid = Object.keys(bodyErrors).length === 0;
  const weeks = valid ? weeksToGoal(currentKg, goalKg) : 0;
  const difference = valid ? Math.abs(currentKg - goalKg) : 0;

    const save = () => {
    if (currentKg === null || goalKg === null || !bodyValid) return;
    setSaved(
      saveProfile({ currentKg, goalKg, ingredients, activities, restrictions, reminders, body }),
    );
  };

  return (
    <Screen
      dock
      right={{
        icon: Pencil,
        label: 'Ubah berat',
        onPress: () => {
          scrollRef.current?.scrollTo({ y: 0, animated: true });
          currentRef.current?.focus();
        },
      }}
      scrollRef={scrollRef}
      testID="target"
      title="Target Saya"
    >
      <Card style={{ alignItems: 'center', gap: 12 }}>
        <View style={{ alignSelf: 'stretch', flexDirection: 'row', alignItems: 'center', gap: 10 }}>
          <WeightTile
            inputRef={currentRef}
            label="Sekarang"
            onChangeText={setCurrentText}
            testID="current-weight"
            value={currentText}
          />
          <View
            style={{
              width: 38,
              height: 38,
              borderRadius: 19,
              alignItems: 'center',
              justifyContent: 'center',
              backgroundColor: colors.accent,
            }}
          >
            <ArrowRight color={colors.accentForeground} size={20} strokeWidth={2.4} />
          </View>
          <WeightTile
            highlight
            label="Targetku"
            onChangeText={setGoalText}
            testID="goal-weight"
            value={goalText}
          />
        </View>
        {valid ? (
          <View style={{ alignItems: 'center' }}>
            <Badge
              label={
                difference === 0
                  ? 'Sudah pas · tinggal dijaga'
                  : `${goalKg < currentKg ? 'Turun' : 'Naik'} ${formatKg(difference)} · pelan tapi konsisten`
              }
            />
          </View>
        ) : (
          <Text center color={colors.mutedForeground} variant="caption">
            {`Ketik berat ${MIN_WEIGHT_KG}–${MAX_WEIGHT_KG} kg, boleh pakai koma.`}
          </Text>
        )}
      </Card>

      <NyamSays
        message="Konsisten sedikit lebih penting daripada ngebut."
        mood="workout"
        title="Kamu bisa!"
      />

      {valid && weeks > 0 ? (
        <StatRow
          stats={[
            {
              label: 'Per minggu',
              value: formatKg(WEEKLY_PACE_KG),
              icon: Target,
              tone: 'primary',
            },
            { label: 'Perkiraan', value: `${weeks} minggu`, icon: Clock, tone: 'sky' },
          ]}
        />
      ) : null}

      <ChipGroup
        onToggle={(value) =>
          setIngredients((current) => toggle(current, value, INGREDIENT_OPTIONS))
        }
        options={INGREDIENT_OPTIONS}
        selected={ingredients}
        title="Bahan hari ini"
      />
      <ChipGroup
        onToggle={(value) => setActivities((current) => toggle(current, value, ACTIVITY_OPTIONS))}
        options={ACTIVITY_OPTIONS}
        selected={activities}
        title="Suka gerak yang mana?"
      />
      <ChipGroup
        onToggle={(value) =>
          setRestrictions((current) =>
            value === NO_RESTRICTION
              ? []
              : toggle(current, value, RESTRICTION_OPTIONS),
          )
        }
        options={RESTRICTION_OPTIONS}
        selected={restrictions.length === 0 ? [NO_RESTRICTION] : restrictions}
        title="Pantangan makan"
      />
      <SectionTitle title="Data tubuh (opsional)" />
      <Text color={colors.mutedForeground} variant="caption">
        Bikin estimasi kalori lebih pas. Isi ketiganya atau kosongkan semua. Datanya tersimpan di HP-mu
        dan hanya dipakai untuk menghitung, tidak disimpan di server.
      </Text>
      <View style={{ flexDirection: 'row', gap: 10 }}>
        <View style={{ flex: 1 }}>
          <Input
            error={bodyErrors.heightCm}
            inputMode="numeric"
            keyboardType="number-pad"
            label="Tinggi (cm)"
            maxLength={3}
            onChangeText={setHeightText}
            placeholder="160"
            testID="height-cm"
            value={heightText}
          />
        </View>
        <View style={{ flex: 1 }}>
          <Input
            error={bodyErrors.ageYears}
            inputMode="numeric"
            keyboardType="number-pad"
            label="Umur (tahun)"
            maxLength={3}
            onChangeText={setAgeText}
            placeholder="21"
            testID="age-years"
            value={ageText}
          />
        </View>
      </View>
      <View style={{ flexDirection: 'row', gap: 8 }}>
        {SEX_OPTIONS.map((option) => (
          <Chip
            key={option.value}
            label={option.label}
            onPress={() => setSex((current) => (current === option.value ? null : option.value))}
            selected={sex === option.value}
            testID={`chip-sex-${option.value}`}
          />
        ))}
      </View>
      {bodyErrors.sex ? (
        <Text color={colors.destructive} variant="caption">
          {bodyErrors.sex}
        </Text>
      ) : null}
      <SectionTitle title="Pengingat" />
      {REMINDERS.map((item) => (
        <ListRow
          icon={item.icon}
          key={item.key}
          subtitle={item.subtitle}
          title={item.title}
          tone={item.tone}
          trailing={
            <Switch
              accessibilityLabel={item.title}
              onValueChange={(value) =>
                setReminders((current) => ({ ...current, [item.key]: value }))
              }
              value={reminders[item.key]}
            />
          }
        />
      ))}
      <Text color={colors.mutedForeground} variant="caption">
        Pilihan pengingat sudah tersimpan, tetapi notifikasinya belum dikirim di versi ini.
      </Text>

      <NyamSays
        message="Tidur cukup bantu kamu tetap semangat."
        mood="sleeping"
        title="Istirahat juga penting"
      />
      <Button disabled={!valid || !bodyValid} label="Simpan target" onPress={save} testID="save-target" />
      <Button
        label="Keluar dari akun"
        onPress={() =>
          confirmAction(
            'Keluar dari FullyFilled?',
            'Data di perangkat ini akan dihapus. Profil dan riwayat jalanmu tetap aman di akun.',
            'Keluar',
            signOut,
          )
        }
        testID="sign-out"
        variant="ghost"
      />

      <Sheet onClose={() => setSaved(null)} testID="saved-sheet" visible={saved !== null}>
        {saved ? (
          <View style={{ alignItems: 'center', gap: 10 }}>
            <Nyam celebrateKey={saved.savedAt} mood="cheer" width={236} />
            <Text accessibilityRole="header" center variant="h1">
              Targetmu tersimpan!
            </Text>
            <Text center color={colors.mutedForeground}>
              {`${formatKg(saved.currentKg)} → ${formatKg(saved.goalKg)}, santai aja. Ide makan dari bahan pilihanmu sudah siap.`}
            </Text>
            <Text center color={colors.mutedForeground} testID="profile-sync" variant="caption">
              {profileSync === 'syncing'
                ? 'Menyimpan ke akunmu…'
                : profileSync === 'synced'
                  ? 'Tersimpan juga di akunmu.'
                  : profileSync === 'failed'
                    ? 'Tersimpan di HP, tapi belum terkirim ke akunmu. Coba simpan lagi nanti.'
                    : ''}
            </Text>
            <View style={{ alignSelf: 'stretch', gap: 10, marginTop: 6 }}>
              <Button
                label="Lihat ide makan"
                onPress={() => {
                  setSaved(null);
                  router.navigate('/ide-makan');
                }}
                testID="see-ideas"
              />
              <Button
                label="Nanti saja"
                onPress={() => {
                  setSaved(null);
                  router.navigate('/');
                }}
                variant="white"
              />
            </View>
          </View>
        ) : null}
      </Sheet>
    </Screen>
  );
}
