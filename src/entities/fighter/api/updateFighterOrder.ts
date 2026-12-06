'use server';
import { prisma } from '@/shared/config';
import { requireAdmin } from '@/shared/lib/auth/session';

export const updateFighterOrder = async (fighterId: number, order: number) => {
  await requireAdmin();
  try {
    await prisma.fighter.update({
      where: { id: fighterId },
      data: { order },
    });
  } catch (error) {
    console.error(error);
    throw Error('Не удалось обновить номер спортсмена');
  }
};
