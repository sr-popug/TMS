import type { Club } from '@/shared/lib/prisma/client';

export type ClubWithCount = Club & { _count?: { fighters: number } };
