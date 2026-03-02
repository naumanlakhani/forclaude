import { z } from "zod";
import { router, protectedProcedure, publicProcedure } from "./trpc.js";
import { SpendCategory } from "@rewardwise/shared";
import { linkingRouter } from "./linking.js";
import { transactionsRouter } from "./transactions.js";

export const appRouter = router({
  // Health check
  health: publicProcedure.query(() => ({
    status: "ok",
    timestamp: new Date().toISOString(),
  })),

  // ─── Account Linking (E1) ───
  linking: linkingRouter,

  // ─── Transactions (E2) ───
  transactions: transactionsRouter,

  // ─── Cards ───

  cards: router({
    /** List all user cards with product details */
    list: protectedProcedure.query(async ({ ctx }) => {
      return ctx.prisma.userCard.findMany({
        where: { userId: ctx.userId },
        include: {
          cardProduct: true,
          account: true,
          welcomeOffer: { include: { offerProgress: true } },
        },
        orderBy: { createdAt: "desc" },
      });
    }),

    /** Confirm or correct a card match */
    confirmMatch: protectedProcedure
      .input(
        z.object({
          userCardId: z.string().uuid(),
          cardProductId: z.string().uuid(),
        }),
      )
      .mutation(async ({ ctx, input }) => {
        return ctx.prisma.userCard.update({
          where: { id: input.userCardId, userId: ctx.userId },
          data: {
            cardProductId: input.cardProductId,
            userConfirmed: true,
            matchConfidence: 1.0,
          },
        });
      }),
  }),

  // ─── Card Catalog ───

  catalog: router({
    /** Search card catalog */
    search: protectedProcedure
      .input(
        z.object({
          query: z.string().optional(),
          issuer: z.string().optional(),
        }),
      )
      .query(async ({ ctx, input }) => {
        return ctx.prisma.cardProduct.findMany({
          where: {
            isActive: true,
            ...(input.issuer ? { issuer: input.issuer } : {}),
            ...(input.query
              ? {
                  OR: [
                    { productName: { contains: input.query, mode: "insensitive" } },
                    { issuer: { contains: input.query, mode: "insensitive" } },
                  ],
                }
              : {}),
          },
          orderBy: [{ issuer: "asc" }, { productName: "asc" }],
        });
      }),
  }),

  // ─── Recommendations ───

  recommendations: router({
    /** Get best card for a category */
    bestCard: protectedProcedure
      .input(
        z.object({
          category: SpendCategory,
          merchantName: z.string().optional(),
          amount: z.number().optional(),
        }),
      )
      .query(async ({ ctx, input }) => {
        // TODO: Wire up rewards engine
        // 1. Fetch user cards + card products
        // 2. Compute active offer status
        // 3. Call recommend()
        return {
          placeholder: true,
          message: "Recommendation engine wiring pending.",
          input,
        };
      }),
  }),

  // ─── Welcome Offers ───

  offers: router({
    /** List active welcome offers */
    list: protectedProcedure.query(async ({ ctx }) => {
      return ctx.prisma.welcomeOffer.findMany({
        where: {
          userCard: { userId: ctx.userId },
          status: "active",
        },
        include: {
          userCard: { include: { cardProduct: true } },
          offerProgress: true,
        },
      });
    }),

    /** Create a welcome offer */
    create: protectedProcedure
      .input(
        z.object({
          userCardId: z.string().uuid(),
          requiredSpend: z.number().positive(),
          deadlineDate: z.string().datetime(),
          startDate: z.string().datetime().optional(),
          rewardValue: z.number().optional(),
          rewardDescription: z.string().optional(),
        }),
      )
      .mutation(async ({ ctx, input }) => {
        // Verify the card belongs to this user
        const card = await ctx.prisma.userCard.findFirst({
          where: { id: input.userCardId, userId: ctx.userId },
        });
        if (!card) {
          throw new Error("Card not found.");
        }

        return ctx.prisma.welcomeOffer.create({
          data: {
            userCardId: input.userCardId,
            requiredSpend: input.requiredSpend,
            deadlineDate: new Date(input.deadlineDate),
            startDate: input.startDate ? new Date(input.startDate) : null,
            rewardValue: input.rewardValue ?? null,
            rewardDescription: input.rewardDescription ?? null,
          },
        });
      }),
  }),

  // ─── Spending ───

  spending: router({
    /** Get spend summary by category */
    summary: protectedProcedure
      .input(
        z.object({
          period: z.enum(["7d", "30d", "90d"]),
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
          },
          select: { id: true },
        });
        const accountIds = accounts.map((a) => a.id);

        const transactions = await ctx.prisma.transaction.findMany({
          where: {
            accountId: { in: accountIds },
            date: { gte: since },
            pending: false,
            amount: { gt: 0 }, // debits only
          },
          select: {
            category: true,
            amount: true,
          },
        });

        // Aggregate by category
        const byCategory: Record<string, number> = {};
        let total = 0;
        for (const tx of transactions) {
          const cat = tx.category ?? "other";
          byCategory[cat] = (byCategory[cat] ?? 0) + Number(tx.amount);
          total += Number(tx.amount);
        }

        return { period: input.period, total, byCategory };
      }),
  }),

  // ─── User Preferences ───

  preferences: router({
    get: protectedProcedure.query(async ({ ctx }) => {
      const user = await ctx.prisma.user.findUnique({
        where: { id: ctx.userId },
        select: { preferences: true },
      });
      return user?.preferences;
    }),

    update: protectedProcedure
      .input(
        z.object({
          maximizeMode: z.enum(["cashback", "points", "auto"]).optional(),
          dataRetentionDays: z.number().int().min(30).max(730).optional(),
          reminderSchedule: z.array(z.number().int()).optional(),
        }),
      )
      .mutation(async ({ ctx, input }) => {
        const user = await ctx.prisma.user.findUnique({
          where: { id: ctx.userId },
          select: { preferences: true },
        });
        const current = (user?.preferences ?? {}) as Record<string, unknown>;

        return ctx.prisma.user.update({
          where: { id: ctx.userId },
          data: {
            preferences: { ...current, ...input },
          },
        });
      }),
  }),
});

export type AppRouter = typeof appRouter;
