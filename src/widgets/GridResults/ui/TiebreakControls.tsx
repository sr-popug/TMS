'use client';

import type { RoundRobinRow } from '@/entities/match/lib/standings';

interface Props {
  rows: RoundRobinRow[];
  onPlaceChange?: (fighterId: number, place: number | null) => void;
  isSaving?: boolean;
}

export default function TiebreakControls({
  rows,
  onPlaceChange,
  isSaving,
}: Props) {
  if (!rows.length) return null;

  return (
    <div className='mt-4 pt-3 border-t space-y-2'>
      <p className='text-sm font-medium'>
        Равное количество побед — распределите места:
      </p>

      {rows.map(row => (
        <div
          key={row.fighterId}
          className='flex items-center gap-3 text-sm flex-wrap'
        >
          <span className='flex-1 min-w-40 truncate'>
            {row.name}
            <span className='text-muted-foreground'> · побед: {row.wins}</span>
          </span>

          <select
            aria-label={`Место для ${row.name}`}
            className='border rounded-md px-2 py-1 bg-background text-foreground disabled:opacity-50 w-full sm:w-auto'
            value={row.manualPlace ?? ''}
            disabled={isSaving}
            onChange={event =>
              onPlaceChange?.(
                row.fighterId,
                event.target.value ? Number(event.target.value) : null,
              )
            }
          >
            <option value=''>— место</option>
            {row.availablePlaces.map(place => (
              <option key={place} value={place}>
                {place} место
              </option>
            ))}
          </select>
        </div>
      ))}
    </div>
  );
}
