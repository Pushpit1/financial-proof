import { useState } from 'react'
import {
  ArrowLeft,
  ArrowRight,
  Check,
  Code2,
  Copy,
  ExternalLink,
  Layers,
  Scale,
  Sparkles,
} from 'lucide-react'
import {
  REPO_ROOT,
  UNDER_THE_HOOD_FEATURES,
} from '../data/underTheHoodData'
import type { UnderTheHoodFeatureId } from '../types/ux'

interface UnderTheHoodViewProps {
  featureId: UnderTheHoodFeatureId
  onSelectFeature: (id: UnderTheHoodFeatureId) => void
  onReturnToWorkspace: () => void
  previousModeLabel: string
}

const FEATURE_ORDER: UnderTheHoodFeatureId[] = [
  'compare',
  'payment',
  'failures',
  'risk',
  'report',
  'overview',
]

export function UnderTheHoodView({
  featureId,
  onSelectFeature,
  onReturnToWorkspace,
  previousModeLabel,
}: UnderTheHoodViewProps) {
  const feature = UNDER_THE_HOOD_FEATURES[featureId]
  const [copiedPath, setCopiedPath] = useState<string | null>(null)
  const [activeLayer, setActiveLayer] = useState<number | 'all'>('all')

  const copyPath = async (path: string) => {
    try {
      await navigator.clipboard.writeText(path)
      setCopiedPath(path)
      setTimeout(() => setCopiedPath(null), 1500)
    } catch {
      // Clipboard may be unavailable in restricted contexts
    }
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="pb-4 border-b border-[#C5C4B1] flex flex-wrap items-end justify-between gap-4">
        <div className="space-y-1.5 max-w-3xl">
          <span className="t-pill bg-[#191919] text-white">
            <Code2 className="w-3 h-3 text-[#FF6170]" />
            UNDER THE HOOD // {feature.badge}
          </span>
          <h1 className="text-2xl sm:text-3xl font-medium tracking-tight text-[#191919]">
            How {feature.label} Works in Code
          </h1>
          <p className="text-sm text-[#191919]/75 leading-relaxed">
            {feature.summary}
          </p>
        </div>

        <button
          type="button"
          onClick={onReturnToWorkspace}
          className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-[#191919] text-white text-xs font-semibold hover:bg-[#2D2D2D] cursor-pointer"
        >
          <ArrowLeft className="w-3.5 h-3.5 text-[#FF6170]" />
          Return to {previousModeLabel}
        </button>
      </div>

      {/* Feature Selector */}
      <div className="flex flex-wrap gap-2">
        {FEATURE_ORDER.map((id) => {
          const item = UNDER_THE_HOOD_FEATURES[id]
          const active = id === featureId
          return (
            <button
              key={id}
              type="button"
              onClick={() => onSelectFeature(id)}
              className={`px-3 py-1.5 rounded-lg border text-xs font-medium cursor-pointer transition ${
                active
                  ? 'bg-[#191919] text-white border-[#191919]'
                  : 'bg-white text-[#191919] border-[#C5C4B1] hover:border-[#191919]'
              }`}
            >
              {item.label}
            </button>
          )
        })}
      </div>

      {/* End-to-End Execution Flow */}
      <div className="bg-white border border-[#C5C4B1] alloy-card p-5 space-y-3">
        <div className="flex items-center justify-between flex-wrap gap-2">
          <div className="text-xs font-mono-tabular font-bold uppercase text-[#191919] flex items-center gap-2">
            <Sparkles className="w-3.5 h-3.5 text-[#FF6170]" />
            End-to-End Execution Flow (Verified Against Repository)
          </div>
          <span className="text-[11px] font-mono-tabular text-[#191919]/60">
            In-progress workspace state is preserved while inspecting
          </span>
        </div>

        <div className="flex flex-wrap items-center gap-1.5 text-[11px] font-mono-tabular">
          {feature.flowSteps.map((stepText, idx) => (
            <div key={idx} className="inline-flex items-center gap-1.5">
              <span
                className={`px-2.5 py-1.5 rounded border ${
                  idx === 0
                    ? 'bg-[#FF6170] text-[#191919] border-[#FF6170] font-semibold'
                    : idx === feature.flowSteps.length - 1
                      ? 'bg-[#191919] text-white border-[#191919] font-semibold'
                      : 'bg-[#F5F5F3] text-[#191919] border-[#C5C4B1]'
                }`}
              >
                {stepText}
              </span>
              {idx < feature.flowSteps.length - 1 && (
                <ArrowRight className="w-3 h-3 text-[#191919]/45 shrink-0" />
              )}
            </div>
          ))}
        </div>
      </div>

      {/* 6-Layer Architecture Trace */}
      <div className="space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="text-sm font-mono-tabular font-bold uppercase text-[#191919] flex items-center gap-2">
            <Layers className="w-4 h-4 text-[#FF6170]" />
            6-Layer Source Trace
          </h2>
          <div className="flex flex-wrap gap-1 text-[11px] font-mono-tabular">
            <button
              type="button"
              onClick={() => setActiveLayer('all')}
              className={`px-2.5 py-1 rounded border cursor-pointer ${
                activeLayer === 'all'
                  ? 'bg-[#191919] text-white border-[#191919]'
                  : 'bg-white border-[#C5C4B1] text-[#191919]'
              }`}
            >
              All 6 Layers
            </button>
            {feature.layers.map((l) => (
              <button
                key={l.layerNumber}
                type="button"
                onClick={() => setActiveLayer(l.layerNumber)}
                className={`px-2.5 py-1 rounded border cursor-pointer ${
                  activeLayer === l.layerNumber
                    ? 'bg-[#191919] text-white border-[#191919]'
                    : 'bg-white border-[#C5C4B1] text-[#191919]'
                }`}
              >
                L{l.layerNumber}
              </button>
            ))}
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {feature.layers
            .filter((l) => activeLayer === 'all' || activeLayer === l.layerNumber)
            .map((layer) => {
              const absUri = `vscode://file/${REPO_ROOT}/${layer.filePath}${
                layer.lineHint ? `:${layer.lineHint}` : ''
              }`
              return (
                <div
                  key={layer.layerNumber}
                  className="bg-white border border-[#C5C4B1] alloy-card p-5 space-y-3 text-xs"
                >
                  <div className="flex items-start justify-between gap-2 pb-2 border-b border-[#191919]/10">
                    <div>
                      <span className="t-pill !bg-[#EBEBE6] !text-[10px]">
                        LAYER {layer.layerNumber} · {layer.title}
                      </span>
                      <div className="font-semibold text-sm text-[#191919] mt-1">
                        {layer.role}
                      </div>
                    </div>
                  </div>

                  <p className="text-[#191919]/80 leading-relaxed">
                    {layer.explanation}
                  </p>

                  <div className="p-2.5 rounded-lg bg-[#F5F5F3] border border-[#C5C4B1] space-y-1.5">
                    <div className="flex items-center justify-between gap-2">
                      <code className="font-mono-tabular text-[11px] text-[#191919] break-all">
                        {layer.filePath}
                        {layer.lineHint ? `:${layer.lineHint}` : ''}
                      </code>
                      <div className="flex items-center gap-1 shrink-0">
                        <button
                          type="button"
                          onClick={() => void copyPath(layer.filePath)}
                          title="Copy relative path"
                          className="p-1 rounded border border-[#C5C4B1] bg-white hover:border-[#191919] cursor-pointer"
                        >
                          {copiedPath === layer.filePath ? (
                            <Check className="w-3 h-3 text-emerald-700" />
                          ) : (
                            <Copy className="w-3 h-3" />
                          )}
                        </button>
                        <a
                          href={absUri}
                          title="Open in VS Code"
                          className="p-1 rounded border border-[#C5C4B1] bg-white hover:border-[#191919] text-[#191919]"
                        >
                          <ExternalLink className="w-3 h-3" />
                        </a>
                      </div>
                    </div>

                    <div className="flex flex-wrap gap-1">
                      {layer.symbols.map((sym) => (
                        <span
                          key={sym}
                          className="px-1.5 py-0.5 rounded bg-white border border-[#C5C4B1] font-mono-tabular text-[10px] text-[#191919]"
                        >
                          {sym}
                        </span>
                      ))}
                    </div>
                  </div>

                  {layer.payloadExample && (
                    <pre className="p-2.5 rounded bg-[#191919] text-[#EBEBE6] font-mono-tabular text-[10px] overflow-x-auto">
                      {layer.payloadExample}
                    </pre>
                  )}
                </div>
              )
            })}
        </div>
      </div>

      {/* Engineering Decisions & Alternatives */}
      <div className="space-y-3">
        <h2 className="text-sm font-mono-tabular font-bold uppercase text-[#191919] flex items-center gap-2">
          <Scale className="w-4 h-4 text-[#FF6170]" />
          Engineering Decisions, Trade-offs &amp; Scale Evolution
        </h2>

        <div className="space-y-4">
          {feature.decisions.map((dec, i) => (
            <div
              key={i}
              className="bg-white border border-[#C5C4B1] alloy-card p-5 space-y-4 text-xs"
            >
              <div className="font-semibold text-base text-[#191919]">
                {dec.topic}
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                <div className="p-3 rounded-lg bg-[#F5F5F3] border border-[#C5C4B1] space-y-1">
                  <div className="font-mono-tabular font-bold uppercase text-[10px] text-[#191919]/60">
                    What It Does
                  </div>
                  <p className="text-[#191919]/85 leading-relaxed">{dec.whatItDoes}</p>
                </div>
                <div className="p-3 rounded-lg bg-[#F5F5F3] border border-[#C5C4B1] space-y-1">
                  <div className="font-mono-tabular font-bold uppercase text-[10px] text-[#FF6170]">
                    Why This Design
                  </div>
                  <p className="text-[#191919]/85 leading-relaxed">{dec.whyUsed}</p>
                </div>
              </div>

              <div className="space-y-2">
                <div className="font-mono-tabular font-bold uppercase text-[10px] text-[#191919]/60">
                  Alternatives Considered
                </div>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                  {dec.alternatives.map((alt, j) => (
                    <div
                      key={j}
                      className="p-3 rounded-lg border border-[#C5C4B1] bg-white space-y-1"
                    >
                      <div className="font-semibold text-[#191919]">{alt.name}</div>
                      <div className="text-emerald-800">
                        <strong>Pros:</strong> {alt.pros}
                      </div>
                      <div className="text-rose-800">
                        <strong>Cons:</strong> {alt.cons}
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-3 pt-1">
                <div className="p-3 rounded-lg bg-rose-50/70 border border-rose-200 space-y-1">
                  <div className="font-mono-tabular font-bold uppercase text-[10px] text-rose-800">
                    What Could Break If Changed
                  </div>
                  <p className="text-rose-950/85 leading-relaxed">{dec.whatCouldBreak}</p>
                </div>
                <div className="p-3 rounded-lg bg-[#191919] text-[#EBEBE6] space-y-1">
                  <div className="font-mono-tabular font-bold uppercase text-[10px] text-[#E6CA5A]">
                    How It Evolves at Scale
                  </div>
                  <p className="text-white/85 leading-relaxed">{dec.scaleEvolution}</p>
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  )
}
