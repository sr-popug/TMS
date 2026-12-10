'use server';
import { prisma } from '@/shared/config';
import { cache } from 'react';

export interface TournamentFilters {
  q?: string;
  sport?: string;
}

export const getAllTournaments = cache(
  async (type: 'next' | 'prev', filters: TournamentFilters = {}) => {
    try {
      const now = new Date();
      const query = filters.q?.trim();
      const sport = filters.sport && filters.sport !== 'all'
        ? filters.sport
        : undefined;

      const data = await prisma.tournament.findMany({
        where: {
          startDate: type === 'next' ? { gte: now } : { lt: now },
          ...(sport ? { sport } : {}),
          ...(query
            ? {
                OR: [
                  { name: { contains: query, mode: 'insensitive' as const } },
                  { place: { contains: query, mode: 'insensitive' as const } },
                ],
              }
            : {}),
        },
        orderBy: { startDate: type === 'next' ? 'asc' : 'desc' },
      });
      return data;
    } catch (error) {
      console.error('getAllTournaments:', error);
      const reason =
        error instanceof Error ? error.message : String(error);
      throw new Error(`Не удалось загрузить турниры: ${reason}`);
    }
  },
);
