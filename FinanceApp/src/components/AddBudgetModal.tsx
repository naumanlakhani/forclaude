import React, { useState } from 'react';
import {
  Modal,
  View,
  Text,
  TextInput,
  TouchableOpacity,
  StyleSheet,
  ScrollView,
  KeyboardAvoidingView,
  Platform,
  Alert,
} from 'react-native';
import { colors, spacing, radius, fontSize } from '../theme';
import { ExpenseCategory, EXPENSE_CATEGORIES, CATEGORY_ICONS } from '../types';
import { upsertBudget } from '../database/database';
import { format } from 'date-fns';

interface Props {
  visible: boolean;
  onClose: () => void;
  onSaved: () => void;
  month: string;
  existingCategories: ExpenseCategory[];
}

export default function AddBudgetModal({ visible, onClose, onSaved, month, existingCategories }: Props) {
  const [amount, setAmount] = useState('');
  const [category, setCategory] = useState<ExpenseCategory>('Food & Dining');
  const [saving, setSaving] = useState(false);

  const handleSave = async () => {
    const parsed = parseFloat(amount);
    if (!amount || isNaN(parsed) || parsed <= 0) {
      Alert.alert('Invalid amount', 'Please enter a valid budget limit.');
      return;
    }

    setSaving(true);
    try {
      await upsertBudget(category, parsed, month);
      setAmount('');
      onSaved();
      onClose();
    } catch {
      Alert.alert('Error', 'Failed to save budget.');
    } finally {
      setSaving(false);
    }
  };

  const monthLabel = format(new Date(month + '-01'), 'MMMM yyyy');

  return (
    <Modal visible={visible} animationType="slide" transparent>
      <KeyboardAvoidingView
        style={styles.overlay}
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
      >
        <View style={styles.sheet}>
          <View style={styles.handle} />
          <Text style={styles.title}>Set Budget</Text>
          <Text style={styles.subtitle}>{monthLabel}</Text>

          <View style={styles.amountRow}>
            <Text style={styles.currencySymbol}>$</Text>
            <TextInput
              style={styles.amountInput}
              placeholder="0.00"
              placeholderTextColor={colors.textDim}
              keyboardType="decimal-pad"
              value={amount}
              onChangeText={setAmount}
              autoFocus
            />
          </View>

          <Text style={styles.label}>Category</Text>
          <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.scroll}>
            {EXPENSE_CATEGORIES.map((cat) => (
              <TouchableOpacity
                key={cat}
                onPress={() => setCategory(cat)}
                style={[styles.chip, category === cat && styles.chipActive]}
              >
                <Text style={styles.chipIcon}>{CATEGORY_ICONS[cat]}</Text>
                <Text style={[styles.chipLabel, category === cat && styles.chipLabelActive]}>
                  {cat}
                </Text>
                {existingCategories.includes(cat) && (
                  <Text style={styles.editBadge}>edit</Text>
                )}
              </TouchableOpacity>
            ))}
          </ScrollView>

          <View style={styles.actions}>
            <TouchableOpacity style={styles.cancelBtn} onPress={onClose}>
              <Text style={styles.cancelBtnText}>Cancel</Text>
            </TouchableOpacity>
            <TouchableOpacity style={styles.saveBtn} onPress={handleSave} disabled={saving}>
              <Text style={styles.saveBtnText}>{saving ? 'Saving…' : 'Set Budget'}</Text>
            </TouchableOpacity>
          </View>
        </View>
      </KeyboardAvoidingView>
    </Modal>
  );
}

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.6)',
    justifyContent: 'flex-end',
  },
  sheet: {
    backgroundColor: colors.surface,
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    padding: spacing.lg,
    paddingBottom: spacing.xxl,
  },
  handle: {
    width: 40,
    height: 4,
    backgroundColor: colors.surfaceLight,
    borderRadius: 999,
    alignSelf: 'center',
    marginBottom: spacing.md,
  },
  title: {
    color: colors.text,
    fontSize: fontSize.xl,
    fontWeight: '700',
  },
  subtitle: {
    color: colors.textMuted,
    fontSize: fontSize.sm,
    marginBottom: spacing.md,
  },
  amountRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: spacing.md,
  },
  currencySymbol: {
    color: colors.warning,
    fontSize: 32,
    fontWeight: '700',
    marginRight: spacing.sm,
  },
  amountInput: {
    flex: 1,
    color: colors.text,
    fontSize: 40,
    fontWeight: '700',
  },
  label: {
    color: colors.textMuted,
    fontSize: fontSize.sm,
    fontWeight: '600',
    marginBottom: spacing.sm,
    textTransform: 'uppercase',
    letterSpacing: 0.5,
  },
  scroll: { marginBottom: spacing.md },
  chip: {
    backgroundColor: colors.surfaceLight,
    borderRadius: 999,
    paddingVertical: spacing.sm,
    paddingHorizontal: spacing.md,
    marginRight: spacing.sm,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    borderWidth: 1,
    borderColor: 'transparent',
  },
  chipActive: {
    backgroundColor: colors.warning + '22',
    borderColor: colors.warning,
  },
  chipIcon: { fontSize: 16 },
  chipLabel: { color: colors.textMuted, fontSize: fontSize.sm },
  chipLabelActive: { color: colors.warning, fontWeight: '600' },
  editBadge: {
    color: colors.textDim,
    fontSize: 9,
    backgroundColor: colors.surfaceLight,
    paddingHorizontal: 4,
    borderRadius: 4,
  },
  actions: {
    flexDirection: 'row',
    gap: spacing.md,
    marginTop: spacing.md,
  },
  cancelBtn: {
    flex: 1,
    backgroundColor: colors.surfaceLight,
    borderRadius: 12,
    padding: spacing.md,
    alignItems: 'center',
  },
  cancelBtnText: { color: colors.textMuted, fontSize: fontSize.md, fontWeight: '600' },
  saveBtn: {
    flex: 2,
    backgroundColor: colors.warning,
    borderRadius: 12,
    padding: spacing.md,
    alignItems: 'center',
  },
  saveBtnText: { color: colors.white, fontSize: fontSize.md, fontWeight: '700' },
});
