import { getSport } from '@/shared/config/sports';
import { FormattedDate } from '@/shared/ui';
import { CalendarDays, ChevronRight, MapPin, SearchX } from 'lucide-react';
import Link from 'next/link';
import { getAllTournaments } from '../api/getAllTournaments';
import { TournamentTableProps } from '../types/TournamentTableProps';

const SPORT_BADGES: Record<string, string> = {
  mma: 'border-red-500/30 bg-red-500/10 text-red-600 dark:text-red-400',
  pankration:
    'border-blue-500/30 bg-blue-500/10 text-blue-600 dark:text-blue-400',
  'hand-to-hand':
    'border-green-500/30 bg-green-500/10 text-green-600 dark:text-green-400',
};

export async function TournamentTableData({
  type,
  isAdmin,
  filters,
}: TournamentTableProps) {
  const tournaments = await getAllTournaments(type, filters);

  if (!tournaments.length) {
    return (
      <p className='mb-10 flex items-center gap-2 text-ghost'>
        <SearchX className='h-4 w-4' /> Ничего не найдено
      </p>
    );
  }

  return (
    <div className='grid gap-3 mb-10'>
      {tournaments.map(tournament => {
        const sport = getSport(tournament.sport);

        return (
          <Link
            key={tournament.id}
            href={`${isAdmin ? '/admin' : ''}/tournaments/${tournament.id}`}
            className='group rounded-xl border bg-card p-4 transition-all hover:border-primary/50 hover:shadow-md'
          >
            <div className='flex items-start justify-between gap-3'>
              <div className='min-w-0 space-y-1.5'>
                <div className='flex items-center gap-2 flex-wrap'>
                  <strong className='text-base'>{tournament.name}</strong>

                  {sport && (
                    <span
                      className={`text-xs px-2 py-0.5 rounded-full border ${
                        SPORT_BADGES[sport.id] ??
                        'border-border bg-muted text-muted-foreground'
                      }`}
                    >
                      {sport.name}
                    </span>
                  )}
                </div>

                <p className='text-sm text-muted-foreground flex items-center gap-1.5'>
                  <MapPin className='h-3.5 w-3.5 shrink-0' />
                  <span className='truncate'>{tournament.place}</span>
                </p>
              </div>

              <ChevronRight className='h-4 w-4 shrink-0 text-muted-foreground transition-transform group-hover:translate-x-0.5' />
            </div>

            <div className='mt-3 flex items-center gap-1.5 text-sm text-muted-foreground'>
              <CalendarDays className='h-3.5 w-3.5' />
              <FormattedDate tournament={tournament} />
            </div>
          </Link>
        );
      })}
    </div>
  );
}
