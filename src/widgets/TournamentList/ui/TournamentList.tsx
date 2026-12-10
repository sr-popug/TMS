import type { TournamentFilters as Filters } from '@/entities/tournament/api/getAllTournaments';
import { TournamentTable } from '@/entities/tournament';

interface Props {
  type: 'next' | 'prev';
  header: string;
  isAdmin?: boolean;
  filters?: Filters;
}

export default function TournamentList({
  type,
  header,
  isAdmin,
  filters,
}: Props) {
  return (
    <article>
      <h2 className='text-3xl font-bold mb-6'>{header}</h2>
      <TournamentTable
        isAdmin={isAdmin || false}
        type={type}
        filters={filters}
      />
    </article>
  );
}
