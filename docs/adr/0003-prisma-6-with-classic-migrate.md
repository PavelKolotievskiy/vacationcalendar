# Prisma 6 with classic migrations

The scaffold installed Prisma 8 (release candidate), whose CLI replaced `migrate dev` with a contract/plan/sign workflow and no longer accepts a `url` in the schema datasource. We pinned Prisma 6.19.3 with `@prisma/client` 6 so migrations stay the familiar `prisma migrate dev` / `prisma migrate deploy` flow driven by `DATABASE_URL`.

## Consequences

- Migrations live in `prisma/migrations/` and CI applies them with `prisma migrate deploy`.
- Moving to Prisma 7+ later means moving the connection URL into `prisma.config.ts` with a driver adapter; that needs a superseding ADR.
