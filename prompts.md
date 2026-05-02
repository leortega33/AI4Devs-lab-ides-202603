# Prompts — Sesión de desarrollo US-01: Agregar Candidato

Registro cronológico de los prompts utilizados durante la sesión de desarrollo de la US-01 en el branch `feature/AgregarCandidatosATS`.

---

## Fase 1 — Análisis y refinamiento de la User Story

### 1.1 Enriquecer la US
```
/enrich-us @US-AgregarCandidato.md
```
> Actúa como product expert con conocimiento técnico. Analiza y enriquece el ticket Jira `US-AgregarCandidato.md` con:
> funcionalidad, campos, endpoints, archivos, pasos, documentación, unit tests y NFRs.

---

### 1.2 Actualizar la US con los resultados
```
actualizar la @US-AgregarCandidato.md si es necesario con los resultados obtenidos para que quede lo mas optima y con calidad posible
```

---

### 1.3 Completar el config de OpenSpec
```
No me convence como esta armado el @openspec/config.yaml está incompleto, se tiene que basar en @ai-specs/specs/base-standards.mdc también
```

---

### 1.4 Verificar completitud de la US contra los estándares
```
la US @US-AgregarCandidato.md también esta completa en base a las exigencias de @ai-specs/specs/base-standards.mdc ?
```

---

### 1.5 Abordar todos los gaps identificados
```
Abordemos todo y que quede actualizado
```

---

## Fase 2 — Propuesta OpenSpec

### 2.1 Generar propuesta
```
/opsx-propose @US-AgregarCandidato.md
```
> Genera los artefactos OpenSpec completos: `proposal.md`, `specs/`, `design.md`, `tasks.md` basándose en la US.

---

## Fase 3 — Implementación

### 3.1 Iniciar la implementación
```
/opsx-apply
```
> Implementa las tareas del `tasks.md` en orden TDD: primero tests, luego implementación.

---

## Fase 4 — Fix de tests

### 4.1 Primer error — tests backend fallando
```
$ npm test
[output con FAIL en candidateService.test.ts y app.test.ts]
```
> Fix aplicado:
> - `AppError.ts`: agregar `Object.setPrototypeOf(this, new.target.prototype)` para corregir `instanceof` con target ES5
> - `index.ts`: envolver `app.listen()` en `if (require.main === module)`
> - `app.test.ts`: actualizar assertion de `'Hello World!'` a `'Hola LTI!'`

---

### 4.2 Coverage backend por debajo del 90%
```
npm test -- --coverage
[output con 72.72% coverage]
```
> Fix aplicado: crear `backend/src/tests/candidateApi.test.ts` con tests de integración para el controller, errorHandler y uploadMiddleware usando supertest.
> Resultado: **95.04%**

---

### 4.3 Error en frontend — ts-jest no encontrado
```
● Validation Error: Module ts-jest in the transform option was not found.
```
> Fix aplicado: cambiar el script `test` en `frontend/package.json` de `jest --config jest.config.js` a `react-scripts test --watchAll=false`. CRA ya incluye los transforms necesarios para TypeScript.

---

### 4.4 Tests frontend fallando
```
[output con FAIL en App.test.tsx y AddCandidateForm.test.tsx]
```
> Fix aplicado:
> - `App.test.tsx`: actualizar assertion de `/learn react/i` al contenido real del componente
> - `AddCandidateForm.test.tsx`: envolver la verificación del botón "Guardando" en `waitFor()` ya que el cambio de estado es asíncrono

---

### 4.5 Coverage frontend por debajo del 90%
```
[output con 60% coverage]
```
> Fix aplicado:
> - Agregar `collectCoverageFrom` en `package.json` para excluir boilerplate de CRA (`index.tsx`, `reportWebVitals.ts`, `types/`)
> - Agregar tests de toggle de formulario en `App.test.tsx`
> - Agregar tests de validación de CV (tipo y tamaño) en `AddCandidateForm.test.tsx`
> - Agregar `frontend/src/tests/candidateService.test.ts` con mock de axios
> - Resultado: **92.59%**

---

## Fase 5 — Infraestructura y base de datos

### 5.1 Configurar terminal para Git Bash
```
Cuando ejecute un comando desde el chat ejecutalo en el bash de git
```

### 5.2 Error al iniciar el backend
```
Error: Cannot find module 'dist/index.js'
```
> Respuesta: usar `npm run dev` (ts-node-dev) en lugar de `npm start` para desarrollo local.

### 5.3 Error de conexión DBeaver — timezone inválido
```
FATAL: invalid value for parameter "TimeZone": "America/Buenos_Aires"
```
> Fix aplicado: agregar `-c timezone=UTC` al comando de postgres en `docker-compose.yml`.
> Causa: Windows reporta `America/Buenos_Aires` pero PostgreSQL requiere `America/Argentina/Buenos_Aires`.

### 5.4 Cargar datos en la base
```
Listo ahora como cargo los datos en DB
```
> Respuesta:
> 1. `npx prisma migrate dev --name add_candidate_model`
> 2. `npx prisma generate`
> 3. `npx prisma studio` (UI visual) o INSERT directo en DBeaver

---

## Fase 6 — Smoke tests y documentación

### 6.1 Ejecutar smoke tests
```
Como ejecuto los smoke tests?
```
> Respuesta: casos con curl o desde el navegador en `http://localhost:3000`:
> - Sin CV → 201
> - Con CV válido → 201
> - Email duplicado → 409
> - Archivo inválido → 400
> - Archivo > 5 MB → 400

### 6.2 Resultado smoke tests
```
Todos los smoke tests funcionaron
Only PDF and DOCX files are accepted / File size must not exceed 5 MB
```

### 6.3 Actualizar tasks.md
```
Actualiza los tasks.md
```

### 6.4 Actualizar api-spec.yml
```
Porque hay que actualizar @ai-specs/specs/api-spec.yml ?
```
> Razón: el spec declaraba `application/json` pero la implementación usa `multipart/form-data` para soportar upload de CV.
> Fix: reescribir el bloque `POST /candidates` con el schema correcto y ejemplos de error.

---

## Fase 7 — Commit

### 7.1 Registrar prompts
```
Necesito que me armes un archivo prompts.md con las instrucciones que fuimos dando para tener un registro
```

### 7.2 Commit final
```
/commit
```
> Archivos excluidos del commit: `backend/.env` (credenciales), `backend/coverage/`, `frontend/coverage/` (artefactos generados).

---

## Resumen de resultados

| Área | Métrica | Resultado |
|---|---|---|
| Backend tests | 15/15 passing | ✅ |
| Backend coverage | % global | 95.04% |
| Frontend tests | 14/14 passing | ✅ |
| Frontend coverage | % global | 92.59% |
| Smoke tests | 5/5 casos | ✅ |
| API spec actualizado | multipart/form-data | ✅ |
| OpenSpec artefactos | proposal, spec, design, tasks | ✅ |
