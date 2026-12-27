import { useCallback, useEffect, useState } from 'react'
import { ArrowRight, RefreshCw } from 'lucide-react'
import { apiClient } from '../api/client'
import { platformApi, type SubjectSummary, type SystemStatus } from '../api/platform'
import type { NavSection } from '../routes'

interface Props {
  workspaceSubject:string; subjects:SubjectSummary[]; systemStatus:SystemStatus|null
  onRefreshSystem:()=>Promise<void>; onNavigate:(section:NavSection)=>void
}
const tools: {section:NavSection;title:string;description:string}[]=[
  {section:'contracts',title:'Compile a contract',description:'Make a supported business rule executable.'},
  {section:'simulations',title:'Run a simulation',description:'Inspect payment state transitions and modeled failures.'},
  {section:'documents',title:'Reconcile evidence',description:'Compare two sets of synthetic transaction records.'},
  {section:'analysis',title:'Evaluate risk',description:'Calculate exposure and review a sample Guardian decision.'},
  {section:'verification',title:'Review proofs',description:'Inspect verification results and export reports.'},
  {section:'audit',title:'Inspect audit history',description:'Review recorded activity and backend settings.'},
]
export function OverviewSection({workspaceSubject,subjects,systemStatus,onRefreshSystem,onNavigate}:Props) {
  const [counts,setCounts]=useState<{contracts:number|null;proofs:number|null;documents:number|null}>({contracts:null,proofs:null,documents:null})
  const [seed,setSeed]=useState<string|null>(null)
  const [busy,setBusy]=useState(false)
  const [message,setMessage]=useState('')
  const load=useCallback(async()=>{
    setBusy(true)
    const result=await Promise.allSettled([platformApi.listContracts(),platformApi.listProofsBySubject(workspaceSubject),platformApi.listDocuments(),apiClient.get<{state:Record<string,unknown>}>('/demo/state')])
    setCounts({contracts:result[0].status==='fulfilled'?result[0].value.length:null,proofs:result[1].status==='fulfilled'?result[1].value.length:null,documents:result[2].status==='fulfilled'?result[2].value.length:null})
    setSeed(result[3].status==='fulfilled'?String(result[3].value.state.seed??'Unknown'):null)
    setBusy(false)
  },[workspaceSubject])
  useEffect(()=>{void load()},[load])
  async function reset() {
    if(!window.confirm('Reset the demo scenario?'))return
    setMessage('')
    try { const res=await apiClient.post<{state:Record<string,unknown>}>('/demo/reset',{});setSeed(String(res.state.seed??'Unknown'));setMessage('Demo reset.') } catch(err){setMessage(err instanceof Error?err.message:'Reset failed.')}
  }
  return <div className="overview">
    <div className="overview-heading"><div><h1>Verification workbench</h1><p>Choose a task to begin investigating modeled financial behavior.</p></div><button className="site-button secondary" disabled={busy} onClick={()=>void Promise.all([onRefreshSystem(),load()])}><RefreshCw size={16}/>Refresh</button></div>
    <div className="overview-stats">{[['Contracts',counts.contracts],['Subject proofs',counts.proofs],['Evidence records',counts.documents],['Subjects',subjects.length]].map(([label,value])=><div key={label}><span>{label}</span><strong>{value??(busy?'…':'Unavailable')}</strong></div>)}</div>
    <section className="overview-tools"><h2>Choose a workflow</h2><div>{tools.map(tool=><button key={tool.section} onClick={()=>onNavigate(tool.section)}><span><strong>{tool.title}</strong><small>{tool.description}</small></span><ArrowRight size={18}/></button>)}</div></section>
    <section className="overview-seed"><div><h2>Demo scenario</h2><p>Seed: {seed??'Unavailable'} · Database: {systemStatus?.database??'Unknown'}</p></div><button className="site-button secondary" onClick={()=>void reset()}>Reset demo</button>{message&&<p role="status">{message}</p>}</section>
  </div>
}
