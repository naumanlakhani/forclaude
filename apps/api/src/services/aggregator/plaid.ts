import type {
  AggregatorAdapter,
  AggregatorLinkResult,
  AggregatorExchangeResult,
  AggregatorAccount,
  AggregatorTransaction,
  FetchTransactionsOptions,
  FetchTransactionsResult,
} from "./types.js";
import { mapPlaidAccountType, mapPlaidCategory } from "./normalizers.js";
import type { Env } from "../../env.js";

const PLAID_BASE_URLS: Record<string, string> = {
  sandbox: "https://sandbox.plaid.com",
  development: "https://development.plaid.com",
  production: "https://production.plaid.com",
};

export class PlaidAdapter implements AggregatorAdapter {
  readonly provider = "plaid" as const;
  private baseUrl: string;
  private clientId: string;
  private secret: string;

  constructor(env: Pick<Env, "PLAID_CLIENT_ID" | "PLAID_SECRET" | "PLAID_ENV">) {
    this.clientId = env.PLAID_CLIENT_ID;
    this.secret = env.PLAID_SECRET;
    this.baseUrl = PLAID_BASE_URLS[env.PLAID_ENV] ?? PLAID_BASE_URLS.sandbox;
  }

  private async request<T>(path: string, body: Record<string, unknown>): Promise<T> {
    const response = await fetch(`${this.baseUrl}${path}`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        client_id: this.clientId,
        secret: this.secret,
        ...body,
      }),
    });

    if (!response.ok) {
      const error = await response.json().catch(() => ({}));
      const code = (error as Record<string, unknown>).error_code ?? response.status;
      throw new PlaidError(
        `Plaid API error: ${code}`,
        code as string,
        response.status,
      );
    }

    return response.json() as Promise<T>;
  }

  async createLinkToken(
    userId: string,
    options?: { institutionId?: string },
  ): Promise<AggregatorLinkResult> {
    interface LinkTokenResponse {
      link_token: string;
      expiration: string;
    }

    const body: Record<string, unknown> = {
      user: { client_user_id: userId },
      client_name: "RewardWise",
      products: ["transactions"],
      country_codes: ["US"],
      language: "en",
    };

    if (options?.institutionId) {
      body.institution_id = options.institutionId;
    }

    const data = await this.request<LinkTokenResponse>(
      "/link/token/create",
      body,
    );

    return {
      linkToken: data.link_token,
      expiration: data.expiration,
    };
  }

  async exchangePublicToken(
    publicToken: string,
  ): Promise<AggregatorExchangeResult> {
    interface ExchangeResponse {
      access_token: string;
      item_id: string;
    }

    const data = await this.request<ExchangeResponse>(
      "/item/public_token/exchange",
      { public_token: publicToken },
    );

    // Fetch institution name
    let institutionName: string | null = null;
    try {
      const itemData = await this.request<{
        item: { institution_id: string | null };
      }>("/item/get", { access_token: data.access_token });

      if (itemData.item.institution_id) {
        const instData = await this.request<{
          institution: { name: string };
        }>("/institutions/get_by_id", {
          institution_id: itemData.item.institution_id,
          country_codes: ["US"],
        });
        institutionName = instData.institution.name;
      }
    } catch {
      // Non-critical — institution name is nice-to-have
    }

    return {
      providerConnectionId: data.item_id,
      accessToken: data.access_token,
      institutionName,
    };
  }

  async fetchAccounts(accessToken: string): Promise<AggregatorAccount[]> {
    interface AccountsResponse {
      accounts: PlaidAccount[];
    }
    interface PlaidAccount {
      account_id: string;
      name: string;
      official_name: string | null;
      type: string;
      subtype: string | null;
      mask: string | null;
    }

    const data = await this.request<AccountsResponse>("/accounts/get", {
      access_token: accessToken,
    });

    // Fetch institution name
    let institutionName = "Unknown Institution";
    try {
      const itemData = await this.request<{
        item: { institution_id: string | null };
      }>("/item/get", { access_token: accessToken });
      if (itemData.item.institution_id) {
        const instData = await this.request<{
          institution: { name: string };
        }>("/institutions/get_by_id", {
          institution_id: itemData.item.institution_id,
          country_codes: ["US"],
        });
        institutionName = instData.institution.name;
      }
    } catch {
      // fallback
    }

    return data.accounts.map((acc) => ({
      providerAccountId: acc.account_id,
      institutionName,
      accountName: acc.official_name ?? acc.name,
      type: mapPlaidAccountType(acc.type, acc.subtype),
      subtype: acc.subtype,
      last4: acc.mask?.slice(-4) ?? null,
      mask: acc.mask,
    }));
  }

  async fetchTransactions(
    accessToken: string,
    options: FetchTransactionsOptions,
  ): Promise<FetchTransactionsResult> {
    interface SyncResponse {
      added: PlaidTransaction[];
      modified: PlaidTransaction[];
      removed: { transaction_id: string }[];
      next_cursor: string;
      has_more: boolean;
    }
    interface PlaidTransaction {
      transaction_id: string;
      account_id: string;
      date: string;
      amount: number;
      name: string;
      merchant_name: string | null;
      personal_finance_category?: { primary: string; detailed: string } | null;
      category: string[] | null;
      payment_channel: string;
      pending: boolean;
      iso_currency_code: string | null;
      merchant_entity_id?: string | null;
    }

    // Use transactions/sync (cursor-based) — preferred over /get
    const body: Record<string, unknown> = {
      access_token: accessToken,
    };
    if (options.cursor) {
      body.cursor = options.cursor;
    } else {
      // First sync — we still pass cursor="" to start from beginning
      body.cursor = "";
    }
    body.count = 500;

    const data = await this.request<SyncResponse>("/transactions/sync", body);

    const added: AggregatorTransaction[] = data.added.map((tx) =>
      this.normalizeTransaction(tx),
    );
    const modified: AggregatorTransaction[] = data.modified.map((tx) =>
      this.normalizeTransaction(tx),
    );
    const removed = data.removed.map((r) => r.transaction_id);

    return {
      added,
      modified,
      removed,
      cursor: data.next_cursor || null,
      hasMore: data.has_more,
    };
  }

  private normalizeTransaction(tx: {
    transaction_id: string;
    account_id: string;
    date: string;
    amount: number;
    name: string;
    merchant_name: string | null;
    personal_finance_category?: { primary: string; detailed: string } | null;
    category: string[] | null;
    pending: boolean;
    iso_currency_code: string | null;
  }): AggregatorTransaction {
    // Plaid amounts: positive = debit (money out), which matches our convention
    return {
      providerTransactionId: tx.transaction_id,
      accountProviderAccountId: tx.account_id,
      date: new Date(tx.date),
      amount: tx.amount,
      description: tx.name,
      merchantName: tx.merchant_name,
      category: mapPlaidCategory(tx.category, null),
      mccCode: null, // Plaid doesn't expose MCC directly in sync
      pending: tx.pending,
      currency: tx.iso_currency_code ?? "USD",
    };
  }

  async removeConnection(accessToken: string): Promise<void> {
    await this.request("/item/remove", { access_token: accessToken });
  }
}

export class PlaidError extends Error {
  constructor(
    message: string,
    public readonly plaidCode: string,
    public readonly httpStatus: number,
  ) {
    super(message);
    this.name = "PlaidError";
  }
}
