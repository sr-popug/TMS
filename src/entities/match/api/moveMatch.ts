'use server';

import { prisma } from '@/shared/config';
import { requireAdmin } from '@/shared/lib/auth/session';
import { revalidatePath } from 'next/cache';
import { reorderQueue } from '../lib/reorderQueue';

/**
 * Переносит поединок на другой ковёр или меняет его порядок на ковре.
 * beforeMatchId - перед каким боем вставить; null означает в конец ковра.
 */
export const moveMatch = async (
  matchId: string,
  targetTatami: number,
  beforeMatchId: string | null = null,
) => {
  await requireAdmin();

  try {
    if (!Number.isInteger(targetTatami) || targetTatami < 1) {
      throw new Error('Некорректный номер ковра');
    }

    await prisma.$transaction(
      async tx => {
        const match = await tx.match.findUnique({ where: { id: matchId } });
        if (!match) throw new Error('Поединок не найден');
        if (!match.tournamentId) throw new Error('У поединка нет турнира');

        const scheduled = await tx.match.findMany({
          where: { tournamentId: match.tournamentId, tatami: { not: null } },
          orderBy: [{ tatami: 'asc' }, { slotNumber: 'asc' }],
        });

        const reordered = reorderQueue(
          scheduled,
          matchId,
          targetTatami,
          beforeMatchId,
        );

        const original = new Map(scheduled.map(item => [item.id, item]));

        for (const item of reordered) {
          const previous = original.get(item.id);
          if (!previous) continue;

          if (
            previous.tatami !== item.tatami ||
            previous.slotNumber !== item.slotNumber
          ) {
            await tx.match.update({
              where: { id: item.id },
              data: { tatami: item.tatami, slotNumber: item.slotNumber },
            });
          }
        }
      },
      { timeout: 30000, maxWait: 15000 },
    );

    revalidatePath('/', 'layout');
  } catch (err) {
    console.error('Ошибка в moveMatch:', err);
    throw new Error('Не удалось переместить поединок');
  }
};
