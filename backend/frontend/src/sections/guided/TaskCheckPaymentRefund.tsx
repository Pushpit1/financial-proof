import { useState } from 'react'
import { ArrowLeft, ChevronDown, ChevronUp, Code2, Play, ShieldCheck } from 'lucide-react'
import { compileContract } from '../../api/contracts'
import {
  platformApi,
  type BlastRadiusResult,
  type GuardianEvaluateResponse,
} from '../../api/platform'
import { ActionableOutcomeCard } from '../../components/ActionableOutcomeCard'

interface TaskCheckPaymentRefundProps {
  onBack: () => void
  onOpenTask: (task: 'risk' | 'report') => void
  onOpenUnderTheHood?: () => void
}

export function TaskCheckPaymentRefund({
  onBack,
  onOpenTask,
  onOpenUnderTheHood,
}: TaskCheckPaymentRefundProps) {
  const [step, setStep] = useState<'intro' | 'input' | 'result'>('intro')
  const [ruleText, setRuleText] = useState('Refund cannot exceed original payment.')
  const [paymentAmount, setPaymentAmount] = useState('500.00')
  const [refundAmount, setRefundAmount] = useState('700.00')
  const [currency, setCurrency] = useState('INR')
  const [duplicateAttempt, setDuplicateAttempt] = useState(false)

  const [ruleName, setRuleName] = useState('')
  const [blast, setBlast] = useState<BlastRadiusResult | null>(null)
  const [guardian, setGuardian] = useState<GuardianEvaluateResponse | null>(null)
  const [showTech, setShowTech] = useState(false)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')

  const runVerification = async () => {
    const payNum = parseFloat(paymentAmount)
    const refNum = parseFloat(refundAmount)
    if (!ruleText.trim() || Number.isNaN(payNum) || Number.isNaN(refNum) || payNum <= 0 || refNum < 0) {
      setError('Enter a valid rule, a positive original payment amount, and a non-negative refund amount.')
      return
    }
    setBusy(true)
    setError('')
    try {
      const [compRes, blastRes, guardRes] = await Promise.all([
        compileContract({ source_text: ruleText.trim() }),
        platformApi.analyzeBlastRadius({
          source_text: ruleText.trim(),
          payment_amount: payNum.toFixed(2),
          refund_amount: refNum.toFixed(2),
          currency,
          persist: false,
        }),
        platformApi.evaluateGuardian({
          operation: 'refund',
          actor_id: 'guided-payment-check',
          amount_minor: Math.round(refNum * 100),
          payment_amount_minor: Math.round(payNum * 100),
          currency,
          actor_authorized: true,
          operation_authorized: true,
          duplicate_detected: duplicateAttempt,
          state_transition_valid: true,
          requires_manual_review: false,
          persist_audit: false,
        }),
      ])
      setRuleName(compRes.contract.name)
      setBlast(blastRes)
      setGuardian(guardRes)
      setStep('result')
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Verification check failed.')
    } finally {
      setBusy(false)
    }
  }

  const excessAmount = Math.max(0, (parseFloat(refundAmount) || 0) - (parseFloat(paymentAmount) || 0))

  return (
    <div className="space-y-6">
      <div className="pb-4 border-b border-[#C5C4B1] flex flex-wrap items-center justify-between gap-3">
        <div>
          <span className="t-pill bg-white border border-[#C5C4B1]">TASK A // CHECK PAYMENT OR REFUND</span>
          <h1 className="text-2xl sm:text-3xl font-medium text-[#191919] mt-1.5">
            Check my payment or refund
          </h1>
          <p className="text-sm text-[#191919]/75 mt-1">
            Verify whether a requested refund or payment obeys your financial rule before any money moves.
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

      {step === 'intro' && (
        <div className="bg-white border border-[#C5C4B1] alloy-card p-6 space-y-5 text-sm">
          <div className="space-y-2">
            <h2 className="text-lg font-medium text-[#191919]">Why use this check?</h2>
            <p className="text-[#191919]/80 leading-relaxed">
              Bugs or duplicate clicks often cause refunds to exceed the original customer payment. This workflow checks your policy rule on the backend and tells you immediately whether the payout is safe or should be blocked.
            </p>
          </div>
          <div className="p-4 rounded-xl bg-[#F5F5F3] border border-[#C5C4B1] text-xs space-y-1.5">
            <div className="font-semibold text-[#191919]">Example Scenario (Pre-filled for you):</div>
            <div>Original Payment: <strong>₹500.00 INR</strong></div>
            <div>Requested Refund: <strong>₹700.00 INR</strong></div>
            <div>Financial Rule: <strong>Refund cannot exceed original payment.</strong></div>
          </div>
          <button
            type="button"
            onClick={() => setStep('input')}
            className="alloy-btn alloy-btn-pink"
          >
            Start Payment Check -&gt;
          </button>
        </div>
      )}

      {step === 'input' && (
        <div className="bg-white border border-[#C5C4B1] alloy-card p-6 space-y-4 text-xs">
          <div className="font-mono-tabular font-bold text-[#191919] pb-2.5 border-b border-slate-200">
            ENTER PAYMENT DETAILS &amp; RULE
          </div>
          <div>
            <label className="block font-medium text-[#191919] mb-1">
              Financial Rule (Required)
            </label>
            <input
              type="text"
              value={ruleText}
              onChange={(e) => setRuleText(e.target.value)}
              placeholder="e.g. Refund cannot exceed original payment."
              className="alloy-input"
            />
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div>
              <label className="block font-medium text-[#191919] mb-1">Original Payment (Required)</label>
              <input
                type="text"
                value={paymentAmount}
                onChange={(e) => setPaymentAmount(e.target.value)}
                placeholder="500.00"
                className="alloy-input font-mono-tabular"
              />
            </div>
            <div>
              <label className="block font-medium text-[#191919] mb-1">Requested Refund (Required)</label>
              <input
                type="text"
                value={refundAmount}
                onChange={(e) => setRefundAmount(e.target.value)}
                placeholder="700.00"
                className="alloy-input font-mono-tabular"
              />
            </div>
            <div>
              <label className="block font-medium text-[#191919] mb-1">Currency</label>
              <select
                value={currency}
                onChange={(e) => setCurrency(e.target.value)}
                className="alloy-input font-mono-tabular"
              >
                <option value="INR">INR (₹)</option>
                <option value="USD">USD ($)</option>
                <option value="EUR">EUR (€)</option>
              </select>
            </div>
          </div>

          <label className="inline-flex items-center gap-2 cursor-pointer">
            <input
              type="checkbox"
              checked={duplicateAttempt}
              onChange={(e) => setDuplicateAttempt(e.target.checked)}
              className="accent-[#FF6170]"
            />
            Simulate duplicate refund request (same request sent twice)
          </label>

          {busy && (
            <div className="p-3 rounded-lg bg-[#EBEBE6] border border-[#C5C4B1]">
              Validating rule, calculating exact exposure, and checking payout safeguard…
            </div>
          )}

          <div className="flex justify-between pt-2">
            <button
              type="button"
              onClick={() => setStep('intro')}
              className="px-3.5 py-2 rounded border border-[#C5C4B1] bg-white cursor-pointer"
            >
              Back
            </button>
            <button
              type="button"
              disabled={busy}
              onClick={() => void runVerification()}
              className="alloy-btn alloy-btn-pink !py-2.5 !px-5"
            >
              <Play className="w-3.5 h-3.5" />
              {busy ? 'Checking...' : 'Check Payment Now ->'}
            </button>
          </div>
        </div>
      )}

      {step === 'result' && blast && guardian && (
        <div className="space-y-4">
          <ActionableOutcomeCard
            title={guardian.decision === 'allow' ? 'Payment Check Passed (Valid)' : 'Violation Found (Invalid Payout)'}
            status={guardian.decision}
            whatHappened={
              guardian.decision === 'allow'
                ? `Requested refund (${refundAmount} ${currency}) follows "${ruleName}".`
                : `Blocked: Requested refund (${refundAmount} ${currency}) violates "${ruleName}"${excessAmount > 0 ? ` by ${excessAmount.toFixed(2)} ${currency} excess` : ''}.`
            }
            whyItHappened={guardian.reason}
            financialImpact={
              blast.passed
                ? `0.00 ${blast.currency} excess risk`
                : `Excess / Exposure: ${blast.total_direct_loss} ${blast.currency}`
            }
            advisoryNote={
              guardian.decision === 'allow'
                ? 'You can safely proceed or generate an audit report.'
                : 'Recommended Action: Block this refund and inspect why the requested amount exceeded the original payment.'
            }
            nextStepLabel="Generate Verification Report ->"
            onNextStep={() => onOpenTask('report')}
          />

          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() => setStep('input')}
              className="px-3.5 py-2 rounded border border-[#C5C4B1] bg-white text-xs font-medium cursor-pointer"
            >
              Test Another Amount
            </button>
            <button
              type="button"
              onClick={() => onOpenTask('risk')}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded bg-[#191919] text-white text-xs font-medium cursor-pointer"
            >
              <ShieldCheck className="w-3.5 h-3.5 text-[#FF6170]" /> Run Deeper AI Risk Investigation
            </button>
          </div>

          <div className="bg-white border border-[#C5C4B1] rounded-xl overflow-hidden">
            <button
              type="button"
              onClick={() => setShowTech((v) => !v)}
              className="w-full px-4 py-2.5 flex items-center justify-between text-xs font-mono-tabular font-semibold hover:bg-[#F5F5F3] cursor-pointer"
            >
              <span>TECHNICAL DETAILS (RULE ENGINE &amp; GUARDIAN RESPONSE)</span>
              {showTech ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
            </button>
            {showTech && (
              <pre className="p-4 border-t border-[#C5C4B1] bg-[#F5F5F3] text-[11px] font-mono-tabular overflow-x-auto">
                {JSON.stringify({ compiled_rule: ruleName, blast_radius: blast, guardian }, null, 2)}
              </pre>
            )}
          </div>
        </div>
      )}
    </div>
  )
}
