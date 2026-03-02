import type { AccountType, SpendCategory } from "@rewardwise/shared";

/**
 * Provider-agnostic types for financial aggregator data.
 * Both Plaid and MX adapters normalize their responses into these shapes.
 */

export interface AggregatorLinkResult {
  linkToken: string;
  expiration: string;
}

export interface AggregatorExchangeResult {
  providerConnectionId: string; // Plaid: item_id, MX: member_guid
  accessToken: string; // Plaid: access_token, MX: not applicable (uses member_guid)
  institutionName: string | null;
}

export interface AggregatorAccount {
  providerAccountId: string;
  institutionName: string;
  accountName: string;
  type: AccountType;
  subtype: string | null;
  last4: string | null;
  mask: string | null;
}

export interface AggregatorTransaction {
  providerTransactionId: string;
  accountProviderAccountId: string; // links back to AggregatorAccount.providerAccountId
  date: Date;
  amount: number; // positive = debit, negative = credit/refund
  description: string;
  merchantName: string | null;
  category: SpendCategory | null;
  mccCode: string | null;
  pending: boolean;
  currency: string;
}

export interface FetchTransactionsOptions {
  startDate: Date;
  endDate: Date;
  cursor?: string; // for Plaid sync cursor
}

export interface FetchTransactionsResult {
  added: AggregatorTransaction[];
  modified: AggregatorTransaction[];
  removed: string[]; // providerTransactionIds
  cursor: string | null; // Plaid: next cursor, MX: pagination token
  hasMore: boolean;
}

/**
 * Common interface for financial data aggregators.
 * Plaid and MX implement this interface, keeping upstream code provider-agnostic.
 */
export interface AggregatorAdapter {
  readonly provider: "plaid" | "mx";

  /** Create a link/connect token for the frontend widget */
  createLinkToken(userId: string, options?: { institutionId?: string }): Promise<AggregatorLinkResult>;

  /** Exchange the public token (Plaid) or confirm connection (MX) */
  exchangePublicToken(publicToken: string): Promise<AggregatorExchangeResult>;

  /** Fetch accounts for a connection */
  fetchAccounts(accessToken: string): Promise<AggregatorAccount[]>;

  /**
   * Fetch transactions. Uses cursor-based sync for Plaid,
   * date-range pagination for MX.
   */
  fetchTransactions(
    accessToken: string,
    options: FetchTransactionsOptions,
  ): Promise<FetchTransactionsResult>;

  /** Remove connection / revoke access */
  removeConnection(accessToken: string): Promise<void>;
}
