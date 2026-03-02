import type { SpendCategory, AccountType } from "@rewardwise/shared";

/**
 * Map Plaid account types to our canonical AccountType.
 */
export function mapPlaidAccountType(
  type: string | null,
  subtype: string | null,
): AccountType {
  switch (type) {
    case "credit":
      return "credit";
    case "depository":
      if (subtype === "savings") return "savings";
      return "checking";
    default:
      return "other";
  }
}

/**
 * Map MX account types to our canonical AccountType.
 */
export function mapMxAccountType(type: string | null): AccountType {
  switch (type) {
    case "CREDIT_CARD":
    case "LINE_OF_CREDIT":
      return "credit";
    case "CHECKING":
      return "checking";
    case "SAVINGS":
      return "savings";
    default:
      return "other";
  }
}

/**
 * Map MCC (Merchant Category Code) ranges to our SpendCategory.
 * Reference: ISO 18245
 */
export function mapMccToCategory(mcc: string | null): SpendCategory | null {
  if (!mcc) return null;
  const code = parseInt(mcc, 10);
  if (isNaN(code)) return null;

  // Grocery
  if (code >= 5411 && code <= 5499) return "grocery";
  if (code === 5300 || code === 5311) return "grocery"; // wholesale clubs (might also be "other")

  // Dining / Restaurants
  if (code >= 5812 && code <= 5814) return "dining";
  if (code === 5811) return "dining"; // caterers

  // Gas
  if (code >= 5541 && code <= 5542) return "gas";
  if (code === 5983) return "gas"; // fuel dealers

  // Travel
  if (code >= 3000 && code <= 3350) return "travel"; // airlines
  if (code >= 3501 && code <= 3999) return "travel"; // hotels/car rental
  if (code >= 4011 && code <= 4112) return "travel"; // railroads, ferries
  if (code >= 4411 && code <= 4468) return "travel"; // cruise lines, marinas
  if (code === 4511 || code === 4722) return "travel"; // airlines, travel agencies
  if (code >= 7011 && code <= 7033) return "travel"; // lodging

  // Transit / Rideshare
  if (code >= 4111 && code <= 4131) return "transit_rideshare"; // local transit
  if (code === 4121) return "transit_rideshare"; // taxis
  if (code === 7512) return "transit_rideshare"; // car rental (short term can be transit)

  // Drugstore / Pharmacy
  if (code === 5912) return "drugstore";
  if (code === 5122) return "drugstore"; // drugs, drug proprietaries

  // Streaming / Subscriptions
  if (code === 4899) return "streaming_subscriptions"; // cable/satellite
  if (code === 5815 || code === 5816 || code === 5818) return "streaming_subscriptions"; // digital goods

  // Online Shopping
  if (code === 5399) return "online_shopping"; // misc general merchandise
  if (code === 5964) return "online_shopping"; // direct marketing catalog
  if (code === 5965 || code === 5966 || code === 5967 || code === 5968 || code === 5969)
    return "online_shopping"; // direct marketing

  return null;
}

/**
 * Map Plaid category array to our SpendCategory.
 * Plaid provides a hierarchy like ["Food and Drink", "Restaurants"].
 */
export function mapPlaidCategory(
  categories: string[] | null,
  mcc: string | null,
): SpendCategory | null {
  // MCC takes priority when available
  const fromMcc = mapMccToCategory(mcc);
  if (fromMcc) return fromMcc;

  if (!categories || categories.length === 0) return null;

  const primary = categories[0].toLowerCase();
  const secondary = categories[1]?.toLowerCase();

  if (primary === "food and drink") {
    if (secondary === "groceries") return "grocery";
    return "dining";
  }
  if (primary === "shops") {
    if (secondary === "supermarkets and groceries") return "grocery";
    if (secondary === "pharmacies") return "drugstore";
    return "online_shopping";
  }
  if (primary === "travel") {
    if (secondary === "taxi" || secondary === "public transportation" || secondary === "ride share")
      return "transit_rideshare";
    if (secondary === "gas stations") return "gas";
    return "travel";
  }
  if (primary === "transfer") return null; // transfers aren't spend
  if (primary === "payment") return null;
  if (primary === "service") {
    if (secondary === "subscription") return "streaming_subscriptions";
    return "other";
  }

  return "other";
}

/**
 * Map MX category to our SpendCategory.
 * MX uses a top-level_category string.
 */
export function mapMxCategory(
  topLevel: string | null,
  category: string | null,
  mcc: string | null,
): SpendCategory | null {
  const fromMcc = mapMccToCategory(mcc);
  if (fromMcc) return fromMcc;

  if (!topLevel && !category) return null;

  const cat = (category ?? topLevel ?? "").toLowerCase();

  if (cat.includes("groceries") || cat.includes("grocery")) return "grocery";
  if (cat.includes("restaurant") || cat.includes("dining") || cat.includes("fast food"))
    return "dining";
  if (cat.includes("gas") || cat.includes("fuel")) return "gas";
  if (cat.includes("pharmacy") || cat.includes("drugstore")) return "drugstore";
  if (cat.includes("airline") || cat.includes("hotel") || cat.includes("travel") || cat.includes("lodging"))
    return "travel";
  if (cat.includes("taxi") || cat.includes("rideshare") || cat.includes("transit") || cat.includes("uber") || cat.includes("lyft"))
    return "transit_rideshare";
  if (cat.includes("streaming") || cat.includes("subscription") || cat.includes("cable"))
    return "streaming_subscriptions";
  if (cat.includes("online") || cat.includes("amazon") || cat.includes("shopping"))
    return "online_shopping";

  return "other";
}
