import React, { useState, useCallback } from 'react';
import {
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  StyleSheet,
  SafeAreaView,
  Alert,
  TextInput,
} from 'react-native';
import { useFocusEffect } from '@react-navigation/native';
import { colors, spacing, radius, fontSize } from '../theme';
import { CreditCard, CardReward, EXPENSE_CATEGORIES, CATEGORY_ICONS, ExpenseCategory } from '../types';
import { getCreditCards, getCardRewards, deleteCreditCard } from '../database/database';
import AddCardModal from '../components/AddCardModal';
import { PRESET_CARDS } from '../data/creditCards';

export default function CreditCardsScreen() {
  const [cards, setCards] = useState<CreditCard[]>([]);
  const [allRewards, setAllRewards] = useState<Record<number, CardReward[]>>({});
  const [modalVisible, setModalVisible] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [activeTab, setActiveTab] = useState<'my-cards' | 'optimizer' | 'search'>('my-cards');

  const load = useCallback(async () => {
    const cds = await getCreditCards();
    setCards(cds);
    const rewardsMap: Record<number, CardReward[]> = {};
    for (const card of cds) {
      rewardsMap[card.id] = await getCardRewards(card.id);
    }
    setAllRewards(rewardsMap);
  }, []);

  useFocusEffect(useCallback(() => { load(); }, [load]));

  const handleDelete = (id: number) => {
    Alert.alert('Remove Card', 'Remove this card from your wallet?', [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Remove',
        style: 'destructive',
        onPress: async () => {
          await deleteCreditCard(id);
          load();
        },
      },
    ]);
  };

  // Optimizer: best card per category
  const getBestCardForCat = (category: string) => {
    let best: { card: CreditCard; reward: CardReward } | null = null;
    for (const card of cards) {
      const rewards = allRewards[card.id] ?? [];
      const match = rewards.find((r) => r.category === category)
        ?? rewards.find((r) => r.category === 'Other');
      if (match && (!best || match.rate > best.reward.rate)) {
        best = { card, reward: match };
      }
    }
    return best;
  };

  // Search filtered preset cards
  const filteredPresets = PRESET_CARDS.filter((p) =>
    searchQuery
      ? `${p.name} ${p.issuer}`.toLowerCase().includes(searchQuery.toLowerCase())
        || p.rewards.some((r) => r.category.toLowerCase().includes(searchQuery.toLowerCase()))
      : true
  );

  return (
    <SafeAreaView style={styles.container}>
      {/* Header */}
      <View style={styles.header}>
        <Text style={styles.screenTitle}>Cards</Text>
        <TouchableOpacity style={styles.addBtn} onPress={() => setModalVisible(true)}>
          <Text style={styles.addBtnText}>+ Add Card</Text>
        </TouchableOpacity>
      </View>

      {/* Tabs */}
      <View style={styles.tabRow}>
        {(['my-cards', 'optimizer', 'search'] as const).map((tab) => (
          <TouchableOpacity
            key={tab}
            style={[styles.tab, activeTab === tab && styles.tabActive]}
            onPress={() => setActiveTab(tab)}
          >
            <Text style={[styles.tabText, activeTab === tab && styles.tabTextActive]}>
              {tab === 'my-cards' ? 'My Cards' : tab === 'optimizer' ? '⚡ Optimizer' : '🔍 Search'}
            </Text>
          </TouchableOpacity>
        ))}
      </View>

      <ScrollView contentContainerStyle={{ paddingBottom: 100 }} showsVerticalScrollIndicator={false}>
        {/* ── My Cards tab ── */}
        {activeTab === 'my-cards' && (
          <View style={styles.section}>
            {cards.length === 0 ? (
              <View style={styles.empty}>
                <Text style={styles.emptyIcon}>💳</Text>
                <Text style={styles.emptyTitle}>No cards added</Text>
                <Text style={styles.emptyDesc}>Add your credit cards to see reward suggestions</Text>
              </View>
            ) : (
              cards.map((card) => {
                const rewards = allRewards[card.id] ?? [];
                const topRewards = rewards.slice(0, 4);
                return (
                  <TouchableOpacity
                    key={card.id}
                    style={[styles.cardVisual, { borderColor: card.color + '66' }]}
                    onLongPress={() => handleDelete(card.id)}
                    activeOpacity={0.85}
                  >
                    <View style={[styles.cardGradient, { backgroundColor: card.color }]}>
                      <View style={styles.cardTopRow}>
                        <Text style={styles.cardIssuer}>{card.issuer}</Text>
                        <Text style={styles.cardChip}>▣</Text>
                      </View>
                      <Text style={styles.cardNumber}>•••• •••• •••• {card.last_four}</Text>
                      <Text style={styles.cardName}>{card.name}</Text>
                    </View>
                    <View style={styles.cardRewardsSection}>
                      <Text style={styles.rewardsLabel}>Rewards</Text>
                      <View style={styles.rewardGrid}>
                        {topRewards.map((r) => (
                          <View key={r.id} style={styles.rewardItem}>
                            <Text style={styles.rewardIcon}>
                              {CATEGORY_ICONS[r.category as ExpenseCategory] ?? '📦'}
                            </Text>
                            <Text style={styles.rewardRate} numberOfLines={1}>
                              {r.rate}{r.reward_type === 'cashback' ? '%' : 'x'}
                            </Text>
                            <Text style={styles.rewardCat} numberOfLines={1}>
                              {r.category.split(' ')[0]}
                            </Text>
                          </View>
                        ))}
                      </View>
                    </View>
                  </TouchableOpacity>
                );
              })
            )}
          </View>
        )}

        {/* ── Optimizer tab ── */}
        {activeTab === 'optimizer' && (
          <View style={styles.section}>
            {cards.length === 0 ? (
              <View style={styles.empty}>
                <Text style={styles.emptyIcon}>⚡</Text>
                <Text style={styles.emptyTitle}>Add cards first</Text>
                <Text style={styles.emptyDesc}>Add your cards to see which earns the most for each category</Text>
              </View>
            ) : (
              <>
                <Text style={styles.optimizerHint}>
                  Best card to use for each spending category based on your wallet
                </Text>
                {EXPENSE_CATEGORIES.map((cat) => {
                  const best = getBestCardForCat(cat);
                  return (
                    <View key={cat} style={styles.optimizerRow}>
                      <View style={styles.optimizerLeft}>
                        <Text style={styles.optimizerIcon}>{CATEGORY_ICONS[cat]}</Text>
                        <Text style={styles.optimizerCat}>{cat}</Text>
                      </View>
                      {best ? (
                        <View style={styles.optimizerRight}>
                          <View
                            style={[styles.optimizerCardBadge, { backgroundColor: best.card.color + '22' }]}
                          >
                            <Text style={[styles.optimizerCardName, { color: best.card.color }]}>
                              {best.card.issuer} ···{best.card.last_four}
                            </Text>
                          </View>
                          <Text style={styles.optimizerRate}>
                            {best.reward.rate}
                            {best.reward.reward_type === 'cashback' ? '%' : 'x'}{' '}
                            {best.reward.reward_type}
                          </Text>
                        </View>
                      ) : (
                        <Text style={styles.optimizerNoCard}>No card</Text>
                      )}
                    </View>
                  );
                })}
              </>
            )}
          </View>
        )}

        {/* ── Search tab ── */}
        {activeTab === 'search' && (
          <View style={styles.section}>
            <Text style={styles.searchHint}>
              Browse popular credit cards and their rewards. Tap any card to add it to your wallet.
            </Text>
            <TextInput
              style={styles.searchInput}
              placeholder="Search cards or categories…"
              placeholderTextColor={colors.textDim}
              value={searchQuery}
              onChangeText={setSearchQuery}
            />
            {filteredPresets.map((preset, i) => (
              <View key={i} style={styles.presetItem}>
                <View style={styles.presetHeader}>
                  <View>
                    <Text style={styles.presetName}>
                      {preset.issuer} {preset.name}
                    </Text>
                    <Text style={styles.presetFee}>
                      {preset.annualFee === 0 ? 'No annual fee' : `$${preset.annualFee}/year`}
                    </Text>
                  </View>
                  <TouchableOpacity
                    style={styles.presetAddBtn}
                    onPress={() => setModalVisible(true)}
                  >
                    <Text style={styles.presetAddBtnText}>+ Add</Text>
                  </TouchableOpacity>
                </View>
                <Text style={styles.presetDesc}>{preset.description}</Text>
                <View style={styles.rewardChipsRow}>
                  {preset.rewards
                    .filter((r) => r.category !== 'Other')
                    .map((r, j) => (
                      <View key={j} style={styles.rewardChip}>
                        <Text style={styles.rewardChipText}>
                          {CATEGORY_ICONS[r.category as ExpenseCategory] ?? '📦'} {r.rate}
                          {r.reward_type === 'cashback' ? '%' : 'x'} {r.category}
                        </Text>
                      </View>
                    ))}
                </View>
              </View>
            ))}
          </View>
        )}
      </ScrollView>

      <AddCardModal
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
    paddingBottom: spacing.sm,
  },
  screenTitle: { color: colors.text, fontSize: fontSize.xxl, fontWeight: '700' },
  addBtn: {
    backgroundColor: colors.primary,
    borderRadius: radius.full,
    paddingVertical: spacing.sm,
    paddingHorizontal: spacing.md,
  },
  addBtnText: { color: colors.white, fontSize: fontSize.sm, fontWeight: '700' },
  tabRow: {
    flexDirection: 'row',
    marginHorizontal: spacing.lg,
    backgroundColor: colors.surface,
    borderRadius: radius.md,
    padding: 4,
    marginBottom: spacing.md,
  },
  tab: {
    flex: 1,
    padding: spacing.sm,
    borderRadius: radius.sm,
    alignItems: 'center',
  },
  tabActive: { backgroundColor: colors.primary },
  tabText: { color: colors.textMuted, fontSize: fontSize.xs, fontWeight: '600' },
  tabTextActive: { color: colors.white },
  section: { paddingHorizontal: spacing.lg },
  empty: {
    alignItems: 'center',
    paddingTop: 60,
    gap: spacing.sm,
  },
  emptyIcon: { fontSize: 56 },
  emptyTitle: { color: colors.text, fontSize: fontSize.lg, fontWeight: '700' },
  emptyDesc: { color: colors.textMuted, fontSize: fontSize.sm, textAlign: 'center' },
  cardVisual: {
    borderRadius: radius.lg,
    marginBottom: spacing.md,
    overflow: 'hidden',
    borderWidth: 1,
    backgroundColor: colors.surface,
  },
  cardGradient: {
    padding: spacing.lg,
    minHeight: 120,
    justifyContent: 'space-between',
  },
  cardTopRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  cardIssuer: {
    color: 'rgba(255,255,255,0.8)',
    fontSize: fontSize.sm,
    fontWeight: '600',
    letterSpacing: 1,
    textTransform: 'uppercase',
  },
  cardChip: { color: 'rgba(255,255,255,0.6)', fontSize: 22 },
  cardNumber: {
    color: colors.white,
    fontSize: fontSize.md,
    fontWeight: '300',
    letterSpacing: 2,
    marginTop: spacing.md,
  },
  cardName: {
    color: 'rgba(255,255,255,0.9)',
    fontSize: fontSize.sm,
    fontWeight: '700',
    marginTop: 4,
    textTransform: 'uppercase',
    letterSpacing: 1,
  },
  cardRewardsSection: { padding: spacing.md },
  rewardsLabel: {
    color: colors.textMuted,
    fontSize: fontSize.xs,
    fontWeight: '600',
    textTransform: 'uppercase',
    letterSpacing: 0.5,
    marginBottom: spacing.sm,
  },
  rewardGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm },
  rewardItem: {
    backgroundColor: colors.surfaceLight,
    borderRadius: radius.sm,
    padding: spacing.sm,
    alignItems: 'center',
    minWidth: 64,
  },
  rewardIcon: { fontSize: 18 },
  rewardRate: { color: colors.primary, fontSize: fontSize.sm, fontWeight: '700' },
  rewardCat: { color: colors.textMuted, fontSize: 10, marginTop: 2 },
  optimizerHint: {
    color: colors.textMuted,
    fontSize: fontSize.sm,
    marginBottom: spacing.md,
    lineHeight: 18,
  },
  optimizerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.surface,
    borderRadius: radius.md,
    padding: spacing.md,
    marginBottom: spacing.sm,
  },
  optimizerLeft: { flexDirection: 'row', alignItems: 'center', gap: 8, flex: 1 },
  optimizerIcon: { fontSize: 20 },
  optimizerCat: { color: colors.text, fontSize: fontSize.sm, fontWeight: '600' },
  optimizerRight: { alignItems: 'flex-end', gap: 4 },
  optimizerCardBadge: { borderRadius: radius.full, paddingHorizontal: 8, paddingVertical: 3 },
  optimizerCardName: { fontSize: 11, fontWeight: '700' },
  optimizerRate: { color: colors.textMuted, fontSize: 11 },
  optimizerNoCard: { color: colors.textDim, fontSize: fontSize.xs },
  searchHint: {
    color: colors.textMuted,
    fontSize: fontSize.sm,
    marginBottom: spacing.md,
    lineHeight: 18,
  },
  searchInput: {
    backgroundColor: colors.surface,
    color: colors.text,
    borderRadius: radius.md,
    padding: spacing.md,
    fontSize: fontSize.md,
    marginBottom: spacing.md,
    borderWidth: 1,
    borderColor: colors.border,
  },
  presetItem: {
    backgroundColor: colors.surface,
    borderRadius: radius.md,
    padding: spacing.md,
    marginBottom: spacing.sm,
  },
  presetHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: 4,
  },
  presetName: { color: colors.text, fontSize: fontSize.md, fontWeight: '700' },
  presetFee: { color: colors.textMuted, fontSize: fontSize.xs, marginTop: 2 },
  presetAddBtn: {
    backgroundColor: colors.primary + '22',
    borderRadius: radius.full,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.xs,
  },
  presetAddBtnText: { color: colors.primary, fontSize: fontSize.sm, fontWeight: '700' },
  presetDesc: { color: colors.textMuted, fontSize: fontSize.sm, lineHeight: 18, marginBottom: spacing.sm },
  rewardChipsRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 4 },
  rewardChip: {
    backgroundColor: colors.primary + '15',
    borderRadius: radius.full,
    paddingHorizontal: 8,
    paddingVertical: 3,
  },
  rewardChipText: { color: colors.primary, fontSize: 11, fontWeight: '600' },
});
