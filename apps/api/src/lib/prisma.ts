import { PrismaPg } from "@prisma/adapter-pg";
import { PrismaClient } from "../generated/prisma/client.js";

const connectionString =
  process.env.DATABASE_URL ?? "postgresql://menus:menus@localhost:5432/menus?schema=public";

declare global {
  // eslint-disable-next-line no-var
  var __menusPrisma: PrismaClient | undefined;
}

const adapter = new PrismaPg({
  connectionString
});

export const prisma =
  globalThis.__menusPrisma ??
  new PrismaClient({
    adapter,
    log: ["warn", "error"]
  });

if (process.env.NODE_ENV !== "production") {
  globalThis.__menusPrisma = prisma;
}
