import { useCallback, useEffect, useState } from 'react'
import { ArrowLeft, Code2, Download, FileCheck2 } from 'lucide-react'
import { platformApi } from '../../api/platform'
import type { NavSection } from '../../components/AppShell'
import { StatusBadge } from '../../components/StatusBadge'

interface ProofSummaryItem {
  id: string
  subject: string
  status: string
  overall_confidence: string
}

interface TaskGenerateReportProps {
  workspaceSubject: string
  onBack: () => void
  onNavigateEngineering: (section: NavSection) => void
  onOpenUnderTheHood?: () => void
}

export function TaskGenerateReport({
  workspaceSubject,
  onBack,
  onNavigateEngineering,
  onOpenUnderTheHood,
}: TaskGenerateReportProps) {
  const [proofs, setProofs] = useState<ProofSummaryItem[]>([])
  const [selectedId, setSelectedId] = useState('')
  const [reportText, setReportText] = useState('')
  const [reportFormat, setReportFormat] = useState<'markdown' | 'json' | 'csv'>('markdown')
  const [loading, setLoading] = useState(true)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')

  const loadExistingProofs = useCallback(async () => {
    setLoading(true)
    setError('')
    try {
      const list = await platformApi.listProofsBySubject(workspaceSubject)
      setProofs(list)
      if (list.length > 0 && !selectedId) {
        setSelectedId(list[0].id)
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to fetch saved proofs.')
    } finally {
      setLoading(false)
    }
  }, [workspaceSubject, selectedId])

  useEffect(() => {
    void loadExistingProofs()
  }, [loadExistingProofs])

  const generateReport = async (fmt: 'markdown' | 'json' | 'csv') => {
    if (!selectedId) return
    setBusy(true)
    setError('')
    setReportFormat(fmt)
    try {
      const text = await platformApi.exportProofReport(selectedId, fmt)
      setReportText(text)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to export report.')
    } finally {
      setBusy(false)
    }
  }

  const downloadReport = () => {
    if (!reportText) return
    const ext = reportFormat === 'markdown' ? 'md' : reportFormat
    const blob = new Blob([reportText], { type: 'text/plain' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = `verification_report_${selectedId.slice(0, 8)}.${ext}`
    a.click()
    URL.revokeObjectURL(url)
  }

  const selectedProof = proofs.find((p) => p.id === selectedId) ?? null

  return (
    <div className="space-y-6">
      <div className="pb-4 border-b border-[#C5C4B1] flex flex-wrap items-center justify-between gap-3">
        <div>
          <span className="t-pill bg-white border border-[#C5C4B1]">TASK E // GENERATE VERIFICATION REPORT</span>
          <h1 className="text-2xl sm:text-3xl font-medium text-[#191919] mt-1.5">
            Generate a verification report
          </h1>
          <p className="text-sm text-[#191919]/75 mt-1">
            Select a real saved verification proof for project <strong>{workspaceSubject}</strong>, review its status, and export a report.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          {onOpenUnderTheHood && (
            <button
              type="button"
              onClick={onOpenUnderTheHood}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded border border-[#191919] bg-[#191919] text-white text-xs font-medium cursor-pointer"
            >
              <Code2 className="w-3.5 h-3.5 text-[#FF6170]" /> Under the Hood
            </button>
          )}
          <button
            type="button"
            onClick={onBack}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded border border-[#C5C4B1] bg-white text-xs font-medium cursor-pointer"
          >
            <ArrowLeft className="w-3.5 h-3.5" /> All Tasks
          </button>
        </div>
      </div>

      {error && (
        <div className="p-3 rounded-lg bg-rose-50 border border-rose-200 text-rose-800 text-xs">{error}</div>
      )}

      <div className="bg-white border border-[#C5C4B1] alloy-card p-6 space-y-5 text-xs">
        <div className="space-y-1">
          <h2 className="text-base font-semibold text-[#191919]">
            What verification reports contain
          </h2>
          <p className="text-slate-600">
            Reports summarize persisted financial claims, linked supporting files (with integrity checksums), evaluation confidence, and timestamps. Reports can only be generated from persisted proofs in your database.
          </p>
        </div>

        {loading ? (
          <div className="text-slate-600">Loading saved proofs for {workspaceSubject}…</div>
        ) : proofs.length === 0 ? (
          <div className="p-4 rounded-xl bg-[#F5F5F3] border border-[#C5C4B1] space-y-3">
            <div className="font-semibold text-[#191919]">
              No persisted proofs found for "{workspaceSubject}" yet.
            </div>
            <p className="text-slate-600">
              Switch to another project with saved proofs (such as in the sidebar dropdown), or create and evaluate a real proof inside the Engineering Workspace.
            </p>
            <button
              type="button"
              onClick={() => onNavigateEngineering('verification')}
              className="alloy-btn alloy-btn-pink !py-2 !px-4 !text-[11px]"
            >
              <FileCheck2 className="w-3.5 h-3.5" /> Open Proof Builder -&gt;
            </button>
          </div>
        ) : (
          <div className="space-y-4">
            <div>
              <label className="block font-medium text-[#191919] mb-1">
                Step 1: Select Saved Proof ({proofs.length} available)
              </label>
              <select
                value={selectedId}
                onChange={(e) => {
                  setSelectedId(e.target.value)
                  setReportText('')
                }}
                className="alloy-input font-mono-tabular"
              >
                {proofs.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.id} · status: {p.status} · confidence: {Number(p.overall_confidence).toFixed(2)}
                  </option>
                ))}
              </select>
            </div>

            {selectedProof && (
              <div className="p-3.5 rounded-lg bg-[#F5F5F3] border border-[#C5C4B1] flex flex-wrap items-center justify-between gap-2">
                <div>
                  <span className="font-mono-tabular font-bold">{selectedProof.id.slice(0, 12)}...</span>{' '}
                  · Confidence: <strong>{Number(selectedProof.overall_confidence).toFixed(2)}</strong>
                </div>
                <StatusBadge value={selectedProof.status} />
              </div>
            )}

            <div className="space-y-2">
              <div className="font-medium text-[#191919]">
                Step 2: Choose Report Format
              </div>
              <div className="flex flex-wrap gap-2">
                {(['markdown', 'json', 'csv'] as const).map((fmt) => (
                  <button
                    key={fmt}
                    type="button"
                    disabled={busy}
                    onClick={() => void generateReport(fmt)}
                    className="alloy-btn alloy-btn-filled !py-2 !px-4 !text-[11px]"
                  >
                    {busy && reportFormat === fmt ? 'Generating...' : `Generate ${fmt.toUpperCase()} Report`}
                  </button>
                ))}
              </div>
            </div>

            {reportText && (
              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <span className="font-semibold text-[#191919]">Generated {reportFormat.toUpperCase()} Report</span>
                  <button
                    type="button"
                    onClick={downloadReport}
                    className="inline-flex items-center gap-1.5 px-3 py-1 rounded border border-[#C5C4B1] bg-[#F5F5F3] hover:border-[#191919] cursor-pointer"
                  >
                    <Download className="w-3.5 h-3.5" /> Download File
                  </button>
                </div>
                <pre className="p-4 rounded-lg bg-[#F5F5F3] border border-[#C5C4B1] overflow-x-auto max-h-72 text-[11px] font-mono-tabular">
                  {reportText}
                </pre>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  )
}
