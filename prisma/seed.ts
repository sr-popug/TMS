import 'dotenv/config';
import { prisma } from '@/shared/config';
import { MMA_PRESET } from '@/shared/config/mmaPreset';
import type { Club } from '@/shared/lib/prisma/client';

/**
 * Повтор для идемпотентных операций: пулер Supabase (и перехватчики
 * вроде WARP) иногда рвут соединение посреди серии запросов.
 */
async function withRetry<T>(fn: () => Promise<T>, attempts = 3): Promise<T> {
  let lastError: unknown;
  for (let attempt = 1; attempt <= attempts; attempt++) {
    try {
      return await fn();
    } catch (error) {
      lastError = error;
      if (attempt === attempts) break;
      console.warn(
        `⚠️ Ошибка подключения (попытка ${attempt}/${attempts}), повторяю...`,
      );
      await new Promise(resolve => setTimeout(resolve, 1000 * attempt));
    }
  }
  throw lastError;
}

const TOURNAMENTS = [
  {
    name: 'Кубок Севера 2026',
    description: 'Открытый турнир по ММА среди юношей и взрослых',
    info: '<p>Взвешивание и мандатная комиссия в день начала. Правила IMMAF.</p>',
    place: 'Мурманск, ДС «Авангард»',
    startDate: new Date('2026-02-14T09:00:00'),
    endDate: new Date('2026-02-16T18:00:00'),
  },
  {
    name: 'Весенний чемпионат области 2026',
    description: 'Отборочный этап на чемпионат России',
    info: '<p>Обязательны страховка и медицинский допуск.</p>',
    place: 'Санкт-Петербург, СК «Юбилейный»',
    startDate: new Date('2026-05-23T10:00:00'),
    endDate: new Date('2026-05-24T17:00:00'),
  },
  {
    name: 'Осенний турнир памяти тренера 2026',
    description: 'Традиционный турнир памяти заслуженного тренера',
    info: '<p>Торжественная церемония открытия в 10:00.</p>',
    place: 'Казань, Дворец единоборств «Ак Барс»',
    startDate: new Date('2026-10-03T09:00:00'),
    endDate: new Date('2026-10-05T19:00:00'),
  },
  {
    name: 'Летняя спартакиада 2027',
    description: 'Межрегиональный летний турнир',
    info: '<p>Для всех уровней подготовки. Награждение по итогам дня.</p>',
    place: 'Сочи, Спорткомплекс «Юг-Спорт»',
    startDate: new Date('2027-06-12T09:00:00'),
    endDate: new Date('2027-06-14T18:00:00'),
  },
  {
    name: 'Финал сезона 2027',
    description: 'Итоговый турнир сильнейших спортсменов',
    info: '<p>Только спортсмены, прошедшие отбор по рейтингу.</p>',
    place: 'Москва, ДС «Лужники»',
    startDate: new Date('2027-12-11T11:00:00'),
    endDate: new Date('2027-12-13T18:00:00'),
  },
];

const CLUB_NAMES = [
  'Альфа',
  'Титан',
  'Спарта',
  'Вымпел',
  'Легион',
  'Самурай',
];

const FIRST_NAMES = [
  'Александр',
  'Дмитрий',
  'Максим',
  'Сергей',
  'Андрей',
  'Алексей',
  'Илья',
  'Кирилл',
  'Артём',
  'Егор',
];

const LAST_NAMES = [
  'Иванов',
  'Петров',
  'Смирнов',
  'Сергеев',
  'Волков',
  'Кузнецов',
  'Попов',
  'Васильев',
  'Соколов',
  'Новиков',
];

function randomInt(min: number, max: number): number {
  return min + Math.floor(Math.random() * (max - min + 1));
}

function pick<T>(items: T[]): T {
  return items[Math.floor(Math.random() * items.length)];
}

/** Средний возраст группы: "12-13" → 12, "18+" → 20. */
function ageInYears(ageGroup: string): number {
  if (ageGroup.endsWith('+')) return parseInt(ageGroup, 10) + 2;

  const [min, max] = ageGroup.split('-').map(Number);
  const low = Number.isFinite(min) ? min : 18;
  const high = Number.isFinite(max) ? max : low;
  return Math.round((low + high) / 2);
}

function randomBirthday(ageGroup: string, tournamentYear: number): Date {
  const age = ageInYears(ageGroup);
  return new Date(tournamentYear - age, randomInt(0, 11), randomInt(1, 28));
}

function randomWeight(weightLimit: string): number {
  const limit = parseFloat(weightLimit);
  if (Number.isNaN(limit)) return 60;

  if (weightLimit.includes('+')) {
    return parseFloat((limit + Math.random() * 8).toFixed(1));
  }

  const min = Math.max(limit - 8, 10);
  return parseFloat((min + Math.random() * (limit - min)).toFixed(1));
}

async function main() {
  console.log('🚀 Начинаем заполнение базы данных (Seed)...');

  // Очистка БД в правильном порядке (с учетом внешних ключей).
  // Одна транзакция + lock_timeout: если чужая транзакция держит таблицу,
  // получим понятную ошибку вместо ожидания до обрыва соединения пулером.
  await withRetry(async () => {
    await prisma.$transaction(
      async tx => {
        await tx.$executeRawUnsafe("SET LOCAL lock_timeout = '8000ms'");

        await tx.match.deleteMany({});
        await tx.fighter.deleteMany({});
        await tx.category.deleteMany({});
        await tx.timeRow.deleteMany({});
        await tx.club.deleteMany({});
        await tx.tournament.deleteMany({});
        await tx.user.deleteMany({});
      },
      { timeout: 20000 },
    );
  });

  console.log('🧹 Старые данные успешно удалены.');

  for (const template of TOURNAMENTS) {
    console.log(`\n📦 Создаем турнир: "${template.name}"`);

    const tournament = await prisma.tournament.create({
      data: {
        name: template.name,
        description: template.description,
        info: template.info,
        place: template.place,
        startDate: template.startDate,
        endDate: template.endDate,
      },
    });

    const clubs: Club[] = [];
    for (const clubName of CLUB_NAMES) {
      clubs.push(
        await prisma.club.create({
          data: {
            title: `СК "${clubName}"`,
            tournamentId: tournament.id,
          },
        }),
      );
    }

    await prisma.timeRow.createMany({
      data: [
        {
          tournamentId: tournament.id,
          date: template.startDate,
          timeline: '09:00',
          event: 'Взвешивание и мандатная комиссия',
        },
        {
          tournamentId: tournament.id,
          date: template.startDate,
          timeline: '11:00',
          event: 'Начало поединков',
        },
      ],
    });

    let fightersTotal = 0;

    for (const group of MMA_PRESET) {
      for (const weightLimit of group.weights) {
        const category = await prisma.category.create({
          data: {
            tournamentId: tournament.id,
            age: group.age,
            weight: weightLimit,
          },
        });

        // От 1 до 8 бойцов в каждой категории.
        const fightersCount = randomInt(1, 8);
        fightersTotal += fightersCount;

        await prisma.fighter.createMany({
          data: Array.from({ length: fightersCount }, (_, index) => ({
            name: `${pick(LAST_NAMES)} ${pick(FIRST_NAMES)}`,
            birthday: randomBirthday(group.age, template.startDate.getFullYear()),
            weight: randomWeight(weightLimit),
            order: index + 1,
            tournamentId: tournament.id,
            categoryId: category.id,
            clubId: pick(clubs).id,
          })),
        });
      }
    }

    console.log(
      `   ✅ ${MMA_PRESET.reduce((sum, group) => sum + group.weights.length, 0)} категорий, ${fightersTotal} бойцов`,
    );
  }

  console.log(
    '\n✨ Готово: 5 турниров (3 прошедших и 2 будущих в 2027), категории MMA, 1–8 бойцов в каждой. Сетки и поединки не создавались.',
  );
}

main()
  .catch(e => {
    console.error('❌ Ошибка во время выполнения сида:', e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
