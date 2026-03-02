import { PrismaClient } from "@prisma/client";

const prisma = new PrismaClient();

const cardProducts = [
  {
    issuer: "Chase",
    productName: "Sapphire Preferred",
    network: "visa" as const,
    annualFee: 95,
    rewardType: "points" as const,
    baseMultiplier: 1,
    multipliers: [
      { category: "dining", multiplier: 3, cap: null, capPeriod: null, isRotating: false },
      { category: "travel", multiplier: 2, cap: null, capPeriod: null, isRotating: false },
      { category: "online_shopping", multiplier: 3, cap: null, capPeriod: null, isRotating: false },
      { category: "streaming_subscriptions", multiplier: 3, cap: null, capPeriod: null, isRotating: false },
    ],
    caveats: [],
  },
  {
    issuer: "Chase",
    productName: "Sapphire Reserve",
    network: "visa" as const,
    annualFee: 550,
    rewardType: "points" as const,
    baseMultiplier: 1,
    multipliers: [
      { category: "dining", multiplier: 3, cap: null, capPeriod: null, isRotating: false },
      { category: "travel", multiplier: 3, cap: null, capPeriod: null, isRotating: false },
    ],
    caveats: [],
  },
  {
    issuer: "Chase",
    productName: "Freedom Unlimited",
    network: "visa" as const,
    annualFee: 0,
    rewardType: "cashback" as const,
    baseMultiplier: 1.5,
    multipliers: [
      { category: "dining", multiplier: 3, cap: null, capPeriod: null, isRotating: false },
      { category: "drugstore", multiplier: 3, cap: null, capPeriod: null, isRotating: false },
      { category: "travel", multiplier: 5, cap: null, capPeriod: null, isRotating: false },
    ],
    caveats: ["Travel 5% only on purchases through Chase Travel portal"],
  },
  {
    issuer: "Chase",
    productName: "Freedom Flex",
    network: "visa" as const,
    annualFee: 0,
    rewardType: "cashback" as const,
    baseMultiplier: 1,
    multipliers: [
      { category: "dining", multiplier: 3, cap: null, capPeriod: null, isRotating: false },
      { category: "drugstore", multiplier: 3, cap: null, capPeriod: null, isRotating: false },
      { category: "travel", multiplier: 5, cap: null, capPeriod: null, isRotating: false },
    ],
    caveats: [
      "Rotating 5% categories each quarter (up to $1,500 spend, requires activation)",
      "Travel 5% only on purchases through Chase Travel portal",
    ],
  },
  {
    issuer: "American Express",
    productName: "Gold Card",
    network: "amex" as const,
    annualFee: 250,
    rewardType: "points" as const,
    baseMultiplier: 1,
    multipliers: [
      { category: "dining", multiplier: 4, cap: null, capPeriod: null, isRotating: false },
      { category: "grocery", multiplier: 4, cap: 25000, capPeriod: "yearly", isRotating: false },
    ],
    caveats: ["Grocery 4x excludes superstores like Walmart and Target"],
  },
  {
    issuer: "American Express",
    productName: "Platinum Card",
    network: "amex" as const,
    annualFee: 695,
    rewardType: "points" as const,
    baseMultiplier: 1,
    multipliers: [
      { category: "travel", multiplier: 5, cap: null, capPeriod: null, isRotating: false },
    ],
    caveats: ["5x on flights booked directly with airlines or through Amex Travel"],
  },
  {
    issuer: "American Express",
    productName: "Blue Cash Preferred",
    network: "amex" as const,
    annualFee: 95,
    rewardType: "cashback" as const,
    baseMultiplier: 1,
    multipliers: [
      { category: "grocery", multiplier: 6, cap: 6000, capPeriod: "yearly", isRotating: false },
      { category: "streaming_subscriptions", multiplier: 6, cap: null, capPeriod: null, isRotating: false },
      { category: "transit_rideshare", multiplier: 3, cap: null, capPeriod: null, isRotating: false },
      { category: "gas", multiplier: 3, cap: null, capPeriod: null, isRotating: false },
    ],
    caveats: ["Grocery 6% excludes superstores like Walmart and Target"],
  },
  {
    issuer: "American Express",
    productName: "Blue Cash Everyday",
    network: "amex" as const,
    annualFee: 0,
    rewardType: "cashback" as const,
    baseMultiplier: 1,
    multipliers: [
      { category: "grocery", multiplier: 3, cap: 6000, capPeriod: "yearly", isRotating: false },
      { category: "gas", multiplier: 3, cap: null, capPeriod: null, isRotating: false },
      { category: "online_shopping", multiplier: 3, cap: null, capPeriod: null, isRotating: false },
    ],
    caveats: ["Grocery 3% excludes superstores like Walmart and Target"],
  },
  {
    issuer: "Citi",
    productName: "Double Cash",
    network: "mastercard" as const,
    annualFee: 0,
    rewardType: "cashback" as const,
    baseMultiplier: 2,
    multipliers: [],
    caveats: ["1% when you buy + 1% when you pay — requires paying statement balance"],
  },
  {
    issuer: "Citi",
    productName: "Custom Cash",
    network: "mastercard" as const,
    annualFee: 0,
    rewardType: "cashback" as const,
    baseMultiplier: 1,
    multipliers: [
      { category: "grocery", multiplier: 5, cap: 500, capPeriod: "monthly", isRotating: false },
      { category: "dining", multiplier: 5, cap: 500, capPeriod: "monthly", isRotating: false },
      { category: "gas", multiplier: 5, cap: 500, capPeriod: "monthly", isRotating: false },
      { category: "travel", multiplier: 5, cap: 500, capPeriod: "monthly", isRotating: false },
      { category: "transit_rideshare", multiplier: 5, cap: 500, capPeriod: "monthly", isRotating: false },
      { category: "streaming_subscriptions", multiplier: 5, cap: 500, capPeriod: "monthly", isRotating: false },
      { category: "drugstore", multiplier: 5, cap: 500, capPeriod: "monthly", isRotating: false },
    ],
    caveats: ["5% on your top eligible spend category each billing cycle (up to $500, auto-detected)"],
  },
  {
    issuer: "Capital One",
    productName: "Savor One",
    network: "visa" as const,
    annualFee: 0,
    rewardType: "cashback" as const,
    baseMultiplier: 1,
    multipliers: [
      { category: "dining", multiplier: 3, cap: null, capPeriod: null, isRotating: false },
      { category: "grocery", multiplier: 3, cap: null, capPeriod: null, isRotating: false },
      { category: "streaming_subscriptions", multiplier: 3, cap: null, capPeriod: null, isRotating: false },
    ],
    caveats: [],
  },
  {
    issuer: "Capital One",
    productName: "Venture X",
    network: "visa" as const,
    annualFee: 395,
    rewardType: "miles" as const,
    baseMultiplier: 2,
    multipliers: [
      { category: "travel", multiplier: 5, cap: null, capPeriod: null, isRotating: false },
    ],
    caveats: ["5x on flights booked through Capital One Travel; 10x on hotels/rental cars through Capital One Travel"],
  },
  {
    issuer: "Discover",
    productName: "it Cash Back",
    network: "discover" as const,
    annualFee: 0,
    rewardType: "cashback" as const,
    baseMultiplier: 1,
    multipliers: [],
    caveats: [
      "5% on rotating categories each quarter (up to $1,500, requires activation)",
      "Categories vary: grocery, gas, restaurants, Amazon, etc.",
    ],
  },
  {
    issuer: "Wells Fargo",
    productName: "Active Cash",
    network: "visa" as const,
    annualFee: 0,
    rewardType: "cashback" as const,
    baseMultiplier: 2,
    multipliers: [],
    caveats: [],
  },
  {
    issuer: "US Bank",
    productName: "Altitude Go",
    network: "visa" as const,
    annualFee: 0,
    rewardType: "points" as const,
    baseMultiplier: 1,
    multipliers: [
      { category: "dining", multiplier: 4, cap: null, capPeriod: null, isRotating: false },
      { category: "grocery", multiplier: 2, cap: null, capPeriod: null, isRotating: false },
      { category: "streaming_subscriptions", multiplier: 2, cap: null, capPeriod: null, isRotating: false },
      { category: "gas", multiplier: 2, cap: null, capPeriod: null, isRotating: false },
    ],
    caveats: [],
  },
];

async function main() {
  console.log("Seeding card catalog...");

  for (const card of cardProducts) {
    await prisma.cardProduct.upsert({
      where: {
        issuer_productName: {
          issuer: card.issuer,
          productName: card.productName,
        },
      },
      update: {
        network: card.network,
        annualFee: card.annualFee,
        rewardType: card.rewardType,
        baseMultiplier: card.baseMultiplier,
        multipliers: card.multipliers,
        caveats: card.caveats,
      },
      create: {
        issuer: card.issuer,
        productName: card.productName,
        network: card.network,
        annualFee: card.annualFee,
        rewardType: card.rewardType,
        baseMultiplier: card.baseMultiplier,
        multipliers: card.multipliers,
        caveats: card.caveats,
      },
    });
    console.log(`  ✓ ${card.issuer} ${card.productName}`);
  }

  console.log(`Seeded ${cardProducts.length} card products.`);
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
