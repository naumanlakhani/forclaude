import type { CreateFastifyContextOptions } from "@trpc/server/adapters/fastify";
import { createClient } from "@supabase/supabase-js";
import { prisma } from "@rewardwise/db";
import { env } from "../env.js";

export async function createContext({ req }: CreateFastifyContextOptions) {
  const supabase = createClient(env.SUPABASE_URL, env.SUPABASE_ANON_KEY);

  // Extract user from Supabase JWT
  const authHeader = req.headers.authorization;
  let userId: string | null = null;

  if (authHeader?.startsWith("Bearer ")) {
    const token = authHeader.slice(7);
    const {
      data: { user },
    } = await supabase.auth.getUser(token);
    userId = user?.id ?? null;
  }

  return {
    prisma,
    userId,
    supabase,
  };
}

export type Context = Awaited<ReturnType<typeof createContext>>;
