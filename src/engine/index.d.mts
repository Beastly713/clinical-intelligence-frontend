// UI-friendly public contract for the supplied JavaScript engine. Source fixture fields
// can be inspected through scenario. No runtime code or external dependencies here.
export type Range = [number, number];
export type NodeRole = 'chest' | 'wrist';
export type SortKey = 'cumulative' | 'peak' | 'duration' | 'recent';
export type MetricKey = 'hr'|'pulse'|'eda'|'move_c'|'move_w'|'skin'|'ambient'|'rh';
export type Rule = {kind?:'M1'|'HR';threshold?:number;movement?:'any'|'low'};
export type RecordData = Record<string, any>;
export interface EvidenceState extends RecordData {id:string;cursor:number;revision:number;note:boolean;recovered:boolean;archive_repaired:boolean;live_assessment:boolean;new_reference:boolean;referenceEffective:number|null;revisionLog:RecordData[];customDocuments:RecordData[];customAssertions:RecordData[];assertionOverrides:Record<string,RecordData>;assertionHistory:Record<string,RecordData[]>;noteDecisions:string[]|null;marks:RecordData[];}
export interface ProjectedRow extends RecordData {m:number;hr:number|null;hr10:(number|null)[];pulse:number|null;ppg10:(number|null)[];eda:number|null;eda_first:number|null;eda_last:number|null;move_c:number|null;move_w:number|null;gyro_c:number|null;gyro_w:number|null;osc_hz:number|null;skin:number|null;ambient:number|null;rh:number|null;context:string;tag:string|null;ecg_seconds:number;wrist_seconds:number;ecg_qualified:number;ppg_qualified:number;pending_seconds:number;margin:number|null;ref:string|null;vector:number[]|null;reason:string|null;}
export interface Episode {id:string;interval:Range;minutes:number;epoch:string|null;cumulative:number|null;peak:number;mean:number;members:number[];score_ids:string[];actual_support_seconds:{ecg:number;wrist:number};}
export interface Coverage {requested_seconds:number;chest_recorded:number;chest_access:number;chest_verified:number;wrist_recorded:number;wrist_access:number;wrist_verified:number;wrist_pending:number;wrist_archive_deficit:number;joint_ecg_ppg_access:number;model_eligible_minutes:number;requested_minutes:number;model_candidate_minutes:number;}
export interface Statistics {count:number;median:number|null;mean:number|null;min:number|null;max:number|null;}
export interface Facts {interval:Range;metrics:Record<MetricKey,Statistics>;coverage:Coverage;}
export interface Investigation extends RecordData {answerability:string;question_id?:string;scope?:Range;facts?:Facts;evidence?:string[];groups?:Episode[];coverage?:Coverage;limitation?:string;narrative?:string;}
export interface Claim {id?:string;section:string;text:string;sources:RecordData[];[key:string]:any;}
export interface Handoff extends RecordData {interval:Range;focus:string;facts:Facts;learned:Episode[];deterministic:Episode[];clinical_occurrences:Record<string,string[]>;manifest:RecordData;report_claims:Claim[];}
export interface Snapshot<T=RecordData> {state:EvidenceState;result:T;asUsed:string;cursor:number;revision:number;}
export interface ArtifactVersion {version:number;asUsed:Snapshot<any>;rule:Rule;claims:Claim[];approval:{version:number;reviewer:string;at:string}|null;savedAt:string;}
export interface Artifact {id:string;kind:string;title:string;current:number;versions:ArtifactVersion[];}
export interface Engine {
 scenario:RecordData;initialState():EvidenceState;checkpoint(id:string):EvidenceState;completed(s:EvidenceState):number;bounds(s:EvidenceState,range?:Range):Range;grid(s:EvidenceState,range?:Range):Range;time(m:number):string;ts(m:number):string;
 project(m:number,s:EvidenceState):ProjectedRow|null;observations(s:EvidenceState,range?:Range):ProjectedRow[];geometry(s:EvidenceState,node:NodeRole,rangeSeconds:Range,level?:'recorded'|'access'|'verified'):Range[];coverage(s:EvidenceState,range?:Range):Coverage;facts(s:EvidenceState,range?:Range):Facts;
 groups(s:EvidenceState,range?:Range,rule?:Rule):Episode[];rank(g:Episode[],by?:SortKey):Episode[];assessments(s:EvidenceState):RecordData[];references(s:EvidenceState):RecordData[];documents(s:EvidenceState):RecordData[];assertions(s:EvidenceState):RecordData[];occurrences(s:EvidenceState,range:Range):Record<string,string[]>;
 extractNote(text:string):{recognized:boolean;document:RecordData|null;candidates:RecordData[]};correctedCandidate():RecordData;quality(s:EvidenceState,m:number):RecordData|null;
 transition(s:EvidenceState,action:{type:string;[key:string]:any}):EvidenceState;block(s:EvidenceState,node:NodeRole,second:number):RecordData|null;resolve(s:EvidenceState,id:string,opts?:{range?:Range;rule?:Rule}):RecordData|null;route(question:string):RecordData|null;
 investigate(s:EvidenceState,q:string|RecordData,opts?:{range?:Range;assessmentId?:string;referenceId?:string;rule?:Rule;compatibleReference?:string}):Investigation;handoff(s:EvidenceState,range:Range,opts?:{focus?:string;rule?:Rule}):Handoff;snapshot<T>(s:EvidenceState,result:T):Snapshot<T>;
}
export function createEvidenceEngine(scenario:RecordData,rows:RecordData[]):Engine;
export type Sample = number|Record<string,number|null>|null;
export interface WaveformReader {sample(channel:string,t:number,state:EvidenceState):Sample;read(channel:string,start:number,end:number,state:EvidenceState,opts?:{rate?:number;maxPoints?:number}):[number,Sample][];}
export function createWaveformReader(rows:RecordData[],scenario:RecordData):WaveformReader;
export function stats(a:(number|null)[]):Statistics;export function mean(a:number[]):number|null;export function median(a:number[]):number|null;export function overlap(a:Range,b:Range):number;export function union(ranges:Range[]):Range[];export function subtract(range:Range,gaps:Range[]):Range[];
export function createArtifact(engine:Engine,state:EvidenceState,result:RecordData,opts:{id:string;kind?:string;title?:string;rule?:Rule}):Artifact;
export function reviseArtifact(artifact:Artifact,claims:Claim[]):Artifact;export function regenerateArtifact(engine:Engine,artifact:Artifact,state:EvidenceState,result:RecordData,rule?:Rule):Artifact;export function approveArtifact(artifact:Artifact,reviewer?:string):Artifact;export function artifactVersion(artifact:Artifact,version?:number):ArtifactVersion|null;
