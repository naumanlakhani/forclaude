import type {
  AggregatorAdapter,
  AggregatorLinkResult,
  AggregatorExchangeResult,
  AggregatorAccount,
  AggregatorTransaction,
  FetchTransactionsOptions,
  FetchTransactionsResult,
} from "./types.js";
import { mapMxAccountType, mapMxCategory } from "./normalizers.js";
import type { Env } from "../../env.js";

const MX_BASE_URLS: Record<string, string> = {
  sandbox: "https://int-api.mx.com",
  production: "https://api.mx.com",
};

export class MxAdapter implements AggregatorAdapter {
  readonly provider = "mx" as const;
  private baseUrl: string;
  private authHeader: string;

  constructor(env: Pick<Env, "MX_CLIENT_ID" | "MX_API_KEY" | "MX_ENV">) {
    this.baseUrl = MX_BASE_URLS[env.MX_ENV] ?? MX_BASE_URLS.sandbox;
    // MX uses HTTP Basic Auth: client_id:api_key
    this.authHeader =
      "Basic " +
      Buffer.from(`${env.MX_CLIENT_ID}:${env.MX_API_KEY}`).toString("base64");
  }

  private async request<T>(
    method: string,
    path: string,
    body?: Record<string, unknown>,
  ): Promise<T> {
    const response = await fetch(`${this.baseUrl}${path}`, {
      method,
      headers: {
        "Content-Type": "application/json",
        Accept: "application/vnd.mx.api.v1+json",
        Authorization: this.authHeader,
      },
      ...(body ? { body: JSON.stringify(body) } : {}),
    });

    if (!response.ok) {
      const error = await response.json().catch(() => ({}));
      throw new MxError(
        `MX API error: ${response.status}`,
        response.status,
        error,
      );
    }

    // 204 No Content
    if (response.status === 204) return {} as T;

    return response.json() as Promise<T>;
  }

  async createLinkToken(
    userId: string,
    _options?: { institutionId?: string },
  ): Promise<AggregatorLinkResult> {
    // MX uses a "connect widget" URL. First ensure user exists.
    await this.ensureUser(userId);

    interface WidgetResponse {
      widget_url: { url: string; type: string };
    }

    const data = await this.request<WidgetResponse>(
      "POST",
      `/users/${userId}/widget_urls`,
      {
        widget_url: {
          widget_type: "connect_widget",
          mode: "verification",
          ui_message_version: 4,
          include_transactions: true,
        },
      },
    );

    return {
      linkToken: data.widget_url.url,
      expiration: new Date(Date.now() + 10 * 60 * 1000).toISOString(), // ~10 min
    };
  }

  async exchangePublicToken(
    memberGuid: string,
  ): Promise<AggregatorExchangeResult> {
    // MX doesn't use a public/access token exchange like Plaid.
    // The member_guid (from the connect widget callback) IS the connection identifier.
    // Parse "userId:memberGuid" format
    const parts = memberGuid.split(":");
    const userId = parts.length > 1 ? parts[0] : "";
    const guid = parts.length > 1 ? parts[1] : memberGuid;

    let institutionName: string | null = null;

    if (userId) {
      try {
        interface MemberResponse {
          member: { institution_code: string; name: string };
        }
        const memberData = await this.request<MemberResponse>(
          "GET",
          `/users/${userId}/members/${guid}`,
        );
        institutionName = memberData.member.name || null;
      } catch {
        // non-critical
      }
    }

    return {
      providerConnectionId: guid,
      accessToken: memberGuid, // We store the full "userId:memberGuid" as our token
      institutionName,
    };
  }

  async fetchAccounts(accessToken: string): Promise<AggregatorAccount[]> {
    const { userId, memberGuid } = this.parseAccessToken(accessToken);

    interface AccountsResponse {
      accounts: MxAccount[];
    }
    interface MxAccount {
      guid: string;
      name: string;
      type: string;
      subtype: string | null;
      institution_code: string;
      last_four: string | null;
    }

    const data = await this.request<AccountsResponse>(
      "GET",
      `/users/${userId}/members/${memberGuid}/accounts`,
    );

    // Get institution name
    let institutionName = "Unknown Institution";
    try {
      interface MemberResponse {
        member: { name: string };
      }
      const member = await this.request<MemberResponse>(
        "GET",
        `/users/${userId}/members/${memberGuid}`,
      );
      institutionName = member.member.name || institutionName;
    } catch {
      // fallback
    }

    return data.accounts.map((acc) => ({
      providerAccountId: acc.guid,
      institutionName,
      accountName: acc.name,
      type: mapMxAccountType(acc.type),
      subtype: acc.subtype,
      last4: acc.last_four?.slice(-4) ?? null,
      mask: acc.last_four,
    }));
  }

  async fetchTransactions(
    accessToken: string,
    options: FetchTransactionsOptions,
  ): Promise<FetchTransactionsResult> {
    const { userId, memberGuid } = this.parseAccessToken(accessToken);

    const fromDate = options.startDate.toISOString().split("T")[0];
    const toDate = options.endDate.toISOString().split("T")[0];
    const page = options.cursor ? parseInt(options.cursor, 10) : 1;
    const recordsPerPage = 250;

    interface TransactionsResponse {
      transactions: MxTransaction[];
      pagination: { current_page: number; total_pages: number };
    }
    interface MxTransaction {
      guid: string;
      account_guid: string;
      date: string;
      amount: number;
      description: string;
      original_description: string;
      merchant_category_code: number | null;
      top_level_category: string | null;
      category: string | null;
      status: string;
      currency_code: string;
      is_expense: boolean;
    }

    const data = await this.request<TransactionsResponse>(
      "GET",
      `/users/${userId}/members/${memberGuid}/transactions` +
        `?from_date=${fromDate}&to_date=${toDate}` +
        `&page=${page}&records_per_page=${recordsPerPage}`,
    );

    const added: AggregatorTransaction[] = data.transactions.map((tx) => ({
      providerTransactionId: tx.guid,
      accountProviderAccountId: tx.account_guid,
      date: new Date(tx.date),
      // MX: positive amounts already mean money out when is_expense is true
      amount: tx.is_expense ? Math.abs(tx.amount) : -Math.abs(tx.amount),
      description: tx.description || tx.original_description,
      merchantName: tx.description !== tx.original_description ? tx.description : null,
      category: mapMxCategory(
        tx.top_level_category,
        tx.category,
        tx.merchant_category_code?.toString() ?? null,
      ),
      mccCode: tx.merchant_category_code?.toString() ?? null,
      pending: tx.status === "PENDING",
      currency: tx.currency_code || "USD",
    }));

    const hasMore = data.pagination.current_page < data.pagination.total_pages;

    return {
      added,
      modified: [], // MX doesn't have a modify concept in basic pagination
      removed: [],
      cursor: hasMore ? (page + 1).toString() : null,
      hasMore,
    };
  }

  async removeConnection(accessToken: string): Promise<void> {
    const { userId, memberGuid } = this.parseAccessToken(accessToken);
    await this.request(
      "DELETE",
      `/users/${userId}/members/${memberGuid}`,
    );
  }

  private async ensureUser(userId: string): Promise<void> {
    try {
      await this.request("GET", `/users/${userId}`);
    } catch {
      // User doesn't exist in MX — create them
      await this.request("POST", "/users", {
        user: { id: userId },
      });
    }
  }

  private parseAccessToken(token: string): {
    userId: string;
    memberGuid: string;
  } {
    const parts = token.split(":");
    if (parts.length !== 2) {
      throw new MxError("Invalid MX access token format — expected userId:memberGuid", 400, {});
    }
    return { userId: parts[0], memberGuid: parts[1] };
  }
}

export class MxError extends Error {
  constructor(
    message: string,
    public readonly httpStatus: number,
    public readonly details: unknown,
  ) {
    super(message);
    this.name = "MxError";
  }
}
