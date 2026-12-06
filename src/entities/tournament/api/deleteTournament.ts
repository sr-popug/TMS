'use server';

import { prisma } from '@/shared/config';
import { requireAdmin } from '@/shared/lib/auth/session';

export async function deleteTournament(id: string) {
  await requireAdmin();
  try {
    const data = await prisma.tournament.delete({
      where: {
        id,
      },
    });
    return data;
  } catch (error) {
    console.error(error);
    throw new Error('Не удалось удалить турнир');
  }
}
