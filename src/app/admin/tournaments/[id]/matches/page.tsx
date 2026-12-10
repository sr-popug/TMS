// Проверь путь к своей призме
import { getDisciplines } from '@/entities/discipline';
import { prisma } from '@/shared/config';
import { MatchList } from '@/widgets/Matches';

export const dynamic = 'force-dynamic'; // Отключаем статическое кэширование страницы

export default async function MatchesPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const disciplines = await getDisciplines(id);

  // 🎯 Вытягиваем все матчи этого турнира со ВСЕМИ связями, которые требует FighterWithRelations
  const matches = await prisma.match.findMany({
    where: {
      tournamentId: id,
    },

    include: {
      category: true,
      fighter1: {
        include: {
          club: true,
          category: true,
        },
      },
      fighter2: {
        include: {
          club: true,
          category: true,
        },
      },
    },
    orderBy: [{ tatami: 'asc' }, { slotNumber: 'asc' }],
  });

  return (
    <article>
      <h2 className='font-bold text-xl mb-2 '>Поединки</h2>
      <MatchList
        tournamentId={id}
        initialMatches={matches}
        disciplines={disciplines}
      />
    </article>
  );
}
