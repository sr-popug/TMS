'use server';

import { prisma } from '@/shared/config';
import { requireAdmin } from '@/shared/lib/auth/session';
import { revalidatePath } from 'next/cache';
import { getMatchesWithCategory } from './getMatchesWithCategory';

export const scheduleMatches = async (
  tournamentId: string,
  tatamiCount: number,
) => {
  await requireAdmin();

  try {
    if (!Number.isInteger(tatamiCount) || tatamiCount < 1) {
      throw new Error('Количество ковров должно быть целым числом больше 0');
    }

    const matches = await getMatchesWithCategory(tournamentId);

    const sortedMatches = matches
      .filter(
        el =>
          (el.category?.fighters.length ?? 0) > 1 &&
          el.fighter1Id != null &&
          el.fighter2Id != null &&
          el.winner == null,
      )
      .sort((a, b) => {
        if (a.round !== b.round) return a.round - b.round;

        const aAge = a.category?.age || '';
        const bAge = b.category?.age || '';
        if (aAge !== bAge) return aAge.localeCompare(bAge);

        const aWeight = a.category?.weight || '';
        const bWeight = b.category?.weight || '';
        if (aWeight !== bWeight) {
          const diff = parseFloat(aWeight) - parseFloat(bWeight);
          if (!Number.isNaN(diff) && diff !== 0) return diff;
        }

        const aHasFighters = a.fighter1Id && a.fighter2Id ? 1 : 0;
        const bHasFighters = b.fighter1Id && b.fighter2Id ? 1 : 0;
        if (bHasFighters !== aHasFighters) return bHasFighters - aHasFighters;

        return a.number - b.number;
      });

    const tatamiSlots: Record<number, number> = {};
    const timeline: Record<number, Record<number, number[]>> = {};

    for (let t = 1; t <= tatamiCount; t++) {
      tatamiSlots[t] = 1;
      timeline[t] = {};
    }

    let currentRound = sortedMatches[0]?.round || 1;
    let ageTatamiMap: Record<string, number> = {};

    const isFighterBusy = (
      fighterIds: number[],
      slot: number,
      tatami: number,
    ): boolean => {
      for (let s = slot - 1; s <= slot + 1; s++) {
        const busyIds = timeline[tatami][s] || [];
        if (fighterIds.some(id => busyIds.includes(id))) return true;
      }
      return false;
    };

    const assignments: {
      id: string;
      tatami: number;
      slotNumber: number;
    }[] = [];

    for (const match of sortedMatches) {
      if (match.round !== currentRound) {
        currentRound = match.round;
        ageTatamiMap = {};
      }

      const ageGroup = match.category?.age || 'without_age';
      const currentFighterIds = [match.fighter1Id, match.fighter2Id].filter(
        (id): id is number => id != null,
      );

      let targetTatami = 1;

      if (ageTatamiMap[ageGroup]) {
        targetTatami = ageTatamiMap[ageGroup];
      } else {
        let minMatches = Infinity;
        for (let t = 1; t <= tatamiCount; t++) {
          if (tatamiSlots[t] < minMatches) {
            minMatches = tatamiSlots[t];
            targetTatami = t;
          }
        }
        ageTatamiMap[ageGroup] = targetTatami;
      }

      let currentSlot = tatamiSlots[targetTatami];

      while (isFighterBusy(currentFighterIds, currentSlot, targetTatami)) {
        currentSlot++;
      }

      if (currentFighterIds.length > 0) {
        timeline[targetTatami][currentSlot] = currentFighterIds;
      }

      assignments.push({
        id: match.id,
        tatami: targetTatami,
        slotNumber: currentSlot,
      });

      if (currentSlot >= tatamiSlots[targetTatami]) {
        tatamiSlots[targetTatami] = currentSlot + 1;
      }
    }

    // Сброс и запись нового распределения одной транзакцией:
    // при ошибке старое расписание не будет потеряно.
    await prisma.$transaction([
      prisma.match.updateMany({
        where: { tournamentId },
        data: { tatami: null, slotNumber: null },
      }),
      ...assignments.map(assignment =>
        prisma.match.update({
          where: { id: assignment.id },
          data: {
            tatami: assignment.tatami,
            slotNumber: assignment.slotNumber,
          },
        }),
      ),
    ]);

    revalidatePath('/', 'layout');
  } catch (err) {
    console.error('Ошибка в экшене scheduleMatches:', err);
    throw new Error('Не удалось сгенерировать расписание');
  }
};
