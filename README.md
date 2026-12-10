# Календарь отпусков

Публичный сервис для наёмных сотрудников РФ: каждый Пользователь ведёт свой Календарь отпусков на текущий и следующий год, отмечает Периоды отпуска мышкой, а система считает оплачиваемые дни, Отпускные, Стоимость рабочего дня, Потерю при отпуске и предупреждает о правилах ТК РФ.

Оклад вводится только в текущей сессии браузера и нигде не сохраняется: на сервере живут email с хешем пароля, дата трудоустройства, длина Основного отпуска и Периоды отпуска. Термины и решения — в [GLOSSARY.md](GLOSSARY.md) и [docs/adr](docs/adr).

## Стек

- Next.js 16 (App Router, Cache Components) + React 19 + TypeScript
- Postgres 17 + Prisma 6 ([ADR 0003](docs/adr/0003-prisma-6-with-classic-migrate.md))
- Tailwind 4
- Vitest (расчётное ядро и БД), Playwright (браузер)

## Запуск

Нужны Node 22+, npm и Docker (для Postgres).

```bash
cp .env.example .env
npm ci
npm run db:up          # Postgres в docker compose
npx prisma migrate dev # схема и клиент Prisma
npm run dev            # http://localhost:3000
```

`prisma generate` вызывается автоматически после `npm ci`; если он пропущен (например, установка с `--ignore-scripts`), выполните `npx prisma generate` вручную.

## Переменные окружения

| Переменная | Обязательна | Назначение |
|---|---|---|
| `DATABASE_URL` | да | Строка подключения Postgres для приложения, Prisma и тестов |
| `APP_BASE_URL` | нет | Абсолютный адрес сервиса для ссылки сброса пароля, по умолчанию `http://localhost:3000` |
| `SMTP_URL` | нет | SMTP для писем со ссылкой сброса. Без него в development ссылка печатается в консоль, в production письмо не отправляется и запрос падает с явной ошибкой |
| `EMAIL_FROM` | нет | Отправитель писем, по умолчанию `no-reply@example.com` |

Полный список с примерами — в [.env.example](.env.example).

## Скрипты

| Команда | Что делает |
|---|---|
| `npm run dev` | Dev-сервер |
| `npm run build` | Production-сборка (включает проверку типов) |
| `npm start` | Запуск собранного приложения |
| `npm run lint` | ESLint |
| `npm run typecheck` | `tsc --noEmit`; запускать после `npm run build`, потому что типы `.next` генерирует сборка |
| `npm run lint:workflows` | jactionlint для файлов GitHub Actions (только Linux x86_64) |
| `npm test` | Vitest; части тестов нужен живой Postgres из `DATABASE_URL` |
| `npm run e2e` | Playwright; сам поднимает `npm run dev` на `http://localhost:3000` |
| `npm run db:up` | Postgres в docker compose |
| `npm run db:migrate` | `prisma migrate dev` |
| `npm run db:push` | `prisma db push` без миграции |

## Тесты

- **Расчётное ядро** (`lib/vacation-*.ts`, `lib/month-economics.ts`, `lib/year-grid.ts`, `lib/export*.ts`) — чистые функции, покрыты табличными тестами Vitest.
- **Хранилище** (`tests/auth.test.ts`, `tests/vacation-periods.test.ts`, `tests/password-reset.test.ts`, `tests/account-deletion.test.ts`, `tests/employment-profile.test.ts`) — работают с реальным Postgres. Без `DATABASE_URL` эти файлы падают на подключении.
- **Браузер** (`tests/e2e/*.spec.ts`) — Playwright, сервер поднимается конфигом.

После `npm ci --ignore-scripts` и при отсутствии Docker-демона часть тестов не запустится — это ожидаемо, для полного прогона нужен Postgres.

## Производственный календарь

Данные лежат в репозитории (`data/calendar-<year>.json`) и обновляются вручную раз в год ([ADR 0002](docs/adr/0002-russian-production-calendar-is-repo-data-not-an-api.md)). В файле:

- `holidays` — нерабочие праздничные дни (ст. 112 ТК РФ);
- `transfers` — переносы выходных, `additionalDaysOff` — получившиеся нерабочие дни;
- `preholidayShortened` — сокращённые предпраздничные дни;
- `workingDaysPerMonth` и `totalWorkingDays` — готовое число рабочих дней, из него считает приложение.

Новый год добавляется копированием прошлого файла и сверкой `workingDaysPerMonth` с независимым пересчётом; тесты `tests/production-calendar.test.ts` проверяют, что сумма по месяцам совпадает с годом. Пока данных на год нет, страница показывает сообщение, а не падает.

## Структура

```
app/            маршруты (App Router) и API
  api/          login, register, logout, account, profile, periods, password-reset, export
  calendar/     страница календаря, сетка, профиль
lib/            расчётное ядро и доступ к данным (без React)
prisma/         схема и миграции
data/           производственный календарь по годам
tests/          Vitest и Playwright
docs/adr/       принятые решения
```
