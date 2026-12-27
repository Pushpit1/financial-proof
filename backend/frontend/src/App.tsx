import { useCallback, useEffect, useMemo, useState } from 'react'
import { platformApi, type SubjectSummary, type SystemStatus } from './api/platform'
import { AppShell, type NavSection } from './components/AppShell'
import { SitePages } from './components/SitePages'
import { resolveRoute, routeTitle, workspacePaths } from './routes'
import { OverviewSection } from './sections/OverviewSection'
import { ContractsSection } from './sections/ContractsSection'
import { DocumentsSection } from './sections/DocumentsSection'
import { SimulationsSection } from './sections/SimulationsSection'
import { VerificationProofSection } from './sections/VerificationProofSection'
import { AnalysisGuardianSection } from './sections/AnalysisGuardianSection'
import { AuditSettingsSection } from './sections/AuditSettingsSection'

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

export function App() {
  const [path, setPath] = useState(window.location.pathname)
  const route = resolveRoute(path)
  const activeSection = route.kind === 'workspace' ? route.section : 'overview'
  const navigate = useCallback((to: string) => {
    if (window.location.pathname !== to) {
      window.history.pushState(null, '', to)
      setPath(to)
      window.scrollTo(0, 0)
    }
  }, [])
  const setActiveSection = useCallback((section: NavSection) => navigate(workspacePaths[section]), [navigate])
  useEffect(() => {
    const onPop = () => setPath(window.location.pathname)
    const onClick = (event: MouseEvent) => {
      if (event.defaultPrevented || event.button !== 0 || event.ctrlKey || event.shiftKey || event.metaKey || event.altKey) return
      const target = event.target instanceof Element ? event.target.closest<HTMLAnchorElement>('a[data-route]') : null
      if (!target || target.origin !== window.location.origin || target.target || target.hasAttribute('download')) return
      event.preventDefault()
      navigate(target.pathname)
    }
    window.addEventListener('popstate', onPop)
    document.addEventListener('click', onClick)
    return () => {
      window.removeEventListener('popstate', onPop)
      document.removeEventListener('click', onClick)
    }
  }, [navigate])
  useEffect(() => {
    document.title = routeTitle(resolveRoute(path)) + ' | Financial Proof'
  }, [path])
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
    if (resolveRoute(path).kind === 'workspace') {
      void refreshSystem()
      void refreshSubjects()
    }
  }, [refreshSystem, refreshSubjects, path])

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

  return route.kind === 'public' ? (
    <SitePages key={path} page={route.page} />
  ) : (
    <AppShell
      activeSection={activeSection}
      onSelectSection={setActiveSection}
      onOpenLanding={() => navigate('/')}
      workspaceSubject={workspaceSubject}
      subjects={subjects}
      onChangeSubject={setWorkspaceSubject}
      onAddSubject={addSubject}
      onDeleteSubject={deleteSubject}
      systemStatus={systemStatus}
    >
      {activeSection === 'overview' && (
        <OverviewSection
          workspaceSubject={workspaceSubject}
          subjects={subjects}
          systemStatus={systemStatus}
          onRefreshSystem={async () => {
            await Promise.all([refreshSystem(), refreshSubjects()])
          }}
          onNavigate={setActiveSection}
        />
      )}
      {activeSection === 'contracts' && <ContractsSection />}
      {activeSection === 'documents' && <DocumentsSection />}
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
    </AppShell>
  )
}

export default App
