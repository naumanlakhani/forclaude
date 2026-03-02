import { z } from "zod";
import { router, protectedProcedure } from "./trpc.js";
import { SpendCategory } from "@rewardwise/shared";

export const transactionsRouter = router({
  /** List transactions with pagination and filters */
  list: protectedProcedure
    .input(
      z.object({
        accountId: z.string().uuid().optional(),
        category: SpendCategory.optional(),
        startDate: z.string().datetime().optional(),
        endDate: z.string().datetime().optional(),
        pending: z.boolean().optional(),
        search: z.string().optional(),
        limit: z.number().int().min(1).max(200).default(50),
        cursor: z.string().uuid().optional(), // cursor-based pagination
      }),
    )
    .query(async ({ ctx, input }) => {
      // Get accounts belonging to user
      const accounts = await ctx.prisma.account.findMany({
        where: {
          connection: { userId: ctx.userId },
          isIncluded: true,
          ...(input.accountId ? { id: input.accountId } : {}),
        },
        select: { id: true },
      });
      const accountIds = accounts.map((a) => a.id);

      if (accountIds.length === 0) {
        return { transactions: [], nextCursor: null };
      }

      const transactions = await ctx.prisma.transaction.findMany({
        where: {
          accountId: { in: accountIds },
          ...(input.category ? { category: input.category } : {}),
          ...(input.startDate ? { date: { gte: new Date(input.startDate) } } : {}),
          ...(input.endDate ? { date: { lte: new Date(input.endDate) } } : {}),
          ...(input.pending !== undefined ? { pending: input.pending } : {}),
          ...(input.search
            ? {
                OR: [
                  { description: { contains: input.search, mode: "insensitive" as const } },
                  { merchantName: { contains: input.search, mode: "insensitive" as const } },
                  { normalizedMerchantName: { contains: input.search, mode: "insensitive" as const } },
                ],
              }
            : {}),
          ...(input.cursor ? { id: { lt: input.cursor } } : {}),
        },
        orderBy: [{ date: "desc" }, { id: "desc" }],
        take: input.limit + 1, // fetch one extra to detect hasMore
        include: {
          account: {
            select: {
              accountName: true,
              institutionName: true,
              last4: true,
            },
          },
        },
      });

      const hasMore = transactions.length > input.limit;
      const items = hasMore ? transactions.slice(0, input.limit) : transactions;
      const nextCursor = hasMore ? items[items.length - 1].id : null;

      return { transactions: items, nextCursor };
    }),

  /** Get spending by category for a time period */
  spendByCategory: protectedProcedure
    .input(
      z.object({
        period: z.enum(["7d", "30d", "90d"]),
        accountId: z.string().uuid().optional(),
      }),
    )
    .query(async ({ ctx, input }) => {
      const daysMap = { "7d": 7, "30d": 30, "90d": 90 };
      const since = new Date();
      since.setDate(since.getDate() - daysMap[input.period]);

      const accounts = await ctx.prisma.account.findMany({
        where: {
          connection: { userId: ctx.userId },
          isIncluded: true,
          ...(input.accountId ? { id: input.accountId } : {}),
        },
        select: { id: true },
      });
      const accountIds = accounts.map((a) => a.id);

      const transactions = await ctx.prisma.transaction.findMany({
        where: {
          accountId: { in: accountIds },
          date: { gte: since },
          pending: false,
          amount: { gt: 0 },
        },
        select: {
          category: true,
          amount: true,
          accountId: true,
        },
      });

      const byCategory: Record<string, { total: number; count: number }> = {};
      let total = 0;

      for (const tx of transactions) {
        const cat = tx.category ?? "other";
        if (!byCategory[cat]) byCategory[cat] = { total: 0, count: 0 };
        byCategory[cat].total += Number(tx.amount);
        byCategory[cat].count++;
        total += Number(tx.amount);
      }

      return {
        period: input.period,
        total,
        categories: Object.entries(byCategory)
          .map(([category, data]) => ({
            category,
            total: Math.round(data.total * 100) / 100,
            count: data.count,
            percentage: total > 0 ? Math.round((data.total / total) * 1000) / 10 : 0,
          }))
          .sort((a, b) => b.total - a.total),
      };
    }),

  /** Submit a merchant correction (user feedback) */
  correctMerchant: protectedProcedure
    .input(
      z.object({
        originalName: z.string(),
        correctedName: z.string().nullable(),
        correctedCategory: SpendCategory.nullable(),
      }),
    )
    .mutation(async ({ ctx, input }) => {
      return ctx.prisma.userMerchantOverride.upsert({
        where: {
          userId_originalName: {
            userId: ctx.userId,
            originalName: input.originalName,
          },
        },
        create: {
          userId: ctx.userId,
          originalName: input.originalName,
          correctedName: input.correctedName,
          correctedCategory: input.correctedCategory,
        },
        update: {
          correctedName: input.correctedName,
          correctedCategory: input.correctedCategory,
        },
      });
    }),
});
