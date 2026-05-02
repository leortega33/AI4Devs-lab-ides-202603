# Development Guide (THIS repo baseline)

This guide mirrors **how this repository runs today**. Treat [`development_guide.md`](./development_guide.md) plus [`project-context.mdc`](./project-context.mdc) as operational truth for ports/scripts; cross-check against `package.json`, `docker-compose.yml`, and Prisma schema before assuming extended-course stacks.

## Prerequisites

- Node.js + npm
- Docker Desktop (Docker Compose)
- Git

## Clone / locate project

Use your fork or local checkout path (example):

```bash
cd AI4Devs-lab-ides-202603
```

## PostgreSQL via Docker Compose

From repo root:

```bash
docker compose up -d
```

### Connection notes

- Compose publishes Postgres on host port **`5433`** -> container **`5432`** in this baseline mapping (see root `docker-compose.yml`).
- Credentials match Compose env vars (`POSTGRES_*`).
- Ensure `backend/.env` uses:

```env
DATABASE_URL="postgresql://${DB_USER}:${DB_PASSWORD}@localhost:${DB_PORT}/${DB_NAME}"
```

…and `DB_PORT` matches the published host port (`5433` for this mapping).

## Backend setup (`backend/`)

```bash
cd backend
npm install
npm run prisma:generate
npx prisma migrate dev
npm run dev
```

Backend listens at **`http://localhost:3010`** (see `backend/src/index.ts`).

## Frontend setup (`frontend/`)

```bash
cd frontend
npm install
npm start
```

Frontend listens at **`http://localhost:3000`** (CRA default).

### Optional API base URL for CRA

Only add when wiring HTTP calls:

```env
# frontend/.env.development.local
REACT_APP_API_URL=http://localhost:3010
```

## Testing

### Backend

```bash
cd backend
npm test
```

### Frontend

```bash
cd frontend
npm test
```

## Common pitfalls

- **Wrong backend port**: some docs/specs mention `:3000` for API; **this baseline serves Express on `:3010`**.
- **DB port mismatch**: host DB port may differ from `5432` when Compose remaps to avoid collisions — align `.env` with Compose mapping.
- **Specs vs implementation drift**: `ai-specs/specs/api-spec.yml` / `data-model.md` may describe ATS breadth beyond minimal starter schema — verify Prisma + migrations.
