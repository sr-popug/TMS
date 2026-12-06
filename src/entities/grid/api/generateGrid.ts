'use server';

import { prisma } from '@/shared/config';
import { requireAdmin } from '@/shared/lib/auth/session';
import { buildBracket } from '../lib/bracket';

export const generateGrid = async (categoryId: string) => {
  await requireAdmin();

  const category = await prisma.category.findUnique({
    where: { id: categoryId },
    include: {
      fighters: true,
      matches: true,
    },
  });

  if (!category) throw new Error('Категория не найдена');
  if (category.fighters.length < 1) throw new Error('Нет бойцов');
  if (category.matches.length > 0) throw new Error('Сетка уже сгенерирована');

  const { matches, order } = buildBracket(category.fighters.map(f => f.id));

  await prisma.$transaction([
    prisma.fighter.updateMany({
      where: { categoryId },
      data: { place: null },
    }),
    ...order.map((fighterId, index) =>
      prisma.fighter.update({
        where: { id: fighterId },
        data: { order: index },
      }),
    ),
    ...matches.map(match =>
      prisma.match.create({
        data: {
          categoryId,
          tournamentId: category.tournamentId,
          ...match,
        },
      }),
    ),
  ]);
};
