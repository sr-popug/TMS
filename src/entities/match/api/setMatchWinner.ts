'use server';

import { prisma } from '@/shared/config';
import { requireAdmin } from '@/shared/lib/auth/session';
import { revalidatePath } from 'next/cache';

type MatchNode = {
  id: string;
  number: number;
  round: number;
  categoryId: string | null;
};

export const setMatchWinner = async (matchId: string, winnerId: number) => {
  await requireAdmin();

  try {
    await prisma.$transaction(async tx => {
      const match = await tx.match.findUnique({ where: { id: matchId } });
      if (!match) throw new Error('Матч не найден');

      if (
        match.fighter1Id !== winnerId &&
        match.fighter2Id !== winnerId
      ) {
        throw new Error('Победитель должен быть участником матча');
      }

      if (match.winner === winnerId) return;

      const previousWinnerId = match.winner;

      await tx.match.update({
        where: { id: matchId },
        data: { winner: winnerId },
      });

      // Продвигаем победителя в следующий матч по позиции в дереве.
      const advance = async (
        from: MatchNode,
        winner: number,
      ): Promise<void> => {
        const nextNumber = Math.ceil(from.number / 2);
        const next = await tx.match.findFirst({
          where: {
            categoryId: from.categoryId,
            round: from.round + 1,
            number: nextNumber,
          },
        });
        if (!next) return;

        await tx.match.update({
          where: { id: next.id },
          data:
            from.number % 2 === 1
              ? { fighter1Id: winner }
              : { fighter2Id: winner },
        });

        await promote(next.id);
      };

      // Если у матча есть только один боец, а второй уже неоткуда взять,
      // он проходит дальше без боя.
      const promote = async (id: string): Promise<void> => {
        const node = await tx.match.findUnique({ where: { id } });
        if (!node || node.winner) return;

        const hasFirst = node.fighter1Id != null;
        const hasSecond = node.fighter2Id != null;
        if (hasFirst === hasSecond) return;

        const otherSide = hasFirst ? 2 : 1;
        const siblingNumber =
          otherSide === 1 ? node.number * 2 - 1 : node.number * 2;

        const sibling = await tx.match.findFirst({
          where: {
            categoryId: node.categoryId,
            round: node.round - 1,
            number: siblingNumber,
          },
        });
        if (sibling) return;

        const walkoverWinner = hasFirst ? node.fighter1Id! : node.fighter2Id!;
        await tx.match.update({
          where: { id: node.id },
          data: { winner: walkoverWinner },
        });

        await advance(node, walkoverWinner);
      };

      // Убираем старого победителя из всех следующих раундов,
      // если админ поменял результат.
      const clearFuture = async (
        from: MatchNode,
        oldWinner: number,
      ): Promise<void> => {
        let round = from.round + 1;
        let number = Math.ceil(from.number / 2);

        while (true) {
          const node = await tx.match.findFirst({
            where: { categoryId: from.categoryId, round, number },
          });
          if (!node) return;

          const data: {
            fighter1Id?: null;
            fighter2Id?: null;
            winner?: null;
          } = {};
          if (node.fighter1Id === oldWinner) data.fighter1Id = null;
          if (node.fighter2Id === oldWinner) data.fighter2Id = null;
          if (node.winner === oldWinner) data.winner = null;

          if (Object.keys(data).length === 0) return;

          await tx.match.update({ where: { id: node.id }, data });

          if (node.winner !== oldWinner) return;

          number = Math.ceil(number / 2);
          round++;
        }
      };

      if (previousWinnerId && previousWinnerId !== winnerId) {
        await clearFuture(match, previousWinnerId);
      }

      await advance(match, winnerId);
    });

    revalidatePath('/', 'layout');
  } catch (err) {
    console.error('Ошибка в setMatchWinner:', err);
    throw new Error('Не удалось сохранить победителя');
  }
};
