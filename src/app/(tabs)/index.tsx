import { Pressable, StyleSheet, View } from 'react-native';
import { useRouter } from 'expo-router';
import {
  ArrowDownLeft,
  ArrowUpRight,
  Banknote,
  Bell,
  ChevronRight,
  HandCoins,
  Receipt,
  Settings as SettingsIcon,
} from 'lucide-react-native';
import {
  Card,
  EmptyState,
  IconCircle,
  Screen,
  SectionHeader,
  SegmentedControl,
  Text,
} from '@/components/ui';
import { TransactionRow } from '@/components/transactions/TransactionRow';
import { colors, radius, spacing } from '@/theme';
import { getRange } from '@/utils/date';
import { formatNPR } from '@/utils/currency';
import { customersRepo, reportsRepo, transactionsRepo } from '@/database/repositories';
import { useQuery } from '@/hooks/useQuery';
import { useTranslation } from '@/hooks/useTranslation';
import { useAppStore } from '@/store/useAppStore';
import { useState } from 'react';

type Range = 'today' | 'week' | 'month';

export default function Dashboard() {
  const router = useRouter();
  const { t, format } = useTranslation();
  const business = useAppStore((s) => s.business);
  const [range, setRange] = useState<Range>('today');

  const summary = useQuery(
    () => reportsRepo.getFinancialSummary(getRange(range)),
    [range],
  );
  const outstanding = useQuery(() => customersRepo.getOutstandingSummary());
  const recent = useQuery(() => transactionsRepo.listTransactions({ limit: 6 }));
  const count = useQuery(() => transactionsRepo.getTransactionCount());

  const isEmpty = count.data === 0;
  const net = summary.data?.net ?? 0;

  return (
    <Screen scroll padded={false} edges={['top']}>
      {/* Header */}
      <View style={styles.header}>
        <View style={styles.flex}>
          <Text variant="caption" color={colors.textSecondary}>
            {t.dashboard.greeting} 👋
          </Text>
          <Text variant="title" numberOfLines={1}>
            {business?.name ?? 'My Shop'}
          </Text>
        </View>
        <View style={styles.headerActions}>
          <Pressable
            style={styles.headerIcon}
            onPress={() => router.push('/(tabs)/settings')}
            hitSlop={8}
          >
            <Bell size={22} color={colors.text} />
          </Pressable>
          <Pressable
            style={styles.headerIcon}
            onPress={() => router.push('/(tabs)/settings')}
            hitSlop={8}
          >
            <SettingsIcon size={22} color={colors.text} />
          </Pressable>
        </View>
      </View>

      <View style={styles.body}>
        {/* Summary */}
        <Card>
          <View style={styles.summaryTop}>
            <Text variant="caption" color={colors.textSecondary}>
              {t.dashboard.netCashFlow}
            </Text>
          </View>
          <Text
            variant="amount"
            color={net >= 0 ? colors.text : colors.negative}
            style={styles.netAmount}
          >
            {formatNPR(net, { signed: net !== 0 })}
          </Text>
          <SegmentedControl<Range>
            options={[
              { value: 'today', label: t.common.today },
              { value: 'week', label: t.common.week },
              { value: 'month', label: t.common.month },
            ]}
            value={range}
            onChange={setRange}
          />
          <View style={styles.summarySplit}>
            <View style={styles.splitItem}>
              <View style={styles.splitLabel}>
                <IconCircle color={colors.positive} size={28}>
                  <ArrowUpRight size={16} color={colors.positive} />
                </IconCircle>
                <Text variant="caption" color={colors.textSecondary}>
                  {t.dashboard.income}
                </Text>
              </View>
              <Text variant="amountSmall" color={colors.positive}>
                {formatNPR(summary.data?.income ?? 0)}
              </Text>
            </View>
            <View style={styles.splitDivider} />
            <View style={styles.splitItem}>
              <View style={styles.splitLabel}>
                <IconCircle color={colors.negative} size={28}>
                  <ArrowDownLeft size={16} color={colors.negative} />
                </IconCircle>
                <Text variant="caption" color={colors.textSecondary}>
                  {t.dashboard.expenses}
                </Text>
              </View>
              <Text variant="amountSmall" color={colors.negative}>
                {formatNPR(summary.data?.expense ?? 0)}
              </Text>
            </View>
          </View>
        </Card>

        {/* Quick actions */}
        <View style={styles.section}>
          <Text variant="heading" style={styles.sectionTitle}>
            {t.dashboard.quickActions}
          </Text>
          <View style={styles.quickGrid}>
            <QuickAction
              label={t.dashboard.addIncome}
              color={colors.positive}
              icon={<ArrowUpRight size={22} color={colors.positive} />}
              onPress={() =>
                router.push({ pathname: '/transactions/add', params: { type: 'income' } })
              }
            />
            <QuickAction
              label={t.dashboard.addExpense}
              color={colors.negative}
              icon={<ArrowDownLeft size={22} color={colors.negative} />}
              onPress={() =>
                router.push({ pathname: '/transactions/add', params: { type: 'expense' } })
              }
            />
            <QuickAction
              label={t.dashboard.giveUdhar}
              color={colors.warning}
              icon={<HandCoins size={22} color={colors.warning} />}
              onPress={() =>
                router.push({ pathname: '/transactions/add', params: { type: 'credit' } })
              }
            />
            <QuickAction
              label={t.dashboard.receivePayment}
              color={colors.primary}
              icon={<Banknote size={22} color={colors.primary} />}
              onPress={() => router.push('/credit/payment')}
            />
          </View>
        </View>

        {/* Outstanding dues */}
        {(outstanding.data?.customersWithDues ?? 0) > 0 && (
          <Pressable onPress={() => router.push('/(tabs)/customers')}>
            <Card style={styles.duesCard}>
              <IconCircle color={colors.warning}>
                <HandCoins size={22} color={colors.warning} />
              </IconCircle>
              <View style={styles.flex}>
                <Text variant="caption" color={colors.textSecondary}>
                  {t.dashboard.totalOutstanding}
                </Text>
                <Text variant="amountSmall" color={colors.warning}>
                  {formatNPR(outstanding.data?.totalOutstanding ?? 0)}
                </Text>
                <Text variant="caption" color={colors.textSecondary}>
                  {outstanding.data?.customersWithDues === 1
                    ? t.dashboard.oneCustomerOwes
                    : format(t.dashboard.customersOwe, {
                        count: outstanding.data?.customersWithDues ?? 0,
                      })}
                </Text>
              </View>
              <ChevronRight size={20} color={colors.textSecondary} />
            </Card>
          </Pressable>
        )}

        {/* Recent transactions */}
        <View style={styles.section}>
          {isEmpty ? (
            <Card>
              <EmptyState
                icon={<Receipt size={28} color={colors.primary} />}
                title={t.dashboard.emptyTitle}
                subtitle={t.dashboard.emptySubtitle}
                actionLabel={t.dashboard.addFirst}
                onAction={() => router.push('/transactions/add')}
              />
            </Card>
          ) : (
            <>
              <SectionHeader
                title={t.dashboard.recentTransactions}
                actionLabel={t.common.seeAll}
                onAction={() => router.push('/(tabs)/hisab')}
              />
              <Card padded>
                {(recent.data ?? []).map((txn, index) => (
                  <View key={txn.id}>
                    {index > 0 ? <View style={styles.rowDivider} /> : null}
                    <TransactionRow
                      txn={txn}
                      onPress={() =>
                        router.push({
                          pathname: '/transactions/[id]',
                          params: { id: txn.id },
                        })
                      }
                    />
                  </View>
                ))}
              </Card>
            </>
          )}
        </View>
      </View>
    </Screen>
  );
}

function QuickAction({
  label,
  icon,
  color,
  onPress,
}: {
  label: string;
  icon: React.ReactNode;
  color: string;
  onPress: () => void;
}) {
  return (
    <Pressable
      onPress={onPress}
      style={({ pressed }) => [styles.quickTile, pressed && styles.pressed]}
    >
      <IconCircle color={color}>{icon}</IconCircle>
      <Text variant="caption" style={styles.quickLabel}>
        {label}
      </Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: spacing.lg,
    paddingTop: spacing.sm,
    paddingBottom: spacing.md,
  },
  flex: { flex: 1 },
  headerActions: {
    flexDirection: 'row',
    gap: spacing.sm,
  },
  headerIcon: {
    width: 42,
    height: 42,
    borderRadius: radius.pill,
    backgroundColor: colors.card,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: colors.border,
    alignItems: 'center',
    justifyContent: 'center',
  },
  body: {
    paddingHorizontal: spacing.lg,
    gap: spacing.xl,
  },
  summaryTop: {
    alignItems: 'center',
  },
  netAmount: {
    textAlign: 'center',
    marginTop: spacing.xs,
    marginBottom: spacing.lg,
  },
  summarySplit: {
    flexDirection: 'row',
    marginTop: spacing.lg,
  },
  splitItem: {
    flex: 1,
    gap: spacing.xs,
  },
  splitLabel: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
  },
  splitDivider: {
    width: StyleSheet.hairlineWidth,
    backgroundColor: colors.border,
    marginHorizontal: spacing.lg,
  },
  section: {
    gap: spacing.sm,
  },
  sectionTitle: {
    marginBottom: spacing.xs,
  },
  quickGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.md,
  },
  quickTile: {
    flexBasis: '47%',
    flexGrow: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    backgroundColor: colors.card,
    borderRadius: radius.lg,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: colors.border,
    padding: spacing.md,
  },
  quickLabel: {
    flex: 1,
    fontWeight: '600',
  },
  pressed: {
    opacity: 0.7,
  },
  duesCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
  },
  rowDivider: {
    height: StyleSheet.hairlineWidth,
    backgroundColor: colors.border,
    marginVertical: spacing.xs,
  },
});
