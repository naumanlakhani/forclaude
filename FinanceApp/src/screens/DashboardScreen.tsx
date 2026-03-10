import React, { useState, useCallback } from 'react';
import {
  View,
  Text,
  ScrollView,
  StyleSheet,
  SafeAreaView,
  Dimensions,
  TouchableOpacity,
} from 'react-native';
import { useFocusEffect } from '@react-navigation/native';
import { LineChart, PieChart } from 'react-native-chart-kit';
import { colors, spacing, radius, fontSize } from '../theme';
import { Expense, Income, CATEGORY_ICONS, ExpenseCategory } from '../types';
import { getExpensesByMonth, getIncomeByMonth, getBudgetsByMonth } from '../database/database';
import { format, subMonths, startOfMonth, endOfMonth, eachDayOfInterval, parseISO } from 'date-fns';

const SCREEN_WIDTH = Dimensions.get('window').width;

const CHART_CONFIG = {
  backgroundColor: colors.surface,
  backgroundGradientFrom: colors.surface,
  backgroundGradientTo: colors.surface,
  color: (opacity = 1) => `rgba(99, 102, 241, ${opacity})`,
  labelColor: () => colors.textMuted,
  strokeWidth: 2,
  decimalPlaces: 0,
  propsForDots: {
    r: '4',
    strokeWidth: '2',
    stroke: colors.primary,
  },
};

const PIE_COLORS = [
  '#6366f1', '#ec4899', '#f59e0b', '#22c55e',
  '#14b8a6', '#8b5cf6', '#ef4444', '#3b82f6',
  '#f97316', '#10b981',
];

export default function DashboardScreen() {
  const [expenses, setExpenses] = useState<Expense[]>([]);
  const [income, setIncome] = useState<Income[]>([]);
  const [budgets, setBudgets] = useState<{ category: string; limit_amount: number }[]>([]);
  const month = format(new Date(), 'yyyy-MM');

  const load = useCallback(async () => {
    const [exp, inc, bud] = await Promise.all([
      getExpensesByMonth(month),
      getIncomeByMonth(month),
      getBudgetsByMonth(month),
    ]);
    setExpenses(exp);
    setIncome(inc);
    setBudgets(bud);
  }, [month]);

  useFocusEffect(useCallback(() => { load(); }, [load]));

  const totalExpenses = expenses.reduce((s, e) => s + e.amount, 0);
  const totalIncome = income.reduce((s, i) => s + i.amount, 0);
  const netSavings = totalIncome - totalExpenses;

  // Category breakdown for pie chart
  const categoryTotals = expenses.reduce<Record<string, number>>((acc, e) => {
    acc[e.category] = (acc[e.category] ?? 0) + e.amount;
    return acc;
  }, {});

  const pieData = Object.entries(categoryTotals)
    .sort(([, a], [, b]) => b - a)
    .slice(0, 8)
    .map(([name, amount], i) => ({
      name: name.split(' ')[0],
      amount,
      color: PIE_COLORS[i % PIE_COLORS.length],
      legendFontColor: colors.textMuted,
      legendFontSize: 11,
    }));

  // Daily spending for line chart (last 14 days of current month)
  const now = new Date();
  const monthStart = startOfMonth(now);
  const today = now;
  const days = eachDayOfInterval({ start: monthStart, end: today }).slice(-14);
  const dayLabels = days.map((d) => format(d, 'd'));

  const dailySpend = days.map((day) => {
    const dayStr = format(day, 'yyyy-MM-dd');
    return expenses
      .filter((e) => e.date.startsWith(dayStr))
      .reduce((s, e) => s + e.amount, 0);
  });

  const lineData = {
    labels: dayLabels,
    datasets: [{ data: dailySpend.length > 0 ? dailySpend : [0] }],
  };

  // Top spending categories
  const topCategories = Object.entries(categoryTotals)
    .sort(([, a], [, b]) => b - a)
    .slice(0, 5);

  // Budget status
  const budgetAlerts = budgets
    .map((b) => {
      const spent = categoryTotals[b.category] ?? 0;
      const pct = b.limit_amount > 0 ? (spent / b.limit_amount) * 100 : 0;
      return { ...b, spent, pct };
    })
    .filter((b) => b.pct >= 70)
    .sort((a, b) => b.pct - a.pct);

  return (
    <SafeAreaView style={styles.container}>
      <ScrollView contentContainerStyle={styles.scroll} showsVerticalScrollIndicator={false}>
        {/* Header */}
        <View style={styles.header}>
          <View>
            <Text style={styles.greeting}>Good {getTimeOfDay()}</Text>
            <Text style={styles.monthLabel}>{format(new Date(), 'MMMM yyyy')}</Text>
          </View>
          <Text style={styles.headerEmoji}>📊</Text>
        </View>

        {/* Summary cards */}
        <View style={styles.summaryRow}>
          <View style={[styles.summaryCard, { borderLeftColor: colors.income }]}>
            <Text style={styles.summaryIcon}>💰</Text>
            <Text style={styles.summaryLabel}>Income</Text>
            <Text style={[styles.summaryValue, { color: colors.income }]}>
              ${totalIncome.toFixed(2)}
            </Text>
          </View>
          <View style={[styles.summaryCard, { borderLeftColor: colors.expense }]}>
            <Text style={styles.summaryIcon}>💸</Text>
            <Text style={styles.summaryLabel}>Expenses</Text>
            <Text style={[styles.summaryValue, { color: colors.expense }]}>
              ${totalExpenses.toFixed(2)}
            </Text>
          </View>
          <View style={[styles.summaryCard, { borderLeftColor: netSavings >= 0 ? colors.success : colors.danger }]}>
            <Text style={styles.summaryIcon}>{netSavings >= 0 ? '🏦' : '⚠️'}</Text>
            <Text style={styles.summaryLabel}>Savings</Text>
            <Text style={[styles.summaryValue, { color: netSavings >= 0 ? colors.success : colors.danger }]}>
              {netSavings >= 0 ? '+' : ''}${netSavings.toFixed(2)}
            </Text>
          </View>
        </View>

        {/* Budget alerts */}
        {budgetAlerts.length > 0 && (
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>Budget Alerts</Text>
            {budgetAlerts.map((b) => (
              <View
                key={b.category}
                style={[styles.alertCard, b.pct >= 100 && { borderColor: colors.danger }]}
              >
                <Text style={styles.alertIcon}>
                  {CATEGORY_ICONS[b.category as ExpenseCategory] ?? '📦'}
                </Text>
                <View style={styles.alertInfo}>
                  <Text style={styles.alertCategory}>{b.category}</Text>
                  <View style={styles.alertBarBg}>
                    <View
                      style={[
                        styles.alertBarFill,
                        {
                          width: `${Math.min(b.pct, 100)}%` as any,
                          backgroundColor: b.pct >= 100 ? colors.danger : colors.warning,
                        },
                      ]}
                    />
                  </View>
                </View>
                <Text style={[styles.alertPct, { color: b.pct >= 100 ? colors.danger : colors.warning }]}>
                  {b.pct.toFixed(0)}%
                </Text>
              </View>
            ))}
          </View>
        )}

        {/* Daily spending chart */}
        {expenses.length > 0 && (
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>Daily Spending</Text>
            <View style={styles.chartCard}>
              <LineChart
                data={lineData}
                width={SCREEN_WIDTH - spacing.lg * 2 - spacing.md * 2}
                height={160}
                chartConfig={CHART_CONFIG}
                bezier
                style={{ borderRadius: radius.md }}
                withInnerLines={false}
                withOuterLines={false}
              />
            </View>
          </View>
        )}

        {/* Category breakdown */}
        {pieData.length > 0 && (
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>Spending Breakdown</Text>
            <View style={styles.chartCard}>
              <PieChart
                data={pieData}
                width={SCREEN_WIDTH - spacing.lg * 2 - spacing.md * 2}
                height={180}
                chartConfig={CHART_CONFIG}
                accessor="amount"
                backgroundColor="transparent"
                paddingLeft="10"
                absolute={false}
                hasLegend={true}
              />
            </View>
          </View>
        )}

        {/* Top categories */}
        {topCategories.length > 0 && (
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>Top Categories</Text>
            {topCategories.map(([cat, amount], i) => {
              const pct = totalExpenses > 0 ? (amount / totalExpenses) * 100 : 0;
              return (
                <View key={cat} style={styles.topCatRow}>
                  <Text style={styles.topCatRank}>#{i + 1}</Text>
                  <Text style={styles.topCatIcon}>
                    {CATEGORY_ICONS[cat as ExpenseCategory] ?? '📦'}
                  </Text>
                  <View style={styles.topCatInfo}>
                    <View style={styles.topCatHeader}>
                      <Text style={styles.topCatName}>{cat}</Text>
                      <Text style={styles.topCatAmount}>${amount.toFixed(2)}</Text>
                    </View>
                    <View style={styles.topCatBar}>
                      <View
                        style={[
                          styles.topCatBarFill,
                          { width: `${pct}%` as any, backgroundColor: PIE_COLORS[i] },
                        ]}
                      />
                    </View>
                  </View>
                </View>
              );
            })}
          </View>
        )}

        {expenses.length === 0 && income.length === 0 && (
          <View style={styles.emptyState}>
            <Text style={styles.emptyEmoji}>👋</Text>
            <Text style={styles.emptyTitle}>Welcome to FinanceApp</Text>
            <Text style={styles.emptyDesc}>
              Start by logging expenses, income, or setting budgets using the tabs below.
            </Text>
          </View>
        )}
      </ScrollView>
    </SafeAreaView>
  );
}

function getTimeOfDay() {
  const h = new Date().getHours();
  if (h < 12) return 'morning';
  if (h < 17) return 'afternoon';
  return 'evening';
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.background },
  scroll: { paddingBottom: 100 },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: spacing.lg,
  },
  greeting: { color: colors.textMuted, fontSize: fontSize.sm },
  monthLabel: { color: colors.text, fontSize: fontSize.xxl, fontWeight: '700' },
  headerEmoji: { fontSize: 32 },
  summaryRow: {
    flexDirection: 'row',
    paddingHorizontal: spacing.lg,
    gap: spacing.sm,
    marginBottom: spacing.md,
  },
  summaryCard: {
    flex: 1,
    backgroundColor: colors.surface,
    borderRadius: radius.md,
    padding: spacing.sm,
    borderLeftWidth: 3,
    gap: 2,
  },
  summaryIcon: { fontSize: 16 },
  summaryLabel: { color: colors.textMuted, fontSize: fontSize.xs },
  summaryValue: { fontSize: fontSize.sm, fontWeight: '700' },
  section: {
    paddingHorizontal: spacing.lg,
    marginBottom: spacing.lg,
  },
  sectionTitle: {
    color: colors.text,
    fontSize: fontSize.lg,
    fontWeight: '700',
    marginBottom: spacing.sm,
  },
  chartCard: {
    backgroundColor: colors.surface,
    borderRadius: radius.lg,
    padding: spacing.md,
    overflow: 'hidden',
  },
  alertCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.surface,
    borderRadius: radius.md,
    padding: spacing.md,
    marginBottom: spacing.sm,
    gap: spacing.sm,
    borderWidth: 1,
    borderColor: colors.warning + '44',
  },
  alertIcon: { fontSize: 22 },
  alertInfo: { flex: 1 },
  alertCategory: {
    color: colors.text,
    fontSize: fontSize.sm,
    fontWeight: '600',
    marginBottom: 4,
  },
  alertBarBg: {
    height: 6,
    backgroundColor: colors.surfaceLight,
    borderRadius: radius.full,
    overflow: 'hidden',
  },
  alertBarFill: {
    height: '100%',
    borderRadius: radius.full,
  },
  alertPct: {
    fontSize: fontSize.sm,
    fontWeight: '700',
  },
  topCatRow: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.surface,
    borderRadius: radius.md,
    padding: spacing.md,
    marginBottom: spacing.sm,
    gap: spacing.sm,
  },
  topCatRank: {
    color: colors.textDim,
    fontSize: fontSize.xs,
    width: 20,
    textAlign: 'center',
    fontWeight: '700',
  },
  topCatIcon: { fontSize: 20 },
  topCatInfo: { flex: 1 },
  topCatHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 4,
  },
  topCatName: { color: colors.text, fontSize: fontSize.sm, fontWeight: '600' },
  topCatAmount: { color: colors.text, fontSize: fontSize.sm, fontWeight: '700' },
  topCatBar: {
    height: 4,
    backgroundColor: colors.surfaceLight,
    borderRadius: radius.full,
    overflow: 'hidden',
  },
  topCatBarFill: {
    height: '100%',
    borderRadius: radius.full,
  },
  emptyState: {
    padding: spacing.xl,
    alignItems: 'center',
    gap: spacing.sm,
    marginTop: 40,
  },
  emptyEmoji: { fontSize: 64 },
  emptyTitle: {
    color: colors.text,
    fontSize: fontSize.xl,
    fontWeight: '700',
    textAlign: 'center',
  },
  emptyDesc: {
    color: colors.textMuted,
    fontSize: fontSize.sm,
    textAlign: 'center',
    lineHeight: 20,
  },
});
