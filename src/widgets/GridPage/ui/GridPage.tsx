'use client';

import { setFighterPlace } from '@/entities/fighter';
import { getGridMatches, setMatchWinner } from '@/entities/match';
import { describeError } from '@/shared/lib/describeError';
import { Button } from '@/shared/ui/button';
import { GridResults } from '@/widgets/GridResults';
import { ArrowLeft, Swords } from 'lucide-react';
import { useRouter } from 'next/navigation';
import { useCallback, useEffect, useState, useTransition } from 'react';
import { toast } from 'sonner';
import type { GridMatch } from '../types';
import GridTree from './GridTree';

export default function GridPage({ categoryId }: { categoryId: string }) {
  const [matches, setMatches] = useState<GridMatch[]>([]);
  const [loading, setLoading] = useState(true);
  const [isSaving, startSaving] = useTransition();
  const router = useRouter();

  const reload = useCallback(async () => {
    const data = await getGridMatches(categoryId);
    setMatches(data as GridMatch[]);
  }, [categoryId]);

  useEffect(() => {
    let ignore = false;

    getGridMatches(categoryId)
      .then(data => {
        if (!ignore) setMatches(data as GridMatch[]);
      })
      .catch(err => {
        if (!ignore) toast.error(describeError(err));
      })
      .finally(() => {
        if (!ignore) setLoading(false);
      });

    return () => {
      ignore = true;
    };
  }, [categoryId]);

  const handleSelectWinner = (matchId: string, fighterId: number) => {
    const match = matches.find(item => item.id === matchId);
    if (!match) return;

    // Пока бой не распределён по коврам, менять победителя нельзя:
    // расписание перестанет соответствовать результатам.
    if (match.tatami == null || match.slotNumber == null) {
      toast.error('Нельзя определить победителя', {
        description:
          'Поединок ещё не распределён по коврам. Сначала сформируйте расписание на странице «Поединки».',
      });
      return;
    }

    startSaving(async () => {
      try {
        await setMatchWinner(matchId, fighterId);
        await reload();
        toast.success('Результат сохранён');
      } catch (err) {
        toast.error(describeError(err));
      }
    });
  };

  const handlePlaceChange = (fighterId: number, place: number | null) => {
    startSaving(async () => {
      try {
        await setFighterPlace(fighterId, place);
        await reload();
        toast.success('Место сохранено');
      } catch (err) {
        toast.error(describeError(err));
      }
    });
  };

  if (loading) {
    return (
      <div className='flex items-center justify-center py-20'>
        <Swords className='h-8 w-8 animate-spin text-muted-foreground' />
      </div>
    );
  }

  return (
    <div className='space-y-6'>
      <div className='flex items-center gap-4'>
        <Button variant='ghost' size='sm' onClick={() => router.back()}>
          <ArrowLeft className='h-4 w-4 mr-1' /> Назад
        </Button>
      </div>

      <GridTree
        matches={matches}
        isSaving={isSaving}
        onSelectWinner={handleSelectWinner}
      />

      <GridResults
        matches={matches}
        isSaving={isSaving}
        onPlaceChange={handlePlaceChange}
      />
    </div>
  );
}
