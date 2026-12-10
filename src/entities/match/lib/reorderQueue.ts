export interface QueuedMatch {
  id: string;
  tatami: number | null;
  slotNumber: number | null;
}

/**
 * Переставляет бой в очереди ковра и перенумеровывает затронутые ковры: 1..n.
 * Не мутирует входные данные. Используется и на сервере (moveMatch),
 * и на клиенте для оптимистичного отображения.
 */
export function reorderQueue<T extends QueuedMatch>(
  matches: T[],
  matchId: string,
  targetTatami: number,
  beforeMatchId: string | null,
): T[] {
  const match = matches.find(item => item.id === matchId);
  if (!match) return matches;

  const byTatami = new Map<number, T[]>();

  for (const item of matches) {
    if (item.tatami == null) continue;
    const list = byTatami.get(item.tatami) ?? [];
    if (item.id !== matchId) list.push(item);
    byTatami.set(item.tatami, list);
  }

  // Не зависим от порядка, в котором пришли данные из БД.
  for (const list of byTatami.values()) {
    list.sort((a, b) => (a.slotNumber ?? 0) - (b.slotNumber ?? 0));
  }

  const target = byTatami.get(targetTatami) ?? [];
  const insertIndex = beforeMatchId
    ? target.findIndex(item => item.id === beforeMatchId)
    : -1;

  if (insertIndex === -1) {
    target.push(match);
  } else {
    target.splice(insertIndex, 0, match);
  }
  byTatami.set(targetTatami, target);

  const affected = new Set<number>([targetTatami]);
  if (match.tatami != null) affected.add(match.tatami);

  const positions = new Map<string, { tatami: number; slotNumber: number }>();
  for (const tatami of affected) {
    (byTatami.get(tatami) ?? []).forEach((item, index) => {
      positions.set(item.id, { tatami, slotNumber: index + 1 });
    });
  }

  return matches.map(item => {
    const next = positions.get(item.id);
    if (!next) return item;
    if (item.tatami === next.tatami && item.slotNumber === next.slotNumber) {
      return item;
    }
    return { ...item, ...next };
  });
}
