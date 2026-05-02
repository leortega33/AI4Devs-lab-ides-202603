## ADDED Requirements

### Requirement: Dashboard access to candidate creation

The system SHALL display a clearly labelled action to add a new candidate on the main dashboard view, visible without vertical scrolling in a standard desktop viewport (AC-01).

#### Scenario: Button visible without scroll

- **WHEN** the recruiter opens the main dashboard in a standard desktop viewport
- **THEN** the "Add candidate" action is visible without any vertical scrolling

---

### Requirement: Candidate creation form with MVP fields

The system SHALL present a form that captures `firstName`, `lastName`, `email` (required), and `phone`, `address`, `education`, `workExperience` (optional, free text in MVP). The form SHALL include a CV file upload field (optional, AC-02).

#### Scenario: Form renders all expected fields

- **WHEN** the recruiter opens the candidate creation form
- **THEN** all seven text fields and the CV upload field are visible and interactable

---

### Requirement: Client-side field validation

The client SHALL prevent form submission when required fields (`firstName`, `lastName`, `email`) are empty, when `email` does not match a valid format, or when `phone` contains non-numeric characters. Validation error messages SHALL be displayed inline below the relevant field (AC-03).

#### Scenario: Inline error on empty required field

- **WHEN** the recruiter submits the form with `firstName` empty
- **THEN** an inline error message appears below the `firstName` field
- **THEN** the HTTP request is NOT sent to the server

#### Scenario: Inline error on invalid email format

- **WHEN** the recruiter enters "not-an-email" in the email field and submits
- **THEN** an inline error message appears below the email field
- **THEN** the HTTP request is NOT sent to the server

---

### Requirement: CV file upload restrictions

The system SHALL accept a CV file only if its MIME type is `application/pdf` or `application/vnd.openxmlformats-officedocument.wordprocessingml.document`, the extension is coherently `.pdf` or `.docx`, and its size does not exceed **5 MB**. All three checks SHALL be performed on both client and server (AC-05, BR-03, BR-04).

#### Scenario: Client rejects unsupported file type

- **WHEN** the recruiter selects a file with an extension other than `.pdf` or `.docx`
- **THEN** the form shows an error indicating accepted formats
- **THEN** the HTTP request is NOT sent to the server

#### Scenario: Server rejects MIME / extension mismatch

- **WHEN** a request arrives with a file whose MIME type and extension are inconsistent
- **THEN** the server responds with HTTP 400 and a `VALIDATION_ERROR` body

#### Scenario: Server rejects file exceeding 5 MB

- **WHEN** a request arrives with a CV file larger than 5 MB
- **THEN** the server responds with HTTP 400 and a `VALIDATION_ERROR` body

---

### Requirement: Candidate persistence via REST API

The backend SHALL expose `POST /candidates` accepting `multipart/form-data` at `http://localhost:3010` in development. On success it SHALL persist the candidate via Prisma and return **HTTP 201** with the full candidate JSON (including `id`, `createdAt`, `updatedAt`, and CV metadata when applicable). No internal server paths SHALL appear in any response (BR-06, NFR-03).

#### Scenario: Successful creation returns 201 with candidate body

- **WHEN** a valid `multipart/form-data` request is sent with required fields and an optional PDF CV
- **THEN** the server responds with HTTP 201
- **THEN** the response body contains `id`, `firstName`, `lastName`, `email`, `cvFileName`, `cvFileType`, `createdAt`, `updatedAt`
- **THEN** the response body does NOT contain absolute file system paths

---

### Requirement: Uniform JSON error responses

All API error responses SHALL follow the structure `{ "success": false, "error": { "message": string, "code": string, "details"?: Array<{ field: string, message: string }> } }`. HTTP 400 SHALL use code `VALIDATION_ERROR` with `details`. HTTP 409 SHALL use code `CONFLICT`. HTTP 500 SHALL use code `INTERNAL_ERROR` with a generic message and no stack trace (AC-04, NFR-04, backend-standards convention).

#### Scenario: 400 response includes field-level details

- **WHEN** a request is sent with `email` missing
- **THEN** the server responds with HTTP 400
- **THEN** the body is `{ "success": false, "error": { "message": "Validation failed", "code": "VALIDATION_ERROR", "details": [{ "field": "email", ... }] } }`

#### Scenario: 500 response contains no stack trace

- **WHEN** an unexpected server error occurs
- **THEN** the server responds with HTTP 500
- **THEN** the response body does NOT contain a stack trace or internal file paths

---

### Requirement: Email uniqueness enforcement

The system SHALL reject candidate creation when the submitted `email` already exists, responding with HTTP 409. The unique constraint SHALL be enforced at the database level (Prisma `@unique`) and handled explicitly via Prisma error code `P2002` → 409 (BR-01, AC-09).

#### Scenario: Duplicate email returns 409

- **WHEN** a candidate with `email` "john.doe@example.com" already exists in the database
- **THEN** a creation request with the same email responds with HTTP 409
- **THEN** the body is `{ "success": false, "error": { "message": "A candidate with this email already exists", "code": "CONFLICT" } }`

---

### Requirement: No partial state or orphan CV files

If the Prisma `create` call fails after the CV file has been written to disk, the system SHALL delete the uploaded file before returning an error response, leaving no orphan files (BR-05).

#### Scenario: Orphan file deleted on DB write failure

- **WHEN** the CV file is successfully written to `uploads/` and `prisma.candidate.create` subsequently throws an error
- **THEN** the uploaded file is deleted from disk
- **THEN** no `Candidate` row is persisted in the database
- **THEN** the server returns an appropriate error response

---

### Requirement: CORS for frontend origin

The backend SHALL enable CORS for `http://localhost:3000` (CRA dev server) in development, allowing the frontend to consume the API without browser CORS errors (NFR-07).

#### Scenario: CORS headers present for frontend origin

- **WHEN** a preflight request arrives from `http://localhost:3000`
- **THEN** the response includes `Access-Control-Allow-Origin: http://localhost:3000`

---

### Requirement: User-facing feedback messages

After HTTP 201, the UI SHALL display the Spanish message "Candidato añadido exitosamente" and reset the form. After HTTP 409, the UI SHALL display "Este email ya está registrado en el sistema." After any other error, the UI SHALL display "Ocurrió un error al guardar. Intente nuevamente." (AC-06, AC-07).

#### Scenario: Success message and form reset

- **WHEN** the server responds with 201
- **THEN** the success message is visible to the recruiter
- **THEN** the form fields are cleared or the form is closed

#### Scenario: Specific message for duplicate email

- **WHEN** the server responds with 409
- **THEN** the duplicate email message is displayed (not the generic error message)

---

### Requirement: Responsive design and WCAG AA accessibility

The form SHALL render correctly on mobile, tablet, and desktop. Form controls SHALL have associated `<label>` elements. Error messages SHALL be linked to their controls via `aria-describedby`. Focus indicators SHALL be visible (AC-08, NFR-06).

#### Scenario: Form accessible via keyboard

- **WHEN** a user navigates the form using only the keyboard
- **THEN** every field and button is reachable and its focused state is visually apparent

---

### Requirement: Test coverage ≥ 90%

All new business logic (backend service, frontend form) SHALL be covered by automated tests with a minimum threshold of **90%** for branches, functions, lines, and statements. Tests SHALL follow the AAA pattern and use `should [behavior] when [condition]` naming within `describe` blocks (NFR-08, base-standards §1 TDD).

#### Scenario: Coverage threshold enforced in CI

- **WHEN** `npm test -- --coverage` is run after implementation
- **THEN** the coverage report shows ≥ 90% across all four metrics for new files
