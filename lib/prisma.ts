import { PrismaNeon } from "@prisma/adapter-neon";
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
      "DATABASE_URL no está configurada en el entorno."
    );
  }

  return url;
}

function esConexionNeon(connectionString: string): boolean {
  const adaptadorForzado = process.env.PRISMA_ADAPTER?.trim().toLowerCase();

  if (adaptadorForzado === "neon") {
    return true;
  }

  if (adaptadorForzado === "pg") {
    return false;
  }

  try {
    const { hostname } = new URL(connectionString);
    return hostname === "neon.tech" || hostname.endsWith(".neon.tech");
  } catch {
    return connectionString.includes("neon.tech");
  }
}

function createPrismaAdapter(connectionString: string) {
  if (esConexionNeon(connectionString)) {
    return new PrismaNeon({
      connectionString,
    });
  }

  return new PrismaPg({
    connectionString,
  });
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
    const adapter = createPrismaAdapter(connectionString);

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
