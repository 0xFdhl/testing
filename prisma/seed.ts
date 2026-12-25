import "dotenv/config";
import { resolve } from "path";
import { config } from "dotenv";

config({ path: resolve(__dirname, "../.env.local"), override: true });

import { hashSync } from "bcryptjs";
import { PrismaClient } from "../src/generated/prisma/client";
import { PrismaPg } from "@prisma/adapter-pg";
import { DEFAULT_TEMPLATES } from "../src/lib/notifications/templates";
import { SOURCE_PRODUCTS } from "../src/lib/products/source-products";

const connectionString = process.env.DIRECT_URL ?? process.env.DATABASE_URL ?? "";
const adapter = new PrismaPg({ connectionString });
const prisma = new PrismaClient({ adapter });

async function main() {
  if (process.env.NODE_ENV === "production") throw new Error("Seed is disabled in production");
  console.log("Seeding admin user...");

  const adminEmail = process.env.SEED_ADMIN_EMAIL?.trim().toLowerCase();
  const adminPassword = process.env.SEED_ADMIN_PASSWORD;
  if (adminEmail && !(await prisma.adminUser.findUnique({ where: { email: adminEmail } }))) {
    if (!adminPassword || adminPassword.length < 20 || Buffer.byteLength(adminPassword) > 72) {
      throw new Error("Set a unique SEED_ADMIN_PASSWORD of at least 20 characters (maximum 72 bytes)");
    }
    await prisma.adminUser.create({ data: {
      email: adminEmail,
      passwordHash: hashSync(adminPassword, 12),
      name: "Super Admin",
      role: "SUPERADMIN",
    } });
  }
  console.log("Admin bootstrap complete; existing credentials preserved.");

  console.log("Seeding notification templates...");

  for (const [event, template] of Object.entries(DEFAULT_TEMPLATES)) {
    await prisma.notificationTemplate.upsert({
      where: { event },
      update: {},
      create: {
        event,
        title: template.title,
        message: template.message,
        sound: template.sound ?? null,
      },
    });
    console.log(`  ✓ ${event}`);
  }

  console.log("Seeding products...");
  for (const product of SOURCE_PRODUCTS) {
    const existing = await prisma.product.findUnique({
      where: { slug: product.slug },
    });
    if (existing) {
      console.log(`  = ${product.slug} (already exists)`);
      continue;
    }
    const stock = Object.fromEntries(
      product.sizes.map((size) => [size, 10]),
    );
    await prisma.product.create({
      data: {
        slug: product.slug,
        name: product.name,
        description: product.description ?? "",
        category: product.category,
        price: product.price,
        images: [product.image],
        sizes: product.sizes,
        stock,
        badge: product.badge ?? null,
        colorLabel: product.colorLabel ?? null,
        fitNote: product.fitNote ?? null,
        sizingInfo: product.sizingInfo ?? [],
        shippingInfo: product.shippingInfo ?? [],
        returnsInfo: product.returnsInfo ?? [],
      },
    });
    console.log(`  + ${product.slug} (stock 10 per size)`);
  }

  console.log("Seed complete.");
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
