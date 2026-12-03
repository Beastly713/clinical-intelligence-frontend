// Versioned local artifacts: preserve evidence snapshots, edits and review identity.
const copy=x=>JSON.parse(JSON.stringify(x));
export function createArtifact(engine,state,result,{id,kind='investigation',title,rule={}}={}){
 if(!id)throw Error('Caller must supply a unique local artifact ID');
 return {id,kind,title:title??(kind==='handoff'?'Longitudinal handoff':'Evidence investigation'),current:1,versions:[{version:1,asUsed:engine.snapshot(state,result),rule:copy(rule),claims:copy(result.report_claims??[]),approval:null,savedAt:new Date().toISOString()}]};
}
export function reviseArtifact(artifact,claims){if(artifact.kind!=='handoff')throw Error('Only handoffs are editable');const a=copy(artifact),v=a.versions.at(-1);a.current++;a.versions.push({...copy(v),version:a.current,claims:copy(claims),approval:null,savedAt:new Date().toISOString()});return a;}
export function regenerateArtifact(engine,artifact,state,result,rule={}){const a=copy(artifact);a.current++;a.versions.push({version:a.current,asUsed:engine.snapshot(state,result),claims:copy(result.report_claims??[]),rule:copy(rule),approval:null,savedAt:new Date().toISOString()});return a;}
export function approveArtifact(artifact,reviewer='Clinician'){if(artifact.kind!=='handoff')throw Error('Only handoffs can be approved');const a=copy(artifact),v=a.versions.at(-1);v.approval={version:v.version,reviewer,at:new Date().toISOString()};return a;}
export function artifactVersion(a,version=a.current){return a.versions.find(v=>v.version===version)??null;}
