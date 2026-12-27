import { useState } from 'react'
import { ArrowRight, RotateCcw } from 'lucide-react'
import { replayTrace, type DemoEvent, type TraceResult } from '../api/guidedDemo'

const STATES = ['created','authorized','captured','refunded'] as const
const EVENTS:DemoEvent[] = ['authorize','capture','refund','fail']

export function StateDiagram({state}:{state:string}) {
  return <div className="state-diagram" aria-label={'Current payment state: '+state}>
    <div className="state-track">{STATES.map((s,i)=><div className="state-segment" key={s}><div className={'state-node '+(state===s?'active':'')} aria-current={state===s?'step':undefined}>{state===s&&<span className="state-dot"/>}{s}</div>{i<STATES.length-1&&<div className="state-arrow"><span>{EVENTS[i]}</span><ArrowRight size={19}/></div>}</div>)}</div>
    <div className="failed-track"><span>created or authorized → fail</span><div className={'state-node '+(state==='failed'?'active':'')}>failed</div></div>
  </div>
}

export function TraceTable({trace}:{trace:TraceResult}) {
  return <div className="trace-table">
    {trace.steps.length===0?<p className="trace-empty">No events yet. The payment is in the created state.</p>:<ol>{trace.steps.map((step,index)=><li key={index}><span className="trace-number">{index+1}</span><div className="trace-detail"><strong>{step.event}</strong><span>{step.before} → {step.after}</span>{step.reason&&<p>{step.reason}</p>}</div><span className={'trace-status '+step.status}>{step.status}</span></li>)}</ol>}
    <div className="trace-foot"><span>Final payment: <strong>{trace.final_state}</strong></span><span>Order: <strong>{trace.final_order_state}</strong></span></div>
  </div>
}

export function PaymentStateExplorer() {
  const [events,setEvents]=useState<DemoEvent[]>([])
  const [trace,setTrace]=useState<TraceResult|null>(null)
  const [busy,setBusy]=useState(false)
  const [error,setError]=useState('')
  const state=trace?.final_state??'created'
  async function append(event:DemoEvent) {
    if(busy||events.length>=8||trace?.violations.length)return
    setBusy(true);setError('')
    const next=[...events,event]
    try { const result=await replayTrace(next);setTrace(result);setEvents(next) }
    catch(err){setError(err instanceof Error?err.message:'Trace replay could not complete.')}
    finally{setBusy(false)}
  }
  function reset(){setEvents([]);setTrace(null);setError('')}
  return <section className="explorer-panel">
    <div className="demo-section-heading"><div><h2>Interactive payment state machine</h2><p>Choose an event, including invalid ones. The backend replays the complete synthetic sequence and stops at the first rejected transition.</p></div><button className="site-button secondary demo-small" disabled={busy} onClick={reset}><RotateCcw size={15}/> Reset</button></div>
    <StateDiagram state={state}/>
    <div className="event-controls"><span>Try an event</span><div>{EVENTS.map(event=><button key={event} type="button" className="event-button" disabled={busy||events.length>=8||Boolean(trace?.violations.length)} onClick={()=>void append(event)}>{event}</button>)}</div></div>
    <div aria-live="polite" className="trace-feedback">{busy?'Replaying on the backend…':trace?.violations.length?'Rejected transition. Reset to try another sequence.':events.length>=8?'Eight-event limit reached. Reset to start a new trace.':trace?'Backend replay completed.':'Start with any event; all data is synthetic.'}</div>
    {error&&<p role="alert" className="demo-error">{error}</p>}
    {trace?<TraceTable trace={trace}/>:<p className="trace-empty">No events recorded.</p>}
  </section>
}
