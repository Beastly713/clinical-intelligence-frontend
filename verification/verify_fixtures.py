"""Independent compact assertions on generated fixtures. No frontend, dependencies or generator imports."""
from pathlib import Path
import json,math,hashlib,re
from statistics import mean,median,stdev
from datetime import datetime,timedelta
P=Path(__file__).resolve().parent
F=P.parent/'src'/'fixtures'
s=json.loads((F/'scenario.json').read_text()); rows=json.loads((F/'observations.json').read_text()); ex=json.loads((P/'expected.json').read_text())
checks=0
def ck(cond,msg):
 global checks
 if not cond:raise AssertionError(msg)
 checks+=1
def near(a,b,eps=.0011):return abs(a-b)<=eps
start=datetime.fromisoformat(s['time']['start']);states={x['id']:x for x in s['transitions']};docs={d['id']:d for d in s['docs']};refs={r['id']:r for r in s['reference_choices']};A={a['id']:a for a in s['assessments']};exceptions=s['exceptions']
ck(len(rows)==4365 and [r['m'] for r in rows]==list(range(4365)),'unique minute grid')
ck(start+timedelta(minutes=4320)==datetime.fromisoformat('2026-12-03T08:00:00+05:30'),'72h course')
ck([d['rate_hz'] for d in s['channels']]==[512,200,200,4,1,200,1],'acquisition rates')
def available(m,st):return st['recovered'] or rows[m]['pending_seconds']==0
def margin(m,st):
 r=rows[m];return (r['margin_new'] if st['new_reference'] and m>=4330 else r['margin']) if available(m,st) else None
for r in rows:
 m=r['m'];h=r['hr'];g=r['eda'];p=r['pulse'];hr=[v for v in r['hr10'] if v is not None];pp=[v for v in r['ppg10'] if v is not None]
 ck(0<=r['ecg_seconds']<=60 and 0<=r['wrist_seconds']<=60,'sample support')
 ck(r['ecg_qualified']==len(hr) and r['ppg_qualified']==len(pp),'quality count')
 ck((h is None and len(hr)==0) or (len(hr)>=5 and near(h,median(hr)) and 45<h<125),'HR support and plausible fixture envelope')
 ck((p is None and len(pp)<5) or (len(pp)>=5 and near(p,median(pp)) and 45<p<125),'PPG support')
 ck(g is None or (g>=0 and r['eda_first']>=0 and r['eda_last']>=0 and near(g,(r['eda_first']+r['eda_last'])/2)),'conductance endpoints')
 ck(r['margin'] is None or (m>=10 and len(hr)>=5 and len(pp)>=5 and g is not None),'model gate')
 if r['skin'] is not None:ck(29<r['skin']<36 and 18<r['ambient']<29 and 0<r['rh']<100,'thermal fixture envelope')
for a in A.values():
 ck(a['acclim'][1]==a['recording'][0] and a['recording'][1]-a['recording'][0]==5 and a['acclim'][1]-a['acclim'][0]==5,'assessment durations')
 h=[z['hr'] for z in a['slots']];eligible=[z for z in a['slots'] if z['paired']];ck(median(h)==a['general_hr'],'descriptive reference')
 ck(len(eligible)==a['paired_count'],'paired count')
 for z in a['slots']:
  r=rows[z['m']];ck(r['hr']==z['hr'] and r['eda']==z['eda'] and z['paired']==(r['ppg_qualified']>=5),'assessment observation join')
 if len(eligible)>=3:ck(near(mean(z['hr'] for z in eligible),a['classifier_hr']) and near(mean(z['eda'] for z in eligible),a['classifier_eda']),'classifier mean')
 else:ck(a['classifier_hr'] is None and a['classifier_eda'] is None,'insufficient paired slots')
ck(A['A04']['general_hr']-refs['REF-G01']['hr']==-12,'matched change')
for a in s['assertions']:
 d=docs[a['source_id']];lo,hi=a['span'];ck(d['text'][lo:hi]==a['quote'],'exact source span');ck(a['occurrence_time'][0]<=a['occurrence_time'][1]<=a['documented_m'],'chronology');ck(a['source_version']==d['version'],'source version');ck(a['published']==d['published'],'publish state')
 for stamp in re.findall(r'\b\d{2}:\d{2}\b',a['quote']):
  # Check clock labels correspond to event bound or documented action duration. Last drink included.
  mins=a.get('activity_interval',a['occurrence_time']); clocklabels={(start+timedelta(minutes=m)).strftime('%H:%M') for m in range(mins[0],mins[1]+1)}
  ck(stamp in clocklabels,'literal source clock '+a['id']+' '+stamp)
for block in s['block_examples']:
 h=block['header'];digest=hashlib.sha256(json.dumps(h,sort_keys=True,separators=(',',':')).encode()).hexdigest();ck(digest==block['descriptor_sha256'],'descriptor digest');ck(h['id']==f"B-{h['node'][0].upper()}-{h['second']:06}",'block identity');mp=next(z for z in s['clock_maps'] if z['id']==h['map_id']);ck(abs((h['native_tick_us']-mp['native_start_us'])/(1+mp['drift_ppm']/1e6)-h['second']*1e6)<1,'native mapping')
for a in s['hrv']:
 nn=a['nn_ms'];ck(len(nn)==a['nn_count'] and 300<=min(nn)<=max(nn)<=2000,'NN support');ck(near(a['rmssd'],math.sqrt(mean((b-a)**2 for a,b in zip(nn,nn[1:])))) and near(a['sdnn'],stdev(nn)),'HRV arithmetic')
for k,st in states.items():
 x=ex[k]; n=st['cursor'];expected_pos=[m for m in range(n) if margin(m,st) is not None and margin(m,st)>=0];got=[]
 for g in x['episodes']:
  a,b=g['interval'];mm=list(range(a,b));vals=[margin(m,st) for m in mm];got+=mm;ck(g['members']==mm and all(v is not None and v>=0 for v in vals),'contiguous positive membership');ck(g['minutes']==len(vals) and near(sum(vals),g['cumulative']) and max(vals)==g['peak'] and near(mean(vals),g['mean']),'episode arithmetic');ck(all((m>=4330 and st['new_reference'])==(g['epoch']=='REF-M02') for m in mm),'epoch partition')
  for neighbor in (a-1,b):
   if 0<=neighbor<n and not(st['new_reference'] and ((neighbor<4330)!=(a<4330))):ck(margin(neighbor,st) is None or margin(neighbor,st)<0,'maximal contiguous group')
 ck(got==expected_pos,'every positive minute exactly once')
 for sort,ids in x['ranks'].items():
  gs=[g for g in x['episodes'] if g['epoch']=='REF-M01'];score=lambda g: {'cumulative':g['cumulative'],'peak':g['peak'],'duration':g['minutes'],'recent':g['interval'][0]}[sort];ck(ids==[g['id'] for g in sorted(gs,key=lambda g:(-score(g),-g['peak'],-g['interval'][0],g['id']))],'alternate rank')
 for name,lo,hi in [('coverage_full',0,n),('coverage_day3',2880,4320)]:
  rr=rows[lo:hi];cv=x[name];c=sum(z['ecg_seconds'] for z in rr);w=sum(z['wrist_seconds'] for z in rr);pending=sum(z['pending_seconds'] for z in rr) if not st['recovered'] else 0;arc=sum(z['archive_only_seconds'] for z in rr) if not st['archive_repaired'] else 0
  ck(cv['chest_access']==c and cv['wrist_access']==w-pending and cv['wrist_verified']==w-pending-arc,'coverage independently summed')
  ck(cv['model_eligible_minutes']==sum(margin(m,st) is not None for m in range(lo,hi)),'eligibility denominator')
 for q in x['investigations']:
  if 'facts' in q:
   lo,hi=q['facts']['interval'];rr=rows[lo:hi]
   for metric,agg in q['facts']['metrics'].items():
    vals=[r[metric] for r in rr if r[metric] is not None and (metric in ('hr','move_c') or available(r['m'],st))];ck(len(vals)==agg['count'],'D2 count');ck(not vals and agg['median'] is None or bool(vals) and near(median(vals),agg['median']),'D2 median')
  for i in q['evidence']:
   if re.match(r'^(HR|EDA|PPG)-\d{4}$',i):ck(0<=int(i.split('-')[1])<n,'D2 observation ID')
   elif i.startswith('DOC'):ck(any(a['id']==i and (a['published'] or st['note']) for a in s['assertions']),'D2 clinical source link')
   elif i.startswith('REF'):ck(i in refs,'reference link')
   elif i.startswith('B-'):ck(any(b['header']['id']==i for b in s['block_examples']),'block link')
   elif i.startswith('MAP'):ck(any(b['id']==i for b in s['clock_maps']),'clock link')
   elif i.startswith('A'):ck(i in A,'assessment link')
   else:ck(any(g['id']==i for g in q.get('groups',[])),'scoped group evidence')
 for name in ['handoff','alternate_handoff']:
  h=x[name];lo,hi=h['interval'];manifest=h['manifest'];ck(manifest['as_used_state']==k,'artifact revision binding');ck(manifest['episode_ids']==[g['id'] for g in h['learned']+h['deterministic']],'independent selection manifest')
  ids=manifest['clinical_assertion_ids'];ck(len(ids)==len(set(ids)) and all(any(a['id']==i and (a['published'] or st['note']) for a in s['assertions']) for i in ids),'admitted clinical evidence')
  for occ,ids in h['clinical_occurrences'].items():ck(all(any(a['id']==i and a['occurrence_id']==occ for a in s['assertions']) for i in ids),'occurrence deduplication')
 for key,gg in x['deterministic_anchor'].items():
  th,mv=key.split('-');expected=[r['m'] for r in rows[3000:3012] if r['hr'] is not None and r['hr']>=int(th) and (mv=='any' or r['context']!='walking')];ck([m for g in gg for m in g['members']]==expected,'feature predicate')
ck(ex['S0']['coverage_day3']['wrist_access']==86270 and ex['S2']['coverage_day3']['wrist_access']==86390,'120 seconds recovered; actual gap preserved')
ck(ex['S2']['episodes']==ex['S3']['episodes'],'archive-only does not change scores/groups')
ck(ex['S0']['investigations'][8]['facts']['coverage']['wrist_access']==360 and ex['S2']['investigations'][8]['facts']['coverage']['wrist_access']==480,'saved versus current coverage')
ck(ex['S0']['investigations'][9]['qualifying_minutes']==6 and ex['S2']['investigations'][9]['qualifying_minutes']==8,'recovery grouping')
ck(ex['S2']['handoff']['clinical_occurrences']['MED-ADMIN03']==['DOC12-M1','DOC15-M4'],'dedupe administration')
ck(ex['S0']['investigations'][7]['answerability']=='not_available' and ex['S1']['investigations'][7]['answerability']=='qualified','publication affects D2')
print(f'PASS: {checks:,} assertions across {len(rows):,} minute records, {len(states)} snapshots, {len(s["questions"])} question recipes, {len(s["assertions"])} source assertions.')
print('Scope: fixture integrity and arithmetic only; not clinical validation, DSP or deployed model testing.')
