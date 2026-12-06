'use client';

import { MatchWithRelations as Match } from '@/entities/match';
import { Input } from '@/shared/ui/input';
import { useMemo, useState } from 'react';
import ChangeTatamiCount from './ChangeTatamiCount';
import Tatami from './Tatami';

interface Props {
  tournamentId: string;
  initialMatches: Match[];
}

export default function MatchList({
  tournamentId,
  initialMatches = [],
}: Props) {
  const [showCompleted, setShowCompleted] = useState(true);
  const [includeBronze, setIncludeBronze] = useState(true);

  const [ageFilter, setAgeFilter] = useState('');
  const [weightFilter, setWeightFilter] = useState('');
  const [nameFilter, setNameFilter] = useState('');

  const visibleMatches = useMemo(() => {
    const age = ageFilter.trim().toLowerCase();
    const weight = weightFilter.trim().toLowerCase();
    const name = nameFilter.trim().toLowerCase();

    return initialMatches.filter(match => {
      if (!showCompleted && match.winner != null) return false;

      if (
        age &&
        !(match.category?.age ?? '').toLowerCase().includes(age)
      ) {
        return false;
      }

      if (
        weight &&
        !(match.category?.weight ?? '').toLowerCase().includes(weight)
      ) {
        return false;
      }

      // ФИО хранится одной строкой, поэтому ищем по подстроке целиком.
      if (name) {
        return [match.fighter1?.name, match.fighter2?.name].some(
          fullName => fullName?.toLowerCase().includes(name),
        );
      }

      return true;
    });
  }, [
    initialMatches,
    showCompleted,
    ageFilter,
    weightFilter,
    nameFilter,
  ]);

  const matchesByTatami = visibleMatches.reduce(
    (acc, match) => {
      if (!match.tatami) return acc;
      if (!acc[match.tatami]) acc[match.tatami] = [];
      acc[match.tatami].push(match);
      return acc;
    },
    {} as Record<number, Match[]>,
  );

  Object.keys(matchesByTatami).forEach(t => {
    matchesByTatami[Number(t)].sort(
      (a, b) => (a.slotNumber || 0) - (b.slotNumber || 0),
    );
  });

  const tatamiNumbers = Object.keys(matchesByTatami)
    .map(Number)
    .sort((a, b) => a - b);
  const maxRoundByCategory = new Map<string | null, number>();
  for (const match of initialMatches) {
    const current = maxRoundByCategory.get(match.categoryId) ?? 0;
    if (match.round > current) {
      maxRoundByCategory.set(match.categoryId, match.round);
    }
  }

  const isBronzeMatch = (match: Match) => {
    const maxRound = maxRoundByCategory.get(match.categoryId) ?? 0;
    return maxRound >= 2 && match.round === maxRound && match.number === 2;
  };

  // Завершённые бои (bye и уже сыгранные) не нуждаются в ковре.
  // Бронзовые бои не считаются нераспределёнными, если они отключены.
  const unassignedMatches = initialMatches.filter(
    m =>
      !m.tatami &&
      m.winner == null &&
      (includeBronze || !isBronzeMatch(m)),
  );

  const gridColsClass =
    tatamiNumbers.length === 1
      ? 'grid-cols-1'
      : tatamiNumbers.length === 2
        ? 'grid-cols-2'
        : tatamiNumbers.length === 3
          ? 'grid-cols-3'
          : 'grid-cols-4';

  return (
    <div className='space-y-6 p-4 w-full'>
      <div className='flex flex-wrap items-center gap-4'>
        <ChangeTatamiCount
          tournamentId={tournamentId}
          includeBronze={includeBronze}
        />

        <label className='flex items-center gap-2 text-sm select-none'>
          <input
            type='checkbox'
            checked={includeBronze}
            onChange={e => setIncludeBronze(e.target.checked)}
            className='h-4 w-4'
          />
          Бои за 3 место
        </label>

        <label className='flex items-center gap-2 text-sm select-none'>
          <input
            type='checkbox'
            checked={showCompleted}
            onChange={e => setShowCompleted(e.target.checked)}
            className='h-4 w-4'
          />
          Показывать проведённые бои
        </label>
      </div>

      <div className='grid grid-cols-2 md:grid-cols-3 gap-2 max-w-xl'>
        <Input
          placeholder='Возраст'
          value={ageFilter}
          onChange={e => setAgeFilter(e.target.value)}
        />
        <Input
          placeholder='Вес'
          value={weightFilter}
          onChange={e => setWeightFilter(e.target.value)}
        />
        <Input
          placeholder='ФИО'
          value={nameFilter}
          onChange={e => setNameFilter(e.target.value)}
        />
      </div>

      {tatamiNumbers.length > 0 && (
        <div className={`grid ${gridColsClass} gap-6 w-full items-start`}>
          {tatamiNumbers.map(tatami => {
            return (
              <Tatami
                tournamentId={tournamentId}
                initialMatches={initialMatches}
                matchesByTatami={matchesByTatami}
                tatami={tatami}
                key={tatami}
              />
            );
          })}
        </div>
      )}
      {tatamiNumbers.length == 0 && (
        <div className='text-center py-12 border border-dashed rounded-xl bg-muted/20'>
          <p className='text-sm text-muted-foreground'>
            {initialMatches.length === 0
              ? 'Поединков пока нет.'
              : visibleMatches.length === 0
                ? 'Ничего не найдено по фильтру.'
                : 'Поединки еще не распределены по коврам.'}
          </p>
        </div>
      )}

      {/* 3. КОНТРОЛЬ НЕРАСПРЕДЕЛЕННЫХ МАТЧЕЙ */}
      {unassignedMatches.length > 0 && tatamiNumbers.length > 0 && (
        <div className='p-4 border border-warning/30 bg-warning/5 text-warning-foreground rounded-xl max-w-md'>
          <h5 className='text-xs font-bold uppercase tracking-wider text-amber-500'>
            ⚠️ Внимание
          </h5>
          <p className='text-xs text-muted-foreground mt-1'>
            Осталось <strong>{unassignedMatches.length}</strong>{' '}
            нераспределенных поединков.
          </p>
        </div>
      )}
    </div>
  );
}
