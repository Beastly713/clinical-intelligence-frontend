import { useEffect, useMemo, useRef, useState } from 'react';
import { createRoot } from 'react-dom/client';
import { BrowserRouter, Link, Navigate, Route, Routes, useLocation, useNavigate } from 'react-router-dom';
import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import * as echarts from 'echarts';
import uPlot from 'uplot';
import 'uplot/dist/uPlot.min.css';
import {
  Activity, AlertCircle, Archive, ArrowLeft, ArrowUpRight, BarChart3, BookOpen, BrainCircuit,
  Check, ChevronDown, ClipboardCheck, Clock3, FileText, FlaskConical, History, Info, Layers3,
  Link2, ListFilter, Menu, Microscope, Pause, Play, Plus, Printer, Radio, RefreshCw, Search,
  Settings2, ShieldCheck, SlidersHorizontal, Sparkles, Stethoscope, Table2, Target, Upload,
  Waves, X, Zap,
} from 'lucide-react';
import { scenario, engine, waveform } from './data';
import {
  approveArtifact, artifactVersion, createArtifact, regenerateArtifact, reviseArtifact,
} from './engine/index.mjs';
import type { Artifact, Handoff, Investigation, Episode, Facts, Range, EvidenceState } from './engine/index.d.mts';
import './design-tokens.css';
import './app.css';
import nursingNote from './fixtures/DOC15_nursing_addendum.txt?raw';

type Period = '1h' | '6h' | '24h' | 'course' | 'custom';
type DrawerMode = 'investigate' | 'evidence';
type MonitorTab = 'timeline' | 'live';

type Store = {
  evidence: EvidenceState;
  period: Period;
  range: Range;
  viewport: Range;
  selectedInterval: Range;
  selectedEpisodeId: string | null;
  selectedAssessmentId: string;
  sort: 'cumulative' | 'peak' | 'duration' | 'recent';
  rule: { threshold: number; movement: 'any' | 'low' };
  monitorTab: MonitorTab;
  livePaused: boolean;
  markedIntervals: Range[];
  drawer: { open: boolean; mode: DrawerMode; scope: Range; questionId: string | null; sourceId: string | null; history: { questionId: string; result: Investigation }[] };
  presenterOpen: boolean;
  noteText: string;
  savedInvestigations: { id: string; questionId: string; snapshot: any; result: Investigation }[];
  artifacts: Artifact[];
  handoff: { result: Handoff | null; range: Range; focus: string; edits: Record<string, string> };
  set: (patch: Partial<Store>) => void;
  apply: (action: { type: string; [key: string]: any }) => void;
  reset: () => void;
  openDrawer: (scope?: Range, questionId?: string | null, sourceId?: string | null) => void;
};

const initialEvidence = engine.initialState();

const useApp = create<Store>()(persist((set, get) => ({
  evidence: initialEvidence,
  period: '24h',
  range: [2880, 4320],
  viewport: [2995, 3015],
  selectedInterval: [3002, 3005],
  selectedEpisodeId: null,
  selectedAssessmentId: 'A04',
  sort: 'cumulative',
  rule: { threshold: 95, movement: 'any' },
  monitorTab: 'timeline',
  livePaused: false,
  markedIntervals: [],
  drawer: { open: false, mode: 'investigate', scope: [2880, 4320], questionId: null, sourceId: null, history: [] },
  presenterOpen: false,
  noteText: '',
  savedInvestigations: [],
  artifacts: [],
  handoff: { result: null, range: [2880, 4320], focus: 'Complete review', edits: {} },
  set: (patch) => set(patch),
  apply: (action) => {
    const next = engine.transition(get().evidence, action);
    set({ evidence: next });
  },
  reset: () => set({
    evidence: engine.initialState(), period: '24h', range: [2880, 4320], viewport: [2995, 3015],
    selectedInterval: [3002, 3005], selectedEpisodeId: null, selectedAssessmentId: 'A04',
    sort: 'cumulative', rule: { threshold: 95, movement: 'any' }, monitorTab: 'timeline', livePaused: false,
    markedIntervals: [], drawer: { open: false, mode: 'investigate', scope: [2880, 4320], questionId: null, sourceId: null, history: [] },
    presenterOpen: false, noteText: '', savedInvestigations: [], artifacts: [], handoff: { result: null, range: [2880, 4320], focus: 'Complete review', edits: {} },
  }),
  openDrawer: (scope = get().selectedInterval, questionId = null, sourceId = null) => set({ drawer: { ...get().drawer, open: true, mode: sourceId ? 'evidence' : 'investigate', scope, questionId, sourceId } }),
}), {
  name: 'clinical-intelligence-workspace',
  partialize: (s) => ({
    evidence: s.evidence, period: s.period, range: s.range, viewport: s.viewport, selectedInterval: s.selectedInterval,
    selectedEpisodeId: s.selectedEpisodeId, selectedAssessmentId: s.selectedAssessmentId, sort: s.sort, rule: s.rule,
    monitorTab: s.monitorTab, livePaused: s.livePaused, markedIntervals: s.markedIntervals, noteText: s.noteText, savedInvestigations: s.savedInvestigations,
    artifacts: s.artifacts, handoff: s.handoff,
  }),
}));

const patient = scenario.patient;
const navItems = [
  { path: '/overview', label: 'Overview', icon: BarChart3 },
  { path: '/monitoring', label: 'Monitoring', icon: Activity },
  { path: '/assessments', label: 'Assessments', icon: ClipboardCheck },
  { path: '/clinical-records', label: 'Clinical records', icon: FileText },
  { path: '/handoff', label: 'Handoff', icon: BookOpen },
  { path: '/recording', label: 'Recording & evidence', icon: Archive },
];

function fmt(n: number | null | undefined, digits = 1) { return n == null || !Number.isFinite(n) ? '—' : n.toFixed(digits); }
function padRange(r: Range) { return `${engine.time(r[0])} – ${engine.time(r[1])}`; }
function shortTime(m: number) { return engine.time(m).replace(/^\d{2} /, ''); }
function duration(r: Range) { return `${Math.max(0, r[1] - r[0])} min`; }
function pct(a: number, b: number) { return b ? Math.min(100, Math.max(0, (a / b) * 100)) : 0; }
function initials() { return patient.display.replace('Case ', '').slice(0, 1); }

function IconButton({ label, children, onClick, active = false, className = '' }: { label: string; children: React.ReactNode; onClick?: () => void; active?: boolean; className?: string }) {
  return <button type="button" aria-label={label} title={label} onClick={onClick} className={`icon-button ${active ? 'is-active' : ''} ${className}`}>{children}</button>;
}

function Button({ children, onClick, variant = 'secondary', disabled = false, className = '', type = 'button' }: { children: React.ReactNode; onClick?: () => void; variant?: 'primary' | 'secondary' | 'quiet' | 'danger'; disabled?: boolean; className?: string; type?: 'button' | 'submit' }) {
  return <button type={type} onClick={onClick} disabled={disabled} className={`button button-${variant} ${className}`}>{children}</button>;
}

function Pill({ children, tone = 'neutral' }: { children: React.ReactNode; tone?: 'neutral' | 'teal' | 'purple' | 'amber' | 'blue' | 'green' | 'red' }) {
  return <span className={`pill pill-${tone}`}>{children}</span>;
}

function MiniSparkline({ values, color = 'var(--primary)' }: { values: (number | null)[]; color?: string }) {
  const finite = values.filter((v): v is number => v != null && Number.isFinite(v));
  if (!finite.length) return <div className="sparkline-empty">No accepted trace</div>;
  const min = Math.min(...finite), max = Math.max(...finite), span = max - min || 1;
  const points = values.map((v, i) => v == null ? null : `${(i / Math.max(1, values.length - 1)) * 92 + 4},${28 - ((v - min) / span) * 22}`).filter(Boolean).join(' ');
  return <svg className="sparkline" viewBox="0 0 100 32" preserveAspectRatio="none" aria-hidden="true"><polyline fill="none" stroke={color} strokeWidth="2" points={points} /></svg>;
}

function Chart({ option, className = '' }: { option: echarts.EChartsOption; className?: string }) {
  const node = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!node.current) return;
    const chart = echarts.init(node.current, undefined, { renderer: 'canvas' });
    chart.setOption(option, true);
    const resize = () => chart.resize();
    window.addEventListener('resize', resize);
    const observer = new ResizeObserver(resize);
    observer.observe(node.current);
    return () => { observer.disconnect(); window.removeEventListener('resize', resize); chart.dispose(); };
  }, [option]);
  return <div ref={node} className={`chart ${className}`} />;
}

function WavePlot({ channel, unit, color, label, endSecond, state }: { channel: string; unit: string; color: string; label: string; endSecond: number; state: EvidenceState }) {
  const ref = useRef<HTMLDivElement>(null);
  const plot = useRef<uPlot | null>(null);
  const [message, setMessage] = useState('');
  useEffect(() => {
    if (!ref.current) return;
    const start = Math.max(0, endSecond - 20);
    const raw = waveform.read(channel, start, endSecond, state, { rate: channel === 'ECG' ? 128 : channel === 'EDA' ? 4 : 80, maxPoints: 3000 });
    const xs = raw.map(([x]) => x);
    const ys = raw.map(([, value]) => {
      if (typeof value === 'number') return value;
      if (value && typeof value === 'object') return 'az' in value ? value.az ?? null : 'temperature' in value ? value.temperature ?? null : null;
      return null;
    });
    const has = ys.some(v => v != null);
    setMessage(has ? '' : 'Unavailable for this source interval');
    if (!plot.current) {
      plot.current = new uPlot({ width: ref.current.clientWidth || 420, height: 122, scales: { x: { time: false } }, series: [{}, { label, stroke: color, width: 1.2 }], axes: [{ stroke: '#8393a0', grid: { stroke: '#edf1f4', width: 1 }, font: '11px Inter' }, { stroke: '#8393a0', grid: { stroke: '#edf1f4', width: 1 }, font: '11px Inter', size: 52, label: unit }], cursor: { drag: { x: true, y: false } } }, [xs, ys], ref.current);
    } else {
      plot.current.setData([xs, ys]);
      plot.current.setSize({ width: ref.current.clientWidth || 420, height: 122 });
    }
    const resize = () => plot.current?.setSize({ width: ref.current?.clientWidth || 420, height: 122 });
    window.addEventListener('resize', resize);
    return () => window.removeEventListener('resize', resize);
  }, [channel, endSecond, state, color, label, unit]);
  useEffect(() => () => { plot.current?.destroy(); plot.current = null; }, []);
  return <div className="wave-wrap"><div ref={ref} className="wave-plot" />{message && <div className="wave-message">{message}</div>}</div>;
}

function MetricStrip() {
  const { evidence, openDrawer } = useApp();
  const row = engine.project(Math.max(0, engine.completed(evidence) - 1), evidence);
  if (!row) return null;
  const metricData = [
    ['ECG heart rate', row.hr, 'bpm', 'Accepted ECG · latest completed minute', 'hr', 'var(--ecg)'],
    ['PPG pulse rate', row.pulse, 'bpm', 'Accepted wrist optical', 'pulse', 'var(--ppg)'],
    ['Skin conductance', row.eda, 'µS', 'DC EDA · accepted', 'eda', 'var(--eda)'],
    ['Skin temperature', row.skin, '°C', 'Local surface · accepted', 'skin', 'var(--skin)'],
    ['Wrist movement', row.move_w, 'g', 'Low movement · intensity', 'move_w', 'var(--motion-wrist)'],
  ] as const;
  const sparkRows = engine.observations(evidence, [Math.max(0, engine.completed(evidence) - 30), engine.completed(evidence)]);
  return <div className="metric-strip">
    {metricData.map(([title, value, unit, subtitle, key, color]) => <button key={title} type="button" className="metric-card" onClick={() => openDrawer([Math.max(0, engine.completed(evidence) - 30), engine.completed(evidence)])}>
      <div className="metric-head"><span>{title}</span><i style={{ background: color }} /></div>
      <div className="metric-value">{fmt(value, key === 'move_w' ? 3 : key === 'eda' ? 2 : 1)} <small>{unit}</small></div>
      <div className="metric-foot"><span>{subtitle}</span><span>{shortTime(row.m)} · {row.hr == null ? 'not accepted' : 'quality A'}</span></div>
      <MiniSparkline color={color} values={sparkRows.map(r => r?.[key] as number | null)} />
    </button>)}
  </div>;
}

function ScopeControls() {
  const { period, set } = useApp();
  const options: { id: Period; label: string; range: Range }[] = [
    { id: '1h', label: '1 hour', range: [4260, 4320] }, { id: '6h', label: '6 hours', range: [3960, 4320] },
    { id: '24h', label: 'Last 24 hours', range: [2880, 4320] }, { id: 'course', label: 'Full course', range: [0, 4320] },
  ];
  return <div className="scope-control">{options.map(o => <button key={o.id} type="button" className={period === o.id ? 'active' : ''} onClick={() => set({ period: o.id, range: o.range, selectedInterval: o.id === '24h' ? [3002, 3005] : o.range })}>{o.label}</button>)}</div>;
}

function SectionHeader({ eyebrow, title, subtitle, actions }: { eyebrow?: string; title: string; subtitle?: string; actions?: React.ReactNode }) {
  return <div className="section-header"><div>{eyebrow && <div className="eyebrow">{eyebrow}</div>}<h2>{title}</h2>{subtitle && <p>{subtitle}</p>}</div>{actions && <div className="section-actions">{actions}</div>}</div>;
}

function OverviewTrend() {
  const { evidence, range, selectedInterval, openDrawer, set } = useApp();
  const rows = useMemo(() => engine.observations(evidence, range), [evidence, range]);
  const option = useMemo<echarts.EChartsOption>(() => {
    const x = rows.map(r => r.m);
    return { animation: false, grid: [{ left: 56, right: 16, top: 22, height: 96 }, { left: 56, right: 16, top: 142, height: 70 }], xAxis: [{ type: 'category', gridIndex: 0, data: x, axisLabel: { color: '#748493', fontSize: 10, interval: Math.max(1, Math.floor(x.length / 6)), formatter: (v: string) => shortTime(Number(v)) }, axisLine: { lineStyle: { color: '#dce4ec' } }, axisTick: { show: false } }, { type: 'category', gridIndex: 1, data: x, axisLabel: { color: '#748493', fontSize: 10, interval: Math.max(1, Math.floor(x.length / 6)), formatter: (v: string) => shortTime(Number(v)) }, axisLine: { lineStyle: { color: '#dce4ec' } }, axisTick: { show: false } }], yAxis: [{ gridIndex: 0, min: 60, max: 112, axisLabel: { color: '#748493', fontSize: 10 }, splitLine: { lineStyle: { color: '#edf1f4' } } }, { gridIndex: 1, min: 2, max: 10, axisLabel: { color: '#748493', fontSize: 10 }, splitLine: { lineStyle: { color: '#edf1f4' } } }], series: [{ name: 'ECG HR', type: 'line', xAxisIndex: 0, yAxisIndex: 0, data: rows.map(r => r.hr), showSymbol: false, connectNulls: false, lineStyle: { color: '#087b78', width: 1.4 }, markLine: { symbol: 'none', label: { formatter: 'REF-G01 · 88 bpm', color: '#63798c', fontSize: 10 }, lineStyle: { color: '#8197aa', type: 'dashed' }, data: [{ yAxis: 88 }] } }, { name: 'EDA', type: 'line', xAxisIndex: 1, yAxisIndex: 1, data: rows.map(r => r.eda), showSymbol: false, connectNulls: false, lineStyle: { color: '#8a4d85', width: 1.4 } }], tooltip: { trigger: 'axis', valueFormatter: (v: any) => v == null ? 'unavailable' : String(v) }, axisPointer: { link: [{ xAxisIndex: 'all' }] }, dataZoom: [{ type: 'inside', xAxisIndex: [0, 1], filterMode: 'none' }] };
  }, [rows]);
  return <div className="panel trend-panel"><SectionHeader title="Course at a glance" subtitle={`Accepted minute-level trends · ${periodLabel(useApp.getState().period)}`} actions={<button type="button" className="text-button" onClick={() => { set({ monitorTab: 'timeline', viewport: selectedInterval }); useApp.getState().set({ selectedInterval }); window.history.pushState({}, '', '/monitoring'); window.dispatchEvent(new PopStateEvent('popstate')); }}>View monitoring <ArrowUpRight size={14} /></button>} />
    <Chart option={option} className="overview-chart" />
    <div className="chart-lanes"><span>Learned</span><div className="lane lane-purple">{engine.groups(evidence, range).map(g => <i key={g.id} style={{ left: `${pct(g.interval[0] - range[0], range[1] - range[0])}%`, width: `${Math.max(1, pct(g.minutes, range[1] - range[0]))}%` }} />)}</div><span>Clinical</span><div className="lane lane-blue">{engine.assertions(evidence).filter(a => a.occurrence_time[0] >= range[0] && a.occurrence_time[0] < range[1]).map(a => <i key={a.id} style={{ left: `${pct(a.occurrence_time[0] - range[0], range[1] - range[0])}%` }} />)}</div></div>
    <div className="chart-legend"><span><i className="legend-dot ecg" /> ECG HR</span><span><i className="legend-dot eda" /> EDA</span><span><i className="legend-line" /> Named reference</span><span><Pill tone="amber">Wrist records pending 10:05–10:07</Pill></span><button type="button" className="legend-selection" onClick={() => openDrawer(selectedInterval)}>Selected {shortTime(selectedInterval[0])}–{shortTime(selectedInterval[1])}</button></div>
  </div>;
}

function periodLabel(p: Period) { return p === '24h' ? 'Last 24 hours' : p === 'course' ? 'Full course' : p === '1h' ? 'Last hour' : p === '6h' ? 'Last 6 hours' : 'Custom interval'; }

function QueuePanel({ compact = false }: { compact?: boolean }) {
  const { evidence, range, sort, set, selectedEpisodeId, openDrawer } = useApp();
  const groups = useMemo(() => engine.rank(engine.groups(evidence, range), sort), [evidence, range, sort]);
  return <div className={`panel queue-panel ${compact ? 'queue-compact' : ''}`}><SectionHeader title="Prioritized physiological episodes" subtitle={`${groups.length} learned groups · pattern preference, not urgency`} actions={<select aria-label="Episode sort" value={sort} onChange={e => set({ sort: e.target.value as Store['sort'] })}>{['cumulative', 'peak', 'duration', 'recent'].map(x => <option key={x}>{x[0].toUpperCase() + x.slice(1)}</option>)}</select>} />
    <div className="queue-list">{groups.slice(0, compact ? 3 : 5).map((g, i) => <button key={g.id} type="button" className={`queue-row ${selectedEpisodeId === g.id ? 'selected' : ''}`} onClick={() => { set({ selectedEpisodeId: g.id, selectedInterval: g.interval, viewport: [Math.max(range[0], g.interval[0] - 5), Math.min(range[1], g.interval[1] + 5)] }); openDrawer(g.interval, 'Q04'); }}><span className="rank-badge">{String(i + 1).padStart(2, '0')}</span><span className="queue-copy"><strong>{shortTime(g.interval[0])}–{shortTime(g.interval[1])}</strong><small>{g.minutes} qualifying min · {g.epoch === 'REF-M01' ? 'low movement' : 'review rule'}</small></span><span className="queue-value"><b>{fmt(g.cumulative, 2)}</b><small>margin-min</small></span></button>)}</div>
    <Link className="panel-link" to="/monitoring">Explore all episodes <ArrowUpRight size={14} /></Link>
  </div>;
}

function AssessmentChange() {
  const { evidence, set, openDrawer } = useApp();
  const assessments = engine.assessments(evidence).filter(a => a.id !== 'A05');
  const vals = assessments.map(a => a.general_hr ?? 0); const min = Math.min(...vals) - 5, max = Math.max(...vals) + 5;
  const points = assessments.map((a, i) => `${24 + i * 28},${92 - ((a.general_hr - min) / (max - min)) * 58}`).join(' ');
  return <div className="panel assessment-panel"><SectionHeader title="Personal assessment change" subtitle="Matched seated ECG HR · bpm" actions={<div className="hero-delta">−12 <small>bpm</small><em>A04 vs A01</em></div>} />
    <button type="button" className="assessment-chart-button" onClick={() => { set({ selectedAssessmentId: 'A04' }); openDrawer([2885, 2890], null, 'A04'); }}><svg viewBox="0 0 124 112" role="img" aria-label="Assessment heart rate change"><line x1="18" y1="94" x2="118" y2="94" stroke="#dce4ec" />{points && <polyline points={points} fill="none" stroke="#087b78" strokeWidth="2" />}{assessments.map((a, i) => { const y = 92 - ((a.general_hr - min) / (max - min)) * 58; return <g key={a.id}><circle cx={24 + i * 28} cy={y} r="4.5" fill="white" stroke="#087b78" strokeWidth="2" /><text x={24 + i * 28} y={y - 10} textAnchor="middle" fill="#274155" fontSize="10" fontWeight="700">{a.general_hr}</text><text x={24 + i * 28} y="108" textAnchor="middle" fill="#607488" fontSize="9">{a.id}{i === 0 ? ' · Ref' : ''}</text></g>; })}</svg></button>
    <div className="panel-footer"><button type="button" className="text-button" onClick={() => openDrawer([2880, 2890], null, 'A04')}>Inspect named references <ArrowUpRight size={14} /></button><span>Same documented condition</span></div>
  </div>;
}

function CoveragePanel() {
  const { evidence, range, set } = useApp();
  const c = engine.coverage(evidence, range);
  const rows = [['Chest recording access', c.chest_access, c.requested_seconds], ['Wrist recording access', c.wrist_access, c.requested_seconds], ['Eligible model minutes', c.model_eligible_minutes, c.model_candidate_minutes]];
  return <div className="panel coverage-panel"><SectionHeader title="Recording availability" subtitle="Distinct source and eligibility denominators" actions={<Link className="text-button" to="/recording">Recording & evidence <ArrowUpRight size={14} /></Link>} />
    <div className="coverage-list">{rows.map(([label, a, b]) => <div key={String(label)} className="coverage-row"><div><span>{label}</span><b>{a.toLocaleString()} / {b.toLocaleString()} {String(label).includes('minutes') ? 'min' : 's'}</b></div><div className="progress"><i style={{ width: `${pct(Number(a), Number(b))}%` }} /></div></div>)}</div>
    <div className="coverage-footer"><Pill tone="amber">{c.wrist_pending}s pending originals</Pill><span>Genuine acquisition gap: 10 s wrist</span><button type="button" className="text-button" onClick={() => { set({ selectedInterval: [3002, 3010] }); window.history.pushState({}, '', '/recording'); window.dispatchEvent(new PopStateEvent('popstate')); }}>Inspect source coverage <ArrowUpRight size={14} /></button></div>
  </div>;
}

function ClinicalEvents({ range }: { range: Range }) {
  const { evidence, openDrawer } = useApp();
  const events = engine.assertions(evidence).filter(a => a.occurrence_time[0] >= range[0] && a.occurrence_time[0] < range[1]).slice(0, 5);
  return <div className="panel events-panel"><SectionHeader title="Recent clinical events" subtitle="Source-attributed chronology" actions={<Link className="text-button" to="/clinical-records">Open clinical records <ArrowUpRight size={14} /></Link>} />{events.length ? <div className="event-list">{events.map(a => <button type="button" key={a.id} onClick={() => openDrawer(a.occurrence_time, null, a.id)} className="event-row"><span className={`event-icon ${a.action_status === 'completed' ? 'medication' : 'report'}`}>{a.action_status === 'completed' ? <Check size={13} /> : <FileText size={13} />}</span><span><strong>{a.quote}</strong><small>{a.attribution.replaceAll('_', ' ')} · {a.precision} · {shortTime(a.occurrence_time[0])}</small></span><ArrowUpRight size={14} /></button>)}</div> : <div className="empty-state">No accepted documentary events in this period.</div>}</div>;
}

function Overview() {
  const { evidence, range, openDrawer } = useApp();
  return <main className="page overview-page"><div className="page-heading"><div><div className="eyebrow">Day 3 review · 02 Dec 08:00 – 03 Dec 08:00</div><h1>Patient overview</h1><p>Longitudinal physiological & clinical evidence</p></div><div className="heading-actions"><ScopeControls /><Button onClick={() => openDrawer(range)} variant="secondary"><Search size={15} /> Investigate evidence</Button><Link className="button button-primary" to="/monitoring">Open timeline <ArrowUpRight size={15} /></Link></div></div><MetricStrip /><div className="overview-grid"><OverviewTrend /><QueuePanel compact /></div><div className="overview-lower"><AssessmentChange /><CoveragePanel /></div><ClinicalEvents range={range} /><div className="page-note"><Info size={14} /> Fictional case course with prepared local evidence responses; review source quality and clinical context alongside every finding.</div></main>;
}

function LayerToggle({ label, active, onClick, color }: { label: string; active: boolean; onClick: () => void; color?: string }) { return <button type="button" className={`layer-toggle ${active ? 'active' : ''}`} onClick={onClick}><i style={{ background: color }} />{label}</button>; }

function TimelineChart() {
  const { evidence, viewport, selectedInterval, set, rule } = useApp();
  const rows = useMemo(() => engine.observations(evidence, viewport), [evidence, viewport]);
  const opt = useMemo<echarts.EChartsOption>(() => {
    const x = rows.map(r => r.m);
    const names = ['ECG HR', 'PPG pulse', 'Conductance', 'Chest movement', 'Wrist movement', 'Skin temp'];
    const colors = ['#087b78', '#2467a7', '#8a4d85', '#805b24', '#a47639', '#a34e45'];
    const keys = ['hr', 'pulse', 'eda', 'move_c', 'move_w', 'skin'];
    const grids = names.map((_, i) => ({ left: 100, right: 20, top: 26 + i * 74, height: 54 }));
    const xAxes = names.map((_, i) => ({ type: 'category', gridIndex: i, data: x, axisLabel: { show: i === names.length - 1, color: '#758596', fontSize: 10, interval: Math.max(1, Math.floor(x.length / 5)), formatter: (v: string) => shortTime(Number(v)) }, axisLine: { lineStyle: { color: '#dce4ec' } }, axisTick: { show: false }, splitLine: { show: true, lineStyle: { color: '#eef2f5' } } }));
    const yAxes = names.map((_, i) => ({ gridIndex: i, min: i === 0 || i === 1 ? 55 : i === 2 ? 2 : i === 5 ? 31 : 0, max: i === 0 || i === 1 ? 112 : i === 2 ? 10 : i === 5 ? 33 : i === 3 || i === 4 ? 0.12 : 1, axisLabel: { color: '#718292', fontSize: 10, formatter: (v: number) => i === 0 || i === 1 ? `${v}` : i === 2 ? `${v}` : i === 5 ? `${v}` : `${v.toFixed(2)}` }, splitLine: { lineStyle: { color: '#eef2f5' } } }));
    const series: any[] = keys.map((key, i) => ({ name: names[i], type: 'line', data: rows.map(r => r?.[key] as number | null), xAxisIndex: i, yAxisIndex: i, showSymbol: false, connectNulls: false, lineStyle: { width: 1.5, color: colors[i] }, markArea: { silent: true, itemStyle: { color: 'rgba(114,81,181,.10)' }, data: [[{ xAxis: selectedInterval[0] }, { xAxis: selectedInterval[1] }]] } }));
    series[0].markLine = { symbol: 'none', label: { formatter: 'REF-G01 · 88', color: '#6e8090', fontSize: 10 }, lineStyle: { color: '#8297a7', type: 'dashed' }, data: [{ yAxis: 88 }] };
    return { animation: false, grid: grids, xAxis: xAxes as any, yAxis: yAxes as any, series: series as any, tooltip: { trigger: 'axis', axisPointer: { type: 'line' } }, axisPointer: { link: [{ xAxisIndex: 'all' }] } };
  }, [rows, selectedInterval]);
  return <div className="timeline-chart-wrap"><Chart option={opt} className="timeline-chart" /><div className="timeline-labels">{['ECG HR', 'PPG pulse', 'Conductance', 'Chest movement', 'Wrist movement', 'Skin temp'].map((x, i) => <span key={x} style={{ top: `${32 + i * 74}px` }}><i className={`legend-dot ${['ecg', 'ppg', 'eda', 'motion-c', 'motion-w', 'skin'][i]}`} />{x}<small>{['bpm', 'bpm', 'µS', 'g', 'g', '°C'][i]}</small></span>)}</div><div className="timeline-band"><span>Course navigator</span><div className="navigator-track"><i style={{ left: `${pct(viewport[0], 4320)}%`, width: `${Math.max(2, pct(viewport[1] - viewport[0], 4320))}%` }} /></div><span>{shortTime(viewport[0])} – {shortTime(viewport[1])}</span></div><div className="timeline-footer"><Pill tone="purple">Selected {shortTime(selectedInterval[0])}–{shortTime(selectedInterval[1])}</Pill><Pill tone="amber">Wrist access pending 10:05–10:07</Pill><span>{rows.filter(r => r.margin !== null).length} model-eligible minutes in viewport</span><div className="timeline-actions"><Button onClick={() => set({ selectedInterval: viewport })}>Select viewport</Button><Button onClick={() => set({ viewport: [2995, 3015], selectedInterval: [3002, 3005] })}>Reset</Button></div></div></div>;
}

function EpisodeInspection({ group }: { group: Episode | null }) {
  const { evidence, openDrawer } = useApp();
  if (!group) return <div className="panel episode-inspection empty-inspection"><div className="empty-icon"><Target size={18} /></div><h3>Select an episode</h3><p>Choose a queue item to inspect its as-used evidence, input vector and source support.</p></div>;
  const rows = group.members.map(m => engine.project(m, evidence)).filter(Boolean);
  const option: echarts.EChartsOption = { animation: false, grid: { left: 34, right: 12, top: 18, bottom: 22 }, xAxis: { type: 'category', data: rows.map(r => shortTime(r!.m)), axisLabel: { color: '#718292', fontSize: 10 } }, yAxis: { min: -0.5, max: 3, splitLine: { lineStyle: { color: '#eef2f5' } }, axisLabel: { color: '#718292', fontSize: 10 } }, series: [{ type: 'bar', data: rows.map(r => r!.margin), itemStyle: { color: '#7251b5' }, barMaxWidth: 20 }, { type: 'line', data: rows.map(() => 0), symbol: 'none', lineStyle: { color: '#9eacb8', type: 'dashed' } }] };
  return <div className="panel episode-inspection"><div className="inspection-heading"><div><div className="eyebrow">{shortTime(group.interval[0])}–{shortTime(group.interval[1])} · {group.epoch}</div><h3>Episode inspection</h3></div><Pill tone="purple">Learned</Pill></div><div className="inspection-metrics"><div><b>{fmt(group.cumulative, 2)}</b><span>Cumulative<br />margin-min</span></div><div><b>{fmt(group.peak, 2)}</b><span>Peak<br />margin</span></div><div><b>{group.minutes}/{group.minutes}</b><span>Qualified<br />minutes</span></div></div><div className="mini-chart-title">Minute-level margin · positive bars are learned pattern support</div><Chart option={option} className="mini-chart" /><div className="input-table"><div className="table-caption">Constituent model inputs <Pill tone="blue">PPG gate {rows.filter(r => (r?.ppg_qualified ?? 0) >= 5).length}/{rows.length}</Pill></div><table><thead><tr><th>Minute</th><th>HR</th><th>ΔHR</th><th>ΔEDA</th><th>Endpoint Δ</th></tr></thead><tbody>{rows.map(r => <tr key={r!.m}><td>{shortTime(r!.m)}</td><td>{fmt(r!.hr, 0)}</td><td>{fmt(r!.vector?.[1], 1)}</td><td>{fmt(r!.vector?.[2], 2)}</td><td>{fmt(r!.vector?.[3], 2)}</td></tr>)}</tbody></table></div><div className="inspection-footer"><span>{group.actual_support_seconds.ecg}s ECG / {group.actual_support_seconds.wrist}s wrist access</span><button type="button" className="text-button" onClick={() => openDrawer(group.interval, 'Q04')}>Inspect sources <ArrowUpRight size={14} /></button></div><Button variant="primary" className="full-button" onClick={() => openDrawer(group.interval, 'Q04')}>Investigate selected episode <ArrowUpRight size={15} /></Button></div>;
}

function MonitoringTimeline() {
  const { evidence, viewport, set, openDrawer, markedIntervals, rule } = useApp();
  const [layers, setLayers] = useState({ assessment: true, events: true, learned: true, hr: true, recording: true });
  const hrGroups = engine.groups(evidence, viewport, { kind: 'HR', ...rule });
  const learned = engine.groups(evidence, viewport);
  const selected = useApp(s => s.selectedEpisodeId ? engine.groups(s.evidence, s.range).find(g => g.id === s.selectedEpisodeId) ?? null : null);
  return <div className="monitor-layout"><div className="monitor-main"><div className="panel timeline-panel"><SectionHeader eyebrow="Synchronized longitudinal evidence · Day 3" title="Physiological timeline" subtitle={`${padRange(viewport)} · ${duration(viewport)}`} actions={<div className="toolbar"><Button onClick={() => set({ viewport: [2995, 3015] })}><SlidersHorizontal size={14} /> Layers</Button><IconButton label="Zoom out" onClick={() => set({ viewport: [Math.max(0, viewport[0] - 5), Math.min(4320, viewport[1] + 5)] })}>−</IconButton><IconButton label="Zoom in" onClick={() => set({ viewport: [Math.max(0, viewport[0] + 2), Math.min(4320, viewport[1] - 2)] })}>+</IconButton><Button onClick={() => set({ viewport: [2995, 3015], selectedInterval: [3002, 3005] })}>Reset</Button></div>} />
        <div className="layer-row"><LayerToggle label="Assessments" active={layers.assessment} onClick={() => setLayers(x => ({ ...x, assessment: !x.assessment }))} color="var(--clinical)" /><LayerToggle label="Clinical events" active={layers.events} onClick={() => setLayers(x => ({ ...x, events: !x.events }))} color="var(--clinical)" /><LayerToggle label="Learned pattern" active={layers.learned} onClick={() => setLayers(x => ({ ...x, learned: !x.learned }))} color="var(--learned)" /><LayerToggle label="HR rule" active={layers.hr} onClick={() => setLayers(x => ({ ...x, hr: !x.hr }))} color="var(--deterministic)" /><LayerToggle label="Recording continuity" active={layers.recording} onClick={() => setLayers(x => ({ ...x, recording: !x.recording }))} color="#b0a17d" /></div>
        <TimelineChart />
        <div className="event-lanes"><div><span>Assessment / reference</span><div>{layers.assessment && <i style={{ left: '10%' }}>A04 · −12 bpm</i>}</div></div><div><span>Clinical event</span><div>{layers.events && engine.assertions(evidence).filter(a => a.occurrence_time[0] >= viewport[0] && a.occurrence_time[0] < viewport[1]).map(a => <i key={a.id} className={a.action_status === 'completed' ? 'med' : ''} style={{ left: `${pct(a.occurrence_time[0] - viewport[0], viewport[1] - viewport[0])}%` }} title={a.quote} />)}</div></div><div><span>Learned pattern</span><div>{layers.learned && learned.map(g => <i key={g.id} className="lane-bar purple" style={{ left: `${pct(g.interval[0] - viewport[0], viewport[1] - viewport[0])}%`, width: `${Math.max(2, pct(g.minutes, viewport[1] - viewport[0]))}%` }} />)}</div></div><div><span>HR review rule</span><div>{layers.hr && hrGroups.map(g => <i key={g.id} className="lane-bar amber" style={{ left: `${pct(g.interval[0] - viewport[0], viewport[1] - viewport[0])}%`, width: `${Math.max(2, pct(g.minutes, viewport[1] - viewport[0]))}%` }} />)}</div></div></div>
        <div className="timeline-bottom-actions"><Button onClick={() => window.location.assign('/recording')}><Archive size={14} /> Inspect recording</Button><Button onClick={() => set({ markedIntervals: [...markedIntervals, useApp.getState().selectedInterval] })}><Target size={14} /> Mark for review</Button><Button variant="primary" onClick={() => openDrawer(useApp.getState().selectedInterval)}>Investigate interval <ArrowUpRight size={14} /></Button><span>Selected: {duration(useApp.getState().selectedInterval)} · true gaps remain unavailable</span></div>
      </div></div><aside className="monitor-side"><div className="panel queue-side-panel"><div className="tab-row"><button type="button" className="active">Learned pattern</button><button type="button" onClick={() => set({ sort: 'recent' })}>HR rule</button></div><QueuePanel compact /></div><EpisodeInspection group={selected} /></aside></div>;
}

function LiveWaveforms() {
  const { evidence, livePaused, set } = useApp();
  const [channel, setChannel] = useState('green_pd1');
  const endSecond = (livePaused ? Math.max(0, Math.floor(evidence.cursor * 60) - 1) : Math.floor(evidence.cursor * 60));
  const cards = [
    { channel: 'ECG', label: 'ECG · lead I-like', unit: 'mV', color: '#087b78', meta: 'Chest · MAX30005 · 512 Hz' },
    { channel: 'PPG', label: `Optical · ${channel}`, unit: 'ADC', color: '#2467a7', meta: `Wrist · MAX86173 · 200 Hz · ${channel}` },
    { channel: 'EDA', label: 'Skin conductance', unit: 'µS', color: '#8a4d85', meta: 'Wrist · tinyGSR v3 · 4 Hz' },
    { channel: 'IMU-W', label: 'Wrist IMU · az', unit: 'g', color: '#a47639', meta: 'Wrist · ICM-42688-P · 200 Hz' },
  ];
  return <div className="live-view"><div className="connection-strip"><div><span className="live-dot" />Both devices connected</div><span>Virtual clock · {engine.time(evidence.cursor)} IST</span><span>Tail through {engine.completed(evidence)} complete minutes</span><Button onClick={() => set({ livePaused: !livePaused })}>{livePaused ? <Play size={14} /> : <Pause size={14} />}{livePaused ? 'Resume display' : 'Pause display'}</Button></div><div className="live-controls"><label>Optical channel <select value={channel} onChange={e => setChannel(e.target.value)}>{['green_pd1', 'green_pd2', 'red_pd1', 'red_pd2', 'ir_pd1', 'ir_pd2'].map(x => <option key={x}>{x}</option>)}</select></label><Pill tone={livePaused ? 'amber' : 'green'}>{livePaused ? 'Display paused · acquisition continues' : 'Live display'}</Pill><span>20 s synchronized window · actual source samples only</span></div><div className="wave-grid">{cards.map(c => <div className="panel wave-card" key={c.channel}><div className="wave-head"><div><h3>{c.label}</h3><p>{c.meta}</p></div><Pill tone="blue">{c.unit}</Pill></div><WavePlot channel={c.channel} unit={c.unit} color={c.color} label={c.label} endSecond={endSecond} state={evidence} /><div className="wave-foot"><span>Sample age {livePaused ? 'frozen' : '< 1 s'}</span><span>Quality {c.channel === 'PPG' && !engine.project(engine.completed(evidence) - 1, evidence)?.pulse ? 'limited' : 'accepted'}</span></div></div>)}</div><div className="panel live-note"><Info size={15} /><span>Pause freezes this display window only. The shared evidence clock and recording state continue independently; no beat markers are inferred.</span></div></div>;
}

function Monitoring() {
  const { monitorTab, set, openDrawer, range } = useApp();
  return <main className="page monitoring-page"><div className="page-heading compact-heading"><div><div className="eyebrow">Synchronized longitudinal evidence · Day 3</div><h1>Monitoring</h1><p>One course timeline, independent rule findings and raw source inspection</p></div><div className="heading-actions"><div className="segmented"><button type="button" className={monitorTab === 'timeline' ? 'active' : ''} onClick={() => set({ monitorTab: 'timeline' })}>Timeline</button><button type="button" className={monitorTab === 'live' ? 'active' : ''} onClick={() => set({ monitorTab: 'live' })}>Live</button></div><Button onClick={() => openDrawer(range)} variant="primary">Investigate interval <ArrowUpRight size={14} /></Button></div></div>{monitorTab === 'timeline' ? <MonitoringTimeline /> : <LiveWaveforms />}</main>;
}

function AssessmentTable({ assessment }: { assessment: any }) {
  return <div className="slot-table"><table><thead><tr><th>Slot</th><th>HR</th><th>EDA</th><th>PPG qualification</th><th>Support</th></tr></thead><tbody>{assessment.slots.map((s: any, i: number) => <tr key={s.m}><td>{String(i + 1).padStart(2, '0')} · {shortTime(s.m)}</td><td>{fmt(s.hr, 0)} bpm</td><td>{fmt(s.eda, 1)} µS</td><td><Pill tone={s.paired ? 'green' : 'amber'}>{s.paired ? 'paired' : 'limited'}</Pill></td><td><button type="button" className="link-button" onClick={() => useApp.getState().openDrawer([s.m, s.m + 1], null, `HR-${String(s.m).padStart(4, '0')}`)}>HR-{String(s.m).padStart(4, '0')}</button></td></tr>)}</tbody></table></div>;
}

function Assessments() {
  const { evidence, selectedAssessmentId, set, apply, openDrawer } = useApp();
  const assessments = engine.assessments(evidence);
  const selected = assessments.find(a => a.id === selectedAssessmentId) ?? assessments.at(-1);
  const [phase, setPhase] = useState<'idle' | 'acclim' | 'recording' | 'interrupted'>('idle');
  const refs = engine.references(evidence);
  const canA05 = evidence.cursor >= 4330;
  const startA05 = () => { setPhase('acclim'); };
  return <main className="page"><div className="page-heading"><div><div className="eyebrow">Personalization · five-minute seated recordings</div><h1>Assessments</h1><p>Documented condition, accepted support and named reference policies</p></div><div className="heading-actions"><Pill tone="blue">{assessments.length} completed assessments</Pill><Button onClick={() => openDrawer([2885, 2890], null, 'A04')}><Search size={14} /> Inspect evidence</Button></div></div><div className="assessment-layout"><div className="assessment-main"><div className="panel assessment-history"><SectionHeader title="Assessment history" subtitle="General descriptive median and classifier mean remain separate measures" /><div className="assessment-cards">{assessments.map(a => <button type="button" key={a.id} className={`assessment-card ${selected?.id === a.id ? 'selected' : ''}`} onClick={() => set({ selectedAssessmentId: a.id })}><div className="assessment-card-top"><span className="assessment-id">{a.id}</span><Pill tone={a.paired_count >= 3 ? 'green' : 'amber'}>{a.paired_count}/5 paired</Pill></div><strong>{a.general_hr == null ? '—' : a.general_hr} <small>bpm</small></strong><div className="assessment-card-grid"><span>Classifier HR <b>{fmt(a.classifier_hr, 1)}</b></span><span>Classifier EDA <b>{fmt(a.classifier_eda, 1)}</b></span></div><small>{a.condition} · {a.adherence} · {padRange(a.recording)}</small></button>)}</div>{selected && <div className="selected-assessment"><div className="selected-heading"><div><div className="eyebrow">{selected.id} · {selected.kind}</div><h3>{selected.condition}</h3><p>5 min acclimatization + 5 min recording · adherence {selected.adherence}</p></div><div className="assessment-compare"><b>{fmt(selected.general_hr, 0)} bpm</b><span>{selected.id === 'A01' ? 'initial reference' : `${selected.general_hr - 88 > 0 ? '+' : ''}${selected.general_hr - 88} bpm vs A01`}</span></div></div><AssessmentTable assessment={selected} /></div>}</div><div className="panel reference-panel"><SectionHeader title="Reference policies" subtitle="Eligibility and effective dates are explicit" /><div className="reference-grid">{refs.map(r => <div key={r.id} className="reference-card"><div className="reference-top"><Pill tone={r.policy.includes('classifier') ? 'purple' : 'teal'}>{r.epoch}</Pill><span>effective {shortTime(r.effective)}</span></div><h3>{r.id}</h3><p>{r.policy}</p><div className="reference-values"><b>{r.hr} <small>bpm HR</small></b>{r.eda != null && <b>{r.eda} <small>µS EDA</small></b>}</div><button type="button" className="text-button" onClick={() => openDrawer([r.effective, r.effective + 5], null, r.id)}>Inspect inputs <ArrowUpRight size={14} /></button></div>)}</div>{evidence.new_reference && <div className="new-reference-note"><Check size={15} /> R02 is prospective from minute {evidence.referenceEffective}; historical R01 values remain unchanged.</div>}</div></div><aside className="assessment-side"><div className="panel workflow-card"><div className="eyebrow">Live assessment · A05</div><h2>New seated reference</h2><p>Fixed interval <b>03 Dec 08:00–08:10</b>. The global clock never moves backwards.</p><div className="workflow-steps"><div className={phase === 'acclim' ? 'active' : ''}><span>1</span><b>Acclimatize</b><small>m4320–4325</small></div><div className={phase === 'recording' ? 'active' : ''}><span>2</span><b>Record</b><small>m4325–4330</small></div><div className={phase === 'interrupted' ? 'active' : ''}><span>3</span><b>Complete</b><small>supported + adhered</small></div></div>{phase === 'idle' && !evidence.live_assessment && <Button variant="primary" onClick={startA05}><Play size={15} /> Start A05</Button>}{phase === 'acclim' && <><Pill tone="amber">Acclimatization in progress</Pill><Button onClick={() => { setPhase('recording'); if (evidence.cursor < 4330) apply({ type: 'advance', cursor: 4330 }); }}>Advance to recording</Button></>}{phase === 'recording' && <><Pill tone="blue">Recording interval ready · 5/5 min</Pill><Button variant="primary" onClick={() => { apply({ type: 'completeAssessment', adherence: 'complete' }); setPhase('interrupted'); }}>Complete supported recording</Button><Button onClick={() => setPhase('interrupted')} variant="quiet">Interrupt / mark incomplete</Button></>}{phase === 'interrupted' && !evidence.live_assessment && <><Pill tone="amber">Incomplete · no reference published</Pill><Button onClick={() => setPhase('recording')}>Replay fixed recording interval</Button></>}{evidence.live_assessment && <><Pill tone="green">A05 complete · supported evidence</Pill>{!evidence.new_reference ? <Button variant="primary" onClick={() => apply({ type: 'selectReference' })}>Select R02 prospectively</Button> : <Pill tone="purple">R02 effective {shortTime(evidence.referenceEffective ?? 4330)}</Pill>}</>}</div><div className="panel compare-card"><h3>Distinct comparison types</h3><div><span>General descriptive</span><b>Median accepted ECG HR</b></div><div><span>Classifier reference</span><b>Mean paired HR + EDA</b></div><div><span>A03 limitation</span><b>2/5 paired · classifier unavailable</b></div></div></aside></div></main>;
}

function Records() {
  const { evidence, noteText, set, apply, openDrawer } = useApp();
  const [filter, setFilter] = useState('all');
  const [extracted, setExtracted] = useState<any>(null);
  const [selectedCandidate, setSelectedCandidate] = useState<string[]>([]);
  const [manual, setManual] = useState({ text: '', concept: 'manual observation', minute: '4300' });
  const docs = engine.documents(evidence); const assertions = engine.assertions(evidence);
  const importText = (text: string) => { set({ noteText: text }); const result = engine.extractNote(text); setExtracted(result); setSelectedCandidate(result.candidates.map(c => c.id)); };
  const publish = () => { try { apply({ type: 'publishNote', acceptedIds: selectedCandidate, corrected: true }); } catch (err) { window.alert(String(err)); } };
  const addManual = () => { const id = `MAN-${Date.now()}`; const text = manual.text.trim(); if (!text) return; const doc = { id: `DOC-MAN-${Date.now()}`, version: 1, title: 'Manual structured record', source_class: 'manual_entry', documented_m: Number(manual.minute), text, published: true }; const assertion = { id: `${id}-M1`, source_id: doc.id, source_version: 1, span: [0, text.length], quote: text, concept: manual.concept, occurrence_time: [Number(manual.minute), Number(manual.minute)], precision: 'exact', documented_m: Number(manual.minute), experiencer: 'patient', attribution: 'clinician_observed', action_status: 'not_applicable', occurrence_id: `${manual.concept}-${manual.minute}`, assertion_status: 'present', structural: 'matched', semantic: 'supported', review: 'accepted', published: true, version: 1 }; try { apply({ type: 'addClinical', document: doc, assertion }); setManual({ text: '', concept: 'manual observation', minute: '4300' }); } catch (err) { window.alert(String(err)); } };
  return <main className="page records-page"><div className="page-heading"><div><div className="eyebrow">D1 · Source-attributed clinical record</div><h1>Clinical records</h1><p>Authored text, exact spans, supported assertions and documentary time</p></div><div className="heading-actions"><label className="button button-secondary upload-button"><Upload size={15} /> Import note<input type="file" accept=".txt,text/plain" onChange={e => { const file = e.target.files?.[0]; if (file) file.text().then(importText); }} /></label><Button onClick={() => importText(nursingNote)} variant="primary"><Plus size={15} /> Load DOC15 addendum</Button></div></div><div className="records-toolbar"><div className="search-field"><Search size={15} /><input placeholder="Search source text or concept" /></div><div className="filter-tabs">{['all', 'clinician_note', 'nursing_note', 'structured_order'].map(x => <button type="button" key={x} className={filter === x ? 'active' : ''} onClick={() => setFilter(x)}>{x === 'all' ? 'All sources' : x.replace('_', ' ')}</button>)}</div><span className="record-count">{docs.length} documents · {assertions.length} admitted assertions</span></div><div className="records-layout"><div className="panel document-list"><div className="list-heading"><h2>Document register</h2><span>Authored time preserved</span></div>{docs.filter(d => filter === 'all' || d.source_class === filter).map(d => { const count = assertions.filter(a => a.source_id === d.id).length; return <button type="button" className="document-row" key={d.id} onClick={() => openDrawer([d.documented_m, Math.min(evidence.cursor, d.documented_m + 20)], null, d.id)}><span className="doc-icon"><FileText size={16} /></span><span><strong>{d.title}</strong><small>{d.id} · v{d.version} · {d.source_class.replaceAll('_', ' ')}</small></span><span className="doc-meta">{count} assertions<br />{shortTime(d.documented_m)}</span><ArrowUpRight size={14} /></button>; })}</div><div className="record-detail"><div className="panel import-panel"><SectionHeader title="Prepared addendum review" subtitle="Exact source text is the boundary for automatic extraction" />{!extracted && !evidence.note ? <div className="import-empty"><div className="empty-icon"><Upload size={20} /></div><h3>Import DOC15 or paste a note</h3><p>Use the prepared addendum to review five candidate assertions, correct the uncertain onset, and publish one revision.</p><Button variant="primary" onClick={() => importText(nursingNote)}>Use prepared addendum</Button></div> : evidence.note ? <div className="published-note"><div className="success-line"><Check size={16} /> DOC15 published at revision {evidence.revision}</div><p>Five source-attributed assertions are admitted. The original and corrected versions remain inspectable; the learned pattern score is unchanged.</p><Button onClick={() => openDrawer([2997, 3020], null, 'DOC15-M1')}>Inspect published source <ArrowUpRight size={14} /></Button></div> : extracted?.recognized ? <><div className="source-preview"><div className="source-preview-top"><Pill tone="blue">DOC15 · v0 review</Pill><span>Original text</span></div><p>{extracted.document.text}</p></div><div className="candidate-list">{extracted.candidates.map((c: any) => <div key={c.id} className={`candidate-card ${selectedCandidate.includes(c.id) ? 'selected' : ''}`}><label><input type="checkbox" checked={selectedCandidate.includes(c.id)} onChange={e => setSelectedCandidate(x => e.target.checked ? [...x, c.id] : x.filter(id => id !== c.id))} /><span><strong>{c.concept}</strong><small>{c.quote}</small></span></label><div className="candidate-meta"><Pill tone={c.semantic === 'needs review' ? 'amber' : 'green'}>{c.semantic === 'needs review' ? 'correct needed' : 'supported'}</Pill><span>{c.precision} · {c.attribution.replaceAll('_', ' ')}</span>{c.id === 'DOC15-M1' && <button type="button" className="text-button" onClick={() => { const corrected = engine.correctedCandidate(); setExtracted((x: any) => ({ ...x, candidates: x.candidates.map((y: any) => y.id === c.id ? { ...corrected, review: 'corrected' } : y) })); }}>Use 09:57–09:59 <Check size={14} /></button>}</div></div>)}</div><div className="review-actions"><Pill tone="amber">45% source · 55% assertion review</Pill><Button onClick={() => setSelectedCandidate(extracted.candidates.map((c: any) => c.id))}>Accept all candidates</Button><Button variant="primary" disabled={selectedCandidate.length === 0} onClick={publish}>Publish selected assertions</Button></div></> : <div className="import-empty"><AlertCircle size={18} /><h3>Unknown note requires manual structure</h3><p>No automatic extraction was admitted. Enter a supported source span and review it explicitly below.</p></div>}</div><div className="panel manual-panel"><SectionHeader title="Manual structured entry" subtitle="For unknown questions or documents; exact source text is retained" /><div className="manual-grid"><label>Source text<textarea value={manual.text} onChange={e => setManual({ ...manual, text: e.target.value })} placeholder="Paste an authored observation or note" /></label><label>Concept<input value={manual.concept} onChange={e => setManual({ ...manual, concept: e.target.value })} /></label><label>Occurrence minute<input type="number" value={manual.minute} onChange={e => setManual({ ...manual, minute: e.target.value })} /></label></div><Button onClick={addManual} variant="secondary" disabled={!manual.text.trim()}><Plus size={14} /> Add reviewed record</Button></div></div></div></main>;
}

function FactTiles({ facts }: { facts?: Facts }) {
  if (!facts) return null;
  return <div className="fact-tiles"><div><b>{fmt(facts.metrics.hr.median, 1)}</b><span>median ECG HR · bpm<br />{facts.metrics.hr.count} accepted min</span></div><div><b>{fmt(facts.metrics.eda.median, 2)}</b><span>median EDA · µS<br />{facts.metrics.eda.count} accepted min</span></div><div><b>{facts.coverage.wrist_access.toLocaleString()}s</b><span>wrist accessible<br />of {facts.coverage.requested_seconds.toLocaleString()}s</span></div></div>;
}

function EvidenceDrawer() {
  const { evidence, drawer, set, openDrawer, rule } = useApp();
  if (!drawer.open) return null;
  const q = drawer.questionId ? scenario.questions.find((x: any) => x.id === drawer.questionId) : null;
  const result = q ? engine.investigate(evidence, q.id, { range: drawer.scope, rule }) : null;
  const source = drawer.sourceId ? engine.resolve(evidence, drawer.sourceId, { range: drawer.scope, rule }) : null;
  const close = () => set({ drawer: { ...drawer, open: false } });
  const ask = (id: string) => set({ drawer: { ...drawer, mode: 'investigate', questionId: id, sourceId: null } });
  return <div className="drawer-backdrop" onMouseDown={e => { if (e.target === e.currentTarget) close(); }}><aside className="drawer" role="dialog" aria-modal="true" aria-label="Contextual investigation"><div className="drawer-header"><div><div className="eyebrow">D2 · {drawer.mode === 'evidence' ? 'Evidence details' : 'Investigate evidence'}</div><h2>{drawer.mode === 'evidence' ? drawer.sourceId : 'Contextual investigation'}</h2><p>{patient.display} · {padRange(drawer.scope)} · revision {evidence.revision}</p></div><IconButton label="Close drawer" onClick={close}><X size={18} /></IconButton></div>{drawer.mode === 'evidence' ? <EvidenceDetails source={source} onBack={() => set({ drawer: { ...drawer, mode: 'investigate', sourceId: null } })} /> : <div className="drawer-body"><div className="drawer-scope"><span>Effective scope</span><b>{padRange(drawer.scope)}</b><button type="button" onClick={() => set({ drawer: { ...drawer, scope: useApp.getState().selectedInterval } })}>Use selected interval</button></div>{result ? <InvestigationResult result={result} onSource={(id) => openDrawer(result.scope ?? drawer.scope, null, id)} /> : <><div className="suggested-header"><h3>Suggested questions</h3><span>Supported local recipes</span></div><div className="suggested-list">{scenario.questions.map((question: any) => <button key={question.id} type="button" onClick={() => ask(question.id)}><span className="question-id">{question.id}</span><span><strong>{question.question}</strong><small>{question.family} · {question.operation}</small></span><ArrowUpRight size={14} /></button>)}</div><div className="unsupported-note"><Info size={15} /><span>Unsupported diagnosis or unknown questions return a scoped limitation and never invent a finding.</span></div></>}</div>}</aside></div>;
}

function EvidenceDetails({ source, onBack }: { source: any; onBack: () => void }) {
  return <div className="drawer-body evidence-details"><Button onClick={onBack} variant="quiet"><ArrowLeft size={14} /> Back to investigation</Button>{source ? <><div className="source-resolved"><Pill tone="blue">Resolved source</Pill><h3>{source.id}</h3><p>As-used source identity · current state resolution</p></div><div className="detail-list">{Object.entries(source).filter(([k]) => !['text', 'quote', 'slots', 'record', 'vector'].includes(k)).map(([k, v]) => <div key={k}><span>{k.replaceAll('_', ' ')}</span><b>{typeof v === 'object' ? JSON.stringify(v) : String(v)}</b></div>)}</div>{source.text && <div className="source-text"><div className="eyebrow">Authored source text</div><p>{source.text}</p></div>}{source.quote && <div className="source-text"><div className="eyebrow">Exact source span</div><p>“{source.quote}”</p></div>}</> : <div className="empty-state"><AlertCircle size={18} /> Source is unavailable in the current as-used state. This may be a true gap or an unpublished record.</div>}</div>;
}

function InvestigationResult({ result, onSource }: { result: Investigation; onSource: (id: string) => void }) {
  const [expanded, setExpanded] = useState(false);
  const { evidence, savedInvestigations, set } = useApp();
  const saved = savedInvestigations.find(x => x.questionId === result.question_id);
  const saveSnapshot = () => {
    if (saved) return;
    set({ savedInvestigations: [...savedInvestigations, { id: `INV-${result.question_id}-${Date.now()}`, questionId: result.question_id ?? 'unknown', snapshot: engine.snapshot(evidence, result), result }] });
  };
  return <div className="investigation-result"><div className="result-status"><Pill tone={result.answerability === 'supported' ? 'green' : 'amber'}>{result.answerability.replace('_', ' ')}</Pill><span>{result.question_id} · {result.scope ? padRange(result.scope as Range) : 'scoped'}</span></div><h3>{scenario.questions.find((q: any) => q.id === result.question_id)?.question}</h3><p className="result-narrative">{result.narrative || result.limitation}</p><FactTiles facts={result.facts} />{result.difference != null && <div className="comparison-callout"><b>{result.difference > 0 ? '+' : ''}{result.difference} bpm</b><span>{result.comparison} comparison · target {result.target} vs reference {result.reference}</span></div>}{result.groups && <div className="result-groups">{result.groups.map(g => <div key={g.id}><span>{shortTime(g.interval[0])}–{shortTime(g.interval[1])}</span><b>{fmt(g.cumulative, 2)} margin-min</b><small>{g.minutes} min · {g.epoch || 'HR rule'}</small></div>)}</div>}{result.limitation && result.answerability === 'qualified' && <div className="limitation"><Info size={14} />{result.limitation}</div>}{saved && <div className="saved-callout"><Archive size={14} /><span>Saved as-used snapshot at <b>{saved.snapshot.asUsed}</b> · revision {saved.snapshot.revision}{saved.snapshot.revision !== evidence.revision ? <small>Current evidence is now revision {evidence.revision}; the saved result remains immutable.</small> : null}</span></div>}<div className="result-section"><button type="button" className="disclosure" onClick={() => setExpanded(x => !x)}><ChevronDown size={15} className={expanded ? 'rotated' : ''} /> How this finding was derived</button>{expanded && <div className="derivation"><div><span>Typed operations</span><b>{result.tools?.join(' · ')}</b></div><div><span>Actual scope</span><b>{result.scope ? JSON.stringify(result.scope) : '—'}</b></div><div><span>Evidence selectors</span><b>{(result.source_selectors ?? []).map((x: any) => x.type).join(' · ') || '—'}</b></div>{result.reasons?.length > 0 && <div><span>Exclusions</span><b>{result.reasons.filter(Boolean).join(' · ')}</b></div>}</div>}</div><div className="source-links"><div className="eyebrow">Sources · {result.evidence?.length ?? 0}</div><div>{(result.evidence ?? []).slice(0, 12).map(id => <button key={id} type="button" onClick={() => onSource(id)}><Link2 size={13} />{id}</button>)}</div></div><div className="result-actions"><Button onClick={() => setExpanded(true)}>Inspect derivation</Button>{result.question_id === 'Q09' && <Button variant="primary" disabled={!!saved} onClick={saveSnapshot}>{saved ? 'Saved as-used snapshot' : 'Save as-used snapshot'}</Button>}</div></div>;
}

function Handoff() {
  const { evidence, handoff, set, artifacts, openDrawer } = useApp();
  const [scopeMode, setScopeMode] = useState<'day3' | 'course' | 'custom'>('day3');
  const [focus, setFocus] = useState(handoff.focus);
  const artifact = artifacts.find(a => a.id === 'HANDOFF-DAY3');
  const result = handoff.result;
  const scope: Range = scopeMode === 'day3' ? [2880, 4320] : scopeMode === 'course' ? [0, 4320] : useApp.getState().selectedInterval;
  const generate = () => { const next = engine.handoff(evidence, scope, { focus }); set({ handoff: { result: next, range: scope, focus, edits: Object.fromEntries(next.report_claims.map(c => [c.id ?? '', c.text])) } }); };
  const claims = result?.report_claims ?? [];
  const updateClaim = (id: string, text: string) => set({ handoff: { ...useApp.getState().handoff, edits: { ...useApp.getState().handoff.edits, [id]: text } } });
  const save = () => { if (!result) return; const edited = claims.map(c => ({ ...c, text: handoff.edits[c.id ?? ''] ?? c.text })); if (!artifact) set({ artifacts: [createArtifact(engine, evidence, { ...result, report_claims: edited }, { id: 'HANDOFF-DAY3', kind: 'handoff', title: 'Day 3 longitudinal handoff' })] }); else set({ artifacts: artifacts.map(a => a.id === artifact.id ? reviseArtifact(a, edited) : a) }); };
  const approve = () => { if (artifact) set({ artifacts: artifacts.map(a => a.id === artifact.id ? approveArtifact(a, 'Supervising clinician') : a) }); };
  const regenerate = () => { if (!artifact) return generate(); const next = engine.handoff(evidence, scope, { focus }); set({ artifacts: artifacts.map(a => a.id === artifact.id ? regenerateArtifact(engine, a, evidence, next) : a), handoff: { result: next, range: scope, focus, edits: Object.fromEntries(next.report_claims.map(c => [c.id ?? '', c.text])) } }); };
  return <main className="page handoff-page"><div className="page-heading"><div><div className="eyebrow">D3 · Independent evidence manifest</div><h1>Handoff</h1><p>Clinician-editable review with source-bound claims and preserved versions</p></div><div className="heading-actions"><Button onClick={() => window.print()}><Printer size={14} /> Print / export</Button><Button variant="primary" onClick={generate}><Sparkles size={15} /> Generate handoff</Button></div></div><div className="handoff-controls panel"><label>Scope<select value={scopeMode} onChange={e => setScopeMode(e.target.value as any)}><option value="day3">Day 3 · last completed day</option><option value="course">Full recorded course</option><option value="custom">Selected interval</option></select></label><label>Focus<select value={focus} onChange={e => setFocus(e.target.value)}><option>Complete review</option><option>Monitoring-course review</option><option>Selected clinical interval</option><option>Coverage and continuity</option></select></label><div className="as-used"><span>As-used revision</span><b>{evidence.id} · {padRange(scope)}</b></div></div>{!result ? <div className="panel handoff-empty"><div className="empty-icon"><BookOpen size={22} /></div><h2>Generate an independent handoff</h2><p>The handoff computes its own physiology, learned pattern, deterministic rule and source-attributed clinical manifest. It does not reuse a D2 answer.</p><Button variant="primary" onClick={generate}><Sparkles size={15} /> Generate Day 3 handoff</Button></div> : <div className="handoff-layout"><div className="panel report-panel"><div className="report-title"><div><Pill tone="blue">Fictional case · P-014</Pill><h2>Longitudinal monitoring handoff</h2><p>{padRange(result.interval)} · {focus} · {evidence.id}</p></div><div className="report-status">{artifact ? <Pill tone={artifactVersion(artifact)?.approval ? 'green' : 'amber'}>{artifactVersion(artifact)?.approval ? `Approved v${artifact.current}` : `Draft v${artifact.current}`}</Pill> : <Pill tone="amber">Unsaved draft</Pill>}</div></div><div className="report-summary"><FactTiles facts={result.facts} /><div className="summary-line"><span><b>{result.learned.length}</b> learned groups · {result.learned.reduce((n, g) => n + g.minutes, 0)} qualifying min</span><span><b>{result.deterministic.length}</b> independent HR-rule groups</span><span><b>{Object.keys(result.clinical_occurrences).length}</b> deduplicated clinical occurrences</span></div></div><div className="claim-editor">{claims.map(c => <section key={c.id}><div className="claim-heading"><Pill tone={c.section.includes('Clinical') ? 'blue' : c.section.includes('Learned') ? 'purple' : 'teal'}>{c.section}</Pill><span>{handoff.edits[c.id ?? ''] && handoff.edits[c.id ?? ''] !== c.text ? 'Authored edit' : 'Engine claim'}</span></div><textarea value={handoff.edits[c.id ?? ''] ?? c.text} onChange={e => updateClaim(c.id ?? '', e.target.value)} /><div className="claim-sources">{c.sources.map((s: any, i: number) => <button type="button" key={`${c.id}-${i}`} onClick={() => openDrawer(result.interval, null, s.id ?? s.type)}><Link2 size={12} />{s.id ?? s.type}</button>)}</div></section>)}</div><div className="report-actions"><Button onClick={save}><Archive size={14} /> Save version</Button>{artifact && <><Button onClick={regenerate}><RefreshCw size={14} /> Regenerate current</Button><Button variant="primary" onClick={approve} disabled={!!artifactVersion(artifact)?.approval}><ShieldCheck size={14} /> Approve current</Button></>}</div></div><aside className="handoff-side"><div className="panel manifest-panel"><SectionHeader title="Evidence manifest" subtitle="Independent selection and exclusions" /><div className="manifest-list">{Object.entries(result.manifest).map(([k, v]) => <div key={k}><span>{k.replaceAll('_', ' ')}</span><b>{typeof v === 'object' ? JSON.stringify(v) : String(v)}</b></div>)}</div></div><div className="panel limitation-panel"><h3><Info size={15} /> Limitations</h3><p>Missing or unqualified data do not establish absence of symptoms. Temporal associations do not establish causation. Archived custody and processing access are separate source states.</p></div></aside></div>}</main>;
}

function Recording() {
  const { evidence, selectedInterval, openDrawer } = useApp();
  const range: Range = selectedInterval[1] - selectedInterval[0] > 30 ? [3002, 3010] : selectedInterval;
  const c = engine.coverage(evidence, range);
  const before = engine.coverage(engine.initialState(), [3002, 3010]);
  const blockSecond = Math.floor(range[0] * 60);
  const [inspectSecond, setInspectSecond] = useState(String(blockSecond));
  const block = engine.block(evidence, 'wrist', Number(inspectSecond));
  const stages = ['L0 radio received', 'L1 validated', 'L2 durable phone', 'L3 observed', 'L4 verified archive'];
  return <main className="page recording-page"><div className="page-heading"><div><div className="eyebrow">Source lineage · acquisition, access, verification</div><h1>Recording & evidence</h1><p>Independent chest / wrist streams, mapped source blocks and recovery state</p></div><div className="heading-actions"><Button onClick={() => openDrawer(range, 'Q09')}><Search size={14} /> Investigate coverage</Button><Link className="button button-primary" to="/monitoring">Open monitoring <ArrowUpRight size={14} /></Link></div></div><div className="recording-hero panel"><div className="hero-copy"><Pill tone="amber">Recovery hero · {padRange(range)}</Pill><h2>Same original wrist blocks, new access state</h2><p>Historical pending originals are distinct from current connection state. Recovery is atomic, indexed and presenter-controlled.</p><div className="before-after"><div><span>Opening state</span><b>{before.wrist_access}s</b><small>access · {before.wrist_pending}s pending · {before.model_eligible_minutes} eligible min</small></div><ArrowUpRight size={18} /><div><span>Current state</span><b>{c.wrist_access}s</b><small>access · {c.wrist_pending}s pending · {c.model_eligible_minutes} eligible min</small></div></div></div><div className="hero-flow"><div className="flow-node"><Radio size={18} /><b>Chest</b><small>connected · 86,400 s</small></div><div className="flow-line" /><div className="flow-node"><Waves size={18} /><b>Wrist</b><small>{evidence.recovered ? 'indexed originals' : '120 s pending'}</small></div><div className="flow-line" /><div className="flow-node"><Archive size={18} /><b>Evidence store</b><small>L3 access · L4 custody</small></div></div></div><div className="recording-grid"><div className="recording-main"><div className="panel node-panel"><SectionHeader title="Source coverage lanes" subtitle={`${duration(range)} selected · actual geometry, not nominal extent`} /><CoverageLane label="Chest recording" recorded={c.chest_recorded} access={c.chest_access} verified={c.chest_verified} total={c.requested_seconds} color="var(--ecg)" /><CoverageLane label="Wrist recording" recorded={c.wrist_recorded} access={c.wrist_access} verified={c.wrist_verified} total={c.requested_seconds} color="var(--ppg)" /><CoverageLane label="Joint ECG + PPG access" recorded={c.joint_ecg_ppg_access} access={c.joint_ecg_ppg_access} verified={c.joint_ecg_ppg_access} total={c.requested_seconds} color="var(--learned)" /><div className="gap-callout"><AlertCircle size={15} /><span><b>True gaps stay gaps.</b> Ten seconds of wrist acquisition and 120 seconds of historical pending originals are not conflated; ECG remains continuous through the pending interval.</span></div></div><div className="panel lineage-panel"><SectionHeader title="Transfer progression" subtitle="Recovery and archive custody are separate transitions" /><div className="stage-list">{stages.map((s, i) => <div key={s} className={`stage ${i < 3 || evidence.recovered && i === 3 || evidence.archive_repaired && i === 4 ? 'complete' : 'pending'}`}><span>{i < 3 || evidence.recovered && i === 3 || evidence.archive_repaired && i === 4 ? <Check size={14} /> : i + 1}</span><div><b>{s}</b><small>{i === 3 && !evidence.recovered ? 'wrist transfer pending' : i === 4 && !evidence.archive_repaired ? 'archive verification pending' : 'current source state recorded'}</small></div></div>)}</div><div className="revision-log"><div className="eyebrow">Revision log</div>{evidence.revisionLog.length ? evidence.revisionLog.slice(-4).reverse().map(x => <div key={x.revision}><b>r{x.revision}</b><span>{x.action.replaceAll(/([A-Z])/g, ' $1').toLowerCase()} · as-of {engine.time(x.asOf)}</span></div>) : <div className="empty-state">No material transitions yet.</div>}</div></div></div><aside className="recording-side"><div className="panel block-inspector"><SectionHeader title="Inspect source block" subtitle="One-second identity, clock map and custody" /><label>Course second<input type="number" value={inspectSecond} onChange={e => setInspectSecond(e.target.value)} /></label>{block ? <div className="block-details">{[['identity', block.id ?? 'Unavailable'], ['node', block.node], ['recorded', String(block.recorded)], ['accessible', String(block.access)], ['verified', String(block.verified)], ['receipt', block.receipt ?? 'none'], ['native tick', block.native_tick_us ? `${block.native_tick_us} µs` : '—'], ['clock map', block.map_id], ['config', block.configuration]].map(([k, v]) => <div key={k}><span>{k}</span><b>{v}</b></div>)}</div> : <div className="empty-state">No source identity for this second. True gaps have no fabricated block ID or digest.</div>}<Button onClick={() => openDrawer(range, null, block?.id ?? 'MAP-W1')} variant="secondary"><Link2 size={14} /> Open source details</Button></div><div className="panel quality-panel"><h3><ShieldCheck size={15} /> Quality layers</h3><div><span>Acquisition access</span><b>source geometry</b></div><div><span>Validity</span><b>prepared record</b></div><div><span>PPG qualification</span><b>separate gate</b></div><div><span>Model eligibility</span><b>not clinical risk</b></div><div><span>HRV</span><b>assessment-only</b></div></div></aside></div><div className="page-note"><Info size={14} /> Current opening status is connected for both devices. Pending historical delivery is not shown as a live disconnection.</div></main>;
}

function CoverageLane({ label, recorded, access, verified, total, color }: { label: string; recorded: number; access: number; verified: number; total: number; color: string }) {
  return <div className="coverage-lane"><div><span>{label}</span><b>{recorded.toLocaleString()} recorded · {access.toLocaleString()} access · {verified.toLocaleString()} verified</b></div><div className="lane-track"><i style={{ width: `${pct(recorded, total)}%`, background: color }} /><i style={{ width: `${pct(access, total)}%`, background: color, opacity: .55 }} /><i style={{ width: `${pct(verified, total)}%`, background: color, opacity: .28 }} /></div><div className="lane-legend"><span><i style={{ background: color }} />Recorded</span><span><i style={{ background: color, opacity: .55 }} />Accessible</span><span><i style={{ background: color, opacity: .28 }} />Verified</span></div></div>;
}

function PresenterPanel() {
  const { evidence, presenterOpen, set, apply, reset } = useApp();
  if (!presenterOpen) return null;
  const advance = (n: number) => apply({ type: 'advance', cursor: Math.min(4365, evidence.cursor + n) });
  return <div className="presenter-backdrop" onMouseDown={e => { if (e.target === e.currentTarget) set({ presenterOpen: false }); }}><aside className="presenter-panel"><div className="drawer-header"><div><div className="eyebrow">Presenter controls</div><h2>Controlled scenario state</h2><p>Not a clinician destination · Alt + Shift + D</p></div><IconButton label="Close presenter panel" onClick={() => set({ presenterOpen: false })}><X size={18} /></IconButton></div><div className="presenter-body"><div className="presenter-clock"><span>Virtual cursor</span><b>{evidence.cursor.toFixed(1)} min</b><small>{engine.time(evidence.cursor)} · revision {evidence.revision}</small></div><div className="presenter-actions"><div className="eyebrow">Advance clock</div><div><Button onClick={() => advance(1)}>+1 min</Button><Button onClick={() => advance(10)}>+10 min</Button><Button onClick={() => advance(45)}>+45 min</Button></div></div><div className="presenter-actions"><div className="eyebrow">Indexed transitions</div><Button onClick={() => apply({ type: 'recover' })} disabled={evidence.recovered}><RefreshCw size={14} /> Recover wrist originals</Button><Button onClick={() => apply({ type: 'verifyArchive' })} disabled={evidence.archive_repaired}><ShieldCheck size={14} /> Verify archive custody</Button></div><div className="presenter-state"><div><span>DOC15</span><b>{evidence.note ? 'published' : 'unpublished'}</b></div><div><span>Wrist recovery</span><b>{evidence.recovered ? 'complete' : 'pending'}</b></div><div><span>Archive</span><b>{evidence.archive_repaired ? 'verified' : 'pending'}</b></div><div><span>A05 / R02</span><b>{evidence.new_reference ? 'effective' : evidence.live_assessment ? 'complete' : 'not selected'}</b></div></div><Button variant="danger" onClick={() => { if (window.confirm('Reset presenter state and saved snapshots?')) reset(); }}>Reset local demo state</Button></div></aside></div>;
}

function AppShell() {
  const { evidence, presenterOpen, set } = useApp();
  const location = useLocation();
  const navigate = useNavigate();
  useEffect(() => { const onKey = (e: KeyboardEvent) => { if (e.altKey && e.shiftKey && e.key.toLowerCase() === 'd') { e.preventDefault(); set({ presenterOpen: !useApp.getState().presenterOpen }); } if (e.key === 'Escape') { const state = useApp.getState(); if (state.drawer.open) set({ drawer: { ...state.drawer, open: false } }); else if (state.presenterOpen) set({ presenterOpen: false }); } }; window.addEventListener('keydown', onKey); return () => window.removeEventListener('keydown', onKey); }, [set]);
  return <div className="app-shell"><aside className="sidebar"><div className="brand"><div className="brand-mark"><Activity size={22} /></div><div><strong>Clinical Intelligence</strong><span>AUD/SUD monitoring</span></div></div><div className="nav-label">Workspace</div><nav>{navItems.map(item => { const Icon = item.icon; return <Link key={item.path} to={item.path} className={location.pathname === item.path ? 'active' : ''}><Icon size={17} /><span>{item.label}</span></Link>; })}</nav><div className="sidebar-footer"><div className="connected"><i />Recording active</div><span>Chest & wrist connected</span><span>Evidence revision {evidence.revision}</span><button type="button" className="presenter-hint" onClick={() => set({ presenterOpen: true })}><Settings2 size={13} /> Presenter controls</button></div></aside><div className="app-content"><header className="context-header"><div className="case-chip"><span>{initials()}</span><div><b>{patient.display}</b><small>{patient.age} yrs · {patient.sex[0].toUpperCase() + patient.sex.slice(1)} · Supervised withdrawal</small></div></div><div className="header-status"><span className="active-status"><i />Monitoring active</span><span><b>{engine.time(evidence.cursor)}</b><small>IST (UTC+05:30) · {engine.completed(evidence) / 60} h recorded course</small></span><Pill tone="amber">{engine.coverage(evidence, [2880, 4320]).wrist_pending}s wrist originals pending</Pill></div></header><Routes><Route path="/overview" element={<Overview />} /><Route path="/monitoring" element={<Monitoring />} /><Route path="/assessments" element={<Assessments />} /><Route path="/clinical-records" element={<Records />} /><Route path="/handoff" element={<Handoff />} /><Route path="/recording" element={<Recording />} /><Route path="*" element={<Navigate to="/overview" replace />} /></Routes></div><EvidenceDrawer /><PresenterPanel /></div>;
}

createRoot(document.getElementById('root')!).render(<BrowserRouter><AppShell /></BrowserRouter>);
