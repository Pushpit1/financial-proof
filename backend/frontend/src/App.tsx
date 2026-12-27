import { useCallback, useEffect, useMemo, useState } from 'react'
import { platformApi, type SubjectSummary, type SystemStatus } from './api/platform'
import { AppShell, type NavSection } from './components/AppShell'
import { LandingView } from './sections/LandingView'
import { OverviewSection } from './sections/OverviewSection'
import { ContractsSection } from './sections/ContractsSection'
import { DocumentsSection } from './sections/DocumentsSection'
import { SimulationsSection } from './sections/SimulationsSection'
import { VerificationProofSection } from './sections/VerificationProofSection'
import { AnalysisGuardianSection } from './sections/AnalysisGuardianSection'
import { AuditSettingsSection } from './sections/AuditSettingsSection'
import { UnderTheHoodView } from './components/UnderTheHoodView'
import type { UnderTheHoodFeatureId } from './types/ux'

const CUSTOM_SUBJECTS_KEY = 'fp_custom_subjects'
const DEFAULT_SUBJECTS = ['merchant-settlement-q1']

function loadCustomSubjects(): string[] {
  if (typeof window === 'undefined') return DEFAULT_SUBJECTS
  try {
    const raw = window.localStorage.getItem(CUSTOM_SUBJECTS_KEY)
    const parsed = raw ? (JSON.parse(raw) as string[]) : []
    const clean = Array.isArray(parsed)
      ? parsed.map((s) => String(s).trim()).filter(Boolean)
      : []
    return clean.length > 0 ? clean : DEFAULT_SUBJECTS
  } catch {
    return DEFAULT_SUBJECTS
  }
}

function sectionToUnderTheHood(sec: NavSection): UnderTheHoodFeatureId {
  if (sec === 'contracts') return 'payment'
  if (sec === 'documents') return 'compare'
  if (sec === 'simulations') return 'failures'
  if (sec === 'analysis') return 'risk'
  if (sec === 'verification') return 'report'
  return 'overview'
}

export function App() {
  const [view, setView] = useState<'landing' | 'workspace'>('landing')
  const [activeSection, setActiveSection] = useState<NavSection>('overview')
  const [underTheHoodOpen, setUnderTheHoodOpen] = useState(false)
  const [underTheHoodFeature, setUnderTheHoodFeature] = useState<UnderTheHoodFeatureId>('overview')
  const [workspaceSubject, setWorkspaceSubject] = useState('merchant-settlement-q1')
  const [customSubjects, setCustomSubjects] = useState<string[]>(loadCustomSubjects)
  const [dbSubjects, setDbSubjects] = useState<SubjectSummary[]>([])
  const [systemStatus, setSystemStatus] = useState<SystemStatus | null>(null)

  const refreshSystem = useCallback(async () => {
    try {
      const status = await platformApi.systemStatus()
      setSystemStatus(status)
    } catch {
      setSystemStatus(null)
    }
  }, [])

  const refreshSubjects = useCallback(async () => {
    try {
      const list = await platformApi.listSubjects()
      setDbSubjects(list)
    } catch {
      // Keep local subjects if endpoint is unreachable
    }
  }, [])

  useEffect(() => {
    void refreshSystem()
    void refreshSubjects()
  }, [refreshSystem, refreshSubjects])

  const subjects = useMemo<SubjectSummary[]>(() => {
    const byName = new Map<string, SubjectSummary>()
    for (const s of dbSubjects) {
      byName.set(s.subject, s)
    }
    const ensure = new Set<string>([
      ...customSubjects,
      workspaceSubject.trim(),
    ])
    for (const name of ensure) {
      if (name && !byName.has(name)) {
        byName.set(name, {
          subject: name,
          proof_count: 0,
          ready_count: 0,
          latest_status: 'new',
          latest_confidence: '0.00',
        })
      }
    }
    if (byName.size === 0) {
      byName.set('merchant-settlement-q1', {
        subject: 'merchant-settlement-q1',
        proof_count: 0,
        ready_count: 0,
        latest_status: 'new',
        latest_confidence: '0.00',
      })
    }
    return Array.from(byName.values()).sort((a, b) =>
      a.subject.localeCompare(b.subject),
    )
  }, [dbSubjects, customSubjects, workspaceSubject])

  const addSubject = useCallback((rawName: string) => {
    const clean = rawName.trim()
    if (!clean) return
    setCustomSubjects((prev) => {
      const next = prev.includes(clean) ? prev : [...prev, clean]
      if (typeof window !== 'undefined') {
        window.localStorage.setItem(CUSTOM_SUBJECTS_KEY, JSON.stringify(next))
      }
      return next
    })
    setWorkspaceSubject(clean)
  }, [])

  const deleteSubject = useCallback(
    async (name: string) => {
      await platformApi.deleteSubject(name)
      const remainingDb = dbSubjects.filter((s) => s.subject !== name)
      setDbSubjects(remainingDb)

      const remainingCustom = customSubjects.filter((item) => item !== name)
      const fallback =
        remainingDb.find((s) => s.subject !== name)?.subject ||
        remainingCustom[0] ||
        'merchant-settlement-q1'
      const nextCustom =
        remainingCustom.length > 0 || remainingDb.length > 0
          ? remainingCustom
          : [fallback]

      setCustomSubjects(nextCustom)
      if (typeof window !== 'undefined') {
        window.localStorage.setItem(CUSTOM_SUBJECTS_KEY, JSON.stringify(nextCustom))
      }
      if (workspaceSubject === name) {
        setWorkspaceSubject(fallback)
      }
    },
    [workspaceSubject, dbSubjects, customSubjects],
  )

  return view === 'landing' ? (
    <LandingView
      systemStatus={systemStatus}
      onEnterWorkspace={(section = 'overview') => {
        setActiveSection(section)
        setUnderTheHoodOpen(false)
        setView('workspace')
      }}
    />
  ) : (
    <AppShell
      activeSection={activeSection}
      onSelectSection={(sec) => {
        setActiveSection(sec)
        setUnderTheHoodOpen(false)
      }}
      onOpenLanding={() => setView('landing')}
      workspaceSubject={workspaceSubject}
      subjects={subjects}
      onChangeSubject={setWorkspaceSubject}
      onAddSubject={addSubject}
      onDeleteSubject={deleteSubject}
      systemStatus={systemStatus}
      underTheHoodOpen={underTheHoodOpen}
      onToggleUnderTheHood={() => {
        setUnderTheHoodOpen((prev) => {
          const next = !prev
          if (next) {
            setUnderTheHoodFeature(sectionToUnderTheHood(activeSection))
          }
          return next
        })
      }}
    >
      <div className={underTheHoodOpen ? 'hidden' : 'block'}>
        {activeSection === 'overview' && (
          <OverviewSection
            workspaceSubject={workspaceSubject}
            subjects={subjects}
            onSelectSubject={setWorkspaceSubject}
            onAddSubject={addSubject}
            onRemoveSubject={deleteSubject}
            systemStatus={systemStatus}
            onRefreshSystem={async () => {
              await Promise.all([refreshSystem(), refreshSubjects()])
            }}
            onNavigate={setActiveSection}
          />
        )}
        {activeSection === 'contracts' && <ContractsSection />}
        {activeSection === 'documents' && (
          <DocumentsSection onNavigate={setActiveSection} />
        )}
        {activeSection === 'simulations' && <SimulationsSection />}
        {activeSection === 'verification' && (
          <VerificationProofSection
            workspaceSubject={workspaceSubject}
            subjects={subjects}
            onSelectSubject={setWorkspaceSubject}
            onProofChanged={refreshSubjects}
          />
        )}
        {activeSection === 'analysis' && (
          <AnalysisGuardianSection
            persistResults={systemStatus?.database === 'connected'}
          />
        )}
        {activeSection === 'audit' && <AuditSettingsSection />}
      </div>

      {underTheHoodOpen && (
        <UnderTheHoodView
          featureId={underTheHoodFeature}
          onSelectFeature={setUnderTheHoodFeature}
          onReturnToWorkspace={() => setUnderTheHoodOpen(false)}
          previousModeLabel="Decision Workbench"
        />
      )}
    </AppShell>
  )
}

export default App
