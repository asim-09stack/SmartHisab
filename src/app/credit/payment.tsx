import { useEffect, useMemo, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import {
  AmountInput,
  Button,
  Card,
  DateField,
  Divider,
  Screen,
  ScreenHeader,
  SelectField,
  Text,
  TextField,
  type SheetOption,
} from '@/components/ui';
import { colors, spacing } from '@/theme';
import type { PaymentMethod } from '@/types';
import { PAYMENT_METHODS } from '@/constants/transactions';
import { formatNPR, paisaToRupees, parseAmountToPaisa } from '@/utils/currency';
import { customersRepo, transactionsRepo } from '@/database/repositories';
import { useQuery } from '@/hooks/useQuery';
import { useTranslation } from '@/hooks/useTranslation';
import { useAppStore } from '@/store/useAppStore';
import { useToast } from '@/store/useToast';
import { haptics } from '@/utils/haptics';
import { logError } from '@/utils/errors';

export default function ReceivePayment() {
  const router = useRouter();
  const { t } = useTranslation();
  const params = useLocalSearchParams<{ customerId?: string; id?: string }>();
  const editingId = typeof params.id === 'string' ? params.id : undefined;
  const bumpData = useAppStore((s) => s.bumpData);
  const showToast = useToast((s) => s.show);

  const [customerId, setCustomerId] = useState<string | null>(
    typeof params.customerId === 'string' ? params.customerId : null,
  );
  const [amount, setAmount] = useState('');
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>('cash');
  const [notes, setNotes] = useState('');
  const [date, setDate] = useState(() => Date.now());
  const [originalAmount, setOriginalAmount] = useState(0);
  const [seeded, setSeeded] = useState(!editingId);
  const [submitting, setSubmitting] = useState(false);
  const [errors, setErrors] = useState<{ amount?: string; customer?: string }>({});

  const customers = useQuery(() => customersRepo.listCustomers('all'));
  const selected = useQuery(
    () => (customerId ? customersRepo.getCustomerWithBalance(customerId) : Promise.resolve(null)),
    [customerId],
  );
  const existing = useQuery(
    () => (editingId ? transactionsRepo.getTransactionById(editingId) : Promise.resolve(null)),
    [editingId],
  );

  useEffect(() => {
    if (seeded || !existing.data) return;
    const tx = existing.data;
    setCustomerId(tx.customerId);
    setAmount(String(paisaToRupees(tx.amount)));
    setPaymentMethod(tx.paymentMethod);
    setNotes(tx.notes ?? '');
    setDate(tx.transactionDate);
    setOriginalAmount(tx.amount);
    setSeeded(true);
  }, [existing.data, seeded]);

  const customerOptions: SheetOption<string>[] = useMemo(
    () =>
      (customers.data ?? []).map((c) => ({
        value: c.id,
        label: c.name,
        subtitle:
          c.outstanding > 0 ? `${t.customers.outstanding}: ${formatNPR(c.outstanding)}` : undefined,
      })),
    [customers.data, t],
  );

  const outstanding = selected.data?.outstanding ?? 0;
  // When editing, the current outstanding already excludes this payment.
  const effectiveOutstanding = outstanding + originalAmount;
  const enteredPaisa = parseAmountToPaisa(amount) ?? 0;
  const newOutstanding = Math.max(effectiveOutstanding - enteredPaisa, 0);

  const paymentOptions: SheetOption<PaymentMethod>[] = PAYMENT_METHODS.map((m) => ({
    value: m,
    label: t.paymentMethod[m],
  }));

  const handleSave = async () => {
    const paisa = parseAmountToPaisa(amount);
    const nextErrors: typeof errors = {};
    if (!customerId) nextErrors.customer = t.transaction.customerRequired;
    if (!paisa || paisa <= 0) nextErrors.amount = t.transaction.amountError;
    else if (paisa > effectiveOutstanding) nextErrors.amount = t.udhar.overpayError;
    setErrors(nextErrors);
    if (Object.keys(nextErrors).length > 0) {
      haptics.error();
      return;
    }

    setSubmitting(true);
    try {
      const payload = {
        type: 'payment' as const,
        amount: paisa as number,
        categoryId: null,
        customerId,
        description: '',
        paymentMethod,
        notes: notes.trim() || null,
        transactionDate: date,
      };
      if (editingId) {
        await transactionsRepo.updateTransaction(editingId, payload);
        showToast(t.transaction.updated);
      } else {
        await transactionsRepo.createTransaction(payload);
        showToast(t.udhar.paymentSaved);
      }
      bumpData();
      haptics.success();
      router.back();
    } catch (err) {
      logError('payment:save', err);
      haptics.error();
      showToast(t.common.saveFailed, 'error');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Screen padded={false} keyboardAvoiding edges={['top']}>
      <ScreenHeader title={t.udhar.title} modal />
      <Screen scroll edges={[]} contentStyle={styles.content}>
        <SelectField
          label={t.transaction.customer}
          placeholder={t.transaction.selectCustomer}
          sheetTitle={t.transaction.selectCustomer}
          value={customerId}
          options={customerOptions}
          onChange={(v) => {
            setCustomerId(v);
            setErrors((e) => ({ ...e, customer: undefined }));
          }}
          searchable
          error={errors.customer}
        />

        {customerId ? (
          <Card>
            <View style={styles.summaryRow}>
              <Text variant="bodyRegular" color={colors.textSecondary}>
                {t.udhar.outstandingAmount}
              </Text>
              <Text variant="amountSmall" color={colors.warning}>
                {formatNPR(effectiveOutstanding)}
              </Text>
            </View>
            <Divider />
            <View style={styles.summaryRow}>
              <Text variant="bodyRegular" color={colors.textSecondary}>
                {t.udhar.newOutstanding}
              </Text>
              <Text variant="amountSmall" color={colors.positive}>
                {formatNPR(newOutstanding)}
              </Text>
            </View>
          </Card>
        ) : null}

        <View style={styles.amountBlock}>
          <Text variant="caption" color={colors.textSecondary} center>
            {t.udhar.paymentAmount}
          </Text>
          <AmountInput
            value={amount}
            onChangeText={(v) => {
              setAmount(v);
              setErrors((e) => ({ ...e, amount: undefined }));
            }}
            error={errors.amount}
            autoFocus={!!customerId}
          />
        </View>

        <SelectField
          label={t.transaction.paymentMethod}
          placeholder={t.paymentMethod.cash}
          sheetTitle={t.transaction.paymentMethod}
          value={paymentMethod}
          options={paymentOptions}
          onChange={setPaymentMethod}
        />

        <DateField label={t.transaction.date} value={date} onChange={setDate} />

        <TextField
          label={t.transaction.notes}
          value={notes}
          onChangeText={setNotes}
          placeholder={t.transaction.notesPlaceholder}
          multiline
          optional
        />

        <Button
          label={t.udhar.recordPayment}
          onPress={handleSave}
          loading={submitting}
          style={styles.saveBtn}
        />
      </Screen>
    </Screen>
  );
}

const styles = StyleSheet.create({
  content: {
    gap: spacing.lg,
    paddingTop: spacing.lg,
  },
  summaryRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: spacing.sm,
  },
  amountBlock: {
    gap: spacing.sm,
    paddingVertical: spacing.lg,
    borderRadius: 16,
    backgroundColor: colors.card,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: colors.border,
  },
  saveBtn: {
    marginTop: spacing.sm,
  },
});
