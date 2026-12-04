import { Pressable, StyleSheet, View } from 'react-native';
import { Text } from '@/components/ui';
import { colors, radius, spacing } from '@/theme';
import type { CustomerWithBalance } from '@/types';
import { formatNPR } from '@/utils/currency';
import { formatRelative } from '@/utils/date';
import { useTranslation } from '@/hooks/useTranslation';
import { haptics } from '@/utils/haptics';

interface Props {
  customer: CustomerWithBalance;
  onPress: () => void;
}

export function CustomerRow({ customer, onPress }: Props) {
  const { t } = useTranslation();
  const initial = customer.name.trim().charAt(0).toUpperCase() || '?';
  const owes = customer.outstanding > 0;

  return (
    <Pressable
      onPress={() => {
        haptics.light();
        onPress();
      }}
      style={({ pressed }) => [styles.row, pressed && styles.pressed]}
    >
      <View style={styles.avatar}>
        <Text variant="heading" color={colors.primary}>
          {initial}
        </Text>
      </View>
      <View style={styles.textWrap}>
        <Text variant="body" numberOfLines={1}>
          {customer.name}
        </Text>
        <Text variant="caption" color={colors.textSecondary} numberOfLines={1}>
          {customer.lastTransactionDate
            ? formatRelative(customer.lastTransactionDate)
            : (customer.phone ?? '')}
        </Text>
      </View>
      <View style={styles.amountWrap}>
        {owes ? (
          <>
            <Text variant="amountSmall" color={colors.warning}>
              {formatNPR(customer.outstanding)}
            </Text>
            <Text variant="small" color={colors.textSecondary}>
              {t.customers.outstanding.toUpperCase()}
            </Text>
          </>
        ) : (
          <Text variant="caption" color={colors.textSecondary}>
            {t.customers.noBalance}
          </Text>
        )}
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    paddingVertical: spacing.md,
  },
  pressed: { opacity: 0.6 },
  avatar: {
    width: 44,
    height: 44,
    borderRadius: radius.pill,
    backgroundColor: colors.primarySoft,
    alignItems: 'center',
    justifyContent: 'center',
  },
  textWrap: {
    flex: 1,
    gap: 2,
  },
  amountWrap: {
    alignItems: 'flex-end',
    gap: 2,
  },
});
