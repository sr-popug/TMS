'use server';
import { prisma } from '@/shared/config';
import { requireAdmin } from '@/shared/lib/auth/session';

export const resetAllGrids = async (tournamentId: string) => {
  await requireAdmin();
  try {
    const categories = await prisma.category.findMany({
      where: { tournamentId },
      select: { id: true },
    });

    for (const cat of categories) {
      await prisma.match.deleteMany({ where: { categoryId: cat.id } });
      await prisma.fighter.updateMany({
        where: { categoryId: cat.id },
        data: { order: 0, place: null },
      });
    }
  } catch (err) {
    console.error(err);
    throw Error('Не удалось сбросить сетки ');
  }
};
