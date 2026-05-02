# US-01: Add Candidate to ATS System

## User Story

**As** a recruiter,
**I want** to add new candidates to the ATS system through a form,
**So that** I can centralise their information and manage their selection process efficiently.

---

## Description

The system currently has no candidate entity or interface to manage them. This US covers the full flow creation: data model, REST API, and user form. The recruiter will be able to register personal, academic, and work experience data for a candidate and optionally attach a CV in PDF or DOCX format.

### Repository baseline (verified)

| Area | Current state |
|------|---------------|
| Backend | `backend/src/index.ts` — minimal Express; port **3010** (see README). |
| Database | `backend/prisma/schema.prisma` — **`User` model only**; `Candidate` does not exist until TICKET-01 is complete. |
| Frontend | CRA — `frontend/src/App.tsx`; dev server at **http://localhost:3000**. |
| API consumer | No `proxy` in `frontend/package.json`; use **`REACT_APP_API_URL`** (e.g. `http://localhost:3010`) in the client. |

### Alignment with `ai-specs`

- **`ai-specs/specs/data-model.md`**: describes an **extended / target model** (separate `Education`, `WorkExperience`, `Resume` entities with stricter validations). **This US implements an MVP** with a flat `Candidate` model (`education` and `workExperience` as free text; CV metadata in dedicated columns). After migration, add a subsection **"Implemented in US-01 (MVP)"** vs **"Future target"** to avoid ambiguity.
- **`ai-specs/specs/api-spec.yml`**: currently documents `POST /candidates` as `application/json`. The real implementation is **`multipart/form-data`** (CV upload). Update OpenAPI **when closing TICKET-02** so spec and code stay aligned.

### Quick reference

| Topic | Decision for this US |
|-------|----------------------|
| API URL (dev) | `POST http://localhost:3010/candidates` |
| Content-Type | `multipart/form-data` (text fields + optional `cv` file) |
| Required fields | `firstName`, `lastName`, `email` |
| Optional fields | `phone`, `address`, `education`, `workExperience`, `cv` |
| CV | PDF or DOCX; max **5 MB**; optional |
| Duplicate email | HTTP **409** with JSON body |
| Server validation | HTTP **400** with `details[]` per field |
| Frontend integration | `REACT_APP_API_URL`; CORS enabled on backend for `http://localhost:3000` |
| Docs to update | `api-spec.yml` (multipart) and `data-model.md` (MVP note) after implementation |
| Out of scope | CV autocomplete (future nice-to-have; MVP = free text), CV parsing, role-based auth |

---

## Acceptance Criteria

| # | Criterion | Detail |
|---|-----------|--------|
| AC-01 | Visible access | An "Add candidate" button exists on the main dashboard, visible without scrolling. |
| AC-02 | Complete form | The form includes: first name, last name, email, phone, address, education, and work experience. |
| AC-03 | Client-side validation | Required fields (`firstName`, `lastName`, `email`) cannot be empty. Email must have valid format. Phone must be numeric. Errors shown inline below each field. |
| AC-04 | Server-side validation | Backend rejects invalid requests and returns HTTP 400 with field-level error details. |
| AC-05 | CV upload | A PDF or DOCX file can be attached (max 5 MB). Field is optional. |
| AC-06 | Success confirmation | After successful save, message shown: "Candidato añadido exitosamente". |
| AC-07 | Error handling | On network or server error, form shows: "Ocurrió un error al guardar. Intente nuevamente." |
| AC-08 | Compatibility | Interface works correctly in Chrome, Firefox, Edge and is responsive (mobile/tablet/desktop). |
| AC-09 | Email uniqueness | Two candidates with the same email cannot be registered; system returns HTTP 409. |

> **Note:** User-facing messages (AC-06, AC-07, AC-09) remain in Spanish as per product UX requirement. All technical artefacts (code, tests, logs, config) must be in English (base-standards §2).

---

## Business Rules

- **BR-01**: `email` is unique across all candidates.
- **BR-02**: Required fields for creation: `firstName`, `lastName`, `email`.
- **BR-03**: CV is optional; if provided, only PDF or DOCX formats accepted.
- **BR-04**: Maximum allowed CV size is **5 MB**.
- **BR-05**: If any part of the operation fails, no partial state must persist — no orphan CV file on disk if DB write fails.
- **BR-06**: System must automatically set `createdAt` and `updatedAt`.

---

## Non-Functional Requirements

- **NFR-01** (Performance): `POST /candidates` response time < 2 s under normal conditions (no large file).
- **NFR-02** (Security): validate MIME type AND file extension in backend; sanitise text inputs; safe unique file naming (no path traversal).
- **NFR-03** (Privacy): never expose internal server paths in API responses.
- **NFR-04** (Availability): on infrastructure errors, return controlled JSON response — no stack traces.
- **NFR-05** (Observability): log candidate creation event with `requestId`, `email`, and outcome (success/error); no sensitive data exposed in logs.
- **NFR-06** (Usability): minimum WCAG AA accessibility in form: `label`/`htmlFor`, `aria-describedby` for errors, visible focus.
- **NFR-07** (Local integration): CORS and `REACT_APP_API_URL` documented in README after implementation.
- **NFR-08** (Code quality): TypeScript `strict: true` enforced; no implicit `any`; 90% coverage threshold (branches, functions, lines, statements) on all new business logic.

---

## Technical Tickets

---

### TICKET-01: Data Model and PostgreSQL Migration

**Type:** Database
**Estimate:** 2 points
**Dependencies:** None (must be completed before TICKET-02 and TICKET-03)
**Branch:** `feature/US-01-candidate-model`

#### Description

Add the `Candidate` model to Prisma and run the PostgreSQL migration. The current schema only has `User`; the candidate entity must be added with all MVP fields.

#### Tasks — TDD order (tests first)

- [ ] Write migration verification test (assert that `Candidate` table exists with all columns after applying migration).
- [ ] Add `Candidate` model to `backend/prisma/schema.prisma`:

```prisma
model Candidate {
  id             Int      @id @default(autoincrement())
  firstName      String
  lastName       String
  email          String   @unique
  phone          String?
  address        String?
  education      String?
  workExperience String?
  cvFileName     String?
  cvFileType     String?
  createdAt      DateTime @default(now())
  updatedAt      DateTime @updatedAt
}
```

- [ ] Run migration:

```bash
npx prisma migrate dev --name add_candidate_model
```

- [ ] Verify `Candidate` table was created correctly in the DB.
- [ ] Regenerate Prisma client:

```bash
npx prisma generate
```

- [ ] Add note to `ai-specs/specs/data-model.md`: **"Implemented in US-01 (MVP)"** vs **"Future target"**.

#### Definition of Done (DoD)

- Migration runs without errors.
- `Candidate` table exists in PostgreSQL with all defined columns.
- Prisma client is up to date and fully typed.
- `data-model.md` updated with MVP note.

---

### TICKET-02: REST API — Create Candidate Endpoint

**Type:** Backend
**Estimate:** 3 points
**Dependencies:** TICKET-01
**Branch:** `feature/US-01-candidate-api-backend`

#### Description

Create the `POST /candidates` endpoint in the Express + TypeScript backend. It receives candidate data, validates it, optionally stores the CV file, and persists the record in the database via Prisma.

#### Tasks — TDD order (tests first)

- [ ] Install required dependencies:

```bash
npm install multer express-validator cors
npm install --save-dev @types/multer @types/cors
```

- [ ] Write unit tests **before** implementing the service (`candidateService.test.ts`):

```typescript
describe('CandidateService - create', () => {
  beforeEach(() => { jest.clearAllMocks(); });

  it('should return created candidate when valid data is provided', async () => { /* ... */ });
  it('should throw ConflictError when email already exists', async () => { /* ... */ });
  it('should throw ValidationError when required fields are missing', async () => { /* ... */ });
  it('should delete uploaded file when DB write fails', async () => { /* ... */ });
});
```

- [ ] Create folder structure:

```
backend/src/
  routes/
    candidateRoutes.ts
  controllers/
    candidateController.ts
  services/
    candidateService.ts
  middlewares/
    validateCandidate.ts
  uploads/          ← CV files (git-ignored)
```

- [ ] Implement `POST /candidates`:
  - Accept `multipart/form-data`.
  - Validate required fields: `firstName`, `lastName`, `email`.
  - Validate email format.
  - Validate file: MIME type (`application/pdf` or `application/vnd.openxmlformats-officedocument.wordprocessingml.document`) AND coherent extension (`.pdf`, `.docx`) — reject mismatches (NFR-02).
  - Validate file size: max **5 MB**; configure Express/multer body limit accordingly.
  - Store file in `backend/src/uploads/` with a unique sanitised name (timestamp + sanitised original name; no path traversal).
  - **BR-05 — no orphan files**: write file → attempt `prisma.candidate.create` → if DB write fails, **delete uploaded file**.
  - Persist candidate via Prisma; store only `cvFileName` (safe name) and `cvFileType` (MIME) — never expose absolute server paths in responses.
  - Return `201 Created` with the created candidate.

- [ ] Enable CORS for frontend origin (`http://localhost:3000`):

```typescript
import cors from 'cors';
app.use(cors({ origin: process.env.FRONTEND_URL || 'http://localhost:3000', credentials: true }));
```

- [ ] Error handling (global error middleware):
  - `400 Bad Request` — invalid data with field-level details.
  - `409 Conflict` — duplicate email (catch Prisma `P2002`).
  - `500 Internal Server Error` — generic controlled message; no stack trace or internal paths (NFR-03 / NFR-04).

- [ ] Register route in `index.ts`:

```typescript
app.use('/candidates', candidateRoutes);
```

- [ ] Add `src/uploads/` to `.gitignore`.
- [ ] Update `ai-specs/specs/api-spec.yml`: change `POST /candidates` to `multipart/form-data` and align error response schemas.
- [ ] Run tests and confirm coverage ≥ 90%:

```bash
npm test -- --coverage
```

#### API Contract

**Request:** `POST http://localhost:3010/candidates` — `Content-Type: multipart/form-data`

| Field | Type | Required |
|-------|------|----------|
| firstName | string | Yes |
| lastName | string | Yes |
| email | string (email) | Yes |
| phone | string | No |
| address | string | No |
| education | string | No |
| workExperience | string | No |
| cv | file (PDF/DOCX, max 5 MB) | No |

**Response 201:**

```json
{
  "id": 1,
  "firstName": "John",
  "lastName": "Doe",
  "email": "john.doe@example.com",
  "phone": "1122334455",
  "address": "Main St 1234",
  "education": "Systems Engineering",
  "workExperience": "5 years backend development",
  "cvFileName": "1704067200000_cv_john.pdf",
  "cvFileType": "application/pdf",
  "createdAt": "2026-05-01T12:00:00.000Z",
  "updatedAt": "2026-05-01T12:00:00.000Z"
}
```

**Error responses (uniform JSON — backend-standards convention):**

`400` — validation error:
```json
{
  "success": false,
  "error": {
    "message": "Validation failed",
    "code": "VALIDATION_ERROR",
    "details": [
      { "field": "email", "message": "Invalid email format" }
    ]
  }
}
```

`409` — duplicate email:
```json
{
  "success": false,
  "error": {
    "message": "A candidate with this email already exists",
    "code": "CONFLICT"
  }
}
```

`500` — internal error:
```json
{
  "success": false,
  "error": {
    "message": "Internal server error",
    "code": "INTERNAL_ERROR"
  }
}
```

> The frontend maps error `code` values to user-facing Spanish messages per AC-07 / AC-09.

#### Definition of Done (DoD)

- Endpoint responds correctly to all contract cases.
- Unit tests pass with coverage ≥ 90%.
- CV is stored on disk; no orphan files on DB failure.
- No duplicate candidates by email.
- `api-spec.yml` updated to multipart with correct error schemas.
- CORS allows frontend origin in development.

---

### TICKET-03: UI — Add Candidate Form

**Type:** Frontend
**Estimate:** 5 points
**Dependencies:** TICKET-02
**Branch:** `feature/US-01-candidate-form-frontend`

#### Description

Create the React + TypeScript UI so the recruiter can enter candidate data. Includes the dashboard button, form with client-side validation, and server response handling.

#### Tasks — TDD order (tests first)

- [ ] Install dependencies:

```bash
npm install axios react-hook-form
```

- [ ] Write component tests **before** implementing the form:

```typescript
describe('AddCandidateForm - submit', () => {
  beforeEach(() => { jest.clearAllMocks(); });

  it('should show success message when form is submitted with valid data', async () => { /* ... */ });
  it('should show inline validation errors when required fields are empty', async () => { /* ... */ });
  it('should show error message when server returns 500', async () => { /* ... */ });
  it('should show duplicate email message when server returns 409', async () => { /* ... */ });
});
```

- [ ] Create component and service structure:

```
frontend/src/
  components/
    candidates/
      AddCandidateButton.tsx
      AddCandidateForm.tsx
      AddCandidateForm.css
  services/
    candidateService.ts    ← axios calls
  types/
    candidate.ts           ← TypeScript interfaces (strict; no any)
```

- [ ] Implement `AddCandidateButton`: visible button in `App.tsx` that opens the form (modal or new view), satisfying AC-01.

- [ ] Implement `AddCandidateForm` with `react-hook-form`:
  - Fields: first name, last name, email, phone, address, education, work experience, CV upload.
  - Client-side validations (inline error below each field):
    - `firstName`, `lastName`, `email`: required.
    - `email`: valid format.
    - `phone`: numeric characters only.
    - `cv`: PDF/DOCX type and max 5 MB size.
  - Buttons: "Guardar" (disabled + loading state while submitting) and "Cancelar".

- [ ] Configure API base URL: add `REACT_APP_API_URL=http://localhost:3010` to `.env` and use it in `candidateService.ts`.

- [ ] Implement `candidateService.ts`:
  - `createCandidate(data: FormData): Promise<Candidate>` — calls `POST ${REACT_APP_API_URL}/candidates`.

- [ ] Handle server responses:
  - `201`: show "Candidato añadido exitosamente" and reset/close form.
  - `409`: show "Este email ya está registrado en el sistema."
  - `4xx/5xx`: show "Ocurrió un error al guardar. Intente nuevamente."

- [ ] Ensure responsive design (mobile-first) and WCAG AA accessibility: `label`/`htmlFor`, `aria-describedby` for error messages, visible focus (NFR-06).

- [ ] Run tests and confirm coverage ≥ 90%:

```bash
npm test -- --coverage
```

- [ ] Document `REACT_APP_API_URL` in the root `README.md` under "First steps".

#### Definition of Done (DoD)

- Form validates all fields before submitting.
- Request goes correctly to `POST /candidates` via `FormData`.
- Success and error messages are visible to the user.
- Component tests pass with coverage ≥ 90%.
- Interface is responsive on mobile, tablet, and desktop.
- `REACT_APP_API_URL` documented in README.

---

## Implementation Order

```
TICKET-01 (DB) → TICKET-02 (Backend) → TICKET-03 (Frontend)
```

## Story Points Total: 10

---

## Scope

### In scope

- Candidate creation from web UI.
- Persistence in PostgreSQL via Prisma.
- CV upload and storage (PDF/DOCX).
- Frontend and backend validations.
- Success and error messaging for the user.

### Out of scope (for now)

- Edit/delete candidates.
- Automatic CV parsing.
- Integration with external services (LinkedIn, job boards, etc.).
- Candidate scoring or ranking engine.
- Advanced role-based authorisation flow.
- Education/work experience autocomplete (future nice-to-have; MVP = free text).

---

## Acceptance Scenarios (Gherkin)

```gherkin
Feature: Add candidates

  Scenario: Successful creation with valid data and CV
    Given a recruiter on the candidate creation form
    When they fill in all required fields with valid data and attach a PDF CV
    And press "Guardar"
    Then the system creates the candidate
    And shows the message "Candidato añadido exitosamente"

  Scenario: Rejection due to duplicate email
    Given a candidate with email "john.doe@example.com" already exists
    When the recruiter tries to register another candidate with the same email
    Then the system responds with conflict
    And shows "Este email ya está registrado en el sistema."

  Scenario: Rejection due to invalid file format
    Given a recruiter fills in the form
    When they attach a file with an unsupported format
    Then the system prevents submission
    And shows a message indicating accepted formats

  Scenario: Technical error while saving
    Given the database service is unavailable
    When the recruiter submits a valid form
    Then the system shows "Ocurrió un error al guardar. Intente nuevamente."
```

---

## Traceability Matrix (US ↔ Tickets)

| Criterion | Primary ticket | Note |
|-----------|----------------|------|
| AC-01, AC-02, AC-03 | TICKET-03 | UI, form, client-side validations |
| AC-04, AC-09 | TICKET-02 | Server validations, 400/409 |
| AC-05 | TICKET-02 + TICKET-03 | Upload, file restrictions |
| AC-06, AC-07 | TICKET-03 | User feedback messages |
| AC-08 | TICKET-03 | Responsive + compatibility |
| `api-spec.yml` alignment | TICKET-02 + docs | Update to multipart on backend closure |
| `data-model.md` MVP note | TICKET-01 + docs | Add after migration |

---

## Test Plan

### Unit tests (TDD — written before implementation)

- Backend service (`candidateService.test.ts`): create candidate (happy path), duplicate email → ConflictError, missing required fields → ValidationError, DB failure after file write → file deleted.
- Frontend form (`AddCandidateForm.test.tsx`): success message on 201, inline validation errors on empty required fields, error message on 500, duplicate email message on 409.

**Naming convention:**

```typescript
// Backend (Jest describe/it)
describe('CandidateService - create', () => {
  it('should return created candidate when valid data is provided', ...)
  it('should throw ConflictError when email already exists', ...)
})

// Frontend (React Testing Library)
describe('AddCandidateForm - submit', () => {
  it('should show success message when form is submitted with valid data', ...)
  it('should show validation errors when required fields are empty', ...)
})
```

**Coverage:** ≥ 90% branches, functions, lines, and statements for all new code.
**Coverage reports:** save as `coverage/YYYYMMDD-backend-coverage.md` and `coverage/YYYYMMDD-frontend-coverage.md`.

### Integration

- Backend: `POST /candidates` with real DB and file handling.
- Frontend: full submit flow with mocked API.

### E2E (recommended, only if Cypress is added to `frontend/package.json`)

- Successful creation.
- Duplicate email.
- Invalid file format.
- Network / server error.

---

## Risks and Mitigations

| Risk | Mitigation |
|------|------------|
| CV storage growth | Define retention policy and enforce per-file 5 MB limit. |
| Malicious file uploads | Validate MIME + extension; safe unique rename; never execute file content. |
| Concurrent duplicate emails | Unique index in DB + explicit Prisma P2002 → 409 handling. |
| Docker DB port mismatch | Verify `docker-compose.yml` host mapping vs `backend/.env` before migration. |

---

## Definition of Ready (DoR) Checklist

- [ ] Acceptance criteria understood and unambiguous.
- [ ] API contract validated by frontend and backend (multipart + dev base URL).
- [ ] Uniform JSON error convention (400 / 409 / 500) agreed.
- [ ] CV storage strategy confirmed (disk, unique safe names, no internal paths in responses).
- [ ] MVP vs extended model in `data-model.md` clarified post-implementation.
- [ ] `api-spec.yml` update planned alongside backend ticket.
- [ ] TDD approach agreed: unit tests written before implementation.
- [ ] 90% coverage threshold accepted by the team.
- [ ] Branch naming convention confirmed (`feature/US-01-*-backend`, `feature/US-01-*-frontend`).
- [ ] Critical test cases identified.
