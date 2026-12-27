import { useState } from 'react'
import { ArrowLeft, ArrowRight, Check, CircleAlert, Download, Play, RotateCcw } from 'lucide-react'
import { runGuidedDemo, type GuidedResult, type Scenario } from '../api/guidedDemo'
import { StateDiagram, TraceTable, PaymentStateExplorer } from './PaymentStateExplorer'
import { ComparisonSummary } from './VerificationComparison'

const scenarios:{id:Scenario;title:string;description:string}[]=[
  {id:'duplicate_capture',title:'Duplicate capture',description:'A repeated capture arrives after the payment is captured.'},
  {id:'early_capture',title:'Out-of-order capture',description:'A capture arrives before the authorization event.'},
  {id:'duplicate_refund',title:'Duplicate refund',description:'A repeated refund arrives after the original refund.'},
]
const stages=['Observe failure','Minimize evidence','Replay correction','Compare results']
function download(result:GuidedResult) {
  const data=new Blob([JSON.stringify({scope:'synthetic modeled scenario',...result},null,2)],{type:'application/json'})
  const url=URL.createObjectURL(data)
  const a=document.createElement('a');a.href=url;a.download='financial-proof-'+result.scenario+'.json';a.click()
  setTimeout(()=>URL.revokeObjectURL(url),1000)
}

export function GuidedDemo() {
  const [scenario,setScenario]=useState<Scenario>('duplicate_capture')
  const [result,setResult]=useState<GuidedResult|null>(null)
  const [step,setStep]=useState(0)
  const [busy,setBusy]=useState(false)
  const [error,setError]=useState('')
  async function run() {
    setBusy(true);setError('');setResult(null);setStep(0)
    try {setResult(await runGuidedDemo(scenario))}
    catch(err){setError(err instanceof Error?err.message:'Unable to run demo. Start the supplied backend and retry.')}
    finally{setBusy(false)}
  }
  function choose(id:Scenario){setScenario(id);setResult(null);setError('');setStep(0)}
  return <section className="site-wrap page-body guided-page">
    <div className="page-heading"><h1>From failure to evidence.</h1><p>Run a synthetic payment scenario through the actual state machine, reduce the failing trace, replay a corrected sequence and inspect the verification outcome.</p></div>
    <div className="guided-layout">
      <aside className="guided-sidebar"><h2>Choose a scenario</h2><div className="scenario-options">{scenarios.map(s=><button key={s.id} type="button" aria-pressed={scenario===s.id} disabled={busy} onClick={()=>choose(s.id)}><span><strong>{s.title}</strong><small>{s.description}</small></span>{scenario===s.id&&<Check size={17}/>}</button>)}</div>
        <dl className="guided-meta"><div><dt>Sample payment</dt><dd>₹50.00</dd></div><div><dt>Seed</dt><dd>42</dd></div><div><dt>Execution</dt><dd>Server-side</dd></div></dl>
        <button className="site-button guided-run" disabled={busy} onClick={()=>void run()}><Play size={16}/>{busy?'Running…':result?'Run again':'Run scenario'}</button>
        <p className="example-note">No payment network, account credentials, customer records or persistent transactions are used.</p>
      </aside>
      <div className="guided-result" aria-busy={busy}>
        <nav className="guided-steps" aria-label="Verification stages">{stages.map((name,i)=><button key={name} onClick={()=>setStep(i)} disabled={!result||busy} aria-current={step===i?'step':undefined}><span>{i+1}</span>{name}</button>)}</nav>
        {error&&<div className="demo-error" role="alert"><CircleAlert size={21}/>{error}</div>}
        {!result?<div className="guided-empty"><h2>{busy?'Running backend verification…':'Start with a modeled failure'}</h2><p>{busy?'The server is replaying the scenario and computing evidence.':'Select a scenario and run it to inspect the actual backend result. No sample result is shown until the server responds.'}</p></div>:<>
          {step===0&&<div className="guided-stage"><div className="demo-stage-heading"><h2>{result.before.violations.length?'Invalid transition detected':'No transition violation detected'}</h2><p>{result.rule}</p></div><StateDiagram state={result.before.final_state}/><TraceTable trace={result.before}/></div>}
          {step===1&&<div className="guided-stage"><div className="demo-stage-heading"><h2>Shortest failing prefix</h2><p>The existing counterexample shrinker removes trailing events while the failure still reproduces.</p></div><div className="witness-stats"><div><span>Original events</span><strong>{result.original_event_count}</strong></div><ArrowRight size={22}/><div><span>Witness events</span><strong>{result.minimized_event_count}</strong></div></div><div className="witness-events">{result.witness.map((event,i)=><span key={i}>{event}</span>)}</div><p className="example-note">{result.original_event_count===result.minimized_event_count?'The original sequence is already the shortest failing prefix.':'Trailing events are not necessary to reproduce this transition failure.'}</p></div>}
          {step===2&&<div className="guided-stage"><div className="demo-stage-heading"><h2>Corrected event sequence</h2><p>{result.repair} This changes the sample event sequence, not the payment engine or a real account.</p></div><StateDiagram state={result.after.final_state}/><TraceTable trace={result.after}/></div>}
          {step===3&&<div className="guided-stage"><div className="demo-stage-heading"><h2>{result.repaired?'Scenario corrected':'Correction not verified'}</h2><p>Actual verification-service output comparing the two recorded traces.</p></div><ComparisonSummary before={result.before.violations} after={result.after.violations} resolved={result.resolved_violations} introduced={result.introduced_violations} regressionPassed={result.regression_checks_passed}/><div className="comparison-table"><table><thead><tr><th>Payment result</th><th>Before</th><th>After</th></tr></thead><tbody><tr><td>Final payment state</td><td>{result.before.final_state}</td><td>{result.after.final_state}</td></tr><tr><td>Events executed</td><td>{result.before.steps.filter(s=>s.status==='applied').length}</td><td>{result.after.steps.filter(s=>s.status==='applied').length}</td></tr></tbody></table></div><p className="demo-id">Verification ID: {result.verification_id}</p><button className="site-button secondary demo-small" onClick={()=>download(result)}><Download size={16}/> Download JSON evidence</button></div>}
          <div className="guided-pagination"><button className="site-button secondary demo-small" disabled={step===0} onClick={()=>setStep(i=>i-1)}><ArrowLeft size={15}/> Back</button><span>Step {step+1} of {stages.length}</span>{step<stages.length-1?<button className="site-button demo-small" onClick={()=>setStep(i=>i+1)}>Continue <ArrowRight size={15}/></button>:<button className="site-button secondary demo-small" onClick={()=>setStep(0)}><RotateCcw size={15}/> Review</button>}</div>
        </>}
      </div>
    </div>
    <PaymentStateExplorer/>
  </section>
}
