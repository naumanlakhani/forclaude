import { Worker, type Job } from "bullmq";
import { prisma } from "@rewardwise/db";
import { createAggregatorAdapter } from "../services/aggregator/index.js";
import { fullSync } from "../services/ingestion.js";
import { env } from "../env.js";
import { getRedisConfig, type TransactionRefreshJob } from "./index.js";

/**
 * Worker that processes transaction refresh jobs.
 * Triggered by webhooks (Plaid/MX), scheduled refreshes, or manual backfill requests.
 */
export function startTransactionRefreshWorker() {
  const worker = new Worker<TransactionRefreshJob>(
    "transaction-refresh",
    async (job: Job<TransactionRefreshJob>) => {
      const { connectionId, userId, provider, trigger, startDate, endDate } =
        job.data;

      job.log(`Starting refresh for connection=${connectionId} trigger=${trigger}`);

      // Fetch connection from DB
      const connection = await prisma.connection.findUnique({
        where: { id: connectionId },
      });

      if (!connection) {
        job.log(`Connection ${connectionId} not found — skipping`);
        return;
      }

      if (connection.status === "disconnected") {
        job.log(`Connection ${connectionId} is disconnected — skipping`);
        return;
      }

      // Determine access token
      let accessToken: string;
      if (provider === "mx") {
        accessToken = job.data.accessToken ?? `${userId}:${connection.providerConnectionId}`;
      } else {
        // Plaid: use stored access token (encrypted in production)
        if (!connection.accessToken) {
          job.log(`No access token stored for Plaid connection ${connectionId}`);
          return;
        }
        accessToken = connection.accessToken;
      }

      const adapter = createAggregatorAdapter(provider, env);

      // Default: last 90 days. Backfill can override.
      const end = endDate ? new Date(endDate) : new Date();
      const start = startDate
        ? new Date(startDate)
        : new Date(Date.now() - 90 * 24 * 60 * 60 * 1000);

      try {
        const result = await fullSync(prisma, adapter, connectionId, userId, accessToken, {
          startDate: start,
          endDate: end,
        });

        job.log(
          `Sync complete: ${result.accountsUpserted} accounts, ` +
            `${result.transactionsAdded} added, ` +
            `${result.transactionsModified} modified, ` +
            `${result.transactionsRemoved} removed`,
        );

        return result;
      } catch (err) {
        // Check for re-auth required errors
        const message = err instanceof Error ? err.message : String(err);
        if (
          message.includes("ITEM_LOGIN_REQUIRED") ||
          message.includes("reauth") ||
          message.includes("DENIED")
        ) {
          await prisma.connection.update({
            where: { id: connectionId },
            data: {
              status: "reauth_required",
              reauthRequired: true,
            },
          });
          job.log(`Connection requires re-authentication`);
          // Don't retry auth errors
          return;
        }

        // Mark as degraded for other errors
        await prisma.connection.update({
          where: { id: connectionId },
          data: { status: "degraded" },
        });

        throw err; // Let BullMQ retry
      }
    },
    {
      connection: getRedisConfig(),
      concurrency: 5,
      limiter: {
        max: 10,
        duration: 1000, // rate limit: 10 jobs per second
      },
    },
  );

  worker.on("failed", (job, err) => {
    console.error(
      `Transaction refresh job ${job?.id} failed:`,
      err.message,
    );
  });

  worker.on("completed", (job) => {
    console.log(`Transaction refresh job ${job.id} completed`);
  });

  return worker;
}
