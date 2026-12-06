'use server';

import { prisma } from '@/shared/config';
import { requireAdmin } from '@/shared/lib/auth/session';

export type IncomingCategory = {
  /** id существующей категории, если она уже есть в БД. */
  id?: string;
  age: string;
  weight: string;
  tournamentId: string;
};

export const changeCategories = async (changedCategory: IncomingCategory[]) => {
  await requireAdmin();

  try {
    const tournamentId = changedCategory[0]?.tournamentId;
    if (!tournamentId) throw new Error('Нет tournamentId');

    return await prisma.$transaction(async tx => {
      const existing = await tx.category.findMany({
        where: { tournamentId },
      });

      const byId = new Map(existing.map(c => [c.id, c]));
      const byKey = new Map(existing.map(c => [`${c.age}_${c.weight}`, c]));
      const used = new Set<string>();

      let created = 0;
      let updated = 0;

      for (const item of changedCategory) {
        const target =
          (item.id ? byId.get(item.id) : undefined) ??
          byKey.get(`${item.age}_${item.weight}`);

        if (target) {
          used.add(target.id);
          if (target.age !== item.age || target.weight !== item.weight) {
            await tx.category.update({
              where: { id: target.id },
              data: { age: item.age, weight: item.weight },
            });
            updated++;
          }
        } else {
          await tx.category.create({
            data: {
              age: item.age,
              weight: item.weight,
              tournamentId,
            },
          });
          created++;
        }
      }

      const toDelete = existing.filter(c => !used.has(c.id));

      if (toDelete.length) {
        // Бойцы не должны исчезнуть вместе с категорией.
        await tx.fighter.updateMany({
          where: { categoryId: { in: toDelete.map(c => c.id) } },
          data: { categoryId: null },
        });

        await tx.category.deleteMany({
          where: { id: { in: toDelete.map(c => c.id) } },
        });
      }

      return { created, updated, deleted: toDelete.length };
    });
  } catch (error) {
    console.error(error);
    throw new Error('Не удалось изменить категории');
  }
};
