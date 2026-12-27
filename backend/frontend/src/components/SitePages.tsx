import { useState } from 'react'
import { ArrowRight, ArrowUpRight, CheckCircle2, CircleAlert, FileCheck2, GitBranch, Layers, ShieldCheck } from 'lucide-react'
import type { PublicPage } from '../routes'
import { workspacePaths } from '../routes'
import { GuidedDemo } from './GuidedDemo'

export function Brand() {
  return <a href="/" data-route className="brand"><span className="brand-mark"><ShieldCheck size={23} strokeWidth={1.6}/></span><span>financial<span className="brand-accent">proof.</span></span></a>
}

const modules = [
  { label: 'Define the rule', title: 'Financial contracts', description: 'Turn supported financial policies into explicit constraints and evaluate them against payment context.', href: workspacePaths.contracts, icon: FileCheck2 },
  { label: 'Test the behavior', title: 'Payment simulation', description: 'Replay payment events, introduce modeled failures, inspect violations and reduce failing event traces.', href: workspacePaths.simulations, icon: GitBranch },
  { label: 'Inspect the evidence', title: 'Evidence & reconciliation', description: 'Compare synthetic ledger records, inspect document checksums and identify discrepancies.', href: workspacePaths.documents, icon: Layers },
  { label: 'Review the outcome', title: 'Verification & Guardian', description: 'Review proof results, estimate modeled exposure and evaluate policy decisions in a sandbox.', href: workspacePaths.verification, icon: ShieldCheck },
]

function SiteLink({ to, children, secondary = false }: {to: string; children: React.ReactNode; secondary?: boolean}) {
  return <a href={to} data-route className={secondary ? 'site-button secondary' : 'site-button'}>{children}<ArrowRight size={17}/></a>
}

function RefundExample() {
  const [amount, setAmount] = useState(75)
  const exceeds = amount > 50
  const format = (n: number) => n.toLocaleString('en-IN', { style:'currency', currency:'INR', maximumFractionDigits:2 })
  return <div className="example-panel">
    <div className="example-head"><div><span className="eyeline">ILLUSTRATIVE SANDBOX</span><h2>Refund ceiling</h2></div><ShieldCheck size={24}/></div>
    <div className="example-data"><span>Original payment</span><strong>{format(50)}</strong></div>
    <label htmlFor="refund-slider" className="example-data"><span>Requested refund</span><strong>{format(amount)}</strong></label>
    <input id="refund-slider" type="range" min="0" max="100" step="5" value={amount} onChange={e => setAmount(Number(e.target.value))}/>
    <div className="range-label"><span>₹0</span><span>₹100</span></div>
    <div className={exceeds ? 'verdict blocked' : 'verdict allowed'} aria-live="polite">
      {exceeds ? <CircleAlert size={21}/> : <CheckCircle2 size={21}/>}
      <div><strong>{exceeds ? 'Rule violated' : 'Ceiling check passed'}</strong><p>{exceeds ? `Excess refund: ${format(amount - 50)}` : 'Refund does not exceed the original payment.'}</p></div>
    </div>
    <p className="example-note">Local illustration of one rule only. No API request, transaction or payment approval.</p>
    <a href="/workbench/guardian" data-route className="inline-link">Explore the policy evaluator <ArrowUpRight size={15}/></a>
  </div>
}

function Home() {
  return <>
    <section className="hero site-wrap"><div className="hero-copy">
      <div className="eyeline"><span className="tiny-dot"/> FINANCIAL VERIFICATION WORKBENCH</div>
      <h1>Verify the rule.<br/>Understand <em>the risk.</em></h1>
      <p>Explore how payment failures happen, test financial constraints and turn the results into reproducible evidence.</p>
      <div className="hero-actions"><SiteLink to="/demo">Run the guided demo</SiteLink><SiteLink to="/workbench" secondary>Open workbench</SiteLink></div>
      <div className="hero-foot">A research and engineering prototype. Designed for synthetic data and modeled financial scenarios.</div>
    </div><RefundExample/></section>
    <section className="site-wrap section-band"><div className="section-intro"><h2>From policy to proof.</h2><p>A structured workflow for exploring payment correctness without moving real money.</p></div>
      <div className="module-grid">{modules.map(({title,description,href,icon:Icon})=><a href={href} data-route className="module-card" key={href}><Icon size={24} strokeWidth={1.5}/><h3>{title}</h3><p>{description}</p><span>Explore <ArrowRight size={16}/></span></a>)}</div>
    </section>
    <section className="site-wrap lower-callout"><div><h2>Built for reproducibility.</h2><p>See how deterministic execution, evidence and application boundaries fit together.</p></div><SiteLink to="/architecture" secondary>View architecture</SiteLink></section>
  </>
}

function Platform() {
  return <section className="site-wrap page-body"><div className="page-heading"><h1>The verification platform.</h1><p>Each module answers a different question about payment correctness. Start with a supported rule, then examine the behavior it allows or rejects.</p></div>
    <div className="platform-list">{modules.map(({label,title,description,href,icon:Icon})=><article key={href}><Icon size={28} strokeWidth={1.5}/><div><span className="eyeline">{label}</span><h2>{title}</h2><p>{description}</p></div><SiteLink to={href} secondary>Open module</SiteLink></article>)}</div>
    <div className="notice"><strong>Scope:</strong> The verification engine evaluates modeled behavior, not universal correctness. The Guardian workbench demonstrates policy evaluation rather than actual money movement. Diagnostic investigation is advisory and rule-based.</div>
  </section>
}

const layers = [
  ['React / TypeScript', 'Browser workbench, public pages, forms and evidence views'],
  ['FastAPI', 'Typed requests, API routing and structured error handling'],
  ['Application services', 'Contract compilation, verification and proof workflows'],
  ['Domain models', 'Payment state transitions, constraints, failures and counterexamples'],
  ['Persistence & integrations', 'SQLAlchemy repositories, migrations, database and provider boundary'],
]
function Architecture() {
  return <section className="site-wrap page-body"><div className="page-heading"><h1>How it works.</h1><p>Financial behavior is modeled separately from its presentation. The verification pipeline preserves evidence and keeps diagnostics advisory.</p></div>
    <div className="architecture-grid"><div className="layer-flow">{layers.map(([title,detail],i)=><div key={title} className="layer"><span className="layer-index">0{i+1}</span><div><h3>{title}</h3><p>{detail}</p></div></div>)}</div>
    <aside className="architecture-note"><h2>Verification lifecycle</h2><ol><li>Compile the financial rule</li><li>Simulate payment events</li><li>Evaluate the invariant</li><li>Inspect and shrink counterexamples</li><li>Estimate modeled exposure</li><li>Compare repair results and export evidence</li></ol><p>In-memory simulations are not shared across processes. Database-dependent features require a configured and migrated database.</p><SiteLink to="/documentation" secondary>Read documentation</SiteLink></aside></div>
  </section>
}
function Documentation() {
  return <section className="site-wrap page-body"><div className="page-heading"><h1>Documentation.</h1><p>Run the supplied source locally with synthetic data. The workbench connects to the existing FastAPI backend.</p></div>
    <div className="docs-grid"><aside className="docs-index"><a href="#setup">Local setup</a><a href="#workflow">Suggested workflow</a><a href="#api">API reference</a><a href="#limits">Limitations</a></aside>
    <div className="docs-content"><section id="setup"><h2>Local setup</h2><p>Use Python 3.11+ and Node.js compatible with the included Vite version (Node 24 recommended). Configure a local database using the example environment settings.</p><pre>{'cd backend\npython -m venv .venv\n# Activate the environment for your OS\npython -m pip install -e ".[dev]"\npython -m alembic upgrade head\nuvicorn app.main:app --reload'}</pre><p>In a second terminal:</p><pre>{'cd backend/frontend\nnpm ci\nnpm run dev'}</pre></section>
    <section id="workflow"><h2>Suggested workflow</h2><ol><li>Open Contracts and compile a supported sample policy.</li><li>Create a modeled payment simulation and inspect its trace.</li><li>Evaluate proof and risk using test records only.</li><li>Export a report or inspect the audit history when persistence is available.</li></ol><SiteLink to="/workbench">Open workbench</SiteLink></section>
    <section id="api"><h2>API reference</h2><p>Inspect the running backend’s OpenAPI documentation for the authoritative request and response schemas.</p><div className="api-links"><a href={import.meta.env.DEV ? "http://127.0.0.1:8000/docs" : "/api/docs"} target="_blank" rel="noreferrer">Interactive API docs <ArrowUpRight size={15}/></a><a href="/api/openapi.json" target="_blank" rel="noreferrer">OpenAPI JSON <ArrowUpRight size={15}/></a><a href="https://github.com/Pushpit1/financial-proof" target="_blank" rel="noreferrer">Original repository <ArrowUpRight size={15}/></a></div></section>
    <section id="limits"><h2>Limitations</h2><p>Use synthetic data and local/test environments. The demo is not certified financial infrastructure. Do not enter real payment credentials or customer documents. A passing scenario is not proof of all possible payment behavior. The existing backend requires a separate security and deployment review before production use.</p></section></div></div>
  </section>
}

export function SitePages({page}: {page: PublicPage}) {
  const [open, setOpen] = useState(false)
  const nav = [['/demo','Guided demo'], ['/platform','Platform'], ['/architecture','Architecture'], ['/documentation','Documentation'], ['/simulations','Simulations'], ['/reports','Reports']]
  return <div className="public-site">
    <header className="public-header"><div className="site-wrap nav-inner"><Brand/><button className="mobile-toggle" aria-expanded={open} onClick={()=>setOpen(v=>!v)}>{open?'Close':'Menu'}</button><nav aria-label="Main navigation" className={open?'public-nav open':'public-nav'}>{nav.map(([path,label])=><a href={path} data-route key={path} aria-current={path === '/' + page ? 'page' : undefined}>{label}</a>)}<a href="/workbench" data-route className="nav-cta">Workbench <ArrowUpRight size={15}/></a></nav></div></header>
    <main id="main-content" tabIndex={-1}>{page==='home'?<Home/>:page==='demo'?<GuidedDemo/>:page==='platform'?<Platform/>:page==='architecture'?<Architecture/>:page==='documentation'?<Documentation/>:<section className="site-wrap page-body"><div className="page-heading"><h1>Page not found.</h1><p>This address does not match a Financial Proof page.</p><SiteLink to="/">Return home</SiteLink></div></section>}</main>
    <footer className="public-footer"><div className="site-wrap footer-inner"><div><Brand/><p>Financial correctness research prototype.</p></div><div className="footer-nav"><a href="/platform" data-route>Platform</a><a href="/documentation" data-route>Documentation</a><a href="https://github.com/Pushpit1/financial-proof" target="_blank" rel="noreferrer">Original project by Pushpit <ArrowUpRight size={14}/></a></div></div></footer>
  </div>
}
