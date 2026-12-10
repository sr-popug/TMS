'use server';

import { prisma } from '@/shared/config';
import { requireAdmin } from '@/shared/lib/auth/session';

export const addDiscipline = async (name: string, tournamentId: string) => {
  await requireAdmin();

  const trimmed = name.trim();
  if (!trimmed) throw new Error('Введите название дисциплины');

  try {
    return await prisma.discipline.create({
      data: { name: trimmed, tournamentId },
    });
  } catch (error) {
    console.error(error);
    throw new Error('Не удалось добавить дисциплину (возможно, она уже есть)');
  }
};
