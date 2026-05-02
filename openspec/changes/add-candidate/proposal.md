## Why

The LTI ATS monorepo baseline has no candidate entity, no API to create one, and no UI to enter candidate data. Recruiters cannot use the system for its core purpose. This change delivers the end-to-end candidate onboarding flow in one sprint increment, covering data model, REST API, and React form, following the acceptance criteria defined in `US-AgregarCandidato.md`.

## What Changes

- **Data model**: new `Candidate` Prisma model in PostgreSQL (flat MVP schema with optional CV metadata columns; `email` unique index).
- **API**: `POST /candidates` endpoint — `multipart/form-data`, validations, safe CV file storage, uniform JSON error responses (`{ success, error: { message, code, details } }`), CORS for frontend origin.
- **Frontend**: "Add candidate" button on dashboard, `AddCandidateForm` with `react-hook-form` client-side validations, `candidateService` via axios, response-mapped user messages (Spanish UX, English code).
- **Dev integration**: `REACT_APP_API_URL` env var documented; CORS configured; README updated.
- **Docs**: `ai-specs/specs/api-spec.yml` updated to `multipart/form-data`; MVP note added to `ai-specs/specs/data-model.md`.
- **Quality**: TDD (tests written before implementation); Jest AAA pattern; ≥ 90% coverage; TypeScript `strict: true`; branch naming with `-backend` / `-frontend` suffixes.

## Capabilities

### New Capabilities

- `candidate-onboarding`: creation of a candidate record (flat MVP) with optional CV upload, server-side and client-side validations, and email uniqueness enforcement.

### Modified Capabilities

_(none — no existing `openspec/specs/` capabilities in this baseline)_

## Impact

| Area | Impact |
|------|--------|
| `backend/prisma/schema.prisma` | New `Candidate` model; migration `add_candidate_model` |
| `backend/src/` | New routes, controller, service, middleware, `uploads/` directory |
| `backend/package.json` | Add `multer`, `express-validator`, `cors` + dev types |
| `frontend/src/` | New components, service, types under `candidates/` |
| `frontend/package.json` | Add `axios`, `react-hook-form` |
| `ai-specs/specs/api-spec.yml` | Update `POST /candidates` to multipart + error schemas |
| `ai-specs/specs/data-model.md` | Add MVP note after migration |
| `README.md` | Document `REACT_APP_API_URL` in "First steps" |

**Risks**: multipart uploads with orphan-file risk on DB failure; email race conditions (mitigated by unique DB index); Docker port mismatch (verify `docker-compose.yml` vs `backend/.env` before migrating); `api-spec.yml` drift if not updated immediately after backend.

**Backlog reference**: `US-AgregarCandidato.md` — US-01, AC-01–AC-09, BR-01–BR-06, TICKET-01–03.
