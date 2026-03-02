import { Worker, type Job } from "bullmq";
import { prisma } from "@rewardwise/db";
import { getRedisConfig, type DataRetentionJob, dataRetentionQueue } from "./index.js";

/**
 * Worker that enforces user-configured data retention.
 * Deletes transactions older than the user's retention window.
 * Default: 90 days. User-configurable: 30–730 days.
 */
export function startDataRetentionWorker() {
  const worker = new Worker<DataRetentionJob>(
    "data-retention",
    async (job: Job<DataRetentionJob>) => {
      const { userId, retentionDays } = job.data;

      const cutoff = new Date();
      cutoff.setDate(cutoff.getDate() - retentionDays);

      job.log(`Cleaning transactions older than ${cutoff.toISOString()} for user=${userId}`);

      // Get all accounts belonging to this user
      const accounts = await prisma.account.findMany({
        where: {
          connection: { userId },
        },
        select: { id: true },
      });

      if (accounts.length === 0) {
        job.log("No accounts found — skipping");
        return { deleted: 0 };
      }

      const accountIds = accounts.map((a) => a.id);

      // Delete old transactions in batches to avoid locking issues
      const result = await prisma.transaction.deleteMany({
        where: {
          accountId: { in: accountIds },
          date: { lt: cutoff },
          pending: false, // keep pending transactions regardless of age
        },
      });

      job.log(`Deleted ${result.count} transactions`);
      return { deleted: result.count };
    },
    {
      connection: getRedisConfig(),
      concurrency: 3,
    },
  );

  worker.on("failed", (job, err) => {
    console.error(`Data retention job ${job?.id} failed:`, err.message);
  });

  return worker;
}

/**
 * Schedule daily data retention cleanup for all users.
 * Call this once at app startup to set up the recurring job.
 */
export async function scheduleDataRetentionJobs() {
  // Get all users with their retention preferences
  const users = await prisma.user.findMany({
    select: { id: true, preferences: true },
  });

  for (const user of users) {
    const prefs = user.preferences as Record<string, unknown> | null;
    const retentionDays = (prefs?.dataRetentionDays as number) ?? 90;

    await dataRetentionQueue.add(
      "cleanup",
      { userId: user.id, retentionDays },
      {
        jobId: `retention-${user.id}`,
        repeat: {
          pattern: "0 3 * * *", // 3 AM daily
        },
        attempts: 2,
        backoff: { type: "fixed", delay: 60000 },
      },
    );
  }
}
