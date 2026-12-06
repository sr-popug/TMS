'use server';

import { prisma } from '@/shared/config';
import { requireAdmin } from '@/shared/lib/auth/session';
import { revalidatePath } from 'next/cache';
import { getMatchesWithCategory } from './getMatchesWithCategory';

export const scheduleMatches = async (
  tournamentId: string,
  tatamiCount: number,
  includeBronzeMatch = false,
) => {
  await requireAdmin();

  try {
    if (!Number.isInteger(tatamiCount) || tatamiCount < 1) {
      throw new Error('Количество ковров должно быть целым числом больше 0');
    }

    const matches = await getMatchesWithCategory(tournamentId);

    const positionKey = (
      categoryId: string | null,
      round: number,
      number: number,
    ) => `${categoryId ?? 'none'}:${round}:${number}`;

    const byPosition = new Map<string, (typeof matches)[number]>(
      matches.map(
        m => [positionKey(m.categoryId, m.round, m.number), m] as const,
      ),
    );

    const maxRoundByCategory = new Map<string | null, number>();
    for (const match of matches) {
      const current = maxRoundByCategory.get(match.categoryId) ?? 0;
      if (match.round > current) {
        maxRoundByCategory.set(match.categoryId, match.round);
      }
    }

    const isBronzeMatch = (match: (typeof matches)[number]) => {
      const maxRound = maxRoundByCategory.get(match.categoryId) ?? 0;
      return maxRound >= 2 && match.round === maxRound && match.number === 2;
    };

    // Планируем ВСЕ незавершённые поединки, включая будущие раунды:
    // у них может быть известен один участник или ни одного.
    // Завершённые (bye/сыгранные) не занимают время на ковре.
    const toSchedule = matches
      .filter(
        m =>
          m.winner == null && (includeBronzeMatch || !isBronzeMatch(m)),
      )
      .sort((a, b) => {
        // Стадия от финала: у 1/16 глубина 3, у финала 0. Сначала самые
        // ранние круги ВСЕХ категорий, финалы (3-е, затем 1-е) в конце.
        const depth = (m: (typeof matches)[number]) =>
          (maxRoundByCategory.get(m.categoryId) ?? m.round) - m.round;

        const aDepth = depth(a);
        const bDepth = depth(b);
        if (aDepth !== bDepth) return bDepth - aDepth;

        // Бой за 3 место всегда идёт раньше финала.
        const aBronze = isBronzeMatch(a);
        const bBronze = isBronzeMatch(b);
        if (aBronze !== bBronze) return aBronze ? -1 : 1;

        const aAge = a.category?.age || '';
        const bAge = b.category?.age || '';
        if (aAge !== bAge) return aAge.localeCompare(bAge);

        const aWeight = a.category?.weight || '';
        const bWeight = b.category?.weight || '';
        const diff = parseFloat(aWeight) - parseFloat(bWeight);
        if (!Number.isNaN(diff) && diff !== 0) return diff;

        return a.number - b.number;
      });

    const tatamiSlots: Record<number, number> = {};
    const timeline: Record<number, Record<number, number[]>> = {};

    for (let t = 1; t <= tatamiCount; t++) {
      tatamiSlots[t] = 1;
      timeline[t] = {};
    }

    // Категория закрепляется за одним ковром на весь турнир.
    const categoryTatami = new Map<string | null, number>();

    const isFighterBusy = (fighterIds: number[], slot: number): boolean => {
      if (fighterIds.length === 0) return false;

      for (let t = 1; t <= tatamiCount; t++) {
        for (let s = slot - 1; s <= slot + 1; s++) {
          const busyIds = timeline[t][s] || [];
          if (fighterIds.some(id => busyIds.includes(id))) return true;
        }
      }
      return false;
    };

    const assignedSlots = new Map<string, number>();
    const assignments: {
      id: string;
      tatami: number;
      slotNumber: number;
    }[] = [];

    // Раскладываем категории по коврам так, чтобы общее число боев
    // на коврах было максимально одинаковым: крупные категории
    // назначаем первыми на самый свободный ковёр.
    const matchesPerCategory = new Map<string | null, number>();
    for (const match of toSchedule) {
      matchesPerCategory.set(
        match.categoryId,
        (matchesPerCategory.get(match.categoryId) ?? 0) + 1,
      );
    }

    const tatamiLoad: Record<number, number> = {};
    for (let t = 1; t <= tatamiCount; t++) tatamiLoad[t] = 0;

    for (const [categoryId, count] of [...matchesPerCategory.entries()].sort(
      (a, b) => b[1] - a[1],
    )) {
      let bestTatami = 1;
      for (let t = 2; t <= tatamiCount; t++) {
        if (tatamiLoad[t] < tatamiLoad[bestTatami]) bestTatami = t;
      }
      categoryTatami.set(categoryId, bestTatami);
      tatamiLoad[bestTatami] += count;
    }

    for (const match of toSchedule) {
      // Матч не может начаться раньше, чем закончатся оба боя, из которых
      // определятся его участники.
      // Бой за 3 место зависит от полуфиналов 1 и 2, а не от матчей 2n-1/2n.
      const feederNumbers = isBronzeMatch(match)
        ? [1, 2]
        : [match.number * 2 - 1, match.number * 2];

      const feederSlots = feederNumbers
        .map(feederNumber =>
          byPosition.get(
            positionKey(match.categoryId, match.round - 1, feederNumber),
          ),
        )
        .map(feeder => (feeder ? assignedSlots.get(feeder.id) : undefined))
        .filter((slot): slot is number => slot != null);

      const earliestSlot = feederSlots.length
        ? Math.max(...feederSlots) + 1
        : 1;

      const knownFighterIds = [match.fighter1Id, match.fighter2Id].filter(
        (id): id is number => id != null,
      );

      const targetTatami = categoryTatami.get(match.categoryId) ?? 1;

      let slot = Math.max(tatamiSlots[targetTatami], earliestSlot);
      while (isFighterBusy(knownFighterIds, slot)) {
        slot++;
      }

      if (knownFighterIds.length > 0) {
        timeline[targetTatami][slot] = knownFighterIds;
      }

      assignedSlots.set(match.id, slot);
      assignments.push({
        id: match.id,
        tatami: targetTatami,
        slotNumber: slot,
      });

      if (slot >= tatamiSlots[targetTatami]) {
        tatamiSlots[targetTatami] = slot + 1;
      }
    }

    // Сброс и запись нового распределения одной транзакцией:
    // при ошибке старое расписание не будет потеряно.
    await prisma.$transaction([
      // У завершённых боёв сохраняем место на ковре, чтобы они оставались
      // видны в списке (их можно скрыть переключателем в UI).
      prisma.match.updateMany({
        where: { tournamentId, winner: null },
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
    ], { timeout: 60000, maxWait: 15000 });

    revalidatePath('/', 'layout');
  } catch (err) {
    console.error('Ошибка в экшене scheduleMatches:', err);
    throw new Error('Не удалось сгенерировать расписание');
  }
};
