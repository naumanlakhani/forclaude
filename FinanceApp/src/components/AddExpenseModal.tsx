import React, { useState, useEffect } from 'react';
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
import { ExpenseCategory, EXPENSE_CATEGORIES, CATEGORY_ICONS, CreditCard } from '../types';
import { addExpense, getBestCardForCategory } from '../database/database';
import { format } from 'date-fns';

interface Props {
  visible: boolean;
  onClose: () => void;
  onSaved: () => void;
  cards: CreditCard[];
}

export default function AddExpenseModal({ visible, onClose, onSaved, cards }: Props) {
  const [amount, setAmount] = useState('');
  const [category, setCategory] = useState<ExpenseCategory>('Food & Dining');
  const [description, setDescription] = useState('');
  const [selectedCardId, setSelectedCardId] = useState<number | null>(null);
  const [bestCard, setBestCard] = useState<{ card: CreditCard; rate: number; rewardType: string } | null>(null);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (cards.length > 0) {
      getBestCardForCategory(category, cards).then(setBestCard);
    }
  }, [category, cards]);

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
      await addExpense(parsed, category, description.trim(), new Date().toISOString(), selectedCardId);
      setAmount('');
      setDescription('');
      setSelectedCardId(null);
      onSaved();
      onClose();
    } catch (e) {
      Alert.alert('Error', 'Failed to save expense.');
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
          <Text style={styles.title}>Add Expense</Text>

          {/* Amount */}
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

          {/* Description */}
          <TextInput
            style={styles.input}
            placeholder="Description"
            placeholderTextColor={colors.textDim}
            value={description}
            onChangeText={setDescription}
          />

          {/* Category */}
          <Text style={styles.label}>Category</Text>
          <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.categoryScroll}>
            {EXPENSE_CATEGORIES.map((cat) => (
              <TouchableOpacity
                key={cat}
                onPress={() => setCategory(cat)}
                style={[styles.categoryChip, category === cat && styles.categoryChipActive]}
              >
                <Text style={styles.categoryIcon}>{CATEGORY_ICONS[cat]}</Text>
                <Text style={[styles.categoryLabel, category === cat && styles.categoryLabelActive]}>
                  {cat}
                </Text>
              </TouchableOpacity>
            ))}
          </ScrollView>

          {/* Best card suggestion */}
          {bestCard && (
            <View style={styles.cardSuggestion}>
              <Text style={styles.cardSuggestionText}>
                💡 Best card:{' '}
                <Text style={{ color: colors.primary, fontWeight: '700' }}>
                  {bestCard.card.issuer} {bestCard.card.name}
                </Text>{' '}
                earns {bestCard.rate}
                {bestCard.rewardType === 'cashback' ? '%' : 'x'}{' '}
                {bestCard.rewardType} on {category}
              </Text>
            </View>
          )}

          {/* Card selector */}
          {cards.length > 0 && (
            <>
              <Text style={styles.label}>Paid with</Text>
              <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.categoryScroll}>
                <TouchableOpacity
                  onPress={() => setSelectedCardId(null)}
                  style={[styles.cardChip, selectedCardId === null && styles.cardChipActive]}
                >
                  <Text style={styles.cardChipText}>Cash/Debit</Text>
                </TouchableOpacity>
                {cards.map((card) => (
                  <TouchableOpacity
                    key={card.id}
                    onPress={() => setSelectedCardId(card.id)}
                    style={[
                      styles.cardChip,
                      { borderColor: card.color },
                      selectedCardId === card.id && { backgroundColor: card.color },
                    ]}
                  >
                    <Text
                      style={[styles.cardChipText, selectedCardId === card.id && { color: '#fff' }]}
                    >
                      ···{card.last_four}
                    </Text>
                  </TouchableOpacity>
                ))}
              </ScrollView>
            </>
          )}

          {/* Actions */}
          <View style={styles.actions}>
            <TouchableOpacity style={styles.cancelBtn} onPress={onClose}>
              <Text style={styles.cancelBtnText}>Cancel</Text>
            </TouchableOpacity>
            <TouchableOpacity style={styles.saveBtn} onPress={handleSave} disabled={saving}>
              <Text style={styles.saveBtnText}>{saving ? 'Saving…' : 'Save Expense'}</Text>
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
    borderTopLeftRadius: radius.xl,
    borderTopRightRadius: radius.xl,
    padding: spacing.lg,
    paddingBottom: spacing.xxl,
  },
  handle: {
    width: 40,
    height: 4,
    backgroundColor: colors.surfaceLight,
    borderRadius: radius.full,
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
    borderRadius: radius.md,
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
  categoryScroll: {
    marginBottom: spacing.md,
  },
  categoryChip: {
    backgroundColor: colors.surfaceLight,
    borderRadius: radius.full,
    paddingVertical: spacing.sm,
    paddingHorizontal: spacing.md,
    marginRight: spacing.sm,
    alignItems: 'center',
    flexDirection: 'row',
    gap: 4,
    borderWidth: 1,
    borderColor: 'transparent',
  },
  categoryChipActive: {
    backgroundColor: colors.primary + '22',
    borderColor: colors.primary,
  },
  categoryIcon: { fontSize: 16 },
  categoryLabel: {
    color: colors.textMuted,
    fontSize: fontSize.sm,
  },
  categoryLabelActive: {
    color: colors.primary,
    fontWeight: '600',
  },
  cardSuggestion: {
    backgroundColor: colors.primary + '15',
    borderRadius: radius.md,
    padding: spacing.md,
    marginBottom: spacing.md,
    borderLeftWidth: 3,
    borderLeftColor: colors.primary,
  },
  cardSuggestionText: {
    color: colors.textMuted,
    fontSize: fontSize.sm,
    lineHeight: 18,
  },
  cardChip: {
    borderRadius: radius.full,
    paddingVertical: spacing.sm,
    paddingHorizontal: spacing.md,
    marginRight: spacing.sm,
    borderWidth: 1,
    borderColor: colors.border,
  },
  cardChipActive: {
    backgroundColor: colors.surfaceLight,
  },
  cardChipText: {
    color: colors.textMuted,
    fontSize: fontSize.sm,
    fontWeight: '600',
  },
  actions: {
    flexDirection: 'row',
    gap: spacing.md,
    marginTop: spacing.md,
  },
  cancelBtn: {
    flex: 1,
    backgroundColor: colors.surfaceLight,
    borderRadius: radius.md,
    padding: spacing.md,
    alignItems: 'center',
  },
  cancelBtnText: {
    color: colors.textMuted,
    fontSize: fontSize.md,
    fontWeight: '600',
  },
  saveBtn: {
    flex: 2,
    backgroundColor: colors.primary,
    borderRadius: radius.md,
    padding: spacing.md,
    alignItems: 'center',
  },
  saveBtnText: {
    color: colors.white,
    fontSize: fontSize.md,
    fontWeight: '700',
  },
});
