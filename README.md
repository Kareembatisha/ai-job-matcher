# AI Job Matcher

Paste a CV and a job description, and get a structured, evidence-based report on how well they match:
score, strengths, gaps, a skill-by-skill comparison, improvement suggestions and interview topics.

> **Note:** the result is an LLM-generated **estimate**. It is not a certified ATS evaluation, an ATS
> score, or a probability of being hired.

## Features

- Upload a CV as PDF, DOCX or TXT (read in the browser), or paste it
- Two-input analysis form with character counters, validation, sample data and cancel
- Match score (0-100) with a recommendation label
- Strengths, missing skills and a filterable Matched / Partial / Missing comparison
- **Evidence check:** every matched or partial skill carries a quote from the CV, and the server
  verifies that the quote really appears there
- Experience and seniority assessment, improvement suggestions, interview preparation
- Loading, empty and error states; responsive and keyboard accessible
- No database: the app does not save CVs or job descriptions

| Score | Label |
| --- | --- |
| 85-100 | Excellent Match |
| 70-84 | Good Match |
| 50-69 | Partial Match |
| 0-49 | Low Match |

## Technology stack

| Part | Tools |
| --- | --- |
| Frontend | React 19, TypeScript, Vite, Tailwind CSS 4, Zod, Lucide, native `fetch` |
| Backend | NestJS 12, TypeScript, class-validator, ConfigModule, Throttler, Helmet |
| AI | OpenAI Node SDK (Responses API with Structured Outputs), Zod |
| Tests | Vitest, Supertest, Testing Library |

## Architecture

```
Browser (React)
   |  POST /api/analysis  { cvText, jobDescription }
   v
NestJS:  size limit -> rate limit -> DTO validation -> AnalysisController
   v
AnalysisService   builds prompt, validates output, derives label, checks quotes
   v
AiProvider (interface)  <-  OpenAiProvider  ->  OpenAI API
```

```
backend/
  src/
    main.ts, app.module.ts, app.setup.ts
    config/            environment validation
    common/            error type, exception filter, logging interceptor, validation pipe
    modules/health/
    modules/analysis/  controller, service, dto/, interfaces/, prompts/, providers/, schema/, utils/
  test/
frontend/
  src/
    components/        layout/, form/, results/, ui/
    pages/  services/  hooks/  schemas/  types/  utils/  assets/  test/
```

### Design decisions

- **Provider behind an interface.** `AnalysisService` depends on `AiProvider`, not on OpenAI. Another
  vendor means one new class and one changed binding in `analysis.module.ts`.
- **Validate twice.** Structured Outputs constrains the model; the server still parses the result with
  the same Zod schema, and the frontend checks the API response before rendering.
- **The label is computed in code** from the score, so the two cannot contradict each other.
- **Evidence over trust.** Quotes are matched against the CV (ignoring case and punctuation). An
  unmatched quote is flagged to the user, not silently accepted.
- **Prompt injection.** Both documents are JSON-encoded as data, the instructions tell the model to
  ignore commands inside them, and the output shape is fixed by schema. This lowers the risk; it does
  not remove it.
- **Privacy.** No database, request bodies are never logged, and requests use `store: false`. The AI
  provider's own data retention policies still apply.

## Prerequisites

- Node.js 22.12 or newer (developed on Node 24) and npm
- An OpenAI API key with available credit, for live analysis (not needed for tests)

## Installation

Run from the project root (npm workspaces installs both apps):

```powershell
npm install
```

## Environment configuration

```powershell
Copy-Item backend/.env.example backend/.env
```

```powershell
Copy-Item frontend/.env.example frontend/.env
```

Then edit `backend/.env`:

| Variable | Required | Default | Purpose |
| --- | --- | --- | --- |
| `OPENAI_API_KEY` | for analysis | - | Secret key, backend only |
| `OPENAI_MODEL` | for analysis | - | A model that supports the Responses API and Structured Outputs (for example `gpt-4.1-mini`; check OpenAI's model list) |
| `OPENAI_BASE_URL` | no | OpenAI | Another provider with an OpenAI-compatible Responses API |
| `PORT` | no | `3000` | API port |
| `FRONTEND_URL` | no | `http://localhost:5173` | Allowed CORS origin(s), comma-separated |
| `AI_TIMEOUT_MS` | no | `60000` | Timeout per AI attempt (one retry) |
| `RATE_LIMIT_PER_MINUTE` | no | `10` | Analysis requests per IP per minute |

### Free option: Groq

Create a key at https://console.groq.com/keys and set in `backend/.env`:

```
OPENAI_API_KEY=your_groq_key
OPENAI_BASE_URL=https://api.groq.com/openai/v1
OPENAI_MODEL=openai/gpt-oss-120b
```

The free plan has low per-minute and daily token limits, so very long inputs may be rejected.
Documents are then processed by Groq, under Groq's data policy.

`frontend/.env`: `VITE_API_BASE_URL` (default `http://localhost:3000/api`). Never put secrets there.

## Running

Both apps:

```powershell
npm run dev
```

Or separately:

```powershell
npm run start:dev -w backend
```

```powershell
npm run dev -w frontend
```

Open http://localhost:5173. Without a key the app still starts, and analysis answers with a clear
"not configured" error.

## API

### `GET /api/health`

```json
{ "status": "ok", "aiConfigured": true, "uptimeSeconds": 42 }
```

`aiConfigured` means a key and a model are set, not that the key is valid.

### `POST /api/analysis`

```json
{ "cvText": "...", "jobDescription": "..." }
```

CV: 50-20,000 characters. Job description: 50-15,000. Unknown fields are rejected.

`200` returns:

```json
{
  "matchScore": 72,
  "recommendation": "Good Match",
  "summary": "...",
  "strengths": [{ "title": "...", "description": "...", "importance": "high" }],
  "missingSkills": [{ "skill": "...", "description": "...", "importance": "medium" }],
  "skillsAnalysis": [
    { "skill": "React", "status": "matched", "explanation": "...", "evidence": "...", "evidenceVerified": true }
  ],
  "experienceAnalysis": { "requiredExperience": "...", "candidateExperience": "...", "assessment": "..." },
  "improvementSuggestions": [{ "title": "...", "description": "..." }],
  "interviewTopics": ["..."],
  "inputWarnings": []
}
```

Errors share one shape:

```json
{ "statusCode": 400, "code": "VALIDATION_ERROR", "message": "Please check your input.", "details": ["CV is required."] }
```

| Status | Code |
| --- | --- |
| 400 | `VALIDATION_ERROR`, `BAD_REQUEST` |
| 413 | `PAYLOAD_TOO_LARGE` |
| 429 | `RATE_LIMITED` |
| 500 | `INTERNAL_ERROR` |
| 502 | `AI_AUTH_FAILED`, `AI_UNREACHABLE`, `AI_PROVIDER_ERROR`, `AI_INVALID_RESPONSE` |
| 503 | `AI_NOT_CONFIGURED`, `AI_RATE_LIMITED` |
| 504 | `AI_TIMEOUT` |

## How the AI analysis works

1. The service sends recruiter instructions (`prompts/analysis.prompt.ts`) and the two documents.
2. The Zod schema (`schema/analysis.schema.ts`) is converted to a strict JSON Schema for the model.
3. The reply is parsed and validated; anything incomplete becomes `AI_INVALID_RESPONSE`.
4. The server adds the recommendation label and verifies the evidence quotes.

## Tests and checks

```powershell
npm test
```

```powershell
npm run typecheck
```

```powershell
npm run lint
```

```powershell
npm run build
```

Tests never call OpenAI and need no key. Backend API tests replace the provider with a mock; provider
tests run the real SDK against a faked `fetch` to check timeouts and error mapping.

Production start after a build: `npm run start:prod -w backend`, and serve `frontend/dist` with any
static host.

## Evaluation

`backend/eval/` runs fictional CV and job pairs with hand-written expectations against the real model:
partial match, strong match, unrelated field, hidden prompt injection and adjacent framework. It
reports score spread, failed expectations and how many evidence quotes were found in the CV. It uses
your API quota and takes about 10 minutes on a free plan.

```powershell
npm run eval -w backend -- --runs=3 --label=baseline
```

One baseline on Groq `openai/gpt-oss-120b` (five cases, three runs each):

| Measure | Result |
| --- | --- |
| Expectations passed | 65 / 68 |
| Evidence quotes found in the CV | 47 / 47 |
| Largest score spread within a case | 7 points |
| Failed calls | 1 / 15 (schema mismatch; a retry was added afterwards) |

All three failed expectations were the same: a generic LLM API call was counted as partial RAG
experience. A sample case added later varies more (68 to 78 in separate runs).

## Known limitations

- Analysis quality depends on the model. In a manual check on Groq `openai/gpt-oss-120b`, three runs
  on the same input scored 66, 78 and 78. The score has not been
  benchmarked against human reviewers.
- The quote check proves that text exists in the CV, not that it supports the claim. A correct but
  paraphrased quote is flagged as unverified.
- Scanned (image only) PDFs are not supported, and complex layouts may extract out of order.
- The interface is in English; report text follows the language of the job description.
- Rate limiting is in memory, per instance. Behind a reverse proxy, configure Express `trust proxy`,
  otherwise all users share one limit.
- No authentication: add it (or a spending limit on the key) before exposing this publicly.
- Cancelling in the browser does not stop the AI request already running on the server.

## Future improvements

- Run the evaluation automatically on every prompt or model change, with more cases
- OCR for scanned CVs
- Streaming progress
- Token usage and latency metrics
- Docker and a CI pipeline
