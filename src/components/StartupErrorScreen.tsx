import { useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { TriangleAlert } from 'lucide-react-native';
import { Button, Text } from '@/components/ui';
import { colors, radius, spacing } from '@/theme';
import { useTranslation } from '@/hooks/useTranslation';

/**
 * Shown when the database could not be opened or migrated. Without this the
 * root layout renders nothing and the app looks permanently frozen on a blank
 * screen, with no way for the user to even know something went wrong.
 */
export function StartupErrorScreen({
  message,
  onRetry,
}: {
  message?: string;
  onRetry: () => Promise<void> | void;
}) {
  const { t } = useTranslation();
  const [retrying, setRetrying] = useState(false);

  const retry = async () => {
    setRetrying(true);
    try {
      await onRetry();
    } finally {
      setRetrying(false);
    }
  };

  return (
    <SafeAreaView style={styles.safe}>
      <View style={styles.content}>
        <View style={styles.iconCircle}>
          <TriangleAlert size={30} color={colors.negative} />
        </View>
        <Text variant="title" center>
          {t.startup.failedTitle}
        </Text>
        <Text variant="bodyRegular" color={colors.textSecondary} center>
          {t.startup.failedBody}
        </Text>
        {message ? (
          <Text variant="caption" color={colors.textSecondary} center>
            {message}
          </Text>
        ) : null}
        <Button label={t.common.retry} onPress={retry} loading={retrying} />
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: {
    flex: 1,
    backgroundColor: colors.background,
  },
  content: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.md,
    padding: spacing.xl,
  },
  iconCircle: {
    width: 72,
    height: 72,
    borderRadius: radius.pill,
    backgroundColor: colors.card,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: spacing.sm,
  },
});
