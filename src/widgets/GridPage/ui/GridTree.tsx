'use client';
import type { GridMatch } from '../types';
import MatchRow from './MatchRow';

interface Props {
  matches: GridMatch[];
  onSelectWinner?: (matchId: string, fighterId: number) => void;
  isSaving?: boolean;
}

export default function GridTree({
  matches,
  onSelectWinner,
  isSaving,
}: Props) {
  if (!matches.length) {
    return (
      <p className='text-center py-12 text-muted-foreground'>
        В этой сетке пока нет поединков
      </p>
    );
  }

  const maxRound = Math.max(...matches.map(m => m.round));

  // Трое бойцов играют круговую: 3 боя в одном раунде.
  const isRoundRobin =
    matches.length === 3 && matches.every(m => m.round === 1);

  // Бой за 3 место не встраиваем в дерево: его участники не вписываются
  // в математику полной бинарной сетки, поэтому рисуем отдельной карточкой.
  const bronzeMatch =
    !isRoundRobin && maxRound >= 2
      ? matches.find(m => m.round === maxRound && m.number === 2)
      : undefined;
  const treeMatches = bronzeMatch
    ? matches.filter(m => m.id !== bronzeMatch.id)
    : matches;
  // Бронзовый бой показываем, только если он реально в расписании
  // (или уже сыгран) — при выключенной галочке его не должно быть видно.
  const visibleBronze =
    bronzeMatch &&
    (bronzeMatch.tatami != null || bronzeMatch.winner != null)
      ? bronzeMatch
      : undefined;
  const canFightBronze =
    visibleBronze?.fighter1 != null && visibleBronze?.fighter2 != null;

  // Номера боев как в разделе «Поединки»: на каждом ковре своя нумерация 1..n.
  const fightNumbers = new Map<string, number>();
  {
    const byTatami = new Map<number, GridMatch[]>();
    for (const item of matches) {
      if (item.tatami == null) continue;
      const list = byTatami.get(item.tatami) ?? [];
      list.push(item);
      byTatami.set(item.tatami, list);
    }
    for (const list of byTatami.values()) {
      [...list]
        .sort((a, b) => (a.slotNumber ?? 0) - (b.slotNumber ?? 0))
        .forEach((item, index) => fightNumbers.set(item.id, index + 1));
    }
  }

  /**
   * Подпись неизвестного участника. `null` — соперника никогда не будет
   * (например, в категории всего один человек), тогда строку не рисуем.
   */
  const sidePlaceholder = (match: GridMatch, side: 1 | 2): string | null => {
    const feederNumber = side === 1 ? match.number * 2 - 1 : match.number * 2;
    const feeder = matches.find(
      item =>
        item.categoryId === match.categoryId &&
        item.round === match.round - 1 &&
        item.number === feederNumber,
    );

    if (!feeder) return null;

    const fightNumber = fightNumbers.get(feeder.id) ?? feeder.slotNumber;
    if (fightNumber == null) return 'Победитель боя (не распределён)';

    const tatami = feeder.tatami != null ? ` (ковёр ${feeder.tatami})` : '';
    return `Победитель боя ${fightNumber}${tatami}`;
  };

  // Базовые константы размеров
  const matchHeight = 64;
  const matchWidth = 192;
  const connectorWidth = 48;
  const baseGap = 32; // Вертикальный отступ между карточками в 1/8

  // Высота одного логического "слота" в первом раунде
  const baseSlotHeight = matchHeight + baseGap;
  const containerPadding = 60; // Отступ сверху, чтобы влезли заголовки "1/4", "Финал"

  // Рассчитываем общую высоту контейнера исходя из максимального количества слотов
  const logicalR1Slots = Math.max(
    Math.pow(2, maxRound - 1),
    treeMatches.filter(m => m.round === 1).length, // На случай круговой сетки (3 бойца)
  );
  const totalHeight = logicalR1Slots * baseSlotHeight + containerPadding * 2;

  const getRoundLabel = (round: number): string => {
    if (isRoundRobin) return 'Круговая';
    const diff = maxRound - round;
    if (diff === 0) return 'Финал';
    if (diff === 1) return '1/2';
    if (diff === 2) return '1/4';
    return `1/${Math.pow(2, diff)}`;
  };

  // 🎯 ГЛАВНАЯ ФУНКЦИЯ: Единая математика для центров карточек и линий
  const getMatchCenterY = (round: number, matchNumber: number) => {
    // В 1-м раунде множитель 1, во 2-м раунде слоты в 2 раза шире (множитель 2), в 3-м (4) и т.д.
    const multiplier = Math.pow(2, round - 1);
    const slotHeight = baseSlotHeight * multiplier;

    // Вычисляем строгий центр по номеру матча (matchNumber начинается с 1)
    const centerY = (matchNumber - 1) * slotHeight + slotHeight / 2;
    return centerY + containerPadding;
  };

  return (
    <div>
      <div className='overflow-x-auto py-8'>
        <div className='flex min-w-max px-4 items-stretch'>
          {Array.from({ length: maxRound }, (_, i) => i + 1).map(round => {
            const roundMatches = treeMatches
              .filter(m => m.round === round)
              .sort((a, b) => a.number - b.number);

            const isLast = round === maxRound;

            return (
              <div key={round} className='flex shrink-0'>
                {/* 1. КОЛОНКА С КАРТОЧКАМИ (Абсолютное позиционирование) */}
                <div
                  className='relative'
                  style={{
                    width: `${matchWidth}px`,
                    height: `${totalHeight}px`,
                  }}
                >
                  {/* Заголовок колонки */}
                  <div
                    className='absolute w-full text-center'
                    style={{ top: '16px' }}
                  >
                    <span className='text-xs font-medium text-muted-foreground'>
                      {getRoundLabel(round)}
                    </span>
                  </div>

                  {/* Рендерим матчи на жестких математических координатах */}
                  {roundMatches.map(match => {
                    const centerY = getMatchCenterY(round, match.number);
                    const topPosition = centerY - matchHeight / 2; // Сдвигаем карточку вверх на половину её высоты, чтобы она была строго по центру
                    const canFight =
                      match.fighter1 != null && match.fighter2 != null;
                    const placeholder1 = sidePlaceholder(match, 1);
                    const placeholder2 = sidePlaceholder(match, 2);

                    return (
                      <div
                        key={match.id}
                        className='absolute border rounded-md bg-background shadow-sm flex flex-col justify-center'
                        style={{
                          top: `${topPosition}px`,
                          width: `${matchWidth}px`,
                          height: `${matchHeight}px`,
                        }}
                      >
                        <div className='px-3 py-1'>
                          {(match.fighter1 || placeholder1) && (
                            <MatchRow
                              fighter={match.fighter1}
                              isWinner={match.winner === match.fighter1?.id}
                              isFinal={isLast}
                              placeholder={placeholder1 ?? '—'}
                              disabled={!canFight || isSaving}
                              onClick={() => {
                                if (match.fighter1 && onSelectWinner) {
                                  onSelectWinner(match.id, match.fighter1.id);
                                }
                              }}
                            />
                          )}

                          {(match.fighter2 || placeholder2) && (
                            <>
                              <div className='border-t my-0.5' />
                              <MatchRow
                                fighter={match.fighter2}
                                isWinner={match.winner === match.fighter2?.id}
                                isFinal={isLast}
                                placeholder={placeholder2 ?? '—'}
                                disabled={!canFight || isSaving}
                                onClick={() => {
                                  if (match.fighter2 && onSelectWinner) {
                                    onSelectWinner(match.id, match.fighter2.id);
                                  }
                                }}
                              />
                            </>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>

                {/* 2. СВЯЗУЮЩИЕ SVG-ЛИНИИ (Используют те же координаты) */}
                {!isLast && (
                  <div
                    className='relative'
                    style={{
                      width: `${connectorWidth}px`,
                      height: `${totalHeight}px`,
                    }}
                  >
                    <svg
                      width='100%'
                      height='100%'
                      className='text-muted-foreground/30'
                    >
                      {roundMatches.map(match => {
                        // Y-Координата выхода линии из текущего матча
                        const currentCenterY = getMatchCenterY(
                          round,
                          match.number,
                        );

                        // Вычисляем в какой матч следующего раунда ведет линия (например, 1 и 2 матчи ведут в матч 1)
                        const nextRoundNumber = Math.ceil(match.number / 2);

                        // Y-Координата входа в матч следующего раунда
                        const nextCenterY = getMatchCenterY(
                          round + 1,
                          nextRoundNumber,
                        );

                        // Рисуем ломаную линию через тег <path>
                        return (
                          <path
                            key={match.id}
                            d={`M 0 ${currentCenterY} L ${connectorWidth / 2} ${currentCenterY} L ${connectorWidth / 2} ${nextCenterY} L ${connectorWidth} ${nextCenterY}`}
                            fill='none'
                            stroke='currentColor'
                            strokeWidth='1.5'
                          />
                        );
                      })}
                    </svg>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </div>

      {visibleBronze && (
        <div className='mt-2 border-t pt-4'>
          <h4 className='text-sm font-medium text-muted-foreground mb-2'>
            Бой за 3 место
          </h4>
          <div className='border rounded-md bg-background shadow-sm w-48 px-3 py-1'>
            <MatchRow
              fighter={visibleBronze.fighter1}
              isWinner={visibleBronze.winner === visibleBronze.fighter1?.id}
              isFinal
              placeholder='Проигравший полуфинала'
              disabled={!canFightBronze || isSaving}
              onClick={() => {
                if (visibleBronze.fighter1 && onSelectWinner) {
                  onSelectWinner(visibleBronze.id, visibleBronze.fighter1.id);
                }
              }}
            />
            <div className='border-t my-0.5' />
            <MatchRow
              fighter={visibleBronze.fighter2}
              isWinner={visibleBronze.winner === visibleBronze.fighter2?.id}
              isFinal
              placeholder='Проигравший полуфинала'
              disabled={!canFightBronze || isSaving}
              onClick={() => {
                if (visibleBronze.fighter2 && onSelectWinner) {
                  onSelectWinner(visibleBronze.id, visibleBronze.fighter2.id);
                }
              }}
            />
          </div>
        </div>
      )}
    </div>
  );
}
