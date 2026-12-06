import type { PodiumEntry } from '../lib/standings';

const MEDALS: Record<1 | 2 | 3, string> = {
  1: '🥇',
  2: '🥈',
  3: '🥉',
};

export default function ResultRow({ entry }: { entry: PodiumEntry }) {
  return (
    <div className='flex items-center gap-3 text-sm py-1'>
      <span className='w-24 shrink-0 font-medium'>
        {MEDALS[entry.place]} {entry.place} место
      </span>

      {entry.pending ? (
        <span className='text-muted-foreground italic'>не определилось</span>
      ) : (
        <>
          <span className='truncate'>{entry.name}</span>
          {entry.club && (
            <span className='text-xs text-muted-foreground truncate'>
              {entry.club}
            </span>
          )}
        </>
      )}
    </div>
  );
}
