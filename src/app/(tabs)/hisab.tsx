import { useState } from 'react';
import { FlatList, Pressable, StyleSheet, View } from 'react-native';
import { useRouter } from 'expo-router';
import { Plus, ReceiptText } from 'lucide-react-native';
import {
  EmptyState,
  FilterChips,
  SearchBar,
  Screen,
  Text,
} from '@/components/ui';
import { haptics } from '@/utils/haptics';
import { TransactionRow } from '@/components/transactions/TransactionRow';
import { colors, spacing } from '@/theme';
import type { TransactionType } from '@/types';
import { transactionsRepo } from '@/database/repositories';
import { useQuery } from '@/hooks/useQuery';
import { useTranslation } from '@/hooks/useTranslation';

type Filter = 'all' | TransactionType;

export default function HisabScreen() {
  const router = useRouter();
  const { t } = useTranslation();
  const [filter, setFilter] = useState<Filter>('all');
  const [search, setSearch] = useState('');

  const txns = useQuery(
    () =>
      transactionsRepo.listTransactions({
        type: filter === 'all' ? undefined : filter,
        search,
      }),
    [filter, search],
  );

  const data = txns.data ?? [];
  const hasFilters = filter !== 'all' || search.trim() !== '';

  return (
    <Screen padded={false} edges={['top']}>
      <View style={styles.header}>
        <View style={styles.titleRow}>
          <Text variant="title">{t.hisab.title}</Text>
          <Pressable
            style={styles.addBtn}
            onPress={() => {
              haptics.light();
              router.push('/transactions/add');
            }}
            hitSlop={8}
          >
            <Plus size={22} color={colors.textInverse} />
          </Pressable>
        </View>
        <SearchBar
          value={search}
          onChangeText={setSearch}
          placeholder={t.hisab.searchPlaceholder}
        />
        <FilterChips<Filter>
          options={[
            { value: 'all', label: t.hisab.filterAll },
            { value: 'income', label: t.hisab.filterIncome },
            { value: 'expense', label: t.hisab.filterExpense },
            { value: 'credit', label: t.hisab.filterCredit },
            { value: 'payment', label: t.hisab.filterPayment },
          ]}
          value={filter}
          onChange={setFilter}
        />
      </View>

      <FlatList
        data={data}
        keyExtractor={(item) => item.id}
        contentContainerStyle={styles.list}
        showsVerticalScrollIndicator={false}
        ItemSeparatorComponent={() => <View style={styles.separator} />}
        renderItem={({ item }) => (
          <TransactionRow
            txn={item}
            onPress={() =>
              router.push({ pathname: '/transactions/[id]', params: { id: item.id } })
            }
          />
        )}
        ListEmptyComponent={
          txns.loading ? (
            <View />
          ) : (
            <EmptyState
              icon={<ReceiptText size={28} color={colors.primary} />}
              title={hasFilters ? t.hisab.emptyFiltered : t.hisab.empty}
              actionLabel={!hasFilters ? t.dashboard.addFirst : undefined}
              onAction={!hasFilters ? () => router.push('/transactions/add') : undefined}
            />
          )
        }
      />
    </Screen>
  );
}

const styles = StyleSheet.create({
  header: {
    paddingHorizontal: spacing.lg,
    paddingTop: spacing.sm,
    gap: spacing.md,
  },
  titleRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  addBtn: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
  },
  list: {
    paddingHorizontal: spacing.lg,
    paddingTop: spacing.md,
    paddingBottom: spacing.xxxl,
    flexGrow: 1,
  },
  separator: {
    height: StyleSheet.hairlineWidth,
    backgroundColor: colors.border,
  },
});
