import { Alert, StyleSheet, View } from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { Pencil, Trash2 } from 'lucide-react-native';
import {
  AmountText,
  Badge,
  Button,
  Card,
  Divider,
  Screen,
  ScreenHeader,
  Text,
} from '@/components/ui';
import { colors, spacing } from '@/theme';
import type { TransactionType } from '@/types';
import { formatDateTime } from '@/utils/date';
import { transactionsRepo } from '@/database/repositories';
import { useQuery } from '@/hooks/useQuery';
import { useTranslation } from '@/hooks/useTranslation';
import { useAppStore } from '@/store/useAppStore';
import { useToast } from '@/store/useToast';
import { haptics } from '@/utils/haptics';
import { logError } from '@/utils/errors';

const TONE: Record<TransactionType, 'positive' | 'negative' | 'warning' | 'primary'> = {
  income: 'positive',
  expense: 'negative',
  credit: 'warning',
  payment: 'primary',
};

export default function TransactionDetail() {
  const router = useRouter();
  const { t } = useTranslation();
  const { id } = useLocalSearchParams<{ id: string }>();
  const bumpData = useAppStore((s) => s.bumpData);
  const showToast = useToast((s) => s.show);

  const query = useQuery(() => transactionsRepo.getTransactionById(id), [id]);
  const txn = query.data;

  const confirmDelete = () => {
    Alert.alert(t.transaction.deleteConfirmTitle, t.transaction.deleteConfirmMsg, [
      { text: t.common.cancel, style: 'cancel' },
      {
        text: t.common.delete,
        style: 'destructive',
        onPress: async () => {
          try {
            await transactionsRepo.deleteTransaction(id);
            bumpData();
            haptics.success();
            showToast(t.transaction.deleted);
            router.back();
          } catch (err) {
            logError('transaction:delete', err);
            haptics.error();
            showToast(t.common.deleteFailed, 'error');
          }
        },
      },
    ]);
  };

  const onEdit = () => {
    if (!txn) return;
    if (txn.type === 'payment') {
      router.push({ pathname: '/credit/payment', params: { id: txn.id } });
    } else {
      router.push({ pathname: '/transactions/add', params: { id: txn.id } });
    }
  };

  return (
    <Screen padded={false} edges={['top']}>
      <ScreenHeader title={t.transaction.details} />
      {txn ? (
        <Screen scroll edges={[]} contentStyle={styles.content}>
          <View style={styles.amountBlock}>
            <Badge label={t.transaction[txn.type]} tone={TONE[txn.type]} />
            <AmountText amount={txn.amount} type={txn.type} variant="amount" />
          </View>

          <Card padded>
            <DetailRow label={t.transaction.description} value={txn.description || '—'} />
            <Divider />
            <DetailRow label={t.transaction.category} value={txn.categoryName ?? '—'} />
            <Divider />
            <DetailRow label={t.transaction.paymentMethod} value={t.paymentMethod[txn.paymentMethod]} />
            <Divider />
            <DetailRow label={t.transaction.customer} value={txn.customerName ?? '—'} />
            <Divider />
            <DetailRow label={t.transaction.date} value={formatDateTime(txn.transactionDate)} />
            {txn.notes ? (
              <>
                <Divider />
                <DetailRow label={t.transaction.notes} value={txn.notes} />
              </>
            ) : null}
          </Card>

          <View style={styles.actions}>
            <Button
              label={t.common.edit}
              variant="neutral"
              leftIcon={<Pencil size={18} color={colors.text} />}
              onPress={onEdit}
              style={styles.flex}
            />
            <Button
              label={t.common.delete}
              variant="danger"
              leftIcon={<Trash2 size={18} color={colors.negative} />}
              onPress={confirmDelete}
              style={styles.flex}
            />
          </View>
        </Screen>
      ) : (
        <View style={styles.empty}>
          <Text variant="bodyRegular" color={colors.textSecondary}>
            {query.loading ? '' : t.common.noResults}
          </Text>
        </View>
      )}
    </Screen>
  );
}

function DetailRow({ label, value }: { label: string; value: string }) {
  return (
    <View style={styles.detailRow}>
      <Text variant="bodyRegular" color={colors.textSecondary}>
        {label}
      </Text>
      <Text variant="body" style={styles.detailValue}>
        {value}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  content: {
    gap: spacing.lg,
    paddingTop: spacing.lg,
  },
  amountBlock: {
    alignItems: 'center',
    gap: spacing.sm,
    paddingVertical: spacing.lg,
  },
  detailRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    gap: spacing.lg,
    paddingVertical: spacing.md,
  },
  detailValue: {
    flex: 1,
    textAlign: 'right',
  },
  actions: {
    flexDirection: 'row',
    gap: spacing.md,
  },
  flex: { flex: 1 },
  empty: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
