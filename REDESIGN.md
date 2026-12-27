# Financial Proof — redesigned website

Original project: [Pushpit1/financial-proof](https://github.com/Pushpit1/financial-proof), by Pushpit (GitHub handle Pushpit1).

Source revision: bd22dd9efcdaa3493014345ad71ddbf51afb5f47 (main).

This is a separate local redesign, not a commit or deployment to the original project. Original backend Python source, migrations, public API clients, tests, and original project documentation are included. No license file was found in the upstream repository; attribution is retained, and further redistribution or publication should be authorized by the rights holder.

## What's changed

- Distinct public pages and addressable workbench routes with navigation, back/forward support and Vercel deep-link rules.
- Original new green/ivory, neutral finance-oriented design with a mobile navigation and a labelled local illustrative refund calculator.
- Removed the decorative orbit, animated marketing hero, repeated marketing panels, unqualified verified badges and redundant subject management controls.
- Kept the seven existing tool sections and their real API integration: contract compilation, evidence/reconciliation, simulation, proofs/reports, exposure/investigation/Guardian, audit/settings, and overview. The original backend is untouched.
- Simplified headings and expanded room for actual inputs/outputs.
- Added route unit tests and a frontend CI job.

## Pages

| URL | Page |
|---|---|
| / | Home, interactive refund ceiling illustration |
| /platform | Platform and modules |
| /architecture | System architecture |
| /documentation | Local setup, usage and limitations |
| /workbench | Task launcher and system counts |
| /workbench/contracts | Financial contracts |
| /workbench/evidence | Evidence and reconciliation |
| /simulations | Payment simulations |
| /reports | Verification and reports |
| /workbench/guardian | Risk and Guardian |
| /workbench/audit | Audit and settings |

## Local startup

From the extracted project root:

```bash
cd backend
python -m venv .venv
# Windows PowerShell: .venv\Scripts\Activate.ps1
# macOS/Linux: source .venv/bin/activate
python -m pip install -e ".[dev]"
python -m alembic upgrade head
uvicorn app.main:app --reload
```

The original defaults use a local SQLite database. You may configure a separate test PostgreSQL database using the example environment configuration. Do not reuse a production database or real payment credentials.

From a second terminal at the extracted root (Node 24 recommended):

```bash
cd backend/frontend
npm ci
npm run dev
```

Visit the local URL printed by Vite. Vite proxies /api to the local FastAPI server.

## Tests and build

```bash
# In backend with the Python virtual environment active
python -m pytest -q

# In backend/frontend
npm ci
npm run lint
npm test
npm run build
```

## Deployment configuration

The included backend/vercel.json is intended for Vercel with project root set to backend. API rewrites precede SPA rewrites; the public pages and individual workbench URLs resolve to the same React application. Production deployment is not part of this delivery. The original deployment records in docs/engineering describe the upstream project, not this local revision.

## Safety and limits

Use synthetic data and local/test-only infrastructure. The public refund illustration checks only a single ceiling rule locally and does not call the backend or approve any payment. The workbench calls the existing verification APIs, not a new financial service. The original backend's production security, identity, authorization, persistence and deployment limitations remain; this is a frontend redesign, not a security certification. Do not upload real customer records or connect production payment credentials.

The archive omits dependency caches, generated database contents, Git metadata, and local secrets; dependencies are installed using the provided project manifests. 

## Validation for this delivery

- Backend: Python 3.12, 1,198 pytest tests passed. Unchanged backend application, migrations and tests were verified against the original source with git diff.
- Frontend: Node 24, npm ci, TypeScript/Vite production build and all four route tests passed. Oxlint completed with no errors, but reported eight React set-state-in-effect warnings.
- Local API integration: successful database migration, readiness, system status and sample contract compilation through the Vite proxy.
- Browser smoke test: Chromium at 1440×900 and 390×844; all 11 routes rendered with no document-level horizontal overflow or page errors. Tested refund illustration, links, back navigation, workbench navigation and direct refresh.
- The original repository was not changed; no remote deploy or production database testing was performed. All backend tests passed under the local test environment, not a new production deployment.
