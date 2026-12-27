import type { VerificationResponse } from '../types/verification'
import { CheckCircle2, CircleAlert } from 'lucide-react'

export function ComparisonSummary({before,after,resolved,introduced,regressionPassed}:{
  before:string[];after:string[];resolved:string[];introduced:string[];regressionPassed:boolean
}) {
  return <div className="comparison-summary">
    <div className="comparison-columns">
      <div className="comparison-card"><span className="comparison-label">Before correction</span><strong>{before.length}</strong><span>{before.length===1?'Recorded violation':'Recorded violations'}</span>{before.length>0&&<ul>{before.map(v=><li key={v}>{v.replaceAll('_',' ')}</li>)}</ul>}</div>
      <div className="comparison-card"><span className="comparison-label">After correction</span><strong>{after.length}</strong><span>{after.length===1?'Recorded violation':'Recorded violations'}</span>{after.length>0&&<ul>{after.map(v=><li key={v}>{v.replaceAll('_',' ')}</li>)}</ul>}</div>
    </div>
    <dl className="comparison-facts"><div><dt>Resolved</dt><dd>{resolved.length}</dd></div><div><dt>New violations</dt><dd>{introduced.length}</dd></div><div><dt>Remaining</dt><dd>{after.length}</dd></div></dl>
    <div className={'demo-verdict '+(regressionPassed&&after.length===0?'success':'caution')}>
      {regressionPassed&&after.length===0?<CheckCircle2 size={20}/>:<CircleAlert size={20}/>}
      <div><strong>{regressionPassed?(after.length===0?'No remaining violations in these snapshots':'No new violations; existing violations remain'):'Regression detected'}</strong><p>The comparison evaluates supplied snapshot evidence. It is not a universal correctness guarantee.</p></div>
    </div>
  </div>
}
function display(value:unknown) {return value===null||value===undefined?'—':typeof value==='object'?JSON.stringify(value):String(value)}
export function VerificationComparison({result}:{result:VerificationResponse}) {
  const {before,after,comparison}=result
  return <div className="comparison-summary">
    <ComparisonSummary before={before.violations} after={after.violations} resolved={comparison.resolved_violations} introduced={comparison.introduced_violations} regressionPassed={result.result.passed}/>
    <div className="comparison-table"><table><thead><tr><th>Changed field</th><th>Before</th><th>After</th></tr></thead><tbody>{comparison.changes.map(change=><tr key={change.field}><td>{change.field.replaceAll('_',' ')}</td><td>{display(change.before)}</td><td>{display(change.after)}</td></tr>)}</tbody></table>{!comparison.changes.length&&<p>No differences reported.</p>}</div>
  </div>
}
