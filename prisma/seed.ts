import "dotenv/config";

import { PrismaBetterSqlite3 } from "@prisma/adapter-better-sqlite3";

import { PrismaClient } from "../src/generated/prisma/client";

/**
 * Demo seed data: categories, a small real-looking menu (prices in cents),
 * and eight tables. One dessert starts sold out so the customer menu shows
 * its sold-out state.
 *
 * Idempotent by design: running it again clears orders/items/tables and
 * rebuilds the same demo dataset — handy while developing. Never run this
 * against a production database with real tickets in it.
 */
const adapter = new PrismaBetterSqlite3({
  url: process.env.DATABASE_URL ?? "file:./prisma/dev.db",
});
const prisma = new PrismaClient({ adapter });

interface SeedCategory {
  name: string;
  emoji: string;
  sortOrder: number;
}

interface SeedItem {
  name: string;
  description: string;
  priceCents: number;
  imageUrl: string | null;
  isAvailable?: boolean;
  category: string;
}

const CATEGORIES: SeedCategory[] = [
  { name: "Starters", emoji: "🥗", sortOrder: 1 },
  { name: "Burgers", emoji: "🍔", sortOrder: 2 },
  { name: "Pizza", emoji: "🍕", sortOrder: 3 },
  { name: "Grill & BBQ", emoji: "🔥", sortOrder: 4 },
  { name: "Desi Classics", emoji: "🍛", sortOrder: 5 },
  { name: "Pasta", emoji: "🍝", sortOrder: 6 },
  { name: "Drinks", emoji: "🥤", sortOrder: 7 },
  { name: "Desserts", emoji: "🍰", sortOrder: 8 },
];

const unsplash = (photoId: string): string =>
  `https://images.unsplash.com/${photoId}?auto=format&fit=crop&w=900&q=80`;

const ITEMS: SeedItem[] = [
  {
    name: "Garden Salad",
    description: "Crisp greens, cherry tomatoes, cucumber, and house vinaigrette.",
    priceCents: 749,
    imageUrl: unsplash("photo-1512621776951-a57141f2eefd"),
    category: "Starters",
  },
  {
    name: "Crispy Fries",
    description: "Golden, twice-cooked, sea salt. Garlic aioli on the side.",
    priceCents: 399,
    imageUrl: unsplash("photo-1573080496219-bb080dd4f877"),
    category: "Starters",
  },
  {
    name: "BBQ Wings",
    description: "Eight wings glazed in smoky BBQ sauce, sesame sprinkle.",
    priceCents: 949,
    imageUrl: unsplash("photo-1527477396000-e27163b481c2"),
    category: "Starters",
  },
  {
    name: "Smash Burger",
    description: "Smashed beef patty, cheddar, pickles, house sauce, brioche bun.",
    priceCents: 899,
    imageUrl: unsplash("photo-1568901346375-23c9450c58cd"),
    category: "Burgers",
  },
  {
    name: "Double Smash",
    description: "Two smashed patties, double cheddar, caramelised onions.",
    priceCents: 1199,
    imageUrl: unsplash("photo-1550547660-d9450f859349"),
    category: "Burgers",
  },
  {
    name: "Margherita Pizza",
    description: "San Marzano tomato, fior di latte mozzarella, fresh basil.",
    priceCents: 1099,
    imageUrl: unsplash("photo-1513104890138-7c749659a340"),
    category: "Pizza",
  },
  {
    name: "Pepperoni Pizza",
    description: "Loaded pepperoni over mozzarella and rich tomato sauce.",
    priceCents: 1299,
    imageUrl: unsplash("photo-1565299624946-b28f40a0ae38"),
    category: "Pizza",
  },
  {
    name: "Ribeye Steak",
    description: "28-day aged ribeye, grilled to order, herbed butter.",
    priceCents: 2499,
    imageUrl: unsplash("photo-1600891964092-4316c288032e"),
    category: "Grill & BBQ",
  },
  {
    name: "Grilled Chicken Platter",
    description: "Char-grilled chicken, seasonal vegetables, smoky jus.",
    priceCents: 1599,
    imageUrl: null,
    category: "Grill & BBQ",
  },
  {
    name: "Butter Chicken",
    description: "Tandoori chicken folded into a creamy tomato-makhani gravy.",
    priceCents: 1399,
    imageUrl: unsplash("photo-1603894584373-5ac82b2ae398"),
    category: "Desi Classics",
  },
  {
    name: "Chicken Biryani",
    description: "Layered basmati, saffron, crispy onions, mint raita.",
    priceCents: 1199,
    imageUrl: unsplash("photo-1563379091339-03b21ab4a4f8"),
    category: "Desi Classics",
  },
  {
    name: "Alfredo Pasta",
    description: "Silky parmesan cream, grilled chicken, cracked pepper.",
    priceCents: 1249,
    imageUrl: unsplash("photo-1621996346565-e3dbc646d9a9"),
    category: "Pasta",
  },
  {
    name: "Fresh Lemonade",
    description: "Hand-pressed lemons, mint, just the right amount of sweet.",
    priceCents: 349,
    imageUrl: null,
    category: "Drinks",
  },
  {
    name: "Cold Brew Coffee",
    description: "18-hour cold brew over ice. Smooth, never bitter.",
    priceCents: 449,
    imageUrl: unsplash("photo-1461023058943-07fcbe16d735"),
    category: "Drinks",
  },
  {
    name: "Berry Cheesecake",
    description: "Baked cheesecake, macerated berries, biscuit base.",
    priceCents: 699,
    imageUrl: unsplash("photo-1533134242443-d4fd215305ad"),
    category: "Desserts",
  },
  {
    name: "Molten Chocolate Cake",
    description: "Warm-centred chocolate cake with vanilla bean gelato.",
    priceCents: 799,
    imageUrl: unsplash("photo-1578985545062-69928b1d9587"),
    isAvailable: false,
    category: "Desserts",
  },
];

const TABLES: Array<{ number: number; label: string | null }> = [
  { number: 1, label: "Window 1" },
  { number: 2, label: null },
  { number: 3, label: "Patio 3" },
  { number: 4, label: null },
  { number: 5, label: "Window Booth" },
  { number: 6, label: null },
  { number: 7, label: "Patio 7" },
  { number: 8, label: null },
];

async function main(): Promise<void> {
  await prisma.$transaction([
    prisma.orderItem.deleteMany(),
    prisma.order.deleteMany(),
    prisma.menuItem.deleteMany(),
    prisma.category.deleteMany(),
    prisma.table.deleteMany(),
  ]);

  const categoryIdByName = new Map<string, string>();

  for (const category of CATEGORIES) {
    const created = await prisma.category.create({
      data: category,
      select: { id: true },
    });
    categoryIdByName.set(category.name, created.id);
  }

  for (const item of ITEMS) {
    const categoryId = categoryIdByName.get(item.category);

    if (!categoryId) {
      throw new Error(`Seed error: unknown category "${item.category}".`);
    }

    await prisma.menuItem.create({
      data: {
        name: item.name,
        description: item.description,
        priceCents: item.priceCents,
        imageUrl: item.imageUrl,
        isAvailable: item.isAvailable ?? true,
        categoryId,
      },
    });
  }

  const tables = [];

  for (const table of TABLES) {
    const created = await prisma.table.create({
      data: table,
      select: { id: true, number: true, label: true },
    });
    tables.push(created);
  }

  const firstTable = tables[0];

  console.log("QR Bites seed complete:");
  console.log(`  categories : ${CATEGORIES.length}`);
  console.log(`  menu items : ${ITEMS.length}`);
  console.log(`  tables     : ${tables.length}`);
  console.log("");
  console.log("Try it:");
  console.log(`  Customer menu (Table ${firstTable.number}):  /table/${firstTable.id}`);
  console.log("  Kitchen board:                            /kitchen");
  console.log("  Admin + printable QR codes:               /admin/tables");
}

main()
  .catch((error: unknown) => {
    console.error("Seed failed:", error);
    process.exitCode = 1;
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
