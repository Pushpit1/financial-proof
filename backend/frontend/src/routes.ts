export const workspacePaths = {
  overview: '/workbench',
  contracts: '/workbench/contracts',
  documents: '/workbench/evidence',
  simulations: '/simulations',
  verification: '/reports',
  analysis: '/workbench/guardian',
  audit: '/workbench/audit',
} as const
export type NavSection = keyof typeof workspacePaths
export type PublicPage = 'home' | 'demo' | 'platform' | 'architecture' | 'documentation' | 'not-found'
export type Route = { kind: 'public'; page: PublicPage } | { kind: 'workspace'; section: NavSection }

export const publicPages: Record<string, PublicPage> = {
  '/': 'demo', '/overview': 'home', '/platform': 'platform', '/architecture': 'architecture', '/documentation': 'documentation',
}
export const sectionNames: Record<NavSection, string> = {
  overview: 'Workbench', contracts: 'Contracts', documents: 'Evidence & reconciliation',
  simulations: 'Simulations', verification: 'Reports & proofs', analysis: 'Risk & Guardian', audit: 'Audit & settings',
}
export function resolveRoute(pathname: string): Route {
  const path = pathname.replace(/\/+$/, '') || '/'
  if (path === '/demo') return { kind: 'public', page: 'demo' }
  const section = (Object.keys(workspacePaths) as NavSection[]).find(key => workspacePaths[key] === path)
  return section ? { kind: 'workspace', section } : { kind: 'public', page: publicPages[path] ?? 'not-found' }
}
export function routeTitle(route: Route): string {
  if (route.kind === 'workspace') return sectionNames[route.section]
  return { home: 'Financial verification', demo: 'Guided verification demo', platform: 'Platform', architecture: 'Architecture', documentation: 'Documentation', 'not-found': 'Page not found' }[route.page]
}
