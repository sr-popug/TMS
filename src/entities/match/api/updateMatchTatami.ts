'use server';

import { prisma } from '@/shared/config';
import { requireAdmin } from '@/shared/lib/auth/session';
import { revalidatePath } from 'next/cache';

export const updateMatchTatami = async (
  matchId: string,
  tatami: number,
  slotNumber: number,
) => {
  await requireAdmin();
  try {
    await prisma.match.update({
      where: { id: matchId },
      data: { tatami, slotNumber },
    });
    revalidatePath('/', 'layout');
  } catch (err) {
    console.error(err);
    throw new Error('Не удалось переместить поединок');
  }
};
