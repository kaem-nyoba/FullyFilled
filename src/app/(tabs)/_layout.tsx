import { Tabs } from 'expo-router/js-tabs';

import { Dock } from '@/components/dock';

export default function TabsLayout() {
  return (
    <Tabs screenOptions={{ headerShown: false }} tabBar={(props) => <Dock {...props} />}>
      <Tabs.Screen name="index" options={{ title: 'Beranda' }} />
      <Tabs.Screen name="ide-makan" options={{ title: 'Ide makan' }} />
      <Tabs.Screen name="sekitar" options={{ title: 'Sekitar' }} />
      <Tabs.Screen name="target" options={{ title: 'Target' }} />
    </Tabs>
  );
}
