import { useState } from 'react';
import { Modal, StyleSheet, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Button, Text, TextField } from '@/components/ui';
import { colors, spacing } from '@/theme';
import { MIN_PASSWORD_LENGTH } from '@/services/backup';
import { useTranslation } from '@/hooks/useTranslation';

export type BackupPasswordMode = 'create' | 'restore';

interface Props {
  visible: boolean;
  mode: BackupPasswordMode;
  busy?: boolean;
  /** Set by the caller when the password was rejected by the backup file. */
  serverError?: string;
  onSubmit: (password: string) => void;
  onCancel: () => void;
}

/**
 * Collects the backup password — twice when creating one, since there is no way
 * to recover it if the user mistypes and only finds out months later when they
 * actually need the backup.
 *
 * Holds no cleanup effect on purpose: the caller remounts it with a `key` each
 * time it opens, so the fields start empty without a render-phase setState.
 */
export function BackupPasswordModal({
  visible,
  mode,
  busy = false,
  serverError,
  onSubmit,
  onCancel,
}: Props) {
  const { t } = useTranslation();
  const [password, setPassword] = useState('');
  const [confirm, setConfirm] = useState('');
  const [error, setError] = useState<string>();

  const submit = () => {
    if (password.length < MIN_PASSWORD_LENGTH) {
      setError(t.settings.backupPasswordShort);
      return;
    }
    if (mode === 'create' && password !== confirm) {
      setError(t.settings.backupPasswordMismatch);
      return;
    }
    setError(undefined);
    onSubmit(password);
  };

  return (
    <Modal visible={visible} animationType="slide" presentationStyle="pageSheet">
      <SafeAreaView style={styles.safe}>
        <View style={styles.content}>
          <View style={styles.header}>
            <Text variant="title">
              {mode === 'create'
                ? t.settings.backupPasswordTitle
                : t.settings.restorePasswordTitle}
            </Text>
            <Text variant="bodyRegular" color={colors.textSecondary}>
              {mode === 'create'
                ? t.settings.backupPasswordHint
                : t.settings.restorePasswordHint}
            </Text>
          </View>

          <TextField
            label={t.settings.backupPassword}
            value={password}
            onChangeText={(v) => {
              setPassword(v);
              setError(undefined);
            }}
            secureTextEntry
            autoCapitalize="none"
            autoFocus
            error={error ?? serverError}
          />

          {mode === 'create' ? (
            <TextField
              label={t.settings.backupPasswordConfirm}
              value={confirm}
              onChangeText={(v) => {
                setConfirm(v);
                setError(undefined);
              }}
              secureTextEntry
              autoCapitalize="none"
            />
          ) : null}

          <View style={styles.actions}>
            <Button
              label={t.common.cancel}
              variant="neutral"
              onPress={onCancel}
              style={styles.flex}
            />
            <Button
              label={mode === 'create' ? t.common.save : t.common.confirm}
              onPress={submit}
              loading={busy}
              style={styles.flex}
            />
          </View>
        </View>
      </SafeAreaView>
    </Modal>
  );
}

const styles = StyleSheet.create({
  safe: {
    flex: 1,
    backgroundColor: colors.background,
  },
  content: {
    flex: 1,
    gap: spacing.lg,
    padding: spacing.lg,
  },
  header: {
    gap: spacing.xs,
    marginTop: spacing.lg,
  },
  actions: {
    flexDirection: 'row',
    gap: spacing.md,
    marginTop: spacing.sm,
  },
  flex: { flex: 1 },
});
