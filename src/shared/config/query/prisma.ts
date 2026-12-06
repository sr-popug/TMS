import { PrismaClient } from '@/shared/lib/prisma/client';
import { PrismaPg } from '@prisma/adapter-pg';

const globalForPrisma = globalThis as unknown as {
  prisma?: PrismaClient;
};

// Supabase-пулер ограничивает число клиентов на проект (в session mode — 15).
// По умолчанию pg открывает до 10 соединений на процесс, поэтому ограничиваем.
const poolMax = Number(process.env.DATABASE_POOL_MAX ?? 1);

const adapter = new PrismaPg({
  connectionString: process.env.DATABASE_URL!,
  max: Number.isFinite(poolMax) && poolMax > 0 ? poolMax : 1,
});

const prisma = globalForPrisma.prisma ?? new PrismaClient({ adapter });

// В dev-режиме HMR пересоздаёт модули, а без кэша это плодит соединения с БД.
if (process.env.NODE_ENV !== 'production') {
  globalForPrisma.prisma = prisma;
}

export default prisma;
