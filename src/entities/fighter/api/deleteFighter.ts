'use server';

import { prisma } from '@/shared/config';
import { requireAdmin } from '@/shared/lib/auth/session';

export const deleteFighter = async (id: number) => {
  await requireAdmin();
  try {
    const data = await prisma.$transaction(async tx => {
      // Match.winner не является внешним ключом, поэтому чистим вручную,
      // иначе в сетке останется ссылка на удаленного бойца.
      await tx.match.updateMany({
        where: { winner: id },
        data: { winner: null },
      });

      return tx.fighter.delete({ where: { id } });
    });

    return data;
  } catch (error) {
    console.error(error);
    throw new Error('Не удалось удалить спортсмена');
  }
};
