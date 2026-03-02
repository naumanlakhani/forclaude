import type { AggregatorAdapter } from "./types.js";
import { PlaidAdapter } from "./plaid.js";
import { MxAdapter } from "./mx.js";
import type { Env } from "../../env.js";

export function createAggregatorAdapter(
  provider: "plaid" | "mx",
  env: Env,
): AggregatorAdapter {
  switch (provider) {
    case "plaid":
      return new PlaidAdapter(env);
    case "mx":
      return new MxAdapter(env);
    default:
      throw new Error(`Unsupported aggregator provider: ${provider}`);
  }
}

export type { AggregatorAdapter } from "./types.js";
export type {
  AggregatorLinkResult,
  AggregatorExchangeResult,
  AggregatorAccount,
  AggregatorTransaction,
  FetchTransactionsOptions,
  FetchTransactionsResult,
} from "./types.js";
export { PlaidAdapter } from "./plaid.js";
export { MxAdapter } from "./mx.js";
