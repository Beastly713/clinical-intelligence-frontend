import fs from 'node:fs';
import assert from 'node:assert/strict';
import {createWaveformReader} from '../src/engine/waveforms.mjs';
const load=n=>JSON.parse(fs.readFileSync(new URL(n,import.meta.url),'utf8'));
const scenario=load('../src/fixtures/scenario.json'),rows=load('../src/fixtures/observations.json'),[opening,,recovered,archive]=scenario.transitions;
const w=createWaveformReader(rows,scenario);let checks=0;function ck(cond,msg){assert.ok(cond,msg);checks++;}
const s=3005*60;
for(const channel of ['ECG','IMU-C','green_pd1','red_pd2','ir_pd1','EDA','EDA_RAW_COUNTS','TEMP','IMU-W','ENV']){
 const raw=w.read(channel,s,s+2,recovered);ck(raw.length>0&&raw.every(x=>x[1]!==null),'recovered samples');ck(JSON.stringify(raw)===JSON.stringify(w.read(channel,s,s+2,archive)),'archive-only waveform invariance');
 if(!['ECG','IMU-C'].includes(channel))ck(w.read(channel,s,s+2,opening).every(x=>x[1]===null),'pending wrist inaccessible');
}
const t=3120*60+20;ck(w.read('EDA',t,t+10,recovered).every(x=>x[1]===null),'actual gap persists');ck(w.read('ECG',t,t+10,recovered).every(x=>x[1]!==null),'chest unaffected');
ck(w.sample('ECG',600*60,opening)===null,'chest acquisition gap');ck(w.sample('EDA',600*60,opening)!==null,'wrist independent');ck(w.sample('ECG',4320*60,opening)===null,'future tail not revealed');
const med=a=>{const b=[...a].sort((x,y)=>x-y),i=Math.floor(b.length/2);return b.length%2?b[i]:(b[i-1]+b[i])/2;};
for(const m of [5,130,1552,2940,3002,3005,3009,4319]){
 const a=w.read('EDA',m*60,m*60+60,recovered).map(x=>x[1]);const r=rows[m];ck(Math.abs(med(a)-r.eda)<.025,'generated EDA center');ck(Math.abs(med(a.slice(-60))-med(a.slice(0,60))-(r.eda_last-r.eda_first))<.035,'generated EDA endpoints');
 const v=w.read('ECG',m*60,m*60+10,recovered).map(x=>x[1]);let peaks=0;for(let i=1;i<v.length-1;i++)if(v[i]>.7&&v[i]>v[i-1]&&v[i]>=v[i+1])peaks++;ck(Math.abs(peaks-r.hr10[0]/6)<1.6,'illustrative ECG beat frequency');
}
console.log(`PASS: ${checks} waveform checks (repeatability, sample access, recovery, gap retention, EDA and ECG consistency).`);
