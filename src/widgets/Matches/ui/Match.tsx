import { formatCategory } from '@/entities/category/lib/formatCategory';
import { MatchWithRelations, setMatchWinner } from '@/entities/match';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useState, useTransition } from 'react';
import { toast } from 'sonner';
interface Props {
  initialMatches: MatchWithRelations[];
  tournamentId: string;
  match: MatchWithRelations;
  displayNumber?: number;
  draggable?: boolean;
  isDragging?: boolean;
  onDragStart?: () => void;
  onDragEnd?: () => void;
}
export default function Match({
  tournamentId,
  initialMatches,
  match,
  displayNumber,
  draggable = false,
  isDragging = false,
  onDragStart,
  onDragEnd,
}: Props) {
  const [isWinnerPending, startWinnerTransition] = useTransition();
  const [localWinner, setLocalWinner] = useState<number | null>(match.winner);
  const router = useRouter();

  // Пока идёт сохранение показываем оптимистичное значение,
  // после ответа сервера (router.refresh) доверяем данным из props.
  const effectiveWinner = isWinnerPending ? localWinner : match.winner;

  const categoryMatches = initialMatches.filter(
    m => m.categoryId === match.categoryId,
  );
  const maxRound = categoryMatches.length
    ? Math.max(...categoryMatches.map(m => m.round))
    : match.round;
  const isBronzeMatch =
    maxRound >= 2 && match.round === maxRound && match.number === 2;

  const getRoundLabel = () => {
    if (isBronzeMatch) return 'Бой за 3 место';
    if (!match.categoryId) return `Раунд ${match.round}`;

    if (match.round === maxRound) return 'Финал';
    if (match.round === maxRound - 1 && maxRound > 1) return '1/2 финала';
    if (match.round === maxRound - 2 && maxRound > 2) return '1/4 финала';
    if (match.round === maxRound - 3 && maxRound > 3) return '1/8 финала';

    return `${match.round}-й круг`;
  };

  // Для неизвестного участника показываем, из какого боя он определится.
  const getSideLabel = (
    side: 1 | 2,
    fighter: { name: string } | null | undefined,
  ) => {
    if (fighter) return fighter.name;

    // В бою за 3 место играют проигравшие полуфиналисты.
    if (isBronzeMatch) {
      const semi = categoryMatches.find(
        m => m.round === match.round - 1 && m.number === side,
      );
      const suffix = semi?.slotNumber != null ? ` №${semi.slotNumber}` : '';
      return `Проигравший полуфинала${suffix}`;
    }

    const feederNumber = side === 1 ? match.number * 2 - 1 : match.number * 2;
    const feeder = categoryMatches.find(
      m => m.round === match.round - 1 && m.number === feederNumber,
    );

    if (feeder?.slotNumber != null) {
      const tatami =
        feeder.tatami != null && feeder.tatami !== match.tatami
          ? ` (ковёр ${feeder.tatami})`
          : '';
      return `Победитель боя ${feeder.slotNumber}${tatami}`;
    }

    return `Победитель боя ${feederNumber}`;
  };

  const handleSelectWinner = (
    matchId: string,
    fighterId: number | undefined,
  ) => {
    if (!fighterId) return;
    if (isWinnerPending) return;
    setLocalWinner(fighterId);
    startWinnerTransition(async () => {
      try {
        await setMatchWinner(matchId, fighterId);
        toast.success('Результат сохранен, сетка обновлена!');
        router.refresh();
      } catch {
        setLocalWinner(match.winner);
        toast.error('Не удалось сохранить победителя');
      }
    });
  };
  return (
    <div
      key={match.id}
      draggable={draggable}
      onDragStart={event => {
        event.dataTransfer.setData('text/plain', match.id);
        event.dataTransfer.effectAllowed = 'move';
        onDragStart?.();
      }}
      onDragEnd={onDragEnd}
      className={`relative border rounded-lg bg-background p-3 flex flex-col justify-between group hover:border-primary/60 hover:shadow-xs transition-all duration-200 w-full ${
        draggable ? 'cursor-grab active:cursor-grabbing' : ''
      } ${isDragging ? 'opacity-50' : ''}`}
    >
      <div className='flex justify-between items-center text-sm font-semibold text-muted-foreground mb-2'>
        <span className='bg-zinc-100 dark:bg-zinc-800 text-foreground px-1.5 py-0.5 rounded font-bold '>
          Бой №{displayNumber ?? match.slotNumber}
        </span>
        <span className='bg-primary/10 text-primary px-1.5 py-0.5 rounded font-medium'>
          {getRoundLabel()}
        </span>
      </div>

      <div className='space-y-1.5 text-base font-medium'>
        <button
          type='button'
          onClick={() => handleSelectWinner(match.id, match.fighter1?.id)}
          disabled={!match.fighter1?.id || isWinnerPending}
          className={`w-full text-left flex justify-between items-center p-2 rounded cursor-pointer transition-colors
                              ${
                                effectiveWinner === match.fighter1?.id
                                  ? 'bg-emerald-500/10 text-emerald-600 font-bold border border-emerald-500/30'
                                  : 'hover:bg-zinc-100 dark:hover:bg-zinc-800 text-foreground'
                              } ${!match.fighter1?.id ? 'opacity-60 cursor-not-allowed' : ''}`}
        >
          <span className='truncate'>{getSideLabel(1, match.fighter1)}</span>
          <span className='text-sm text-muted-foreground truncate ml-2'>
            {match.fighter1?.club?.title || ''}
          </span>
        </button>

        <div className='border-t border-dashed border-muted' />

        <button
          type='button'
          onClick={() => handleSelectWinner(match.id, match.fighter2?.id)}
          disabled={!match.fighter2?.id || isWinnerPending}
          className={`w-full text-left flex justify-between items-center p-2 rounded cursor-pointer transition-colors
                              ${
                                effectiveWinner === match.fighter2?.id
                                  ? 'bg-emerald-500/10 text-emerald-600 font-bold border border-emerald-500/30'
                                  : 'hover:bg-zinc-100 dark:hover:bg-zinc-800 text-foreground'
                              } ${!match.fighter2?.id ? 'opacity-60 cursor-not-allowed' : ''}`}
        >
          <span className='truncate'>{getSideLabel(2, match.fighter2)}</span>
          <span className='text-sm text-muted-foreground truncate ml-2'>
            {match.fighter2?.club?.title || ''}
          </span>
        </button>
      </div>

      <div className='mt-2 pt-1.5 border-t border-zinc-100 dark:border-zinc-800 truncate'>
        {match.category && match.categoryId ? (
          <Link
            href={`/admin/tournaments/${tournamentId}/grids/${match.categoryId}?label=${encodeURIComponent(`${match.category.age} / ${match.category.weight} кг`)}`}
            className='text-xs font-bold text-primary hover:underline inline-block'
          >
            {formatCategory(match.category)} →
          </Link>
        ) : (
          <span className='text-[10px] text-muted-foreground font-medium'>
            Без кат.
          </span>
        )}
      </div>
    </div>
  );
}
