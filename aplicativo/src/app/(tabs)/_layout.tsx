import Ionicons from '@expo/vector-icons/Ionicons';
import { Tabs } from 'expo-router';
import { Pressable, type ColorValue } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import type { IconName } from '@/components/ui';
import { useStore } from '@/store';
import { colors, headerStyle } from '@/theme';

const icon = (name: IconName, active: IconName) =>
  function TabIcon({ color, focused, size }: { color: ColorValue; focused: boolean; size: number }) {
    return <Ionicons name={focused ? active : name} color={typeof color === 'string' ? color : colors.muted} size={size} />;
  };

function NewTaskButton() {
  const { openSheet } = useStore();
  return (
    <Pressable onPress={() => openSheet({ kind: 'task' })} hitSlop={10} style={{ marginRight: 16 }}
      accessibilityRole="button" accessibilityLabel="Novo compromisso">
      <Ionicons name="add-circle" size={28} color="#fff" />
    </Pressable>
  );
}

export default function TabLayout() {
  // Afasta a barra da borda do aparelho: área segura (gesto/notch) + folga fixa.
  const bottom = useSafeAreaInsets().bottom + 14;
  return (
    <Tabs
      screenOptions={{
        ...headerStyle,
        tabBarActiveTintColor: colors.green,
        tabBarInactiveTintColor: colors.muted,
        tabBarStyle: { backgroundColor: colors.paper, borderTopColor: colors.line, height: 56 + bottom, paddingTop: 6, paddingBottom: bottom },
        tabBarLabelStyle: { fontWeight: '700', fontSize: 11 },
        sceneStyle: { backgroundColor: colors.cream },
        headerRight: () => <NewTaskButton />,
      }}
    >
      <Tabs.Screen name="index" options={{ title: 'Cuidaí', tabBarLabel: 'Início', tabBarIcon: icon('home-outline', 'home') }} />
      <Tabs.Screen name="compromissos" options={{ title: 'Compromissos', tabBarIcon: icon('checkbox-outline', 'checkbox') }} />
      <Tabs.Screen name="rotina" options={{ title: 'Rotina diária', tabBarLabel: 'Rotina', tabBarIcon: icon('today-outline', 'today') }} />
      <Tabs.Screen name="medicamentos" options={{ title: 'Medicamentos', tabBarIcon: icon('medkit-outline', 'medkit') }} />
      <Tabs.Screen name="mais" options={{ title: 'Mais', tabBarIcon: icon('grid-outline', 'grid'), headerRight: undefined }} />
    </Tabs>
  );
}
