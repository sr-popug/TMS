'use client';

import { MatchWithRelations as Match, moveMatch } from '@/entities/match';
import { reorderQueue } from '@/entities/match/lib/reorderQueue';
import type { Discipline } from '@/shared/lib/prisma/client';
import { Button } from '@/shared/ui/button';
import { Input } from '@/shared/ui/input';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/shared/ui/select';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { useRouter } from 'next/navigation';
import { useMemo, useState, useTransition } from 'react';
import { toast } from 'sonner';
import { useDragAutoScroll } from '../lib/useDragAutoScroll';
import ChangeTatamiCount from './ChangeTatamiCount';
import Tatami from './Tatami';

interface Props {
  tournamentId: string;
  initialMatches: Match[];
  disciplines?: Discipline[];
}

export default function MatchList({
  tournamentId,
  initialMatches = [],
  disciplines = [],
}: Props) {
  const [showCompleted, setShowCompleted] = useState(true);
  const [includeBronze, setIncludeBronze] = useState(true);
  const [search, setSearch] = useState('');
  const [disciplineFilter, setDisciplineFilter] = useState('all');

  // Оптимистичное состояние: показываем перенос сразу, а ответ сервера
  // (успех/ошибка) приходит позже. Как только initialMatches обновится,
  // оптимистичное значение автоматически отбрасывается.
  const [optimistic, setOptimistic] = useState<{
    base: Match[];
    next: Match[];
  } | null>(null);

  const matches =
    optimistic && optimistic.base === initialMatches
      ? optimistic.next
      : initialMatches;

  const [draggedId, setDraggedId] = useState<string | null>(null);
  const [isMoving, startMoving] = useTransition();
  const router = useRouter();

  useDragAutoScroll(draggedId != null);

  const handleDropMatch = (
    targetTatami: number,
    beforeMatchId: string | null,
  ) => {
    const dragged = draggedId
      ? matches.find(match => match.id === draggedId)
      : undefined;

    setDraggedId(null);
    if (!dragged || beforeMatchId === dragged.id) return;

    // Сразу показываем новый порядок
    setOptimistic({
      base: initialMatches,
      next: reorderQueue(matches, dragged.id, targetTatami, beforeMatchId),
    });

    startMoving(async () => {
      try {
        await moveMatch(dragged.id, targetTatami, beforeMatchId);
        toast.success('Поединок перемещён');
        router.refresh();
      } catch (err) {
        // Не получилось — возвращаем как было
        setOptimistic(null);
        toast.error(
          err instanceof Error
            ? err.message
            : 'Не удалось переместить поединок',
        );
      }
    });
  };

  const visibleMatches = useMemo(() => {
    const tokens = search.toLowerCase().split(/\s+/).filter(Boolean);

    return matches.filter(match => {
      if (!showCompleted && match.winner != null) return false;
      if (
        disciplineFilter !== 'all' &&
        match.category?.disciplineId !== disciplineFilter
      ) {
        return false;
      }
      if (!tokens.length) return true;

      // Одна строка ищет по всем полям поединка сразу:
      // возраст и вес категории, ФИО и команда обоих участников.
      const haystack = [
        match.category?.age,
        match.category?.weight,
        match.fighter1?.name,
        match.fighter2?.name,
        match.fighter1?.club?.title,
        match.fighter2?.club?.title,
      ]
        .filter(Boolean)
        .join(' ')
        .toLowerCase();

      return tokens.every(token => haystack.includes(token));
    });
  }, [matches, showCompleted, search, disciplineFilter]);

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

  const [activeTatami, setActiveTatami] = useState<number | null>(null);

  const currentTatami =
    activeTatami != null && tatamiNumbers.includes(activeTatami)
      ? activeTatami
      : tatamiNumbers[0];

  const currentIndex =
    currentTatami != null ? tatamiNumbers.indexOf(currentTatami) : -1;

  const maxRoundByCategory = new Map<string | null, number>();
  for (const match of matches) {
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
  const unassignedMatches = matches.filter(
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

      <div className='flex flex-wrap items-center gap-2 max-w-2xl'>
        <Input
          placeholder='Поиск: возраст, вес, ФИО или команда...'
          value={search}
          onChange={e => setSearch(e.target.value)}
          className='max-w-xl flex-1 min-w-52'
        />

        {disciplines.length > 0 && (
          <Select
            value={disciplineFilter}
            onValueChange={setDisciplineFilter}
          >
            <SelectTrigger className='w-52'>
              <SelectValue placeholder='Дисциплина' />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value='all'>Все дисциплины</SelectItem>
              {disciplines.map(discipline => (
                <SelectItem key={discipline.id} value={discipline.id}>
                  {discipline.name}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        )}
      </div>

      {tatamiNumbers.length > 0 && (
        <>
          {/* Мобильные: один ковёр за раз со слайдером выбора */}
          <div className='md:hidden space-y-3'>
            <div className='flex items-center gap-2'>
              <Button
                variant='outline'
                size='icon'
                className='h-8 w-8 shrink-0'
                aria-label='Предыдущий ковёр'
                disabled={currentIndex <= 0}
                onClick={() => setActiveTatami(tatamiNumbers[currentIndex - 1])}
              >
                <ChevronLeft className='h-4 w-4' />
              </Button>

              <div className='flex-1 overflow-x-auto'>
                <div className='flex gap-1 w-max'>
                  {tatamiNumbers.map(tatami => (
                    <button
                      key={tatami}
                      type='button'
                      onClick={() => setActiveTatami(tatami)}
                      className={`px-3 py-1 rounded-md text-sm whitespace-nowrap transition-colors ${
                        tatami === currentTatami
                          ? 'bg-primary text-primary-foreground'
                          : 'bg-muted hover:bg-muted/70'
                      }`}
                    >
                      Ковёр {tatami}
                    </button>
                  ))}
                </div>
              </div>

              <Button
                variant='outline'
                size='icon'
                className='h-8 w-8 shrink-0'
                aria-label='Следующий ковёр'
                disabled={currentIndex >= tatamiNumbers.length - 1}
                onClick={() => setActiveTatami(tatamiNumbers[currentIndex + 1])}
              >
                <ChevronRight className='h-4 w-4' />
              </Button>
            </div>

            {currentTatami != null && (
              <Tatami
                tatami={currentTatami}
                tournamentId={tournamentId}
                initialMatches={matches}
                matchesByTatami={matchesByTatami}
                draggedId={draggedId}
                isMoving={isMoving}
                onDragStart={setDraggedId}
                onDragEnd={() => setDraggedId(null)}
                onDropMatch={handleDropMatch}
              />
            )}
          </div>

          {/* Десктоп: все ковры колонками */}
          <div
            className={`hidden md:grid ${gridColsClass} gap-6 w-full items-start`}
          >
            {tatamiNumbers.map(tatami => (
              <Tatami
                key={tatami}
                tatami={tatami}
                tournamentId={tournamentId}
                initialMatches={matches}
                matchesByTatami={matchesByTatami}
                draggedId={draggedId}
                isMoving={isMoving}
                onDragStart={setDraggedId}
                onDragEnd={() => setDraggedId(null)}
                onDropMatch={handleDropMatch}
              />
            ))}
          </div>
        </>
      )}

      {tatamiNumbers.length == 0 && (
        <div className='text-center py-12 border border-dashed rounded-xl bg-muted/20'>
          <p className='text-sm text-muted-foreground'>
            {matches.length === 0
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
