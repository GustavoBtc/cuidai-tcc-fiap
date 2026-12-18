import { Stack } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import { StatusBar } from 'expo-status-bar';
import { useEffect } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { LoginScreen } from '@/components/auth';
import { SheetHost } from '@/components/sheets';
import { requestPermission } from '@/lib/notifications';
import { StoreProvider, useStore } from '@/store';
import { colors, headerStyle, shadow } from '@/theme';

SplashScreen.preventAutoHideAsync().catch(() => undefined);

function Toast() {
  const { toastMessage } = useStore();
  const insets = useSafeAreaInsets();
  if (!toastMessage) return null;
  return (
    <View pointerEvents="none" style={[s.toast, { bottom: insets.bottom + 72 }]} accessibilityLiveRegion="polite" accessibilityRole="alert">
      <Text style={s.toastText}>{toastMessage}</Text>
    </View>
  );
}

function Root() {
  const { ready, state } = useStore();
  useEffect(() => {
    if (!ready) return;
    SplashScreen.hideAsync().catch(() => undefined);
    requestPermission().catch(() => undefined);
  }, [ready]);
  if (!ready) return null;
  return (
    <View style={{ flex: 1, backgroundColor: colors.cream }}>
      <StatusBar style="light" />
      <Stack screenOptions={{ ...headerStyle, contentStyle: { backgroundColor: colors.cream } }}>
        <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
        <Stack.Screen name="compromisso/[id]" options={{ title: 'Compromisso' }} />
        <Stack.Screen name="calendario" options={{ title: 'Calendário' }} />
        <Stack.Screen name="familia" options={{ title: 'Família' }} />
        <Stack.Screen name="pessoas" options={{ title: 'Pessoas cuidadas' }} />
        <Stack.Screen name="documentos" options={{ title: 'Documentos' }} />
        <Stack.Screen name="alertas" options={{ title: 'Alertas' }} />
        <Stack.Screen name="historico" options={{ title: 'Histórico' }} />
        <Stack.Screen name="projeto" options={{ title: 'O projeto' }} />
      </Stack>
      {state.signedOut ? <LoginScreen /> : null}
      <SheetHost />
      <Toast />
    </View>
  );
}

export default function RootLayout() {
  return (
    <StoreProvider>
      <Root />
    </StoreProvider>
  );
}

const s = StyleSheet.create({
  toast: { position: 'absolute', left: 20, right: 20, alignItems: 'center' },
  toastText: {
    backgroundColor: colors.forest, color: '#fff', borderRadius: 11, paddingVertical: 11, paddingHorizontal: 16,
    fontSize: 14, overflow: 'hidden', textAlign: 'center', ...shadow,
  },
});
