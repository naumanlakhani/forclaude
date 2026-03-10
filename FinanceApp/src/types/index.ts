export type ExpenseCategory =
  | 'Food & Dining'
  | 'Travel'
  | 'Gas & Fuel'
  | 'Groceries'
  | 'Shopping'
  | 'Entertainment'
  | 'Healthcare'
  | 'Utilities'
  | 'Rent & Housing'
  | 'Other';

export const EXPENSE_CATEGORIES: ExpenseCategory[] = [
  'Food & Dining',
  'Travel',
  'Gas & Fuel',
  'Groceries',
  'Shopping',
  'Entertainment',
  'Healthcare',
  'Utilities',
  'Rent & Housing',
  'Other',
];

export const CATEGORY_ICONS: Record<ExpenseCategory, string> = {
  'Food & Dining': '🍽️',
  'Travel': '✈️',
  'Gas & Fuel': '⛽',
  'Groceries': '🛒',
  'Shopping': '🛍️',
  'Entertainment': '🎬',
  'Healthcare': '🏥',
  'Utilities': '💡',
  'Rent & Housing': '🏠',
  'Other': '📦',
};

export interface Expense {
  id: number;
  amount: number;
  category: ExpenseCategory;
  description: string;
  date: string;
  card_id: number | null;
}

export interface Income {
  id: number;
  amount: number;
  source: string;
  description: string;
  date: string;
}

export interface Budget {
  id: number;
  category: ExpenseCategory;
  limit_amount: number;
  month: string; // YYYY-MM
}

export interface CreditCard {
  id: number;
  name: string;
  issuer: string;
  last_four: string;
  color: string;
}

export interface CardReward {
  id: number;
  card_id: number;
  category: string;
  rate: number;
  reward_type: 'cashback' | 'points' | 'miles';
}

export interface CardBenefit {
  card: CreditCard;
  rewards: CardReward[];
  bestFor: string[];
}

// Preset credit card data with their known rewards
export interface PresetCard {
  name: string;
  issuer: string;
  rewards: {
    category: string;
    rate: number;
    reward_type: 'cashback' | 'points' | 'miles';
  }[];
  annualFee: number;
  description: string;
}
