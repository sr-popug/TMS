import type { PodiumEntry } from '@/entities/match/lib/standings';

const MEDALS: Record<1 | 2 | 3, string> = {
  1: '🥇',
  2: '🥈',
  3: '🥉',
};

export default function ResultRow({ entry }: { entry: PodiumEntry }) {
  return (
    <div className='flex flex-wrap items-center gap-x-3 gap-y-1 text-sm py-1 min-w-0'>
      <span className='w-24 shrink-0 font-medium'>
        {MEDALS[entry.place]} {entry.place} место
      </span>

      {entry.pending ? (
        <span className='text-muted-foreground italic'>не определилось</span>
      ) : (
        <>
          <span className='min-w-0 truncate'>{entry.name}</span>
          {entry.club && (
            <span className='text-xs text-muted-foreground min-w-0 truncate'>
              {entry.club}
            </span>
          )}
        </>
      )}
    </div>
  );
}
