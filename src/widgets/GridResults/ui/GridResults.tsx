'use client';

import {
  computeStandings,
  type StandingsMatch,
} from '@/entities/match/lib/standings';
import ResultRow from './ResultRow';
import TiebreakControls from './TiebreakControls';

interface Props {
  matches: StandingsMatch[];
  onPlaceChange?: (fighterId: number, place: number | null) => void;
  isSaving?: boolean;
}

export default function GridResults({
  matches,
  onPlaceChange,
  isSaving,
}: Props) {
  if (!matches.length) return null;

  const standings = computeStandings(matches);

  return (
    <section className='border rounded-xl p-4 bg-card w-full min-w-0'>
      <h3 className='font-bold text-lg mb-2'>Результаты</h3>

      <div>
        {standings.podium.map((entry, index) => (
          <ResultRow key={`${entry.place}-${entry.fighterId ?? index}`} entry={entry} />
        ))}
      </div>

      {standings.kind === 'round-robin' && standings.hasTies && (
        <TiebreakControls
          rows={standings.rows.filter(row => row.tied)}
          onPlaceChange={onPlaceChange}
          isSaving={isSaving}
        />
      )}
    </section>
  );
}
