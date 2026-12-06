'use server';
import { prisma } from '@/shared/config';
import { requireAdmin } from '@/shared/lib/auth/session';
import { generateGrid } from './generateGrid';

export const generateAllGrids = async (tournamentId: string) => {
  await requireAdmin();
  try {
    const categories = await prisma.category.findMany({
      where: {
        tournamentId,
        fighters: { some: {} },
      },
      select: { id: true, matches: { select: { id: true } } },
    });

    const toGenerate = categories.filter(c => c.matches.length === 0);

    for (const cat of toGenerate) {
      await generateGrid(cat.id);
    }
  } catch (err) {
    console.error(err);
    throw Error('Не удалось сгенирировать сетки');
  }
};
