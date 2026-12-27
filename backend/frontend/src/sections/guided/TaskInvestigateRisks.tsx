import { useState } from 'react'
import { ArrowLeft, Bot, Code2, Play, ShieldCheck, TriangleAlert } from 'lucide-react'
import {
  platformApi,
  type BlastRadiusResult,
  type GuardianEvaluateResponse,
  type InvestigationResponse,
} from '../../api/platform'
import { StatusBadge } from '../../components/StatusBadge'

interface TaskInvestigateRisksProps {
  onBack: () => void
  onOpenTask: (task: 'report') => void
  onOpenUnderTheHood?: () => void
}

export function TaskInvestigateRisks({
  onBack,
  onOpenTask,
  onOpenUnderTheHood,
}: TaskInvestigateRisksProps) {
  const [step, setStep] = useState<'input' | 'result'>('input')
  const [paymentAmount, setPaymentAmount] = useState('500.00')
  const [refundAmount, setRefundAmount] = useState('700.00')
  const [currency, setCurrency] = useState('INR')
  const [issueSummary, setIssueSummary] = useState(
    'Requested refund of 700.00 exceeds captured payment of 500.00 due to a duplicate retry.',
  )
  const [duplicate, setDuplicate] = useState(false)

  const [blast, setBlast] = useState<BlastRadiusResult | null>(null)
  const [guardian, setGuardian] = useState<GuardianEvaluateResponse | null>(null)
  const [aiNote, setAiNote] = useState<InvestigationResponse | null>(null)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')

  const runInvestigation = async () => {
    const pay = parseFloat(paymentAmount)
    const ref = parseFloat(refundAmount)
    if (Number.isNaN(pay) || Number.isNaN(ref) || pay <= 0 || ref < 0) {
      setError('Enter valid positive amounts.')
      return
    }
    setBusy(true)
    setError('')
    try {
      const [br, gd, inv] = await Promise.all([
        platformApi.analyzeBlastRadius({
          source_text: 'Refund cannot exceed original payment.',
          payment_amount: pay.toFixed(2),
          refund_amount: ref.toFixed(2),
          currency,
          persist: false,
        }),
        platformApi.evaluateGuardian({
          operation: 'refund',
          actor_id: 'guided-risk-check',
          amount_minor: Math.round(ref * 100),
          payment_amount_minor: Math.round(pay * 100),
          currency,
          actor_authorized: true,
          operation_authorized: true,
          duplicate_detected: duplicate,
          state_transition_valid: true,
          requires_manual_review: false,
          persist_audit: false,
        }),
        platformApi.runInvestigation({ violation_summary: issueSummary.trim() }),
      ])
      setBlast(br)
      setGuardian(gd)
      setAiNote(inv)
      setStep('result')
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Risk investigation failed.')
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className="space-y-6">
      <div className="pb-4 border-b border-[#C5C4B1] flex flex-wrap items-center justify-between gap-3">
        <div>
          <span className="t-pill bg-white border border-[#C5C4B1]">TASK D // INVESTIGATE FINANCIAL RISKS</span>
          <h1 className="text-2xl sm:text-3xl font-medium text-[#191919] mt-1.5">
            Investigate financial risks
          </h1>
          <p className="text-sm text-[#191919]/75 mt-1">
            See verified money at risk, live safeguard enforcement, and AI-assisted diagnostic hints side-by-side.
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

      {/* Guardian Decision Legend */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
        <div className="p-3 rounded-lg bg-white border border-[#C5C4B1]">
          <span className="font-mono-tabular font-bold text-emerald-700">ALLOW</span>
          <p className="text-[#191919]/75 mt-0.5">All deterministic checks passed. Safe to process payout.</p>
        </div>
        <div className="p-3 rounded-lg bg-white border border-[#C5C4B1]">
          <span className="font-mono-tabular font-bold text-[#FF6170]">BLOCK</span>
          <p className="text-[#191919]/75 mt-0.5">Hard rule violated (over-refund, duplicate, or unauthorized). Stopped automatically.</p>
        </div>
        <div className="p-3 rounded-lg bg-white border border-[#C5C4B1]">
          <span className="font-mono-tabular font-bold text-amber-700">REVIEW</span>
          <p className="text-[#191919]/75 mt-0.5">Edge case or manual-review flag triggered. Requires human sign-off.</p>
        </div>
      </div>

      {error && (
        <div className="p-3 rounded-lg bg-rose-50 border border-rose-200 text-rose-800 text-xs">{error}</div>
      )}

      {step === 'input' && (
        <div className="bg-white border border-[#C5C4B1] alloy-card p-6 space-y-4 text-xs">
          <div className="space-y-1">
            <h2 className="text-base font-semibold text-[#191919]">Describe the financial situation</h2>
            <p className="text-slate-600">
              Verified math calculates exposure and payout blocking; AI only reads the summary to suggest next steps (never overrides rules).
            </p>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div>
              <label className="block font-medium mb-1">Original Payment</label>
              <input value={paymentAmount} onChange={(e) => setPaymentAmount(e.target.value)} className="alloy-input font-mono-tabular" />
            </div>
            <div>
              <label className="block font-medium mb-1">Requested Refund</label>
              <input value={refundAmount} onChange={(e) => setRefundAmount(e.target.value)} className="alloy-input font-mono-tabular" />
            </div>
            <div>
              <label className="block font-medium mb-1">Currency</label>
              <select value={currency} onChange={(e) => setCurrency(e.target.value)} className="alloy-input font-mono-tabular">
                <option value="INR">INR (₹)</option>
                <option value="USD">USD ($)</option>
                <option value="EUR">EUR (€)</option>
              </select>
            </div>
          </div>
          <div>
            <label className="block font-medium mb-1">Issue Summary for AI Diagnostic Helper</label>
            <textarea rows={3} value={issueSummary} onChange={(e) => setIssueSummary(e.target.value)} className="alloy-input" />
          </div>
          <label className="inline-flex items-center gap-2 cursor-pointer">
            <input type="checkbox" checked={duplicate} onChange={(e) => setDuplicate(e.target.checked)} className="accent-[#FF6170]" />
            Duplicate transaction flag
          </label>
          <div>
            <button type="button" disabled={busy} onClick={() => void runInvestigation()} className="alloy-btn alloy-btn-pink">
              <Play className="w-3.5 h-3.5" />
              {busy ? 'Investigating...' : 'Run Risk Investigation ->'}
            </button>
          </div>
        </div>
      )}

      {step === 'result' && blast && guardian && aiNote && (
        <div className="space-y-4 text-xs">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            {/* 1. Deterministic Verification */}
            <div className="bg-white border border-[#C5C4B1] alloy-card p-5 space-y-2">
              <div className="flex items-center justify-between">
                <span className="inline-flex items-center gap-1.5 font-bold text-[#191919]">
                  <TriangleAlert className="w-4 h-4 text-[#FF6170]" />
                  1. VERIFIED EXPOSURE MATH
                </span>
                <StatusBadge value={blast.passed ? 'passed' : 'failed'} />
              </div>
              <div className="text-lg font-bold font-mono-tabular">
                {blast.total_direct_loss} {blast.currency}
              </div>
              <p className="text-slate-600">
                {blast.exposures[0]?.explanation || 'Amount obeys rule.'}
              </p>
            </div>

            {/* 2. Guardian Decision */}
            <div className="bg-white border border-[#C5C4B1] alloy-card p-5 space-y-2">
              <div className="flex items-center justify-between">
                <span className="inline-flex items-center gap-1.5 font-bold text-[#191919]">
                  <ShieldCheck className="w-4 h-4 text-[#FF6170]" />
                  2. SAFEGUARD DECISION
                </span>
                <StatusBadge value={guardian.decision} />
              </div>
              <div className="text-lg font-bold uppercase">{guardian.decision}</div>
              <p className="text-slate-600">{guardian.reason}</p>
            </div>

            {/* 3. AI Advisory */}
            <div className="bg-[#191919] text-[#EBEBE6] alloy-card p-5 space-y-2">
              <div className="flex items-center justify-between">
                <span className="inline-flex items-center gap-1.5 font-bold">
                  <Bot className="w-4 h-4 text-[#FF6170]" />
                  3. AI SUGGESTIONS
                </span>
                <span className="t-pill !bg-[#E6CA5A] !text-[#191919] !text-[10px]">
                  ADVISORY ONLY
                </span>
              </div>
              <p className="text-white/85">{aiNote.summary}</p>
              <ul className="list-disc pl-4 space-y-1 text-white/75">
                {aiNote.recommended_actions.map((a, i) => (
                  <li key={i}>{a}</li>
                ))}
              </ul>
            </div>
          </div>

          <div className="flex flex-wrap gap-2">
            <button type="button" onClick={() => setStep('input')} className="px-3.5 py-2 rounded border border-[#C5C4B1] bg-white cursor-pointer">
              Check Another Case
            </button>
            <button type="button" onClick={() => onOpenTask('report')} className="alloy-btn alloy-btn-filled !py-2 !px-4 !text-[11px]">
              Generate Verification Report -&gt;
            </button>
          </div>
        </div>
      )}
    </div>
  )
}
