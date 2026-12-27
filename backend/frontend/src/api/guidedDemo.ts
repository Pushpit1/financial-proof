import { apiClient } from './client'

export type DemoEvent = 'authorize' | 'capture' | 'refund' | 'fail'
export type Scenario = 'duplicate_capture' | 'early_capture' | 'duplicate_refund'
export interface TraceStep {event: DemoEvent; before: string; after: string; status: 'applied'|'blocked'|'skipped'; reason: string|null}
export interface TraceResult {
  simulation_id:string; seed:number; amount_minor:number; currency:string; final_state:string; final_order_state:string;
  steps:TraceStep[]; violations:string[]
}
export interface GuidedResult {
  scenario:Scenario; rule:string; repair:string; before:TraceResult; after:TraceResult; witness:DemoEvent[];
  original_event_count:number; minimized_event_count:number; verification_id:string; regression_checks_passed:boolean;
  regression_detected:boolean; resolved_violations:string[]; introduced_violations:string[]; repaired:boolean
}
export const replayTrace = (events:DemoEvent[]) => apiClient.post<TraceResult>('/demo/guided/trace',{events})
export const runGuidedDemo = (scenario:Scenario) => apiClient.post<GuidedResult>('/demo/guided/run',{scenario})
