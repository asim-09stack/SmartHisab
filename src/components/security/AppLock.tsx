import { useCallback, useEffect, useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { Fingerprint, Lock } from 'lucide-react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Text } from '@/components/ui';
import { PinPad } from './PinPad';
import { colors, radius, spacing } from '@/theme';
import { authenticateBiometric, verifyPin } from '@/services/security';
import { useAppStore } from '@/store/useAppStore';
import { useLockStore } from '@/store/useLockStore';
import { useTranslation } from '@/hooks/useTranslation';
import { haptics } from '@/utils/haptics';

export function AppLock() {
  const { t } = useTranslation();
  const locked = useLockStore((s) => s.locked);
  const unlock = useLockStore((s) => s.unlock);
  const biometricEnabled = useAppStore((s) => s.settings.biometricEnabled);

  const [pin, setPin] = useState('');
  const [error, setError] = useState(false);

  const tryBiometric = useCallback(async () => {
    const ok = await authenticateBiometric(t.lock.unlockReason);
    if (ok) {
      haptics.success();
      unlock();
    }
  }, [t.lock.unlockReason, unlock]);

  // Auto-prompt biometric when the lock appears.
  useEffect(() => {
    if (locked && biometricEnabled) {
      tryBiometric();
    }
    if (locked) {
      setPin('');
      setError(false);
    }
  }, [locked, biometricEnabled, tryBiometric]);

  useEffect(() => {
    if (pin.length !== 4) return;
    (async () => {
      const ok = await verifyPin(pin);
      if (ok) {
        haptics.success();
        unlock();
      } else {
        haptics.error();
        setError(true);
        setPin('');
      }
    })();
  }, [pin, unlock]);

  if (!locked) return null;

  return (
    <View style={styles.overlay}>
      <SafeAreaView style={styles.safe}>
        <View style={styles.header}>
          <View style={styles.iconCircle}>
            <Lock size={30} color={colors.primary} />
          </View>
          <Text variant="title">{t.lock.title}</Text>
          <Text
            variant="bodyRegular"
            color={error ? colors.negative : colors.textSecondary}
          >
            {error ? t.lock.wrong : t.lock.subtitle}
          </Text>
        </View>

        <PinPad
          value={pin}
          onChange={(v) => {
            setError(false);
            setPin(v);
          }}
        />

        {biometricEnabled ? (
          <Pressable style={styles.bioBtn} onPress={tryBiometric}>
            <Fingerprint size={22} color={colors.primary} />
            <Text variant="body" color={colors.primary}>
              {t.lock.useBiometric}
            </Text>
          </Pressable>
        ) : (
          <View style={styles.bioPlaceholder} />
        )}
      </SafeAreaView>
    </View>
  );
}

const styles = StyleSheet.create({
  overlay: {
    ...StyleSheet.absoluteFill,
    backgroundColor: colors.background,
    zIndex: 2000,
  },
  safe: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: spacing.xxxl,
  },
  header: {
    alignItems: 'center',
    gap: spacing.sm,
    marginTop: spacing.xxxl,
  },
  iconCircle: {
    width: 72,
    height: 72,
    borderRadius: radius.pill,
    backgroundColor: colors.primarySoft,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: spacing.sm,
  },
  bioBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    padding: spacing.md,
  },
  bioPlaceholder: {
    height: 40,
  },
});
