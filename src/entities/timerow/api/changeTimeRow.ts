'use server';

import { prisma } from '@/shared/config';
import { requireAdmin } from '@/shared/lib/auth/session';
import type { TimeRow } from '@/shared/lib/prisma/client';

export const changeTimeRows = async (changedTimeRow: Omit<TimeRow, 'id'>[]) => {
  await requireAdmin();

  try {
    const tournamentId = changedTimeRow[0]?.tournamentId;
    if (!tournamentId) throw new Error('Нет tournamentId');

    const rows = changedTimeRow.map(({ date, timeline, event, tournamentId }) => ({
      date,
      timeline,
      event,
      tournamentId,
    }));

    const data = await prisma.$transaction(async tx => {
      await tx.timeRow.deleteMany({ where: { tournamentId } });
      return tx.timeRow.createMany({ data: rows });
    });

    return data;
  } catch (error) {
    console.error(error);
    throw new Error('Не удалось изменить расписание');
  }
};
