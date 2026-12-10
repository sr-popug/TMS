'use server';

import { prisma } from '@/shared/config';
import { requireAdmin } from '@/shared/lib/auth/session';

export const deleteDiscipline = async (id: string) => {
  await requireAdmin();

  try {
    return await prisma.$transaction(async tx => {
      const categories = await tx.category.findMany({
        where: { disciplineId: id },
        select: { id: true },
      });
      const categoryIds = categories.map(category => category.id);

      if (categoryIds.length) {
        // Сначала матчи и бойцы, потом категории (иначе останутся сироты).
        await tx.match.deleteMany({
          where: { categoryId: { in: categoryIds } },
        });
        await tx.fighter.deleteMany({
          where: { categoryId: { in: categoryIds } },
        });
        await tx.category.deleteMany({
          where: { id: { in: categoryIds } },
        });
      }

      return tx.discipline.delete({ where: { id } });
    });
  } catch (error) {
    console.error(error);
    throw new Error('Не удалось удалить дисциплину');
  }
};
