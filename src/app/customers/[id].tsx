import { useMemo, useState } from 'react';
import { Alert, Pressable, StyleSheet, View } from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import {
  Banknote,
  Bell,
  HandCoins,
  MessageSquare,
  Pencil,
  Phone,
  Trash2,
} from 'lucide-react-native';
import {
  Button,
  Card,
  Divider,
  EmptyState,
  Screen,
  ScreenHeader,
  Text,
} from '@/components/ui';
import { ReminderSheet } from '@/components/customers/ReminderSheet';
import { colors, radius, spacing } from '@/theme';
import type { LedgerEntry } from '@/types';
import { formatNPR } from '@/utils/currency';
import { formatDate } from '@/utils/date';
import { openPhone, openSms } from '@/utils/share';
import { customersRepo, transactionsRepo } from '@/database/repositories';
import { useQuery } from '@/hooks/useQuery';
import { useTranslation } from '@/hooks/useTranslation';
import { useAppStore } from '@/store/useAppStore';
import { useToast } from '@/store/useToast';
import { haptics } from '@/utils/haptics';
import { logError } from '@/utils/errors';

export default function CustomerDetail() {
  const router = useRouter();
  const { t, format } = useTranslation();
  const { id } = useLocalSearchParams<{ id: string }>();
  const bumpData = useAppStore((s) => s.bumpData);
  const showToast = useToast((s) => s.show);
  const [reminderOpen, setReminderOpen] = useState(false);

  const customer = useQuery(() => customersRepo.getCustomerWithBalance(id), [id]);
  const ledger = useQuery(() => transactionsRepo.getCustomerLedger(id), [id]);

  const totals = useMemo(() => {
    const entries = ledger.data ?? [];
    return entries.reduce(
      (acc, e) => ({
        credit: acc.credit + e.credit,
        payment: acc.payment + e.payment,
      }),
      { credit: 0, payment: 0 },
    );
  }, [ledger.data]);

  const c = customer.data;
  const entries = [...(ledger.data ?? [])].reverse();

  const confirmDelete = async () => {
    let message = format(t.customers.deleteConfirmMsg, { ledger: 0 });
    try {
      const preview = await customersRepo.previewDeleteCustomer(id);
      message = format(t.customers.deleteConfirmMsg, {
        ledger: preview.ledgerEntries,
      });
      if (preview.keptTransactions > 0) {
        message += `\n\n${format(t.customers.deleteConfirmKept, {
          kept: preview.keptTransactions,
        })}`;
      }
    } catch (err) {
      // Fall back to the generic wording rather than blocking the delete.
      logError('customer:deletePreview', err);
    }

    Alert.alert(t.customers.deleteConfirmTitle, message, [
      { text: t.common.cancel, style: 'cancel' },
      {
        text: t.common.delete,
        style: 'destructive',
        onPress: async () => {
          try {
            await customersRepo.deleteCustomer(id);
            bumpData();
            haptics.success();
            showToast(t.customers.deleted);
            router.back();
          } catch (err) {
            logError('customer:delete', err);
            haptics.error();
            showToast(t.common.deleteFailed, 'error');
          }
        },
      },
    ]);
  };

  if (!c) {
    return (
      <Screen padded={false} edges={['top']}>
        <ScreenHeader title="" />
        <View style={styles.centered}>
          <Text variant="bodyRegular" color={colors.textSecondary}>
            {customer.loading ? '' : t.common.noResults}
          </Text>
        </View>
      </Screen>
    );
  }

  return (
    <Screen padded={false} edges={['top']}>
      <ScreenHeader
        title={c.name}
        subtitle={c.phone ?? undefined}
        right={
          <Pressable
            onPress={() => router.push({ pathname: '/customers/add', params: { id } })}
            hitSlop={8}
          >
            <Pencil size={20} color={colors.text} />
          </Pressable>
        }
      />
      <Screen scroll edges={[]} contentStyle={styles.content}>
        {/* Balance */}
        <Card>
          <Text variant="caption" color={colors.textSecondary} center>
            {t.customers.outstanding}
          </Text>
          <Text
            variant="amount"
            center
            color={c.outstanding > 0 ? colors.warning : colors.positive}
            style={styles.balance}
          >
            {formatNPR(c.outstanding > 0 ? c.outstanding : 0)}
          </Text>
          <View style={styles.totalsRow}>
            <View style={styles.totalItem}>
              <Text variant="caption" color={colors.textSecondary}>
                {t.customers.totalCredit}
              </Text>
              <Text variant="amountSmall" color={colors.warning}>
                {formatNPR(totals.credit)}
              </Text>
            </View>
            <View style={styles.totalDivider} />
            <View style={styles.totalItem}>
              <Text variant="caption" color={colors.textSecondary}>
                {t.customers.totalPayments}
              </Text>
              <Text variant="amountSmall" color={colors.positive}>
                {formatNPR(totals.payment)}
              </Text>
            </View>
          </View>
        </Card>

        {/* Contact actions */}
        <View style={styles.contactRow}>
          <ContactButton
            icon={<Phone size={20} color={colors.primary} />}
            label={t.customers.call}
            disabled={!c.phone}
            onPress={() => c.phone && openPhone(c.phone)}
          />
          <ContactButton
            icon={<MessageSquare size={20} color={colors.primary} />}
            label={t.customers.message}
            disabled={!c.phone}
            onPress={() => c.phone && openSms(c.phone)}
          />
          <ContactButton
            icon={<Bell size={20} color={colors.primary} />}
            label={t.customers.reminder}
            disabled={c.outstanding <= 0}
            onPress={() => setReminderOpen(true)}
          />
        </View>

        {/* Primary actions */}
        <View style={styles.actions}>
          <Button
            label={t.customers.addUdhar}
            variant="secondary"
            leftIcon={<HandCoins size={18} color={colors.primary} />}
            onPress={() =>
              router.push({
                pathname: '/transactions/add',
                params: { type: 'credit', customerId: id },
              })
            }
            style={styles.flex}
          />
          <Button
            label={t.customers.receivePayment}
            leftIcon={<Banknote size={18} color={colors.textInverse} />}
            onPress={() =>
              router.push({ pathname: '/credit/payment', params: { customerId: id } })
            }
            style={styles.flex}
          />
        </View>

        {/* Ledger */}
        <View style={styles.section}>
          <Text variant="heading" style={styles.sectionTitle}>
            {t.customers.ledger}
          </Text>
          {entries.length === 0 ? (
            <Card>
              <EmptyState
                icon={<HandCoins size={26} color={colors.primary} />}
                title={t.ledger.empty}
              />
            </Card>
          ) : (
            <Card padded>
              {entries.map((entry, index) => (
                <View key={entry.id}>
                  {index > 0 ? <Divider /> : null}
                  <LedgerRow entry={entry} />
                </View>
              ))}
            </Card>
          )}
        </View>

        <Button
          label={t.common.delete}
          variant="danger"
          leftIcon={<Trash2 size={18} color={colors.negative} />}
          onPress={confirmDelete}
        />
      </Screen>

      <ReminderSheet
        visible={reminderOpen}
        onClose={() => setReminderOpen(false)}
        name={c.name}
        phone={c.phone}
        outstanding={c.outstanding}
      />
    </Screen>
  );
}

function LedgerRow({ entry }: { entry: LedgerEntry }) {
  const { t } = useTranslation();
  const isCredit = entry.credit > 0;
  return (
    <View style={styles.ledgerRow}>
      <View style={styles.flex}>
        <Text variant="body" numberOfLines={1}>
          {entry.description || (isCredit ? t.ledger.credit : t.ledger.payment)}
        </Text>
        <Text variant="caption" color={colors.textSecondary}>
          {formatDate(entry.transactionDate)}
        </Text>
      </View>
      <View style={styles.ledgerAmounts}>
        <Text
          variant="amountSmall"
          color={isCredit ? colors.warning : colors.positive}
        >
          {isCredit ? '+' : '-'}
          {formatNPR(isCredit ? entry.credit : entry.payment)}
        </Text>
        <Text variant="caption" color={colors.textSecondary}>
          {t.ledger.balance}: {formatNPR(entry.runningBalance)}
        </Text>
      </View>
    </View>
  );
}

function ContactButton({
  icon,
  label,
  onPress,
  disabled,
}: {
  icon: React.ReactNode;
  label: string;
  onPress: () => void;
  disabled?: boolean;
}) {
  return (
    <Pressable
      onPress={() => {
        if (disabled) return;
        haptics.light();
        onPress();
      }}
      style={[styles.contactBtn, disabled && styles.contactDisabled]}
    >
      {icon}
      <Text variant="caption" color={colors.primary} style={styles.contactLabel}>
        {label}
      </Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  content: {
    gap: spacing.lg,
    paddingTop: spacing.lg,
  },
  balance: {
    marginTop: spacing.xs,
    marginBottom: spacing.lg,
  },
  totalsRow: {
    flexDirection: 'row',
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: colors.border,
    paddingTop: spacing.lg,
  },
  totalItem: {
    flex: 1,
    alignItems: 'center',
    gap: spacing.xs,
  },
  totalDivider: {
    width: StyleSheet.hairlineWidth,
    backgroundColor: colors.border,
  },
  contactRow: {
    flexDirection: 'row',
    gap: spacing.md,
  },
  contactBtn: {
    flex: 1,
    alignItems: 'center',
    gap: spacing.xs,
    backgroundColor: colors.card,
    borderRadius: radius.md,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: colors.border,
    paddingVertical: spacing.md,
  },
  contactDisabled: {
    opacity: 0.4,
  },
  contactLabel: {
    fontWeight: '600',
  },
  actions: {
    flexDirection: 'row',
    gap: spacing.md,
  },
  flex: { flex: 1 },
  section: {
    gap: spacing.sm,
  },
  sectionTitle: {},
  ledgerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    paddingVertical: spacing.md,
  },
  ledgerAmounts: {
    alignItems: 'flex-end',
    gap: 2,
  },
  centered: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
