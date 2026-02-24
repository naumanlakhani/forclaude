import React, { useState, useCallback } from 'react';
import {
  View,
  Text,
  FlatList,
  TouchableOpacity,
  StyleSheet,
  SafeAreaView,
  Alert,
} from 'react-native';
import { useFocusEffect } from '@react-navigation/native';
import { colors, spacing, radius, fontSize } from '../theme';
import { Expense, CreditCard, CATEGORY_ICONS } from '../types';
import { getExpenses, deleteExpense, getCreditCards } from '../database/database';
import AddExpenseModal from '../components/AddExpenseModal';
import { format } from 'date-fns';

export default function ExpensesScreen() {
  const [expenses, setExpenses] = useState<Expense[]>([]);
  const [cards, setCards] = useState<CreditCard[]>([]);
  const [modalVisible, setModalVisible] = useState(false);

  const load = useCallback(async () => {
    const [exp, cds] = await Promise.all([getExpenses(200), getCreditCards()]);
    setExpenses(exp);
    setCards(cds);
  }, []);

  useFocusEffect(useCallback(() => { load(); }, [load]));

  const handleDelete = (id: number) => {
    Alert.alert('Delete Expense', 'Are you sure?', [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Delete',
        style: 'destructive',
        onPress: async () => {
          await deleteExpense(id);
          load();
        },
      },
    ]);
  };

  const cardMap = Object.fromEntries(cards.map((c) => [c.id, c]));
  const totalThisMonth = expenses
    .filter((e) => e.date.startsWith(format(new Date(), 'yyyy-MM')))
    .reduce((s, e) => s + e.amount, 0);

  const renderItem = ({ item }: { item: Expense }) => {
    const card = item.card_id ? cardMap[item.card_id] : null;
    return (
      <TouchableOpacity
        style={styles.item}
        onLongPress={() => handleDelete(item.id)}
        activeOpacity={0.7}
      >
        <View style={styles.iconBox}>
          <Text style={styles.icon}>{CATEGORY_ICONS[item.category as keyof typeof CATEGORY_ICONS] ?? '📦'}</Text>
        </View>
        <View style={styles.itemInfo}>
          <Text style={styles.itemDesc} numberOfLines={1}>{item.description}</Text>
          <View style={styles.itemMeta}>
            <Text style={styles.itemCat}>{item.category}</Text>
            {card && (
              <View style={[styles.cardBadge, { backgroundColor: card.color + '22' }]}>
                <Text style={[styles.cardBadgeText, { color: card.color }]}>···{card.last_four}</Text>
              </View>
            )}
          </View>
        </View>
        <View style={styles.itemRight}>
          <Text style={styles.itemAmount}>-${item.amount.toFixed(2)}</Text>
          <Text style={styles.itemDate}>{format(new Date(item.date), 'MMM d')}</Text>
        </View>
      </TouchableOpacity>
    );
  };

  // Group by date
  const grouped: { title: string; data: Expense[] }[] = [];
  const seen = new Set<string>();
  for (const exp of expenses) {
    const day = format(new Date(exp.date), 'MMMM d, yyyy');
    if (!seen.has(day)) {
      seen.add(day);
      grouped.push({ title: day, data: [] });
    }
    grouped[grouped.length - 1].data.push(exp);
  }

  return (
    <SafeAreaView style={styles.container}>
      {/* Header */}
      <View style={styles.header}>
        <View>
          <Text style={styles.screenTitle}>Expenses</Text>
          <Text style={styles.headerSub}>
            This month: <Text style={styles.totalAmount}>${totalThisMonth.toFixed(2)}</Text>
          </Text>
        </View>
        <TouchableOpacity style={styles.addBtn} onPress={() => setModalVisible(true)}>
          <Text style={styles.addBtnText}>+ Add</Text>
        </TouchableOpacity>
      </View>

      {expenses.length === 0 ? (
        <View style={styles.empty}>
          <Text style={styles.emptyIcon}>💸</Text>
          <Text style={styles.emptyTitle}>No expenses yet</Text>
          <Text style={styles.emptyDesc}>Tap "+ Add" to log your first expense</Text>
        </View>
      ) : (
        <FlatList
          data={grouped}
          keyExtractor={(g) => g.title}
          contentContainerStyle={{ paddingBottom: 100 }}
          renderItem={({ item: group }) => (
            <View>
              <Text style={styles.groupHeader}>{group.title}</Text>
              {group.data.map((exp) => (
                <View key={exp.id}>{renderItem({ item: exp })}</View>
              ))}
            </View>
          )}
        />
      )}

      <AddExpenseModal
        visible={modalVisible}
        onClose={() => setModalVisible(false)}
        onSaved={load}
        cards={cards}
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
    paddingBottom: spacing.md,
  },
  screenTitle: {
    color: colors.text,
    fontSize: fontSize.xxl,
    fontWeight: '700',
  },
  headerSub: {
    color: colors.textMuted,
    fontSize: fontSize.sm,
    marginTop: 2,
  },
  totalAmount: {
    color: colors.expense,
    fontWeight: '700',
  },
  addBtn: {
    backgroundColor: colors.primary,
    borderRadius: radius.full,
    paddingVertical: spacing.sm,
    paddingHorizontal: spacing.md,
  },
  addBtnText: {
    color: colors.white,
    fontSize: fontSize.md,
    fontWeight: '700',
  },
  groupHeader: {
    color: colors.textDim,
    fontSize: fontSize.sm,
    fontWeight: '600',
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.sm,
    textTransform: 'uppercase',
    letterSpacing: 0.5,
  },
  item: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.surface,
    marginHorizontal: spacing.lg,
    marginBottom: spacing.sm,
    borderRadius: radius.md,
    padding: spacing.md,
    gap: spacing.md,
  },
  iconBox: {
    width: 44,
    height: 44,
    backgroundColor: colors.surfaceLight,
    borderRadius: radius.md,
    alignItems: 'center',
    justifyContent: 'center',
  },
  icon: { fontSize: 22 },
  itemInfo: { flex: 1 },
  itemDesc: {
    color: colors.text,
    fontSize: fontSize.md,
    fontWeight: '600',
    marginBottom: 3,
  },
  itemMeta: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  itemCat: {
    color: colors.textMuted,
    fontSize: fontSize.xs,
  },
  cardBadge: {
    borderRadius: radius.full,
    paddingHorizontal: 6,
    paddingVertical: 2,
  },
  cardBadgeText: {
    fontSize: fontSize.xs,
    fontWeight: '700',
  },
  itemRight: { alignItems: 'flex-end' },
  itemAmount: {
    color: colors.expense,
    fontSize: fontSize.md,
    fontWeight: '700',
  },
  itemDate: {
    color: colors.textDim,
    fontSize: fontSize.xs,
    marginTop: 2,
  },
  empty: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.sm,
  },
  emptyIcon: { fontSize: 56 },
  emptyTitle: {
    color: colors.text,
    fontSize: fontSize.lg,
    fontWeight: '700',
  },
  emptyDesc: {
    color: colors.textMuted,
    fontSize: fontSize.sm,
  },
});
