import { Queue } from "bullmq";
import { env } from "../env.js";

/**
 * Parse a Redis URL into connection options compatible with BullMQ's bundled ioredis.
 * Avoids standalone ioredis version conflicts.
 */
function parseRedisUrl(url: string) {
  const parsed = new URL(url);
  return {
    host: parsed.hostname || "localhost",
    port: parseInt(parsed.port || "6379", 10),
    password: parsed.password || undefined,
    db: parsed.pathname ? parseInt(parsed.pathname.slice(1), 10) || 0 : 0,
    maxRetriesPerRequest: null as null, // required by BullMQ
  };
}

export function getRedisConfig() {
  return parseRedisUrl(env.REDIS_URL);
}

// ─── Queue Definitions ───

export const transactionRefreshQueue = new Queue<TransactionRefreshJob, unknown, string>(
  "transaction-refresh",
  { connection: getRedisConfig() },
);

export const dataRetentionQueue = new Queue<DataRetentionJob, unknown, string>(
  "data-retention",
  { connection: getRedisConfig() },
);

// ─── Job Types ───

export interface TransactionRefreshJob {
  connectionId: string;
  userId: string;
  provider: "plaid" | "mx";
  accessToken?: string; // MX needs this; Plaid retrieves it from stored item
  trigger: string; // "webhook:SYNC_UPDATES_AVAILABLE", "manual", "scheduled"
  startDate?: string; // ISO string, for backfill
  endDate?: string;
}

export interface DataRetentionJob {
  userId: string;
  retentionDays: number;
}
