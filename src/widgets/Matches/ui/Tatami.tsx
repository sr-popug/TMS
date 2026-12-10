import { MatchWithRelations } from '@/entities/match';
import { useState } from 'react';
import Match from './Match';

interface Props {
  tatami: number;
  matchesByTatami: Record<number, MatchWithRelations[]>;
  initialMatches: MatchWithRelations[];
  tournamentId: string;
  draggedId: string | null;
  isMoving: boolean;
  onDragStart: (matchId: string) => void;
  onDragEnd: () => void;
  onDropMatch: (tatami: number, beforeMatchId: string | null) => void;
}

export default function Tatami({
  tatami,
  matchesByTatami,
  tournamentId,
  initialMatches,
  draggedId,
  isMoving,
  onDragStart,
  onDragEnd,
  onDropMatch,
}: Props) {
  const currentMatches = matchesByTatami[tatami];

  const [overMatchId, setOverMatchId] = useState<string | null>(null);
  const [overColumn, setOverColumn] = useState(false);

  const resetIndicators = () => {
    setOverMatchId(null);
    setOverColumn(false);
  };

  return (
    <div
      className={`flex flex-col items-center bg-card rounded-xl border shadow-xs p-4 w-full dark:bg-zinc-900/20 transition-shadow ${
        draggedId && overColumn ? 'ring-2 ring-primary/50' : ''
      }`}
      onDragOver={event => {
        if (!draggedId) return;
        event.preventDefault();
        setOverColumn(true);
        setOverMatchId(null);
      }}
      onDragLeave={event => {
        if (
          !event.currentTarget.contains(event.relatedTarget as Node | null)
        ) {
          setOverColumn(false);
        }
      }}
      onDrop={event => {
        event.preventDefault();
        resetIndicators();
        onDropMatch(tatami, null);
      }}
    >
      <div className='w-full text-center pb-3 border-b mb-4'>
        <h4 className='font-bold text-sm text-foreground tracking-wide'>
          КОВЕР {tatami}
        </h4>
        <span className='text-xs text-muted-foreground'>
          Всего боев: {currentMatches.length}
        </span>
      </div>

      <div className='flex flex-col gap-3 w-full'>
        {currentMatches.map(match => (
          <div
            key={match.id}
            className='relative'
            onDragOver={event => {
              if (!draggedId) return;
              event.preventDefault();
              event.stopPropagation();
              setOverMatchId(match.id);
              setOverColumn(false);
            }}
            onDragLeave={event => {
              if (
                !event.currentTarget.contains(event.relatedTarget as Node | null)
              ) {
                setOverMatchId(prev => (prev === match.id ? null : prev));
              }
            }}
            onDrop={event => {
              event.preventDefault();
              event.stopPropagation();
              resetIndicators();
              onDropMatch(tatami, match.id);
            }}
          >
            {/* Полоска вставки перед боем */}
            {draggedId && overMatchId === match.id && draggedId !== match.id && (
              <div className='absolute -top-2 left-0 right-0 h-0.5 rounded bg-primary z-10' />
            )}

            <Match
              match={match}
              tournamentId={tournamentId}
              initialMatches={initialMatches}
              draggable={!isMoving}
              isDragging={draggedId === match.id}
              onDragStart={() => onDragStart(match.id)}
              onDragEnd={onDragEnd}
            />
          </div>
        ))}

        {/* Полоска в конец ковра, когда наведён на пустое место */}
        {draggedId && overColumn && <div className='h-0.5 rounded bg-primary' />}
      </div>
    </div>
  );
}
