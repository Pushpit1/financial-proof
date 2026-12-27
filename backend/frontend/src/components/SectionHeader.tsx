import type { ReactNode } from 'react'
interface Props { eyebrow:string; title:ReactNode; description:ReactNode; rightSlot?:ReactNode }
export function SectionHeader({ title,description,rightSlot }:Props) {
  return <div className="flex flex-wrap items-end justify-between gap-4 pb-5 border-b border-[#D5DFD8]"><div className="space-y-2 max-w-3xl"><h1 className="text-2xl sm:text-3xl font-semibold tracking-tight text-[#142C2A]">{title}</h1><p className="text-sm text-[#142C2A]/75 leading-relaxed">{description}</p></div>{rightSlot&&<div className="shrink-0">{rightSlot}</div>}</div>
}
