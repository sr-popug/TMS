import { TournamentFilters, TournamentList } from '@/widgets/TournamentList';
import Link from 'next/link';

export default async function Home({
  searchParams,
}: {
  searchParams: Promise<{ q?: string; sport?: string }>;
}) {
  const { q = '', sport = 'all' } = await searchParams;
  const filters = { q, sport };

  return (
    <section>
      <Link
        className='block w-full py-1 rounded-sm border border-ghost bg-card mb-5 text-center'
        href={'/admin/tournaments/create'}
      >
        Создать турнир
      </Link>

      <TournamentFilters initialQuery={q} initialSport={sport} />

      <TournamentList
        isAdmin
        type='next'
        header='Ближайшие турниры'
        filters={filters}
      />
      <TournamentList
        isAdmin
        type='prev'
        header='Прошедшие турниры'
        filters={filters}
      />
    </section>
  );
}
