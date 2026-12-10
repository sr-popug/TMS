'use server';
import { formatCategory } from '@/entities/category/lib/formatCategory';
import { prisma } from '@/shared/config';

export const getGrids = async (tournamentId: string) => {
  const categories = await prisma.category.findMany({
    where: { tournamentId },
    include: {
      fighters: {
        orderBy: { order: 'asc' },
      },
      matches: {
        orderBy: [{ round: 'asc' }, { number: 'asc' }],
        include: {
          fighter1: true,
          fighter2: true,
        },
      },
      discipline: true,
    },
  });

  return categories
    .filter(c => c.fighters.length >= 1)
    .map(c => {
      // Для трёх бойцов buildBracket делает круговую: 3 боя в одном раунде.
      const isRoundRobin = c.fighters.length === 3;

      return {
        categoryId: c.id,
        categoryLabel: formatCategory(c),
        fightersCount: c.fighters.length,
        // Та же формула, что использует buildBracket:
        // сетка дополняется до степени двойки.
        rounds: c.matches.length
          ? Math.max(...c.matches.map(m => m.round))
          : isRoundRobin
            ? 1
            : Math.ceil(Math.log2(Math.max(2, c.fighters.length))),
        matchesCount:
          c.matches.length || (isRoundRobin ? 3 : Math.max(1, c.fighters.length - 1)),
        hasMatches: c.matches.length > 0,
        disciplineId: c.disciplineId,
        disciplineName: c.discipline?.name ?? null,
      };
    })
    .sort((a, b) => b.fightersCount - a.fightersCount);
};
