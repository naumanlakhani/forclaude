import { z } from "zod";
import "dotenv/config";

const envSchema = z.object({
  NODE_ENV: z.enum(["development", "production", "test"]).default("development"),
  PORT: z.coerce.number().default(3001),

  DATABASE_URL: z.string(),

  SUPABASE_URL: z.string(),
  SUPABASE_ANON_KEY: z.string(),
  SUPABASE_SERVICE_ROLE_KEY: z.string(),

  PLAID_CLIENT_ID: z.string().default(""),
  PLAID_SECRET: z.string().default(""),
  PLAID_ENV: z.enum(["sandbox", "development", "production"]).default("sandbox"),

  MX_CLIENT_ID: z.string().default(""),
  MX_API_KEY: z.string().default(""),
  MX_ENV: z.enum(["sandbox", "production"]).default("sandbox"),

  GOOGLE_PLACES_API_KEY: z.string().default(""),

  LLM_PROVIDER: z.enum(["claude", "openai"]).default("claude"),
  ANTHROPIC_API_KEY: z.string().default(""),
  OPENAI_API_KEY: z.string().default(""),

  REDIS_URL: z.string().default("redis://localhost:6379"),
});

export type Env = z.infer<typeof envSchema>;

export const env = envSchema.parse(process.env);
