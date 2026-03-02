import { z } from "zod";
import { TRPCError } from "@trpc/server";
import { router, protectedProcedure } from "./trpc.js";
import { AggregatorProvider } from "@rewardwise/shared";
import { createAggregatorAdapter } from "../services/aggregator/index.js";
import { upsertAccounts } from "../services/ingestion.js";
import { transactionRefreshQueue } from "../workers/index.js";
import { env } from "../env.js";

export const linkingRouter = router({
  /** Create a link token for the frontend Plaid Link / MX Connect widget */
  createLinkToken: protectedProcedure
    .input(
      z.object({
        provider: AggregatorProvider,
        institutionId: z.string().optional(),
      }),
    )
    .mutation(async ({ ctx, input }) => {
      const adapter = createAggregatorAdapter(input.provider, env);
      const result = await adapter.createLinkToken(ctx.userId, {
        institutionId: input.institutionId,
      });
      return result;
    }),

  /** Exchange public token after user completes the link flow */
  exchangeToken: protectedProcedure
    .input(
      z.object({
        provider: AggregatorProvider,
        publicToken: z.string(),
      }),
    )
    .mutation(async ({ ctx, input }) => {
      const adapter = createAggregatorAdapter(input.provider, env);
      const exchangeResult = await adapter.exchangePublicToken(input.publicToken);

      // Create connection record
      const connection = await ctx.prisma.connection.upsert({
        where: {
          provider_providerConnectionId: {
            provider: input.provider,
            providerConnectionId: exchangeResult.providerConnectionId,
          },
        },
        create: {
          userId: ctx.userId,
          provider: input.provider,
          providerConnectionId: exchangeResult.providerConnectionId,
          accessToken: exchangeResult.accessToken,
          institutionName: exchangeResult.institutionName,
          status: "active",
        },
        update: {
          accessToken: exchangeResult.accessToken,
          institutionName: exchangeResult.institutionName,
          status: "active",
          reauthRequired: false,
        },
      });

      // Fetch and upsert accounts immediately
      const accounts = await adapter.fetchAccounts(exchangeResult.accessToken);
      const accountCount = await upsertAccounts(ctx.prisma, connection.id, accounts);

      // Queue initial transaction sync (90-day default)
      await transactionRefreshQueue.add(
        "refresh",
        {
          connectionId: connection.id,
          userId: ctx.userId,
          provider: input.provider,
          trigger: "initial_link",
        },
        {
          jobId: `initial-${connection.id}`,
          attempts: 3,
          backoff: { type: "exponential", delay: 5000 },
        },
      );

      // Audit log
      await ctx.prisma.auditLog.create({
        data: {
          userId: ctx.userId,
          action: "link_account",
          details: {
            provider: input.provider,
            connectionId: connection.id,
            institutionName: exchangeResult.institutionName,
            accountCount,
          },
        },
      });

      return {
        connectionId: connection.id,
        institutionName: exchangeResult.institutionName,
        accountCount,
      };
    }),

  /** List all connections for the current user */
  connections: protectedProcedure.query(async ({ ctx }) => {
    return ctx.prisma.connection.findMany({
      where: { userId: ctx.userId },
      include: {
        accounts: {
          select: {
            id: true,
            accountName: true,
            institutionName: true,
            type: true,
            last4: true,
            isIncluded: true,
          },
        },
      },
      orderBy: { createdAt: "desc" },
    });
  }),

  /** Update account inclusion (user selects which accounts to track) */
  updateAccountInclusion: protectedProcedure
    .input(
      z.object({
        accountId: z.string().uuid(),
        isIncluded: z.boolean(),
      }),
    )
    .mutation(async ({ ctx, input }) => {
      // Verify account belongs to user
      const account = await ctx.prisma.account.findFirst({
        where: {
          id: input.accountId,
          connection: { userId: ctx.userId },
        },
      });
      if (!account) {
        throw new TRPCError({
          code: "NOT_FOUND",
          message: "Account not found.",
        });
      }

      return ctx.prisma.account.update({
        where: { id: input.accountId },
        data: { isIncluded: input.isIncluded },
      });
    }),

  /** Trigger a manual transaction refresh for a connection */
  refreshConnection: protectedProcedure
    .input(
      z.object({
        connectionId: z.string().uuid(),
      }),
    )
    .mutation(async ({ ctx, input }) => {
      const connection = await ctx.prisma.connection.findFirst({
        where: { id: input.connectionId, userId: ctx.userId },
      });
      if (!connection) {
        throw new TRPCError({
          code: "NOT_FOUND",
          message: "Connection not found.",
        });
      }
      if (connection.reauthRequired) {
        throw new TRPCError({
          code: "PRECONDITION_FAILED",
          message: "Connection requires re-authentication.",
        });
      }

      await transactionRefreshQueue.add(
        "refresh",
        {
          connectionId: connection.id,
          userId: ctx.userId,
          provider: connection.provider,
          trigger: "manual",
        },
        {
          jobId: `manual-${connection.id}-${Date.now()}`,
          attempts: 3,
          backoff: { type: "exponential", delay: 5000 },
        },
      );

      return { queued: true };
    }),

  /** Request extended history (backfill) for a connection */
  backfill: protectedProcedure
    .input(
      z.object({
        connectionId: z.string().uuid(),
        days: z.number().int().min(90).max(730).default(365),
      }),
    )
    .mutation(async ({ ctx, input }) => {
      const connection = await ctx.prisma.connection.findFirst({
        where: { id: input.connectionId, userId: ctx.userId },
      });
      if (!connection) {
        throw new TRPCError({
          code: "NOT_FOUND",
          message: "Connection not found.",
        });
      }

      const startDate = new Date();
      startDate.setDate(startDate.getDate() - input.days);

      await transactionRefreshQueue.add(
        "refresh",
        {
          connectionId: connection.id,
          userId: ctx.userId,
          provider: connection.provider,
          trigger: "backfill",
          startDate: startDate.toISOString(),
          endDate: new Date().toISOString(),
        },
        {
          jobId: `backfill-${connection.id}-${Date.now()}`,
          attempts: 3,
          backoff: { type: "exponential", delay: 10000 },
        },
      );

      return { queued: true, days: input.days };
    }),

  /** Disconnect and remove a connection */
  disconnect: protectedProcedure
    .input(
      z.object({
        connectionId: z.string().uuid(),
      }),
    )
    .mutation(async ({ ctx, input }) => {
      const connection = await ctx.prisma.connection.findFirst({
        where: { id: input.connectionId, userId: ctx.userId },
      });
      if (!connection) {
        throw new TRPCError({
          code: "NOT_FOUND",
          message: "Connection not found.",
        });
      }

      // Revoke access at the provider
      try {
        const adapter = createAggregatorAdapter(connection.provider, env);
        const token =
          connection.provider === "mx"
            ? `${ctx.userId}:${connection.providerConnectionId}`
            : connection.accessToken ?? connection.providerConnectionId;
        await adapter.removeConnection(token);
      } catch {
        // Best-effort revocation — continue even if it fails
      }

      // Mark as disconnected (cascade deletes accounts + transactions)
      await ctx.prisma.connection.update({
        where: { id: connection.id },
        data: { status: "disconnected", accessToken: null },
      });

      // Audit log
      await ctx.prisma.auditLog.create({
        data: {
          userId: ctx.userId,
          action: "unlink_account",
          details: {
            connectionId: connection.id,
            provider: connection.provider,
            institutionName: connection.institutionName,
          },
        },
      });

      return { disconnected: true };
    }),

  /** Create a re-auth link token for connections needing re-authentication */
  createReauthToken: protectedProcedure
    .input(
      z.object({
        connectionId: z.string().uuid(),
      }),
    )
    .mutation(async ({ ctx, input }) => {
      const connection = await ctx.prisma.connection.findFirst({
        where: { id: input.connectionId, userId: ctx.userId },
      });
      if (!connection) {
        throw new TRPCError({
          code: "NOT_FOUND",
          message: "Connection not found.",
        });
      }

      const adapter = createAggregatorAdapter(connection.provider, env);
      const result = await adapter.createLinkToken(ctx.userId);
      return result;
    }),
});
