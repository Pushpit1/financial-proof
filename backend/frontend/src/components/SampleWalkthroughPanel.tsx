import { useState } from 'react'
import { ArrowRight, CheckCircle2, Play, ShieldAlert, X } from 'lucide-react'
import { compileContract } from '../api/contracts'
import {
  platformApi,
  type BlastRadiusResult,
  type GuardianEvaluateResponse,
} from '../api/platform'
import type { NavSection } from './AppShell'
import { ActionableOutcomeCard } from './ActionableOutcomeCard'

interface SampleWalkthroughPanelProps {
  open: boolean
  onClose: () => void
  onNavigate: (section: NavSection) => void
}

export function SampleWalkthroughPanel({
  open,
  onClose,
  onNavigate,
}: SampleWalkthroughPanelProps) {
  const [step, setStep] = useState<1 | 2 | 3>(1)
  const [compiledRuleName, setCompiledRuleName] = useState('')
  const [blast, setBlast] = useState<BlastRadiusResult | null>(null)
  const [guardian, setGuardian] = useState<GuardianEvaluateResponse | null>(null)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')

  if (!open) return null

  const runSampleCheck = async () => {
    setBusy(true)
    setError('')
    try {
      const ruleText = 'Refund cannot exceed original payment.'
      const [compRes, blastRes, guardRes] = await Promise.all([
        compileContract({ source_text: ruleText }),
        platformApi.analyzeBlastRadius({
          source_text: ruleText,
          payment_amount: '500.00',
          refund_amount: '700.00',
          currency: 'INR',
          persist: false,
        }),
        platformApi.evaluateGuardian({
          operation: 'refund',
          actor_id: 'sample-walkthrough-demo',
          amount_minor: 70000,
          payment_amount_minor: 50000,
          currency: 'INR',
          actor_authorized: true,
          operation_authorized: true,
          duplicate_detected: false,
          state_transition_valid: true,
          requires_manual_review: false,
          persist_audit: false,
        }),
      ])
      setCompiledRuleName(compRes.contract.name)
      setBlast(blastRes)
      setGuardian(guardRes)
      setStep(2)
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : 'Unable to reach verification backend for the sample run.',
      )
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className="bg-white border-2 border-[#191919] alloy-card p-5 space-y-4 shadow-lg">
      <div className="flex flex-wrap items-start justify-between gap-3 pb-3 border-b border-[#C5C4B1]">
        <div className="space-y-1">
          <div className="flex flex-wrap items-center gap-2">
            <span className="t-pill !bg-[#E6CA5A] !text-[#191919]">
              SAMPLE DEMONSTRATION · NOT REAL CUSTOMER DATA
            </span>
            <span className="t-pill">STEP {step} OF 3</span>
          </div>
          <h2 className="text-lg sm:text-xl font-medium text-[#191919]">
            Guided Sample: Catching a ₹200 Over-Refund Before Money Moves
          </h2>
        </div>
        <button
          type="button"
          onClick={onClose}
          className="p-1.5 rounded-lg border border-[#C5C4B1] hover:border-[#191919] text-[#191919] cursor-pointer"
          aria-label="Close sample walkthrough"
        >
          <X className="w-4 h-4" />
        </button>
      </div>

      {error && (
        <div className="p-3 rounded-lg bg-rose-50 border border-rose-200 text-rose-800 text-xs">
          {error}
        </div>
      )}

      {step === 1 && (
        <div className="space-y-4 text-xs">
          <p className="text-sm text-[#191919]/80 leading-relaxed">
            Try Financial Proof with safe sample numbers (zero database changes). Here is a realistic mistake: a customer paid <strong>₹500.00</strong>, and a retry bug requests a <strong>₹700.00</strong> refund.
          </p>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 font-mono-tabular">
            <div className="p-3 rounded-lg bg-[#F5F5F3] border border-[#C5C4B1]">
              <div className="text-[10px] text-[#191919]/60">ORIGINAL PAYMENT</div>
              <div className="text-base font-bold mt-0.5">₹500.00 INR</div>
            </div>
            <div className="p-3 rounded-lg bg-[#F5F5F3] border border-[#C5C4B1]">
              <div className="text-[10px] text-[#191919]/60">REQUESTED REFUND</div>
              <div className="text-base font-bold mt-0.5 text-[#FF6170]">₹700.00 INR</div>
            </div>
            <div className="p-3 rounded-lg bg-[#191919] text-white">
              <div className="text-[10px] text-white/60">FINANCIAL RULE</div>
              <div className="text-xs font-semibold mt-1">
                Refund cannot exceed original payment.
              </div>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <button
              type="button"
              onClick={() => void runSampleCheck()}
              disabled={busy}
              className="alloy-btn alloy-btn-pink !py-2.5 !px-5"
            >
              <Play className="w-3.5 h-3.5" />
              {busy ? 'Running Sample Check...' : 'Run Sample Check Now ->'}
            </button>
            <button
              type="button"
              onClick={onClose}
              className="text-xs text-[#191919]/65 hover:text-[#191919] underline cursor-pointer"
            >
              Skip sample and explore on my own
            </button>
          </div>
        </div>
      )}

      {step >= 2 && blast && guardian && (
        <div className="space-y-4">
          <ActionableOutcomeCard
            title={`Sample Result · Rule "${compiledRuleName}"`}
            status={guardian.decision}
            whatHappened={`Payment safeguard ${guardian.decision.toUpperCase()}ED the ₹700.00 refund against the ₹500.00 payment (₹200.00 excess detected).`}
            whyItHappened={guardian.reason}
            financialImpact={`₹200.00 over-refund prevented · Max exposure: ₹${blast.total_maximum_exposure} ${blast.currency}`}
            advisoryNote="Recommended Next Step: Block the payout, inspect why ₹700.00 was requested twice, and generate a verification report for audit sign-off."
            nextStepLabel={step === 2 ? 'Step 3: Review Next Actions ->' : undefined}
            onNextStep={() => setStep(3)}
          />

          {step === 3 && (
            <div className="p-4 rounded-xl bg-[#F5F5F3] border border-[#C5C4B1] space-y-3 text-xs">
              <div className="flex items-center gap-2 font-semibold text-[#191919]">
                <CheckCircle2 className="w-4 h-4 text-emerald-700" />
                <span>Sample Completed — Where would you like to go next?</span>
              </div>
              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={() => {
                    onClose()
                    onNavigate('verification')
                  }}
                  className="alloy-btn alloy-btn-filled !py-2 !px-4 !text-[11px]"
                >
                  Generate Verification Report <ArrowRight className="w-3.5 h-3.5" />
                </button>
                <button
                  type="button"
                  onClick={() => {
                    onClose()
                    onNavigate('documents')
                  }}
                  className="alloy-btn alloy-btn-outline !py-2 !px-4 !text-[11px] bg-white"
                >
                  Upload My Own CSV Records
                </button>
                <button
                  type="button"
                  onClick={() => {
                    onClose()
                    onNavigate('simulations')
                  }}
                  className="alloy-btn alloy-btn-outline !py-2 !px-4 !text-[11px] bg-white"
                >
                  <ShieldAlert className="w-3.5 h-3.5" /> Test Payment Failures
                </button>
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  )
}
