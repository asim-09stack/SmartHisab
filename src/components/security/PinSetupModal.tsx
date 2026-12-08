import { useEffect, useState } from 'react';
import { Modal, StyleSheet, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Button, Text } from '@/components/ui';
import { PinPad } from './PinPad';
import { colors, spacing } from '@/theme';
import { setPin } from '@/services/security';
import { useTranslation } from '@/hooks/useTranslation';
import { useToast } from '@/store/useToast';
import { haptics } from '@/utils/haptics';
import { logError } from '@/utils/errors';

interface Props {
  visible: boolean;
  onComplete: () => void;
  onCancel: () => void;
}

export function PinSetupModal({ visible, onComplete, onCancel }: Props) {
  const { t } = useTranslation();
  const showToast = useToast((s) => s.show);
  const [step, setStep] = useState<'enter' | 'confirm'>('enter');
  const [first, setFirst] = useState('');
  const [second, setSecond] = useState('');
  const [error, setError] = useState(false);

  useEffect(() => {
    if (!visible) {
      setStep('enter');
      setFirst('');
      setSecond('');
      setError(false);
    }
  }, [visible]);

  useEffect(() => {
    if (step === 'enter' && first.length === 4) {
      setStep('confirm');
    }
  }, [first, step]);

  useEffect(() => {
    if (step !== 'confirm' || second.length !== 4) return;
    if (second !== first) {
      haptics.error();
      setError(true);
      setSecond('');
      return;
    }
    (async () => {
      try {
        await setPin(first);
        haptics.success();
        onComplete();
      } catch (err) {
        logError('pin:set', err);
        haptics.error();
        showToast(t.common.saveFailed, 'error');
        onCancel();
      }
    })();
  }, [second, first, step, onComplete, onCancel, showToast, t]);

  return (
    <Modal visible={visible} animationType="slide" presentationStyle="fullScreen">
      <SafeAreaView style={styles.safe}>
        <View style={styles.header}>
          <Text variant="title" center>
            {step === 'enter' ? t.lock.setTitle : t.lock.confirmTitle}
          </Text>
          {error ? (
            <Text variant="bodyRegular" color={colors.negative} center>
              {t.lock.mismatch}
            </Text>
          ) : null}
        </View>
        <PinPad
          value={step === 'enter' ? first : second}
          onChange={(v) => {
            setError(false);
            if (step === 'enter') setFirst(v);
            else setSecond(v);
          }}
        />
        <Button label={t.common.cancel} variant="ghost" onPress={onCancel} />
      </SafeAreaView>
    </Modal>
  );
}

const styles = StyleSheet.create({
  safe: {
    flex: 1,
    backgroundColor: colors.background,
    justifyContent: 'space-between',
    padding: spacing.lg,
    paddingVertical: spacing.xxxl,
  },
  header: {
    gap: spacing.sm,
    marginTop: spacing.xxxl,
  },
});
