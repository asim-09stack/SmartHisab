import { Pressable, StyleSheet, View } from 'react-native';
import {
  ArrowDownLeft,
  ArrowUpRight,
  Banknote,
  HandCoins,
} from 'lucide-react-native';
import { AmountText, CategoryIcon, IconCircle, Text } from '@/components/ui';
import { colors, spacing } from '@/theme';
import type { TransactionType, TransactionWithRelations } from '@/types';
import { formatRelative } from '@/utils/date';
import { useTranslation } from '@/hooks/useTranslation';
import { haptics } from '@/utils/haptics';

interface Props {
  txn: TransactionWithRelations;
  onPress?: () => void;
}

const TYPE_COLOR: Record<TransactionType, string> = {
  income: colors.positive,
  expense: colors.negative,
  credit: colors.warning,
  payment: colors.positive,
};

function TypeIcon({ type, color }: { type: TransactionType; color: string }) {
  switch (type) {
    case 'income':
      return <ArrowUpRight size={20} color={color} />;
    case 'expense':
      return <ArrowDownLeft size={20} color={color} />;
    case 'credit':
      return <HandCoins size={20} color={color} />;
    case 'payment':
      return <Banknote size={20} color={color} />;
  }
}

export function TransactionRow({ txn, onPress }: Props) {
  const { t } = useTranslation();
  const typeLabel = t.transaction[txn.type];
  const title = txn.description.trim() || txn.categoryName || typeLabel;
  const iconColor = txn.categoryColor ?? TYPE_COLOR[txn.type];

  const subtitleParts = [txn.categoryName ?? typeLabel];
  if (txn.customerName) subtitleParts.push(txn.customerName);
  subtitleParts.push(formatRelative(txn.transactionDate));

  return (
    <Pressable
      onPress={() => {
        if (!onPress) return;
        haptics.light();
        onPress();
      }}
      style={({ pressed }) => [styles.row, pressed && styles.pressed]}
    >
      <IconCircle color={iconColor}>
        {txn.categoryIcon ? (
          <CategoryIcon name={txn.categoryIcon} color={iconColor} size={20} />
        ) : (
          <TypeIcon type={txn.type} color={iconColor} />
        )}
      </IconCircle>
      <View style={styles.textWrap}>
        <Text variant="body" numberOfLines={1}>
          {title}
        </Text>
        <Text variant="caption" color={colors.textSecondary} numberOfLines={1}>
          {subtitleParts.join('  •  ')}
        </Text>
      </View>
      <AmountText amount={txn.amount} type={txn.type} />
    </Pressable>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    paddingVertical: spacing.sm,
  },
  pressed: {
    opacity: 0.6,
  },
  textWrap: {
    flex: 1,
    gap: 2,
  },
});
