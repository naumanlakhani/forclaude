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
import { Income } from '../types';
import { getIncome, deleteIncome } from '../database/database';
import AddIncomeModal from '../components/AddIncomeModal';
import { format } from 'date-fns';

const SOURCE_ICONS: Record<string, string> = {
  Salary: '💼',
  Freelance: '💻',
  Investment: '📈',
  Rental: '🏘️',
  Business: '🏢',
  Gift: '🎁',
  Other: '💵',
};

export default function IncomeScreen() {
  const [incomeList, setIncomeList] = useState<Income[]>([]);
  const [modalVisible, setModalVisible] = useState(false);

  const load = useCallback(async () => {
    const data = await getIncome(200);
    setIncomeList(data);
  }, []);

  useFocusEffect(useCallback(() => { load(); }, [load]));

  const handleDelete = (id: number) => {
    Alert.alert('Delete Income', 'Are you sure?', [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Delete',
        style: 'destructive',
        onPress: async () => {
          await deleteIncome(id);
          load();
        },
      },
    ]);
  };

  const totalThisMonth = incomeList
    .filter((i) => i.date.startsWith(format(new Date(), 'yyyy-MM')))
    .reduce((s, i) => s + i.amount, 0);

  const grouped: { title: string; data: Income[] }[] = [];
  const seen = new Set<string>();
  for (const inc of incomeList) {
    const day = format(new Date(inc.date), 'MMMM d, yyyy');
    if (!seen.has(day)) {
      seen.add(day);
      grouped.push({ title: day, data: [] });
    }
    grouped[grouped.length - 1].data.push(inc);
  }

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.header}>
        <View>
          <Text style={styles.screenTitle}>Income</Text>
          <Text style={styles.headerSub}>
            This month: <Text style={styles.totalAmount}>${totalThisMonth.toFixed(2)}</Text>
          </Text>
        </View>
        <TouchableOpacity style={styles.addBtn} onPress={() => setModalVisible(true)}>
          <Text style={styles.addBtnText}>+ Add</Text>
        </TouchableOpacity>
      </View>

      {incomeList.length === 0 ? (
        <View style={styles.empty}>
          <Text style={styles.emptyIcon}>💰</Text>
          <Text style={styles.emptyTitle}>No income logged yet</Text>
          <Text style={styles.emptyDesc}>Tap "+ Add" to record income</Text>
        </View>
      ) : (
        <FlatList
          data={grouped}
          keyExtractor={(g) => g.title}
          contentContainerStyle={{ paddingBottom: 100 }}
          renderItem={({ item: group }) => (
            <View>
              <Text style={styles.groupHeader}>{group.title}</Text>
              {group.data.map((inc) => (
                <TouchableOpacity
                  key={inc.id}
                  style={styles.item}
                  onLongPress={() => handleDelete(inc.id)}
                  activeOpacity={0.7}
                >
                  <View style={styles.iconBox}>
                    <Text style={styles.icon}>{SOURCE_ICONS[inc.source] ?? '💵'}</Text>
                  </View>
                  <View style={styles.itemInfo}>
                    <Text style={styles.itemDesc} numberOfLines={1}>{inc.description}</Text>
                    <Text style={styles.itemSource}>{inc.source}</Text>
                  </View>
                  <View style={styles.itemRight}>
                    <Text style={styles.itemAmount}>+${inc.amount.toFixed(2)}</Text>
                    <Text style={styles.itemDate}>{format(new Date(inc.date), 'MMM d')}</Text>
                  </View>
                </TouchableOpacity>
              ))}
            </View>
          )}
        />
      )}

      <AddIncomeModal
        visible={modalVisible}
        onClose={() => setModalVisible(false)}
        onSaved={load}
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
  totalAmount: { color: colors.income, fontWeight: '700' },
  addBtn: {
    backgroundColor: colors.success,
    borderRadius: radius.full,
    paddingVertical: spacing.sm,
    paddingHorizontal: spacing.md,
  },
  addBtnText: { color: colors.white, fontSize: fontSize.md, fontWeight: '700' },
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
    backgroundColor: colors.success + '20',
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
  itemSource: { color: colors.textMuted, fontSize: fontSize.xs },
  itemRight: { alignItems: 'flex-end' },
  itemAmount: { color: colors.income, fontSize: fontSize.md, fontWeight: '700' },
  itemDate: { color: colors.textDim, fontSize: fontSize.xs, marginTop: 2 },
  empty: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.sm,
  },
  emptyIcon: { fontSize: 56 },
  emptyTitle: { color: colors.text, fontSize: fontSize.lg, fontWeight: '700' },
  emptyDesc: { color: colors.textMuted, fontSize: fontSize.sm },
});
