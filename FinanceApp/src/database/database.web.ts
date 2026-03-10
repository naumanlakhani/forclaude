// Web-compatible in-memory database stub
// Metro automatically uses this file instead of database.ts on web platform
import { Expense, Income, Budget, CreditCard, CardReward, ExpenseCategory } from '../types';

let expenses: Expense[] = [];
let incomeList: Income[] = [];
let budgets: Budget[] = [];
let cards: CreditCard[] = [];
let cardRewards: CardReward[] = [];
let nextId = 1;

const id = () => nextId++;

export async function getDatabase() { return null; }

// ─── Expenses ────────────────────────────────────────────────────────────────

export async function addExpense(
  amount: number, category: ExpenseCategory, description: string,
  date: string, cardId: number | null
): Promise<void> {
  expenses.unshift({ id: id(), amount, category, description, date, card_id: cardId });
}

export async function getExpenses(limit = 100): Promise<Expense[]> {
  return expenses.slice(0, limit);
}

export async function getExpensesByMonth(month: string): Promise<Expense[]> {
  return expenses.filter(e => e.date.startsWith(month));
}

export async function deleteExpense(expId: number): Promise<void> {
  expenses = expenses.filter(e => e.id !== expId);
}

// ─── Income ──────────────────────────────────────────────────────────────────

export async function addIncome(
  amount: number, source: string, description: string, date: string
): Promise<void> {
  incomeList.unshift({ id: id(), amount, source, description, date });
}

export async function getIncome(limit = 100): Promise<Income[]> {
  return incomeList.slice(0, limit);
}

export async function getIncomeByMonth(month: string): Promise<Income[]> {
  return incomeList.filter(i => i.date.startsWith(month));
}

export async function deleteIncome(incId: number): Promise<void> {
  incomeList = incomeList.filter(i => i.id !== incId);
}

// ─── Budgets ─────────────────────────────────────────────────────────────────

export async function upsertBudget(
  category: ExpenseCategory, limitAmount: number, month: string
): Promise<void> {
  const existing = budgets.find(b => b.category === category && b.month === month);
  if (existing) {
    existing.limit_amount = limitAmount;
  } else {
    budgets.push({ id: id(), category, limit_amount: limitAmount, month });
  }
}

export async function getBudgetsByMonth(month: string): Promise<Budget[]> {
  return budgets.filter(b => b.month === month);
}

export async function deleteBudget(budgetId: number): Promise<void> {
  budgets = budgets.filter(b => b.id !== budgetId);
}

// ─── Credit Cards ─────────────────────────────────────────────────────────────

export async function addCreditCard(
  name: string, issuer: string, lastFour: string, color: string,
  rewards: { category: string; rate: number; reward_type: 'cashback' | 'points' | 'miles' }[]
): Promise<number> {
  const cardId = id();
  cards.push({ id: cardId, name, issuer, last_four: lastFour, color });
  rewards.forEach(r => cardRewards.push({ id: id(), card_id: cardId, ...r }));
  return cardId;
}

export async function getCreditCards(): Promise<CreditCard[]> {
  return [...cards];
}

export async function getCardRewards(cardId: number): Promise<CardReward[]> {
  return cardRewards.filter(r => r.card_id === cardId).sort((a, b) => b.rate - a.rate);
}

export async function deleteCreditCard(cardId: number): Promise<void> {
  cards = cards.filter(c => c.id !== cardId);
  cardRewards = cardRewards.filter(r => r.card_id !== cardId);
}

export async function getBestCardForCategory(
  category: string, userCards: CreditCard[]
): Promise<{ card: CreditCard; rate: number; rewardType: string } | null> {
  if (userCards.length === 0) return null;
  const cardIds = new Set(userCards.map(c => c.id));
  const relevant = cardRewards
    .filter(r => cardIds.has(r.card_id) && (r.category === category || r.category === 'Other'))
    .sort((a, b) => b.rate - a.rate);
  if (!relevant[0]) return null;
  const card = userCards.find(c => c.id === relevant[0].card_id)!;
  return { card, rate: relevant[0].rate, rewardType: relevant[0].reward_type };
}
