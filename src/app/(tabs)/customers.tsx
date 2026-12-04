import { useState } from 'react';
import { FlatList, Pressable, StyleSheet, View } from 'react-native';
import { useRouter } from 'expo-router';
import { Plus, Users } from 'lucide-react-native';
import {
  EmptyState,
  FilterChips,
  SearchBar,
  Screen,
  Text,
} from '@/components/ui';
import { CustomerRow } from '@/components/customers/CustomerRow';
import { colors, spacing } from '@/theme';
import type { CustomerFilter } from '@/database/repositories/customers';
import { customersRepo } from '@/database/repositories';
import { useQuery } from '@/hooks/useQuery';
import { useTranslation } from '@/hooks/useTranslation';
import { haptics } from '@/utils/haptics';

export default function CustomersScreen() {
  const router = useRouter();
  const { t } = useTranslation();
  const [filter, setFilter] = useState<CustomerFilter>('all');
  const [search, setSearch] = useState('');

  const customers = useQuery(
    () => customersRepo.listCustomers(filter, search),
    [filter, search],
  );
  const data = customers.data ?? [];
  const hasFilters = filter !== 'all' || search.trim() !== '';

  return (
    <Screen padded={false} edges={['top']}>
      <View style={styles.header}>
        <View style={styles.titleRow}>
          <Text variant="title">{t.customers.title}</Text>
          <Pressable
            style={styles.addBtn}
            onPress={() => {
              haptics.light();
              router.push('/customers/add');
            }}
            hitSlop={8}
          >
            <Plus size={22} color={colors.textInverse} />
          </Pressable>
        </View>
        <SearchBar
          value={search}
          onChangeText={setSearch}
          placeholder={t.customers.searchPlaceholder}
        />
        <FilterChips<CustomerFilter>
          options={[
            { value: 'all', label: t.customers.filterAll },
            { value: 'owes', label: t.customers.filterOwes },
            { value: 'clear', label: t.customers.filterClear },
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
          <CustomerRow
            customer={item}
            onPress={() =>
              router.push({ pathname: '/customers/[id]', params: { id: item.id } })
            }
          />
        )}
        ListEmptyComponent={
          customers.loading ? (
            <View />
          ) : (
            <EmptyState
              icon={<Users size={28} color={colors.primary} />}
              title={hasFilters ? t.common.noResults : t.customers.empty}
              subtitle={!hasFilters ? t.customers.emptySubtitle : undefined}
              actionLabel={!hasFilters ? t.customers.addFirst : undefined}
              onAction={!hasFilters ? () => router.push('/customers/add') : undefined}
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
