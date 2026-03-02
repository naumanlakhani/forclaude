import type { PrismaClient, SpendCategory } from "@rewardwise/db";

/**
 * Normalize a raw merchant name into a cleaner display name.
 * Strips common noise: transaction codes, location suffixes, extra whitespace.
 */
export function normalizeMerchantName(raw: string | null): string | null {
  if (!raw) return null;

  let name = raw.trim();

  // Remove trailing transaction IDs (e.g. "#12345", "TXN-ABC123")
  name = name.replace(/\s*#\S+$/, "");
  name = name.replace(/\s*TXN[-\s]\S+$/i, "");

  // Remove city/state suffixes (e.g. "TRADER JOE'S NEW YORK NY")
  // Pattern: 2-letter state code at end, optionally preceded by city
  name = name.replace(
    /\s+[A-Z][a-zA-Z.\s]+,?\s*[A-Z]{2}\s*\d{0,5}$/,
    "",
  );

  // Remove trailing numbers that look like store numbers
  name = name.replace(/\s+\d{3,}$/, "");

  // Collapse multiple spaces
  name = name.replace(/\s+/g, " ").trim();

  // Title case if all upper
  if (name === name.toUpperCase() && name.length > 3) {
    name = name
      .toLowerCase()
      .replace(/(?:^|\s)\S/g, (c) => c.toUpperCase());
  }

  return name || null;
}

/**
 * Common merchant name -> canonical name mappings.
 * Handles known variations from card processors.
 */
const MERCHANT_ALIASES: Record<string, string> = {
  "amzn mktp us": "Amazon",
  "amazon.com": "Amazon",
  "amzn mktp": "Amazon",
  "prime video": "Amazon Prime Video",
  "amzn prime": "Amazon Prime",
  "uber trip": "Uber",
  "uber eats": "Uber Eats",
  "uber *eats": "Uber Eats",
  "uber *trip": "Uber",
  lyft: "Lyft",
  "lyft *ride": "Lyft",
  "dd doordash": "DoorDash",
  doordash: "DoorDash",
  "grubhub *": "Grubhub",
  "tst* ": "", // Toast POS prefix — strip it
  "sq *": "", // Square POS prefix — strip it
  "sp * ": "", // Shopify POS prefix — strip it
  netflix: "Netflix",
  "netflix.com": "Netflix",
  spotify: "Spotify",
  hulu: "Hulu",
  "apple.com/bill": "Apple",
  "google *": "", // Google prefix — keep rest
  starbucks: "Starbucks",
  "trader joe": "Trader Joe's",
  "whole foods": "Whole Foods",
  "costco whse": "Costco",
  "wal-mart": "Walmart",
  "walmart": "Walmart",
  target: "Target",
  walgreens: "Walgreens",
  cvs: "CVS",
  "cvs/pharmacy": "CVS",
};

/**
 * Apply known aliases to normalize merchant name.
 */
export function applyMerchantAliases(name: string | null): string | null {
  if (!name) return null;

  const lower = name.toLowerCase().trim();

  for (const [pattern, replacement] of Object.entries(MERCHANT_ALIASES)) {
    if (lower.startsWith(pattern)) {
      if (replacement === "") {
        // Strip prefix, return remainder
        const rest = name.slice(pattern.length).trim();
        return rest || name;
      }
      return replacement;
    }
    if (lower.includes(pattern)) {
      return replacement;
    }
  }

  return normalizeMerchantName(name);
}

/**
 * Look up user merchant overrides. If the user has corrected a merchant name
 * or category, apply that correction.
 */
export async function applyUserOverrides(
  prisma: PrismaClient,
  userId: string,
  merchantName: string | null,
  category: SpendCategory | null,
): Promise<{ merchantName: string | null; category: SpendCategory | null }> {
  if (!merchantName) return { merchantName, category };

  const override = await prisma.userMerchantOverride.findUnique({
    where: {
      userId_originalName: {
        userId,
        originalName: merchantName,
      },
    },
  });

  if (!override) return { merchantName, category };

  return {
    merchantName: override.correctedName ?? merchantName,
    category: (override.correctedCategory as SpendCategory) ?? category,
  };
}
