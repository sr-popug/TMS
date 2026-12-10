export type PresetGender = 'male' | 'female' | null;

export interface PresetCategory {
  age: string;
  weight: string;
  gender: PresetGender;
}

export interface CategoryPreset {
  id: string;
  name: string;
  /** Название дисциплины, если в одном виде спорта их несколько. */
  disciplineName?: string;
  categories: PresetCategory[];
}

const expand = (
  groups: { age: string; weights: string[] }[],
  gender: PresetGender = null,
): PresetCategory[] =>
  groups.flatMap(group =>
    group.weights.map(weight => ({ age: group.age, weight, gender })),
  );

const MMA_GROUPS = [
  {
    age: '12-13',
    weights: ['32', '36', '40', '44', '48', '52', '57', '62', '67'],
  },
  {
    age: '14-15',
    weights: ['36', '40', '44', '48', '52', '57', '62', '67', '73', '80'],
  },
  {
    age: '16-17',
    weights: ['48', '52', '57', '61.2', '65.8', '70.3', '77.1', '83.9', '93'],
  },
  {
    age: '18-20',
    weights: [
      '52.2',
      '56.7',
      '61.2',
      '65.8',
      '70.3',
      '77.1',
      '83.9',
      '93',
      '120.2',
      '120.2+',
    ],
  },
  {
    age: '18+',
    weights: [
      '52.2',
      '56.7',
      '61.2',
      '65.8',
      '70.3',
      '77.1',
      '83.9',
      '93',
      '120.2',
      '120.2+',
    ],
  },
];

// Классический панкратион: у юношей и девушек 14-15 и 16-17 одни и те же веса.
const PANCRATION_CLASSIC_YOUTH_MEN = [
  '42',
  '46',
  '50',
  '54',
  '58',
  '63',
  '69',
  '76',
  '85',
  '85+',
];
const PANCRATION_CLASSIC_YOUTH_WOMEN_14_15 = [
  '38',
  '40',
  '43',
  '46',
  '49',
  '52',
  '56',
  '60',
  '65',
];
const PANCRATION_CLASSIC_YOUTH_WOMEN_16_17 = [
  ...PANCRATION_CLASSIC_YOUTH_WOMEN_14_15,
  '65+',
];

const PANCRATION_ADULT_MEN = [
  '57',
  '62',
  '66',
  '71',
  '77',
  '84',
  '92',
  '100',
  '100+',
];
const PANCRATION_ADULT_WOMEN = ['53', '58', '64', '71', '71+'];
const PANCRATION_JUNIOR_MEN = ['57', '62', '66', '71', '77', '84', '92', '92+'];
const PANCRATION_JUNIOR_WOMEN = ['49', '53', '58', '64', '71', '71+'];

export const MMA_PRESET: CategoryPreset = {
  id: 'mma',
  name: 'ММА',
  categories: expand(MMA_GROUPS),
};

export const PANCRATION_CLASSIC_PRESET: CategoryPreset = {
  id: 'pankration-classic',
  name: 'Панкратион классический',
  disciplineName: 'Классический',
  categories: [
    ...expand(
      [{ age: '14-15', weights: PANCRATION_CLASSIC_YOUTH_MEN }],
      'male',
    ),
    ...expand(
      [{ age: '14-15', weights: PANCRATION_CLASSIC_YOUTH_WOMEN_14_15 }],
      'female',
    ),
    ...expand(
      [{ age: '16-17', weights: PANCRATION_CLASSIC_YOUTH_MEN }],
      'male',
    ),
    ...expand(
      [{ age: '16-17', weights: PANCRATION_CLASSIC_YOUTH_WOMEN_16_17 }],
      'female',
    ),
    ...expand(
      [{ age: '18-19', weights: PANCRATION_JUNIOR_MEN }],
      'male',
    ),
    ...expand(
      [{ age: '18-19', weights: PANCRATION_JUNIOR_WOMEN }],
      'female',
    ),
    ...expand([{ age: '20+', weights: PANCRATION_ADULT_MEN }], 'male'),
    ...expand([{ age: '20+', weights: PANCRATION_ADULT_WOMEN }], 'female'),
  ],
};

// М и Ж соревнуются по одному списку весов.
const shared = (age: string, weights: string[]): PresetCategory[] => [
  ...expand([{ age, weights }], 'male'),
  ...expand([{ age, weights }], 'female'),
];

const TRADITIONAL_YOUTH_8_9 = [
  '22',
  '24',
  '27',
  '30',
  '34',
  '38',
  '42',
  '46',
  '50',
  '50+',
];
const TRADITIONAL_YOUTH_10_11 = [
  '27',
  '30',
  '34',
  '38',
  '42',
  '46',
  '50',
  '55',
  '55+',
];
const TRADITIONAL_YOUTH_12_13 = [
  '30',
  '34',
  '38',
  '42',
  '46',
  '50',
  '55',
  '60',
  '66',
  '66+',
];
const TRADITIONAL_YOUTH_14_15 = [
  '32',
  '35',
  '38',
  '42',
  '47',
  '53',
  '59',
  '66',
  '73',
  '85',
  '85+',
];
const TRADITIONAL_YOUTH_16_17 = [
  '42',
  '46',
  '50',
  '54',
  '58',
  '63',
  '69',
  '76',
  '85',
  '85+',
];

export const PANCRATION_TRADITIONAL_PRESET: CategoryPreset = {
  id: 'pankration-traditional',
  name: 'Панкратион традиционный',
  disciplineName: 'Традиционный',
  // От самых младших к взрослым.
  categories: [
    // Юноши и девушки соревнуются по общим весовым спискам.
    ...shared('8-9', TRADITIONAL_YOUTH_8_9),
    ...shared('10-11', TRADITIONAL_YOUTH_10_11),
    ...shared('12-13', TRADITIONAL_YOUTH_12_13),
    ...shared('14-15', TRADITIONAL_YOUTH_14_15),
    ...shared('16-17', TRADITIONAL_YOUTH_16_17),
    ...expand(
      [{ age: '18-19', weights: PANCRATION_JUNIOR_MEN }],
      'male',
    ),
    ...expand(
      [{ age: '18-19', weights: PANCRATION_JUNIOR_WOMEN }],
      'female',
    ),
    ...expand([{ age: '20+', weights: PANCRATION_ADULT_MEN }], 'male'),
    ...expand([{ age: '20+', weights: PANCRATION_ADULT_WOMEN }], 'female'),
  ],
};

// Рукопашный бой, дисциплина «Бой».
const HAND_TO_HAND_WOMEN = [
  { age: '12-13', weights: ['37', '40', '44', '48', '53', '53+'] },
  { age: '14-15', weights: ['40', '44', '48', '53', '58', '58+'] },
  { age: '16-17', weights: ['44', '48', '53', '58', '64', '64+'] },
  { age: '18-21', weights: ['48', '53', '58', '64', '70', '70+'] },
  { age: '18+', weights: ['48', '53', '58', '64', '70', '70+'] },
];

const HAND_TO_HAND_MEN = [
  {
    age: '12-13',
    weights: ['35', '38', '41', '44', '48', '52', '57', '62', '67', '67+'],
  },
  {
    age: '14-15',
    weights: ['41', '44', '48', '52', '57', '62', '67', '73', '73+'],
  },
  {
    age: '16-17',
    weights: ['48', '52', '57', '62', '67', '73', '80', '80+'],
  },
  {
    age: '18-21',
    weights: ['57', '62', '67', '73', '80', '88', '97', '97+'],
  },
  {
    age: '18+',
    weights: ['57', '62', '67', '73', '80', '88', '97', '97+'],
  },
];

export const HAND_TO_HAND_PRESET: CategoryPreset = {
  id: 'hand-to-hand',
  name: 'Рукопашный бой',
  disciplineName: 'Бой',
  categories: [
    ...expand(HAND_TO_HAND_WOMEN, 'female'),
    ...expand(HAND_TO_HAND_MEN, 'male'),
  ],
};

export const CATEGORY_PRESETS: CategoryPreset[] = [
  MMA_PRESET,
  PANCRATION_CLASSIC_PRESET,
  PANCRATION_TRADITIONAL_PRESET,
  HAND_TO_HAND_PRESET,
];
