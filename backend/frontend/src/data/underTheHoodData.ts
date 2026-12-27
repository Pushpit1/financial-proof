import type { UnderTheHoodFeatureId } from '../types/ux'

export interface ExecutionLayer {
  layerNumber: 1 | 2 | 3 | 4 | 5 | 6
  title: string
  role: string
  filePath: string
  lineHint?: number
  symbols: string[]
  explanation: string
  payloadExample?: string
}

export interface AlternativeOption {
  name: string
  pros: string
  cons: string
}

export interface EngineeringDecision {
  topic: string
  whatItDoes: string
  whyUsed: string
  alternatives: AlternativeOption[]
  whatCouldBreak: string
  scaleEvolution: string
}

export interface UnderTheHoodFeature {
  id: UnderTheHoodFeatureId
  label: string
  badge: string
  summary: string
  flowSteps: string[]
  layers: ExecutionLayer[]
  decisions: EngineeringDecision[]
}

export const REPO_ROOT = 'c:/Users/pushp/Documents/financial-proof'

export const UNDER_THE_HOOD_FEATURES: Record<
  UnderTheHoodFeatureId,
  UnderTheHoodFeature
> = {
  compare: {
    id: 'compare',
    label: 'Documents & Reconciliation',
    badge: 'SECTION 3.0',
    summary:
      'Ingests internal ledger and provider settlement files, verifies integrity via SHA-256 checksums, extracts Decimal amounts, and runs deterministic O(n) reconciliation on the backend.',
    flowSteps: [
      'User uploads evidence or clicks Run Reconciliation',
      'DocumentsSection',
      'handleUpload / handleReconcile',
      'platformApi.uploadDocument / runReconciliation',
      'POST /api/documents/upload & /api/reconciliation/run',
      'upload_document & run_reconciliation route handlers',
      'Decimal _extract_document & reference-indexed diffing',
      'EvidenceModel via SQLAlchemy Session',
      'DocumentUploadResponse / ReconciliationRunResponse JSON',
      'Extracted rows, SHA-256 checksum & ΔL discrepancies table',
    ],
    layers: [
      {
        layerNumber: 1,
        title: 'User Interaction',
        role: 'Evidence upload form & ledger CSV inputs',
        filePath: 'backend/frontend/src/sections/DocumentsSection.tsx',
        lineHint: 63,
        symbols: ['DocumentsSection', 'selectedFile', 'internalCsv', 'providerCsv', 'reconResult'],
        explanation:
          'Renders the 3-column Section 3.0 workbench: Evidence Upload & Extraction, Deterministic Reconciliation, and MarginProofCard axioms, plus Persisted Evidence Records.',
      },
      {
        layerNumber: 2,
        title: 'Frontend Execution',
        role: 'Multipart upload & JSON reconciliation request',
        filePath: 'backend/frontend/src/api/platform.ts',
        lineHint: 195,
        symbols: ['handleFileIngest', 'runComparison', 'platformApi.uploadDocument', 'platformApi.runReconciliation', 'apiClient.upload'],
        explanation:
          'handleFileIngest builds a FormData payload and calls platformApi.uploadDocument(). runComparison sends { internal_records, provider_records } via apiClient.post() with Bearer token headers if configured.',
        payloadExample: 'POST /api/reconciliation/run  { internal_records: [{ reference, amount, currency, status }], provider_records: [...] }',
      },
      {
        layerNumber: 3,
        title: 'API Boundary',
        role: 'FastAPI Pydantic validation & size/extension guards',
        filePath: 'backend/app/api/routes/documents.py',
        lineHint: 191,
        symbols: ['upload_document', 'run_reconciliation', 'ReconciliationRunRequest', 'ReconciliationRunResponse'],
        explanation:
          'Enforces MAX_UPLOAD_BYTES (5 MB), ALLOWED_EXTENSIONS (.csv, .json, .txt, .pdf), sanitizes filenames (_sanitize_filename), and validates every reconciliation row amount as Python Decimal.',
      },
      {
        layerNumber: 4,
        title: 'Backend Execution & Domain Logic',
        role: 'SHA-256 hashing, Decimal extraction & diff matching',
        filePath: 'backend/app/api/routes/documents.py',
        lineHint: 285,
        symbols: ['_extract_document', '_parse_decimal', 'run_reconciliation'],
        explanation:
          'Computes hashlib.sha256(content).hexdigest(), parses rows with Decimal (never float), detects duplicate references in internal/provider feeds, and computes exact exposure deltas.',
      },
      {
        layerNumber: 5,
        title: 'Persistence',
        role: 'Evidence storage & duplicate checksum detection',
        filePath: 'backend/app/db/models/financial.py',
        lineHint: 38,
        symbols: ['EvidenceModel', 'get_db'],
        explanation:
          'Queries EvidenceModel.checksum == sha256 to flag duplicate_checksum_detected, then inserts a new EvidenceModel row (id, evidence_type, source_name, checksum, source_reference).',
      },
      {
        layerNumber: 6,
        title: 'Result & UI Rendering',
        role: 'ΔL exposure summary, discrepancy table & SHA-256 proof',
        filePath: 'backend/frontend/src/sections/DocumentsSection.tsx',
        lineHint: 365,
        symbols: ['reconResult', 'uploadResult', 'StatusBadge'],
        explanation:
          'Renders matched count, discrepancy delta, total Decimal exposure, discrepancy type badges, and SHA-256 checksums with 1-click links to Blast Radius (6.0) and Proof Builder (5.0).',
      },
    ],
    decisions: [
      {
        topic: 'Why financial amounts use Python Decimal instead of float',
        whatItDoes: 'Parses and sums every transaction amount using decimal.Decimal in _parse_decimal() and ReconciliationRowInput.',
        whyUsed: 'IEEE-754 binary floats cannot represent base-10 fractions like 0.10 or 840.50 - 800.50 without rounding drift, which causes false-positive penny mismatches.',
        alternatives: [
          {
            name: 'Integer minor units (paise/cents)',
            pros: 'Fastest CPU arithmetic and exact for single-currency integers.',
            cons: 'Requires currency-specific exponent tables (0, 2, or 3 decimals) at every boundary.',
          },
          {
            name: 'IEEE-754 float64',
            pros: 'Native in JS/JSON.',
            cons: 'Unsafe for financial equality checks (0.1 + 0.2 !== 0.3).',
          },
        ],
        whatCouldBreak: 'Replacing Decimal with float in Pydantic schemas or summing in JS would introduce silent rounding errors on large ledgers.',
        scaleEvolution: 'At millions of rows per batch, store integer minor_units in PostgreSQL BIGINT paired with currency_exponent, or stream batches via chunked workers.',
      },
      {
        topic: 'Why reconciliation runs on the backend & separates parsing from validation',
        whatItDoes: 'Frontend previews CSV rows for user confirmation, while authoritative matching and SHA-256 evidence persistence run in FastAPI.',
        whyUsed: 'Frontend state can be tampered with and lacks database access for duplicate-file detection and auditability.',
        alternatives: [
          {
            name: 'Client-side only CSV diffing',
            pros: 'Zero server latency for small files.',
            cons: 'No SHA-256 evidence trail, no database persistence, and inconsistent rounding across browsers.',
          },
          {
            name: 'Async background worker (Celery/Queue)',
            pros: 'Handles 100MB+ files without HTTP timeouts.',
            cons: 'Adds queue infrastructure and polling complexity for small 5 MB files.',
          },
        ],
        whatCouldBreak: 'Moving matching logic to React would violate Financial Proof domain ownership and break audit guarantees.',
        scaleEvolution: 'Extract run_reconciliation() into a dedicated application service backed by object storage (S3) and async job status polling when files exceed 5 MB.',
      },
    ],
  },

  payment: {
    id: 'payment',
    label: 'Payment / Refund & Contracts',
    badge: 'SECTION 2.0',
    summary:
      'Compiles plain-English financial rules into deterministic contracts, calculates exact excess exposure with Decimal math, and enforces Guardian payout rules.',
    flowSteps: [
      'User enters rule text and clicks Compile / Evaluate',
      'ContractsSection',
      'handleCompile / handlePersist',
      'compileContract / createContract / evaluateContract',
      'POST /api/contracts/compile, /contracts, /contracts/{id}/decisions',
      'compile_contract, create_contract, evaluate_contract',
      'DeterministicFinancialContractCompiler & ContractEvaluator',
      'FinancialContractModel / FinancialContractDecisionModel',
      'Compiled contract + decision JSON',
      'Compiled constraint view & decision audit',
    ],
    layers: [
      {
        layerNumber: 1,
        title: 'User Interaction',
        role: 'Contract rule editor & decision evaluator',
        filePath: 'backend/frontend/src/sections/ContractsSection.tsx',
        lineHint: 14,
        symbols: ['ContractsSection', 'ruleText', 'compiled', 'contracts', 'decision'],
        explanation:
          'Compiles natural-language financial rules into deterministic contracts, persists versioned contracts, and evaluates transactions against them.',
      },
      {
        layerNumber: 2,
        title: 'Frontend Execution',
        role: 'Parallel deterministic API calls',
        filePath: 'backend/frontend/src/api/contracts.ts',
        lineHint: 39,
        symbols: ['compileContract', 'platformApi.analyzeBlastRadius', 'platformApi.evaluateGuardian'],
        explanation:
          'Executes Promise.all([compileContract, analyzeBlastRadius, evaluateGuardian]) so rule compilation, Decimal exposure math, and Guardian policy run together.',
      },
      {
        layerNumber: 3,
        title: 'API Boundary',
        role: 'Contract compiler, blast-radius & Guardian endpoints',
        filePath: 'backend/app/api/routes/financial_contract_compiler.py',
        lineHint: 42,
        symbols: ['compile_contract', 'FinancialContractCompileRequest', 'BlastRadiusAnalyzeRequest', 'GuardianEvaluateRequest'],
        explanation:
          'Validates source_text, positive payment_amount, non-negative refund_amount, and 3-letter currency codes before invoking application/domain services.',
      },
      {
        layerNumber: 4,
        title: 'Backend Execution & Domain Logic',
        role: 'Deterministic rule compilation & constraint evaluation',
        filePath: 'backend/app/application/services/deterministic_contract_compiler.py',
        lineHint: 13,
        symbols: ['DeterministicFinancialContractCompiler', 'ContractEvaluator', 'FinancialBlastRadiusAnalyzer'],
        explanation:
          'Turns natural-language policy text into a FinancialContract without calling an LLM, then evaluates refund_amount <= payment_amount deterministically.',
      },
      {
        layerNumber: 5,
        title: 'Persistence',
        role: 'Contract & blast-radius repositories (when persisted)',
        filePath: 'backend/app/db/repositories/financial_contract.py',
        lineHint: 1,
        symbols: ['FinancialContractModel', 'SqlAlchemyFinancialBlastRadiusRepository'],
        explanation:
          'Quick checks run with persist=false for zero-clutter exploration, while Engineering Workspace persists versioned contracts and audit records.',
      },
      {
        layerNumber: 6,
        title: 'Result & UI Rendering',
        role: 'Verdict card with violated rule & excess amount',
        filePath: 'backend/frontend/src/components/ActionableOutcomeCard.tsx',
        lineHint: 15,
        symbols: ['ActionableOutcomeCard', 'showTech'],
        explanation:
          'Displays Valid/Blocked verdict, exact excess exposure from blast.total_direct_loss, and an expandable JSON inspection drawer.',
      },
    ],
    decisions: [
      {
        topic: 'Why financial verification does NOT depend on an LLM',
        whatItDoes: 'Compiles and evaluates rules using DeterministicFinancialContractCompiler and ContractEvaluator.',
        whyUsed: 'LLMs are probabilistic and can hallucinate arithmetic or flip verdicts on re-runs. Financial invariants must be 100% reproducible.',
        alternatives: [
          {
            name: 'LLM-as-a-judge for rule evaluation',
            pros: 'Flexible for arbitrary prose.',
            cons: 'Non-deterministic, slower, and unsafe for blocking real money.',
          },
          {
            name: 'LLM-assisted draft + deterministic compiler',
            pros: 'Combines natural-language UX with strict runtime guarantees.',
            cons: 'Requires human/compiler sign-off before activation.',
          },
        ],
        whatCouldBreak: 'Letting an LLM return allow/block directly would make payout safety non-deterministic and unauditable.',
        scaleEvolution: 'Expand the deterministic DSL parser to support multi-currency FX caps, velocity windows, and tiered approval thresholds.',
      },
    ],
  },

  failures: {
    id: 'failures',
    label: 'Simulations & Failure Scenarios',
    badge: 'SECTION 4.0',
    summary:
      'Replays payment state transitions (authorize -> capture -> refund), injects 8 real-world fault modes, and shrinks failures to minimal counterexamples.',
    flowSteps: [
      'User configures seed, amount & attack vector',
      'SimulationsSection',
      'handleRunSimulation / handleExecuteAttack / handleShrink',
      'createSimulation + executeAttack + shrinkCounterexample',
      'POST /api/simulations, /attacks, /counterexample',
      'create_simulation, execute_attack, shrink_counterexample',
      'PaymentSimulationRunner, AdversarialScenarioExecutor, CounterexampleShrinker',
      'In-memory _simulations store (UUID-keyed)',
      'AdversarialSimulationResponse + CounterexampleResponse',
      'Trace comparison & minimal counterexample witness',
    ],
    layers: [
      {
        layerNumber: 1,
        title: 'User Interaction',
        role: 'Simulation seed, fault vector & shrinker controls',
        filePath: 'backend/frontend/src/sections/SimulationsSection.tsx',
        lineHint: 22,
        symbols: ['SimulationsSection', 'ATTACK_TYPES', 'simulation', 'adversarial', 'counterexample'],
        explanation:
          'Exposes all 8 seeded fault injectors (duplicate, out_of_order, delayed, retry, lost_response, partial_failure, stale_worker, worker_crash) and the counterexample shrinker.',
      },
      {
        layerNumber: 2,
        title: 'Frontend Execution',
        role: '3-step simulation -> attack -> shrink pipeline',
        filePath: 'backend/frontend/src/api/simulations.ts',
        lineHint: 9,
        symbols: ['createSimulation', 'executeAttack', 'shrinkCounterexample'],
        explanation:
          'Creates a baseline simulation, injects the chosen fault, and if a violation occurs, calls shrinkCounterexample() to find the shortest failing sequence.',
      },
      {
        layerNumber: 3,
        title: 'API Boundary',
        role: 'Simulation & counterexample routes',
        filePath: 'backend/app/api/routes/financial_simulation.py',
        lineHint: 47,
        symbols: ['create_simulation', 'execute_attack', 'shrink_counterexample', 'AttackRequest'],
        explanation:
          'Validates event sequences, seed, and attack parameters, returning structured baseline vs adversarial results.',
      },
      {
        layerNumber: 4,
        title: 'Backend Execution & Domain Logic',
        role: 'State machine, fault injectors & delta-debugging shrinker',
        filePath: 'backend/app/api/routes/financial_simulation.py',
        lineHint: 24,
        symbols: ['PaymentSimulationRunner', 'AdversarialScenarioExecutor', 'CounterexampleShrinker', 'InvalidPaymentTransition'],
        explanation:
          'PaymentStateMachine enforces valid transitions. AdversarialScenarioComposer injects faults; CounterexampleShrinker removes irrelevant events while preserving the failure.',
      },
      {
        layerNumber: 5,
        title: 'Persistence',
        role: 'Session-scoped simulation registry',
        filePath: 'backend/app/api/routes/financial_simulation.py',
        lineHint: 52,
        symbols: ['_simulations'],
        explanation:
          'Simulations are stored in the backend _simulations dictionary keyed by UUID for fast replay and shrinking without polluting production proof tables.',
      },
      {
        layerNumber: 6,
        title: 'Result & UI Rendering',
        role: 'Safety verdict, exposure & minimal repro trace',
        filePath: 'backend/frontend/src/sections/guided/TaskFailureScenarios.tsx',
        lineHint: 290,
        symbols: ['ActionableOutcomeCard', 'counterexample', 'adv.failure'],
        explanation:
          'Explains whether the state machine caught an InvalidPaymentTransition, shows potential unguarded exposure, and renders the shrunk event sequence.',
      },
    ],
    decisions: [
      {
        topic: 'Why Counterexample Shrinking matters for debugging',
        whatItDoes: 'CounterexampleShrinker reduces a multi-step failing trace to the smallest event sequence that still triggers the bug.',
        whyUsed: 'Real production logs have dozens of noisy events; shrinking isolates the exact 2-3 steps (e.g. authorize -> duplicate capture) that broke the invariant.',
        alternatives: [
          {
            name: 'Return raw full trace only',
            pros: 'Simpler implementation.',
            cons: 'Engineers waste time reading irrelevant events.',
          },
        ],
        whatCouldBreak: 'Disabling shrinking leaves operators with long traces; non-deterministic injectors would prevent reproducible shrinking.',
        scaleEvolution: 'Persist simulation snapshots and counterexamples to PostgreSQL so CI/CD regressions can be replayed across releases.',
      },
    ],
  },

  risk: {
    id: 'risk',
    label: 'Risk Investigation, Blast Radius & Guardian',
    badge: 'SECTION 6.0',
    summary:
      'Separates deterministic exposure math and Guardian ALLOW/BLOCK/REVIEW enforcement from bounded, advisory-only AI root-cause investigation.',
    flowSteps: [
      'User runs Blast Radius, Guardian, or AI Investigation',
      'AnalysisGuardianSection',
      'handleBlastRadius / handleGuardian / handleInvestigate',
      'analyzeBlastRadius + evaluateGuardian + runInvestigation',
      'POST /api/blast-radius/analyze, /guardian/evaluate, /investigations',
      'analyze_blast_radius, evaluate_guardian, run_investigation',
      'FinancialBlastRadiusAnalyzer, GuardianPolicy, AIInvestigationEngine',
      'FinancialGuardianAuditModel (when persist_audit=true)',
      'BlastRadiusResponse + GuardianEvaluateResponse + InvestigationResponse',
      'Exposure breakdown, ALLOW/BLOCK/REVIEW gate & advisory AI panel',
    ],
    layers: [
      {
        layerNumber: 1,
        title: 'User Interaction',
        role: 'Blast Radius, Guardian Gate & Advisory AI Workbench',
        filePath: 'backend/frontend/src/sections/AnalysisGuardianSection.tsx',
        lineHint: 18,
        symbols: ['AnalysisGuardianSection', 'blastResult', 'guardianRes', 'investigation'],
        explanation:
          'Provides independent controls for deterministic Blast Radius exposure, Runtime Guardian policy evaluation, and bounded read-only AI investigation.',
      },
      {
        layerNumber: 2,
        title: 'Frontend Execution',
        role: 'Concurrent math, policy & advisory AI requests',
        filePath: 'backend/frontend/src/api/platform.ts',
        lineHint: 155,
        symbols: ['platformApi.analyzeBlastRadius', 'platformApi.evaluateGuardian', 'platformApi.runInvestigation'],
        explanation:
          'Calls all three endpoints in parallel so the user sees deterministic exposure, deterministic Guardian enforcement, and AI suggestions side-by-side.',
      },
      {
        layerNumber: 3,
        title: 'API Boundary',
        role: 'Blast Radius, Guardian & Investigation routes',
        filePath: 'backend/app/api/routes/guardian.py',
        lineHint: 56,
        symbols: ['evaluate_guardian', 'analyze_blast_radius', 'run_investigation'],
        explanation:
          'Guardian evaluates authorization, duplicate_detected, state_transition_valid, amount_minor <= payment_amount_minor, and requires_manual_review.',
      },
      {
        layerNumber: 4,
        title: 'Backend Execution & Domain Logic',
        role: 'Strict separation of deterministic policy vs advisory AI',
        filePath: 'backend/app/application/financial_guardian/runtime.py',
        lineHint: 15,
        symbols: ['FinancialGuardianRuntime', 'GuardianPolicy', 'AIInvestigationEngine', 'InspectContractTool'],
        explanation:
          'GuardianPolicy deterministically picks BLOCK > REVIEW > ALLOW. AIInvestigationEngine only runs read-only inspection tools and sets overrides_deterministic_verification=false.',
      },
      {
        layerNumber: 5,
        title: 'Persistence',
        role: 'Guardian & Blast Radius audit tables',
        filePath: 'backend/app/db/models/financial_guardian_audit.py',
        lineHint: 1,
        symbols: ['SqlAlchemyFinancialGuardianAuditRepository', 'SqlAlchemyFinancialBlastRadiusRepository'],
        explanation:
          'When persist_audit=true, Guardian decisions are immutably logged via FinancialGuardianAuditService.record().',
      },
      {
        layerNumber: 6,
        title: 'Result & UI Rendering',
        role: 'Side-by-side 3-card separation',
        filePath: 'backend/frontend/src/sections/guided/TaskInvestigateRisks.tsx',
        lineHint: 144,
        symbols: ['blast', 'guardian', 'aiNote'],
        explanation:
          'Visually separates 1. Verified Exposure Math, 2. Safeguard Decision (ALLOW/BLOCK/REVIEW), and 3. AI Suggestions (labeled ADVISORY ONLY).',
      },
    ],
    decisions: [
      {
        topic: 'Why AI Investigation is strictly Advisory-Only',
        whatItDoes: 'AIInvestigationEngine inspects contracts/executions with read-only tools and returns ai_advisory_only=true, overrides_deterministic_verification=false.',
        whyUsed: 'Prevents prompt injection or model uncertainty from bypassing payment blocks or altering financial balances.',
        alternatives: [
          {
            name: 'Autonomous AI agent with write/refund tools',
            pros: 'Can automate triage.',
            cons: 'Unacceptable financial & security risk if a model misclassifies a fraudulent refund.',
          },
        ],
        whatCouldBreak: 'Granting AIInvestigationEngine write access to FinancialGuardianRuntime would violate the core safety invariant.',
        scaleEvolution: 'Add bounded read-only SQL/ledger lookup tools to InvestigationToolRegistry while keeping GuardianPolicy 100% deterministic.',
      },
    ],
  },

  report: {
    id: 'report',
    label: 'Verification Proofs & Reports',
    badge: 'SECTION 5.0',
    summary:
      'Loads persisted FinancialProof aggregates from PostgreSQL/SQLite, evaluates claim confidence and evidence links, and exports Markdown, JSON, or CSV audit reports.',
    flowSteps: [
      'User builds/evaluates proof or selects export format',
      'VerificationProofSection',
      'handleEvaluate / handleExport',
      'platformApi.listProofsBySubject & exportProofReport',
      'GET /api/proofs?subject=... & /api/proofs/{id}/report',
      'list_proofs & export_proof_report',
      'FinancialProofApplicationService & ProofEvaluator',
      'SqlAlchemyFinancialProofRepository (FinancialProofModel)',
      'PlainTextResponse (Markdown/CSV) or JSON report',
      'Proof evaluation status & downloadable audit report',
    ],
    layers: [
      {
        layerNumber: 1,
        title: 'User Interaction',
        role: 'Subject-scoped Proof Builder & Report Exporter',
        filePath: 'backend/frontend/src/sections/VerificationProofSection.tsx',
        lineHint: 1,
        symbols: ['VerificationProofSection', 'workspaceSubject', 'onProofChanged'],
        explanation:
          'Manages persisted FinancialProof records for the active subject, links evidence, runs deterministic evaluation, and exports reports.',
      },
      {
        layerNumber: 2,
        title: 'Frontend Execution',
        role: 'Proof listing & text/JSON export client',
        filePath: 'backend/frontend/src/api/platform.ts',
        lineHint: 195,
        symbols: ['platformApi.listProofsBySubject', 'platformApi.exportProofReport', 'apiClient.getText'],
        explanation:
          'Calls GET /api/proofs?subject=... and GET /api/proofs/{id}/report?format=markdown|json|csv.',
      },
      {
        layerNumber: 3,
        title: 'API Boundary',
        role: 'Report export route with format validation',
        filePath: 'backend/app/api/routes/documents.py',
        lineHint: 393,
        symbols: ['export_proof_report', 'list_proofs'],
        explanation:
          'Validates proof_id as UUID and format against ^(json|csv|markdown)$, returning 404 if the proof does not exist.',
      },
      {
        layerNumber: 4,
        title: 'Backend Execution & Domain Logic',
        role: 'Aggregate assembly & confidence evaluation',
        filePath: 'backend/app/application/services/financial_proof.py',
        lineHint: 19,
        symbols: ['FinancialProofApplicationService', 'ProofEvaluator', 'get_proof_aggregate'],
        explanation:
          'Loads proof, claims, evidence, and evidence_links atomically via FinancialUnitOfWorkPort and formats exact Decimal confidence values.',
      },
      {
        layerNumber: 5,
        title: 'Persistence',
        role: 'Relational proof, claim & evidence tables',
        filePath: 'backend/app/db/repositories/financial.py',
        lineHint: 1,
        symbols: ['FinancialProofModel', 'FinancialClaimModel', 'EvidenceModel'],
        explanation:
          'Reads normalized rows across financial_proofs, financial_claims, evidence, and evidence_links.',
      },
      {
        layerNumber: 6,
        title: 'Result & UI Rendering',
        role: 'Inline preview & client-side file download',
        filePath: 'backend/frontend/src/sections/guided/TaskGenerateReport.tsx',
        lineHint: 68,
        symbols: ['downloadReport', 'StatusBadge'],
        explanation:
          'Displays the generated report in monospace preview and triggers a browser Blob download with the proof ID prefix.',
      },
    ],
    decisions: [
      {
        topic: 'Why reports are generated only from persisted proofs',
        whatItDoes: 'export_proof_report queries FinancialProofApplicationService.get_proof_aggregate(proof_id) and returns 404 for unknown IDs.',
        whyUsed: 'Compliance reports must be reproducible from immutable database records with SHA-256 evidence checksums.',
        alternatives: [
          {
            name: 'Generate reports from ephemeral frontend state',
            pros: 'Works without a database.',
            cons: 'No audit trail, easy to spoof, and cannot be re-verified later.',
          },
        ],
        whatCouldBreak: 'Allowing client-submitted report payloads would break audit integrity.',
        scaleEvolution: 'Add cryptographic signing (HMAC/Ed25519) of exported JSON/Markdown reports and PDF generation via background jobs.',
      },
    ],
  },

  overview: {
    id: 'overview',
    label: 'Platform Telemetry, Auth & Audit',
    badge: 'SECTION 1.0 · SECTION 7.0',
    summary:
      'Monitors database readiness, Alembic schema revision, Bearer token authentication, and the unified audit stream across proofs, Guardian, and contracts.',
    flowSteps: [
      'App boots or user opens Overview / Audit',
      'App.tsx & OverviewSection / AuditSettingsSection',
      'refreshSystem() & refreshSubjects()',
      'platformApi.systemStatus() & listSubjects()',
      'GET /api/system/status & /api/proofs/subjects',
      'system_status & list_subjects',
      'inspect_schema & get_metrics_registry',
      'PostgreSQL / SQLite via SQLAlchemy',
      'SystemStatus JSON',
      'Sidebar DB badge, header status & telemetry cards',
    ],
    layers: [
      {
        layerNumber: 1,
        title: 'User Interaction',
        role: 'Global workspace shell & subject switcher',
        filePath: 'backend/frontend/src/components/AppShell.tsx',
        lineHint: 83,
        symbols: ['AppShell', 'workspaceSubject', 'experienceMode'],
        explanation:
          'Keeps the selected project/subject, database health badge, and 3-way experience switcher synchronized across Guided, Engineering, and Under the Hood.',
      },
      {
        layerNumber: 2,
        title: 'Frontend Execution',
        role: 'Centralized fetch client with Bearer auth',
        filePath: 'backend/frontend/src/api/client.ts',
        lineHint: 31,
        symbols: ['apiClient', 'request', 'getAuthToken', 'ApiClientError'],
        explanation:
          'Attaches Authorization: Bearer <token> from localStorage when present and normalizes FastAPI error payloads into ApiClientError.',
      },
      {
        layerNumber: 3,
        title: 'API Boundary',
        role: 'Health, readiness & system diagnostics',
        filePath: 'backend/app/api/routes/health.py',
        lineHint: 41,
        symbols: ['health', 'ready', 'system_status'],
        explanation:
          'Exposes /health (liveness), /ready (DB + Alembic schema check), and /system/status (non-secret runtime diagnostics).',
      },
      {
        layerNumber: 4,
        title: 'Backend Execution',
        role: 'Schema inspection & metrics snapshot',
        filePath: 'backend/app/db/bootstrap.py',
        lineHint: 1,
        symbols: ['inspect_schema', 'get_metrics_registry', 'get_settings'],
        explanation:
          'Verifies required tables exist and reports the active Alembic migration revision without exposing secrets.',
      },
      {
        layerNumber: 5,
        title: 'Persistence',
        role: 'Alembic-managed relational schema',
        filePath: 'backend/app/core/config.py',
        lineHint: 10,
        symbols: ['Settings', 'database_url', 'api_auth_token'],
        explanation:
          'Configured via Pydantic BaseSettings, defaulting to SQLite locally and PostgreSQL in production with strict validation.',
      },
      {
        layerNumber: 6,
        title: 'Result & UI Rendering',
        role: 'Graceful offline/degraded banner',
        filePath: 'backend/frontend/src/components/AppShell.tsx',
        lineHint: 389,
        symbols: ['StatusBadge', 'systemStatus'],
        explanation:
          'Displays a clear banner when database persistence is unreachable while keeping stateless verification checks active.',
      },
    ],
    decisions: [
      {
        topic: 'Why /ready separates liveness (/health) from schema readiness',
        whatItDoes: '/health returns 200 immediately; /ready verifies SELECT 1 and inspect_schema().',
        whyUsed: 'Container orchestrators should not restart a healthy process just because a database migration is still running.',
        alternatives: [
          {
            name: 'Single /health endpoint checking DB',
            pros: 'One endpoint to configure.',
            cons: 'Causes cascading restarts during transient DB blips.',
          },
        ],
        whatCouldBreak: 'Auto-creating tables in production without Alembic would drift from migration history.',
        scaleEvolution: 'Add OpenTelemetry traces and Prometheus /metrics scraping for latency SLOs.',
      },
    ],
  },
}
