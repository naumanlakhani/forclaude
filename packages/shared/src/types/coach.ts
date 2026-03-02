import { z } from "zod";
import { ChatRole, SpendCategory } from "./enums.js";

export const CoachIntent = z.enum([
  "best_card",       // "Which card for groceries?"
  "store_discovery",  // "Where should I buy groceries near me?"
  "offer_check",      // "How's my bonus tracking?"
  "spending_plan",    // "Plan my weekend spending"
  "keep_review",      // "Should I keep this card?"
  "general",          // anything else
]);
export type CoachIntent = z.infer<typeof CoachIntent>;

export const ChatMessage = z.object({
  id: z.string().uuid(),
  sessionId: z.string().uuid(),
  role: ChatRole,
  content: z.string(),
  toolCalls: z.any().nullable(), // provider-specific tool call metadata
  createdAt: z.date(),
});
export type ChatMessage = z.infer<typeof ChatMessage>;

export const ChatSession = z.object({
  id: z.string().uuid(),
  userId: z.string().uuid(),
  createdAt: z.date(),
  updatedAt: z.date(),
});
export type ChatSession = z.infer<typeof ChatSession>;

// --- Places API response shape ---

export const NearbyStore = z.object({
  placeId: z.string(),
  name: z.string(),
  address: z.string(),
  distance: z.number(), // meters
  isOpenNow: z.boolean().nullable(),
  hours: z.string().nullable(),
  category: SpendCategory.nullable(),
});
export type NearbyStore = z.infer<typeof NearbyStore>;
