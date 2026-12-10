'use server';

import { prisma } from '@/shared/config';
import { requireAdmin } from '@/shared/lib/auth/session';
import type { Fighter } from '@/shared/lib/prisma/client';

export const addFighter = async (
  fighter: Omit<Fighter, 'id' | 'place'>,
) => {
  await requireAdmin();
  try {
    const {
      name,
      birthday,
      weight,
      gender,
      order,
      clubId,
      categoryId,
      tournamentId,
    } = fighter;

    const data = await prisma.fighter.create({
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
    throw new Error('Не удалось добавить спортсмена');
  }
};
