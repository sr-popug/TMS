'use server';

import { prisma } from '@/shared/config';

export const getClubs = async (tournamentId: string) => {
  try {
    return await prisma.club.findMany({
      where: { tournamentId },
      orderBy: { title: 'asc' },
      include: { _count: { select: { fighters: true } } },
    });
  } catch (error) {
    console.error(error);
    throw new Error('Не удалось загрузить команды');
  }
};
