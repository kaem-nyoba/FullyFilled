import { useRouter } from 'expo-router';
import { Clock, Footprints, Heart, MapPin, Sprout, Target, Utensils } from 'lucide-react-native';
import { useState } from 'react';

import { ListRow, NyamSays, SectionTitle } from '@/components/blocks';
import { Screen } from '@/components/screen';
import { Badge } from '@/components/ui/badge';
import { searchPlaces } from '@/data/places';
import { useAppState } from '@/state/app-state';

export default function NotificationsScreen() {
  const router = useRouter();
  const { profile, favorites } = useAppState();
  const [read, setRead] = useState(false);
  const park = searchPlaces('Taman')[0];
  const unread = read ? undefined : <Badge label="Baru" tone="accent" />;

  return (
    <Screen back testID="notifications" title="Notifikasi">
      <NyamSays
        message={read ? 'Semua kabar sudah kamu baca.' : 'Ada dua pengingat buat kamu.'}
        mood={read ? 'happy' : 'surprised'}
        title={read ? 'Beres!' : 'Ada kabar baru!'}
      />

      <SectionTitle
        action={read ? undefined : 'Tandai dibaca'}
        onAction={() => setRead(true)}
        title="Hari ini"
      />
      <ListRow
        icon={Utensils}
        onPress={() => router.navigate('/ide-makan')}
        subtitle="Sudah disaring sesuai pantanganmu"
        title="Ide makan sudah siap"
        tone="sun"
        trailing={unread}
      />
      <ListRow
        icon={Footprints}
        onPress={() => {
          if (park) router.push({ pathname: '/rute/[id]', params: { id: park.id } });
        }}
        subtitle={park ? `${park.name} paling dekat` : 'Cari taman terdekat'}
        title="Waktunya gerak santai"
        tone="sky"
        trailing={unread}
      />
      {profile ? (
        <ListRow
          icon={Target}
          onPress={() => router.navigate('/target')}
          subtitle="Kamu bisa mengubahnya kapan saja"
          title="Targetmu tersimpan"
          tone="primary"
        />
      ) : null}

      <SectionTitle title="Sebelumnya" />
      <ListRow
        icon={Heart}
        onPress={() => router.push('/favorit')}
        subtitle={`${favorites.meals.length + favorites.places.length} tersimpan`}
        title="Daftar favoritmu"
        tone="accent"
      />
      <ListRow
        icon={Clock}
        subtitle="Satu gelas dulu, yuk"
        title="Pengingat minum"
        tone="muted"
      />
      <ListRow
        icon={Sprout}
        onPress={() => router.navigate('/target')}
        subtitle="Biar idenya makin pas"
        title="Perbarui pantanganmu"
        tone="primary"
      />
      <ListRow
        icon={MapPin}
        onPress={() => router.navigate('/sekitar')}
        subtitle="Cek tab Sekitar"
        title="Lihat tempat di sekitarmu"
        tone="sky"
      />
    </Screen>
  );
}
