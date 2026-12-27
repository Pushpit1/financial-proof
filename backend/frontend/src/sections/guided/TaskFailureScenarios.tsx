import { useState } from 'react'
import { ArrowLeft, ChevronDown, ChevronUp, Code2, Play } from 'lucide-react'
import { shrinkCounterexample } from '../../api/counterexamples'
import { createSimulation, executeAttack } from '../../api/simulations'
import { ActionableOutcomeCard } from '../../components/ActionableOutcomeCard'
import type { Counterexample } from '../../types/counterexample'
import type { AdversarialSimulation, Simulation } from '../../types/simulation'

interface ScenarioOption {
  id: string
  attackType: string
  title: string
  whatItTests: string
  whyItMatters: string
  targetSequence: number
}

const SCENARIOS: ScenarioOption[] = [
  {
    id: 'dup_cap',
    attackType: 'duplicate',
    title: 'Duplicate payment capture',
    whatItTests: 'Sends the capture event twice on the same payment.',
    whyItMatters: 'Prevents charging a customer twice when webhooks or buttons retry.',
    targetSequence: 1,
  },
  {
    id: 'ooo',
    attackType: 'out_of_order',
    title: 'Unexpected payment sequence (Out-of-order)',
    whatItTests: 'Delivers refund/capture steps before authorization finishes.',
    whyItMatters: 'Ensures payments cannot be refunded or settled in the wrong order.',
    targetSequence: 1,
  },
  {
    id: 'retry',
    attackType: 'retry',
    title: 'Automatic network retry storm',
    whatItTests: 'Repeats the same request across flaky connections.',
    whyItMatters: 'Verifies idempotency protects balances during network drops.',
    targetSequence: 1,
  },
  {
    id: 'stale',
    attackType: 'stale_worker',
    title: 'Outdated server state (Stale worker)',
    whatItTests: 'An older server process tries to replay an earlier step.',
    whyItMatters: 'Stops race conditions between background workers.',
    targetSequence: 1,
  },
  {
    id: 'crash',
    attackType: 'worker_crash',
    title: 'Server crash mid-payment',
    whatItTests: 'Simulates a worker crashing right after processing a payment step.',
    whyItMatters: 'Checks whether recovery leaves balances consistent.',
    targetSequence: 1,
  },
]

interface TaskFailureScenariosProps {
  onBack: () => void
  onOpenTask: (task: 'risk' | 'report') => void
  onOpenUnderTheHood?: () => void
}

export function TaskFailureScenarios({
  onBack,
  onOpenTask,
  onOpenUnderTheHood,
}: TaskFailureScenariosProps) {
  const [step, setStep] = useState<'choose' | 'configure' | 'result'>('choose')
  const [selected, setSelected] = useState<ScenarioOption>(SCENARIOS[0])
  const [amountDisplay, setAmountDisplay] = useState('500.00')
  const [currency, setCurrency] = useState('INR')

  const [sim, setSim] = useState<Simulation | null>(null)
  const [adv, setAdv] = useState<AdversarialSimulation | null>(null)
  const [counterexample, setCounterexample] = useState<Counterexample | null>(null)
  const [showTech, setShowTech] = useState(false)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')

  const runScenario = async () => {
    const amt = parseFloat(amountDisplay)
    if (Number.isNaN(amt) || amt <= 0) {
      setError('Enter a valid positive payment amount (for example, 500.00).')
      return
    }
    setBusy(true)
    setError('')
    setCounterexample(null)
    try {
      const base = Date.now()
      const created = await createSimulation({
        seed: 42,
        amount_minor: Math.round(amt * 100),
        currency,
        events: [
          { event: 'authorize', occurred_at: new Date(base).toISOString() },
          { event: 'capture', occurred_at: new Date(base + 1000).toISOString() },
          { event: 'refund', occurred_at: new Date(base + 2000).toISOString() },
        ],
      })
      setSim(created)

      const attackReq = {
        attack_type: selected.attackType,
        target_sequence: selected.targetSequence,
        retry_count: 1,
        ...(selected.attackType === 'out_of_order' ? { source_sequence: 2 } : {}),
        ...(selected.attackType === 'stale_worker'
          ? { worker_sequence: 1, incoming_sequence: 0 }
          : {}),
      }

      let failedFlag = false
      try {
        const res = await executeAttack(created.id, attackReq)
        setAdv(res)
        failedFlag = Boolean(res.failure)
      } catch (err) {
        const msg = err instanceof Error ? err.message : 'Failure scenario rejected.'
        if (msg.includes('Cannot apply') || msg.includes('already')) {
          failedFlag = true
          setAdv({
            simulation_id: created.id,
            attack_count: 1,
            applied_components: [selected.attackType],
            outcomes: [
              {
                component_type: selected.attackType,
                target_sequence: selected.targetSequence,
                status: 'applied',
              },
            ],
            baseline: created.result,
            adversarial: null,
            adversarial_status: 'failed',
            failure: {
              failure_type: 'InvalidPaymentTransition',
              message: msg,
            },
          })
        } else {
          throw err
        }
      }

      if (failedFlag) {
        try {
          const ce = await shrinkCounterexample(created.id, attackReq)
          setCounterexample(ce)
        } catch {
          // Counterexample only returned when backend shrinker succeeds
        }
      }
      setStep('result')
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Scenario execution failed.')
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className="space-y-6">
      <div className="pb-4 border-b border-[#C5C4B1] flex flex-wrap items-center justify-between gap-3">
        <div>
          <span className="t-pill bg-white border border-[#C5C4B1]">TASK C // TEST FAILURE SCENARIOS</span>
          <h1 className="text-2xl sm:text-3xl font-medium text-[#191919] mt-1.5">
            Test payment failure scenarios
          </h1>
          <p className="text-sm text-[#191919]/75 mt-1">
            See how a real payment workflow behaves when webhooks arrive twice, out of order, or after a crash.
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

      {step === 'choose' && (
        <div className="bg-white border border-[#C5C4B1] alloy-card p-6 space-y-5 text-xs">
          <div className="space-y-1">
            <h2 className="text-lg font-medium text-[#191919]">Step 1: Choose a failure scenario to test</h2>
            <p className="text-sm text-[#191919]/75">
              Each scenario simulates a normal payment (authorize -&gt; capture -&gt; refund) and injects one realistic glitch.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            {SCENARIOS.map((sc) => {
              const on = sc.id === selected.id
              return (
                <button
                  key={sc.id}
                  type="button"
                  onClick={() => setSelected(sc)}
                  className={`text-left p-4 rounded-xl border cursor-pointer transition ${
                    on
                      ? 'bg-[#191919] text-white border-[#191919]'
                      : 'bg-[#F5F5F3] text-[#191919] border-[#C5C4B1] hover:border-[#191919]'
                  }`}
                >
                  <div className="font-semibold text-sm">{sc.title}</div>
                  <div className={`mt-1 ${on ? 'text-white/80' : 'text-slate-600'}`}>
                    <strong>Tests:</strong> {sc.whatItTests}
                  </div>
                  <div className={`mt-1 ${on ? 'text-[#FF6170]' : 'text-slate-600'}`}>
                    <strong>Why it matters:</strong> {sc.whyItMatters}
                  </div>
                </button>
              )
            })}
          </div>

          <button
            type="button"
            onClick={() => setStep('configure')}
            className="alloy-btn alloy-btn-pink"
          >
            Continue With "{selected.title}" -&gt;
          </button>
        </div>
      )}

      {step === 'configure' && (
        <div className="bg-white border border-[#C5C4B1] alloy-card p-6 space-y-4 text-xs">
          <div className="font-mono-tabular font-bold text-[#191919] pb-2.5 border-b border-slate-200">
            STEP 2: SET SAMPLE PAYMENT AMOUNT
          </div>
          <p className="text-slate-700">
            Selected scenario: <strong>{selected.title}</strong> — {selected.whatItTests}
          </p>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 max-w-md">
            <div>
              <label className="block font-medium text-[#191919] mb-1">Payment Amount</label>
              <input
                type="text"
                value={amountDisplay}
                onChange={(e) => setAmountDisplay(e.target.value)}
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

          {busy && (
            <div className="p-3 rounded-lg bg-[#EBEBE6] border border-[#C5C4B1]">
              Running baseline payment flow, injecting "{selected.title}", and checking for minimal failure steps…
            </div>
          )}

          <div className="flex justify-between pt-2">
            <button
              type="button"
              onClick={() => setStep('choose')}
              className="px-3.5 py-2 rounded border border-[#C5C4B1] bg-white cursor-pointer"
            >
              Back
            </button>
            <button
              type="button"
              disabled={busy}
              onClick={() => void runScenario()}
              className="alloy-btn alloy-btn-pink !py-2.5 !px-5"
            >
              <Play className="w-3.5 h-3.5" />
              {busy ? 'Running Simulation...' : 'Run Scenario Now ->'}
            </button>
          </div>
        </div>
      )}

      {step === 'result' && adv && sim && (
        <div className="space-y-4">
          <ActionableOutcomeCard
            title={`Scenario Outcome: ${selected.title}`}
            status={adv.failure ? 'failed' : 'passed'}
            whatHappened={
              adv.failure
                ? `Payment safety rule caught an invalid transition: ${adv.failure.message}`
                : 'The simulated payment flow handled this condition cleanly without breaking state rules.'
            }
            whyItHappened={
              adv.failure
                ? `${selected.title} caused ${adv.failure.failure_type} on a ${amountDisplay} ${currency} payment.`
                : selected.whyItMatters
            }
            financialImpact={
              adv.failure
                ? `Potential Exposure if unguarded: ${amountDisplay} ${currency}`
                : `0.00 ${currency} unguarded exposure`
            }
            advisoryNote={
              counterexample
                ? `Minimal Reproducible Sequence (${counterexample.original_event_count} -> ${counterexample.minimized_event_count} steps): ${counterexample.events.map((e) => e.event).join(' -> ')}`
                : 'No counterexample trace needed.'
            }
            nextStepLabel="Investigate Financial Risks ->"
            onNextStep={() => onOpenTask('risk')}
          />

          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() => setStep('choose')}
              className="px-3.5 py-2 rounded border border-[#C5C4B1] bg-white text-xs font-medium cursor-pointer"
            >
              Test Another Scenario
            </button>
          </div>

          <div className="bg-white border border-[#C5C4B1] rounded-xl overflow-hidden">
            <button
              type="button"
              onClick={() => setShowTech((v) => !v)}
              className="w-full px-4 py-2.5 flex items-center justify-between text-xs font-mono-tabular font-semibold hover:bg-[#F5F5F3] cursor-pointer"
            >
              <span>TECHNICAL TRACE &amp; BACKEND RESPONSE</span>
              {showTech ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
            </button>
            {showTech && (
              <pre className="p-4 border-t border-[#C5C4B1] bg-[#F5F5F3] text-[11px] font-mono-tabular overflow-x-auto">
                {JSON.stringify({ simulation: sim.result, adversarial: adv, counterexample }, null, 2)}
              </pre>
            )}
          </div>
        </div>
      )}
    </div>
  )
}
