import { z } from "zod";

export const AggregatorProvider = z.enum(["plaid", "mx"]);
export type AggregatorProvider = z.infer<typeof AggregatorProvider>;

export const ConnectionStatus = z.enum([
  "active",
  "degraded",
  "reauth_required",
  "disconnected",
]);
export type ConnectionStatus = z.infer<typeof ConnectionStatus>;

export const AccountType = z.enum([
  "credit",
  "checking",
  "savings",
  "other",
]);
export type AccountType = z.infer<typeof AccountType>;

export const RewardType = z.enum(["cashback", "points", "miles"]);
export type RewardType = z.infer<typeof RewardType>;

export const SpendCategory = z.enum([
  "grocery",
  "dining",
  "travel",
  "transit_rideshare",
  "gas",
  "drugstore",
  "streaming_subscriptions",
  "online_shopping",
  "other",
]);
export type SpendCategory = z.infer<typeof SpendCategory>;

export const OfferStatus = z.enum([
  "active",
  "completed",
  "missed",
  "expired",
]);
export type OfferStatus = z.infer<typeof OfferStatus>;

export const MaximizeMode = z.enum(["cashback", "points", "auto"]);
export type MaximizeMode = z.infer<typeof MaximizeMode>;

export const ChatRole = z.enum(["user", "assistant", "system"]);
export type ChatRole = z.infer<typeof ChatRole>;

export const AuditAction = z.enum([
  "link_account",
  "unlink_account",
  "delete_data",
  "export_data",
  "update_preferences",
  "confirm_card_match",
]);
export type AuditAction = z.infer<typeof AuditAction>;
