const STYLES: Record<string, string> = {
  passed: 'bg-emerald-50 text-emerald-800 border-emerald-200',
  ready: 'bg-emerald-50 text-emerald-800 border-emerald-200',
  allow: 'bg-emerald-50 text-emerald-800 border-emerald-200',
  connected: 'bg-emerald-50 text-emerald-800 border-emerald-200',
  verified: 'bg-emerald-50 text-emerald-800 border-emerald-200',
  completed: 'bg-emerald-50 text-emerald-800 border-emerald-200',
  captured: 'bg-emerald-50 text-emerald-800 border-emerald-200',
  success: 'bg-emerald-50 text-emerald-800 border-emerald-200',
  balanced: 'bg-emerald-50 text-emerald-800 border-emerald-200',
  review: 'bg-[#F4D69C] text-[#142C2A] border-[#D5DFD8]',
  advisory: 'bg-[#F4D69C] text-[#142C2A] border-[#D5DFD8]',
  received: 'bg-[#E8F0E9] text-[#142C2A] border-[#D5DFD8]',
  draft: 'bg-[#F6F8F5] text-[#142C2A] border-[#D5DFD8]',
  authorized: 'bg-[#E8F0E9] text-[#142C2A] border-[#D5DFD8]',
  failed: 'bg-rose-50 text-rose-800 border-rose-200',
  block: 'bg-rose-50 text-rose-800 border-rose-200',
  violation: 'bg-rose-50 text-rose-800 border-rose-200',
  refuted: 'bg-rose-50 text-rose-800 border-rose-200',
  unreachable: 'bg-rose-50 text-rose-800 border-rose-200',
  rejected: 'bg-rose-50 text-rose-800 border-rose-200',
}

export function StatusBadge({ value }: { value: string }) {
  const cls =
    STYLES[value.toLowerCase()] ??
    'bg-[#E8F0E9] text-[#142C2A] border-[#D5DFD8]'
  return (
    <span
      className={`inline-flex items-center px-2.5 py-0.5 rounded-md border text-[11px] font-semibold uppercase tracking-wider font-mono-tabular ${cls}`}
    >
      {value}
    </span>
  )
}
