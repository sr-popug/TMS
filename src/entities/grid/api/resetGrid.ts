'use server';

import { prisma } from '@/shared/config';
import { requireAdmin } from '@/shared/lib/auth/session';

export const resetGrid = async (categoryId: string) => {
  await requireAdmin();
  await prisma.match.deleteMany({
    where: { categoryId },
  });

  await prisma.fighter.updateMany({
    where: { categoryId },
    data: { order: 0, place: null },
  });
};
