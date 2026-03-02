import { z } from "zod";
import {
  AggregatorProvider,
  ConnectionStatus,
  AccountType,
  SpendCategory,
} from "./enums.js";

// --- Connection (Plaid or MX link) ---

export const Connection = z.object({
  id: z.string().uuid(),
  userId: z.string().uuid(),
  provider: AggregatorProvider,
  providerConnectionId: z.string(),
  institutionName: z.string().optional(),
  status: ConnectionStatus,
  lastRefresh: z.date().nullable(),
  reauthRequired: z.boolean().default(false),
  createdAt: z.date(),
  updatedAt: z.date(),
});
export type Connection = z.infer<typeof Connection>;

// --- Account ---

export const Account = z.object({
  id: z.string().uuid(),
  connectionId: z.string().uuid(),
  providerAccountId: z.string(),
  institutionName: z.string(),
  accountName: z.string(),
  type: AccountType,
  subtype: z.string().optional(),
  last4: z.string().length(4).optional(),
  mask: z.string().optional(),
  isIncluded: z.boolean().default(true),
  createdAt: z.date(),
});
export type Account = z.infer<typeof Account>;

// --- Transaction ---

export const Transaction = z.object({
  id: z.string().uuid(),
  accountId: z.string().uuid(),
  providerTransactionId: z.string(),
  date: z.date(),
  amount: z.number(), // positive = debit, negative = credit/refund
  description: z.string(),
  merchantName: z.string().nullable(),
  normalizedMerchantName: z.string().nullable(),
  category: SpendCategory.nullable(),
  mccCode: z.string().nullable(),
  pending: z.boolean().default(false),
  currency: z.string().default("USD"),
  createdAt: z.date(),
});
export type Transaction = z.infer<typeof Transaction>;

// --- User Merchant Override ---

export const UserMerchantOverride = z.object({
  id: z.string().uuid(),
  userId: z.string().uuid(),
  originalName: z.string(),
  correctedName: z.string().nullable(),
  correctedCategory: SpendCategory.nullable(),
  createdAt: z.date(),
});
export type UserMerchantOverride = z.infer<typeof UserMerchantOverride>;
