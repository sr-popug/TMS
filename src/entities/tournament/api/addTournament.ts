'use server';

import { prisma } from '@/shared/config';
import { requireAdmin } from '@/shared/lib/auth/session';
import type { Tournament } from '@/shared/lib/prisma/client';
import { sanitizeHtml } from '@/shared/lib/sanitizeHtml';

export async function addTournament(data: Omit<Tournament, 'id'>) {
  await requireAdmin();
  try {
    const tournament = await prisma.tournament.create({
      data: {
        name: data.name,
        description: data.description,
        info: sanitizeHtml(data.info),
        place: data.place,
        startDate: data.startDate,
        endDate: data.endDate,
      },
    });
    return tournament;
  } catch (error) {
    console.error(error);

    throw new Error('Не удалось создать турнир');
  }
}
