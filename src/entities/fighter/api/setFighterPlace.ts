'use server';

import { prisma } from '@/shared/config';
import { requireAdmin } from '@/shared/lib/auth/session';
import { revalidatePath } from 'next/cache';

/**
 * Ручное место бойца (1..3). Используется для распределения мест
 * в круговой, когда у нескольких бойцов одинаковое число побед.
 */
export const setFighterPlace = async (
  fighterId: number,
  place: number | null,
) => {
  await requireAdmin();

  if (place !== null && ![1, 2, 3].includes(place)) {
    throw new Error('Место должно быть от 1 до 3');
  }

  try {
    const fighter = await prisma.fighter.findUnique({
      where: { id: fighterId },
      select: { categoryId: true },
    });
    if (!fighter) throw new Error('Боец не найден');

    await prisma.$transaction(async tx => {
      if (place !== null && fighter.categoryId) {
        // Одно место в категории достаётся только одному бойцу.
        await tx.fighter.updateMany({
          where: { categoryId: fighter.categoryId, place },
          data: { place: null },
        });
      }

      await tx.fighter.update({
        where: { id: fighterId },
        data: { place },
      });
    });

    revalidatePath('/', 'layout');
  } catch (error) {
    console.error(error);
    throw new Error('Не удалось сохранить место бойца');
  }
};
