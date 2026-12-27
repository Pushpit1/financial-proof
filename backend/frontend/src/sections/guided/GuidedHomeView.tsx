import { ArrowRight, Code2, FileCheck2, Flame, FlaskConical, GitCompare, ShieldCheck } from 'lucide-react'
import type { NavSection } from '../../components/AppShell'
import type { UnderTheHoodFeatureId } from '../../types/ux'
import { TaskCheckPaymentRefund } from './TaskCheckPaymentRefund'
import { RecordComparisonWorkflow } from './RecordComparisonWorkflow'
import { TaskFailureScenarios } from './TaskFailureScenarios'
import { TaskInvestigateRisks } from './TaskInvestigateRisks'
import { TaskGenerateReport } from './TaskGenerateReport'

export type GuidedTaskId = 'home' | 'payment' | 'compare' | 'failures' | 'risk' | 'report'

interface GuidedHomeViewProps {
  activeTask: GuidedTaskId
  onSelectTask: (task: GuidedTaskId) => void
  workspaceSubject: string
  onSwitchToEngineering: (section?: NavSection) => void
  onOpenUnderTheHood: (feature: UnderTheHoodFeatureId) => void
}

const TASKS: Array<{
  id: Exclude<GuidedTaskId, 'home'>
  code: string
  title: string
  problemSolved: string
  whatYouNeed: string
  outcome: string
  cta: string
  icon: React.ComponentType<{ className?: string }>
}> = [
  {
    id: 'payment',
    code: 'TASK A',
    title: 'Check my payment or refund',
    problemSolved: 'Stop over-refunds and duplicate payouts before money leaves.',
    whatYouNeed: 'Original payment amount, requested refund, and rule (or use our ₹500 -> ₹700 example).',
    outcome: 'Valid / Invalid verdict, excess amount, and recommended next step.',
    cta: 'Start Payment Check ->',
    icon: ShieldCheck,
  },
  {
    id: 'compare',
    code: 'TASK B',
    title: 'Compare my payment records',
    problemSolved: 'Find missing payouts, amount differences, and status mismatches between books and gateway.',
    whatYouNeed: 'Internal CSV/JSON records + provider settlement CSV/JSON (examples included).',
    outcome: 'Matched count, exact discrepancies in plain language, and CSV export.',
    cta: 'Compare Records ->',
    icon: GitCompare,
  },
  {
    id: 'failures',
    code: 'TASK C',
    title: 'Test payment failure scenarios',
    problemSolved: 'Verify whether duplicate webhooks, retries, or crashes break your payment flow.',
    whatYouNeed: 'Pick a real-world glitch scenario and set a sample payment amount.',
    outcome: 'Clear explanation of whether the flow stayed safe or failed.',
    cta: 'Test Failure Scenario ->',
    icon: FlaskConical,
  },
  {
    id: 'risk',
    code: 'TASK D',
    title: 'Investigate financial risks',
    problemSolved: 'Measure money at risk, check payout safeguards, and get advisory AI suggestions.',
    whatYouNeed: 'Payment/refund amounts and a brief summary of the issue.',
    outcome: 'Verified exposure math separated from safeguard decision and advisory AI.',
    cta: 'Investigate Risks ->',
    icon: Flame,
  },
  {
    id: 'report',
    code: 'TASK E',
    title: 'Generate a verification report',
    problemSolved: 'Export proof of verified financial records for compliance or team review.',
    whatYouNeed: 'An existing saved proof under your active project.',
    outcome: 'Downloadable Markdown, JSON, or CSV verification report.',
    cta: 'Generate Report ->',
    icon: FileCheck2,
  },
]

export function GuidedHomeView({
  activeTask,
  onSelectTask,
  workspaceSubject,
  onSwitchToEngineering,
  onOpenUnderTheHood,
}: GuidedHomeViewProps) {
  if (activeTask === 'payment') {
    return (
      <TaskCheckPaymentRefund
        onBack={() => onSelectTask('home')}
        onOpenTask={(t) => onSelectTask(t)}
        onOpenUnderTheHood={() => onOpenUnderTheHood('payment')}
      />
    )
  }

  if (activeTask === 'compare') {
    return (
      <RecordComparisonWorkflow
        onOpenTask={(t) => onSelectTask(t)}
        onNavigate={(sec) => onSwitchToEngineering(sec)}
        onOpenUnderTheHood={() => onOpenUnderTheHood('compare')}
      />
    )
  }

  if (activeTask === 'failures') {
    return (
      <TaskFailureScenarios
        onBack={() => onSelectTask('home')}
        onOpenTask={(t) => onSelectTask(t)}
        onOpenUnderTheHood={() => onOpenUnderTheHood('failures')}
      />
    )
  }

  if (activeTask === 'risk') {
    return (
      <TaskInvestigateRisks
        onBack={() => onSelectTask('home')}
        onOpenTask={(t) => onSelectTask(t)}
        onOpenUnderTheHood={() => onOpenUnderTheHood('risk')}
      />
    )
  }

  if (activeTask === 'report') {
    return (
      <TaskGenerateReport
        workspaceSubject={workspaceSubject}
        onBack={() => onSelectTask('home')}
        onNavigateEngineering={(sec) => onSwitchToEngineering(sec)}
        onOpenUnderTheHood={() => onOpenUnderTheHood('report')}
      />
    )
  }

  return (
    <div className="space-y-6">
      {/* Guided Workspace Intro */}
      <div className="pb-5 border-b border-[#C5C4B1] flex flex-wrap items-end justify-between gap-4">
        <div className="space-y-1.5 max-w-3xl">
          <span className="t-pill bg-white border border-[#C5C4B1]">
            <span className="w-1.5 h-1.5 rounded-full bg-[#FF6170]" />
            GUIDED WORKSPACE // START HERE
          </span>
          <h1 className="text-2xl sm:text-3xl font-medium tracking-tight text-[#191919]">
            What would you like to accomplish?
          </h1>
          <p className="text-sm text-[#191919]/75 leading-relaxed">
            Financial Proof checks your payment rules, matches your records against provider exports, tests failure glitches, and creates audit reports—step by step, with no technical background required.
          </p>
        </div>

        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => onOpenUnderTheHood('compare')}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-md border border-[#191919] bg-[#191919] text-white hover:bg-[#2D2D2D] text-xs font-medium cursor-pointer"
          >
            <Code2 className="w-3.5 h-3.5 text-[#FF6170]" />
            Under the Hood
          </button>
          <button
            type="button"
            onClick={() => onSwitchToEngineering('overview')}
            className="px-4 py-2 rounded-md border border-[#C5C4B1] bg-white hover:border-[#191919] text-xs font-medium text-[#191919] cursor-pointer"
          >
            Engineering Workspace -&gt;
          </button>
        </div>
      </div>

      {/* Quick Orientation Strip */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-xs">
        <div className="bg-white border border-[#C5C4B1] alloy-card p-4 space-y-1">
          <div className="font-mono-tabular font-bold uppercase text-[10px] text-[#FF6170]">
            1. Choose a task below
          </div>
          <p className="text-[#191919]/80">
            Pick whether you want to check a refund, compare CSV files, test failures, or export a report.
          </p>
        </div>
        <div className="bg-white border border-[#C5C4B1] alloy-card p-4 space-y-1">
          <div className="font-mono-tabular font-bold uppercase text-[10px] text-[#191919]">
            2. Follow numbered steps
          </div>
          <p className="text-[#191919]/80">
            Every workflow includes realistic example data so you can try it immediately without your own dataset.
          </p>
        </div>
        <div className="bg-white border border-[#C5C4B1] alloy-card p-4 space-y-1">
          <div className="font-mono-tabular font-bold uppercase text-[10px] text-[#191919]">
            3. Get clear answers &amp; next steps
          </div>
          <p className="text-[#191919]/80">
            See plain-English findings, exact amounts at risk, and recommended follow-up actions.
          </p>
        </div>
      </div>

      {/* Tasks A - E Launcher */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
        {TASKS.map((t) => {
          const Icon = t.icon
          return (
            <button
              key={t.id}
              type="button"
              onClick={() => onSelectTask(t.id)}
              className="text-left bg-white border border-[#C5C4B1] hover:border-[#191919] alloy-card alloy-card-hover p-5 flex flex-col justify-between gap-4 cursor-pointer"
            >
              <div className="space-y-3 text-xs">
                <div className="flex items-center justify-between">
                  <span className="t-pill font-mono-tabular">{t.code}</span>
                  <Icon className="w-4 h-4 text-[#FF6170]" />
                </div>
                <h2 className="text-lg font-medium text-[#191919]">{t.title}</h2>
                <p className="text-[#191919]/80 leading-relaxed">
                  <strong>Solves:</strong> {t.problemSolved}
                </p>
                <div className="p-2.5 rounded-lg bg-[#F5F5F3] border border-[#C5C4B1]/70 space-y-1 text-[11px] text-[#191919]/75">
                  <div>
                    <strong>You need:</strong> {t.whatYouNeed}
                  </div>
                  <div>
                    <strong>Result:</strong> {t.outcome}
                  </div>
                </div>
              </div>
              <div className="inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider font-mono-tabular text-[#191919]">
                {t.cta} <ArrowRight className="w-3.5 h-3.5 text-[#FF6170]" />
              </div>
            </button>
          )
        })}
      </div>
    </div>
  )
}
