import { Trophy } from 'lucide-react';
import type { GridFighter } from '../types';

export default function MatchRow({
  fighter,
  isWinner,
  isFinal,
  placeholder = '—',
  disabled = false,
  onClick,
}: {
  fighter: GridFighter | null;
  isWinner: boolean;
  isFinal: boolean;
  placeholder?: string;
  disabled?: boolean;
  onClick?: () => void;
}) {
  return (
    <button
      type='button'
      onClick={onClick}
      disabled={disabled || !fighter}
      className={`w-full text-left text-xs rounded flex items-center gap-1 px-1 py-0.5 transition-colors ${
        isWinner ? 'font-medium text-yellow-500' : ''
      } ${!fighter ? 'text-muted-foreground italic' : ''} ${
        !disabled && fighter ? 'hover:bg-muted cursor-pointer' : ''
      }`}
    >
      {fighter ? (
        <>
          <span className='truncate'>{fighter.name}</span>
          {isWinner && isFinal && (
            <Trophy className='h-3 w-3 text-yellow-500 shrink-0' />
          )}
        </>
      ) : (
        <span className='truncate'>{placeholder}</span>
      )}
    </button>
  );
}
