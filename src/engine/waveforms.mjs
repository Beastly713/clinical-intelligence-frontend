// Pure deterministic waveform fixtures. No dependencies, UI, timers or production DSP.
// Returned values are illustrative generated measurements, not detector-validated records.
const tau=2*Math.PI;
const overlap=(x,a)=>x>=a[0]&&x<a[1];
const gauss=(x,c,w)=>Math.exp(-(((x-c)/w)**2)); // replaced below for JS unary exponent syntax
export function createWaveformReader(rows, scenario){
 const phaseECG=[0],phasePPG=[0];
 const subrate=(r,i,kind)=>kind==='ecg'?(r.hr10[i]??r.hr??75):(r.ppg10[i]??r.raw_pulse);
 for (const r of rows){phaseECG.push(phaseECG.at(-1)+r.hr10.reduce((a,_,i)=>a+subrate(r,i,'ecg')/6,0));phasePPG.push(phasePPG.at(-1)+r.ppg10.reduce((a,_,i)=>a+subrate(r,i,'ppg')/6,0));}
 function phase(m,s,r,kind){const sub=Math.min(5,Math.floor(s/10)),cum=kind==='ecg'?phaseECG:phasePPG;let p=cum[m];for(let i=0;i<sub;i++)p+=subrate(r,i,kind)/6;p+=subrate(r,sub,kind)*(s-sub*10)/60;return p;}
 function sample(channel,t,state){
  const m=Math.floor(t/60),s=t-m*60,r=rows[m];if(!r||t<0||t>=state.cursor*60)return null;
  const c=scenario.channels.find(x=>x.id===channel||x.channels.includes(channel))??(channel==='EDA_RAW_COUNTS'?scenario.channels.find(x=>x.id==='EDA'):null);if(!c)throw Error(`Unknown channel ${channel}`);
  const e=scenario.exceptions; if(c.node==='chest'&&overlap(t,e.acquisition_gap_chest_seconds))return null;
  if(c.node==='wrist'&&(overlap(t,e.acquisition_gap_wrist_seconds)||(!state.recovered&&overlap(t,e.pending_wrist_seconds))))return null;
  // Bounded deterministic noise, no Math.random or dependence on call order.
  const noise=(f)=>Math.sin(t*f+scenario.time.seed%1000)*.63+Math.sin(t*f*1.731+1.2)*.37;
  const art=r.context==='walking';
  if(c.id==='ECG'){
   const p=phase(m,s,r,'ecg')%1;
   return .12*gauss(p,.16,.048)-.13*gauss(p,.31,.015)+1.05*gauss(p,.35,.013)-.24*gauss(p,.39,.018)+.25*gauss(p,.65,.085)+.025*Math.sin(tau*t*.21)+.009*noise(173)+(art?.04*noise(11):0);
  }
  if(c.id==='PPG'){
   const rate=subrate(r,Math.min(5,Math.floor(s/10)),'ppg');const p=((phase(m,s,r,'ppg')-.18*rate/60)%1+1)%1;
   const j=Math.max(0,c.channels.indexOf(channel)),base=[45000,42000,35000,33000,58000,55000][j],amp=[1100,900,650,550,850,700][j];
   const artifact=r.ppg10[Math.min(5,Math.floor(s/10))]===null;
   return Math.max(0,Math.round(base+amp*(gauss(p,.25,.13)+.29*gauss(p,.56,.09)) + 35*noise(119)+(artifact?amp*1.15*noise(13):art?amp*.12*noise(13):0)));
  }
  if(c.id==='EDA'){
   const g=Math.max(0,r.raw_eda_center+r.raw_eda_delta*(s-30)/45+.018*Math.sin(tau*s/5));
   // Illustrative calibration: 0.5 V, 39.2 kohm, 0.125 mV/count; use documented fixture scale only.
   if(channel==='EDA_RAW_COUNTS')return Math.round(g*1e-6*.5*39200/.000125);
   return g;
  }
  if(c.id==='TEMP')return r.skin===null?null:Math.round((r.skin+.012*Math.sin(tau*s/60))*128)/128;
  if(c.id==='ENV')return {temperature:r.ambient,humidity:r.rh};
  if(c.id.startsWith('IMU')){
   const wrist=c.node==='wrist',a=wrist?r.move_w:r.move_c,gyro=wrist?r.gyro_w:r.gyro_c;const p=wrist?.6:0;
   if(a===null)return null;
   const f=art?1.65:.31;
   return {ax:a*Math.sin(tau*f*t+p),ay:a*.65*Math.sin(tau*f*t+1.2+p),az:1+a*.6*Math.cos(tau*f*t+p),gx:gyro*Math.sin(tau*f*t+p),gy:gyro*.7*Math.cos(tau*f*t+p),gz:gyro*.35*Math.sin(tau*f*t+1.8+p)};
  }
  return null;
 }
 function read(channel,start,end,state,{rate=null,maxPoints=100000}={}){
  const c=scenario.channels.find(x=>x.id===channel||x.channels.includes(channel))??(channel==='EDA_RAW_COUNTS'?scenario.channels.find(x=>x.id==='EDA'):null);
  if(!c||end<=start||end-start>60)throw Error('Read one channel, at most 60 seconds');
  const hz=rate??c.rate_hz;if(hz<=0||hz>c.rate_hz)throw Error('Invalid display sampling rate');
  const n0=Math.ceil(start*hz),n1=Math.ceil(end*hz);if(n1-n0>maxPoints)throw Error('Bounded sample request exceeded');
  return Array.from({length:n1-n0},(_,i)=>{const t=(n0+i)/hz;return [t,sample(channel,t,state)]});
 }
 return {sample,read};
}
