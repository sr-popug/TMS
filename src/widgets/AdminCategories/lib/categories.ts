import type { CategoryPreset } from '@/shared/config/categoryPresets';
import type { Category } from '@/shared/lib/prisma/client';
import type { AgeCategory } from '../types';

export const NONE_DISCIPLINE = 'none';

export const emptyAgeCategory = (): AgeCategory => ({
  id: crypto.randomUUID(),
  age: '',
  gender: null,
  weights: [{ id: crypto.randomUUID(), weight: '' }],
});

export const isEmptyAgeCategory = (category: AgeCategory): boolean =>
  !category.age.trim() &&
  category.weights.every(weight => !weight.weight.trim());

/** Возраст заполнен, но не все веса — сохранять нельзя. */
export const isPartialAgeCategory = (category: AgeCategory): boolean =>
  !isEmptyAgeCategory(category) &&
  (!category.age.trim() ||
    category.weights.some(weight => !weight.weight.trim()));

const ageStart = (age: string): number => {
  const value = parseInt(age, 10);
  return Number.isNaN(value) ? 0 : value;
};

export const compareAges = (a: string, b: string): number => {
  const diff = ageStart(a) - ageStart(b);
  if (diff !== 0) return diff;

  // При одинаковом начале диапазон ("18-21") идёт раньше открытой ("18+").
  const aOpen = a.endsWith('+');
  const bOpen = b.endsWith('+');
  if (aOpen !== bOpen) return aOpen ? 1 : -1;

  return a.localeCompare(b);
};

/** Пресет → редактор категорий: одинаковые возраст и пол в одну группу. */
export const presetToAgeCategories = (
  preset: CategoryPreset,
): AgeCategory[] => {
  const grouped = new Map<string, AgeCategory>();

  for (const item of preset.categories) {
    const key = `${item.gender ?? 'none'}_${item.age}`;
    const current = grouped.get(key) ?? {
      id: crypto.randomUUID(),
      age: item.age,
      gender: item.gender,
      weights: [],
    };
    current.weights.push({ id: crypto.randomUUID(), weight: item.weight });
    grouped.set(key, current);
  }

  return [...grouped.values()].sort((a, b) => compareAges(a.age, b.age));
};

export const groupByAge = (categories: Category[]): AgeCategory[] => {
  const grouped = categories.reduce<Record<string, Category[]>>((acc, item) => {
    const key = `${item.gender ?? 'none'}_${item.age}`;
    (acc[key] ??= []).push(item);
    return acc;
  }, {});

  return Object.values(grouped)
    .map(items => ({
      id: crypto.randomUUID(),
      age: items[0].age,
      gender: items[0].gender,
      weights: items
        .sort((a, b) => parseFloat(a.weight) - parseFloat(b.weight))
        .map(item => ({ id: item.id, weight: item.weight })),
    }))
    .sort((a, b) => compareAges(a.age, b.age));
};
