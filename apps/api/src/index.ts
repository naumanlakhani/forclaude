import Fastify from "fastify";
import cors from "@fastify/cors";
import {
  fastifyTRPCPlugin,
  type FastifyTRPCPluginOptions,
} from "@trpc/server/adapters/fastify";
import { appRouter, type AppRouter } from "./trpc/router.js";
import { createContext } from "./trpc/context.js";
import { env } from "./env.js";

async function main() {
  const server = Fastify({
    logger: {
      level: env.NODE_ENV === "development" ? "info" : "warn",
    },
  });

  // CORS
  await server.register(cors, {
    origin:
      env.NODE_ENV === "development"
        ? ["http://localhost:5173", "http://localhost:3000"]
        : [],
    credentials: true,
  });

  // tRPC
  await server.register(fastifyTRPCPlugin, {
    prefix: "/trpc",
    trpcOptions: {
      router: appRouter,
      createContext,
    } satisfies FastifyTRPCPluginOptions<AppRouter>["trpcOptions"],
  });

  // Health endpoint (non-tRPC)
  server.get("/health", async () => ({
    status: "ok",
    timestamp: new Date().toISOString(),
  }));

  // Webhook endpoints will be added here (Plaid, MX)
  // server.post("/webhooks/plaid", ...)
  // server.post("/webhooks/mx", ...)

  // Start
  await server.listen({ port: env.PORT, host: "0.0.0.0" });
  console.log(`API server running on port ${env.PORT}`);
}

main().catch((err) => {
  console.error("Failed to start server:", err);
  process.exit(1);
});
