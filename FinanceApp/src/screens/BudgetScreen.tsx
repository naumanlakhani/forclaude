import React, { useState, useCallback } from 'react';
import {
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  StyleSheet,
  SafeAreaView,
  Alert,
} from 'react-native';
import { useFocusEffect } from '@react-navigation/native';
import { colors, spacing, radius, fontSize } from '../theme';
import { Budget, Expense, ExpenseCategory, CATEGORY_ICONS } from '../types';
import { getBudgetsByMonth, getExpensesByMonth, deleteBudget } from '../database/database';
import AddBudgetModal from '../components/AddBudgetModal';
import { format, subMonths, addMonths } from 'date-fns';

export default function BudgetScreen() {
  const [budgets, setBudgets] = useState<Budget[]>([]);
  const [expenses, setExpenses] = useState<Expense[]>([]);
  const [modalVisible, setModalVisible] = useState(false);
  const [month, setMonth] = useState(format(new Date(), 'yyyy-MM'));

  const load = useCallback(async () => {
    const [b, e] = await Promise.all([getBudgetsByMonth(month), getExpensesByMonth(month)]);
    setBudgets(b);
    setExpenses(e);
  }, [month]);

  useFocusEffect(useCallback(() => { load(); }, [load]));

  const spendByCategory = expenses.reduce<Record<string, number>>((acc, e) => {
    acc[e.category] = (acc[e.category] ?? 0) + e.amount;
    return acc;
  }, {});

  const handleDelete = (id: number) => {
    Alert.alert('Remove Budget', 'Delete this budget limit?', [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Delete',
        style: 'destructive',
        onPress: async () => {
          await deleteBudget(id);
          load();
        },
      },
    ]);
  };

  const monthLabel = format(new Date(month + '-01'), 'MMMM yyyy');

  const prevMonth = () => setMonth(format(subMonths(new Date(month + '-01'), 1), 'yyyy-MM'));
  const nextMonth = () => setMonth(format(addMonths(new Date(month + '-01'), 1), 'yyyy-MM'));

  const totalBudget = budgets.reduce((s, b) => s + b.limit_amount, 0);
  const totalSpent = budgets.reduce((s, b) => s + (spendByCategory[b.category] ?? 0), 0);
  const overallPct = totalBudget > 0 ? Math.min((totalSpent / totalBudget) * 100, 100) : 0;

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.header}>
        <View>
          <Text style={styles.screenTitle}>Budget</Text>
        </View>
        <TouchableOpacity style={styles.addBtn} onPress={() => setModalVisible(true)}>
          <Text style={styles.addBtnText}>+ Set</Text>
        </TouchableOpacity>
      </View>

      {/* Month nav */}
      <View style={styles.monthNav}>
        <TouchableOpacity onPress={prevMonth} style={styles.monthArrow}>
          <Text style={styles.monthArrowText}>‹</Text>
        </TouchableOpacity>
        <Text style={styles.monthLabel}>{monthLabel}</Text>
        <TouchableOpacity onPress={nextMonth} style={styles.monthArrow}>
          <Text style={styles.monthArrowText}>›</Text>
        </TouchableOpacity>
      </View>

      <ScrollView contentContainerStyle={{ paddingBottom: 100 }}>
        {/* Overall summary */}
        {totalBudget > 0 && (
          <View style={styles.summaryCard}>
            <View style={styles.summaryRow}>
              <Text style={styles.summaryLabel}>Overall Budget</Text>
              <Text style={styles.summaryValue}>
                ${totalSpent.toFixed(0)} / ${totalBudget.toFixed(0)}
              </Text>
            </View>
            <View style={styles.progressBar}>
              <View
                style={[
                  styles.progressFill,
                  {
                    width: `${overallPct}%` as any,
                    backgroundColor: overallPct >= 90 ? colors.danger : overallPct >= 70 ? colors.warning : colors.success,
                  },
                ]}
              />
            </View>
            <Text style={styles.summaryPct}>{overallPct.toFixed(0)}% used</Text>
          </View>
        )}

        {budgets.length === 0 ? (
          <View style={styles.empty}>
            <Text style={styles.emptyIcon}>🎯</Text>
            <Text style={styles.emptyTitle}>No budgets set</Text>
            <Text style={styles.emptyDesc}>Tap "+ Set" to add a budget for a category</Text>
          </View>
        ) : (
          <View style={{ paddingHorizontal: spacing.lg, gap: spacing.sm }}>
            {budgets.map((budget) => {
              const spent = spendByCategory[budget.category] ?? 0;
              const pct = Math.min((spent / budget.limit_amount) * 100, 100);
              const isOver = spent > budget.limit_amount;
              const barColor = isOver ? colors.danger : pct >= 80 ? colors.warning : colors.success;

              return (
                <TouchableOpacity
                  key={budget.id}
                  style={styles.budgetCard}
                  onLongPress={() => handleDelete(budget.id)}
                  activeOpacity={0.8}
                >
                  <View style={styles.budgetHeader}>
                    <View style={styles.budgetLeft}>
                      <Text style={styles.budgetIcon}>
                        {CATEGORY_ICONS[budget.category as ExpenseCategory] ?? '📦'}
                      </Text>
                      <Text style={styles.budgetCategory}>{budget.category}</Text>
                    </View>
                    <View style={styles.budgetAmounts}>
                      <Text style={[styles.budgetSpent, isOver && { color: colors.danger }]}>
                        ${spent.toFixed(0)}
                      </Text>
                      <Text style={styles.budgetLimit}> / ${budget.limit_amount.toFixed(0)}</Text>
                    </View>
                  </View>
                  <View style={styles.progressBar}>
                    <View
                      style={[
                        styles.progressFill,
                        { width: `${pct}%` as any, backgroundColor: barColor },
                      ]}
                    />
                  </View>
                  <View style={styles.budgetFooter}>
                    {isOver ? (
                      <Text style={styles.overBudget}>
                        Over by ${(spent - budget.limit_amount).toFixed(2)}
                      </Text>
                    ) : (
                      <Text style={styles.remaining}>
                        ${(budget.limit_amount - spent).toFixed(2)} remaining
                      </Text>
                    )}
                    <Text style={styles.budgetPct}>{pct.toFixed(0)}%</Text>
                  </View>
                </TouchableOpacity>
              );
            })}
          </View>
        )}
      </ScrollView>

      <AddBudgetModal
        visible={modalVisible}
        onClose={() => setModalVisible(false)}
        onSaved={load}
        month={month}
        existingCategories={budgets.map((b) => b.category as ExpenseCategory)}
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.background },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: spacing.lg,
    paddingBottom: spacing.sm,
  },
  screenTitle: { color: colors.text, fontSize: fontSize.xxl, fontWeight: '700' },
  addBtn: {
    backgroundColor: colors.warning,
    borderRadius: radius.full,
    paddingVertical: spacing.sm,
    paddingHorizontal: spacing.md,
  },
  addBtnText: { color: colors.white, fontSize: fontSize.md, fontWeight: '700' },
  monthNav: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: spacing.sm,
    gap: spacing.xl,
  },
  monthArrow: { padding: spacing.sm },
  monthArrowText: { color: colors.textMuted, fontSize: 28, fontWeight: '300' },
  monthLabel: { color: colors.text, fontSize: fontSize.lg, fontWeight: '600' },
  summaryCard: {
    backgroundColor: colors.surface,
    marginHorizontal: spacing.lg,
    marginBottom: spacing.md,
    borderRadius: radius.lg,
    padding: spacing.md,
  },
  summaryRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: spacing.sm,
  },
  summaryLabel: { color: colors.textMuted, fontSize: fontSize.sm },
  summaryValue: { color: colors.text, fontSize: fontSize.md, fontWeight: '700' },
  summaryPct: { color: colors.textDim, fontSize: fontSize.xs, marginTop: 4 },
  progressBar: {
    height: 8,
    backgroundColor: colors.surfaceLight,
    borderRadius: radius.full,
    overflow: 'hidden',
  },
  progressFill: {
    height: '100%',
    borderRadius: radius.full,
  },
  budgetCard: {
    backgroundColor: colors.surface,
    borderRadius: radius.md,
    padding: spacing.md,
    gap: spacing.sm,
  },
  budgetHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  budgetLeft: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  budgetIcon: { fontSize: 20 },
  budgetCategory: { color: colors.text, fontSize: fontSize.md, fontWeight: '600' },
  budgetAmounts: { flexDirection: 'row', alignItems: 'baseline' },
  budgetSpent: { color: colors.text, fontSize: fontSize.md, fontWeight: '700' },
  budgetLimit: { color: colors.textMuted, fontSize: fontSize.sm },
  budgetFooter: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  overBudget: { color: colors.danger, fontSize: fontSize.xs, fontWeight: '600' },
  remaining: { color: colors.textMuted, fontSize: fontSize.xs },
  budgetPct: { color: colors.textDim, fontSize: fontSize.xs },
  empty: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingTop: 80,
    gap: spacing.sm,
  },
  emptyIcon: { fontSize: 56 },
  emptyTitle: { color: colors.text, fontSize: fontSize.lg, fontWeight: '700' },
  emptyDesc: { color: colors.textMuted, fontSize: fontSize.sm },
});
