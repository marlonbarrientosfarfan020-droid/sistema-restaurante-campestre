import { PrismaPg } from "@prisma/adapter-pg";
import { PrismaClient } from "@/app/generated/prisma/client";

const globalForPrisma = globalThis as unknown as {
  prisma: PrismaClient | undefined;
  connectionString: string | undefined;
};

function getConnectionString(): string {
  const url = process.env.DATABASE_URL?.trim();

  if (!url) {
    throw new Error(
      "DATABASE_URL no está configurada en el archivo .env."
    );
  }

  return url;
}

function getPrismaInstance(): PrismaClient {
  const connectionString = getConnectionString();

  if (
    globalForPrisma.prisma &&
    globalForPrisma.connectionString &&
    globalForPrisma.connectionString !== connectionString
  ) {
    void globalForPrisma.prisma.$disconnect().catch(() => {});
    globalForPrisma.prisma = undefined;
  }

  if (!globalForPrisma.prisma) {
    const adapter = new PrismaPg({
      connectionString,
    });

    globalForPrisma.prisma = new PrismaClient({
      adapter,
    });
    globalForPrisma.connectionString = connectionString;
  }

  return globalForPrisma.prisma;
}

export const prisma: PrismaClient = new Proxy({} as PrismaClient, {
  get(_target, prop) {
    const client = getPrismaInstance();
    const value = Reflect.get(client, prop, client);
    return typeof value === "function" ? value.bind(client) : value;
  },
});
