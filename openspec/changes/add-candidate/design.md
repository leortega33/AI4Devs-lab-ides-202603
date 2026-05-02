## Context

- **Backend entry point**: `backend/src/index.ts` — minimal Express with no domain routes; port 3010.
- **Prisma schema**: only `User` model; no `Candidate` until TICKET-01.
- **Frontend**: CRA + TypeScript; `frontend/src/App.tsx` is the only component; no `proxy` in `package.json`.
- **Documented contradiction**: `ai-specs/specs/api-spec.yml` defines `POST /candidates` as `application/json`. Implementation requires `multipart/form-data`. This spec must be updated after TICKET-02.
- **Data model conflict**: `ai-specs/specs/data-model.md` describes normalised `Education`, `WorkExperience`, `Resume` entities. This US implements a **flat MVP** on `Candidate` only. Both documents must note this explicitly.
- **Standards binding**: `openspec/config.yaml` → `base-standards.mdc` + `backend-standards.mdc` + `frontend-standards.mdc`.

## Goals / Non-Goals

**Goals:**

- Persist candidates with `email` unique constraint and optional CV file metadata.
- Stable `POST /candidates` API contract for the form.
- Responsive, accessible form with TDD-driven implementation.
- Zero orphan files and zero partial DB state on failure.
- `api-spec.yml` and `data-model.md` updated and no longer contradictory after this change.

**Non-Goals:**

- Normalised education / work experience / resume entities (future).
- CV download endpoint (future).
- Role-based access control.
- CV text parsing or scoring.
- Serverless / Lambda deployment (no `serverless.yml` in this checkout).

## Decisions

| Decision | Chosen option | Discarded alternative | Rationale |
|----------|---------------|-----------------------|-----------|
| Backend layering | Incremental: add `routes/`, `controllers/`, `services/`, `middlewares/` alongside existing `index.ts` | Full DDD restructure (domain/, application/, infrastructure/) | Baseline is minimal; `openspec/config.yaml` mandates incremental introduction. Avoids big-bang PR that changes unrelated code. |
| File storage | Local disk `backend/src/uploads/` with sanitised unique name | S3 / blob storage | Lab/local-first; no cloud config in repo. Minimal operational complexity. |
| Upload library | `multer` | `busboy` directly | Multer integrates cleanly with Express middleware chain; well-typed via `@types/multer`. |
| Validation library | `express-validator` | Joi / Zod | Consistent with `backend-standards.mdc`; middleware-based approach aligns with existing `validateCandidate` pattern. |
| Orphan file strategy | Write file → `prisma.candidate.create` → delete file on DB error | Atomic: write file only after DB success | Simpler to implement with multer (file lands on disk during parse); deleting on error is explicit and testable. |
| Email uniqueness | Prisma `@unique` + catch `P2002` → 409 | Pre-check `findUnique` before insert | DB constraint is the single source of truth; avoids TOCTOU race condition. |
| Error response shape | `{ success: false, error: { message, code, details? } }` | `{ error: "CODE", message: "..." }` | Aligned with `backend-standards.mdc`; `success` field enables consistent frontend parsing. |
| Frontend form library | `react-hook-form` | Controlled state with `useState` | Reduces boilerplate; built-in validation integration; uncontrolled inputs perform better. |
| HTTP client | `axios` | native `fetch` | Consistent with `frontend-standards.mdc` service layer pattern; simpler error handling via interceptors. |
| API base URL | `REACT_APP_API_URL` env var | Hardcoded `localhost:3010` | Allows future environment overrides without code changes; CRA exposes it automatically. |
| Test naming | `describe('[Service] - [method]') / it('should [behavior] when [condition]')` | `givenX_whenY_thenZ` | Aligned with `backend-standards.mdc` § Test Case Naming Convention. |

## Risks / Trade-offs

| Risk | Mitigation |
|------|------------|
| Orphan CV file on DB failure | Delete file in catch block; unit test specifically covers this path. |
| File storage grows unbounded | 5 MB per file enforced; retention policy is out-of-scope but risk is documented in US. |
| Malicious file upload (disguised MIME) | Validate both MIME type and file extension; rename file (no original name preserved); never execute content. |
| Concurrent duplicate email inserts | Unique DB index makes one of them fail with `P2002`; caught → 409. |
| Docker DB port mismatch | `DATABASE_URL` in `backend/.env` must use host-published port from `docker-compose.yml` (typically `5433`). Verify before running migration. |
| `api-spec.yml` drift | Explicit task in TICKET-02 to update spec; DoD blocks ticket closure until done. |

## Migration Plan

1. **Verify Docker**: `docker-compose up -d`; confirm PostgreSQL is reachable on host port from `docker-compose.yml`.
2. **Confirm `DATABASE_URL`** in `backend/.env` matches Docker host port.
3. **TICKET-01**: add `Candidate` model to `schema.prisma` → `npx prisma migrate dev --name add_candidate_model` → `npx prisma generate`.
4. **TICKET-02**: install backend deps → write tests → implement API → run coverage → update `api-spec.yml`.
5. **TICKET-03**: install frontend deps → write tests → implement form → `REACT_APP_API_URL` in `.env` → run coverage → update README.
6. **Rollback (dev only)**: `npx prisma migrate reset` (destructive — only safe in local dev); remove `uploads/` contents manually.

## Open Questions

| # | Question | Owner | Decision needed by |
|---|----------|-------|--------------------|
| 1 | Should `email` be normalised (lowercased/trimmed) before uniqueness check? | Backend dev | TICKET-02 start |
| 2 | Should `phone` have a max length constraint in the DB schema? | Backend dev | TICKET-01 |
| 3 | Should `education` / `workExperience` have a max length validation? | Product + Backend | TICKET-02 start |
