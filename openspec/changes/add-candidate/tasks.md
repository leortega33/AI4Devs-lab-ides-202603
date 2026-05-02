## 1. Pre-flight checks

- [x] 1.1 Verify Docker PostgreSQL is running: `docker-compose up -d` from repo root.
- [x] 1.2 Confirm `DATABASE_URL` in `backend/.env` matches the host port in `docker-compose.yml`. (DB_PORT=5433 ✓)
- [x] 1.3 Read `ai-specs/specs/project-context.mdc` and verify `backend/package.json` scripts before proceeding.

## 2. TICKET-01 — Data model (branch: `feature/US-01-candidate-model`)

- [x] 2.1 Add `Candidate` model to `backend/prisma/schema.prisma` (flat MVP: `firstName`, `lastName`, `email @unique`, optional fields, `cvFileName`, `cvFileType`, `createdAt`, `updatedAt`).
- [x] 2.2 Write migration verification test asserting `Candidate` table and all columns exist after migration. (`backend/src/tests/candidateSchema.test.ts`)
- [x] 2.3 Run migration: `cd backend && npx prisma migrate dev --name add_candidate_model`.
- [x] 2.4 Regenerate client: `npx prisma generate`.
- [x] 2.5 Confirm test from 2.2 passes. (PASS)
- [x] 2.6 Add "Implemented in US-01 (MVP)" vs "Future target" subsection to `ai-specs/specs/data-model.md`.

## 3. TICKET-02 — Backend API (branch: `feature/US-01-candidate-api-backend`)

- [x] 3.1 Install dependencies: `npm install multer express-validator cors` and `npm install --save-dev @types/multer @types/cors`.
- [x] 3.2 Add `backend/src/uploads/` to `.gitignore`.
- [x] 3.3 **[TDD]** Write failing unit tests in `backend/src/tests/candidateService.test.ts`.
- [x] 3.4 Create file structure: routes, controllers, services, middlewares.
- [x] 3.5 Implement multer upload middleware: MIME + extension validation, 5 MB limit, unique sanitised filename.
- [x] 3.6 Implement `candidateService.ts`: validate → write file → `prisma.candidate.create` → delete file on DB error.
- [x] 3.7 Implement `candidateController.ts`: call service, map errors, uniform JSON shape.
- [x] 3.8 Enable CORS in `backend/src/index.ts`.
- [x] 3.9 Register route: `app.use('/candidates', candidateRoutes)`.
- [x] 3.10 Implement global error middleware (`errorHandler.ts`).
- [x] 3.11 Run tests and verify all pass: `npm test`. (15/15 PASS)
- [x] 3.12 Confirm coverage ≥ 90%: `npm test -- --coverage`. (95.04% ✓)
- [x] 3.13 Update `ai-specs/specs/api-spec.yml`: change `POST /candidates` to `multipart/form-data`.

## 4. TICKET-03 — Frontend form (branch: `feature/US-01-candidate-form-frontend`)

- [x] 4.1 Install dependencies: `cd frontend && npm install axios react-hook-form`.
- [x] 4.2 Create `frontend/src/types/candidate.ts` with fully typed `Candidate` interface.
- [x] 4.3 **[TDD]** Write failing component tests in `frontend/src/tests/AddCandidateForm.test.tsx`.
- [x] 4.4 Create `frontend/src/services/candidateService.ts`.
- [x] 4.5 Create `frontend/src/components/candidates/AddCandidateButton.tsx` integrated in `App.tsx`.
- [x] 4.6 Create `frontend/src/components/candidates/AddCandidateForm.tsx` with `react-hook-form`.
- [x] 4.7 Map server responses: 201 / 409 / other.
- [x] 4.8 Add `REACT_APP_API_URL=http://localhost:3010` to `frontend/.env`.
- [x] 4.9 Responsive design (mobile-first CSS) and visible keyboard focus (NFR-06).
- [x] 4.10 Run tests and verify all pass: `npm test`. (6/6 PASS)
- [x] 4.11 Confirm coverage ≥ 90%: `npm test -- --coverage`. (92.59% ✓)
- [x] 4.12 Update root `README.md`: add `REACT_APP_API_URL` to the "First steps" section.

## 5. Final verification

- [x] 5.1 Manual smoke test: create candidate with CV, without CV, duplicate email (→ 409), invalid file, server error. ✓
- [x] 5.2 Confirm `ai-specs/specs/api-spec.yml` reflects multipart and correct error shapes.
- [x] 5.3 Confirm `ai-specs/specs/data-model.md` has MVP note.
- [x] 5.4 Confirm `README.md` documents `REACT_APP_API_URL`.
- [x] 5.5 Confirm `uploads/` is in `.gitignore`.
