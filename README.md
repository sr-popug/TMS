# TMS — система контроля турниров по единоборствам

Панель управления турнирами: категории, участники, сетки, поединки и расписание по коврам.

## Стек

- Next.js 16 (App Router, Server Actions) + React 19
- TypeScript, Tailwind CSS 4, shadcn/radix
- Prisma 7 + PostgreSQL
- react-hook-form + zod, zustand

## Требования

- **Node.js 20.9+** (рекомендуется 22 LTS — см. `.nvmrc`)
- PostgreSQL

## Запуск

```bash
# 1. Зависимости (заодно сгенерирует Prisma Client)
npm ci

# 2. Переменные окружения
cp .env.example .env
# отредактируйте DATABASE_URL, AUTH_SECRET и ADMIN_PASSWORD

# 3. Схема БД
npx prisma migrate deploy
# или для локальной разработки:
npm run db:push

# 4. (опционально) демо-данные
npm run db:reset

# 5. Dev-сервер
npm run dev
```

Откройте [http://localhost:3000](http://localhost:3000) → редирект на `/admin` → вход на `/login` по паролю из `ADMIN_PASSWORD`.

## Скрипты

| Скрипт | Что делает |
| --- | --- |
| `npm run dev` | Dev-сервер |
| `npm run build` | Production-сборка |
| `npm run lint` | ESLint |
| `npm run db:deploy` | Применить миграции (production) |
| `npm run db:push` | Синхронизировать схему без миграций |
| `npm run db:reset` | **Сбросить БД**, применить миграции и засеять демо-данные |

## Структура

`src/app` — роуты, `src/widgets` — составные блоки UI, `src/entities` — доменные сущности и server actions, `src/shared` — UI-кит, конфиг и утилиты.
