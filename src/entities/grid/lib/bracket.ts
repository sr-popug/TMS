/**
 * Построение олимпийской сетки для произвольного числа бойцов.
 *
 * Сетка дополняется до степени двойки "пустыми" слотами. Если в паре
 * оказывается один боец, он проходит дальше без боя (bye). Матчи,
 * которые гарантированно никому не нужны, не создаются, но нумерация
 * матчей остается позиционной (как в полном дереве), чтобы продвижение
 * победителей по номеру матча всегда было однозначным.
 */

export interface BracketMatch {
  round: number;
  number: number;
  fighter1Id: number | null;
  fighter2Id: number | null;
  winner: number | null;
}

export interface BracketResult {
  matches: BracketMatch[];
  /** id бойцов в порядке жеребьевки (для записи fighter.order). */
  order: number[];
}

type NodeResult =
  | { state: 'empty' }
  | { state: 'known'; fighterId: number }
  | { state: 'pending' };

function shuffle<T>(items: T[]): T[] {
  const copy = [...items];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

/**
 * Порядок сеяния для полной сетки размера size (степень двойки).
 * Возвращает массив слотов: значение = номер сеяния (1-based).
 * Пример для 8: [1, 8, 4, 5, 2, 7, 3, 6].
 */
function seedOrder(size: number): number[] {
  let order = [1, 2];
  while (order.length < size) {
    const sum = order.length * 2 + 1;
    const next: number[] = [];
    for (const seed of order) {
      next.push(seed, sum - seed);
    }
    order = next;
  }
  return order;
}

export function buildBracket(fighterIds: number[]): BracketResult {
  const shuffled = shuffle(fighterIds);
  const count = shuffled.length;

  if (count === 0) {
    return { matches: [], order: [] };
  }

  // Трое бойцов играют круговую (каждый с каждым): победитель
  // определяется по количеству побед, а не по олимпийской сетке.
  if (count === 3) {
    const [first, second, third] = shuffled;
    return {
      matches: [
        {
          round: 1,
          number: 1,
          fighter1Id: first,
          fighter2Id: second,
          winner: null,
        },
        {
          round: 1,
          number: 2,
          fighter1Id: second,
          fighter2Id: third,
          winner: null,
        },
        {
          round: 1,
          number: 3,
          fighter1Id: first,
          fighter2Id: third,
          winner: null,
        },
      ],
      order: shuffled,
    };
  }

  // Для одного бойца нужен хотя бы один матч-слот.
  const size = Math.max(2, 2 ** Math.ceil(Math.log2(count)));
  const totalRounds = Math.log2(size);

  const slots: (number | null)[] = new Array(size).fill(null);
  seedOrder(size).forEach((seed, slot) => {
    slots[slot] = shuffled[seed - 1] ?? null;
  });

  const matches: BracketMatch[] = [];

  // Результаты по номерам матчей предыдущего раунда (0 => матч №1).
  let previous: NodeResult[] = [];

  // Раунд 1
  for (let i = 0; i < size / 2; i++) {
    const left = slots[i * 2];
    const right = slots[i * 2 + 1];
    const number = i + 1;

    if (left != null && right != null) {
      matches.push({
        round: 1,
        number,
        fighter1Id: left,
        fighter2Id: right,
        winner: null,
      });
      previous.push({ state: 'pending' });
    } else if (left != null || right != null) {
      const fighterId = (left ?? right) as number;
      matches.push({
        round: 1,
        number,
        fighter1Id: fighterId,
        fighter2Id: null,
        winner: fighterId,
      });
      previous.push({ state: 'known', fighterId });
    } else {
      previous.push({ state: 'empty' });
    }
  }

  // Раунды 2..N
  for (let round = 2; round <= totalRounds; round++) {
    const current: NodeResult[] = [];
    const matchCount = size / 2 ** round;

    for (let i = 0; i < matchCount; i++) {
      const left = previous[i * 2];
      const right = previous[i * 2 + 1];
      const number = i + 1;

      const leftFighter = left.state === 'known' ? left.fighterId : null;
      const rightFighter = right.state === 'known' ? right.fighterId : null;

      const pendingCount =
        Number(left.state === 'pending') + Number(right.state === 'pending');
      const knownCount =
        Number(left.state === 'known') + Number(right.state === 'known');

      if (pendingCount === 0) {
        if (knownCount === 2) {
          matches.push({
            round,
            number,
            fighter1Id: leftFighter,
            fighter2Id: rightFighter,
            winner: null,
          });
          current.push({ state: 'pending' });
        } else if (knownCount === 1) {
          const fighterId = (leftFighter ?? rightFighter) as number;
          matches.push({
            round,
            number,
            fighter1Id: fighterId,
            fighter2Id: null,
            winner: fighterId,
          });
          current.push({ state: 'known', fighterId });
        } else {
          current.push({ state: 'empty' });
        }
      } else {
        // Одна из сторон (или обе) определится по результатам предыдущих боев.
        matches.push({
          round,
          number,
          fighter1Id: leftFighter,
          fighter2Id: rightFighter,
          winner: null,
        });
        current.push({ state: 'pending' });
      }
    }

    previous = current;
  }

  // Бой за 3-е место между проигравшими полуфиналистами.
  // Участники проставляются при сохранении результатов полуфиналов.
  if (totalRounds >= 2) {
    matches.push({
      round: totalRounds,
      number: 2,
      fighter1Id: null,
      fighter2Id: null,
      winner: null,
    });
  }

  return { matches, order: shuffled };
}
