import * as SQLite from 'expo-sqlite';
import { Expense, Income, Budget, CreditCard, CardReward, ExpenseCategory } from '../types';

let db: SQLite.SQLiteDatabase | null = null;

export async function getDatabase(): Promise<SQLite.SQLiteDatabase> {
  if (!db) {
    db = await SQLite.openDatabaseAsync('finance.db');
    await initDatabase(db);
  }
  return db;
}

async function initDatabase(database: SQLite.SQLiteDatabase): Promise<void> {
  await database.execAsync(`
    PRAGMA journal_mode = WAL;

    CREATE TABLE IF NOT EXISTS expenses (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      amount REAL NOT NULL,
      category TEXT NOT NULL,
      description TEXT NOT NULL,
      date TEXT NOT NULL,
      card_id INTEGER
    );

    CREATE TABLE IF NOT EXISTS income (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      amount REAL NOT NULL,
      source TEXT NOT NULL,
      description TEXT NOT NULL,
      date TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS budgets (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      category TEXT NOT NULL,
      limit_amount REAL NOT NULL,
      month TEXT NOT NULL,
      UNIQUE(category, month)
    );

    CREATE TABLE IF NOT EXISTS credit_cards (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT NOT NULL,
      issuer TEXT NOT NULL,
      last_four TEXT NOT NULL,
      color TEXT NOT NULL DEFAULT '#6366f1'
    );

    CREATE TABLE IF NOT EXISTS card_rewards (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      card_id INTEGER NOT NULL,
      category TEXT NOT NULL,
      rate REAL NOT NULL,
      reward_type TEXT NOT NULL DEFAULT 'cashback',
      FOREIGN KEY (card_id) REFERENCES credit_cards(id) ON DELETE CASCADE
    );
  `);
}

// ─── Expenses ───────────────────────────────────────────────────────────────

export async function addExpense(
  amount: number,
  category: ExpenseCategory,
  description: string,
  date: string,
  cardId: number | null
): Promise<void> {
  const database = await getDatabase();
  const stmt = await database.prepareAsync(
    'INSERT INTO expenses (amount, category, description, date, card_id) VALUES (?, ?, ?, ?, ?)'
  );
  try {
    await stmt.executeAsync([amount, category, description, date, cardId]);
  } finally {
    await stmt.finalizeAsync();
  }
}

export async function getExpenses(limit = 100): Promise<Expense[]> {
  const database = await getDatabase();
  const stmt = await database.prepareAsync(
    'SELECT * FROM expenses ORDER BY date DESC LIMIT ?'
  );
  try {
    const result = await stmt.executeAsync<Expense>([limit]);
    return await result.getAllAsync();
  } finally {
    await stmt.finalizeAsync();
  }
}

export async function getExpensesByMonth(month: string): Promise<Expense[]> {
  const database = await getDatabase();
  const stmt = await database.prepareAsync(
    "SELECT * FROM expenses WHERE strftime('%Y-%m', date) = ? ORDER BY date DESC"
  );
  try {
    const result = await stmt.executeAsync<Expense>([month]);
    return await result.getAllAsync();
  } finally {
    await stmt.finalizeAsync();
  }
}

export async function deleteExpense(id: number): Promise<void> {
  const database = await getDatabase();
  const stmt = await database.prepareAsync('DELETE FROM expenses WHERE id = ?');
  try {
    await stmt.executeAsync([id]);
  } finally {
    await stmt.finalizeAsync();
  }
}

// ─── Income ─────────────────────────────────────────────────────────────────

export async function addIncome(
  amount: number,
  source: string,
  description: string,
  date: string
): Promise<void> {
  const database = await getDatabase();
  const stmt = await database.prepareAsync(
    'INSERT INTO income (amount, source, description, date) VALUES (?, ?, ?, ?)'
  );
  try {
    await stmt.executeAsync([amount, source, description, date]);
  } finally {
    await stmt.finalizeAsync();
  }
}

export async function getIncome(limit = 100): Promise<Income[]> {
  const database = await getDatabase();
  const stmt = await database.prepareAsync(
    'SELECT * FROM income ORDER BY date DESC LIMIT ?'
  );
  try {
    const result = await stmt.executeAsync<Income>([limit]);
    return await result.getAllAsync();
  } finally {
    await stmt.finalizeAsync();
  }
}

export async function getIncomeByMonth(month: string): Promise<Income[]> {
  const database = await getDatabase();
  const stmt = await database.prepareAsync(
    "SELECT * FROM income WHERE strftime('%Y-%m', date) = ? ORDER BY date DESC"
  );
  try {
    const result = await stmt.executeAsync<Income>([month]);
    return await result.getAllAsync();
  } finally {
    await stmt.finalizeAsync();
  }
}

export async function deleteIncome(id: number): Promise<void> {
  const database = await getDatabase();
  const stmt = await database.prepareAsync('DELETE FROM income WHERE id = ?');
  try {
    await stmt.executeAsync([id]);
  } finally {
    await stmt.finalizeAsync();
  }
}

// ─── Budgets ─────────────────────────────────────────────────────────────────

export async function upsertBudget(
  category: ExpenseCategory,
  limitAmount: number,
  month: string
): Promise<void> {
  const database = await getDatabase();
  const stmt = await database.prepareAsync(
    'INSERT INTO budgets (category, limit_amount, month) VALUES (?, ?, ?) ON CONFLICT(category, month) DO UPDATE SET limit_amount = excluded.limit_amount'
  );
  try {
    await stmt.executeAsync([category, limitAmount, month]);
  } finally {
    await stmt.finalizeAsync();
  }
}

export async function getBudgetsByMonth(month: string): Promise<Budget[]> {
  const database = await getDatabase();
  const stmt = await database.prepareAsync(
    'SELECT * FROM budgets WHERE month = ?'
  );
  try {
    const result = await stmt.executeAsync<Budget>([month]);
    return await result.getAllAsync();
  } finally {
    await stmt.finalizeAsync();
  }
}

export async function deleteBudget(id: number): Promise<void> {
  const database = await getDatabase();
  const stmt = await database.prepareAsync('DELETE FROM budgets WHERE id = ?');
  try {
    await stmt.executeAsync([id]);
  } finally {
    await stmt.finalizeAsync();
  }
}

// ─── Credit Cards ────────────────────────────────────────────────────────────

export async function addCreditCard(
  name: string,
  issuer: string,
  lastFour: string,
  color: string,
  rewards: { category: string; rate: number; reward_type: 'cashback' | 'points' | 'miles' }[]
): Promise<number> {
  const database = await getDatabase();
  let cardId = 0;

  await database.withTransactionAsync(async () => {
    const stmt = await database.prepareAsync(
      'INSERT INTO credit_cards (name, issuer, last_four, color) VALUES (?, ?, ?, ?)'
    );
    try {
      const result = await stmt.executeAsync<{ lastInsertRowId: number }>([name, issuer, lastFour, color]);
      cardId = result.lastInsertRowId;
    } finally {
      await stmt.finalizeAsync();
    }

    for (const reward of rewards) {
      const rewardStmt = await database.prepareAsync(
        'INSERT INTO card_rewards (card_id, category, rate, reward_type) VALUES (?, ?, ?, ?)'
      );
      try {
        await rewardStmt.executeAsync([cardId, reward.category, reward.rate, reward.reward_type]);
      } finally {
        await rewardStmt.finalizeAsync();
      }
    }
  });

  return cardId;
}

export async function getCreditCards(): Promise<CreditCard[]> {
  const database = await getDatabase();
  const stmt = await database.prepareAsync('SELECT * FROM credit_cards ORDER BY id ASC');
  try {
    const result = await stmt.executeAsync<CreditCard>([]);
    return await result.getAllAsync();
  } finally {
    await stmt.finalizeAsync();
  }
}

export async function getCardRewards(cardId: number): Promise<CardReward[]> {
  const database = await getDatabase();
  const stmt = await database.prepareAsync(
    'SELECT * FROM card_rewards WHERE card_id = ? ORDER BY rate DESC'
  );
  try {
    const result = await stmt.executeAsync<CardReward>([cardId]);
    return await result.getAllAsync();
  } finally {
    await stmt.finalizeAsync();
  }
}

export async function deleteCreditCard(id: number): Promise<void> {
  const database = await getDatabase();
  const stmt = await database.prepareAsync('DELETE FROM credit_cards WHERE id = ?');
  try {
    await stmt.executeAsync([id]);
  } finally {
    await stmt.finalizeAsync();
  }
}

export async function getBestCardForCategory(
  category: string,
  cards: CreditCard[]
): Promise<{ card: CreditCard; rate: number; rewardType: string } | null> {
  if (cards.length === 0) return null;

  const database = await getDatabase();
  const cardIds = cards.map((c) => c.id);
  const placeholders = cardIds.map(() => '?').join(',');

  const stmt = await database.prepareAsync(
    `SELECT cr.*, cc.name, cc.issuer, cc.last_four, cc.color
     FROM card_rewards cr
     JOIN credit_cards cc ON cc.id = cr.card_id
     WHERE (cr.category = ? OR cr.category = 'Other')
       AND cr.card_id IN (${placeholders})
     ORDER BY cr.rate DESC
     LIMIT 1`
  );
  try {
    const result = await stmt.executeAsync<CardReward & CreditCard & { rate: number; reward_type: string }>([
      category,
      ...cardIds,
    ]);
    const row = await result.getFirstAsync();
    if (!row) return null;

    const card = cards.find((c) => c.id === row.card_id)!;
    return { card, rate: row.rate, rewardType: row.reward_type };
  } finally {
    await stmt.finalizeAsync();
  }
}
