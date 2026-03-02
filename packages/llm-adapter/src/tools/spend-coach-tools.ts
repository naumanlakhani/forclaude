import type { ToolDefinition } from "../types.js";

/**
 * Tool definitions the Spend Coach LLM can call.
 * The actual implementations live in the API layer — these are just schemas.
 */
export const spendCoachTools: ToolDefinition[] = [
  {
    name: "get_card_recommendation",
    description:
      "Get the best credit card to use for a specific spending category. " +
      "Returns a deterministic recommendation based on the user's card set and reward rates.",
    parameters: {
      type: "object",
      properties: {
        category: {
          type: "string",
          enum: [
            "grocery",
            "dining",
            "travel",
            "transit_rideshare",
            "gas",
            "drugstore",
            "streaming_subscriptions",
            "online_shopping",
            "other",
          ],
          description: "The spending category for the purchase.",
        },
        merchant_name: {
          type: "string",
          description: "Optional merchant name for more specific guidance.",
        },
        amount: {
          type: "number",
          description: "Optional purchase amount in dollars.",
        },
      },
      required: ["category"],
    },
  },
  {
    name: "find_nearby_stores",
    description:
      "Find nearby stores matching a category or query using Google Places API. " +
      "Returns store name, address, distance, and open hours. " +
      "Does NOT provide item-level pricing or inventory.",
    parameters: {
      type: "object",
      properties: {
        query: {
          type: "string",
          description: "Search query, e.g., 'grocery store', 'pharmacy', 'restaurant'.",
        },
        latitude: {
          type: "number",
          description: "User latitude.",
        },
        longitude: {
          type: "number",
          description: "User longitude.",
        },
        radius_meters: {
          type: "number",
          description: "Search radius in meters. Default 5000 (5km).",
        },
      },
      required: ["query", "latitude", "longitude"],
    },
  },
  {
    name: "get_offer_progress",
    description:
      "Get the progress of a user's active welcome offer, " +
      "including eligible spend, remaining spend, days remaining, and a safe plan suggestion.",
    parameters: {
      type: "object",
      properties: {
        user_card_id: {
          type: "string",
          description: "The user card ID to check the offer for. If not provided, returns all active offers.",
        },
      },
      required: [],
    },
  },
  {
    name: "get_spending_summary",
    description:
      "Get a summary of the user's spending by category over a time period. " +
      "Useful for understanding habits and planning.",
    parameters: {
      type: "object",
      properties: {
        period: {
          type: "string",
          enum: ["7d", "30d", "90d"],
          description: "Time period for the summary.",
        },
      },
      required: ["period"],
    },
  },
];
