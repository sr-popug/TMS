'use server';

import { prisma } from '@/shared/config';
import { requireAdmin } from '@/shared/lib/auth/session';
import type { Fighter } from '@/shared/lib/prisma/client';

export const changeFighter = async (fighter: Omit<Fighter, 'place'>) => {
  await requireAdmin();
  try {
    const {
      id,
      name,
      birthday,
      weight,
      gender,
      order,
      clubId,
      categoryId,
      tournamentId,
    } = fighter;

    const data = await prisma.fighter.update({
      where: { id },
      data: {
        name,
        birthday,
        weight,
        gender,
        order,
        clubId,
        categoryId,
        tournamentId,
      },
    });
    return data;
  } catch (error) {
    console.error(error);
    throw new Error('Не удалось изменить данные спортсмена');
  }
};
