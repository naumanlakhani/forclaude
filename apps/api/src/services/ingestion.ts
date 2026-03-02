import type { PrismaClient } from "@rewardwise/db";
import type {
  AggregatorAdapter,
  AggregatorTransaction,
  AggregatorAccount,
} from "./aggregator/index.js";
import { applyMerchantAliases, applyUserOverrides } from "./merchant-normalization.js";

export interface IngestionResult {
  accountsUpserted: number;
  transactionsAdded: number;
  transactionsModified: number;
  transactionsRemoved: number;
}

/**
 * Upsert accounts from an aggregator into the database.
 * Uses (connectionId, providerAccountId) as the dedup key.
 */
export async function upsertAccounts(
  prisma: PrismaClient,
  connectionId: string,
  accounts: AggregatorAccount[],
): Promise<number> {
  let count = 0;

  for (const acc of accounts) {
    await prisma.account.upsert({
      where: {
        connectionId_providerAccountId: {
          connectionId,
          providerAccountId: acc.providerAccountId,
        },
      },
      create: {
        connectionId,
        providerAccountId: acc.providerAccountId,
        institutionName: acc.institutionName,
        accountName: acc.accountName,
        type: acc.type,
        subtype: acc.subtype,
        last4: acc.last4,
        mask: acc.mask,
      },
      update: {
        institutionName: acc.institutionName,
        accountName: acc.accountName,
        type: acc.type,
        subtype: acc.subtype,
        last4: acc.last4,
        mask: acc.mask,
      },
    });
    count++;
  }

  return count;
}

/**
 * Build a lookup map from providerAccountId -> internal account.id
 * for a given connection.
 */
async function buildAccountIdMap(
  prisma: PrismaClient,
  connectionId: string,
): Promise<Map<string, string>> {
  const accounts = await prisma.account.findMany({
    where: { connectionId },
    select: { id: true, providerAccountId: true },
  });
  return new Map(accounts.map((a) => [a.providerAccountId, a.id]));
}

/**
 * Ingest transactions from the aggregator.
 * Handles:
 *  - Dedup via (accountId, providerTransactionId) unique constraint
 *  - Pending → posted transition (update in place)
 *  - Merchant name normalization + user overrides
 *  - Removal of deleted transactions
 */
export async function ingestTransactions(
  prisma: PrismaClient,
  connectionId: string,
  userId: string,
  added: AggregatorTransaction[],
  modified: AggregatorTransaction[],
  removed: string[],
): Promise<Pick<IngestionResult, "transactionsAdded" | "transactionsModified" | "transactionsRemoved">> {
  const accountIdMap = await buildAccountIdMap(prisma, connectionId);

  let transactionsAdded = 0;
  let transactionsModified = 0;
  let transactionsRemoved = 0;

  // Process added transactions
  for (const tx of added) {
    const accountId = accountIdMap.get(tx.accountProviderAccountId);
    if (!accountId) continue; // account not tracked

    // Normalize merchant
    const normalizedName = applyMerchantAliases(tx.merchantName);
    const { merchantName: finalMerchant, category: finalCategory } =
      await applyUserOverrides(prisma, userId, normalizedName, tx.category);

    try {
      await prisma.transaction.upsert({
        where: {
          accountId_providerTransactionId: {
            accountId,
            providerTransactionId: tx.providerTransactionId,
          },
        },
        create: {
          accountId,
          providerTransactionId: tx.providerTransactionId,
          date: tx.date,
          amount: tx.amount,
          description: tx.description,
          merchantName: tx.merchantName,
          normalizedMerchantName: finalMerchant,
          category: finalCategory,
          mccCode: tx.mccCode,
          pending: tx.pending,
          currency: tx.currency,
        },
        update: {
          date: tx.date,
          amount: tx.amount,
          description: tx.description,
          merchantName: tx.merchantName,
          normalizedMerchantName: finalMerchant,
          category: finalCategory,
          mccCode: tx.mccCode,
          pending: tx.pending,
        },
      });
      transactionsAdded++;
    } catch (err) {
      // Log and continue — don't fail the entire batch for one bad transaction
      console.error(`Failed to upsert transaction ${tx.providerTransactionId}:`, err);
    }
  }

  // Process modified transactions
  for (const tx of modified) {
    const accountId = accountIdMap.get(tx.accountProviderAccountId);
    if (!accountId) continue;

    const normalizedName = applyMerchantAliases(tx.merchantName);
    const { merchantName: finalMerchant, category: finalCategory } =
      await applyUserOverrides(prisma, userId, normalizedName, tx.category);

    try {
      await prisma.transaction.updateMany({
        where: {
          accountId,
          providerTransactionId: tx.providerTransactionId,
        },
        data: {
          date: tx.date,
          amount: tx.amount,
          description: tx.description,
          merchantName: tx.merchantName,
          normalizedMerchantName: finalMerchant,
          category: finalCategory,
          mccCode: tx.mccCode,
          pending: tx.pending,
        },
      });
      transactionsModified++;
    } catch (err) {
      console.error(`Failed to update transaction ${tx.providerTransactionId}:`, err);
    }
  }

  // Process removed transactions
  if (removed.length > 0) {
    const allAccountIds = [...accountIdMap.values()];
    const result = await prisma.transaction.deleteMany({
      where: {
        accountId: { in: allAccountIds },
        providerTransactionId: { in: removed },
      },
    });
    transactionsRemoved = result.count;
  }

  return { transactionsAdded, transactionsModified, transactionsRemoved };
}

/**
 * Full sync: fetch all transactions using the aggregator adapter,
 * paginating through all available data.
 */
export async function fullSync(
  prisma: PrismaClient,
  adapter: AggregatorAdapter,
  connectionId: string,
  userId: string,
  accessToken: string,
  options: { startDate: Date; endDate: Date; cursor?: string },
): Promise<IngestionResult> {
  // 1. Fetch and upsert accounts
  const aggAccounts = await adapter.fetchAccounts(accessToken);
  const accountsUpserted = await upsertAccounts(prisma, connectionId, aggAccounts);

  // 2. Load existing sync cursor (for Plaid incremental sync)
  const connection = await prisma.connection.findUnique({
    where: { id: connectionId },
    select: { syncCursor: true },
  });

  // 3. Paginate through all transactions
  let totalAdded = 0;
  let totalModified = 0;
  let totalRemoved = 0;
  let cursor = options.cursor ?? connection?.syncCursor ?? undefined;
  let hasMore = true;

  while (hasMore) {
    const result = await adapter.fetchTransactions(accessToken, {
      startDate: options.startDate,
      endDate: options.endDate,
      cursor: cursor ?? undefined,
    });

    const ingested = await ingestTransactions(
      prisma,
      connectionId,
      userId,
      result.added,
      result.modified,
      result.removed,
    );

    totalAdded += ingested.transactionsAdded;
    totalModified += ingested.transactionsModified;
    totalRemoved += ingested.transactionsRemoved;

    cursor = result.cursor ?? undefined;
    hasMore = result.hasMore;

    // Persist cursor for resumability (Plaid sync cursor)
    if (cursor) {
      await prisma.connection.update({
        where: { id: connectionId },
        data: { syncCursor: cursor },
      });
    }
  }

  // 3. Mark connection as refreshed
  await prisma.connection.update({
    where: { id: connectionId },
    data: {
      lastRefresh: new Date(),
      status: "active",
      reauthRequired: false,
    },
  });

  return {
    accountsUpserted,
    transactionsAdded: totalAdded,
    transactionsModified: totalModified,
    transactionsRemoved: totalRemoved,
  };
}
