import { useEffect, useRef } from 'react';
import { AppState, type AppStateStatus, StyleSheet } from 'react-native';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import * as SplashScreen from 'expo-splash-screen';
import { Toast } from '@/components/ui';
import { AppLock } from '@/components/security/AppLock';
import { colors } from '@/theme';
import { useAppStore } from '@/store/useAppStore';
import { useLockStore } from '@/store/useLockStore';

SplashScreen.preventAutoHideAsync().catch(() => {});

export default function RootLayout() {
  const hydrate = useAppStore((s) => s.hydrate);
  const hydrated = useAppStore((s) => s.hydrated);
  const appState = useRef(AppState.currentState);

  useEffect(() => {
    hydrate().then(() => {
      const { settings } = useAppStore.getState();
      if (settings.pinEnabled) useLockStore.getState().lock();
    }).finally(() => SplashScreen.hideAsync().catch(() => {}));
  }, [hydrate]);

  // Re-lock when returning from background according to the lock timeout.
  useEffect(() => {
    const sub = AppState.addEventListener('change', (next: AppStateStatus) => {
      const { settings } = useAppStore.getState();
      const lockStore = useLockStore.getState();
      const prev = appState.current;
      appState.current = next;
      if (!settings.pinEnabled) return;

      if (next === 'background' || next === 'inactive') {
        lockStore.setBackgroundedAt(Date.now());
      } else if (next === 'active' && (prev === 'background' || prev === 'inactive')) {
        const since = lockStore.backgroundedAt;
        const timeoutMs = settings.lockTimeoutMinutes * 60 * 1000;
        if (since === null || Date.now() - since >= timeoutMs) {
          lockStore.lock();
        }
      }
    });
    return () => sub.remove();
  }, []);

  if (!hydrated) return null;

  return (
    <GestureHandlerRootView style={styles.root}>
      <SafeAreaProvider>
        <StatusBar style="dark" />
        <Stack
          screenOptions={{
            headerShown: false,
            contentStyle: { backgroundColor: colors.background },
          }}
        >
          <Stack.Screen name="index" />
          <Stack.Screen name="onboarding/index" />
          <Stack.Screen name="(tabs)" />
          <Stack.Screen
            name="transactions/add"
            options={{ presentation: 'modal' }}
          />
          <Stack.Screen name="transactions/[id]" />
          <Stack.Screen
            name="customers/add"
            options={{ presentation: 'modal' }}
          />
          <Stack.Screen name="customers/[id]" />
          <Stack.Screen
            name="credit/payment"
            options={{ presentation: 'modal' }}
          />
          <Stack.Screen name="categories/index" />
        </Stack>
        <Toast />
        <AppLock />
      </SafeAreaProvider>
    </GestureHandlerRootView>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1 },
});
