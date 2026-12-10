'use server';

import { prisma } from '@/shared/config';
import { requireAdmin } from '@/shared/lib/auth/session';

export const deleteClub = async (id: number) => {
  await requireAdmin();

  try {
    // У бойцов clubId станет null (SetNull).
    return await prisma.club.delete({ where: { id } });
  } catch (error) {
    console.error(error);
    throw new Error('Не удалось удалить команду');
  }
};
