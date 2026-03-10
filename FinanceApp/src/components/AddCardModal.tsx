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
import { colors, spacing, fontSize } from '../theme';
import { addCreditCard } from '../database/database';
import { PRESET_CARDS, CARD_COLORS } from '../data/creditCards';

interface Props {
  visible: boolean;
  onClose: () => void;
  onSaved: () => void;
}

export default function AddCardModal({ visible, onClose, onSaved }: Props) {
  const [mode, setMode] = useState<'preset' | 'custom'>('preset');
  const [selectedPreset, setSelectedPreset] = useState(0);
  const [lastFour, setLastFour] = useState('');
  const [selectedColor, setSelectedColor] = useState(CARD_COLORS[0]);
  const [customName, setCustomName] = useState('');
  const [customIssuer, setCustomIssuer] = useState('');
  const [saving, setSaving] = useState(false);

  const handleSave = async () => {
    if (!lastFour || lastFour.length !== 4 || !/^\d+$/.test(lastFour)) {
      Alert.alert('Invalid card', 'Please enter the last 4 digits of your card.');
      return;
    }

    setSaving(true);
    try {
      if (mode === 'preset') {
        const preset = PRESET_CARDS[selectedPreset];
        await addCreditCard(preset.name, preset.issuer, lastFour, selectedColor, preset.rewards);
      } else {
        if (!customName.trim() || !customIssuer.trim()) {
          Alert.alert('Missing info', 'Please enter card name and issuer.');
          setSaving(false);
          return;
        }
        await addCreditCard(customName.trim(), customIssuer.trim(), lastFour, selectedColor, [
          { category: 'Other', rate: 1, reward_type: 'cashback' },
        ]);
      }
      setLastFour('');
      setCustomName('');
      setCustomIssuer('');
      onSaved();
      onClose();
    } catch {
      Alert.alert('Error', 'Failed to save card.');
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
          <ScrollView showsVerticalScrollIndicator={false}>
            <View style={styles.handle} />
            <Text style={styles.title}>Add Credit Card</Text>

            {/* Mode toggle */}
            <View style={styles.modeRow}>
              <TouchableOpacity
                style={[styles.modeBtn, mode === 'preset' && styles.modeBtnActive]}
                onPress={() => setMode('preset')}
              >
                <Text style={[styles.modeBtnText, mode === 'preset' && styles.modeBtnTextActive]}>
                  Popular Cards
                </Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={[styles.modeBtn, mode === 'custom' && styles.modeBtnActive]}
                onPress={() => setMode('custom')}
              >
                <Text style={[styles.modeBtnText, mode === 'custom' && styles.modeBtnTextActive]}>
                  Custom
                </Text>
              </TouchableOpacity>
            </View>

            {mode === 'preset' ? (
              <>
                <Text style={styles.label}>Select Card</Text>
                {PRESET_CARDS.map((card, index) => (
                  <TouchableOpacity
                    key={index}
                    onPress={() => setSelectedPreset(index)}
                    style={[styles.presetCard, selectedPreset === index && styles.presetCardActive]}
                  >
                    <View style={styles.presetCardHeader}>
                      <Text style={styles.presetCardName}>
                        {card.issuer} {card.name}
                      </Text>
                      <Text style={styles.presetCardFee}>
                        {card.annualFee === 0 ? 'No fee' : `$${card.annualFee}/yr`}
                      </Text>
                    </View>
                    <Text style={styles.presetCardDesc}>{card.description}</Text>
                    <View style={styles.rewardChips}>
                      {card.rewards.slice(0, 3).map((r, i) => (
                        <View key={i} style={styles.rewardChip}>
                          <Text style={styles.rewardChipText}>
                            {r.rate}{r.reward_type === 'cashback' ? '%' : 'x'} {r.category}
                          </Text>
                        </View>
                      ))}
                    </View>
                  </TouchableOpacity>
                ))}
              </>
            ) : (
              <>
                <TextInput
                  style={styles.input}
                  placeholder="Card name (e.g. Sapphire Preferred)"
                  placeholderTextColor={colors.textDim}
                  value={customName}
                  onChangeText={setCustomName}
                />
                <TextInput
                  style={styles.input}
                  placeholder="Issuer (e.g. Chase)"
                  placeholderTextColor={colors.textDim}
                  value={customIssuer}
                  onChangeText={setCustomIssuer}
                />
              </>
            )}

            {/* Last four digits */}
            <Text style={[styles.label, { marginTop: spacing.md }]}>Last 4 digits</Text>
            <TextInput
              style={styles.input}
              placeholder="1234"
              placeholderTextColor={colors.textDim}
              keyboardType="number-pad"
              maxLength={4}
              value={lastFour}
              onChangeText={setLastFour}
            />

            {/* Color */}
            <Text style={styles.label}>Card Color</Text>
            <View style={styles.colorRow}>
              {CARD_COLORS.map((c) => (
                <TouchableOpacity
                  key={c}
                  onPress={() => setSelectedColor(c)}
                  style={[
                    styles.colorSwatch,
                    { backgroundColor: c },
                    selectedColor === c && styles.colorSwatchActive,
                  ]}
                />
              ))}
            </View>

            <View style={styles.actions}>
              <TouchableOpacity style={styles.cancelBtn} onPress={onClose}>
                <Text style={styles.cancelBtnText}>Cancel</Text>
              </TouchableOpacity>
              <TouchableOpacity style={styles.saveBtn} onPress={handleSave} disabled={saving}>
                <Text style={styles.saveBtnText}>{saving ? 'Saving…' : 'Add Card'}</Text>
              </TouchableOpacity>
            </View>
          </ScrollView>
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
    maxHeight: '90%',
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
    fontSize: 20,
    fontWeight: '700',
    marginBottom: spacing.md,
  },
  modeRow: {
    flexDirection: 'row',
    backgroundColor: colors.surfaceLight,
    borderRadius: 12,
    padding: 4,
    marginBottom: spacing.md,
  },
  modeBtn: {
    flex: 1,
    padding: spacing.sm,
    borderRadius: 10,
    alignItems: 'center',
  },
  modeBtnActive: {
    backgroundColor: colors.primary,
  },
  modeBtnText: {
    color: colors.textMuted,
    fontSize: 14,
    fontWeight: '600',
  },
  modeBtnTextActive: { color: colors.white },
  label: {
    color: colors.textMuted,
    fontSize: 12,
    fontWeight: '600',
    marginBottom: spacing.sm,
    textTransform: 'uppercase',
    letterSpacing: 0.5,
  },
  presetCard: {
    backgroundColor: colors.surfaceLight,
    borderRadius: 12,
    padding: spacing.md,
    marginBottom: spacing.sm,
    borderWidth: 1,
    borderColor: 'transparent',
  },
  presetCardActive: {
    borderColor: colors.primary,
    backgroundColor: colors.primary + '15',
  },
  presetCardHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 4,
  },
  presetCardName: {
    color: colors.text,
    fontSize: 14,
    fontWeight: '700',
    flex: 1,
  },
  presetCardFee: {
    color: colors.textMuted,
    fontSize: 12,
  },
  presetCardDesc: {
    color: colors.textMuted,
    fontSize: 12,
    marginBottom: spacing.sm,
    lineHeight: 16,
  },
  rewardChips: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 4,
  },
  rewardChip: {
    backgroundColor: colors.primary + '22',
    borderRadius: 999,
    paddingHorizontal: 8,
    paddingVertical: 2,
  },
  rewardChipText: {
    color: colors.primary,
    fontSize: 11,
    fontWeight: '600',
  },
  input: {
    backgroundColor: colors.surfaceLight,
    color: colors.text,
    borderRadius: 12,
    padding: spacing.md,
    fontSize: 15,
    marginBottom: spacing.md,
  },
  colorRow: {
    flexDirection: 'row',
    gap: 8,
    marginBottom: spacing.md,
  },
  colorSwatch: {
    width: 32,
    height: 32,
    borderRadius: 999,
  },
  colorSwatchActive: {
    borderWidth: 3,
    borderColor: colors.white,
    transform: [{ scale: 1.2 }],
  },
  actions: {
    flexDirection: 'row',
    gap: spacing.md,
    marginTop: spacing.sm,
  },
  cancelBtn: {
    flex: 1,
    backgroundColor: colors.surfaceLight,
    borderRadius: 12,
    padding: spacing.md,
    alignItems: 'center',
  },
  cancelBtnText: { color: colors.textMuted, fontSize: 15, fontWeight: '600' },
  saveBtn: {
    flex: 2,
    backgroundColor: colors.primary,
    borderRadius: 12,
    padding: spacing.md,
    alignItems: 'center',
  },
  saveBtnText: { color: colors.white, fontSize: 15, fontWeight: '700' },
});
