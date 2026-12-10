/**
 * Подсчёт итоговых мест по сетке.
 *
 * Олимпийская сетка: 1-е место — победитель финала, 2-е — его соперник,
 * 3-е — проигравшие полуфиналисты.
 *
 * Круговая (3 бойца): места по числу побед. Если у бойцов поровну побед,
 * место берётся из ручного распределения (`Fighter.place`), а если оно
 * не задано — место считается неопределённым и требует распределения.
 */

export type StandingsFighter = {
  id: number;
  name: string;
  club?: { title: string } | null;
  place?: number | null;
};

export type StandingsMatch = {
  round: number;
  number: number;
  winner: number | null;
  fighter1: StandingsFighter | null;
  fighter2: StandingsFighter | null;
  tatami?: number | null;
};

export interface PodiumEntry {
  place: 1 | 2 | 3;
  fighterId: number | null;
  name: string | null;
  club: string | null;
  pending: boolean;
}

export interface RoundRobinRow {
  fighterId: number;
  name: string;
  club: string | null;
  wins: number;
  manualPlace: number | null;
  place: number | null;
  tied: boolean;
  availablePlaces: number[];
}

export type Standings =
  | { kind: 'bracket'; podium: PodiumEntry[] }
  | {
      kind: 'round-robin';
      podium: PodiumEntry[];
      rows: RoundRobinRow[];
      hasTies: boolean;
    };

const winnerOf = (match: StandingsMatch): StandingsFighter | null => {
  if (match.winner == null) return null;
  if (match.fighter1?.id === match.winner) return match.fighter1;
  if (match.fighter2?.id === match.winner) return match.fighter2;
  return null;
};

const loserOf = (match: StandingsMatch): StandingsFighter | null => {
  if (match.winner == null) return null;
  if (match.fighter1?.id === match.winner) return match.fighter2;
  if (match.fighter2?.id === match.winner) return match.fighter1;
  return null;
};

const toEntry = (
  place: 1 | 2 | 3,
  fighter: StandingsFighter | null,
): PodiumEntry => ({
  place,
  fighterId: fighter?.id ?? null,
  name: fighter?.name ?? null,
  club: fighter?.club?.title ?? null,
  pending: !fighter,
});

export const isRoundRobin = (matches: StandingsMatch[]): boolean =>
  matches.length === 3 && matches.every(match => match.round === 1);

function computeBracketPodium(matches: StandingsMatch[]): PodiumEntry[] {
  if (!matches.length) return [];

  const maxRound = Math.max(...matches.map(match => match.round));
  const final = matches.find(
    match => match.round === maxRound && match.number === 1,
  );

  const podium: PodiumEntry[] = [toEntry(1, final ? winnerOf(final) : null)];

  const finalFighters = final
    ? [final.fighter1, final.fighter2].filter(Boolean)
    : [];

  if (finalFighters.length >= 2) {
    podium.push(toEntry(2, final ? loserOf(final) : null));
  }

  if (maxRound >= 2) {
    const bronze = matches.find(
      match => match.round === maxRound && match.number === 2,
    );

    // Бой за 3 место учитывается, только если он реально состоится:
    // назначен на ковёр или уже сыгран. Иначе третьих мест два.
    const bronzeCounts =
      bronze != null && (bronze.winner != null || bronze.tatami != null);

    if (bronzeCounts) {
      podium.push(toEntry(3, winnerOf(bronze)));
    } else {
      matches
        .filter(match => match.round === maxRound - 1)
        .sort((a, b) => a.number - b.number)
        .forEach(semi => podium.push(toEntry(3, loserOf(semi))));
    }
  }

  return podium;
}

function computeRoundRobin(matches: StandingsMatch[]): Extract<
  Standings,
  { kind: 'round-robin' }
> {
  const fighters = new Map<
    number,
    {
      id: number;
      name: string;
      club: string | null;
      wins: number;
      manualPlace: number | null;
    }
  >();

  for (const match of matches) {
    for (const fighter of [match.fighter1, match.fighter2]) {
      if (fighter && !fighters.has(fighter.id)) {
        fighters.set(fighter.id, {
          id: fighter.id,
          name: fighter.name,
          club: fighter.club?.title ?? null,
          wins: 0,
          manualPlace: fighter.place ?? null,
        });
      }
    }

    if (match.winner != null) {
      const winner = fighters.get(match.winner);
      if (winner) winner.wins += 1;
    }
  }

  const sorted = [...fighters.values()].sort(
    (a, b) =>
      b.wins - a.wins ||
      (a.manualPlace ?? 99) - (b.manualPlace ?? 99) ||
      a.name.localeCompare(b.name),
  );

  // Группы с одинаковым числом побед.
  const groups: (typeof sorted)[] = [];
  for (const fighter of sorted) {
    const last = groups[groups.length - 1];
    if (last && last[0].wins === fighter.wins) {
      last.push(fighter);
    } else {
      groups.push([fighter]);
    }
  }

  const rows: RoundRobinRow[] = [];
  const podium: PodiumEntry[] = [];
  let nextPlace = 1;
  let hasTies = false;

  for (const group of groups) {
    const available = group.map((_, index) => nextPlace + index);

    const manualInRange = group
      .map(fighter => fighter.manualPlace)
      .filter(
        (place): place is number => place != null && available.includes(place),
      );

    const resolved =
      group.length === 1 || new Set(manualInRange).size === group.length;
    const tied = group.length > 1 && !resolved;
    if (tied) hasTies = true;

    group.forEach((fighter, index) => {
      const place = resolved
        ? group.length === 1
          ? nextPlace
          : available[index]
        : null;

      rows.push({
        fighterId: fighter.id,
        name: fighter.name,
        club: fighter.club,
        wins: fighter.wins,
        manualPlace: fighter.manualPlace,
        place,
        tied,
        availablePlaces: tied ? available : [],
      });

      const podiumPlace = place ?? nextPlace + index;
      if (podiumPlace <= 3) {
        podium.push({
          place: podiumPlace as 1 | 2 | 3,
          fighterId: place != null ? fighter.id : null,
          name: place != null ? fighter.name : null,
          club: place != null ? fighter.club : null,
          pending: place == null,
        });
      }
    });

    nextPlace += group.length;
  }

  return { kind: 'round-robin', podium, rows, hasTies };
}

export function computeStandings(matches: StandingsMatch[]): Standings {
  if (isRoundRobin(matches)) {
    return computeRoundRobin(matches);
  }

  return { kind: 'bracket', podium: computeBracketPodium(matches) };
}
