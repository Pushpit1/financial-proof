import { HelpCircle } from 'lucide-react'
import type { ExperienceMode } from '../types/ux'

interface WorkflowGuideProps {
  mode: ExperienceMode
  whatItDoes: string
  whatYouNeed: string
  whatHappensNext: string
}

export function WorkflowGuide({
  mode,
  whatItDoes,
  whatYouNeed,
  whatHappensNext,
}: WorkflowGuideProps) {
  if (mode === 'advanced') return null

  if (mode === 'standard') {
    return (
      <div className="bg-white/80 border border-[#C5C4B1] rounded-xl px-4 py-2.5 text-xs text-[#191919]/80 flex flex-wrap items-center gap-2">
        <HelpCircle className="w-3.5 h-3.5 text-[#FF6170] shrink-0" />
        <span>{whatItDoes}</span>
      </div>
    )
  }

  return (
    <div className="bg-white border border-[#C5C4B1] alloy-card p-4 grid grid-cols-1 md:grid-cols-3 gap-4 text-xs">
      <div className="space-y-1">
        <div className="font-mono-tabular font-bold uppercase text-[10px] text-[#FF6170]">
          1. What this does
        </div>
        <p className="text-[#191919]/80 leading-relaxed">{whatItDoes}</p>
      </div>
      <div className="space-y-1">
        <div className="font-mono-tabular font-bold uppercase text-[10px] text-[#191919]">
          2. What you need
        </div>
        <p className="text-[#191919]/80 leading-relaxed">{whatYouNeed}</p>
      </div>
      <div className="space-y-1">
        <div className="font-mono-tabular font-bold uppercase text-[10px] text-[#191919]">
          3. What happens next
        </div>
        <p className="text-[#191919]/80 leading-relaxed">{whatHappensNext}</p>
      </div>
    </div>
  )
}
