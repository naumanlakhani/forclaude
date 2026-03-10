import React, { useState } from 'react';
import {
  Modal,
  View,
  Text,
  TextInput,
  TouchableOpacity,
  StyleSheet,
  KeyboardAvoidingView,
  Platform,
  Alert,
  ScrollView,
} from 'react-native';
import { colors, spacing, radius, fontSize } from '../theme';
import { addIncome } from '../database/database';

interface Props {
  visible: boolean;
  onClose: () => void;
  onSaved: () => void;
}

const INCOME_SOURCES = ['Salary', 'Freelance', 'Investment', 'Rental', 'Business', 'Gift', 'Other'];
const SOURCE_ICONS: Record<string, string> = {
  Salary: '💼',
  Freelance: '💻',
  Investment: '📈',
  Rental: '🏘️',
  Business: '🏢',
  Gift: '🎁',
  Other: '💵',
};

export default function AddIncomeModal({ visible, onClose, onSaved }: Props) {
  const [amount, setAmount] = useState('');
  const [source, setSource] = useState('Salary');
  const [description, setDescription] = useState('');
  const [saving, setSaving] = useState(false);

  const handleSave = async () => {
    const parsed = parseFloat(amount);
    if (!amount || isNaN(parsed) || parsed <= 0) {
      Alert.alert('Invalid amount', 'Please enter a valid positive amount.');
      return;
    }
    if (!description.trim()) {
      Alert.alert('Missing description', 'Please add a brief description.');
      return;
    }

    setSaving(true);
    try {
      await addIncome(parsed, source, description.trim(), new Date().toISOString());
      setAmount('');
      setDescription('');
      onSaved();
      onClose();
    } catch {
      Alert.alert('Error', 'Failed to save income.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <Modal visible={visible} animationType="slide" transparent>
      <KeyboardAvoidingView
        style={styles.overlay}
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
      >
        <View style={styles.sheet}>
          <View style={styles.handle} />
          <Text style={styles.title}>Add Income</Text>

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

          <TextInput
            style={styles.input}
            placeholder="Description (e.g. Monthly salary)"
            placeholderTextColor={colors.textDim}
            value={description}
            onChangeText={setDescription}
          />

          <Text style={styles.label}>Source</Text>
          <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.scroll}>
            {INCOME_SOURCES.map((src) => (
              <TouchableOpacity
                key={src}
                onPress={() => setSource(src)}
                style={[styles.chip, source === src && styles.chipActive]}
              >
                <Text style={styles.chipIcon}>{SOURCE_ICONS[src]}</Text>
                <Text style={[styles.chipLabel, source === src && styles.chipLabelActive]}>{src}</Text>
              </TouchableOpacity>
            ))}
          </ScrollView>

          <View style={styles.actions}>
            <TouchableOpacity style={styles.cancelBtn} onPress={onClose}>
              <Text style={styles.cancelBtnText}>Cancel</Text>
            </TouchableOpacity>
            <TouchableOpacity style={styles.saveBtn} onPress={handleSave} disabled={saving}>
              <Text style={styles.saveBtnText}>{saving ? 'Saving…' : 'Save Income'}</Text>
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
    marginBottom: spacing.md,
  },
  amountRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: spacing.md,
  },
  currencySymbol: {
    color: colors.success,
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
  input: {
    backgroundColor: colors.surfaceLight,
    color: colors.text,
    borderRadius: 12,
    padding: spacing.md,
    fontSize: fontSize.md,
    marginBottom: spacing.md,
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
    backgroundColor: colors.success + '22',
    borderColor: colors.success,
  },
  chipIcon: { fontSize: 16 },
  chipLabel: { color: colors.textMuted, fontSize: fontSize.sm },
  chipLabelActive: { color: colors.success, fontWeight: '600' },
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
    backgroundColor: colors.success,
    borderRadius: 12,
    padding: spacing.md,
    alignItems: 'center',
  },
  saveBtnText: { color: colors.white, fontSize: fontSize.md, fontWeight: '700' },
});
