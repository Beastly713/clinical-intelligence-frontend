"""Deterministic Stage 3 case builder. Python 3.10+, standard library only."""
from pathlib import Path
from datetime import datetime,timedelta,timezone
from statistics import median,mean,stdev
import math,random,json,hashlib
P=Path(__file__).resolve().parent
START=datetime(2026,11,30,8,tzinfo=timezone(timedelta(hours=5,minutes=30)))
N=4320; TAIL=45; END=N+TAIL
SEED=20261203

def ts(m): return (START+timedelta(minutes=m)).isoformat()
def sec(s): return (START+timedelta(seconds=s)).isoformat()
def save(name,data): (P/name).write_text(json.dumps(data,ensure_ascii=False,separators=(',',':'))+'\n')
def rnd(x): return round(x,3)
# Explicit minute overrides: interval, HR, EDA median, EDA endpoint delta, prepared margins, context.
# Scores are fictional already-centered margins, not estimator calls.
patterns=[
 ('E01',130,[94,96,98,95],[6.0,6.3,6.6,6.2],[.6,.8,.7,.4],[.8,1.2,1.6,.7],'quiet_seated'),
 ('E02',460,[100,102],[6.5,6.8],[.6,.7],[2.4,2.1],'low_movement'),
 ('E03',760,[91],[6.8],[.9],[2.7],'low_movement'),
 ('E04',1550,[96,98,99,97,94],[6.3,6.6,6.9,6.6,6.1],[.5,.8,.9,.6,.4],[1.0,1.4,1.8,1.2,.7],'quiet_seated'),
 ('E05',1860,[104,107,103],[5.7,6.0,5.8],[.3,.6,.3],[.4,.9,.3],'walking'),
 ('E06',2230,[89,91],[6.8,7.0],[.7,.9],[1.4,2.0],'low_movement'),
 ('E07',2680,[93,94,90],[6.0,6.4,6.1],[.5,.6,.3],[.8,1.0,.5],'low_movement'),
 ('E08',2940,[87],[6.8],[1.1],[3.4],'quiet_seated'),
 ('REC',3002,[99,92,89,95,97,96,92,90],[6.5,7.0,7.2,7.3,7.5,7.4,7.0,6.6],[.7,.8,.6,.7,.9,.6,.5,.3],[1.4,2.1,1.3,1.9,2.4,1.6,1.1,.8],'low_movement'),
 ('E10',3048,[104,106],[5.9,6.0],[.5,.4],[.9,.6],'walking'),
 ('E11',3450,[89,90,88],[6.1,6.5,6.3],[.5,.7,.4],[.8,1.3,.7],'low_movement'),
 ('E12',4010,[85,87],[6.5,6.7],[.7,.8],[.9,1.2],'low_movement'),
 ('LIVE',4335,[82,84],[5.2,5.5],[.5,.6],[1.1,1.4],'low_movement'),
]
# boundaries m: all half-open; minute UTC offset is fixed throughout case.
ass_defs=[('A01',0,[86,88,87,89,90],[4.0,4.2,4.1,4.3,4.4],5,'initial'),('A02',1440,[82,83,81,82,84],[3.8,4.0,3.9,4.1,4.2],5,'followup'),('A03',2100,[81,82,83,82,81],[4.2,4.3,4.1,4.2,4.0],2,'limited'),('A04',2880,[75,77,76,78,76],[3.5,3.6,3.7,3.8,3.9],5,'followup'),('A05',4320,[74,75,76,75,77],[3.4,3.5,3.6,3.7,3.8],5,'live')]
# special negative model segments and exact clinical anchor surroundings
special={}
for name,s,hrs,gs,ds,ms,ctx in patterns:
 for j,h in enumerate(hrs): special[s+j]=(h,gs[j],ds[j],ms[j],ctx,name)
for j,(h,g) in enumerate(zip([80,96],[4.2,4.5])):special[3000+j]=(h,g,.1,[-1.2,-.4][j],'low_movement','anchor_before')
for j,(h,g) in enumerate(zip([88,85],[5.9,5.4])):special[3010+j]=(h,g,-.4,-.8,'low_movement','anchor_after')
for s,hrs in [(350,[99,102,105,103,98]),(1610,[97,101,104,101]),(3180,[99,103,105,101,98])]:
 for j,h in enumerate(hrs):special[s+j]=(h,4.0+j*.12,.1,-1.1,'walking','hr_only')
# PPG quality excludes M1; ECG remains accepted; margin latent omitted.
for j,h in enumerate([96,98,100,97]):special[3200+j]=(h,5.4,.2,None,'walking','ppg_gate')
ass_slots={}
for aid,s,hs,gs,good,kind in ass_defs:
 for i in range(5):
  special[s+i]=(hs[0]+(0.4 if i<2 else 0),gs[0],0,None if aid=='A01' else -.7,'quiet_seated',aid+'_acclim')
  m=s+5+i; special[m]=(hs[i],gs[i],.04,None if aid=='A01' else -.7,'quiet_seated',aid); ass_slots[m]=(aid,i,i<good)
# source deficits are in course seconds. wrist gap truly not recorded. archive-only still accessible via broker.
pending=[3005*60,3007*60]; gap=[3120*60+20,3120*60+30]; archive=[3300*60,3302*60]
chest_gap=[600*60,602*60] # actual acquisition gap, ECG and chest IMU absent
# no other physical gap needed; chest gap separately demonstrates independence.
def overlap(a,b,c,d):return max(0,min(b,d)-max(a,c))
def support(m,interval):return 60-overlap(m*60,(m+1)*60,*interval)
# smoothed baseline and correlated but not identical physiological variation.
rng=random.Random(SEED); slow=0; eslow=0; rows=[]
for m in range(END):
 d=m/1440; local=(m+480)%1440; night=local<360 or local>=1380
 # daily walking/activity episodes; deterministic context with no claim of sleep inferred.
 walking=any(a<=local<b for a,b in [(420,435),(720,735),(1020,1035)])
 slow=.94*slow+rng.uniform(-.8,.8); eslow=.96*eslow+rng.uniform(-.055,.055)
 h=87-3.6*min(d,3.1)+(-7 if night else 0)+(9 if walking else 0)+2*math.sin(2*math.pi*(local-500)/1440)+slow
 g=4.5-.26*min(d,3.1)+(.4 if walking else 0)+eslow+.22*math.sin(local/92)
 ctx='walking' if walking else ('overnight_low_movement' if night else 'low_movement')
 delta=.12*math.sin(m/7)+rng.uniform(-.11,.11); margin=-.6-.5*abs(math.sin(m/47))-.18*abs(slow); label=None
 if m in special:h,g,delta,margin,ctx,label=special[m]
 # brief transition ramps adjacent to explicit overrides, never change a prepared core window
 elif any(m+k in special and special[m+k][-1] not in {a[0] for a in ass_defs} for k in (-2,-1,1,2)):
  k=min((k for k in (-2,-1,1,2) if m+k in special),key=abs); sh,sg,*_=special[m+k]; w=.42 if abs(k)==1 else .18; h=h*(1-w)+sh*w;g=g*(1-w)+sg*w
 h=rnd(h);g=rnd(max(.6,g));delta=rnd(delta); pp=rnd(h+0.8*math.sin(m*.41))
 c=support(m,chest_gap); w=support(m,gap); p=support(m,pending); ar=support(m,archive)
 ppg_good=not(3200<=m<3204 or (m in ass_slots and not ass_slots[m][2]))
 # 10-second acquisition gap violates EDA 90% support; ECG independent.
 ecg_good=c==60; eda_good=w>=54; ppg_good=ppg_good and w>=50
 ppg_sub=[True]*6 if ppg_good else [True,False,False,True,False,True]
 if w==50:ppg_sub=[True,True,False,True,True,True] # 5/6 qualify; no EDA acceptance
 ecg_sub=[ecg_good]*6
 # selected qualified 10s summaries; median exactly h; 60/rate RR median contract.
 hsub=[rnd(h+x) if ecg_good else None for x in [-.4,.2,0,0,-.2,.4]]
 psub=[rnd(pp+x) if ok else None for x,ok in zip([-.4,.2,0,0,-.2,.4],ppg_sub)]
 # 5 qualifying at gap: pulse median actually derived from admitted summaries
 pp=rnd(median([x for x in psub if x is not None])) if sum(ppg_sub)>=5 else None
 movement=rnd((.19+.03*abs(math.sin(m*.2))) if ctx=='walking' else (.009+.012*abs(math.sin(m*.1))))
 wristmov=rnd(movement*1.25+(.005 if ctx=='walking' else .004))
 skin=rnd(32.6+.37*math.sin(2*math.pi*(local-850)/1440)+.15*math.sin(m/105)+.16*(g-4)/3)
 ambient=rnd(24.3+.85*math.sin(2*math.pi*(local-810)/1440)+.12*math.sin(m/70)); rh=rnd(47-2*(ambient-24)+.8*math.sin(m/98))
 # actual future acquisition is not visible before live clock; base reference begins at m10.
 eligible=m>=10 and ecg_good and sum(ppg_sub)>=5 and eda_good and margin is not None
 # live tail scores are prepared under both supported reference choices; never compare across epochs
 row=dict(m=m,hr=h if ecg_good else None,hr10=hsub,pulse=pp,ppg10=psub,eda=g if eda_good else None,eda_first=rnd(g-delta/2) if eda_good else None,eda_last=rnd(g+delta/2) if eda_good else None,move_c=movement if c else None,move_w=wristmov if w else None,gyro_c=rnd(movement*95) if c else None,gyro_w=rnd(wristmov*110) if w else None,osc_hz=5.2 if 1860<=m<1863 else None,skin=skin if w else None,ambient=ambient if w else None,rh=rh if w else None,context=ctx,tag=label,raw_eda_center=g,raw_eda_delta=delta,raw_pulse=rnd(h+0.8*math.sin(m*.41)),ecg_seconds=c,wrist_seconds=w,ppg_qualified=sum(ppg_sub),ecg_qualified=sum(ecg_sub),margin=rnd(margin) if eligible else None,margin_new=([.8,1.3][m-4335] if 4335<=m<4337 else rnd(-.8-.3*abs(math.sin(m/17)))) if eligible and m>=4330 else None,pending_seconds=60-p,archive_only_seconds=60-ar)
 rows.append(row)
# general reference median and model reference mean; use same compatible per-minute general HR estimates.
assessments=[]
for aid,s,hs,gs,good,kind in ass_defs:
 slots=[{'m':s+5+j,'hr_id':f'HR-{s+5+j:04}','eda_id':f'EDA-{s+5+j:04}','ppg_id':f'PPG-{s+5+j:04}','hr':hs[j],'eda':gs[j],'paired':j<good,'reason':None if j<good else 'optical contact artifact: fewer than 5 qualified subwindows'} for j in range(5)]
 assessments.append(dict(id=aid,acclim=[s,s+5],recording=[s+5,s+10],condition='documented seated',adherence='complete',interruption=None,kind=kind,slots=slots,general_hr=median(hs),classifier_hr=mean(hs[:good]) if good>=3 else None,classifier_eda=mean(gs[:good]) if good>=3 else None,paired_count=good,available_at=s+10))
refs=[dict(id='REF-G01',assessment='A01',policy='descriptive median',hr=88,epoch='R01',version=1,effective=10),dict(id='REF-M01',assessment='A01',policy='classifier mean paired',hr=88,eda=4.2,epoch='R01',version=1,effective=10),dict(id='REF-G02',assessment='A05',policy='descriptive median',hr=75,epoch='R02',version=1,effective=4330),dict(id='REF-M02',assessment='A05',policy='classifier mean paired',hr=75.4,eda=3.6,epoch='R02',version=1,effective=4330)]
# clinical sources and exact spans (ASCII text makes offset semantics identical in JS/Python)
docs=[]; assertions=[]
def doc(id,title,cls,at,body,items,publish=True):
 docs.append(dict(id=id,version=1,title=title,source_class=cls,documented_m=at,text=body,published=publish))
 for i,item in enumerate(items):
  phrase,concept,lo,hi,kind,action,occ,status=item
  x=body.index(phrase);assertions.append(dict(id=f'{id}-M{i+1}',source_id=id,source_version=1,span=[x,x+len(phrase)],quote=phrase,concept=concept,occurrence_time=[lo,hi],precision='exact' if lo==hi else 'approximate',documented_m=at,experiencer='patient',attribution=kind,action_status=action,occurrence_id=occ,assertion_status=status,structural='matched',semantic='supported',review='accepted' if publish else 'candidate',published=publish,version=1))
def e(q,c,m,k='clinician_observed',a='not_applicable',o=None,status='present',hi=None):return(q,c,m,m if hi is None else hi,k,a,o or c+'-'+str(m),status)
doc('DOC01','Admission assessment','clinician_note',12,'Patient reports last alcohol use at 23:00 on 29 November. Reports anxiety and nausea at admission. Mild hand tremulousness observed. Oriented during interview; no hallucinations reported.',[e('last alcohol use at 23:00 on 29 November','last alcohol use',-540,'patient_reported'),e('Reports anxiety and nausea at admission','anxiety and nausea',0,'patient_reported'),e('Mild hand tremulousness observed','hand tremulousness',0),e('no hallucinations reported','hallucinations',0,'patient_reported',status='negated')])
doc('DOC02','Morning nursing observation','nursing_note',140,'At 10:10 the patient reported sweating and unease. Seated during observation. At 10:10 water offered and taken.',[e('reported sweating and unease','sweating and unease',130,'patient_reported'),e('water offered and taken','oral hydration',130,a='completed')])
doc('DOC03','Medication order','structured_order',145,'Withdrawal medication (lorazepam) ordered at 10:25 by treating clinician.',[e('lorazepam) ordered at 10:25','lorazepam',145,'structured_record','ordered','MED-ORDER01')])
doc('DOC04','Medication administration','structured_administration',160,'Lorazepam administration completed at 10:40 per medication administration record.',[e('Lorazepam administration completed at 10:40','lorazepam',160,'structured_record','completed','MED-ADMIN01')])
doc('DOC05','Evening review','nursing_note',470,'At 15:40 the patient reported restlessness. At 15:45 hand tremulousness observed. Later reported nausea improving.',[e('reported restlessness','restlessness',460,'patient_reported'),e('hand tremulousness observed','hand tremulousness',465),e('reported nausea improving','nausea improving',465,'patient_reported',hi=470)])
doc('DOC06','Overnight report','patient_report',770,'I woke up feeling sweaty around 20:38 to 20:42.',[e('feeling sweaty around 20:38 to 20:42','sweating',758,'patient_reported',hi=762)])
doc('DOC07','Day 2 ward observation','nursing_note',1560,'At 09:50 patient reported sweating while seated. At 09:55 nurse observed mild hand tremulousness. No vomiting observed during this review.',[e('reported sweating while seated','sweating',1550,'patient_reported'),e('observed mild hand tremulousness','hand tremulousness',1555),e('No vomiting observed','vomiting',1555,status='negated')])
doc('DOC08','Day 2 activity','structured_observation',1864,'Walked in corridor from 15:00 to 15:03 with staff. Patient reported feeling tired afterward.',[e('Walked in corridor from 15:00 to 15:03','walking',1860,'clinician_observed',hi=1863),e('reported feeling tired afterward','fatigue',1863,'patient_reported')])
doc('DOC09','Day 2 medication review','structured_order',2240,'Scheduled medication was held at 21:20 after clinician review; administration not performed.',[e('medication was held at 21:20','withdrawal medication',2240,'structured_record','held','MED-HELD01')])
doc('DOC10','Day 3 seated follow-up','clinician_note',2892,'Completed follow-up seated assessment. Patient reports less nausea than admission, but intermittent sweating persists.',[e('less nausea than admission','nausea improving',2890,'patient_reported'),e('intermittent sweating persists','intermittent sweating',2890,'patient_reported')])
doc('DOC11','Day 3 check-in','patient_report',3000,'At 10:00 I felt sweaty and uneasy while sitting.',[e('At 10:00 I felt sweaty and uneasy','sweating and unease',3000,'patient_reported',o='SYM-D3-EXACT')])
doc('DOC12','Day 3 administration','structured_administration',3013,'Lorazepam administered at 10:12 as recorded on the medication administration record.',[e('Lorazepam administered at 10:12','lorazepam',3012,'structured_record','completed','MED-ADMIN03')])
doc('DOC13','Day 3 hydration and reassessment','nursing_note',3055,'Patient walked in corridor at 10:48. Oral fluids taken at 10:52. At 10:55 patient reported less unease.',[e('walked in corridor at 10:48','walking',3048),e('Oral fluids taken at 10:52','oral hydration',3052,a='completed'),e('reported less unease','unease improving',3055,'patient_reported')])
doc('DOC14','Overnight progress','clinician_note',4020,'Patient described intermittent sweating around 02:48 to 02:52. No new nausea reported at review.',[e('intermittent sweating around 02:48 to 02:52','sweating',4008,'patient_reported',hi=4012),e('No new nausea reported','nausea',4020,'patient_reported',status='negated')])
doc('DOC15','Day 3 nursing addendum','nursing_note',3020,'Patient recalled feeling uneasy between 09:57 and 09:59. At 10:00 patient reported sweating and unease. Nurse observed mild hand tremulousness at 10:08. Lorazepam administration at 10:12 confirmed from the medication record. No hallucinations reported at review.',[e('feeling uneasy between 09:57 and 09:59','unease',2997,'patient_reported',o='SYM-D3-APPROX',hi=2999),e('At 10:00 patient reported sweating and unease','sweating and unease',3000,'patient_reported',o='SYM-D3-EXACT'),e('mild hand tremulousness at 10:08','hand tremulousness',3008),e('Lorazepam administration at 10:12 confirmed','lorazepam',3012,'documentary_confirmation','completed','MED-ADMIN03'),e('No hallucinations reported at review','hallucinations',3020,'patient_reported',status='negated')],False)
# Exact activity duration is distinct from uncertainty in event time.
for a in assertions:
 if a['source_id']=='DOC08' and a['concept']=='walking':
  a.update(occurrence_time=[1860,1860],precision='exact',activity_interval=[1860,1863])
# Candidate version of first extraction: ambiguous precision corrected in review; not admitted until corrected.
# keep final canonical span and explicit candidate revision in metadata.
# Note: time strings in every source checked separately; see chronology below.
channels=[('ECG','chest','MAX30005',512,'mV',['lead_I_like']),('IMU-C','chest','ICM-42688-P',200,'g / deg/s',['ax','ay','az','gx','gy','gz']),('PPG','wrist','MAX86173',200,'ADC counts',['green_pd1','green_pd2','red_pd1','red_pd2','ir_pd1','ir_pd2']),('EDA','wrist','tinyGSR v3',4,'µS',['dc_skin_conductance']),('TEMP','wrist','TMP117',1,'°C',['skin_surface']),('IMU-W','wrist','ICM-42688-P',200,'g / deg/s',['ax','ay','az','gx','gy','gz']),('ENV','wrist','ambient sensor',1,'°C / %RH',['temperature','humidity'])]
scenario=dict(schema='stage3-case-1',patient=dict(id='P014',display='Case P-014',age=44,sex='male',setting='Supervised inpatient withdrawal monitoring',course_id='COURSE014',last_alcohol_reported=ts(-540),background='Patient-reported prolonged heavy alcohol use; admitted for supervised withdrawal care. Intermittent sweating, unease and mild tremulousness documented. No severe complication is scripted. Clinical team manages withdrawal separately.'),time=dict(start=ts(0),timezone='Asia/Kolkata',history_minutes=N,tail_minutes=TAIL,default_cursor=N,default_range=[2880,N],interval='half-open; minutes relative to start, source seconds relative to start',seed=SEED),channels=[dict(id=i,node=n,sensor=s,rate_hz=r,unit=u,channels=c,config='CFG01') for i,n,s,r,u,c in channels],clock_maps=[dict(id='MAP-C1',node='chest',epoch='BOOT-C1',native_start_us=12000000,drift_ppm=8,uncertainty_ms=4,version=1),dict(id='MAP-W1',node='wrist',epoch='BOOT-W1',native_start_us=47000000,drift_ppm=-12,uncertainty_ms=8,version=1)],reference_choices=refs,assessments=assessments,model=dict(id='M1-PREPARED-01',recipe='R5_mean_GBT_pooled / GBT_mean_pooled_global',threshold=None,margin_definition='prepared already-centered fictional margin; no deployed threshold or inference',cadence_s=60,predicate='margin >= 0',group_gap_s=0,features=['HR','HR-Hr','EDA-Gr','EDA_last-EDA_first']),deterministic_rule=dict(id='RULE-HR-01',version=1,threshold=95,movement='any',min_minutes=1,max_gap=0),exceptions=dict(pending_wrist_seconds=pending,acquisition_gap_wrist_seconds=gap,acquisition_gap_chest_seconds=chest_gap,archive_only_wrist_seconds=archive,ppg_gate_minutes=[3200,3204],limited_assessment='A03'),docs=docs,assertions=assertions,extraction_correction=dict(id='DOC15-M1',candidate_version=0,candidate_time=[2998,2998],candidate_semantic='needs review',corrected_time=[2997,2999],corrected_version=1),transitions=[dict(id='S0',state='opening',cursor=N,note=False,recovered=False,archive_repaired=False,live_assessment=False,new_reference=False),dict(id='S1',state='note published',cursor=N,note=True,recovered=False,archive_repaired=False,live_assessment=False,new_reference=False),dict(id='S2',state='originals recovered',cursor=N,note=True,recovered=True,archive_repaired=False,live_assessment=False,new_reference=False),dict(id='S3',state='archive verified',cursor=N,note=True,recovered=True,archive_repaired=True,live_assessment=False,new_reference=False),dict(id='S4',state='assessment completed',cursor=4330,note=True,recovered=True,archive_repaired=True,live_assessment=True,new_reference=False),dict(id='S5',state='new reference selected',cursor=4345,note=True,recovered=True,archive_repaired=True,live_assessment=True,new_reference=True)],patterns=[dict(id=i,interval=[s,s+len(h)],context=c) for i,s,h,g,d,ms,c in patterns])
# Derivation utilities: source records are compressed ranges, not materialized seconds.
def projected(m,state):
 r=dict(rows[m]); pending_missing=r['pending_seconds']>0 and not state['recovered'];
 if pending_missing:
  for k in ['pulse','eda','eda_first','eda_last','move_w','gyro_w','osc_hz','skin','ambient','rh','margin','margin_new']:r[k]=None
  r['ppg10']=[None]*6;r['ppg_qualified']=0
 if m>=4330 and state['new_reference']:r['margin']=r['margin_new'];r['ref']='REF-M02'
 else:r['ref']='REF-M01' if m>=10 else None
 ref=next((x for x in refs if x['id']==r['ref']),None)
 r['vector']=[r['hr'],rnd(r['hr']-ref['hr']),rnd(r['eda']-ref['eda']),rnd(r['eda_last']-r['eda_first'])] if ref and r['margin'] is not None else None
 r['reason']=None if r['margin'] is not None else ('reference not yet effective' if m<10 else 'pending wrist original' if pending_missing else 'ECG unavailable' if r['hr'] is None else 'PPG eligibility' if r['ppg_qualified']<5 else 'EDA support' if r['eda'] is None else 'assessment context / prepared score unavailable')
 return r

def groups(state,lo=0,hi=N,kind='M1',threshold=95,movement='any'):
 result=[]; active=[]
 def flush():
  if not active:return
  a,b=active[0],active[-1]; vals=[r['margin'] for r in active] if kind=='M1' else [r['hr'] for r in active];
  result.append(dict(id=f'{kind}-{a["m"]:04}-{b["m"]+1:04}'+(f'-{a["ref"]}' if kind=='M1' else ''),interval=[a['m'],b['m']+1],minutes=len(active),epoch=a['ref'] if kind=='M1' else None,cumulative=rnd(sum(vals)) if kind=='M1' else None,peak=max(vals),mean=rnd(mean(vals)),members=[r['m'] for r in active],score_ids=[f'M1-{r["m"]:04}-{r["ref"]}' for r in active] if kind=='M1' else [],actual_support_seconds={'ecg':sum(r['ecg_seconds'] for r in active),'wrist':sum(r['wrist_seconds']-(r['pending_seconds'] if not state['recovered'] else 0) for r in active)}))
  active.clear()
 for m in range(lo,min(hi,state['cursor'])):
  r=projected(m,state); ok=(r['margin'] is not None and r['margin']>=0) if kind=='M1' else (r['hr'] is not None and r['hr']>=threshold and (movement=='any' or r['context'] in ('quiet_seated','low_movement','overnight_low_movement')))
  if not ok or (active and kind=='M1' and active[-1]['ref']!=r['ref']):flush()
  if ok:active.append(r)
 flush();return result

def coverage(state,lo,hi):
 hi=min(hi,state['cursor']); duration=max(0,(hi-lo)*60); a,b=lo*60,hi*60
 c=duration-overlap(a,b,*chest_gap); w=duration-overlap(a,b,*gap); p=0 if state['recovered'] else overlap(a,b,*pending); arc=0 if state['archive_repaired'] else overlap(a,b,*archive)
 return dict(requested_seconds=duration,chest_recorded=c,chest_access=c,chest_verified=c,wrist_recorded=w,wrist_access=w-p,wrist_verified=w-p-arc,wrist_pending=p,wrist_archive_deficit=p+arc,joint_ecg_ppg_access=duration-overlap(a,b,*chest_gap)-overlap(a,b,*gap)-p,model_eligible_minutes=sum(projected(m,state)['margin'] is not None for m in range(lo,hi)),requested_minutes=hi-lo,model_candidate_minutes=max(0,hi-max(lo,10)))
def facts(state,lo,hi):
 rr=[projected(m,state) for m in range(lo,min(hi,state['cursor']))]; out={}
 for k in ['hr','pulse','eda','move_c','move_w','skin','ambient','rh']:
  a=[r[k] for r in rr if r[k] is not None];out[k]=dict(count=len(a),median=rnd(median(a)) if a else None,mean=rnd(mean(a)) if a else None,min=min(a) if a else None,max=max(a) if a else None)
 return dict(interval=[lo,hi],metrics=out,coverage=coverage(state,lo,hi))
def rank(g,by='cumulative'):
 return [x['id'] for x in sorted(g,key=lambda x: (-({'cumulative':x['cumulative'],'peak':x['peak'],'duration':x['minutes'],'recent':x['interval'][0]}[by]),-x['peak'],-x['interval'][0],x['id']))]
def admitted(state,lo,hi):
 # dedupe only supported occurrence identities, include all source mentions in resolver
 aa=[a for a in assertions if (a['published'] or state['note']) and a['documented_m']<=state['cursor'] and (lo<=a['occurrence_time'][0]<hi or a['occurrence_time'][0]<lo<=a['occurrence_time'][1])]; result={}
 for a in aa:result.setdefault(a['occurrence_id'],[]).append(a['id'])
 return result
# representative clock and block locators. Digests hash deterministic descriptor, NOT real raw-record bytes.
block_examples=[]
for node,s in [('chest',3005*60),('wrist',3005*60),('wrist',3120*60+19),('wrist',3300*60)]:
 mp=scenario['clock_maps'][0 if node=='chest' else 1];counts={c['id']:c['rate_hz'] for c in scenario['channels'] if c['node']==node}; header={'id':f'B-{node[0].upper()}-{s:06}','node':node,'second':s,'native_tick_us':round(mp['native_start_us']+s*1e6*(1+mp['drift_ppm']/1e6)),'map_id':mp['id'],'sample_counts':counts,'configuration':'CFG01','seed':SEED}; digest=hashlib.sha256(json.dumps(header,sort_keys=True,separators=(',',':')).encode()).hexdigest();block_examples.append(dict(header=header,descriptor_sha256=digest,digest_scope='fixture descriptor only',mapped_time=sec(s)))
scenario['block_examples']=block_examples
scenario['source_inventory']={'identity_format':'B-{C|W}-{course_second:06d}', 'session':'COURSE014','config':'CFG01','block_span_seconds':1,'recorded_extent_rule':'[0,cursor*60) subtract actual acquisition gaps per source','native_tick_formula':'round(native_start_us + course_second * 1e6 * (1+drift_ppm/1e6))','digest_rule':'SHA256 compact sorted ASCII JSON of descriptor header; fixture only, not original payload','receipt_rule':'normal blocks L0..L4; pending wrist source retained, L0..L4 absent before S2; archive-only blocks L0..L3 before S3; gap never gets an ID/receipt','historical_receipts':'derive event times as block_end+0.1/0.2/0.3/1.0/3.0s for normal historical blocks; for pending blocks use S2 transition wall time + offsets; archive-only L4 at S3; receipt issue time not event time','representative_transfers':[{'interval':pending,'node':'wrist','originals':120,'before':'source durable only; BLE interruption; no L0','after':'L0/L1/L2 then L3 then L4; original IDs unchanged','transition':'S2'},{'interval':archive,'node':'wrist','originals':120,'before':'L3, broker accessible; L4 absent','after':'L4 without feature recomputation','transition':'S3'}]}
scenario['quality_contract']={'source_support':'exact seconds from source inventory ranges; never confuse with accepted feature interval or accepted event counts','ecg':'6 qualified subwindows unless missing chest; each accepted 10s summary carries median RR = 60 / hr10, actual count prepared as round(hr10/6), not detector output','ppg':'each non-null ppg10 is qualified; null means unavailable or rejected; 5 of 6 required for minute estimate; raw access may still exist','eda':'median and endpoints accepted when original support >=54s and each 15s endpoint >=13.5s; wrist 10s internal acquisition gap violates total support, though endpoints remain supported','movement':'per-node magnitude descriptor, not inferred rest; accepted partial minute must expose source support','temperature':'local skin surface; partial support explicit','score':'paired reference, ECG and PPG >=5 subwindows, EDA accepted, compatible clock/config; prepared score unavailable before first reference','support':'feature valid support is prepared, not measured detector result; full source access is not quality acceptance'}
scenario['live']={'initial_cursor':4320,'end_cursor':4365,'clock':'virtual event time; real-time display by default, presenter can advance; reveal only complete minutes below cursor','default_buffer_seconds':20,'assessment':'A05','assessment_playback_speed':60,'reference_selection_effective_minute':4330,'reference_selection_requires_completed':'A05','current_source_status':'both connected at opening; past pending originals awaiting indexed recovery; do not depict historical disconnection as current live status','presenter_transition_clock':'at opening cursor plus elapsed virtual seconds; S1/S2/S3 occur at current as-of, not retroactive event time'}
scenario['research_basis']={'authority':'Blueprint v1.9 section 11; study-specific denominators, not patient metrics','preservation':{'reference':[2240,2390],'proposed':[2390,2390],'joint_seconds_reference':[1050,1200],'joint_seconds_proposed':[1190,1200],'total_runs':44},'personalization':{'MAE_bpm':[26.21,22.97,13.74,2.03],'other_participant_MAE':9.44,'evaluable':10},'M1':{'CA_BA':93.68,'binary_BA':96.66,'AUROC_baseline':98.47,'participants':14,'windows':529,'binary_windows':300},'D2':{'questions':120,'cases':24,'strict':[58,109,109],'consequential_errors':[62,11,0],'grounded_precision':[78.5,96.8,99.4],'numerical_correctness':[82.4,97.3,90.5]}}

# compact HRV accepted 5 minute sequence (illustrative NN intervals from same minute HR values). No patient-level clinical inference.
hrv=[]
for a in assessments:
 for m in [a['recording'][0]]:
  rr=[]
  for j in range(m,m+5):
   h=rows[j]['hr'];n=round(h)
   rr.extend([rnd(60000/h+16*math.sin(2*math.pi*k/9)+5*math.sin(k*1.3)) for k in range(n)])
  hrv.append(dict(id=f'HRV-{a["id"]}',interval=[m,m+5],nn_ms=rr,nn_count=len(rr),rmssd=rnd(math.sqrt(mean([(b-a)**2 for a,b in zip(rr,rr[1:])]))),sdnn=rnd(stdev(rr)),method='prepared NN-qualified 5-minute observation; illustrative waveform not detector validation',support_seconds=300))
scenario['hrv']=hrv
# investigations are typed recipes; expected computed results from same functions.
qs=[
 ('Q01','Q1','What ECG heart rate was recorded during 10:00–10:12 on Day 3?',['heart rate during selected interval','ECG and coverage'],'timeline',[3000,3012],'observations','HR'),
 ('Q02','Q1','Why is learned evidence unavailable during the elevated-movement interval at 13:20 on Day 3?',['PPG quality','model eligibility'],'quality',[3200,3204],'observations','M1'),
 ('Q03','Q2','How did Day 3 seated heart rate differ from the initial assessment?',['compare seated assessments','follow-up HR'],'assessment',[2885,2890],'matched','A04'),
 ('Q04','Q2','How did the first selected Day 3 episode differ from the personal reference?',['episode vs reference','compare HR and EDA'],'episode',[3002,3005],'passive','REF-G01'),
 ('Q05','Q3','Were earlier compatible learned-pattern episodes present on Day 2?',['similar episodes yesterday','earlier M1 episodes'],'episode',[1440,2880],'episodes','M1'),
 ('Q06','Q3','Which ECG HR observations meet the 95 bpm review rule during 10:00–10:12?',['HR threshold findings','deterministic episodes'],'timeline',[3000,3012],'episodes','RULE-HR-01'),
 ('Q07','Q4','What was recorded between the 10:00 symptom report and completed administration at 10:12?',['symptom to administration','between symptom and medication'],'event',[3000,3012],'anchored','SYM-D3-EXACT|MED-ADMIN03'),
 ('Q08','Q4','What happened between the recalled onset around 09:57–09:59 and the 10:12 administration?',['approximate onset','uncertain anchor'],'event',[2997,3012],'uncertain','SYM-D3-APPROX|MED-ADMIN03'),
 ('Q09','Q1','How much wrist evidence was accessible in the 10:02–10:10 interval?',['recording coverage','recovered evidence'],'recording',[3002,3010],'observations','Wrist'),
 ('Q10','Q3','How are the learned episodes grouped within 10:02–10:10?',['episode grouping','recovery episode'],'episode',[3002,3010],'episodes','M1')]
scenario['questions']=[dict(id=i,family=f,question=q,aliases=al,entry=entry,interval=span,operation=op,target=target,tools=['query_observations','analyze_intervals','resolve_evidence']+(['query_clinical_events'] if f=='Q4' else []),scope_patient='P014') for i,f,q,al,entry,span,op,target in qs]
def answer(q,state):
 lo,hi=q['interval'];op=q['operation'];r=dict(question_id=q['id'],state=state['id'],scope=[lo,hi],answerability='supported',evidence=[])
 if op=='matched':
  a=next(x for x in assessments if x['id']==q['target']);r.update(target=a['general_hr'],reference=88,difference=a['general_hr']-88,comparison='matched seated',evidence=['A01',a['id'],'REF-G01'])
 elif op=='passive':
  f=facts(state,lo,hi);h=f['metrics']['hr']['median'];g=f['metrics']['eda']['median'];r.update(facts=f,comparison='passive descriptive',hr_difference=rnd(h-88),eda_model_reference_difference=rnd(g-4.2) if g is not None else None,evidence=['REF-G01','REF-M01']+[f'HR-{m:04}' for m in range(lo,hi)]+[f'EDA-{m:04}' for m in range(lo,hi) if projected(m,state)['eda'] is not None])
 elif op=='episodes':
  kind='M1' if q['target']=='M1' else 'HR';gg=groups(state,lo,hi,kind);r.update(groups=gg,qualifying_minutes=sum(g['minutes'] for g in gg),coverage=coverage(state,lo,hi),evidence=[g['id'] for g in gg])
 elif op=='uncertain':
  if not state['note']:r.update(answerability='not_available',limitation='Addendum not published. No supported recalled-onset anchor.');return r
  r.update(answerability='qualified',anchor_bounds=[2997,2999],possible_interval=[2997,3012],certain_interval=[2999,3012],facts=facts(state,2999,3012),evidence=['DOC15-M1','DOC12-M1']+[f'HR-{m:04}' for m in range(2999,3012) if projected(m,state)['hr'] is not None]+[f'EDA-{m:04}' for m in range(2999,3012) if projected(m,state)['eda'] is not None],limitation='No unique onset; compute only shared certain interval, not an exact onset-to-administration duration.')
 else:
  r.update(facts=facts(state,lo,hi),evidence=[f'HR-{m:04}' for m in range(lo,hi) if projected(m,state)['hr'] is not None]);
  if q['target']=='M1':r['evidence'] += [f'PPG-{m:04}' for m in range(lo,hi)];r.update(reasons=[projected(m,state)['reason'] for m in range(lo,hi)],answerability='qualified',limitation='Accepted ECG is independent of PPG qualification. No M1 score is available.')
  if op=='anchored':r['evidence']+=['DOC11-M1','DOC12-M1']+[f'EDA-{m:04}' for m in range(lo,hi) if projected(m,state)['eda'] is not None];r['limitation']='Temporal association only; does not establish medication effect.'
  if q['target']=='Wrist':r['evidence']+=['B-W-180300','MAP-W1'];r['answerability']='qualified' if not state['recovered'] else 'supported'
 return r
expected={}
for state in scenario['transitions']:
 g=groups(state,0,state['cursor']); gr=groups(state,2880,min(N,state['cursor'])); hh=groups(state,3000,3012,'HR');
 expected[state['id']]=dict(coverage_full=coverage(state,0,state['cursor']),coverage_day3=coverage(state,2880,N),episodes=g,ranks={by:rank([x for x in g if x['epoch']=='REF-M01'],by) for by in ['cumulative','peak','duration','recent']},day3_ranks=rank(gr),deterministic_anchor={str(th)+'-'+mv:groups(state,3000,3012,'HR',th,mv) for th in [90,95,100] for mv in ['any','low']},investigations=[answer(q,state) for q in scenario['questions']],handoff=dict(interval=[2880,N],facts=facts(state,2880,N),assessments=['A04'],reference='A01',learned=gr,deterministic=groups(state,2880,N,'HR'),clinical_occurrences=admitted(state,2880,N),selected_categories=['coverage','physiology','assessments','learned','deterministic','clinical','limitations'],excluded_categories=['outside scope','unpublished assertions','unaccepted measurements']),alternate_handoff=dict(interval=[3000,3012],facts=facts(state,3000,3012),learned=groups(state,3000,3012),deterministic=hh,clinical_occurrences=admitted(state,3000,3012)))
for state in scenario['transitions']:
 x=expected[state['id']];x['deterministic_context']={str(th)+'-'+mv:groups(state,3000,3052,'HR',th,mv) for th in [90,95,100] for mv in ['any','low']}
# Readable verification answers from typed facts; the app must compose using active query results.
for state in scenario['transitions']:
 x=expected[state['id']]
 for ans in x['investigations']:
  qid=ans['question_id']; f=ans.get('facts',{}); met=f.get('metrics',{}); cov=f.get('coverage',ans.get('coverage',{}));
  if qid=='Q03':text=f"Follow-up seated ECG HR was {ans['target']} bpm versus {ans['reference']} bpm initially ({ans['difference']:+g} bpm). Same documented condition; no causal claim."
  elif qid=='Q04':text=f"Selected episode median ECG HR was {met['hr']['median']} bpm ({ans['hr_difference']:+g} bpm versus descriptive reference); median EDA was {met['eda']['median']} µS ({ans['eda_model_reference_difference']:+g} µS versus classifier EDA reference). Passive descriptive comparison, not matched assessment."
  elif qid in ['Q05','Q06','Q10']:text=f"{len(ans['groups'])} qualifying groups totaling {ans['qualifying_minutes']} minutes under the selected predicate. See constituent observations and grouping boundaries."
  elif qid=='Q08' and ans['answerability']=='not_available':text=ans['limitation']
  elif qid=='Q08':text=f"Recalled onset is bounded 09:57–09:59. The certain interval 09:59–10:12 contains {met['hr']['count']} accepted HR minutes, median {met['hr']['median']} bpm; no exact onset-to-administration duration is asserted."
  elif qid=='Q02':text=f"ECG HR remains accepted in {met['hr']['count']} minutes (median {met['hr']['median']} bpm), but optical qualification fails; M1 is unavailable, not negative."
  elif qid=='Q09':text=f"Wrist originals accessible for {cov['wrist_access']} of {cov['requested_seconds']} requested seconds; {cov['wrist_pending']} seconds pending. ECG HR remains independently available."
  else:text=f"{met['hr']['count']} accepted ECG HR minutes (median {met['hr']['median']} bpm); {met['eda']['count']} accepted EDA minutes (median {met['eda']['median']} µS). Wrist access {cov['wrist_access']}/{cov['requested_seconds']} seconds."+(' This is temporal association only; medication effect is not established.' if qid=='Q07' else '')
  ans['example_narrative']=text
 for key in ['handoff','alternate_handoff']:
  h=x[key];lo,hi=h['interval'];h['manifest']={'requested_interval':[lo,hi],'as_used_state':state['id'],'physiology_selector':{'type':'accepted minute records','range':[lo,hi],'metrics':['HR','PPG','EDA','MOVE-C','MOVE-W','TEMP','ENV']},'recording_selector':{'type':'source range','range_seconds':[lo*60,hi*60],'nodes':['chest','wrist']},'assessment_ids':[a['id'] for a in assessments if lo<=a['recording'][0] and a['available_at']<=hi and a['available_at']<=state['cursor']],'reference_ids':['REF-G01','REF-M01'],'episode_ids':[g['id'] for g in h['learned']+h['deterministic']],'clinical_assertion_ids':[i for ids in h['clinical_occurrences'].values() for i in ids],'excluded':['out-of-scope observations','unpublished or unaccepted assertions','unaccepted features (retain exclusion reasons)','model ineligible windows (not negative)']}
# One fully specified report snapshot and alternate scope are accessible through the same manifest.
for state in scenario['transitions']:
 for key in ['handoff','alternate_handoff']:
  h=expected[state['id']][key];lo,hi=h['interval'];c=h['facts']['coverage'];f=h['facts']['metrics'];manifest=h['manifest'];ev=manifest['clinical_assertion_ids'];gs=h['learned'];dg=h['deterministic'];r=state['id'];rngid=f'{lo}-{hi}-{r}'
  claims=[{'id':'COV-'+rngid,'section':'Monitoring coverage','text':f"ECG source access {c['chest_access']}/{c['requested_seconds']} s; wrist source access {c['wrist_access']}/{c['requested_seconds']} s; verified wrist archive {c['wrist_verified']} s. Model eligible {c['model_eligible_minutes']}/{c['model_candidate_minutes']} candidate minutes.",'sources':[{'type':'recording_selector','range_seconds':[lo*60,hi*60],'nodes':['chest','wrist']}]}, {'id':'PHY-'+rngid,'section':'Physiological observations','text':f"Median ECG HR {f['hr']['median']} bpm over {f['hr']['count']} accepted minute estimates; EDA median {f['eda']['median']} µS over {f['eda']['count']} accepted minutes. These are passive interval summaries, not matched assessments.",'sources':[{'type':'observation_selector','range':[lo,hi],'metrics':['HR','EDA']}]}, {'id':'EP-'+rngid,'section':'Learned and deterministic review','text':f"{len(gs)} learned groups spanning {sum(g['minutes'] for g in gs)} qualifying minutes; {len(dg)} independent HR-rule groups spanning {sum(g['minutes'] for g in dg)} qualifying minutes. Ranking is pattern preference, not clinical urgency.",'sources':[{'type':'episode','id':g['id']} for g in gs+dg]}]
  if 'A04' in manifest['assessment_ids']:claims.append({'id':'ASSESS-'+rngid,'section':'Matched assessment','text':'Day 3 seated ECG HR median 76 bpm versus initial 88 bpm (−12 bpm). Same documented seated procedure; not evidence of treatment efficacy.','sources':[{'type':'assessment','id':'A04'},{'type':'reference','id':'REF-G01'}]})
  for occurrence,ids in h['clinical_occurrences'].items():
   a=next(z for z in assertions if z['id']==ids[0]); bounds=a['occurrence_time'];label=f'{ts(bounds[0])[:16]}' if bounds[0]==bounds[1] else f'{ts(bounds[0])[:16]}–{ts(bounds[1])[11:16]}'
   claims.append({'id':'CLIN-'+occurrence+'-'+r,'section':'Documented clinical chronology','text':f"{label}: {a['concept']} ({a['attribution']}; {a['assertion_status']}; action {a['action_status']}).",'sources':[{'type':'assertion','id':i} for i in ids]})
  claims.append({'id':'LIMIT-'+rngid,'section':'Interpretation boundaries','text':'Documented symptoms and interventions provide context; temporal association does not establish causality. Recording gaps, eligibility exclusions and uncertain event timing remain visible in the evidence manifest.','sources':[{'type':'recording_selector','range_seconds':[lo*60,hi*60],'nodes':['chest','wrist']}]})
  h['report_claims']=claims
# exact clinical anchor strings for source file use
(P/'DOC15_nursing_addendum.txt').write_text(next(d['text'] for d in docs if d['id']=='DOC15')+'\n')
save('scenario.json',scenario);save('observations.json',rows);save('expected.json',expected)
print('Generated',len(rows),'minute records,',len(assertions),'assertions,',len(docs),'documents,',len(assessments),'assessments')
for k in ['S0','S2','S3']:
 x=expected[k];print(k,x['coverage_day3'],[(e['interval'],e['cumulative']) for e in x['episodes'] if 3000<=e['interval'][0]<3012])
