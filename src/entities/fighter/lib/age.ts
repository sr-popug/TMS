import type { AgeMode } from '@/shared/config/sports';

/** Фактический возраст на конкретную дату. */
export function getActualAge(birthday: Date, on: Date = new Date()): number {
  let age = on.getFullYear() - birthday.getFullYear();
  const month = on.getMonth() - birthday.getMonth();

  if (month < 0 || (month === 0 && on.getDate() < birthday.getDate())) {
    age--;
  }

  return age;
}

/** Возраст по году рождения: турнирный год минус год рождения. */
export function getYearAge(birthday: Date, tournamentYear: number): number {
  return tournamentYear - birthday.getFullYear();
}

export function getAgeValue(
  birthday: Date,
  mode: AgeMode,
  tournamentDate: Date,
): { age: number; actualAge: number } {
  const actualAge = getActualAge(birthday, tournamentDate);
  const age =
    mode === 'birth-year'
      ? getYearAge(birthday, tournamentDate.getFullYear())
      : actualAge;

  return { age, actualAge };
}

/**
 * Подбирает возрастную группу.
 *
 * Для открытых групп ("18+", "20+") недостаточно достичь возраста по году
 * рождения: фактический возраст тоже должен быть не меньше границы.
 * Иначе 18-летний по году, но 17-летний фактически попадёт в 18-20, а не 18+.
 */
export function getAgeGroup(
  age: number,
  groups: string[],
  actualAge?: number,
): string {
  const rangeFor = (value: number) =>
    groups.find(group => {
      if (group.endsWith('+')) return false;

      const [min, max] = group.split('-').map(Number);
      if (Number.isNaN(min)) return false;

      return value >= min && value <= (Number.isNaN(max) ? min : max);
    });

  // Сначала конкретный диапазон (18-21), и только потом открытая группа
  // (18+). Если по году рождения боец старше всех диапазонов, но фактически
  // не достиг открытой группы (20+ при фактических 19) — берём диапазон
  // по фактическому возрасту (18-19).
  const range =
    rangeFor(age) ?? (actualAge != null ? rangeFor(actualAge) : undefined);
  if (range) return range;

  const openGroups = groups
    .filter(group => group.endsWith('+'))
    .map(group => ({ group, min: parseInt(group, 10) }))
    .filter(({ min }) => !Number.isNaN(min) && age >= min)
    .filter(({ min }) => actualAge == null || actualAge >= min)
    .sort((a, b) => b.min - a.min);

  return openGroups[0]?.group ?? '';
}
