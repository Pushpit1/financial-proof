# Financial Proof — portfolio edition

This archive builds on the previously redesigned frontend from the original project [Pushpit1/financial-proof](https://github.com/Pushpit1/financial-proof), revision `bd22dd9efcdaa3493014345ad71ddbf51afb5f47`. Attribution is preserved. It is an independent local copy; the upstream repository and deployment were not changed.

## What to demonstrate

1. Open the homepage, choose **Run the guided demo** (`/demo`).
2. Select a duplicate-capture, early-capture or duplicate-refund scenario. Run the scenario.
3. Inspect the blocked transition, the shortest failing event prefix, the corrected sequence and the backend comparison.
4. Download the actual JSON evidence from the last stage.
5. Use the independent state explorer on `/demo` or `/simulations`; try capture before authorization, then reset and try authorize → capture → refund.
6. Open `/reports` to use the visual before/after snapshot comparison.

The guided endpoints are `POST /demo/guided/run` and `POST /demo/guided/trace`. They use the existing PaymentSimulationRunner, CounterexampleShrinker, VerificationComparisonService and VerificationService. The trace endpoint accepts at most eight enumerated synthetic events. The scenario endpoint accepts three predefined scenarios, uses a fixed synthetic ₹50 payment and seed 42, does not require database persistence, does not access external payment providers and does not mutate the global simulation store. Invalid transitions halt execution; later events are skipped. IDs and event timestamps in the modeled trace are stable for identical inputs; verification IDs are generated per comparison. The guided scenario correction changes the input event sequence, not the payment engine. Regression-free comparison does not imply absence of existing violations; the UI distinguishes these cases.

## Quick start

From the extracted project:

```bash
cd backend
python -m venv .venv
# Activate .venv for your OS (Windows PowerShell: .venv\Scripts\Activate.ps1)
# macOS/Linux: source .venv/bin/activate
python -m pip install -e ".[dev]"
python -m alembic upgrade head
uvicorn app.main:app --reload
```

In another terminal:

```bash
cd backend/frontend
npm ci
npm run dev
```

Open the printed Vite URL and navigate to /demo. Seeded data is synthetic. Node 24 is recommended. The public demo uses the backend; it will show an explicit error if the backend cannot be reached. No mock success is returned as a substitute.

## Resume / interview notes

Describe this as a deterministic financial correctness prototype, not a production payment processor or universal formal proof. Discuss finite-state transitions, invalid-event rejection, bounded deterministic replay, shortest failing prefix, snapshot regression comparison, and API design. A suitable bullet for the redesign contributors is: "Built a guided financial verification experience with stateless synthetic replay, visual payment state transitions, and before/after regression evidence, reusing the existing FastAPI domain engine." State only contributions you can substantiate. Credit Pushpit for the upstream system.

## Boundaries

Original workbench persistence and identity limits remain. No production authentication, shared persistent simulation history, external LLM, real-money integration, or live deployment was added in this release. These would require separate product and security work.

## Validation

- Backend pytest: 1,210 passed (including 12 new guided demo test cases).
- Frontend route tests: 4 passed; production TypeScript/Vite build passed.
- Oxlint: completed with no errors, existing React set-state-in-effect warnings.
- Prior redesign validation appears in REDESIGN.md and refers to that earlier release.
- Chromium smoke tests at desktop (1440px) and mobile (390px): all three scenarios, four-stage guided workflow, JSON download, rejected and valid interactive state transitions, snapshot comparison on Reports, and the simulation page passed. No browser page errors or document-level horizontal overflow were observed in these checks.
- Ruff passed for all new/modified backend Python code. No production deployment was performed.
