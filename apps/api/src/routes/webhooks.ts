import type { FastifyInstance } from "fastify";
import { prisma } from "@rewardwise/db";
import { transactionRefreshQueue } from "../workers/index.js";

/**
 * Register webhook endpoints for Plaid and MX.
 * These are REST endpoints (not tRPC) because the providers POST directly to them.
 */
export async function registerWebhooks(server: FastifyInstance) {
  // ─── Plaid Webhooks ───

  server.post("/webhooks/plaid", async (request, reply) => {
    const body = request.body as Record<string, unknown>;
    const webhookType = body.webhook_type as string;
    const webhookCode = body.webhook_code as string;
    const itemId = body.item_id as string;

    request.log.info({ webhookType, webhookCode, itemId }, "Plaid webhook received");

    // Find the connection by Plaid item_id
    const connection = await prisma.connection.findFirst({
      where: {
        provider: "plaid",
        providerConnectionId: itemId,
      },
      select: { id: true, userId: true },
    });

    if (!connection) {
      request.log.warn({ itemId }, "Plaid webhook for unknown item");
      return reply.code(200).send({ received: true });
    }

    switch (webhookType) {
      case "TRANSACTIONS": {
        switch (webhookCode) {
          case "SYNC_UPDATES_AVAILABLE":
          case "DEFAULT_UPDATE":
          case "INITIAL_UPDATE":
          case "HISTORICAL_UPDATE":
            // Queue a transaction refresh job
            await transactionRefreshQueue.add(
              "refresh",
              {
                connectionId: connection.id,
                userId: connection.userId,
                provider: "plaid",
                trigger: `webhook:${webhookCode}`,
              },
              {
                jobId: `plaid-refresh-${connection.id}-${Date.now()}`,
                attempts: 3,
                backoff: { type: "exponential", delay: 5000 },
              },
            );
            break;

          case "TRANSACTIONS_REMOVED":
            // Also handled via transactions/sync — queue refresh
            await transactionRefreshQueue.add(
              "refresh",
              {
                connectionId: connection.id,
                userId: connection.userId,
                provider: "plaid",
                trigger: "webhook:TRANSACTIONS_REMOVED",
              },
              {
                jobId: `plaid-remove-${connection.id}-${Date.now()}`,
                attempts: 3,
                backoff: { type: "exponential", delay: 5000 },
              },
            );
            break;
        }
        break;
      }

      case "ITEM": {
        switch (webhookCode) {
          case "ERROR":
            // Mark connection as degraded
            await prisma.connection.update({
              where: { id: connection.id },
              data: { status: "degraded" },
            });
            break;

          case "PENDING_EXPIRATION":
            // Mark as needing re-auth soon
            await prisma.connection.update({
              where: { id: connection.id },
              data: { reauthRequired: true, status: "reauth_required" },
            });
            break;

          case "USER_PERMISSION_REVOKED":
            await prisma.connection.update({
              where: { id: connection.id },
              data: { status: "disconnected" },
            });
            break;
        }
        break;
      }
    }

    return reply.code(200).send({ received: true });
  });

  // ─── MX Webhooks ───

  server.post("/webhooks/mx", async (request, reply) => {
    const body = request.body as Record<string, unknown>;
    const eventType = body.event_type as string;
    const memberGuid = body.member_guid as string;
    const userGuid = body.user_guid as string;

    request.log.info({ eventType, memberGuid }, "MX webhook received");

    // Find the connection by MX member_guid
    const connection = await prisma.connection.findFirst({
      where: {
        provider: "mx",
        providerConnectionId: memberGuid,
      },
      select: { id: true, userId: true },
    });

    if (!connection) {
      request.log.warn({ memberGuid }, "MX webhook for unknown member");
      return reply.code(200).send({ received: true });
    }

    switch (eventType) {
      case "AGGREGATION_COMPLETED":
      case "TRANSACTIONS_CREATED":
      case "TRANSACTIONS_UPDATED":
        await transactionRefreshQueue.add(
          "refresh",
          {
            connectionId: connection.id,
            userId: connection.userId,
            provider: "mx",
            accessToken: `${userGuid}:${memberGuid}`,
            trigger: `webhook:${eventType}`,
          },
          {
            jobId: `mx-refresh-${connection.id}-${Date.now()}`,
            attempts: 3,
            backoff: { type: "exponential", delay: 5000 },
          },
        );
        break;

      case "CONNECTION_STATUS_CHANGED": {
        const status = body.status as string | undefined;
        if (status === "DENIED" || status === "EXPIRED" || status === "FAILED") {
          await prisma.connection.update({
            where: { id: connection.id },
            data: { reauthRequired: true, status: "reauth_required" },
          });
        }
        break;
      }

      case "MEMBER_DELETED":
        await prisma.connection.update({
          where: { id: connection.id },
          data: { status: "disconnected" },
        });
        break;
    }

    return reply.code(200).send({ received: true });
  });
}
