import {
  CategoryPreset,
  HAND_TO_HAND_PRESET,
  MMA_PRESET,
  PANCRATION_CLASSIC_PRESET,
  PANCRATION_TRADITIONAL_PRESET,
} from './categoryPresets';

export type SportId = 'mma' | 'pankration' | 'hand-to-hand';

/**
 * Как определяется возраст участника:
 * - birth-year: по году рождения (турнирный год минус год рождения);
 * - actual: по фактическому возрасту на дату турнира.
 */
export type AgeMode = 'birth-year' | 'actual';

export interface SportConfig {
  id: SportId;
  name: string;
  ageMode: AgeMode;
  /** Пресеты категорий, которые создаются вместе с турниром. */
  presets: CategoryPreset[];
}

export const SPORTS: SportConfig[] = [
  {
    id: 'mma',
    name: 'ММА',
    ageMode: 'birth-year',
    presets: [MMA_PRESET],
  },
  {
    id: 'pankration',
    name: 'Панкратион',
    ageMode: 'birth-year',
    presets: [PANCRATION_CLASSIC_PRESET, PANCRATION_TRADITIONAL_PRESET],
  },
  {
    id: 'hand-to-hand',
    name: 'Рукопашный бой',
    // В рукопашном бою возраст считается фактический, а не по году рождения.
    ageMode: 'actual',
    presets: [HAND_TO_HAND_PRESET],
  },
];

export const getSport = (id?: string | null): SportConfig | null =>
  SPORTS.find(sport => sport.id === id) ?? null;
