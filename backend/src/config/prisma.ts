import { PrismaClient } from '@prisma/client';
import { env } from './env';

const globalForPrisma = globalThis as unknown as {
  prisma?: PrismaClient;
  sqliteConfigured?: boolean;
};

export const prisma =
  globalForPrisma.prisma ??
  new PrismaClient({
    log: env.NODE_ENV === 'development' ? ['warn', 'error'] : ['error'],
  });

if (env.NODE_ENV !== 'production') {
  globalForPrisma.prisma = prisma;
}

export async function initializeDatabase(): Promise<void> {
  await prisma.$connect();

  if (env.DATABASE_URL.startsWith('file:') && !globalForPrisma.sqliteConfigured) {
    // Enable WAL and busy timeout so concurrent booking transactions serialize safely.
    await prisma.$queryRawUnsafe('PRAGMA journal_mode = WAL;');
    await prisma.$queryRawUnsafe('PRAGMA busy_timeout = 5000;');
    await prisma.$queryRawUnsafe('PRAGMA foreign_keys = ON;');
    globalForPrisma.sqliteConfigured = true;
  }
}
