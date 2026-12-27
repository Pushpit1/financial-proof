import { ArrowRight } from 'lucide-react'
import { StatusBadge } from './StatusBadge'

interface ActionableOutcomeCardProps {
  title: string
  status: string
  whatHappened: string
  whyItHappened: string
  financialImpact?: string
  advisoryNote?: string
  nextStepLabel?: string
  onNextStep?: () => void
}

export function ActionableOutcomeCard({
  title,
  status,
  whatHappened,
  whyItHappened,
  financialImpact,
  advisoryNote,
  nextStepLabel,
  onNextStep,
}: ActionableOutcomeCardProps) {
  return (
    <div className="bg-white border border-[#C5C4B1] alloy-card p-4 space-y-3 text-xs">
      <div className="flex items-center justify-between gap-2 pb-2 border-b border-[#191919]/10">
        <span className="font-semibold text-[#191919]">{title}</span>
        <StatusBadge value={status} />
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        <div className="p-2.5 rounded-lg bg-[#F5F5F3] border border-[#C5C4B1]/70 space-y-0.5">
          <div className="text-[10px] font-mono-tabular uppercase text-[#191919]/55">
            Verified Fact · What Happened
          </div>
          <div className="text-[#191919] font-medium">{whatHappened}</div>
        </div>
        <div className="p-2.5 rounded-lg bg-[#F5F5F3] border border-[#C5C4B1]/70 space-y-0.5">
          <div className="text-[10px] font-mono-tabular uppercase text-[#191919]/55">
            Rule &amp; Evidence · Why
          </div>
          <div className="text-[#191919]">{whyItHappened}</div>
        </div>
      </div>

      {financialImpact && (
        <div className="p-2.5 rounded-lg bg-[#191919] text-[#EBEBE6] font-mono-tabular flex flex-wrap items-center justify-between gap-2">
          <span className="text-white/70 uppercase text-[10px]">Potential Financial Impact</span>
          <span className="font-semibold text-[#FF6170]">{financialImpact}</span>
        </div>
      )}

      {advisoryNote && (
        <div className="p-2.5 rounded-lg bg-[#E6CA5A]/20 border border-[#C5C4B1] text-[#191919] space-y-0.5">
          <div className="text-[10px] font-mono-tabular uppercase font-semibold">
            Advisory Guidance (AI / Suggested — Cannot Override Rule)
          </div>
          <div>{advisoryNote}</div>
        </div>
      )}

      {nextStepLabel && onNextStep && (
        <div className="pt-1 flex justify-end">
          <button
            type="button"
            onClick={onNextStep}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-[#191919] text-white text-[11px] font-semibold hover:bg-[#2D2D2D] cursor-pointer"
          >
            {nextStepLabel}
            <ArrowRight className="w-3 h-3" />
          </button>
        </div>
      )}
    </div>
  )
}
