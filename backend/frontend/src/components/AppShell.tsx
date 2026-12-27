import { useState, type ReactNode } from 'react'
import { Activity, ArrowLeft, FileCode2, FileSpreadsheet, FlaskConical, ShieldCheck, ListChecks, Menu, Plus, Trash2, X } from 'lucide-react'
import type { SubjectSummary, SystemStatus } from '../api/platform'
import { sectionNames, workspacePaths, type NavSection } from '../routes'
import { Brand } from './SitePages'
export type { NavSection } from '../routes'

const items = [
  ['overview',Activity], ['contracts',FileCode2], ['documents',FileSpreadsheet], ['simulations',FlaskConical], ['verification',ListChecks], ['analysis',ShieldCheck], ['audit',ListChecks],
] as const
interface Props {
  activeSection: NavSection
  onSelectSection: (section: NavSection)=>void
  onOpenLanding: ()=>void
  workspaceSubject: string
  subjects: SubjectSummary[]
  onChangeSubject: (subject:string)=>void
  onAddSubject: (subject:string)=>void
  onDeleteSubject: (subject:string)=>Promise<void>
  systemStatus: SystemStatus|null
  children: ReactNode
}
export function AppShell({activeSection,onSelectSection,onOpenLanding,workspaceSubject,subjects,onChangeSubject,onAddSubject,onDeleteSubject,systemStatus,children}:Props) {
  const [open,setOpen]=useState(false)
  const [adding,setAdding]=useState(false)
  const [name,setName]=useState('')
  const [error,setError]=useState('')
  const [deleting,setDeleting]=useState(false)
  async function remove() {
    if (!window.confirm('Delete this subject and its persisted proofs?')) return
    setDeleting(true);setError('')
    try { await onDeleteSubject(workspaceSubject) } catch (err) { setError(err instanceof Error?err.message:'Could not delete subject.') } finally { setDeleting(false) }
  }
  const db = systemStatus?.database
  return <div className="workspace">
    <aside className={open?'workspace-sidebar open':'workspace-sidebar'}>
      <div className="sidebar-brand"><Brand/><button className="mobile-toggle" onClick={()=>setOpen(false)} aria-label="Close navigation"><X size={20}/></button></div>
      <a className="back-site" href="/" data-route onClick={e=>{if(!e.ctrlKey&&!e.metaKey&&!e.shiftKey&&!e.altKey){e.preventDefault();onOpenLanding()}}}><ArrowLeft size={15}/> Back to website</a>
      <div className="subject-panel"><label htmlFor="subject">Active subject</label><select id="subject" value={workspaceSubject} onChange={e=>onChangeSubject(e.target.value)}>{subjects.map(s=><option key={s.subject} value={s.subject}>{s.subject}</option>)}</select><div className="subject-actions"><button onClick={()=>setAdding(v=>!v)}><Plus size={14}/> Add subject</button>{subjects.length>1&&<button onClick={()=>void remove()} disabled={deleting} aria-label="Delete current subject"><Trash2 size={14}/> Delete</button>}</div>
      {adding&&<form onSubmit={e=>{e.preventDefault();if(name.trim()){onAddSubject(name.trim());setName('');setAdding(false)}}}><input aria-label="New subject name" placeholder="example-settlement" value={name} onChange={e=>setName(e.target.value)} required/><button type="submit">Add</button></form>}
      {error&&<p role="alert" className="subject-error">{error}</p>}</div>
      <nav aria-label="Workbench navigation">{items.map(([id,Icon])=><a href={workspacePaths[id]} data-route key={id} aria-current={activeSection===id?'page':undefined} onClick={e=>{if(!e.ctrlKey&&!e.metaKey&&!e.shiftKey&&!e.altKey){e.preventDefault();onSelectSection(id);setOpen(false)}}}><Icon size={18}/>{sectionNames[id]}</a>)}</nav>
      <div className="sidebar-footer"><a href="/demo" data-route>Guided demo ↗</a><a href="/documentation" data-route>Documentation ↗</a><span className="db-indicator"><span className={db==='connected'?'connected':'unknown'}/>{db==='connected'?'Database connected':db==='unreachable'?'Database unavailable':'Status unavailable'}</span></div>
    </aside>
    <div className="workspace-content"><header className="workspace-header"><button className="mobile-toggle" onClick={()=>setOpen(v=>!v)} aria-expanded={open} aria-label="Open workbench navigation"><Menu size={21}/></button><span>{sectionNames[activeSection]}</span><span className="workspace-label">Test environment</span></header>
    <div className="workspace-notice">Use synthetic data only. Financial operations shown here are modeled checks, not payment approvals or transfers.{db==='unreachable'&&' Database persistence is currently unavailable.'}</div>
    <main id="main-content" tabIndex={-1} className="workspace-main">{children}</main></div>
  </div>
}
