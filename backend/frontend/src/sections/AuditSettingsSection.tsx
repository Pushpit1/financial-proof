import { useEffect, useState } from 'react'
import { History, RefreshCw } from 'lucide-react'
import { platformApi, type AuditEvent } from '../api/platform'
import { SectionHeader } from '../components/SectionHeader'
import { StatusBadge } from '../components/StatusBadge'

const CATEGORIES = ['', 'contract', 'simulation', 'guardian', 'evidence', 'proof']

export function AuditSettingsSection() {
  const [category, setCategory] = useState('')
  const [events, setEvents] = useState<AuditEvent[]>([])
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)

  const refreshAll = async (selectedCategory = category) => {
    setBusy(true)
    setError('')
    try {
      const auditRes = await platformApi.listAudit(selectedCategory || undefined)
      setEvents(auditRes)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load audit stream.')
    } finally {
      setBusy(false)
    }
  }

  useEffect(() => {
    void refreshAll()
  }, [])

  return (
    <div className="space-y-6">
      <SectionHeader
        eyebrow=""
        title="Audit and settings"
        description="Review recorded activity and backend connection status."
        rightSlot={
          <button
            type="button"
            onClick={() => void refreshAll()}
            disabled={busy}
            className="inline-flex items-center gap-2 rounded-md border border-[#D5DFD8] bg-white px-3.5 py-2 text-xs font-medium text-[#142C2A] hover:bg-slate-50 cursor-pointer"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${busy ? 'animate-spin' : ''}`} />
            Refresh
          </button>
        }
      />

      {error && (
        <div className="rounded-lg border border-rose-200 bg-rose-50 px-4 py-3 text-xs text-rose-800">
          {error}
        </div>
      )}

      <div className="grid gap-6 lg:grid-cols-12 items-start">
        <div className="lg:col-span-12 min-w-0">
          <div className="bg-white border border-[#D5DFD8] rounded-xl p-5 distill-card space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3 pb-2.5 border-b border-slate-200">
              <div className="flex items-center gap-2 text-xs font-mono-tabular font-bold text-[#142C2A]">
                <History className="w-4 h-4 text-[#B3DDC6]" />
                <span>UNIFIED AUDIT STREAM ({events.length})</span>
              </div>
              <div className="flex flex-wrap gap-1.5">
                {CATEGORIES.map((cat) => (
                  <button
                    key={cat || 'all'}
                    type="button"
                    onClick={() => {
                      setCategory(cat)
                      void refreshAll(cat)
                    }}
                    className={`rounded px-2.5 py-1 text-xs font-mono-tabular border cursor-pointer ${
                      category === cat
                        ? 'bg-[#142C2A] text-white border-[#142C2A]'
                        : 'bg-[#F6F8F5] text-[#142C2A] border-[#D5DFD8] hover:bg-slate-100'
                    }`}
                  >
                    {cat || 'all'}
                  </button>
                ))}
              </div>
            </div>

            {events.length === 0 ? (
              <p className="text-xs text-slate-500">
                No persisted audit events match this filter yet.
              </p>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-xs">
                  <thead>
                    <tr className="border-b border-slate-200 text-left font-mono-tabular text-slate-500">
                      <th className="py-2 pr-3">Category</th>
                      <th className="py-2 pr-3">Action</th>
                      <th className="py-2 pr-3">Summary</th>
                      <th className="py-2">Timestamp</th>
                    </tr>
                  </thead>
                  <tbody>
                    {events.map((ev) => (
                      <tr key={`${ev.category}-${ev.id}`} className="border-b border-slate-100">
                        <td className="py-2 pr-3">
                          <StatusBadge value={ev.category} />
                        </td>
                        <td className="py-2 pr-3 font-mono-tabular">{ev.action}</td>
                        <td className="py-2 pr-3 text-[#142C2A]">{ev.summary}</td>
                        <td className="py-2 font-mono-tabular text-slate-500">{ev.created_at}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </div>

      </div>
    </div>
  )
}
