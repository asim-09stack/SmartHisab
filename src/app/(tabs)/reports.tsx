import { useMemo, useState } from 'react';
import { Dimensions, StyleSheet, View } from 'react-native';
import {
  Card,
  DateField,
  FilterChips,
  Screen,
  SectionHeader,
  Text,
} from '@/components/ui';
import { DonutChart } from '@/components/charts/DonutChart';
import { TrendChart } from '@/components/charts/TrendChart';
import { colors, radius, spacing } from '@/theme';
import type { DateRangeKey } from '@/types';
import { type DateRange, endOfDay, getRange, startOfDay } from '@/utils/date';
import { formatNPR, paisaToRupees } from '@/utils/currency';
import { reportsRepo } from '@/database/repositories';
import { useQuery } from '@/hooks/useQuery';
import { useTranslation } from '@/hooks/useTranslation';

const CHART_WIDTH = Dimensions.get('window').width - spacing.lg * 2 - spacing.lg * 2;

export default function ReportsScreen() {
  const { t } = useTranslation();
  const [rangeKey, setRangeKey] = useState<DateRangeKey>('month');
  const [customFrom, setCustomFrom] = useState(startOfDay(Date.now()));
  const [customTo, setCustomTo] = useState(Date.now());

  const range: DateRange = useMemo(() => {
    if (rangeKey === 'custom') {
      return { start: startOfDay(customFrom), end: endOfDay(customTo) };
    }
    return getRange(rangeKey);
  }, [rangeKey, customFrom, customTo]);

  const rangeDep = `${range.start}-${range.end}`;
  const summary = useQuery(() => reportsRepo.getFinancialSummary(range), [rangeDep]);
  const breakdown = useQuery(() => reportsRepo.getExpenseBreakdown(range), [rangeDep]);
  const trend = useQuery(() => reportsRepo.getDailyTrend(range), [rangeDep]);

  const s = summary.data;
  const breakdownItems = (breakdown.data ?? []).filter((b) => b.total > 0);
  const trendData = trend.data ?? [];
  const hasData = (s?.income ?? 0) > 0 || (s?.expense ?? 0) > 0;

  return (
    <Screen padded={false} edges={['top']}>
      <View style={styles.header}>
        <Text variant="title">{t.reports.title}</Text>
      </View>
      <Screen scroll edges={[]} contentStyle={styles.content}>
        <FilterChips<DateRangeKey>
          options={[
            { value: 'today', label: t.common.today },
            { value: 'last7', label: t.common.last7 },
            { value: 'month', label: t.common.month },
            { value: 'lastMonth', label: t.common.lastMonth },
            { value: 'custom', label: t.common.customRange },
          ]}
          value={rangeKey}
          onChange={setRangeKey}
        />

        {rangeKey === 'custom' ? (
          <View style={styles.customRow}>
            <View style={styles.flex}>
              <DateField value={customFrom} onChange={setCustomFrom} />
            </View>
            <View style={styles.flex}>
              <DateField value={customTo} onChange={setCustomTo} />
            </View>
          </View>
        ) : null}

        {/* Metrics */}
        <View style={styles.metricsGrid}>
          <Metric label={t.reports.totalIncome} value={s?.income ?? 0} color={colors.positive} />
          <Metric label={t.reports.totalExpenses} value={s?.expense ?? 0} color={colors.negative} />
          <Metric
            label={t.reports.netCashFlow}
            value={s?.net ?? 0}
            color={(s?.net ?? 0) >= 0 ? colors.text : colors.negative}
            signed
          />
          <Metric label={t.reports.creditGiven} value={s?.creditGiven ?? 0} color={colors.warning} />
          <Metric label={t.reports.paymentsReceived} value={s?.paymentsReceived ?? 0} color={colors.positive} />
          <Metric label={t.reports.outstanding} value={s?.outstanding ?? 0} color={colors.warning} />
        </View>

        {/* Income vs expenses */}
        <View style={styles.section}>
          <SectionHeader title={t.reports.incomeVsExpense} />
          <Card>
            {hasData ? (
              <BarCompare income={s?.income ?? 0} expense={s?.expense ?? 0} />
            ) : (
              <Text variant="bodyRegular" color={colors.textSecondary} center>
                {t.reports.noData}
              </Text>
            )}
          </Card>
        </View>

        {/* Trend */}
        {trendData.length > 1 && hasData ? (
          <View style={styles.section}>
            <SectionHeader title={t.reports.trend} />
            <Card>
              <TrendChart
                width={CHART_WIDTH}
                series={[
                  { color: colors.positive, values: trendData.map((d) => paisaToRupees(d.income)) },
                  { color: colors.negative, values: trendData.map((d) => paisaToRupees(d.expense)) },
                ]}
              />
              <View style={styles.legendRow}>
                <Legend color={colors.positive} label={t.reports.totalIncome} />
                <Legend color={colors.negative} label={t.reports.totalExpenses} />
              </View>
            </Card>
          </View>
        ) : null}

        {/* Expense breakdown */}
        {breakdownItems.length > 0 ? (
          <View style={styles.section}>
            <SectionHeader title={t.reports.expenseBreakdown} />
            <Card>
              <View style={styles.donutWrap}>
                <DonutChart data={breakdownItems.map((b) => ({ value: b.total, color: b.color }))} />
              </View>
              <View style={styles.breakdownList}>
                {breakdownItems.map((b) => (
                  <View key={b.categoryId ?? b.name} style={styles.breakdownRow}>
                    <View style={[styles.dot, { backgroundColor: b.color }]} />
                    <Text variant="bodyRegular" style={styles.flex} numberOfLines={1}>
                      {b.name}
                    </Text>
                    <Text variant="body">{formatNPR(b.total)}</Text>
                  </View>
                ))}
              </View>
            </Card>
          </View>
        ) : null}

        <Text variant="caption" color={colors.textSecondary} style={styles.note}>
          {t.reports.note}
        </Text>
      </Screen>
    </Screen>
  );
}

function Metric({
  label,
  value,
  color,
  signed,
}: {
  label: string;
  value: number;
  color: string;
  signed?: boolean;
}) {
  return (
    <View style={styles.metricCard}>
      <Text variant="caption" color={colors.textSecondary} numberOfLines={1}>
        {label}
      </Text>
      <Text variant="amountSmall" color={color}>
        {formatNPR(value, { signed: signed && value !== 0 })}
      </Text>
    </View>
  );
}

function BarCompare({ income, expense }: { income: number; expense: number }) {
  const max = Math.max(income, expense, 1);
  return (
    <View style={styles.barWrap}>
      <Bar label="" value={income} ratio={income / max} color={colors.positive} />
      <Bar label="" value={expense} ratio={expense / max} color={colors.negative} />
    </View>
  );
}

function Bar({
  value,
  ratio,
  color,
}: {
  label: string;
  value: number;
  ratio: number;
  color: string;
}) {
  return (
    <View style={styles.barRow}>
      <View style={styles.barTrack}>
        <View style={[styles.barFill, { width: `${Math.max(ratio * 100, 2)}%`, backgroundColor: color }]} />
      </View>
      <Text variant="caption" color={color} style={styles.barValue}>
        {formatNPR(value)}
      </Text>
    </View>
  );
}

function Legend({ color, label }: { color: string; label: string }) {
  return (
    <View style={styles.legend}>
      <View style={[styles.dot, { backgroundColor: color }]} />
      <Text variant="caption" color={colors.textSecondary}>
        {label}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  header: {
    paddingHorizontal: spacing.lg,
    paddingTop: spacing.sm,
    paddingBottom: spacing.sm,
  },
  content: {
    gap: spacing.lg,
    paddingTop: spacing.sm,
  },
  customRow: {
    flexDirection: 'row',
    gap: spacing.md,
  },
  flex: { flex: 1 },
  metricsGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.md,
  },
  metricCard: {
    flexBasis: '47%',
    flexGrow: 1,
    gap: spacing.xs,
    backgroundColor: colors.card,
    borderRadius: radius.lg,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: colors.border,
    padding: spacing.lg,
  },
  section: {
    gap: spacing.sm,
  },
  barWrap: {
    gap: spacing.md,
  },
  barRow: {
    gap: spacing.xs,
  },
  barTrack: {
    height: 14,
    borderRadius: radius.pill,
    backgroundColor: colors.background,
    overflow: 'hidden',
  },
  barFill: {
    height: 14,
    borderRadius: radius.pill,
  },
  barValue: {
    fontWeight: '600',
  },
  donutWrap: {
    alignItems: 'center',
    paddingVertical: spacing.md,
  },
  breakdownList: {
    gap: spacing.sm,
  },
  breakdownRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
  },
  dot: {
    width: 10,
    height: 10,
    borderRadius: 5,
  },
  legendRow: {
    flexDirection: 'row',
    gap: spacing.lg,
    justifyContent: 'center',
    marginTop: spacing.sm,
  },
  legend: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs,
  },
  note: {
    marginTop: spacing.sm,
    lineHeight: 18,
  },
});
