import { useEffect, useMemo, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import {
  AmountInput,
  Button,
  CategoryIcon,
  DateField,
  Screen,
  ScreenHeader,
  SegmentedControl,
  SelectField,
  TextField,
  type SheetOption,
} from '@/components/ui';
import { colors, spacing } from '@/theme';
import type { PaymentMethod, TransactionType } from '@/types';
import { PAYMENT_METHODS } from '@/constants/transactions';
import { paisaToRupees, parseAmountToPaisa } from '@/utils/currency';
import { categoriesRepo, customersRepo, transactionsRepo } from '@/database/repositories';
import { useQuery } from '@/hooks/useQuery';
import { useTranslation } from '@/hooks/useTranslation';
import { useAppStore } from '@/store/useAppStore';
import { useToast } from '@/store/useToast';
import { haptics } from '@/utils/haptics';
import { logError } from '@/utils/errors';

type FormType = Extract<TransactionType, 'income' | 'expense' | 'credit'>;

export default function AddTransaction() {
  const router = useRouter();
  const { t } = useTranslation();
  const params = useLocalSearchParams<{
    type?: string;
    id?: string;
    customerId?: string;
  }>();
  const bumpData = useAppStore((s) => s.bumpData);
  const showToast = useToast((s) => s.show);

  const editingId = typeof params.id === 'string' ? params.id : undefined;

  const [type, setType] = useState<FormType>(
    params.type === 'expense' || params.type === 'credit'
      ? params.type
      : 'income',
  );
  const [amount, setAmount] = useState('');
  const [categoryId, setCategoryId] = useState<string | null>(null);
  const [customerId, setCustomerId] = useState<string | null>(
    typeof params.customerId === 'string' ? params.customerId : null,
  );
  const [description, setDescription] = useState('');
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>('cash');
  const [notes, setNotes] = useState('');
  const [date, setDate] = useState(Date.now());
  const [seeded, setSeeded] = useState(!editingId);
  const [submitting, setSubmitting] = useState(false);
  const [errors, setErrors] = useState<{ amount?: string; category?: string; customer?: string }>({});

  const categoryType = type === 'credit' ? 'expense' : type;
  const categories = useQuery(
    () => categoriesRepo.listCategories(type === 'credit' ? undefined : categoryType),
    [type],
  );
  const customers = useQuery(() => customersRepo.listCustomers('all'));
  const existing = useQuery(
    () => (editingId ? transactionsRepo.getTransactionById(editingId) : Promise.resolve(null)),
    [editingId],
  );

  // Seed form from the existing transaction once when editing.
  useEffect(() => {
    if (seeded || !existing.data) return;
    const tx = existing.data;
    if (tx.type === 'income' || tx.type === 'expense' || tx.type === 'credit') {
      setType(tx.type);
    }
    setAmount(String(paisaToRupees(tx.amount)));
    setCategoryId(tx.categoryId);
    setCustomerId(tx.customerId);
    setDescription(tx.description);
    setPaymentMethod(tx.paymentMethod);
    setNotes(tx.notes ?? '');
    setDate(tx.transactionDate);
    setSeeded(true);
  }, [existing.data, seeded]);

  const categoryOptions: SheetOption<string>[] = useMemo(
    () =>
      (categories.data ?? []).map((c) => ({
        value: c.id,
        label: c.name,
        left: <CategoryIcon name={c.icon} color={c.color} size={20} />,
      })),
    [categories.data],
  );

  const customerOptions: SheetOption<string>[] = useMemo(
    () =>
      (customers.data ?? []).map((c) => ({
        value: c.id,
        label: c.name,
        subtitle: c.phone ?? undefined,
      })),
    [customers.data],
  );

  const paymentOptions: SheetOption<PaymentMethod>[] = PAYMENT_METHODS.map((m) => ({
    value: m,
    label: t.paymentMethod[m],
  }));

  const title =
    type === 'income'
      ? t.transaction.addIncome
      : type === 'expense'
        ? t.transaction.addExpense
        : t.transaction.addCredit;

  const handleSave = async () => {
    const paisa = parseAmountToPaisa(amount);
    const nextErrors: typeof errors = {};
    if (!paisa || paisa <= 0) nextErrors.amount = t.transaction.amountError;
    if (type !== 'credit' && !categoryId) nextErrors.category = t.common.required;
    if (type === 'credit' && !customerId) nextErrors.customer = t.transaction.customerRequired;
    setErrors(nextErrors);
    if (Object.keys(nextErrors).length > 0) {
      haptics.error();
      return;
    }

    setSubmitting(true);
    try {
      const payload = {
        type: type as TransactionType,
        amount: paisa as number,
        categoryId: type === 'credit' ? null : categoryId,
        customerId,
        description: description.trim(),
        paymentMethod,
        notes: notes.trim() || null,
        transactionDate: date,
      };
      if (editingId) {
        await transactionsRepo.updateTransaction(editingId, payload);
        showToast(t.transaction.updated);
      } else {
        await transactionsRepo.createTransaction(payload);
        showToast(t.transaction.saved);
      }
      bumpData();
      haptics.success();
      router.back();
    } catch (err) {
      logError('transaction:save', err);
      haptics.error();
      showToast(t.common.saveFailed, 'error');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Screen padded={false} keyboardAvoiding edges={['top']}>
      <ScreenHeader title={editingId ? t.transaction.editTitle : title} modal />
      <Screen scroll contentStyle={styles.content} edges={[]}>
        {!editingId && (
          <SegmentedControl<FormType>
            options={[
              { value: 'income', label: t.transaction.income },
              { value: 'expense', label: t.transaction.expense },
              { value: 'credit', label: t.transaction.credit },
            ]}
            value={type}
            onChange={(next) => {
              setType(next);
              setCategoryId(null);
            }}
          />
        )}

        <View style={styles.amountBlock}>
          <AmountInput value={amount} onChangeText={setAmount} error={errors.amount} />
        </View>

        {type !== 'credit' && (
          <SelectField
            label={t.transaction.category}
            placeholder={t.transaction.selectCategory}
            sheetTitle={t.transaction.selectCategory}
            value={categoryId}
            options={categoryOptions}
            onChange={(v) => {
              setCategoryId(v);
              setErrors((e) => ({ ...e, category: undefined }));
            }}
            error={errors.category}
          />
        )}

        <SelectField
          label={t.transaction.customer}
          placeholder={type === 'credit' ? t.transaction.selectCustomer : t.transaction.noCustomer}
          sheetTitle={t.transaction.selectCustomer}
          value={customerId}
          options={customerOptions}
          onChange={(v) => {
            setCustomerId(v);
            setErrors((e) => ({ ...e, customer: undefined }));
          }}
          searchable
          optional={type !== 'credit'}
          error={errors.customer}
          footer={
            <Button
              label={t.customers.add}
              variant="neutral"
              onPress={() => router.push('/customers/add')}
            />
          }
        />

        <TextField
          label={t.transaction.description}
          value={description}
          onChangeText={setDescription}
          placeholder={t.transaction.descriptionPlaceholder}
          optional
        />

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
          label={t.common.save}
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
  amountBlock: {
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
