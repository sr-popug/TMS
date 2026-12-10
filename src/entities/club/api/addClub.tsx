'use server';

import { prisma } from '@/shared/config';
import { requireAdmin } from '@/shared/lib/auth/session';
import type { Club } from '@/shared/lib/prisma/client';

export const addClub = async (club: Omit<Club, 'id'>) => {
  await requireAdmin();
  try {
    const data = await prisma.club.create({
      data: {
        title: club.title,
        tournamentId: club.tournamentId,
      },
    });
    return data;
  } catch (error) {
    console.error(error);
    throw new Error('Не удалось добавить команду');
  }
};
