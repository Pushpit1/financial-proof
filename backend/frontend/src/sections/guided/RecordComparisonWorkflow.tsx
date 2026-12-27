import { useEffect, useState } from 'react'
import {
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Code2,
  Download,
  FileUp,
  GitCompare,
  ShieldAlert,
} from 'lucide-react'
import {
  platformApi,
  type DocumentItem,
  type DocumentUploadResponse,
  type ReconciliationResponse,
} from '../../api/platform'
import type { NavSection } from '../../components/AppShell'
import { StatusBadge } from '../../components/StatusBadge'

interface LedgerRecordInput {
  reference: string
  amount: string
  currency: string
  status: string
}

const EXAMPLE_INTERNAL_CSV = `reference,amount,currency,status
txn_1001,1250.00,USD,captured
txn_1002,840.50,USD,captured
txn_1003,310.00,USD,refunded
txn_1005,420.00,USD,captured`

const EXAMPLE_PROVIDER_CSV = `reference,amount,currency,status
txn_1001,1250.00,USD,captured
txn_1002,800.50,USD,captured
txn_1004,199.00,USD,captured
txn_1005,420.00,USD,refunded`

function parseLedgerCsv(raw: string): LedgerRecordInput[] {
  const lines = raw
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter(Boolean)
  const rows: LedgerRecordInput[] = []
  for (let i = 0; i < lines.length; i++) {
    const parts = lines[i].split(',').map((p) => p.trim())
    if (parts.length < 2) continue
    if (i === 0 && ['reference', 'ref', 'id', 'transaction_id'].includes(parts[0].toLowerCase())) {
      continue
    }
    rows.push({
      reference: parts[0],
      amount: parts[1],
      currency: (parts[2] || 'USD').toUpperCase(),
      status: parts[3] || 'captured',
    })
  }
  return rows
}

function downloadTextFile(filename: string, content: string, mime = 'text/csv') {
  const blob = new Blob([content], { type: mime })
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = filename
  a.click()
  URL.revokeObjectURL(url)
}

function discrepancyExplanation(type: string, expected: string, actual: string, exposure: string) {
  switch (type) {
    case 'missing_internal':
      return `The provider settled this payment (${exposure}), but it is missing from your internal records.`
    case 'missing_provider':
      return `Your internal ledger recorded this transaction (${exposure}), but the provider export did not include it.`
    case 'amount_mismatch':
      return `Both files have this reference, but amounts differ (Internal: ${expected} vs Provider: ${actual}; difference: ${exposure}).`
    case 'status_mismatch':
      return `Amounts match, but statuses differ (Internal: "${expected}" vs Provider: "${actual}").`
    case 'duplicate_internal':
      return `This reference appears more than once in your internal records (${exposure}).`
    case 'duplicate_provider':
      return `This reference appears more than once in your provider export (${exposure}).`
    default:
      return `Mismatch detected (${expected} vs ${actual}).`
  }
}

function discrepancyLabel(type: string) {
  switch (type) {
    case 'missing_internal':
      return 'Missing Internally'
    case 'missing_provider':
      return 'Missing from Provider'
    case 'amount_mismatch':
      return 'Amount Mismatch'
    case 'status_mismatch':
      return 'Status Mismatch'
    case 'duplicate_internal':
      return 'Duplicate Internal Row'
    case 'duplicate_provider':
      return 'Duplicate Provider Row'
    default:
      return type
  }
}

interface RecordComparisonWorkflowProps {
  onNavigate?: (section: NavSection) => void
  onOpenTask?: (task: 'risk' | 'report') => void
  onOpenUnderTheHood?: () => void
  showEngineeringHeader?: boolean
}

export function RecordComparisonWorkflow({
  onNavigate,
  onOpenTask,
  onOpenUnderTheHood,
  showEngineeringHeader = false,
}: RecordComparisonWorkflowProps) {
  const [step, setStep] = useState<0 | 1 | 2 | 3 | 4>(0)
  const [internalCsv, setInternalCsv] = useState(EXAMPLE_INTERNAL_CSV)
  const [providerCsv, setProviderCsv] = useState(EXAMPLE_PROVIDER_CSV)
  const [internalUploadMeta, setInternalUploadMeta] = useState<DocumentUploadResponse | null>(null)
  const [providerUploadMeta, setProviderUploadMeta] = useState<DocumentUploadResponse | null>(null)
  const [reconResult, setReconResult] = useState<ReconciliationResponse | null>(null)
  const [documents, setDocuments] = useState<DocumentItem[]>([])
  const [showTechDetails, setShowTechDetails] = useState(false)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')

  const internalRows = parseLedgerCsv(internalCsv)
  const providerRows = parseLedgerCsv(providerCsv)

  const loadDocuments = async () => {
    try {
      setDocuments(await platformApi.listDocuments())
    } catch {
      // Database may be unreachable
    }
  }

  useEffect(() => {
    void loadDocuments()
  }, [])

  const handleFileIngest = async (
    file: File | null,
    target: 'internal' | 'provider',
  ) => {
    if (!file) return
    setBusy(true)
    setError('')
    try {
      const formData = new FormData()
      formData.append('file', file)
      const res = await platformApi.uploadDocument(formData)
      if (res.extracted_rows.length === 0) {
        setError(
          `Uploaded "${res.filename}", but no transaction rows could be read. Ensure CSV/JSON has reference and amount fields.`,
        )
      } else {
        const csvLines = [
          'reference,amount,currency,status',
          ...res.extracted_rows.map(
            (r) =>
              `${r.reference || `row_${r.row_index}`},${r.amount},${r.currency},${r.status || 'captured'}`,
          ),
        ].join('\n')
        if (target === 'internal') {
          setInternalCsv(csvLines)
          setInternalUploadMeta(res)
        } else {
          setProviderCsv(csvLines)
          setProviderUploadMeta(res)
        }
      }
      await loadDocuments()
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to read uploaded file.')
    } finally {
      setBusy(false)
    }
  }

  const runComparison = async () => {
    if (internalRows.length === 0 || providerRows.length === 0) {
      setError('Both Internal Records and Provider Records need at least 1 valid transaction row.')
      return
    }
    setBusy(true)
    setError('')
    try {
      const res = await platformApi.runReconciliation({
        internal_records: internalRows,
        provider_records: providerRows,
      })
      setReconResult(res)
      setStep(4)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Comparison failed.')
    } finally {
      setBusy(false)
    }
  }

  const exportDiscrepanciesCsv = () => {
    if (!reconResult) return
    const rows = [
      'type,reference,internal_value,provider_value,exposure',
      ...reconResult.discrepancies.map(
        (d) =>
          `${d.discrepancy_type},${d.reference},"${d.expected}","${d.actual}",${d.exposure}`,
      ),
    ].join('\n')
    downloadTextFile('reconciliation_discrepancies.csv', rows)
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="pb-4 border-b border-[#C5C4B1] flex flex-wrap items-end justify-between gap-4">
        <div className="space-y-1.5 max-w-3xl">
          <span className="t-pill bg-white border border-[#C5C4B1]">
            <span className="w-1.5 h-1.5 rounded-full bg-[#FF6170]" />
            {showEngineeringHeader ? 'SECTION 3.0 // DOCUMENTS & RECONCILIATION' : 'TASK B // COMPARE PAYMENT RECORDS'}
          </span>
          <h1 className="text-2xl sm:text-3xl font-medium tracking-tight text-[#191919]">
            Compare your payment records
          </h1>
          <p className="text-sm text-[#191919]/75 leading-relaxed">
            Check whether the payments recorded in your system match the payments reported by your payment provider.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {onOpenUnderTheHood && (
            <button
              type="button"
              onClick={onOpenUnderTheHood}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded border border-[#191919] bg-[#191919] text-white text-[11px] font-medium hover:bg-[#2D2D2D] cursor-pointer"
            >
              <Code2 className="w-3.5 h-3.5 text-[#FF6170]" />
              Under the Hood
            </button>
          )}
          {step > 0 && (
            <div className="flex items-center gap-1.5 text-[11px] font-mono-tabular">
              {[1, 2, 3, 4].map((n) => (
                <button
                  key={n}
                  type="button"
                  onClick={() => {
                    if (n < 4 || reconResult) setStep(n as 1 | 2 | 3 | 4)
                  }}
                  className={`px-2.5 py-1 rounded border cursor-pointer ${
                    step === n
                      ? 'bg-[#191919] text-white border-[#191919]'
                      : 'bg-white text-[#191919] border-[#C5C4B1]'
                  }`}
                >
                  Step {n}
                </button>
              ))}
            </div>
          )}
        </div>
      </div>

      {error && (
        <div className="rounded-lg border border-rose-200 bg-rose-50 px-4 py-3 text-xs text-rose-800">
          {error}
        </div>
      )}

      {/* A. Before Starting */}
      {step === 0 && (
        <div className="bg-white border border-[#C5C4B1] alloy-card p-6 space-y-5 text-sm">
          <div className="space-y-2">
            <h2 className="text-lg font-medium text-[#191919]">What you need before starting</h2>
            <p className="text-[#191919]/80 leading-relaxed">
              To compare your records, you need two lists of transactions:
            </p>
            <ol className="list-decimal pl-5 space-y-1.5 text-xs sm:text-sm text-[#191919]/80">
              <li>
                <strong>Your internal payment records</strong> — transactions recorded by your app, order database, or accounting tool.
              </li>
              <li>
                <strong>Your provider settlement records</strong> — transactions reported by your payment gateway (such as Stripe, Razorpay, or bank payouts).
              </li>
            </ol>
          </div>

          <div className="p-4 rounded-xl bg-[#F5F5F3] border border-[#C5C4B1] space-y-2 text-xs">
            <div className="font-semibold text-[#191919]">
              Supported Formats &amp; Columns (.csv, .json, .txt, .pdf — up to 5 MB)
            </div>
            <p className="text-[#191919]/75">
              Each row needs: <code className="font-mono-tabular font-semibold">reference</code> (transaction ID),{' '}
              <code className="font-mono-tabular font-semibold">amount</code> (e.g. 1250.00),{' '}
              <code className="font-mono-tabular font-semibold">currency</code> (e.g. USD or INR), and{' '}
              <code className="font-mono-tabular font-semibold">status</code> (e.g. captured, refunded).
            </p>
            <div className="flex flex-wrap gap-2 pt-1">
              <button
                type="button"
                onClick={() => downloadTextFile('internal_ledger_example.csv', EXAMPLE_INTERNAL_CSV)}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded border border-[#C5C4B1] bg-white hover:border-[#191919] text-xs font-medium cursor-pointer"
              >
                <Download className="w-3.5 h-3.5" />
                Download Example Internal CSV
              </button>
              <button
                type="button"
                onClick={() => downloadTextFile('provider_settlement_example.csv', EXAMPLE_PROVIDER_CSV)}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded border border-[#C5C4B1] bg-white hover:border-[#191919] text-xs font-medium cursor-pointer"
              >
                <Download className="w-3.5 h-3.5" />
                Download Example Provider CSV
              </button>
            </div>
          </div>

          <div className="flex flex-wrap gap-3">
            <button
              type="button"
              onClick={() => setStep(1)}
              className="alloy-btn alloy-btn-pink"
            >
              Start Comparing Records -&gt;
            </button>
          </div>
        </div>
      )}

      {/* B. Step 1: Internal Records */}
      {step === 1 && (
        <div className="bg-white border border-[#C5C4B1] alloy-card p-6 space-y-4 text-xs">
          <div className="flex items-center justify-between border-b border-slate-200 pb-3">
            <div>
              <div className="font-mono-tabular font-bold text-[#191919]">
                STEP 1 OF 4 · YOUR INTERNAL PAYMENT RECORDS
              </div>
              <p className="text-slate-600 mt-0.5">
                Upload a file from your accounting/app database, or edit the example rows below.
              </p>
            </div>
            <span className="t-pill">{internalRows.length} rows ready</span>
          </div>

          <div>
            <label className="block font-medium text-[#191919] mb-1">
              Upload Internal File (.csv, .json, .txt, .pdf, max 5 MB) — optional
            </label>
            <input
              type="file"
              accept=".csv,.json,.txt,.pdf"
              disabled={busy}
              onChange={(e) => void handleFileIngest(e.target.files?.[0] ?? null, 'internal')}
              className="block w-full text-xs text-slate-700 file:mr-3 file:rounded file:border file:border-[#C5C4B1] file:bg-[#F5F5F3] file:px-3 file:py-1.5 file:text-xs file:font-medium file:text-[#191919] cursor-pointer"
            />
          </div>

          {internalUploadMeta && (
            <div className="p-2.5 rounded bg-emerald-50 border border-emerald-200 text-emerald-900 flex flex-wrap items-center justify-between gap-2">
              <span>
                Uploaded <strong>{internalUploadMeta.filename}</strong> · {internalUploadMeta.extracted_row_count} rows · Total {internalUploadMeta.total_amount}
              </span>
              <span className="font-mono-tabular text-[11px]">
                SHA-256: {internalUploadMeta.checksum_sha256.slice(0, 12)}…
              </span>
            </div>
          )}

          {internalUploadMeta?.duplicate_checksum_detected && (
            <div className="p-2.5 rounded bg-amber-50 border border-amber-200 text-amber-900 flex items-center gap-2">
              <ShieldAlert className="w-4 h-4 shrink-0" />
              <span>Note: This exact file was uploaded previously (duplicate content detected).</span>
            </div>
          )}

          <div>
            <label className="block font-medium text-[#191919] mb-1">
              Internal Records Data (CSV: reference,amount,currency,status)
            </label>
            <textarea
              rows={5}
              value={internalCsv}
              onChange={(e) => setInternalCsv(e.target.value)}
              className="w-full rounded-lg border border-[#C5C4B1] bg-[#F5F5F3] px-3 py-2 font-mono-tabular"
            />
          </div>

          <div className="flex justify-between pt-2">
            <button
              type="button"
              onClick={() => setStep(0)}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded border border-[#C5C4B1] bg-white hover:border-[#191919] cursor-pointer"
            >
              <ArrowLeft className="w-3.5 h-3.5" /> Back
            </button>
            <button
              type="button"
              disabled={busy || internalRows.length === 0}
              onClick={() => setStep(2)}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded bg-[#191919] text-white font-medium hover:bg-[#2D2D2D] disabled:opacity-50 cursor-pointer"
            >
              Continue to Provider Records <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      )}

      {/* B. Step 2: Provider Records */}
      {step === 2 && (
        <div className="bg-white border border-[#C5C4B1] alloy-card p-6 space-y-4 text-xs">
          <div className="flex items-center justify-between border-b border-slate-200 pb-3">
            <div>
              <div className="font-mono-tabular font-bold text-[#191919]">
                STEP 2 OF 4 · PROVIDER SETTLEMENT RECORDS
              </div>
              <p className="text-slate-600 mt-0.5">
                Upload the payout/settlement export from your payment gateway, or edit the example rows below.
              </p>
            </div>
            <span className="t-pill">{providerRows.length} rows ready</span>
          </div>

          <div>
            <label className="block font-medium text-[#191919] mb-1">
              Upload Provider File (.csv, .json, .txt, .pdf, max 5 MB) — optional
            </label>
            <input
              type="file"
              accept=".csv,.json,.txt,.pdf"
              disabled={busy}
              onChange={(e) => void handleFileIngest(e.target.files?.[0] ?? null, 'provider')}
              className="block w-full text-xs text-slate-700 file:mr-3 file:rounded file:border file:border-[#C5C4B1] file:bg-[#F5F5F3] file:px-3 file:py-1.5 file:text-xs file:font-medium file:text-[#191919] cursor-pointer"
            />
          </div>

          {providerUploadMeta && (
            <div className="p-2.5 rounded bg-emerald-50 border border-emerald-200 text-emerald-900 flex flex-wrap items-center justify-between gap-2">
              <span>
                Uploaded <strong>{providerUploadMeta.filename}</strong> · {providerUploadMeta.extracted_row_count} rows · Total {providerUploadMeta.total_amount}
              </span>
              <span className="font-mono-tabular text-[11px]">
                SHA-256: {providerUploadMeta.checksum_sha256.slice(0, 12)}…
              </span>
            </div>
          )}

          {providerUploadMeta?.duplicate_checksum_detected && (
            <div className="p-2.5 rounded bg-amber-50 border border-amber-200 text-amber-900 flex items-center gap-2">
              <ShieldAlert className="w-4 h-4 shrink-0" />
              <span>Note: This exact file was uploaded previously (duplicate content detected).</span>
            </div>
          )}

          <div>
            <label className="block font-medium text-[#191919] mb-1">
              Provider Settlement Data (CSV: reference,amount,currency,status)
            </label>
            <textarea
              rows={5}
              value={providerCsv}
              onChange={(e) => setProviderCsv(e.target.value)}
              className="w-full rounded-lg border border-[#C5C4B1] bg-[#F5F5F3] px-3 py-2 font-mono-tabular"
            />
          </div>

          <div className="flex justify-between pt-2">
            <button
              type="button"
              onClick={() => setStep(1)}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded border border-[#C5C4B1] bg-white hover:border-[#191919] cursor-pointer"
            >
              <ArrowLeft className="w-3.5 h-3.5" /> Back
            </button>
            <button
              type="button"
              disabled={busy || providerRows.length === 0}
              onClick={() => setStep(3)}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded bg-[#191919] text-white font-medium hover:bg-[#2D2D2D] disabled:opacity-50 cursor-pointer"
            >
              Review Before Comparing <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      )}

      {/* B & C. Step 3: Review & Execute */}
      {step === 3 && (
        <div className="bg-white border border-[#C5C4B1] alloy-card p-6 space-y-5 text-xs">
          <div className="border-b border-slate-200 pb-3">
            <div className="font-mono-tabular font-bold text-[#191919]">
              STEP 3 OF 4 · REVIEW BOTH RECORD SETS
            </div>
            <p className="text-slate-600 mt-0.5">
              Confirm your transactions below, then click <strong>Compare Records Now</strong> to check for mismatches and missing payouts.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="p-3.5 rounded-lg bg-[#F5F5F3] border border-[#C5C4B1] space-y-2">
              <div className="font-semibold text-[#191919]">
                Internal Records ({internalRows.length} rows)
              </div>
              <div className="max-h-36 overflow-y-auto font-mono-tabular text-[11px] space-y-1">
                {internalRows.map((r, i) => (
                  <div key={i} className="flex justify-between border-b border-slate-200/70 pb-0.5">
                    <span>{r.reference}</span>
                    <span>
                      {r.amount} {r.currency} · {r.status}
                    </span>
                  </div>
                ))}
              </div>
            </div>

            <div className="p-3.5 rounded-lg bg-[#F5F5F3] border border-[#C5C4B1] space-y-2">
              <div className="font-semibold text-[#191919]">
                Provider Settlement ({providerRows.length} rows)
              </div>
              <div className="max-h-36 overflow-y-auto font-mono-tabular text-[11px] space-y-1">
                {providerRows.map((r, i) => (
                  <div key={i} className="flex justify-between border-b border-slate-200/70 pb-0.5">
                    <span>{r.reference}</span>
                    <span>
                      {r.amount} {r.currency} · {r.status}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          </div>

          {busy && (
            <div className="p-3 rounded-lg bg-[#EBEBE6] border border-[#C5C4B1] text-[#191919] font-medium">
              Comparing every transaction reference, currency amount, and status on the backend…
            </div>
          )}

          <div className="flex justify-between pt-2">
            <button
              type="button"
              disabled={busy}
              onClick={() => setStep(2)}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded border border-[#C5C4B1] bg-white hover:border-[#191919] cursor-pointer"
            >
              <ArrowLeft className="w-3.5 h-3.5" /> Back
            </button>
            <button
              type="button"
              disabled={busy}
              onClick={() => void runComparison()}
              className="alloy-btn alloy-btn-pink !py-2.5 !px-5"
            >
              <GitCompare className="w-3.5 h-3.5" />
              {busy ? 'Comparing...' : 'Compare Records Now ->'}
            </button>
          </div>
        </div>
      )}

      {/* D. Step 4: Plain-English Results + Next Actions */}
      {step === 4 && reconResult && (
        <div className="space-y-5">
          <div className="bg-white border border-[#C5C4B1] alloy-card p-6 space-y-5 text-xs">
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 pb-3">
              <div className="flex items-center gap-2">
                <CheckCircle2 className="w-4 h-4 text-[#FF6170]" />
                <span className="font-semibold text-sm text-[#191919]">
                  Comparison Complete
                </span>
              </div>
              <StatusBadge value={reconResult.discrepancy_count === 0 ? 'passed' : 'review'} />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div className="p-3.5 rounded-lg bg-[#F5F5F3] border border-[#C5C4B1]">
                <div className="text-[11px] text-slate-600">Matching Transactions</div>
                <div className="text-2xl font-bold font-mono-tabular text-emerald-700 mt-1">
                  {reconResult.matched_count}
                </div>
                <div className="text-[11px] text-slate-500">Reference, amount &amp; status match</div>
              </div>
              <div className="p-3.5 rounded-lg bg-[#F5F5F3] border border-[#C5C4B1]">
                <div className="text-[11px] text-slate-600">Discrepancies Found</div>
                <div className="text-2xl font-bold font-mono-tabular text-[#FF6170] mt-1">
                  {reconResult.discrepancy_count}
                </div>
                <div className="text-[11px] text-slate-500">Missing, amount, or status issues</div>
              </div>
              <div className="p-3.5 rounded-lg bg-[#191919] text-white">
                <div className="text-[11px] text-white/65">Total Amount at Risk</div>
                <div className="text-2xl font-bold font-mono-tabular text-[#FF6170] mt-1">
                  {reconResult.total_exposure}
                </div>
                <div className="text-[11px] text-white/65">Combined difference across issues</div>
              </div>
            </div>

            {reconResult.discrepancies.length === 0 ? (
              <div className="p-4 rounded-lg bg-emerald-50 border border-emerald-200 text-emerald-900">
                All internal records match your provider settlement export with zero differences.
              </div>
            ) : (
              <div className="space-y-2.5">
                <div className="font-semibold text-[#191919]">
                  Detailed Findings in Plain Language:
                </div>
                {reconResult.discrepancies.map((d, idx) => (
                  <div
                    key={idx}
                    className="p-3.5 rounded-lg bg-[#F5F5F3] border border-[#C5C4B1] space-y-1"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="font-mono-tabular font-bold text-[#191919]">
                        {d.reference} · {discrepancyLabel(d.discrepancy_type)}
                      </span>
                      <span className="t-pill !bg-[#FF6170] !text-[#191919]">
                        Difference: {d.exposure}
                      </span>
                    </div>
                    <p className="text-slate-700">
                      {discrepancyExplanation(d.discrepancy_type, d.expected, d.actual, d.exposure)}
                    </p>
                  </div>
                ))}
              </div>
            )}

            <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-slate-200">
              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={() => setStep(1)}
                  className="px-3.5 py-2 rounded border border-[#C5C4B1] bg-white hover:border-[#191919] font-medium cursor-pointer"
                >
                  Compare Different Files
                </button>
                {reconResult.discrepancies.length > 0 && (
                  <button
                    type="button"
                    onClick={exportDiscrepanciesCsv}
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded border border-[#C5C4B1] bg-white hover:border-[#191919] font-medium cursor-pointer"
                  >
                    <Download className="w-3.5 h-3.5" />
                    Export Discrepancies CSV
                  </button>
                )}
              </div>

              <div className="flex flex-wrap gap-2">
                {onOpenUnderTheHood && (
                  <button
                    type="button"
                    onClick={onOpenUnderTheHood}
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded border border-[#191919] bg-white hover:bg-[#F5F5F3] font-medium cursor-pointer"
                  >
                    <Code2 className="w-3.5 h-3.5 text-[#FF6170]" />
                    Inspect Under the Hood
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => (onOpenTask ? onOpenTask('risk') : onNavigate?.('analysis'))}
                  className="alloy-btn alloy-btn-filled !py-2 !px-4 !text-[11px]"
                >
                  Investigate Financial Risk -&gt;
                </button>
                <button
                  type="button"
                  onClick={() => (onOpenTask ? onOpenTask('report') : onNavigate?.('verification'))}
                  className="alloy-btn alloy-btn-pink !py-2 !px-4 !text-[11px]"
                >
                  Generate Verification Report -&gt;
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Expandable Technical Details */}
      <div className="bg-white border border-[#C5C4B1] rounded-xl overflow-hidden">
        <button
          type="button"
          onClick={() => setShowTechDetails((v) => !v)}
          className="w-full px-5 py-3 flex items-center justify-between text-xs font-mono-tabular font-semibold text-[#191919] hover:bg-[#F5F5F3] cursor-pointer"
        >
          <span className="flex items-center gap-2">
            <FileUp className="w-3.5 h-3.5 text-[#FF6170]" />
            TECHNICAL DETAILS · SHA-256 CHECKSUMS, DECIMAL MATH &amp; SAVED EVIDENCE ({documents.length})
          </span>
          {showTechDetails ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
        </button>

        {showTechDetails && (
          <div className="p-5 border-t border-[#C5C4B1] space-y-4 text-xs">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3 font-mono-tabular">
              <div className="p-3 rounded bg-[#F5F5F3] border border-[#C5C4B1]">
                <div className="text-slate-500">Internal Upload Digest</div>
                <div className="break-all text-[11px] mt-0.5">
                  {internalUploadMeta ? internalUploadMeta.checksum_sha256 : 'Not uploaded via file endpoint (parsed from CSV text)'}
                </div>
              </div>
              <div className="p-3 rounded bg-[#F5F5F3] border border-[#C5C4B1]">
                <div className="text-slate-500">Provider Upload Digest</div>
                <div className="break-all text-[11px] mt-0.5">
                  {providerUploadMeta ? providerUploadMeta.checksum_sha256 : 'Not uploaded via file endpoint (parsed from CSV text)'}
                </div>
              </div>
            </div>

            {documents.length > 0 && (
              <div className="overflow-x-auto">
                <table className="w-full text-xs">
                  <thead>
                    <tr className="border-b border-slate-200 text-left font-mono-tabular text-slate-500">
                      <th className="py-2 pr-3">Source Name</th>
                      <th className="py-2 pr-3">Status</th>
                      <th className="py-2 pr-3">SHA-256</th>
                      <th className="py-2">Received</th>
                    </tr>
                  </thead>
                  <tbody>
                    {documents.map((doc) => (
                      <tr key={doc.id} className="border-b border-slate-100">
                        <td className="py-2 pr-3 font-medium">{doc.source_name}</td>
                        <td className="py-2 pr-3">
                          <StatusBadge value={doc.status} />
                        </td>
                        <td className="py-2 pr-3 font-mono-tabular text-[11px]">
                          {doc.checksum ? `${doc.checksum.slice(0, 16)}...` : '-'}
                        </td>
                        <td className="py-2 font-mono-tabular">{doc.received_at}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  )
}
