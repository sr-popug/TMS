'use server';

import { prisma } from '@/shared/config';
import { getSport } from '@/shared/config/sports';
import { requireAdmin } from '@/shared/lib/auth/session';
import type { Tournament } from '@/shared/lib/prisma/client';
import { sanitizeHtml } from '@/shared/lib/sanitizeHtml';

export async function addTournament(data: Omit<Tournament, 'id'>) {
  await requireAdmin();

  try {
    return await prisma.$transaction(
      async tx => {
        const tournament = await tx.tournament.create({
          data: {
            sport: data.sport ?? null,
            name: data.name,
            description: data.description,
            info: sanitizeHtml(data.info),
            place: data.place,
            startDate: data.startDate,
            endDate: data.endDate,
          },
        });

        // Сразу создаём категории по виду спорта.
        const sport = getSport(data.sport);

        if (sport) {
          for (const preset of sport.presets) {
            let disciplineId: string | null = null;

            // Если у пресета есть дисциплина (панкратион, рукопашный бой) —
            // заводим её отдельно.
            if (preset.disciplineName) {
              const discipline = await tx.discipline.create({
                data: {
                  name: preset.disciplineName,
                  tournamentId: tournament.id,
                },
              });
              disciplineId = discipline.id;
            }

            if (preset.categories.length) {
              await tx.category.createMany({
                data: preset.categories.map(category => ({
                  tournamentId: tournament.id,
                  disciplineId,
                  age: category.age,
                  weight: category.weight,
                  gender: category.gender,
                })),
              });
            }
          }
        }

        return tournament;
      },
      { timeout: 30000 },
    );
  } catch (error) {
    console.error(error);
    throw new Error('Не удалось создать турнир');
  }
}
