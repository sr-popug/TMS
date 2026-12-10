'use server';

import { prisma } from '@/shared/config';
import { requireAdmin } from '@/shared/lib/auth/session';
import type { Club } from '@/shared/lib/prisma/client';

export const changeClub = async (club: Club) => {
  await requireAdmin();

  try {
    return await prisma.club.update({
      where: { id: club.id },
      data: {
        title: club.title,
        coach: club.coach,
        city: club.city,
      },
    });
  } catch (error) {
    console.error(error);
    throw new Error('Не удалось изменить команду');
  }
};
