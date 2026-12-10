import { formatCategory } from '@/entities/category/lib/formatCategory';
import { computeStandings } from '@/entities/match/lib/standings';
import { prisma } from '@/shared/config';
import { isAdmin } from '@/shared/lib/auth/session';
import ExcelJS from 'exceljs';

const genderLabel = (gender: 'male' | 'female' | null) =>
  gender === 'male' ? 'М' : gender === 'female' ? 'Ж' : '';

const formatDate = (date: Date | null | undefined) =>
  date ? date.toLocaleDateString('ru-RU') : '';

const ageStart = (age: string) => {
  const value = parseInt(age, 10);
  return Number.isNaN(value) ? 0 : value;
};

export async function GET(
  request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  if (!(await isAdmin())) {
    return new Response('Не авторизован', { status: 401 });
  }

  const { id } = await params;

  const searchParams = new URL(request.url).searchParams;
  const chiefJudge = searchParams.get('judge')?.trim() ?? '';
  const chiefSecretary = searchParams.get('secretary')?.trim() ?? '';

  const tournament = await prisma.tournament.findUnique({
    where: { id },
    include: {
      categories: {
        include: {
          discipline: true,
          fighters: { include: { club: true }, orderBy: { order: 'asc' } },
          matches: {
            orderBy: [{ round: 'asc' }, { number: 'asc' }],
            include: { fighter1: true, fighter2: true },
          },
        },
      },
    },
  });

  if (!tournament) {
    return new Response('Турнир не найден', { status: 404 });
  }

  const workbook = new ExcelJS.Workbook();
  workbook.creator = 'TMS';

  // ── Титульный лист ────────────────────────────────────────────────
  const titleSheet = workbook.addWorksheet('Турнир');
  titleSheet.columns = [{ width: 24 }, { width: 60 }];
  titleSheet.addRows([
    ['Название', tournament.name],
    ['Место проведения', tournament.place],
    ['Дата начала', formatDate(tournament.startDate)],
    ['Дата окончания', formatDate(tournament.endDate)],
    ['Вид спорта', tournament.sport ?? ''],
    ['Главный судья', chiefJudge],
    ['Главный секретарь', chiefSecretary],
  ]);
  titleSheet.getColumn(1).font = { bold: true };

  const sortedCategories = [...tournament.categories].sort(
    (a, b) =>
      (a.discipline?.name ?? '').localeCompare(b.discipline?.name ?? '') ||
      ageStart(a.age) - ageStart(b.age) ||
      a.age.localeCompare(b.age) ||
      (a.gender ?? '').localeCompare(b.gender ?? '') ||
      parseFloat(a.weight) - parseFloat(b.weight),
  );

  // ── Сводный лист «Итог» (как в шаблоне федерации) ────────────────
  const summary = workbook.addWorksheet('Итог');
  summary.columns = [
    { header: 'Возраст', key: 'age', width: 10 },
    { header: 'Вес', key: 'weight', width: 10 },
    { header: 'Пол', key: 'gender', width: 6 },
    { header: 'Дисциплина', key: 'discipline', width: 20 },
    { header: '№ кат', key: 'number', width: 8 },
    { header: 'Ф.И.О.', key: 'name', width: 32 },
    { header: 'Дата рожд.', key: 'birthday', width: 13 },
    { header: 'Тренер', key: 'coach', width: 20 },
    { header: 'Команда', key: 'team', width: 26 },
    { header: 'Город', key: 'city', width: 16 },
    { header: 'Место', key: 'place', width: 8 },
  ];

  // ── Протоколы: лист на «дисциплина + возраст» ────────────────────
  const usedSheetNames = new Set([
    'Турнир',
    'Итог',
    'Поединки',
    ...workbook.worksheets.map(sheet => sheet.name),
  ]);

  const makeSheetName = (base: string): string => {
    const clean =
      base.replace(/[\\/*?:[\]]/g, ' ').replace(/\s+/g, ' ').trim() ||
      'Протокол';
    const short = clean.slice(0, 31);

    let candidate = short;
    let index = 2;
    while (usedSheetNames.has(candidate)) {
      const suffix = ` (${index})`;
      candidate = short.slice(0, 31 - suffix.length) + suffix;
      index++;
    }
    usedSheetNames.add(candidate);
    return candidate;
  };

  const protocolSheets = new Map<string, ExcelJS.Worksheet>();

  for (const category of sortedCategories) {
    const standings = computeStandings(category.matches);

    const placeByFighter = new Map<number, number>();
    for (const entry of standings.podium) {
      if (
        entry.fighterId != null &&
        !placeByFighter.has(entry.fighterId)
      ) {
        placeByFighter.set(entry.fighterId, entry.place);
      }
    }

    const fighters = [...category.fighters].sort((a, b) => {
      const placeA = placeByFighter.get(a.id) ?? 99;
      const placeB = placeByFighter.get(b.id) ?? 99;
      return placeA - placeB || a.order - b.order;
    });

    // Строки в «Итог»: категория показывается один раз, дальше участники.
    if (!fighters.length) {
      summary.addRow({
        age: category.age,
        weight: category.weight,
        gender: genderLabel(category.gender),
        discipline: category.discipline?.name ?? '',
      });
    }

    fighters.forEach((fighter, index) => {
      summary.addRow({
        age: index === 0 ? category.age : '',
        weight: index === 0 ? category.weight : '',
        gender: index === 0 ? genderLabel(category.gender) : '',
        discipline: index === 0 ? (category.discipline?.name ?? '') : '',
        number: index + 1,
        name: fighter.name,
        birthday: formatDate(fighter.birthday),
        coach: fighter.club?.coach ?? '',
        team: fighter.club?.title ?? '',
        city: fighter.club?.city ?? '',
        place: placeByFighter.get(fighter.id) ?? '',
      });
    });

    // ── Протокол категории ─────────────────────────────────────────
    const disciplineName =
      category.discipline?.name ?? 'Без дисциплины';
    const groupKey = `${disciplineName}__${category.age}`;

    let protocol = protocolSheets.get(groupKey);
    if (!protocol) {
      protocol = workbook.addWorksheet(
        makeSheetName(
          disciplineName === 'Без дисциплины'
            ? category.age
            : `${disciplineName} ${category.age}`,
        ),
      );
      protocol.columns = [
        { width: 6 },
        { width: 32 },
        { width: 26 },
        { width: 20 },
        { width: 16 },
        { width: 8 },
      ];
      protocol.addRow([tournament.name]).font = { bold: true, size: 14 };
      protocol.addRow([tournament.place, formatDate(tournament.startDate)]);
      protocol.addRow([`Возрастная группа: ${category.age} лет`]).font = {
        bold: true,
      };
      if (disciplineName !== 'Без дисциплины') {
        protocol.addRow([`Дисциплина: ${disciplineName}`]);
      }
      protocolSheets.set(groupKey, protocol);
    }

    protocol.addRow([]);
    protocol.addRow([
      `Весовая категория: ${category.weight} кг${
        category.gender ? ` · ${genderLabel(category.gender)}` : ''
      }`,
    ]).font = { bold: true, size: 12 };

    const header = protocol.addRow([
      '№',
      'Спортсмен',
      'Команда',
      'Тренер',
      'Город',
      'Место',
    ]);
    header.font = { bold: true };

    fighters.forEach((fighter, index) => {
      protocol!.addRow([
        index + 1,
        fighter.name,
        fighter.club?.title ?? '',
        fighter.club?.coach ?? '',
        fighter.club?.city ?? '',
        placeByFighter.get(fighter.id) ?? '',
      ]);
    });

    for (const place of [1, 2, 3]) {
      const names = fighters
        .filter(fighter => placeByFighter.get(fighter.id) === place)
        .map(fighter => fighter.name);

      if (names.length) {
        protocol.addRow([`${place} место`, names.join(', ')]).font = {
          bold: true,
        };
      }
    }

    protocol.addRow([]);
    protocol.addRow(['Главный судья', chiefJudge]);
    protocol.addRow(['Главный секретарь', chiefSecretary]);
  }

  // ── Лист поединков ───────────────────────────────────────────────
  const matchesSheet = workbook.addWorksheet('Поединки');
  matchesSheet.columns = [
    { header: 'Дисциплина', key: 'discipline', width: 20 },
    { header: 'Категория', key: 'category', width: 24 },
    { header: 'Раунд', key: 'round', width: 8 },
    { header: 'Бой', key: 'number', width: 8 },
    { header: 'Участник 1', key: 'fighter1', width: 28 },
    { header: 'Участник 2', key: 'fighter2', width: 28 },
    { header: 'Победитель', key: 'winner', width: 28 },
    { header: 'Ковёр', key: 'tatami', width: 8 },
    { header: 'Слот', key: 'slot', width: 8 },
  ];

  for (const category of sortedCategories) {
    for (const match of category.matches) {
      const winnerName =
        match.winner == null
          ? ''
          : match.fighter1?.id === match.winner
            ? match.fighter1?.name
            : match.fighter2?.id === match.winner
              ? match.fighter2?.name
              : '';

      matchesSheet.addRow({
        discipline: category.discipline?.name ?? '',
        category: formatCategory(category),
        round: match.round,
        number: match.number,
        fighter1: match.fighter1?.name ?? '',
        fighter2: match.fighter2?.name ?? '',
        winner: winnerName ?? '',
        tatami: match.tatami ?? '',
        slot: match.slotNumber ?? '',
      });
    }
  }

  for (const sheet of [summary, matchesSheet, ...protocolSheets.values()]) {
    sheet.views = [{ state: 'frozen', ySplit: 1 }];
  }
  summary.getRow(1).font = { bold: true };
  matchesSheet.getRow(1).font = { bold: true };

  const buffer = await workbook.xlsx.writeBuffer();
  const fileName = `${tournament.name} - итог.xlsx`;

  return new Response(new Uint8Array(buffer), {
    headers: {
      'Content-Type':
        'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
      'Content-Disposition': `attachment; filename="tournament.xlsx"; filename*=UTF-8''${encodeURIComponent(fileName)}`,
    },
  });
}
