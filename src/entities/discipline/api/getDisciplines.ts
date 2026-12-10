'use server';

import { prisma } from '@/shared/config';

export const getDisciplines = async (tournamentId: string) => {
  try {
    return await prisma.discipline.findMany({
      where: { tournamentId },
      orderBy: { name: 'asc' },
    });
  } catch (error) {
    console.error(error);
    throw new Error('Не удалось загрузить дисциплины');
  }
};
