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
  livePausedAt: number | null;
  markedIntervals: Range[];
  drawer: { open: boolean; mode: DrawerMode; scope: Range; questionId: string | null; sourceId: string | null; sourceState?: EvidenceState; history: { questionId: string; result: Investigation }[] };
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

const MAX_ACQUISITION_SECONDS = 4365 * 60;
let acquisitionSeconds = initialEvidence.cursor * 60;
let acquisitionLastTick = performance.now();
let acquisitionTimer: ReturnType<typeof setTimeout> | null = null;
const acquisitionListeners = new Set<() => void>();

function getAcquisitionSeconds() { return acquisitionSeconds; }
function emitAcquisitionClock() { acquisitionListeners.forEach(listener => listener()); }
function acquisitionTick() {
  const now = performance.now();
  const delta = Math.min(250, Math.max(0, now - acquisitionLastTick));
  acquisitionLastTick = now;
  if (acquisitionSeconds < MAX_ACQUISITION_SECONDS) {
    acquisitionSeconds = Math.min(MAX_ACQUISITION_SECONDS, acquisitionSeconds + delta / 1000);
    emitAcquisitionClock();
  }
  acquisitionTimer = acquisitionSeconds < MAX_ACQUISITION_SECONDS ? setTimeout(acquisitionTick, 100) : null;
}
function ensureAcquisitionClock() {
  if (!acquisitionTimer && acquisitionSeconds < MAX_ACQUISITION_SECONDS) {
    acquisitionLastTick = performance.now();
    acquisitionTimer = setTimeout(acquisitionTick, 100);
  }
}
function setAcquisitionClock(seconds: number) {
  acquisitionSeconds = Math.min(MAX_ACQUISITION_SECONDS, Math.max(0, seconds));
  acquisitionLastTick = performance.now();
  emitAcquisitionClock();
  ensureAcquisitionClock();
}
function subscribeAcquisitionClock(listener: () => void) {
  acquisitionListeners.add(listener);
  ensureAcquisitionClock();
  return () => { acquisitionListeners.delete(listener); };
}
function useAcquisitionClock() {
  const [seconds, setSeconds] = useState(getAcquisitionSeconds());
  useEffect(() => subscribeAcquisitionClock(() => setSeconds(getAcquisitionSeconds())), []);
  return seconds;
}

const useApp = create<Store>()(persist((set, get) => ({
  evidence: initialEvidence,
  period: '24h',
  range: [2880, 4320],
  viewport: [2995, 3015],
  selectedInterval: [3002, 3005],
  selectedEpisodeId: 'M1-3002-3005-REF-M01',
  selectedAssessmentId: 'A04',
  sort: 'cumulative',
  rule: { threshold: 95, movement: 'any' },
  monitorTab: 'timeline',
  livePaused: false,
  livePausedAt: null,
  markedIntervals: [],
  drawer: { open: false, mode: 'investigate', scope: [2880, 4320], questionId: null, sourceId: null, sourceState: undefined, history: [] },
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
  reset: () => {
    setAcquisitionClock(initialEvidence.cursor * 60);
    set({
      evidence: engine.initialState(), period: '24h', range: [2880, 4320], viewport: [2995, 3015],
      selectedInterval: [3002, 3005], selectedEpisodeId: 'M1-3002-3005-REF-M01', selectedAssessmentId: 'A04',
      sort: 'cumulative', rule: { threshold: 95, movement: 'any' }, monitorTab: 'timeline', livePaused: false, livePausedAt: null,
      markedIntervals: [], drawer: { open: false, mode: 'investigate', scope: [2880, 4320], questionId: null, sourceId: null, sourceState: undefined, history: [] },
      presenterOpen: false, noteText: '', savedInvestigations: [], artifacts: [], handoff: { result: null, range: [2880, 4320], focus: 'Complete review', edits: {} },
    });
  },
  openDrawer: (scope = get().selectedInterval, questionId = null, sourceId = null) => set({ drawer: { ...get().drawer, open: true, mode: sourceId ? 'evidence' : 'investigate', scope, questionId, sourceId, sourceState: sourceId ? get().evidence : undefined } }),
}), {
  name: 'clinical-intelligence-workspace',
  partialize: (s) => ({
    evidence: s.evidence, period: s.period, range: s.range, viewport: s.viewport, selectedInterval: s.selectedInterval,
    selectedEpisodeId: s.selectedEpisodeId, selectedAssessmentId: s.selectedAssessmentId, sort: s.sort, rule: s.rule,
    monitorTab: s.monitorTab, livePaused: s.livePaused, livePausedAt: s.livePausedAt, markedIntervals: s.markedIntervals, noteText: s.noteText, savedInvestigations: s.savedInvestigations,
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
function formatDateTime(m: number) { return new Intl.DateTimeFormat('en-IN', { timeZone: scenario.time.timezone, day: '2-digit', month: 'short', hour: '2-digit', minute: '2-digit', hourCycle: 'h23' }).format(new Date(engine.ts(m))).replace(',', ''); }
function formatClock(m: number) { return new Intl.DateTimeFormat('en-IN', { timeZone: scenario.time.timezone, hour: '2-digit', minute: '2-digit', hourCycle: 'h23' }).format(new Date(engine.ts(m))); }
function formatSourceTime(second: number) { return `${formatDateTime(second / 60)}:${String(Math.floor(second % 60)).padStart(2, '0')}`; }
function formatWaveTime(second: number) { return new Intl.DateTimeFormat('en-IN', { timeZone: scenario.time.timezone, hour: '2-digit', minute: '2-digit', second: '2-digit', hourCycle: 'h23' }).format(new Date(engine.ts(second / 60))); }
function formatElapsed(minutes: number) { const rounded = Math.max(0, Math.round(minutes)); const hours = Math.floor(rounded / 60); const mins = rounded % 60; return hours ? `${hours}h ${mins}m` : `${mins} min`; }
function toCourseMinute(value: string) { const parsed = Date.parse(`${value}:00+05:30`); return Math.round((parsed - Date.parse(scenario.time.start)) / 60000); }
function toDateTimeInput(m: number) { const parts = new Intl.DateTimeFormat('en-CA', { timeZone: scenario.time.timezone, year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', hourCycle: 'h23' }).formatToParts(new Date(engine.ts(m))); const get = (type: string) => parts.find(p => p.type === type)?.value ?? ''; return `${get('year')}-${get('month')}-${get('day')}T${get('hour')}:${get('minute')}`; }
function boundedRange(start: number, end: number, bounds: Range, minimum = 1): Range { const lo = Math.max(bounds[0], Math.min(start, bounds[1] - minimum)); const hi = Math.max(lo + minimum, Math.min(end, bounds[1])); return [lo, hi]; }
function rangeInScope(current: Range, scope: Range, fallback: Range = scope): Range { return current[1] <= scope[0] || current[0] >= scope[1] ? fallback : boundedRange(current[0], current[1], scope); }
function sameRange(a: Range, b: Range) { return a[0] === b[0] && a[1] === b[1]; }
function padRange(r: Range) { return `${formatDateTime(r[0])} – ${formatDateTime(r[1])}`; }
function shortTime(m: number) { return formatDateTime(m); }
function duration(r: Range) { return formatElapsed(r[1] - r[0]); }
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

function Chart({ option, className = '', onInit }: { option: echarts.EChartsOption; className?: string; onInit?: (chart: echarts.ECharts) => void }) {
  const node = useRef<HTMLDivElement>(null);
  const chart = useRef<echarts.ECharts | null>(null);
  const optionRef = useRef(option);
  const onInitRef = useRef(onInit);
  optionRef.current = option;
  onInitRef.current = onInit;
  useEffect(() => {
    if (!node.current) return;
    chart.current = echarts.init(node.current, undefined, { renderer: 'canvas' });
    chart.current.setOption(optionRef.current, { notMerge: true });
    onInitRef.current?.(chart.current);
    const observer = new ResizeObserver(() => chart.current?.resize());
    observer.observe(node.current);
    return () => { observer.disconnect(); chart.current?.dispose(); chart.current = null; };
  }, []);
  useEffect(() => {
    chart.current?.setOption(option, { notMerge: true, lazyUpdate: true });
  }, [option]);
  return <div ref={node} className={`chart ${className}`} />;
}

function WavePlot({ channel, unit, color, label, startSecond, endSecond, state }: { channel: string; unit: string; color: string; label: string; startSecond?: number; endSecond: number; state: EvidenceState }) {
  const ref = useRef<HTMLDivElement>(null);
  const plot = useRef<uPlot | null>(null);
  const [message, setMessage] = useState('');
  const start = Math.max(0, startSecond ?? endSecond - 20);
  const dataRef = useRef<[number[], (number | null)[]]>([[0], [null]]);
  useEffect(() => {
    if (!ref.current) return;
    plot.current = new uPlot({ width: ref.current.clientWidth || 420, height: 140, legend: { show: false }, scales: { x: { time: false } }, series: [{}, { label, stroke: color, width: 1.2 }], axes: [{ stroke: '#8393a0', grid: { stroke: '#edf1f4', width: 1 }, font: '11px Inter', values: (_u, vals) => vals.map(v => formatWaveTime(Number(v))) }, { stroke: '#8393a0', grid: { stroke: '#edf1f4', width: 1 }, font: '11px Inter', size: 52, label: unit }], cursor: { drag: { x: true, y: false } } }, dataRef.current, ref.current);
    return () => { plot.current?.destroy(); plot.current = null; };
  }, []);
  useEffect(() => {
    if (!plot.current) return;
    const nominalRate = channel === 'ECG' ? 128 : channel === 'EDA' ? 4 : channel === 'TEMP' || channel === 'ENV' ? 1 : 80;
    const displayRate = Math.max(1, Math.min(nominalRate, Math.floor(3000 / Math.max(1, endSecond - start))));
    const raw = waveform.read(channel, start, endSecond, state, { rate: displayRate, maxPoints: 3000 });
    const xs = raw.map(([x]) => x);
    const ys = raw.map(([, value]) => {
      if (typeof value === 'number') return value;
      if (value && typeof value === 'object') return 'az' in value ? value.az ?? null : 'temperature' in value ? value.temperature ?? null : null;
      return null;
    });
    const has = ys.some(v => v != null);
    setMessage(has ? '' : 'Unavailable for this source interval');
    dataRef.current = [xs, ys];
    plot.current.setData(dataRef.current);
    // Keep a fixed 20-second domain even when the reader returns a sparse/null tail.
    plot.current.setScale('x', { min: start, max: endSecond });
    if (plot.current.axes[1]) plot.current.axes[1].label = unit;
  }, [channel, start, endSecond, state, color, label, unit]);
  useEffect(() => {
    if (!ref.current) return;
    let lastWidth = ref.current.clientWidth || 420;
    const resize = () => {
      const width = ref.current?.clientWidth || 420;
      if (plot.current && width !== lastWidth) {
        lastWidth = width;
        plot.current.setSize({ width, height: 140 });
      }
    };
    const observer = new ResizeObserver(resize);
    observer.observe(ref.current);
    resize();
    return () => observer.disconnect();
  }, []);
  return <div className="wave-wrap"><div ref={ref} className="wave-plot" data-waveform-channel={channel} data-waveform-start={start} data-waveform-end={endSecond} />{message && <div className="wave-message">{message}</div>}</div>;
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
      <div className="metric-foot"><span>{subtitle}</span><span>{formatDateTime(row.m)} · {row[key] == null ? 'unavailable' : 'accepted'}</span></div>
      <MiniSparkline color={color} values={sparkRows.map(r => r?.[key] as number | null)} />
    </button>)}
  </div>;
}

function LiveMeasurementStrip({ state }: { state: EvidenceState }) {
  const latestMinute = engine.completed(state) - 1;
  const row = latestMinute >= 0 ? engine.project(latestMinute, state) : null;
  const metrics = [
    ['ECG HR', row?.hr, 'bpm', 'ECG · accepted minute', 'var(--ecg)', 1],
    ['PPG pulse', row?.pulse, 'bpm', 'Optical · accepted minute', 'var(--ppg)', 1],
    ['Skin conductance', row?.eda, 'µS', 'EDA · accepted minute', 'var(--eda)', 2],
    ['Wrist movement', row?.move_w, 'g', 'IMU-W · accepted minute', 'var(--motion-wrist)', 3],
    ['Skin temperature', row?.skin, '°C', 'TMP117 · accepted minute', 'var(--skin)', 1],
  ] as const;
  return <div className="live-measurements" aria-label="Latest accepted physiological measurements">
    {metrics.map(([label, value, unit, meta, color, digits]) => <div className="live-measurement" key={label}>
      <div className="live-measurement-head"><span>{label}</span><i style={{ background: color }} /></div>
      <div className="live-measurement-value">{fmt(value, digits)} <small>{unit}</small></div>
      <div className="live-measurement-meta">{meta}<br />{row ? `Updated ${formatDateTime(row.m)} IST` : 'No accepted observation'}</div>
    </div>)}
  </div>;
}

function ScopeControls() {
  const { period, viewport, selectedInterval, set } = useApp();
  const options: { id: Period; label: string; range: Range }[] = [
    { id: '1h', label: '1 hour', range: [4260, 4320] }, { id: '6h', label: '6 hours', range: [3960, 4320] },
    { id: '24h', label: 'Last 24 hours', range: [2880, 4320] }, { id: 'course', label: 'Full course', range: [0, 4320] },
  ];
  return <div className="scope-control">{options.map(o => <button key={o.id} type="button" className={period === o.id ? 'active' : ''} onClick={() => {
    const fallbackInterval: Range = [o.range[0], Math.min(o.range[0] + 5, o.range[1])];
    const nextSelected = o.id === '24h' ? [3002, 3005] as Range : rangeInScope(selectedInterval, o.range, fallbackInterval);
    set({ period: o.id, range: o.range, viewport: rangeInScope(viewport, o.range), selectedInterval: rangeInScope(nextSelected, o.range, fallbackInterval) });
  }}>{o.label}</button>)}</div>;
}

function SectionHeader({ eyebrow, title, subtitle, actions }: { eyebrow?: string; title: string; subtitle?: string; actions?: React.ReactNode }) {
  return <div className="section-header"><div>{eyebrow && <div className="eyebrow">{eyebrow}</div>}<h2>{title}</h2>{subtitle && <p>{subtitle}</p>}</div>{actions && <div className="section-actions">{actions}</div>}</div>;
}

function OverviewTrend() {
  const { evidence, range, selectedInterval, openDrawer, set, period } = useApp();
  const rows = useMemo(() => engine.observations(evidence, range), [evidence, range]);
  const option = useMemo<echarts.EChartsOption>(() => {
    const x = rows.map(r => r.m);
    return { animation: false, grid: [{ left: 56, right: 16, top: 22, height: 96 }, { left: 56, right: 16, top: 142, height: 70 }], xAxis: [{ type: 'category', gridIndex: 0, data: x, axisLabel: { color: '#748493', fontSize: 10, interval: Math.max(1, Math.floor(x.length / 6)), formatter: (v: string) => formatClock(Number(v)) }, axisLine: { lineStyle: { color: '#dce4ec' } }, axisTick: { show: false } }, { type: 'category', gridIndex: 1, data: x, axisLabel: { color: '#748493', fontSize: 10, interval: Math.max(1, Math.floor(x.length / 6)), formatter: (v: string) => formatClock(Number(v)) }, axisLine: { lineStyle: { color: '#dce4ec' } }, axisTick: { show: false } }], yAxis: [{ gridIndex: 0, min: 60, max: 112, name: 'bpm', nameTextStyle: { color: '#718292', fontSize: 10 }, axisLabel: { color: '#748493', fontSize: 10 }, splitLine: { lineStyle: { color: '#edf1f4' } } }, { gridIndex: 1, min: 2, max: 10, name: 'µS', nameTextStyle: { color: '#718292', fontSize: 10 }, axisLabel: { color: '#748493', fontSize: 10 }, splitLine: { lineStyle: { color: '#edf1f4' } } }], series: [{ name: 'ECG HR', type: 'line', xAxisIndex: 0, yAxisIndex: 0, data: rows.map(r => r.hr), showSymbol: false, connectNulls: false, lineStyle: { color: '#087b78', width: 1.4 }, markLine: { symbol: 'none', label: { position: 'middle', formatter: 'REF-G01 · 88 bpm', color: '#63798c', fontSize: 10 }, lineStyle: { color: '#8197aa', type: 'dashed' }, data: [{ yAxis: 88 }] } }, { name: 'EDA', type: 'line', xAxisIndex: 1, yAxisIndex: 1, data: rows.map(r => r.eda), showSymbol: false, connectNulls: false, lineStyle: { color: '#8a4d85', width: 1.4 } }], tooltip: { trigger: 'axis', valueFormatter: (v: any) => v == null ? 'unavailable' : String(v) }, axisPointer: { link: [{ xAxisIndex: 'all' }] }, dataZoom: [{ type: 'inside', xAxisIndex: [0, 1], filterMode: 'none' }] };
  }, [rows]);
  const intervalCoverage = engine.coverage(evidence, range);
  return <div className="panel trend-panel"><SectionHeader title="Course at a glance" subtitle={`Accepted minute-level trends · ${periodLabel(period)} · ${padRange(range)}`} actions={<button type="button" className="text-button" onClick={() => { set({ monitorTab: 'timeline', viewport: selectedInterval }); useApp.getState().set({ selectedInterval }); window.history.pushState({}, '', '/monitoring'); window.dispatchEvent(new PopStateEvent('popstate')); }}>View monitoring <ArrowUpRight size={14} /></button>} />
    <Chart option={option} className="overview-chart" />
    <div className="chart-lanes"><span>Learned</span><div className="lane lane-purple">{engine.groups(evidence, range).map(g => <i key={g.id} style={{ left: `${pct(g.interval[0] - range[0], range[1] - range[0])}%`, width: `${Math.max(1, pct(g.minutes, range[1] - range[0]))}%` }} />)}</div><span>Clinical</span><div className="lane lane-blue">{engine.assertions(evidence).filter(a => a.occurrence_time[0] >= range[0] && a.occurrence_time[0] < range[1]).map(a => <i key={a.id} style={{ left: `${pct(a.occurrence_time[0] - range[0], range[1] - range[0])}%` }} />)}</div></div>
    <div className="chart-legend"><span><i className="legend-dot ecg" /> ECG HR</span><span><i className="legend-dot eda" /> EDA</span><span><i className="legend-line" /> REF-G01 · 88 bpm</span><span>{intervalCoverage.wrist_pending ? <Pill tone="amber">{formatElapsed(intervalCoverage.wrist_pending / 60)} wrist pending in scope</Pill> : <Pill tone="green">No pending wrist data in scope</Pill>}</span><button type="button" className="legend-selection" onClick={() => openDrawer(selectedInterval)}>Selected {shortTime(selectedInterval[0])}–{shortTime(selectedInterval[1])}</button></div>
  </div>;
}

function periodLabel(p: Period) { return p === '24h' ? 'Last 24 hours' : p === 'course' ? 'Full course' : p === '1h' ? 'Last hour' : p === '6h' ? 'Last 6 hours' : 'Custom interval'; }

function episodeContext(group: Episode, evidence: EvidenceState) {
  const labels = [...new Set(group.members.map(m => engine.project(m, evidence)?.context).filter(Boolean).map(x => String(x).replaceAll('_', ' ')))];
  return labels.length ? labels.join(' · ') : 'context unavailable';
}

function QueuePanel({ compact = false, kind = 'M1' }: { compact?: boolean; kind?: 'M1' | 'HR' }) {
  const { evidence, range, sort, rule, set, selectedEpisodeId, openDrawer } = useApp();
  const effectiveSort = kind === 'HR' && sort === 'cumulative' ? 'peak' : sort;
  const groups = useMemo(() => engine.rank(engine.groups(evidence, range, kind === 'HR' ? { kind, ...rule } : { kind }), effectiveSort), [evidence, range, kind, rule, effectiveSort]);
  const [expanded, setExpanded] = useState(false);
  const fallbackId = groups[0]?.id;
  const sortOptions = kind === 'HR' ? ['peak', 'duration', 'recent'] : ['cumulative', 'peak', 'duration', 'recent'];
  return <div className={`panel queue-panel ${compact ? 'queue-compact' : ''}`}><SectionHeader title={kind === 'HR' ? 'Independent HR rule findings' : 'Prioritized physiological episodes'} subtitle={`${groups.length} ${kind === 'HR' ? 'deterministic groups' : 'learned groups'} · pattern preference, not urgency`} actions={<select aria-label="Episode sort" value={effectiveSort} onChange={e => set({ sort: e.target.value as Store['sort'] })}>{sortOptions.map(x => <option key={x} value={x}>{x === 'cumulative' ? 'Cumulative margin' : x === 'peak' ? 'Peak value' : x === 'duration' ? 'Duration' : 'Most recent'}</option>)}</select>} />
    <div className="queue-list">{groups.slice(0, compact && !expanded ? 3 : groups.length).map((g, i) => <button key={g.id} type="button" className={`queue-row ${selectedEpisodeId === g.id || (!selectedEpisodeId && fallbackId === g.id) ? 'selected' : ''}`} onClick={() => { set({ selectedEpisodeId: g.id, selectedInterval: g.interval, viewport: [Math.max(range[0], g.interval[0] - 5), Math.min(range[1], g.interval[1] + 5)] }); openDrawer(g.interval, kind === 'HR' ? 'Q06' : 'Q04'); }}><span className="rank-badge">{String(i + 1).padStart(2, '0')}</span><span className="queue-copy"><strong>{shortTime(g.interval[0])}–{shortTime(g.interval[1])}</strong><small>{g.minutes} qualifying min · {kind === 'HR' ? `${episodeContext(g, evidence)} · threshold ${rule.threshold}` : `${episodeContext(g, evidence)} · ${g.epoch || 'learned'}`}</small></span><span className="queue-value"><b>{kind === 'HR' ? `${fmt(g.peak, 0)}` : fmt(g.cumulative, 2)}</b><small>{kind === 'HR' ? 'peak bpm' : 'margin-min'}</small></span></button>)}</div>
    {compact && groups.length > 3 && <button type="button" className="panel-link button-link" onClick={() => setExpanded(x => !x)}>{expanded ? 'Show fewer groups' : `Show all ${groups.length} groups`} <ChevronDown size={14} /></button>}{!compact && <Link className="panel-link" to="/monitoring">Explore all episodes <ArrowUpRight size={14} /></Link>}
  </div>;
}

function AssessmentChange() {
  const { evidence, set, openDrawer } = useApp();
  const assessments = engine.assessments(evidence).filter(a => a.general_hr != null);
  const vals = assessments.map(a => a.general_hr as number); const min = Math.min(...vals) - 5, max = Math.max(...vals) + 5;
  const xFor = (i: number) => assessments.length === 1 ? 280 : 50 + i * (460 / (assessments.length - 1));
  const yFor = (v: number) => 112 - ((v - min) / (max - min)) * 72;
  const points = assessments.map((a, i) => `${xFor(i)},${yFor(a.general_hr)}`).join(' ');
  const last = assessments.at(-1);
  return <div className="panel assessment-panel"><SectionHeader title="Personal assessment trajectory" subtitle="Matched seated ECG HR · actual assessment slots and eligibility" actions={<div className="hero-delta">{last && last.general_hr != null ? `${last.general_hr - 88 > 0 ? '+' : '−'}${Math.abs(last.general_hr - 88)}` : '—'} <small>bpm</small><em>{last?.id ?? 'A04'} vs A01</em></div>} />
    <button type="button" className="assessment-chart-button" onClick={() => { const a = last ?? assessments[0]; if (a) { set({ selectedAssessmentId: a.id }); openDrawer(a.recording, null, a.id); } }}><svg viewBox="0 0 560 150" role="img" aria-label="Matched seated assessment heart rate trajectory"><line x1="42" y1="112" x2="528" y2="112" stroke="#dce4ec" /><line x1="42" y1={yFor(88)} x2="528" y2={yFor(88)} stroke="#8197aa" strokeDasharray="4 4" /><text x="528" y={yFor(88) - 5} textAnchor="end" fill="#6e8090" fontSize="10">REF-G01 · 88 bpm</text>{points && <polyline points={points} fill="none" stroke="#087b78" strokeWidth="2.5" />}{assessments.map((a, i) => { const x = xFor(i); const y = yFor(a.general_hr); return <g key={a.id}><circle cx={x} cy={y} r="5" fill="white" stroke="#087b78" strokeWidth="2.5" /><text x={x} y={y - 11} textAnchor="middle" fill="#274155" fontSize="11" fontWeight="700">{a.general_hr}</text><text x={x} y="130" textAnchor="middle" fill="#607488" fontSize="10">{a.id}{a.paired_count >= 3 ? '' : ' · limited'}</text></g>; })}</svg></button>
    <div className="trajectory-legend"><span><i className="legend-dot ecg" /> General descriptive median</span><span><i className="legend-dot learned" /> A04: −12 bpm vs A01</span><span><Pill tone="amber">A03 classifier unavailable · 2/5 paired</Pill></span></div><div className="panel-footer"><button type="button" className="text-button" onClick={() => openDrawer([2880, 2890], null, last?.id ?? 'A04')}>Inspect named references <ArrowUpRight size={14} /></button><span>Same documented seated condition</span></div>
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
  const events = engine.assertions(evidence).filter(a => a.occurrence_time[0] >= range[0] && a.occurrence_time[0] < range[1]).sort((a, b) => b.occurrence_time[0] - a.occurrence_time[0]).slice(0, 5);
  return <div className="panel events-panel"><SectionHeader title="Recent clinical events" subtitle="Source-attributed chronology" actions={<Link className="text-button" to="/clinical-records">Open clinical records <ArrowUpRight size={14} /></Link>} />{events.length ? <div className="event-list">{events.map(a => <button type="button" key={a.id} onClick={() => openDrawer(a.occurrence_time, null, a.id)} className="event-row"><span className={`event-icon ${a.action_status === 'completed' ? 'medication' : 'report'}`}>{a.action_status === 'completed' ? <Check size={13} /> : <FileText size={13} />}</span><span><strong>{a.quote}</strong><small>{a.attribution.replaceAll('_', ' ')} · {a.precision} · {shortTime(a.occurrence_time[0])}</small></span><ArrowUpRight size={14} /></button>)}</div> : <div className="empty-state">No accepted documentary events in this period.</div>}</div>;
}

function Overview() {
  const { evidence, range, openDrawer } = useApp();
  return <main className="page overview-page"><div className="page-heading"><div><div className="eyebrow">Day 3 review · 02 Dec 08:00 – 03 Dec 08:00</div><h1>Patient overview</h1><p>Longitudinal physiological & clinical evidence</p></div><div className="heading-actions"><ScopeControls /><Button onClick={() => openDrawer(range)} variant="secondary"><Search size={15} /> Investigate evidence</Button><Link className="button button-primary" to="/monitoring">Open timeline <ArrowUpRight size={15} /></Link></div></div><MetricStrip /><div className="overview-grid"><OverviewTrend /><QueuePanel compact /></div><div className="overview-lower"><AssessmentChange /><CoveragePanel /></div><ClinicalEvents range={range} /><div className="page-note"><Info size={14} /> Fictional case course with prepared local evidence responses; review source quality and clinical context alongside every finding.</div></main>;
}

function LayerToggle({ label, active, onClick, color }: { label: string; active: boolean; onClick: () => void; color?: string }) { return <button type="button" className={`layer-toggle ${active ? 'active' : ''}`} onClick={onClick}><i style={{ background: color }} />{label}</button>; }

function CourseNavigator() {
  const { evidence, viewport, range, set } = useApp();
  const rows = useMemo(() => engine.observations(evidence, [0, 4320]), [evidence]);
  const chartState = useRef({ rows, viewport, range });
  chartState.current = { rows, viewport, range };
  const option = useMemo<echarts.EChartsOption>(() => ({ animation: false, grid: { left: 2, right: 2, top: 4, bottom: 4 }, xAxis: { type: 'category', data: rows.map(r => r.m), show: false }, yAxis: { min: 60, max: 112, show: false }, series: [{ type: 'line', data: rows.map(r => r.hr), showSymbol: false, connectNulls: false, lineStyle: { color: '#087b78', width: 1 }, markArea: { silent: true, itemStyle: { color: 'rgba(114,81,181,.18)', borderColor: '#7251b5', borderWidth: 1 }, data: [[{ xAxis: viewport[0] }, { xAxis: viewport[1] }]] } }] }), [rows, viewport]);
  const onInit = (chart: echarts.ECharts) => {
    chart.on('datazoom', () => {
      const current = chartState.current;
      const zoom = ((chart.getOption().dataZoom as any[] | undefined)?.[0] as any) ?? {};
      const resolve = (value: any) => current.rows.find(r => r.m === Number(value))?.m ?? current.rows[Math.max(0, Math.min(current.rows.length - 1, Math.round(Number(value))))]?.m ?? current.viewport[0];
      const next = boundedRange(resolve(zoom.startValue), resolve(zoom.endValue), current.range);
      if (!sameRange(next, current.viewport)) set({ viewport: next });
    });
  };
  const interactiveOption = useMemo<echarts.EChartsOption>(() => ({ ...option, dataZoom: [{ type: 'inside', xAxisIndex: 0, startValue: viewport[0], endValue: viewport[1], filterMode: 'none' }, { type: 'slider', xAxisIndex: 0, height: 12, bottom: 0, startValue: viewport[0], endValue: viewport[1], showDataShadow: false, brushSelect: false, borderColor: '#dfe7ee', fillerColor: 'rgba(8,123,120,.18)', handleStyle: { color: '#087b78' } }] }), [option, viewport]);
  return <div className="course-navigator"><div className="navigator-title"><span>Full course navigator</span><small>30 Nov 08:00 – 03 Dec 08:00 · drag the selection to change viewport</small></div><Chart option={interactiveOption} onInit={onInit} className="navigator-chart" /></div>;
}

function TimelineChart() {
  const { evidence, range, viewport, selectedInterval, set } = useApp();
  const rows = useMemo(() => engine.observations(evidence, range), [evidence, range]);
  const visibleRows = useMemo(() => engine.observations(evidence, viewport), [evidence, viewport]);
  const chartState = useRef({ rows, viewport, range });
  chartState.current = { rows, viewport, range };
  const opt = useMemo<echarts.EChartsOption>(() => {
    const x = rows.map(r => r.m);
    const names = ['ECG HR', 'PPG pulse', 'Conductance', 'Chest movement', 'Wrist movement', 'Skin temp'];
    const colors = ['#087b78', '#2467a7', '#8a4d85', '#805b24', '#a47639', '#a34e45'];
    const keys = ['hr', 'pulse', 'eda', 'move_c', 'move_w', 'skin'];
    const grids = names.map((_, i) => ({ left: 100, right: 20, top: 22 + i * 76, height: 58 }));
    const xAxes = names.map((_, i) => ({ type: 'category', gridIndex: i, data: x, axisLabel: { show: i === names.length - 1, color: '#758596', fontSize: 10, interval: Math.max(1, Math.floor(x.length / 5)), formatter: (v: string) => formatClock(Number(v)) }, axisLine: { lineStyle: { color: '#dce4ec' } }, axisTick: { show: false }, splitLine: { show: true, lineStyle: { color: '#eef2f5' } } }));
    const yAxes = names.map((_, i) => ({ gridIndex: i, min: i === 0 || i === 1 ? 55 : i === 2 ? 2 : i === 5 ? 31 : 0, max: i === 0 || i === 1 ? 112 : i === 2 ? 10 : i === 5 ? 33 : 0.12, axisLabel: { color: '#718292', fontSize: 10, formatter: (v: number) => i === 0 || i === 1 || i === 2 || i === 5 ? `${v}` : `${v.toFixed(2)}` }, splitLine: { lineStyle: { color: '#eef2f5' } } }));
    const visiblePending = !evidence.recovered && viewport[0] < 3007 && viewport[1] > 3005 ? [Math.max(viewport[0], 3005), Math.min(viewport[1], 3007)] : null;
    const series: any[] = keys.map((key, i) => {
      const marks: any[] = [[{ xAxis: selectedInterval[0] }, { xAxis: selectedInterval[1] }]];
      if (visiblePending && [1, 2, 4, 5].includes(i)) marks.push([{ xAxis: visiblePending[0], itemStyle: { color: 'rgba(148,98,13,.14)', borderColor: '#c28a2d', borderWidth: 1 } }, { xAxis: visiblePending[1] }]);
      return { name: names[i], type: 'line', data: rows.map(r => r?.[key] as number | null), xAxisIndex: i, yAxisIndex: i, showSymbol: false, connectNulls: false, lineStyle: { width: 1.6, color: colors[i] }, markArea: { silent: true, itemStyle: { color: 'rgba(114,81,181,.10)' }, data: marks } };
    });
    series[0].markLine = { symbol: 'none', label: { position: 'middle', formatter: 'REF-G01 · 88 bpm', color: '#6e8090', fontSize: 10 }, lineStyle: { color: '#8297a7', type: 'dashed' }, data: [{ yAxis: 88 }] };
    return { animation: false, grid: grids, xAxis: xAxes as any, yAxis: yAxes as any, series: series as any, tooltip: { trigger: 'axis', axisPointer: { type: 'line' } }, axisPointer: { link: [{ xAxisIndex: 'all' }] }, dataZoom: [{ type: 'inside', xAxisIndex: names.map((_, i) => i), startValue: viewport[0], endValue: viewport[1], filterMode: 'none' }, { type: 'slider', xAxisIndex: names.map((_, i) => i), height: 12, bottom: 2, startValue: viewport[0], endValue: viewport[1], showDataShadow: false, brushSelect: false, fillerColor: 'rgba(8,123,120,.14)', handleStyle: { color: '#087b78' } }] };
  }, [rows, selectedInterval, evidence.recovered, viewport]);
  const onInit = (chart: echarts.ECharts) => {
    chart.on('datazoom', () => {
      const current = chartState.current;
      const zoom = ((chart.getOption().dataZoom as any[] | undefined)?.[0] as any) ?? {};
      const resolve = (value: any) => current.rows.find(r => r.m === Number(value))?.m ?? current.rows[Math.max(0, Math.min(current.rows.length - 1, Math.round(Number(value))))]?.m ?? current.viewport[0];
      const next = boundedRange(resolve(zoom.startValue), resolve(zoom.endValue), current.range);
      if (!sameRange(next, current.viewport)) set({ viewport: next });
    });
  };
  return <div className="timeline-chart-wrap"><CourseNavigator /><Chart option={opt} onInit={onInit} className="timeline-chart" /><div className="timeline-labels">{['ECG HR', 'PPG pulse', 'Conductance', 'Chest movement', 'Wrist movement', 'Skin temp'].map((x, i) => <span key={x}><i className={`legend-dot ${['ecg', 'ppg', 'eda', 'motion-c', 'motion-w', 'skin'][i]}`} /><b>{x}</b><small>{['bpm', 'bpm', 'µS', 'g', 'g', '°C'][i]}</small></span>)}</div><div className="timeline-footer"><Pill tone="purple">Selected {shortTime(selectedInterval[0])}–{shortTime(selectedInterval[1])}</Pill><Pill tone={evidence.recovered ? 'green' : 'amber'}>{evidence.recovered ? 'Wrist originals accessible' : 'Wrist access pending 10:05–10:07'}</Pill><span>{visibleRows.filter(r => r.margin !== null).length} eligible minutes in viewport · {duration(viewport)} viewport</span><div className="timeline-actions"><Button onClick={() => set({ selectedInterval: viewport })}>Select viewport</Button><Button onClick={() => set({ viewport: rangeInScope([2995, 3015], range), selectedInterval: rangeInScope([3002, 3005], range, [range[0], Math.min(range[0] + 5, range[1])]) })}>Reset</Button></div></div><TimelineRangeControls /><HistoricalWaveformInspector evidence={evidence} interval={selectedInterval} /></div>;
}

function TimelineRangeControls() {
  const { range, viewport, selectedInterval, set } = useApp();
  const update = (target: 'viewport' | 'selected', index: 0 | 1, value: string) => {
    const minute = toCourseMinute(value);
    if (!Number.isFinite(minute)) return;
    const current = target === 'viewport' ? viewport : selectedInterval;
    const next = [...current] as Range;
    next[index] = minute;
    const bounded = boundedRange(next[0], next[1], range);
    set(target === 'viewport' ? { viewport: bounded } : { selectedInterval: bounded });
  };
  return <div className="timeline-range-controls"><div><span>Viewport</span><label>From<input type="datetime-local" value={toDateTimeInput(viewport[0])} onChange={e => update('viewport', 0, e.target.value)} /></label><label>To<input type="datetime-local" value={toDateTimeInput(viewport[1])} onChange={e => update('viewport', 1, e.target.value)} /></label></div><div><span>Investigation interval</span><label>From<input type="datetime-local" value={toDateTimeInput(selectedInterval[0])} onChange={e => update('selected', 0, e.target.value)} /></label><label>To<input type="datetime-local" value={toDateTimeInput(selectedInterval[1])} onChange={e => update('selected', 1, e.target.value)} /></label></div></div>;
}

function RecordingContinuityLane({ evidence, viewport }: { evidence: EvidenceState; viewport: Range }) {
  const seconds: Range = [viewport[0] * 60, viewport[1] * 60];
  const tracks = [['Chest', engine.geometry(evidence, 'chest', seconds, 'access'), 'var(--ecg)'], ['Wrist', engine.geometry(evidence, 'wrist', seconds, 'access'), 'var(--ppg)']] as const;
  return <div className="continuity-lane">{tracks.map(([name, segments, color]) => <div key={name}><span>{name} access</span><div>{segments.map(([lo, hi], i) => <i key={i} title={`${formatSourceTime(lo)}–${formatSourceTime(hi)}`} style={{ left: `${pct(lo - seconds[0], seconds[1] - seconds[0])}%`, width: `${pct(hi - lo, seconds[1] - seconds[0])}%`, background: color }} />)}</div></div>)}</div>;
}

function HistoricalWaveformInspector({ evidence, interval }: { evidence: EvidenceState; interval: Range }) {
  const [channel, setChannel] = useState('ECG');
  const startSecond = interval[0] * 60;
  const endSecond = Math.min(interval[1] * 60, startSecond + 60);
  const state = useMemo(() => ({ ...evidence, cursor: Math.max(evidence.cursor, endSecond / 60) }), [evidence, endSecond]);
  const details = channel === 'ECG' ? { label: 'ECG · lead I-like', unit: 'mV', color: '#087b78' } : channel === 'EDA' ? { label: 'Skin conductance', unit: 'µS', color: '#8a4d85' } : { label: `Optical · ${channel}`, unit: 'ADC', color: '#2467a7' };
  return <details className="historical-wave-inspector"><summary><span><Waves size={14} /> Inspect raw waveform</span><small>Bounded to {formatElapsed((endSecond - startSecond) / 60)} · {formatSourceTime(startSecond)}–{formatSourceTime(endSecond)}</small><ChevronDown size={14} /></summary><div className="raw-wave-controls"><span>Source channel</span>{['ECG', 'green_pd1', 'red_pd1', 'EDA'].map(id => <button key={id} type="button" className={channel === id ? 'active' : ''} onClick={() => setChannel(id)}>{id === 'green_pd1' ? 'PPG green' : id === 'red_pd1' ? 'PPG red' : id}</button>)}</div><WavePlot key={channel} channel={channel} unit={details.unit} color={details.color} label={details.label} startSecond={startSecond} endSecond={endSecond} state={state} /></details>;
}

function EpisodeInspection({ group, kind = 'M1', threshold }: { group: Episode | null; kind?: 'M1' | 'HR'; threshold: number }) {
  const { evidence, openDrawer } = useApp();
  if (!group) return <div className="panel episode-inspection empty-inspection"><div className="empty-icon"><Target size={18} /></div><h3>Select an episode</h3><p>Choose a queue item to inspect its as-used evidence, input vector and source support.</p></div>;
  const rows = group.members.map(m => engine.project(m, evidence)).filter(Boolean);
  const option: echarts.EChartsOption = { animation: false, grid: { left: 42, right: 12, top: 18, bottom: 22 }, xAxis: { type: 'category', data: rows.map(r => shortTime(r!.m)), axisLabel: { color: '#718292', fontSize: 10 } }, yAxis: { min: kind === 'HR' ? 70 : -0.5, max: kind === 'HR' ? 112 : 3, name: kind === 'HR' ? 'bpm' : 'margin', nameTextStyle: { color: '#718292', fontSize: 9 }, splitLine: { lineStyle: { color: '#eef2f5' } }, axisLabel: { color: '#718292', fontSize: 10 } }, series: [{ type: 'bar', data: rows.map(r => kind === 'HR' ? r!.hr : r!.margin), itemStyle: { color: kind === 'HR' ? '#b27a2a' : '#7251b5' }, barMaxWidth: 20 }, { type: 'line', data: rows.map(() => kind === 'HR' ? threshold : 0), symbol: 'none', lineStyle: { color: '#9eacb8', type: 'dashed' } }] };
  return <div className="panel episode-inspection"><div className="inspection-heading"><div><div className="eyebrow">{shortTime(group.interval[0])}–{shortTime(group.interval[1])} · {kind === 'HR' ? 'independent threshold rule' : group.epoch}</div><h3>Episode inspection</h3></div><Pill tone={kind === 'HR' ? 'amber' : 'purple'}>{kind === 'HR' ? 'HR rule' : 'Learned'}</Pill></div><div className="inspection-metrics"><div><b>{kind === 'HR' ? fmt(group.peak, 0) : fmt(group.cumulative, 2)}</b><span>{kind === 'HR' ? 'Peak<br />bpm' : 'Cumulative<br />margin-min'}</span></div><div><b>{kind === 'HR' ? fmt(rows.reduce((n, r) => n + (r?.hr ?? 0), 0) / Math.max(1, rows.length), 0) : fmt(group.peak, 2)}</b><span>Mean<br />{kind === 'HR' ? 'bpm' : 'margin'}</span></div><div><b>{group.minutes}/{group.minutes}</b><span>Qualified<br />minutes</span></div></div><div className="mini-chart-title">{kind === 'HR' ? 'Minute-level HR · independent deterministic review' : 'Minute-level margin · positive bars are learned pattern support'}</div><Chart option={option} className="mini-chart" /><div className="input-table"><div className="table-caption">Constituent inputs <Pill tone="blue">PPG gate {rows.filter(r => (r?.ppg_qualified ?? 0) >= 5).length}/{rows.length}</Pill></div><table><thead><tr><th>Minute</th><th>HR</th><th>ΔHR</th><th>ΔEDA</th><th>Endpoint Δ</th></tr></thead><tbody>{rows.map(r => <tr key={r!.m}><td>{shortTime(r!.m)}</td><td>{fmt(r!.hr, 0)}</td><td>{fmt(r!.vector?.[1], 1)}</td><td>{fmt(r!.vector?.[2], 2)}</td><td>{fmt(r!.vector?.[3], 2)}</td></tr>)}</tbody></table></div><div className="inspection-footer"><span>{group.actual_support_seconds.ecg}s ECG / {group.actual_support_seconds.wrist}s wrist access</span><button type="button" className="text-button" onClick={() => openDrawer(group.interval, kind === 'HR' ? 'Q06' : 'Q04')}>Inspect sources <ArrowUpRight size={14} /></button></div><Button variant="primary" className="full-button" onClick={() => openDrawer(group.interval, kind === 'HR' ? 'Q06' : 'Q04')}>Investigate selected episode <ArrowUpRight size={15} /></Button></div>;
}

function MonitoringTimeline() {
  const { evidence, viewport, range, selectedEpisodeId, sort, set, openDrawer, markedIntervals, rule } = useApp();
  const [layers, setLayers] = useState({ assessment: true, events: true, learned: true, hr: true, recording: true });
  const [layersOpen, setLayersOpen] = useState(false);
  const [queueKind, setQueueKind] = useState<'M1' | 'HR'>('M1');
  const hrGroups = engine.groups(evidence, viewport, { kind: 'HR', ...rule });
  const learned = engine.groups(evidence, viewport);
  const selected = useMemo(() => { const source = queueKind === 'HR' ? engine.groups(evidence, range, { kind: 'HR', ...rule }) : engine.groups(evidence, range); return source.find(g => g.id === selectedEpisodeId) ?? engine.rank(source, queueKind === 'HR' && sort === 'cumulative' ? 'peak' : sort)[0] ?? null; }, [evidence, range, selectedEpisodeId, sort, queueKind, rule]);
  const assessmentMarkers = engine.assessments(evidence).filter(a => a.recording[0] >= viewport[0] && a.recording[0] < viewport[1]);
  return <div className="monitor-layout"><div className="monitor-main"><div className="panel timeline-panel"><SectionHeader eyebrow="Synchronized longitudinal evidence · Day 3" title="Physiological timeline" subtitle={`${padRange(viewport)} · ${duration(viewport)}`} actions={<div className="toolbar"><Button onClick={() => setLayersOpen(open => !open)} className={layersOpen ? 'is-active' : ''}><Layers3 size={14} /> Layers</Button><IconButton label="Zoom out" onClick={() => set({ viewport: boundedRange(viewport[0] - 5, viewport[1] + 5, range) })}>−</IconButton><IconButton label="Zoom in" onClick={() => set({ viewport: boundedRange(viewport[0] + 2, viewport[1] - 2, range) })}>+</IconButton><Button onClick={() => set({ viewport: rangeInScope([2995, 3015], range), selectedInterval: rangeInScope([3002, 3005], range, [range[0], Math.min(range[0] + 5, range[1])]) })}>Reset</Button></div>} />
        {layersOpen && <div className="layer-row"><LayerToggle label="Assessments" active={layers.assessment} onClick={() => setLayers(x => ({ ...x, assessment: !x.assessment }))} color="var(--clinical)" /><LayerToggle label="Clinical events" active={layers.events} onClick={() => setLayers(x => ({ ...x, events: !x.events }))} color="var(--clinical)" /><LayerToggle label="Learned pattern" active={layers.learned} onClick={() => setLayers(x => ({ ...x, learned: !x.learned }))} color="var(--learned)" /><LayerToggle label="HR rule" active={layers.hr} onClick={() => setLayers(x => ({ ...x, hr: !x.hr }))} color="var(--deterministic)" /><LayerToggle label="Recording continuity" active={layers.recording} onClick={() => setLayers(x => ({ ...x, recording: !x.recording }))} color="#b0a17d" /></div>}
        <div className="event-lanes"><div><span>Assessment / reference</span><div>{layers.assessment && assessmentMarkers.map(a => <i key={a.id} className="assessment-marker" style={{ left: `${pct(a.recording[0] - viewport[0], viewport[1] - viewport[0])}%` }} title={`${a.id} · ${a.condition}`}>{a.id}</i>)}</div></div><div><span>Clinical event</span><div>{layers.events && engine.assertions(evidence).filter(a => a.occurrence_time[0] >= viewport[0] && a.occurrence_time[0] < viewport[1]).map(a => <i key={a.id} className={a.action_status === 'completed' ? 'med' : ''} style={{ left: `${pct(a.occurrence_time[0] - viewport[0], viewport[1] - viewport[0])}%` }} title={a.quote} />)}</div></div><div><span>Learned pattern</span><div>{layers.learned && learned.map(g => <i key={g.id} className="lane-bar purple" style={{ left: `${pct(g.interval[0] - viewport[0], viewport[1] - viewport[0])}%`, width: `${Math.max(2, pct(g.minutes, viewport[1] - viewport[0]))}%` }} />)}</div></div><div><span>HR review rule</span><div>{layers.hr && hrGroups.map(g => <i key={g.id} className="lane-bar amber" style={{ left: `${pct(g.interval[0] - viewport[0], viewport[1] - viewport[0])}%`, width: `${Math.max(2, pct(g.minutes, viewport[1] - viewport[0]))}%` }} />)}</div></div>{layers.recording && <div><span>Recording continuity</span><RecordingContinuityLane evidence={evidence} viewport={viewport} /></div>}</div>
        <TimelineChart />
        <div className="timeline-bottom-actions"><Button onClick={() => window.location.assign('/recording')}><Archive size={14} /> Inspect recording</Button><Button onClick={() => set({ markedIntervals: [...markedIntervals, useApp.getState().selectedInterval] })}><Target size={14} /> Mark for review</Button><Button variant="primary" onClick={() => openDrawer(useApp.getState().selectedInterval)}>Investigate interval <ArrowUpRight size={14} /></Button><span>Selected: {duration(useApp.getState().selectedInterval)} · true gaps remain unavailable</span></div>
      </div></div><aside className="monitor-side"><div className="panel queue-side-panel"><div className="tab-row"><button type="button" className={queueKind === 'M1' ? 'active' : ''} onClick={() => setQueueKind('M1')}>Learned pattern</button><button type="button" className={queueKind === 'HR' ? 'active' : ''} onClick={() => setQueueKind('HR')}>HR rule</button></div>{queueKind === 'HR' && <div className="rule-controls"><label>Threshold <input type="number" min="50" max="180" value={rule.threshold} onChange={e => set({ rule: { ...rule, threshold: Math.max(50, Math.min(180, Number(e.target.value) || 0)) } })} /></label><label><input type="checkbox" checked={rule.movement === 'low'} onChange={e => set({ rule: { ...rule, movement: e.target.checked ? 'low' : 'any' } })} /> Low movement only</label></div>}<QueuePanel compact kind={queueKind} /></div><EpisodeInspection group={selected} kind={queueKind} threshold={rule.threshold} /></aside></div>;
}

function LiveWaveforms() {
  const { evidence, livePaused, livePausedAt, set } = useApp();
  const acquisition = useAcquisitionClock();
  const [channel, setChannel] = useState('green_pd1');
  const [contextChannel, setContextChannel] = useState('IMU-W');
  const endSecond = livePaused ? (livePausedAt ?? acquisition) : acquisition;
  const complete = acquisition >= MAX_ACQUISITION_SECONDS;
  const waveformState = useMemo(() => ({ ...evidence, cursor: endSecond / 60 }), [evidence, endSecond]);
  const context = contextChannel === 'TEMP' ? { label: 'Skin temperature', unit: '°C', color: '#a34e45', meta: 'Wrist · TMP117 · 1 Hz' } : contextChannel === 'ENV' ? { label: 'Ambient temperature', unit: '°C', color: '#526b7d', meta: 'Wrist · ambient sensor · 1 Hz' } : contextChannel === 'IMU-C' ? { label: 'Chest movement · az', unit: 'g', color: '#805b24', meta: 'Chest · ICM-42688-P · 200 Hz' } : { label: 'Wrist movement · az', unit: 'g', color: '#a47639', meta: 'Wrist · ICM-42688-P · 200 Hz' };
  const cards = [
    { channel: 'ECG', label: 'ECG · lead I-like', unit: 'mV', color: '#087b78', meta: 'Chest · MAX30005 · 512 Hz' },
    { channel, label: `Optical · ${channel}`, unit: 'ADC', color: '#2467a7', meta: `Wrist · MAX86173 · 200 Hz · ${channel}` },
    { channel: 'EDA', label: 'Skin conductance', unit: 'µS', color: '#8a4d85', meta: 'Wrist · tinyGSR v3 · 4 Hz' },
    { channel: contextChannel, ...context },
  ];
  return <div className="live-view"><div className="connection-strip"><div><span className="live-dot" />Both devices connected</div><span>Virtual clock · {formatDateTime(endSecond / 60)} IST</span><span>Acquisition {formatSourceTime(acquisition)}</span><span>{complete ? 'Recording complete' : `Tail through ${formatElapsed(acquisition / 60)}`} · {Math.floor(acquisition / 60)} complete minutes</span><Button onClick={() => livePaused ? set({ livePaused: false, livePausedAt: null }) : set({ livePaused: true, livePausedAt: getAcquisitionSeconds() })}>{livePaused ? <Play size={14} /> : <Pause size={14} />}{livePaused ? 'Resume display' : 'Pause display'}</Button></div><div className="live-controls"><label>Optical channel <select value={channel} onChange={e => setChannel(e.target.value)}>{['green_pd1', 'green_pd2', 'red_pd1', 'red_pd2', 'ir_pd1', 'ir_pd2'].map(x => <option key={x}>{x}</option>)}</select></label><label>Context signal <select value={contextChannel} onChange={e => setContextChannel(e.target.value)}>{['IMU-W', 'IMU-C', 'TEMP', 'ENV'].map(x => <option key={x}>{x}</option>)}</select></label><Pill tone={livePaused ? 'amber' : 'green'}>{livePaused ? complete ? 'Display paused · recording complete' : 'Display paused · acquisition continues' : complete ? 'Recording complete' : 'Live display'}</Pill><span>20 s synchronized window · cursor {formatSourceTime(endSecond)}</span></div><LiveMeasurementStrip state={waveformState} /><div className="wave-grid">{cards.map(c => <div className="panel wave-card" key={c.channel}><div className="wave-head"><div><h3>{c.label}</h3><p>{c.meta}</p></div><Pill tone="blue">{c.unit}</Pill></div><WavePlot channel={c.channel} unit={c.unit} color={c.color} label={c.label} endSecond={endSecond} state={waveformState} /><div className="wave-foot"><span>Window end {formatSourceTime(endSecond)}</span><span>Quality {c.channel === channel && !['TEMP', 'ENV', 'IMU-C', 'IMU-W'].includes(c.channel) && !engine.project(engine.completed(evidence) - 1, evidence)?.pulse ? 'limited' : c.channel === 'TEMP' || c.channel === 'ENV' ? 'context only' : 'accepted'}</span></div></div>)}</div><div className="panel live-note"><Info size={15} /><span>Pause freezes this display window only. The shared evidence clock and recording state continue independently; raw gaps remain null and no beat markers are inferred.</span></div></div>;
}

function Monitoring() {
  const { monitorTab, set, openDrawer, range, viewport, selectedInterval } = useApp();
  useEffect(() => {
    const nextViewport = rangeInScope(viewport, range);
    const nextSelected = rangeInScope(selectedInterval, range, [range[0], Math.min(range[0] + 5, range[1])]);
    if (!sameRange(nextViewport, viewport) || !sameRange(nextSelected, selectedInterval)) set({ viewport: nextViewport, selectedInterval: nextSelected });
  }, [range, viewport, selectedInterval, set]);
  return <main className="page monitoring-page"><div className="page-heading compact-heading"><div><div className="eyebrow">Synchronized longitudinal evidence · Day 3</div><h1>Monitoring</h1><p>One course timeline, independent rule findings and raw source inspection</p></div><div className="heading-actions"><div className="segmented"><button type="button" className={monitorTab === 'timeline' ? 'active' : ''} onClick={() => set({ monitorTab: 'timeline' })}>Timeline</button><button type="button" className={monitorTab === 'live' ? 'active' : ''} onClick={() => set({ monitorTab: 'live' })}>Live</button></div><Button onClick={() => openDrawer(range)} variant="primary">Investigate interval <ArrowUpRight size={14} /></Button></div></div>{monitorTab === 'timeline' ? <MonitoringTimeline /> : <LiveWaveforms />}</main>;
}

function AssessmentTable({ assessment }: { assessment: any }) {
  return <div className="slot-table"><table><thead><tr><th>Slot</th><th>HR</th><th>EDA</th><th>PPG qualification</th><th>Support</th></tr></thead><tbody>{assessment.slots.map((s: any, i: number) => <tr key={s.m}><td>{String(i + 1).padStart(2, '0')} · {shortTime(s.m)}</td><td>{fmt(s.hr, 0)} bpm</td><td>{fmt(s.eda, 1)} µS</td><td><Pill tone={s.paired ? 'green' : 'amber'}>{s.paired ? 'paired' : 'limited'}</Pill></td><td><button type="button" className="link-button" onClick={() => useApp.getState().openDrawer([s.m, s.m + 1], null, `HR-${String(s.m).padStart(4, '0')}`)}>HR-{String(s.m).padStart(4, '0')}</button></td></tr>)}</tbody></table></div>;
}

function Assessments() {
  const { evidence, selectedAssessmentId, set, apply, openDrawer } = useApp();
  const acquisition = useAcquisitionClock();
  const assessments = engine.assessments(evidence);
  const selected = assessments.find(a => a.id === selectedAssessmentId) ?? assessments.at(-1);
  const [phase, setPhase] = useState<'idle' | 'acclim' | 'recording' | 'ready' | 'completed' | 'interrupted'>('idle');
  const phaseStarted = useRef(0);
  const refs = engine.references(evidence);
  const advanceAssessmentClock = (target: number) => {
    const current = Math.max(getAcquisitionSeconds() / 60, useApp.getState().evidence.cursor);
    if (current < target) {
      setAcquisitionClock(target * 60);
      if (useApp.getState().evidence.cursor < target) useApp.getState().apply({ type: 'advance', cursor: target });
    }
  };
  const advancePhase = () => {
    if (phase === 'acclim') { advanceAssessmentClock(4325); phaseStarted.current = performance.now(); setPhase('recording'); }
    else if (phase === 'recording') { advanceAssessmentClock(4330); phaseStarted.current = performance.now(); setPhase('ready'); }
  };
  useEffect(() => {
    if (phase !== 'acclim' && phase !== 'recording') return;
    const timer = window.setInterval(() => { if (performance.now() - phaseStarted.current >= 4000) advancePhase(); }, 250);
    return () => window.clearInterval(timer);
  }, [phase]);
  const startA05 = () => { phaseStarted.current = performance.now(); setPhase('acclim'); };
  return <main className="page"><div className="page-heading"><div><div className="eyebrow">Personalization · five-minute seated recordings</div><h1>Assessments</h1><p>Documented condition, accepted support and named reference policies</p></div><div className="heading-actions"><Pill tone="blue">{assessments.length} completed assessments</Pill><Button onClick={() => openDrawer([2885, 2890], null, 'A04')}><Search size={14} /> Inspect evidence</Button></div></div><div className="assessment-layout"><div className="assessment-main"><AssessmentChange /><div className="panel assessment-history"><SectionHeader title="Assessment history" subtitle="General descriptive median and classifier mean remain separate measures" /><div className="assessment-cards">{assessments.map(a => <button type="button" key={a.id} className={`assessment-card ${selected?.id === a.id ? 'selected' : ''}`} onClick={() => set({ selectedAssessmentId: a.id })}><div className="assessment-card-top"><span className="assessment-id">{a.id}</span><Pill tone={a.paired_count >= 3 ? 'green' : 'amber'}>{a.paired_count}/5 paired</Pill></div><strong>{a.general_hr == null ? '—' : a.general_hr} <small>bpm</small></strong><div className="assessment-card-grid"><span>Classifier HR <b>{fmt(a.classifier_hr, 1)}</b></span><span>Classifier EDA <b>{fmt(a.classifier_eda, 1)}</b></span></div><small>{a.condition} · {a.adherence} · {padRange(a.recording)}</small></button>)}</div>{selected && <div className="selected-assessment"><div className="selected-heading"><div><div className="eyebrow">{selected.id} · {selected.kind}</div><h3>{selected.condition}</h3><p>5 min acclimatization + 5 min recording · adherence {selected.adherence}</p></div><div className="assessment-compare"><b>{fmt(selected.general_hr, 0)} bpm</b><span>{selected.id === 'A01' ? 'initial reference' : `${selected.general_hr - 88 > 0 ? '+' : ''}${selected.general_hr - 88} bpm vs A01`}</span></div></div><AssessmentTable assessment={selected} /></div>}</div><div className="panel reference-panel"><SectionHeader title="Reference policies" subtitle="Eligibility and effective dates are explicit" /><div className="reference-grid">{refs.map(r => <div key={r.id} className="reference-card"><div className="reference-top"><Pill tone={r.policy.includes('classifier') ? 'purple' : 'teal'}>{r.epoch}</Pill><span>effective {shortTime(r.effective)}</span></div><h3>{r.id}</h3><p>{r.policy}</p><div className="reference-values"><b>{r.hr} <small>bpm HR</small></b>{r.eda != null && <b>{r.eda} <small>µS EDA</small></b>}</div><button type="button" className="text-button" onClick={() => openDrawer([r.effective, r.effective + 5], null, r.id)}>Inspect inputs <ArrowUpRight size={14} /></button></div>)}</div>{evidence.new_reference && <div className="new-reference-note"><Check size={15} /> R02 is prospective from {formatDateTime(evidence.referenceEffective ?? 4330)}; historical R01 values remain unchanged.</div>}</div></div><aside className="assessment-side"><div className="panel workflow-card"><div className="eyebrow">Live assessment · A05</div><h2>New seated reference</h2><p>Fixed interval <b>{formatDateTime(4320)}–{formatDateTime(4330)}</b>. The global clock never moves backwards. Current acquisition {formatDateTime(acquisition / 60)}.</p><div className="workflow-steps"><div className={phase === 'acclim' ? 'active' : ''}><span>1</span><b>Acclimatize</b><small>{formatDateTime(4320)}–{formatDateTime(4325)}</small></div><div className={phase === 'recording' ? 'active' : ''}><span>2</span><b>Record</b><small>{formatDateTime(4325)}–{formatDateTime(4330)}</small></div><div className={phase === 'ready' || phase === 'completed' ? 'active' : ''}><span>3</span><b>Complete</b><small>supported + adhered</small></div></div>{phase === 'idle' && !evidence.live_assessment && <Button variant="primary" onClick={startA05}><Play size={15} /> Start A05</Button>}{phase === 'acclim' && <><Pill tone="amber">Acclimatization in progress</Pill><Button onClick={advancePhase}>Advance 60× to recording</Button><Button onClick={() => setPhase('interrupted')} variant="quiet">Interrupt / mark incomplete</Button></>}{phase === 'recording' && <><Pill tone="blue">Recording interval in progress</Pill><Button onClick={advancePhase}>Advance 60× to completion</Button><Button onClick={() => setPhase('interrupted')} variant="quiet">Interrupt / mark incomplete</Button></>}{phase === 'ready' && <><Pill tone="green">Supported recording complete · 5/5 min</Pill><Button variant="primary" onClick={() => { if (useApp.getState().evidence.cursor >= 4330) { apply({ type: 'completeAssessment', adherence: 'complete' }); setPhase('completed'); } }}>Complete A05 with explicit adherence</Button></>}{phase === 'interrupted' && !evidence.live_assessment && <><Pill tone="amber">Incomplete · no reference published</Pill><Button onClick={startA05}>Replay fixed recording interval</Button></>}{evidence.live_assessment && <><Pill tone="green">A05 complete · supported evidence</Pill>{!evidence.new_reference ? <Button variant="primary" onClick={() => apply({ type: 'selectReference' })}>Select R02 prospectively</Button> : <Pill tone="purple">R02 effective {formatDateTime(evidence.referenceEffective ?? 4330)}</Pill>}</>}</div><div className="panel compare-card"><h3>Distinct comparison types</h3><div><span>General descriptive</span><b>Median accepted ECG HR</b></div><div><span>Classifier reference</span><b>Mean paired HR + EDA</b></div><div><span>A03 limitation</span><b>2/5 paired · classifier unavailable</b></div></div></aside></div></main>;
}

function HighlightedSource({ text, span }: { text: string; span?: [number, number] }) {
  if (!span) return <>{text}</>;
  return <>{text.slice(0, span[0])}<mark>{text.slice(span[0], span[1])}</mark>{text.slice(span[1])}</>;
}

function Records() {
  const { evidence, noteText, set, apply, openDrawer } = useApp();
  const [filter, setFilter] = useState('all');
  const [extracted, setExtracted] = useState<any>(null);
  const [selectedCandidate, setSelectedCandidate] = useState<string[]>([]);
  const [selectedDocId, setSelectedDocId] = useState('DOC11');
  const [selectedAssertionId, setSelectedAssertionId] = useState('DOC11-M1');
  const [manual, setManual] = useState({ text: '', concept: 'manual observation', datetime: '2026-12-03T08:00' });
  const docs = engine.documents(evidence); const assertions = engine.assertions(evidence);
  const importText = (text: string) => { set({ noteText: text }); const result = engine.extractNote(text); setExtracted(result); setSelectedCandidate(result.candidates.map(c => c.id)); };
  const publish = () => { try { apply({ type: 'publishNote', acceptedIds: selectedCandidate, corrected: true }); } catch (err) { window.alert(String(err)); } };
  const addManual = () => { const id = `MAN-${Date.now()}`; const text = manual.text.trim(); const minute = toCourseMinute(manual.datetime); if (!text || !Number.isFinite(minute)) return; const doc = { id: `DOC-MAN-${Date.now()}`, version: 1, title: 'Manual structured record', source_class: 'manual_entry', documented_m: minute, text, published: true }; const assertion = { id: `${id}-M1`, source_id: doc.id, source_version: 1, span: [0, text.length], quote: text, concept: manual.concept, occurrence_time: [minute, minute], precision: 'exact', documented_m: minute, experiencer: 'patient', attribution: 'clinician_observed', action_status: 'not_applicable', occurrence_id: `${manual.concept}-${minute}`, assertion_status: 'present', structural: 'matched', semantic: 'supported', review: 'accepted', published: true, version: 1 }; try { apply({ type: 'addClinical', document: doc, assertion }); setManual({ text: '', concept: 'manual observation', datetime: '2026-12-03T08:00' }); } catch (err) { window.alert(String(err)); } };
  const selectedDoc = docs.find(d => d.id === selectedDocId) ?? docs[0];
  const selectedAssertions = selectedDoc ? assertions.filter(a => a.source_id === selectedDoc.id) : [];
  const selectedAssertion = selectedAssertions.find(a => a.id === selectedAssertionId) ?? selectedAssertions[0];
  return <main className="page records-page"><div className="page-heading"><div><div className="eyebrow">D1 · Source-attributed clinical record</div><h1>Clinical records</h1><p>Authored text, exact spans, supported assertions and documentary time</p></div><div className="heading-actions"><label className="button button-secondary upload-button"><Upload size={15} /> Import note<input type="file" accept=".txt,text/plain" onChange={e => { const file = e.target.files?.[0]; if (file) file.text().then(importText); }} /></label><Button onClick={() => importText(nursingNote)} variant="primary"><Plus size={15} /> Import prepared addendum</Button></div></div><div className="records-toolbar"><div className="search-field"><Search size={15} /><input placeholder="Search source text or concept" /></div><div className="filter-tabs">{['all', 'clinician_note', 'nursing_note', 'structured_order'].map(x => <button type="button" key={x} className={filter === x ? 'active' : ''} onClick={() => setFilter(x)}>{x === 'all' ? 'All sources' : x.replace('_', ' ')}</button>)}</div><span className="record-count">{docs.length} documents · {assertions.length} admitted assertions</span></div><div className="records-layout"><div className="panel document-list"><div className="list-heading"><h2>Document register</h2><span>Authored time preserved</span></div>{docs.filter(d => filter === 'all' || d.source_class === filter).map(d => { const count = assertions.filter(a => a.source_id === d.id).length; return <button type="button" className={`document-row ${d.id === selectedDoc?.id ? 'selected' : ''}`} key={d.id} onClick={() => { setSelectedDocId(d.id); setSelectedAssertionId(assertions.find(a => a.source_id === d.id)?.id ?? ''); }}><span className="doc-icon"><FileText size={16} /></span><span><strong>{d.title}</strong><small>{d.id} · v{d.version} · {d.source_class.replaceAll('_', ' ')}</small></span><span className="doc-meta">{count} assertions<br />{shortTime(d.documented_m)}</span><ArrowUpRight size={14} /></button>; })}</div><div className="record-detail"><div className="panel document-review-panel"><SectionHeader title={selectedDoc?.title ?? 'Clinical source'} subtitle={selectedDoc ? `${selectedDoc.id} · version ${selectedDoc.version} · authored ${formatDateTime(selectedDoc.documented_m)} IST` : 'Select a document'} />{selectedDoc ? <div className="document-review-grid"><div className="source-document"><div className="source-document-meta"><Pill tone="blue">{selectedDoc.source_class.replaceAll('_', ' ')}</Pill><span>Authored text · {selectedDoc.text.length} characters</span></div><p><HighlightedSource text={selectedDoc.text} span={selectedAssertion?.span} /></p></div><div className="assertion-review"><div className="assertion-review-heading"><b>Assertions</b><span>{selectedAssertions.length} admitted</span></div>{selectedAssertions.map(a => <button type="button" key={a.id} className={`assertion-row ${a.id === selectedAssertion?.id ? 'selected' : ''}`} onClick={() => setSelectedAssertionId(a.id)}><span className={`assertion-status ${a.assertion_status === 'negated' ? 'negated' : a.precision === 'approximate' ? 'approximate' : ''}`} /> <span><strong>{a.concept}</strong><small>{a.quote}</small></span><ChevronDown size={13} /></button>)}{selectedAssertion && <div className="assertion-detail"><div className="detail-chip-row"><Pill tone={selectedAssertion.assertion_status === 'negated' ? 'neutral' : 'green'}>{selectedAssertion.assertion_status}</Pill><Pill tone={selectedAssertion.precision === 'approximate' ? 'amber' : 'blue'}>{selectedAssertion.precision}</Pill><Pill tone="neutral">{selectedAssertion.action_status.replaceAll('_', ' ')}</Pill></div><div className="assertion-fields"><div><span>Occurrence</span><b>{padRange(selectedAssertion.occurrence_time)}</b></div><div><span>Attribution</span><b>{selectedAssertion.attribution.replaceAll('_', ' ')}</b></div><div><span>Source span</span><b>characters {selectedAssertion.span[0]}–{selectedAssertion.span[1]}</b></div></div><Button onClick={() => openDrawer(selectedAssertion.occurrence_time, null, selectedAssertion.id)}><Link2 size={14} /> Inspect as evidence</Button></div>}</div></div> : <div className="empty-state">Select a document to inspect its source and assertions.</div>}</div><div className="panel import-panel"><SectionHeader title="Prepared addendum review" subtitle="Use a prepared note or upload authored text for explicit review" />{!extracted && !evidence.note ? <div className="import-empty"><div className="empty-icon"><Upload size={20} /></div><h3>Import a prepared note or paste a note</h3><p>Review candidate assertions, correct uncertain time, then publish only accepted source-attributed records.</p><Button variant="primary" onClick={() => importText(nursingNote)}>Import prepared addendum</Button></div> : evidence.note ? <div className="published-note"><div className="success-line"><Check size={16} /> Prepared addendum published at revision {evidence.revision}</div><p>Source-attributed assertions are admitted. Original and corrected versions remain inspectable; learned pattern scores are unchanged.</p><Button onClick={() => openDrawer([2997, 3020], null, 'DOC15-M1')}>Inspect published source <ArrowUpRight size={14} /></Button></div> : extracted?.recognized ? <><div className="source-preview"><div className="source-preview-top"><Pill tone="blue">Prepared note · review</Pill><span>Original authored text</span></div><p>{extracted.document.text}</p></div><div className="candidate-list">{extracted.candidates.map((c: any) => <div key={c.id} className={`candidate-card ${selectedCandidate.includes(c.id) ? 'selected' : ''}`}><label><input type="checkbox" checked={selectedCandidate.includes(c.id)} onChange={e => setSelectedCandidate(x => e.target.checked ? [...x, c.id] : x.filter(id => id !== c.id))} /><span><strong>{c.concept}</strong><small>{c.quote}</small></span></label><div className="candidate-meta"><Pill tone={c.semantic === 'needs review' ? 'amber' : 'green'}>{c.semantic === 'needs review' ? 'correction needed' : 'supported'}</Pill><span>{c.precision} · {c.attribution.replaceAll('_', ' ')}</span>{c.id === 'DOC15-M1' && <button type="button" className="text-button" onClick={() => { const corrected = engine.correctedCandidate(); setExtracted((x: any) => ({ ...x, candidates: x.candidates.map((y: any) => y.id === c.id ? { ...corrected, review: 'corrected' } : y) })); }}>Use corrected interval <Check size={14} /></button>}</div></div>)}</div><div className="review-actions"><span className="review-note">Source text and assertion semantics are reviewed separately.</span><Button onClick={() => setSelectedCandidate(extracted.candidates.map((c: any) => c.id))}>Accept all candidates</Button><Button variant="primary" disabled={selectedCandidate.length === 0} onClick={publish}>Publish selected assertions</Button></div></> : <div className="import-empty"><AlertCircle size={18} /><h3>Unknown note requires manual structure</h3><p>No automatic extraction was admitted. Enter a supported source span and review it explicitly below.</p></div>}</div><div className="panel manual-panel"><SectionHeader title="Manual structured entry" subtitle="Unknown documents require explicit source text, time and review" /><div className="manual-grid"><label>Source text<textarea value={manual.text} onChange={e => setManual({ ...manual, text: e.target.value })} placeholder="Paste an authored observation or note" /></label><label>Concept<input value={manual.concept} onChange={e => setManual({ ...manual, concept: e.target.value })} /></label><label>Occurrence time · IST<input type="datetime-local" value={manual.datetime} onChange={e => setManual({ ...manual, datetime: e.target.value })} /></label></div><Button onClick={addManual} variant="secondary" disabled={!manual.text.trim()}><Plus size={14} /> Add reviewed record</Button></div></div></div></main>;
}

function FactTiles({ facts }: { facts?: Facts }) {
  if (!facts) return null;
  return <div className="fact-tiles"><div><b>{fmt(facts.metrics.hr.median, 1)}</b><span>median ECG HR · bpm<br />{facts.metrics.hr.count} accepted min</span></div><div><b>{fmt(facts.metrics.eda.median, 2)}</b><span>median EDA · µS<br />{facts.metrics.eda.count} accepted min</span></div><div><b>{facts.coverage.wrist_access.toLocaleString()}s</b><span>wrist accessible<br />of {facts.coverage.requested_seconds.toLocaleString()}s</span></div></div>;
}

function EvidenceDrawer() {
  const { evidence, drawer, set, openDrawer, rule } = useApp();
  const [input, setInput] = useState('');
  const [useSelectedScope, setUseSelectedScope] = useState(false);
  if (!drawer.open) return null;
  const q = drawer.questionId ? scenario.questions.find((x: any) => x.id === drawer.questionId) : null;
  const result = drawer.questionId ? engine.investigate(evidence, q?.id ?? drawer.questionId, { range: drawer.scope, rule }) : null;
  const sourceState = drawer.sourceState ?? evidence;
  const source = drawer.sourceId ? engine.resolve(sourceState, drawer.sourceId, { range: drawer.scope, rule }) : null;
  const close = () => set({ drawer: { ...drawer, open: false } });
  const ask = (id: string) => { const question = scenario.questions.find((x: any) => x.id === id); set({ drawer: { ...drawer, mode: 'investigate', scope: useSelectedScope ? drawer.scope : (question?.interval ?? drawer.scope), questionId: id, sourceId: null, sourceState: undefined } }); };
  const openSource = (id: string, state: EvidenceState = evidence, scope = result?.scope ?? drawer.scope) => set({ drawer: { ...drawer, mode: 'evidence', scope: scope as Range, sourceId: id, sourceState: state } });
  const runInput = () => { if (input.trim()) ask(engine.route(input)?.id ?? input.trim()); };
  const priority = scenario.questions.filter((question: any) => ['Q01', 'Q04', 'Q07', 'Q09'].includes(question.id));
  const familyLabel = (family: string) => ({ Q1: 'Observation & coverage', Q2: 'Reference comparison', Q3: 'Episode recurrence', Q4: 'Event chronology' }[family] ?? 'Supported recipe');
  return <div className="drawer-backdrop" onMouseDown={e => { if (e.target === e.currentTarget) close(); }}><aside className="drawer" role="dialog" aria-modal="true" aria-label="Contextual investigation"><div className="drawer-header"><div><div className="eyebrow">D2 · {drawer.mode === 'evidence' ? 'Evidence details' : 'Investigate evidence'}</div><h2>{drawer.mode === 'evidence' ? drawer.sourceId : 'Contextual investigation'}</h2><p>{patient.display} · {padRange(drawer.scope)} · revision {drawer.mode === 'evidence' ? sourceState.revision : evidence.revision}</p></div><IconButton label="Close drawer" onClick={close}><X size={18} /></IconButton></div>{drawer.mode === 'evidence' ? <EvidenceDetails source={source} asUsed={sourceState.id} onBack={() => set({ drawer: { ...drawer, mode: 'investigate', sourceId: null } })} /> : <div className="drawer-body"><div className="drawer-scope"><span>Effective scope</span><b>{padRange(drawer.scope)}</b><button type="button" onClick={() => { setUseSelectedScope(true); set({ drawer: { ...drawer, scope: useApp.getState().selectedInterval } }); }}>Use selected interval</button></div><form className="question-input" onSubmit={e => { e.preventDefault(); runInput(); }}><Search size={15} /><input value={input} onChange={e => setInput(e.target.value)} placeholder="Ask about this interval or evidence" aria-label="Ask a supported evidence question" /><button type="submit">Run</button></form>{result ? <InvestigationResult result={result} onSource={openSource} /> : <><div className="suggested-header"><h3>Start with this context</h3><span>Engine-backed recipes</span></div><div className="suggested-list">{priority.map((question: any) => <button key={question.id} type="button" onClick={() => ask(question.id)}><span className="question-id">{question.id}</span><span><strong>{question.question}</strong><small>{familyLabel(question.family)}</small></span><ArrowUpRight size={14} /></button>)}</div><details className="all-questions"><summary>All supported questions <span>{scenario.questions.length}</span></summary><div className="suggested-list">{scenario.questions.map((question: any) => <button key={question.id} type="button" onClick={() => ask(question.id)}><span className="question-id">{question.id}</span><span><strong>{question.question}</strong><small>{familyLabel(question.family)}</small></span><ArrowUpRight size={14} /></button>)}</div></details><div className="unsupported-note"><Info size={15} /><span>Unsupported diagnosis or unknown questions return a scoped limitation and never invent a finding.</span></div></>}</div>}</aside></div>;
}

function EvidenceDetails({ source, asUsed, onBack }: { source: any; asUsed: string; onBack: () => void }) {
  return <div className="drawer-body evidence-details"><Button onClick={onBack} variant="quiet"><ArrowLeft size={14} /> Back to investigation</Button>{source ? <><div className="source-resolved"><Pill tone="blue">Resolved source</Pill><h3>{source.id}</h3><p>As-used source identity · {asUsed}</p></div><div className="detail-list">{Object.entries(source).filter(([k]) => !['text', 'quote', 'slots', 'record', 'vector'].includes(k)).map(([k, v]) => <div key={k}><span>{k.replaceAll('_', ' ')}</span><b>{typeof v === 'object' ? JSON.stringify(v) : String(v)}</b></div>)}</div>{source.text && <div className="source-text"><div className="eyebrow">Authored source text</div><p>{source.text}</p></div>}{source.quote && <div className="source-text"><div className="eyebrow">Exact source span</div><p>“{source.quote}”</p></div>}</> : <div className="empty-state"><AlertCircle size={18} /> Source is unavailable in the selected as-used state. This may be a true gap or an unpublished record.</div>}</div>;
}

function InvestigationResult({ result, onSource }: { result: Investigation; onSource: (id: string, state?: EvidenceState, scope?: Range) => void }) {
  const [expanded, setExpanded] = useState(false);
  const { evidence, savedInvestigations, set } = useApp();
  const saved = savedInvestigations.find(x => x.questionId === result.question_id);
  const saveSnapshot = () => {
    if (saved) return;
    set({ savedInvestigations: [...savedInvestigations, { id: `INV-${result.question_id}-${Date.now()}`, questionId: result.question_id ?? 'unknown', snapshot: engine.snapshot(evidence, result), result }] });
  };
  const savedSource = saved?.result.evidence?.find(id => id.startsWith('B-W-')) ?? saved?.result.evidence?.[0];
  return <div className="investigation-result"><div className="result-status"><Pill tone={result.answerability === 'supported' ? 'green' : 'amber'}>{result.answerability.replace('_', ' ')}</Pill><span>{result.question_id ?? 'Question'} · {result.scope ? padRange(result.scope as Range) : 'scoped'}</span></div><h3>{scenario.questions.find((q: any) => q.id === result.question_id)?.question ?? 'Supported evidence question'}</h3><p className="result-narrative">{result.narrative || result.limitation}</p><FactTiles facts={result.facts} />{result.difference != null && <div className="comparison-callout"><b>{result.difference > 0 ? '+' : ''}{result.difference} bpm</b><span>{result.comparison} comparison · target {result.target} vs reference {result.reference}</span></div>}{result.groups && <div className="result-groups">{result.groups.map(g => <div key={g.id}><span>{shortTime(g.interval[0])}–{shortTime(g.interval[1])}</span><b>{fmt(g.cumulative, 2)} margin-min</b><small>{g.minutes} min · {g.epoch || 'HR review rule'}</small></div>)}</div>}{result.limitation && result.answerability === 'qualified' && <div className="limitation"><Info size={14} />{result.limitation}</div>}{saved && <div className="saved-callout"><Archive size={14} /><span>Saved as-used result · <b>{saved.snapshot.asUsed}</b> · revision {saved.snapshot.revision}{saved.snapshot.revision !== evidence.revision ? <small>Current evidence is now revision {evidence.revision}; the saved result remains immutable.</small> : null}</span><FactTiles facts={saved.result.facts} />{savedSource && <button type="button" className="text-button" onClick={() => onSource(savedSource, saved.snapshot.state, saved.result.scope as Range)}><Link2 size={13} /> Open saved source state</button>}</div>}{<div className="result-section"><button type="button" className="disclosure" onClick={() => setExpanded(x => !x)}><ChevronDown size={15} className={expanded ? 'rotated' : ''} /> How this finding was derived</button>{expanded && <div className="derivation"><div><span>Computation</span><b>Accepted minute records · interval statistics · evidence resolution</b></div><div><span>Effective scope</span><b>{result.scope ? padRange(result.scope as Range) : '—'}</b></div><div><span>Evidence used</span><b>{result.evidence?.length ?? 0} source-linked records and selectors</b></div>{result.reasons?.length > 0 && <div><span>Quality exclusions</span><b>Unavailable or unqualified windows were retained as exclusions, not negative findings.</b></div>}</div>}</div>}<div className="source-links"><div className="eyebrow">Sources · {result.evidence?.length ?? 0}</div><div>{(result.evidence ?? []).slice(0, 12).map(id => <button key={id} type="button" onClick={() => onSource(id, evidence, result.scope as Range)}><Link2 size={13} />{id}</button>)}</div></div><div className="result-actions"><Button onClick={() => setExpanded(true)}>Inspect derivation</Button>{result.question_id === 'Q09' && <Button variant="primary" disabled={!!saved} onClick={saveSnapshot}>{saved ? 'Saved as-used snapshot' : 'Save as-used snapshot'}</Button>}</div></div>;
}

function EvidenceManifestSummary({ result }: { result: Handoff }) {
  const m: any = result.manifest;
  const physiology = m.physiology_selector ?? {};
  const recording = m.recording_selector ?? {};
  const count = (value: any) => Array.isArray(value) ? value.length : 0;
  return <div className="manifest-content"><div className="manifest-summary-grid"><div><span>Review interval</span><b>{padRange(result.interval)}</b></div><div><span>Accepted observations</span><b>{result.facts.metrics.hr.count} HR · {result.facts.metrics.eda.count} EDA minutes</b></div><div><span>Source coverage</span><b>{result.facts.coverage.chest_access.toLocaleString()} s chest · {result.facts.coverage.wrist_access.toLocaleString()} s wrist access</b></div><div><span>Selection rationale</span><b>Accepted minute records, source geometry and completed assessments</b></div></div><div className="manifest-category"><span className="manifest-category-label">Physiology</span><p>{physiology.type ?? 'Accepted minute records'} · {physiology.metrics?.join(', ') ?? 'HR, PPG, EDA, movement, temperature and environment'} · {physiology.range ? padRange(physiology.range) : padRange(result.interval)}</p></div><div className="manifest-category"><span className="manifest-category-label">Recording</span><p>{recording.type ?? 'Source range'} · {recording.nodes?.join(' + ') ?? 'chest + wrist'} · {recording.range_seconds ? `${formatElapsed((recording.range_seconds[1] - recording.range_seconds[0]) / 60)} requested` : 'source support resolved from selected interval'}</p></div><div className="manifest-counts"><div><b>{count(m.assessment_ids)}</b><span>matched assessments</span></div><div><b>{result.learned.length}</b><span>learned groups</span></div><div><b>{result.deterministic.length}</b><span>HR-rule groups</span></div><div><b>{Object.keys(result.clinical_occurrences).length}</b><span>clinical occurrences</span></div></div><div className="manifest-category"><span className="manifest-category-label">Exclusions</span><p>Out-of-scope observations, unpublished assertions, unqualified features and model-ineligible windows are retained as exclusions, not negative findings.</p></div><details className="technical-details"><summary>Technical evidence selectors</summary><div className="technical-list"><div><span>As-used state</span><b>{m.as_used_state}</b></div><div><span>Assessment references</span><b>{count(m.assessment_ids)} selected</b></div><div><span>Episode selectors</span><b>{count(m.episode_ids)} current group IDs</b></div><div><span>Clinical assertions</span><b>{count(m.clinical_assertion_ids)} source-linked assertions</b></div></div></details></div>;
}

function Handoff() {
  const { evidence, handoff, set, artifacts, openDrawer } = useApp();
  const [scopeMode, setScopeMode] = useState<'day3' | 'course' | 'custom'>('day3');
  const [focus, setFocus] = useState(handoff.focus);
  const [editMode, setEditMode] = useState(false);
  const artifact = artifacts.find(a => a.id === 'HANDOFF-DAY3');
  const result = handoff.result;
  const scope: Range = scopeMode === 'day3' ? [2880, 4320] : scopeMode === 'course' ? [0, 4320] : useApp.getState().selectedInterval;
  const generate = () => { const next = engine.handoff(evidence, scope, { focus }); set({ handoff: { result: next, range: scope, focus, edits: Object.fromEntries(next.report_claims.map(c => [c.id ?? '', c.text])) } }); };
  const claims = result?.report_claims ?? [];
  const updateClaim = (id: string, text: string) => set({ handoff: { ...useApp.getState().handoff, edits: { ...useApp.getState().handoff.edits, [id]: text } } });
  const save = () => { if (!result) return; const edited = claims.map(c => ({ ...c, text: handoff.edits[c.id ?? ''] ?? c.text })); if (!artifact) set({ artifacts: [createArtifact(engine, evidence, { ...result, report_claims: edited }, { id: 'HANDOFF-DAY3', kind: 'handoff', title: 'Day 3 longitudinal handoff' })] }); else set({ artifacts: artifacts.map(a => a.id === artifact.id ? reviseArtifact(a, edited) : a) }); };
  const approve = () => { if (artifact) set({ artifacts: artifacts.map(a => a.id === artifact.id ? approveArtifact(a, 'Supervising clinician') : a) }); };
  const regenerate = () => { if (!artifact) return generate(); const next = engine.handoff(evidence, scope, { focus }); set({ artifacts: artifacts.map(a => a.id === artifact.id ? regenerateArtifact(engine, a, evidence, next) : a), handoff: { result: next, range: scope, focus, edits: Object.fromEntries(next.report_claims.map(c => [c.id ?? '', c.text])) } }); };
  return <main className="page handoff-page"><div className="page-heading"><div><div className="eyebrow">D3 · Independent evidence manifest</div><h1>Handoff</h1><p>Clinician-editable review with source-bound claims and preserved versions</p></div><div className="heading-actions"><Button onClick={() => window.print()}><Printer size={14} /> Print / export</Button><Button variant="primary" onClick={generate}><Sparkles size={15} /> Generate handoff</Button></div></div><div className="handoff-controls panel"><label>Scope<select value={scopeMode} onChange={e => setScopeMode(e.target.value as any)}><option value="day3">Day 3 · last completed day</option><option value="course">Full recorded course</option><option value="custom">Selected interval</option></select></label><label>Focus<select value={focus} onChange={e => setFocus(e.target.value)}><option>Complete review</option><option>Monitoring-course review</option><option>Selected clinical interval</option><option>Coverage and continuity</option></select></label><div className="as-used"><span>As-used revision</span><b>{evidence.id} · {padRange(scope)}</b></div></div>{!result ? <div className="panel handoff-empty"><div className="empty-icon"><BookOpen size={22} /></div><h2>Generate an independent handoff</h2><p>The handoff computes its own physiology, learned pattern, deterministic rule and source-attributed clinical manifest. It does not reuse a D2 answer.</p><Button variant="primary" onClick={generate}><Sparkles size={15} /> Generate Day 3 handoff</Button></div> : <div className="handoff-layout"><div className="panel report-panel"><div className="report-title"><div><Pill tone="blue">Fictional case · P-014</Pill><h2>Longitudinal monitoring handoff</h2><p>{padRange(result.interval)} · {focus} · {evidence.id}</p></div><div className="report-status">{artifact ? <><Pill tone={artifactVersion(artifact)?.approval ? 'green' : 'amber'}>{artifactVersion(artifact)?.approval ? `Approved v${artifact.current}` : `Draft v${artifact.current}`}</Pill>{artifactVersion(artifact)?.asUsed.revision !== evidence.revision && <Pill tone="amber">Current evidence changed</Pill>}</> : <Pill tone="amber">Unsaved draft</Pill>}</div></div><div className="report-summary"><FactTiles facts={result.facts} /><div className="summary-line"><span><b>{result.learned.length}</b> learned groups · {result.learned.reduce((n, g) => n + g.minutes, 0)} qualifying min</span><span><b>{result.deterministic.length}</b> independent HR-rule groups</span><span><b>{Object.keys(result.clinical_occurrences).length}</b> deduplicated clinical occurrences</span></div></div><div className="report-toolbar"><span>{editMode ? 'Editing report narrative · authored changes are visible in the next saved version' : 'Engine-generated narrative with source citations'}</span><Button onClick={() => setEditMode(!editMode)}>{editMode ? <Check size={14} /> : <FileText size={14} />}{editMode ? 'Done editing' : 'Edit report'}</Button></div><div className={`claim-editor ${editMode ? 'is-editing' : ''}`}>{claims.map(c => <section key={c.id}><div className="claim-heading"><Pill tone={c.section.includes('Clinical') ? 'blue' : c.section.includes('Learned') ? 'purple' : 'teal'}>{c.section}</Pill><span>{handoff.edits[c.id ?? ''] && handoff.edits[c.id ?? ''] !== c.text ? 'Authored edit' : 'Engine claim'}</span></div>{editMode ? <textarea value={handoff.edits[c.id ?? ''] ?? c.text} onChange={e => updateClaim(c.id ?? '', e.target.value)} /> : <p className="claim-text">{handoff.edits[c.id ?? ''] ?? c.text}</p>}<div className="claim-sources">{c.sources.map((s: any, i: number) => <button type="button" key={`${c.id}-${i}`} onClick={() => openDrawer(result.interval, null, s.id ?? s.type)}><Link2 size={12} />{s.id ?? s.type}</button>)}</div></section>)}</div><div className="report-actions"><Button onClick={save}><Archive size={14} /> Save version</Button>{artifact && <><Button onClick={regenerate}><RefreshCw size={14} /> Regenerate current</Button><Button variant="primary" onClick={approve} disabled={!!artifactVersion(artifact)?.approval}><ShieldCheck size={14} /> Approve current</Button></>}</div></div><aside className="handoff-side"><div className="panel manifest-panel"><SectionHeader title="Evidence manifest" subtitle="Readable selection summary" /><EvidenceManifestSummary result={result} /></div><div className="panel limitation-panel"><h3><Info size={15} /> Limitations</h3><p>Missing or unqualified data do not establish absence of symptoms. Temporal associations do not establish causation. Archived custody and processing access are separate source states.</p></div></aside></div>}</main>;
}

function intersectSegments(a: [number, number][], b: [number, number][]) {
  return a.flatMap(([a0, a1]) => b.map(([b0, b1]) => [Math.max(a0, b0), Math.min(a1, b1)] as [number, number])).filter(([lo, hi]) => hi > lo);
}

function EpisodeSegments({ groups, range, tone = '' }: { groups: Episode[]; range: Range; tone?: string }) {
  const span = range[1] - range[0];
  return <div className={`episode-segments ${tone}`}><div className="episode-segment-axis"><span>{formatClock(range[0])}</span><span>{formatClock((range[0] + range[1]) / 2)}</span><span>{formatClock(range[1])}</span></div><div className="episode-segment-track">{groups.map(g => <i key={g.id} style={{ left: `${pct(g.interval[0] - range[0], span)}%`, width: `${pct(g.interval[1] - g.interval[0], span)}%` }}><b>{fmt(g.cumulative, 1)}</b><small>{formatClock(g.interval[0])}</small></i>)}</div></div>;
}

function RecoveryComparison({ evidence, range }: { evidence: EvidenceState; range: Range }) {
  const opening = engine.initialState();
  const recovered = engine.transition(opening, { type: 'recover' });
  const beforeGroups = engine.groups(opening, range);
  const currentGroups = engine.groups(evidence, range);
  const recoveredGroups = engine.groups(recovered, range);
  const before = engine.coverage(opening, range);
  const recoveredCoverage = engine.coverage(recovered, range);
  const makeOption = (state: EvidenceState): echarts.EChartsOption => {
    const rows = engine.observations(state, range);
    const gapStart = formatClock(3005);
    const gapEnd = formatClock(3007);
    const wristGap: any[] = !state.recovered ? [[{ xAxis: gapStart, name: 'Wrist gap', label: { show: true, formatter: 'wrist gap', color: '#8a5b15', fontSize: 9 } }, { xAxis: gapEnd }]] : [];
    return { animation: false, legend: { top: 0, left: 'center', itemWidth: 12, itemHeight: 7, textStyle: { color: '#718292', fontSize: 9 } }, grid: { left: 42, right: 10, top: 26, bottom: 27 }, xAxis: { type: 'category', data: rows.map(r => formatClock(r.m)), axisLabel: { color: '#718292', fontSize: 9 } }, yAxis: [{ min: 55, max: 112, name: 'bpm', nameTextStyle: { color: '#718292', fontSize: 9 }, axisLabel: { color: '#718292', fontSize: 9 } }, { min: 55, max: 112, name: 'bpm', nameTextStyle: { color: '#718292', fontSize: 9 }, axisLabel: { color: '#718292', fontSize: 9 } }, { min: 2, max: 10, name: 'µS', nameTextStyle: { color: '#718292', fontSize: 9 }, axisLabel: { color: '#718292', fontSize: 9 } }], series: [{ name: 'ECG HR', type: 'line', yAxisIndex: 0, data: rows.map(r => r.hr), showSymbol: false, connectNulls: false, lineStyle: { color: '#087b78', width: 1.5 } }, { name: 'PPG pulse', type: 'line', yAxisIndex: 1, data: rows.map(r => r.pulse), showSymbol: false, connectNulls: false, lineStyle: { color: '#2467a7', width: 1.3 }, markArea: { silent: true, itemStyle: { color: 'rgba(148,98,13,.12)', borderColor: '#c28a2d', borderWidth: 1 }, data: wristGap } }, { name: 'EDA', type: 'line', yAxisIndex: 2, data: rows.map(r => r.eda), showSymbol: false, connectNulls: false, lineStyle: { color: '#8a4d85', width: 1.3 }, markArea: { silent: true, itemStyle: { color: 'rgba(148,98,13,.12)', borderColor: '#c28a2d', borderWidth: 1 }, data: wristGap } }] };
  };
  return <div className="panel recovery-comparison"><SectionHeader title="Recovery changes downstream evidence" subtitle="Same canonical interval · original physiology and group arithmetic update together" /><div className="recovery-compare-grid"><div><div className="compare-label"><b>Opening state</b><span>{beforeGroups.length} groups · {beforeGroups.reduce((n, g) => n + g.minutes, 0)} eligible minutes</span></div><Chart option={makeOption(opening)} className="recovery-chart" /><EpisodeSegments groups={beforeGroups} range={range} /></div><div><div className="compare-label"><b>Current state</b><span>{currentGroups.length} groups · {currentGroups.reduce((n, g) => n + g.minutes, 0)} eligible minutes</span></div><Chart option={makeOption(evidence)} className="recovery-chart" /><EpisodeSegments groups={currentGroups} range={range} tone="current" /></div></div><div className="recovery-kpis"><span>Wrist access <b>{before.wrist_access}s → {recoveredCoverage.wrist_access}s</b></span><span>Eligible minutes <b>{before.model_eligible_minutes} → {recoveredCoverage.model_eligible_minutes}</b></span><span>M1 margin <b>4.8 + 3.5 → {fmt(recoveredGroups[0]?.cumulative, 1)}</b></span></div><div className="recovery-note"><Pill tone={evidence.recovered ? 'green' : 'amber'}>{evidence.recovered ? '120 wrist originals restored' : '120 wrist originals pending'}</Pill><span>Opening groups remain timestamp-aligned at 10:02–10:05 and 10:07–10:10; recovery merges them to 12.6 margin-min. Archive-only verification changes custody, not physiology.</span></div></div>;
}

function ResearchBasis() {
  const r = scenario.research_basis;
  const pctBar = (value: number, max = 100) => `${Math.min(100, value / max * 100)}%`;
  const d2Rows = [
    { code: 'A', label: 'Direct', strict: r.D2.strict[0] / r.D2.questions * 100, errors: r.D2.consequential_errors[0] / r.D2.questions * 100, precision: r.D2.grounded_precision[0], numerical: r.D2.numerical_correctness[0] },
    { code: 'C', label: 'Program-assisted', strict: r.D2.strict[1] / r.D2.questions * 100, errors: r.D2.consequential_errors[1] / r.D2.questions * 100, precision: r.D2.grounded_precision[1], numerical: r.D2.numerical_correctness[1] },
    { code: 'B', label: 'Constrained D2', strict: r.D2.strict[2] / r.D2.questions * 100, errors: r.D2.consequential_errors[2] / r.D2.questions * 100, precision: r.D2.grounded_precision[2], numerical: r.D2.numerical_correctness[2] },
  ];
  const referenceJoint = r.preservation.joint_seconds_reference[0] / r.preservation.joint_seconds_reference[1] * 100;
  const proposedJoint = r.preservation.joint_seconds_proposed[0] / r.preservation.joint_seconds_proposed[1] * 100;
  return <details className="panel research-panel"><summary><span><FlaskConical size={16} /> Research & validation basis</span><small>Scoped component experiments · separate from Case P-014 observations</small><ChevronDown size={16} /></summary><div className="research-grid"><div className="research-card"><Pill tone="blue">Reconstruction</Pill><h3>Exact originals and joint support</h3><p>C2 infrastructure experiment · {r.preservation.total_runs} runs · 26 Nov 2026</p><div className="research-metric"><span>Reference exact originals</span><div><i style={{ width: pctBar(93.72) }} /><b>93.72%</b></div></div><div className="research-metric"><span>Proposed exact originals</span><div><i style={{ width: pctBar(100) }} /><b>100%</b></div></div><div className="research-metric"><span>Reference joint ECG–PPG support</span><div><i style={{ width: pctBar(referenceJoint) }} /><b>{referenceJoint.toFixed(2)}%</b></div></div><div className="research-metric"><span>Proposed joint ECG–PPG support</span><div><i style={{ width: pctBar(proposedJoint) }} /><b>{proposedJoint.toFixed(2)}%</b></div></div><small className="research-foot">Genuine 10 s acquisition gap remains; not measured M1 coverage.</small></div><div className="research-card"><Pill tone="teal">Personalization</Pill><h3>Within-session HR reference fidelity</h3><p>PPG-DaLiA held-out participants · {r.personalization.evaluable} evaluable · lower error, not treatment outcome</p>{[['Heterogeneous', r.personalization.MAE_bpm[0]], ['Motion-conditioned', r.personalization.MAE_bpm[1]], ['HR 10th percentile', r.personalization.MAE_bpm[2]], ['Documented sitting', r.personalization.MAE_bpm[3]]].map(([label, value]) => <div className="research-metric" key={String(label)}><span>{label} MAE</span><div><i style={{ width: pctBar(Number(value), 30) }} /><b>{value} bpm</b></div></div>)}</div><div className="research-card"><Pill tone="purple">M1 exploratory</Pill><h3>Held-out task discrimination</h3><p>WESAD selected recipe · {r.M1.participants} participants · {r.M1.windows} windows · {r.M1.binary_windows} binary windows</p><div className="research-highlight"><b>{r.M1.binary_BA}%</b><span>binary balanced accuracy</span></div><div className="research-inline"><span>CA balanced accuracy <b>{r.M1.CA_BA}%</b></span><span>AUROC baseline <b>{r.M1.AUROC_baseline}%</b></span></div><small className="research-foot">Not clinical withdrawal or episode relevance validation.</small></div><div className="research-card"><Pill tone="amber">D2 evaluation</Pill><h3>Grounded question answering</h3><p>{r.D2.questions} held-out questions · {r.D2.cases} fictional cases · Blueprint v1.9 §11.4</p><div className="research-matrix" aria-label="D2 configuration comparison"><div className="research-matrix-head"><span>Configuration</span><span>Strict</span><span>Errors</span><span>Claim precision</span><span>Numerical</span></div>{d2Rows.map(row => <div className="research-matrix-row" key={row.code}><div><b>{row.code}</b><span>{row.label}</span></div><b>{row.strict.toFixed(1)}%</b><b>{row.errors.toFixed(1)}%</b><b>{row.precision.toFixed(1)}%</b><b>{row.numerical.toFixed(1)}%</b></div>)}</div><small className="research-foot">Strict grounded success · consequential errors · grounded claim precision · numerical correctness. D2 comparison is separate from the fictional patient case.</small></div></div></details>;
}

function Recording() {
  const { evidence, selectedInterval, openDrawer } = useApp();
  const heroRange: Range = [3002, 3010];
  const sourceRange = selectedInterval;
  const c = engine.coverage(evidence, heroRange);
  const before = engine.coverage(engine.initialState(), heroRange);
  const blockSecond = 180120;
  const rangeSeconds: Range = [heroRange[0] * 60, heroRange[1] * 60];
  const geometryFor = (node: 'chest' | 'wrist') => ({ recorded: engine.geometry(evidence, node, rangeSeconds, 'recorded'), access: engine.geometry(evidence, node, rangeSeconds, 'access'), verified: engine.geometry(evidence, node, rangeSeconds, 'verified') });
  const chestGeometry = geometryFor('chest');
  const wristGeometry = geometryFor('wrist');
  const jointGeometry = { recorded: intersectSegments(chestGeometry.recorded, wristGeometry.recorded), access: intersectSegments(chestGeometry.access, wristGeometry.access), verified: intersectSegments(chestGeometry.verified, wristGeometry.verified) };
  const [inspectSecond, setInspectSecond] = useState(String(blockSecond));
  const inspectSecondValue = Number(inspectSecond);
  const blockRange: Range = [inspectSecondValue / 60, (inspectSecondValue + 1) / 60];
  const block = engine.block(evidence, 'wrist', inspectSecondValue);
  const quality = engine.quality(evidence, Math.floor(inspectSecondValue / 60));
  const stages = ['L0 radio received', 'L1 validated', 'L2 durable phone', 'L3 observed', 'L4 verified archive'];
  const sourceOptions = [[180120, '02 Dec 10:02:00 · hero start'], [180300, '02 Dec 10:05:00 · pending wrist originals'], [187220, '02 Dec 12:00:20 · true wrist gap'], [198000, '02 Dec 15:00:00 · archive-only repair']];
  return <main className="page recording-page"><div className="page-heading"><div><div className="eyebrow">Source lineage · acquisition, access, verification</div><h1>Recording & evidence</h1><p>Independent chest / wrist streams, mapped source blocks and recovery state</p></div><div className="heading-actions"><Button onClick={() => openDrawer(heroRange, 'Q09')}><Search size={14} /> Investigate canonical interval</Button><Link className="button button-primary" to="/monitoring">Open monitoring <ArrowUpRight size={14} /></Link></div></div><div className="recording-hero panel"><div className="hero-copy"><Pill tone="amber">Recovery comparison · {padRange(heroRange)}</Pill><h2>Same original wrist blocks, new access state</h2><p>Historical pending originals are distinct from current connection state. Recovery is atomic, indexed and presenter-controlled.</p><div className="before-after"><div><span>Opening state</span><b>{before.wrist_access}s / {before.requested_seconds}s</b><small>access · {before.wrist_pending}s pending · {before.model_eligible_minutes} eligible min</small></div><ArrowUpRight size={18} /><div><span>Current state</span><b>{c.wrist_access}s / {c.requested_seconds}s</b><small>access · {c.wrist_pending}s pending · {c.model_eligible_minutes} eligible min</small></div></div></div><div className="hero-flow"><div className="flow-node"><Radio size={18} /><b>Chest + wrist</b><small>independent recording</small></div><div className="flow-line" /><div className="flow-node"><Waves size={18} /><b>Gateway</b><small>mapped source blocks</small></div><div className="flow-line" /><div className="flow-node"><Archive size={18} /><b>Archive</b><small>L3 access · L4 custody</small></div><div className="flow-line" /><div className="flow-node"><BrainCircuit size={18} /><b>Evidence</b><small>features → findings</small></div></div></div><RecoveryComparison evidence={evidence} range={heroRange} /><div className="recording-grid"><div className="recording-main"><div className="panel node-panel"><SectionHeader title="Source coverage lanes" subtitle="Canonical recovery interval · actual interval geometry" /><CoverageLane label="Chest recording" recorded={c.chest_recorded} access={c.chest_access} verified={c.chest_verified} total={c.requested_seconds} color="var(--ecg)" rangeSeconds={rangeSeconds} geometry={chestGeometry} /><CoverageLane label="Wrist recording" recorded={c.wrist_recorded} access={c.wrist_access} verified={c.wrist_verified} total={c.requested_seconds} color="var(--ppg)" rangeSeconds={rangeSeconds} geometry={wristGeometry} /><CoverageLane label="Joint ECG + PPG access" recorded={c.joint_ecg_ppg_access} access={c.joint_ecg_ppg_access} verified={c.joint_ecg_ppg_access} total={c.requested_seconds} color="var(--learned)" rangeSeconds={rangeSeconds} geometry={jointGeometry} /><div className="gap-callout"><AlertCircle size={15} /><span><b>True gaps stay gaps.</b> Ten seconds of wrist acquisition and 120 seconds of historical pending originals are not conflated; ECG remains continuous through the pending interval.</span></div></div><div className="panel lineage-panel"><SectionHeader title="Transfer progression" subtitle="Recovery and archive custody are separate transitions" /><div className="stage-list">{stages.map((s, i) => <div key={s} className={`stage ${i < 3 || evidence.recovered && i === 3 || evidence.archive_repaired && i === 4 ? 'complete' : 'pending'}`}><span>{i < 3 || evidence.recovered && i === 3 || evidence.archive_repaired && i === 4 ? <Check size={14} /> : i + 1}</span><div><b>{s}</b><small>{i === 3 && !evidence.recovered ? 'wrist transfer pending' : i === 4 && !evidence.archive_repaired ? 'archive verification pending' : 'current source state recorded'}</small></div></div>)}</div><div className="revision-log"><div className="eyebrow">Revision log</div>{evidence.revisionLog.length ? evidence.revisionLog.slice(-4).reverse().map(x => <div key={x.revision}><b>r{x.revision}</b><span>{x.action.replaceAll(/([A-Z])/g, ' $1').toLowerCase()} · as-of {formatDateTime(x.asOf)}</span></div>) : <div className="empty-state">No material transitions yet.</div>}</div></div></div><aside className="recording-side"><div className="panel block-inspector"><SectionHeader title="Inspect source block" subtitle={`Selected source range · ${padRange(sourceRange)}`} /><label>Readable event time<select value={inspectSecond} onChange={e => setInspectSecond(e.target.value)}>{sourceOptions.map(([second, label]) => <option key={second} value={second}>{label}</option>)}</select></label>{block ? <div className="block-details">{[['identity', block.id ?? 'Unavailable'], ['mapped time', formatSourceTime(Number(inspectSecond))], ['node', block.node], ['recorded', String(block.recorded)], ['accessible', String(block.access)], ['verified', String(block.verified)], ['receipt', block.receipt ?? 'none'], ['native tick', block.native_tick_us ? `${block.native_tick_us} µs` : '—'], ['clock map', block.map_id], ['config', block.configuration]].map(([k, v]) => <div key={k}><span>{k}</span><b>{v}</b></div>)}</div> : <div className="empty-state">No source identity for this second. True gaps have no fabricated block ID or digest.</div>}<Button onClick={() => openDrawer(blockRange, null, block?.id ?? 'MAP-W1')} variant="secondary"><Link2 size={14} /> Open source details</Button></div><div className="panel quality-panel"><h3><ShieldCheck size={15} /> Selected evidence quality · {formatClock(Math.floor(Number(inspectSecond) / 60))}</h3>{quality ? <><div><span>ECG support / qualified</span><b>{quality.ecg.access_seconds}s / {quality.ecg.qualified_subwindows} subwindows</b></div><div><span>PPG support / qualified</span><b>{quality.ppg.access_seconds}s / {quality.ppg.qualified_subwindows} subwindows</b></div><div><span>EDA accepted</span><b>{quality.eda.accepted ? 'yes' : 'no'} · {quality.eda.access_seconds}s support</b></div><div><span>Model eligibility</span><b>{quality.model.eligible ? 'eligible' : quality.model.reason}</b></div><div><span>Context</span><b>{quality.context.replaceAll('_', ' ')}</b></div></> : <div className="empty-state">No completed minute at this source time.</div>}</div></aside></div><ResearchBasis /><div className="page-note"><Info size={14} /> Current opening status is connected for both devices. Pending historical delivery is not shown as a live disconnection.</div></main>;
}

function CoverageLane({ label, recorded, access, verified, total, color, rangeSeconds, geometry }: { label: string; recorded: number; access: number; verified: number; total: number; color: string; rangeSeconds: Range; geometry: { recorded: Range[]; access: Range[]; verified: Range[] } }) {
  const rows = [['Recorded', recorded], ['Accessible', access], ['Verified', verified]] as const;
  return <div className="coverage-lane"><div className="coverage-lane-title"><span>{label}</span><b>{total.toLocaleString()} s requested</b></div>{rows.map(([name, value], i) => { const level = name === 'Recorded' ? 'recorded' : name === 'Accessible' ? 'access' : 'verified'; return <div className="coverage-status-row" key={name}><span>{name}</span><div className="lane-track geometry-track">{geometry[level].map(([lo, hi], index) => <i key={`${name}-${index}`} title={`${formatSourceTime(lo)}–${formatSourceTime(hi)}`} style={{ left: `${pct(lo - rangeSeconds[0], total)}%`, width: `${pct(hi - lo, total)}%`, background: color, opacity: i === 0 ? 1 : i === 1 ? .62 : .3 }} />)}</div><b>{value.toLocaleString()} s</b></div>; })}</div>;
}

function PresenterPanel() {
  const { evidence, presenterOpen, set, apply, reset } = useApp();
  if (!presenterOpen) return null;
  const advance = (n: number) => {
    const next = Math.min(4365, evidence.cursor + n);
    setAcquisitionClock(next * 60);
    apply({ type: 'advance', cursor: next });
  };
  return <div className="presenter-backdrop" onMouseDown={e => { if (e.target === e.currentTarget) set({ presenterOpen: false }); }}><aside className="presenter-panel"><div className="drawer-header"><div><div className="eyebrow">Presenter controls</div><h2>Controlled scenario state</h2><p>Not a clinician destination · Alt + Shift + D</p></div><IconButton label="Close presenter panel" onClick={() => set({ presenterOpen: false })}><X size={18} /></IconButton></div><div className="presenter-body"><div className="presenter-clock"><span>Virtual cursor</span><b>{evidence.cursor.toFixed(1)} min</b><small>{engine.time(evidence.cursor)} · revision {evidence.revision}</small></div><div className="presenter-actions"><div className="eyebrow">Advance clock</div><div><Button onClick={() => advance(1)}>+1 min</Button><Button onClick={() => advance(10)}>+10 min</Button><Button onClick={() => advance(45)}>+45 min</Button></div></div><div className="presenter-actions"><div className="eyebrow">Indexed transitions</div><Button onClick={() => apply({ type: 'recover' })} disabled={evidence.recovered}><RefreshCw size={14} /> Recover wrist originals</Button><Button onClick={() => apply({ type: 'verifyArchive' })} disabled={evidence.archive_repaired}><ShieldCheck size={14} /> Verify archive custody</Button></div><div className="presenter-state"><div><span>DOC15</span><b>{evidence.note ? 'published' : 'unpublished'}</b></div><div><span>Wrist recovery</span><b>{evidence.recovered ? 'complete' : 'pending'}</b></div><div><span>Archive</span><b>{evidence.archive_repaired ? 'verified' : 'pending'}</b></div><div><span>A05 / R02</span><b>{evidence.new_reference ? 'effective' : evidence.live_assessment ? 'complete' : 'not selected'}</b></div></div><Button variant="danger" onClick={() => { if (window.confirm('Reset presenter state and saved snapshots?')) reset(); }}>Reset local demo state</Button></div></aside></div>;
}

function AcquisitionClockBridge({ evidence }: { evidence: EvidenceState }) {
  const initialized = useRef(false);
  useEffect(() => {
    if (!initialized.current) {
      setAcquisitionClock(evidence.cursor * 60);
      initialized.current = true;
      return;
    }
    const target = evidence.cursor * 60;
    const current = getAcquisitionSeconds();
    // Minute commits trail the fractional clock; only large changes are presenter/reset jumps.
    if (target > current + 60.5 || target < current - 120) setAcquisitionClock(target);
  }, [evidence.cursor]);
  useEffect(() => subscribeAcquisitionClock(() => {
    const minute = Math.floor(getAcquisitionSeconds() / 60);
    const state = useApp.getState();
    if (minute > state.evidence.cursor) state.apply({ type: 'advance', cursor: minute });
  }), []);
  return null;
}

function AcquisitionStatus() {
  const seconds = useAcquisitionClock();
  const minute = seconds / 60;
  const complete = seconds >= MAX_ACQUISITION_SECONDS;
  return <span><b>{formatDateTime(minute)} IST</b><small>{complete ? 'Recording complete · ' : 'UTC+05:30 · '}{formatElapsed(minute)} recorded course</small></span>;
}

function RecordingStatus({ sidebar = false }: { sidebar?: boolean }) {
  const complete = useAcquisitionClock() >= MAX_ACQUISITION_SECONDS;
  if (sidebar) return <div className={`connected ${complete ? 'complete' : ''}`}><i />{complete ? 'Recording complete' : 'Recording active'}</div>;
  return <span className={`active-status ${complete ? 'complete' : ''}`}><i />{complete ? 'Recording complete' : 'Monitoring active'}</span>;
}

function AppShell() {
  const { evidence, presenterOpen, set } = useApp();
  const location = useLocation();
  useEffect(() => { const onKey = (e: KeyboardEvent) => { if (e.altKey && e.shiftKey && e.key.toLowerCase() === 'd') { e.preventDefault(); set({ presenterOpen: !useApp.getState().presenterOpen }); } if (e.key === 'Escape') { const state = useApp.getState(); if (state.drawer.open) set({ drawer: { ...state.drawer, open: false } }); else if (state.presenterOpen) set({ presenterOpen: false }); } }; window.addEventListener('keydown', onKey); return () => window.removeEventListener('keydown', onKey); }, [set]);
  return <div className="app-shell"><AcquisitionClockBridge evidence={evidence} /><aside className="sidebar"><div className="brand"><div className="brand-mark"><Activity size={22} /></div><div><strong>Clinical Intelligence</strong><span>AUD/SUD monitoring</span></div></div><div className="nav-label">Workspace</div><nav>{navItems.map(item => { const Icon = item.icon; return <Link key={item.path} to={item.path} className={location.pathname === item.path ? 'active' : ''}><Icon size={17} /><span>{item.label}</span></Link>; })}</nav><div className="sidebar-footer"><RecordingStatus sidebar /><span>Chest & wrist connected</span><span>Evidence revision {evidence.revision}</span><button type="button" className="presenter-hint" onClick={() => set({ presenterOpen: true })}><Settings2 size={13} /> Presenter controls</button></div></aside><div className="app-content"><header className="context-header"><div className="case-chip"><span>{initials()}</span><div><b>{patient.display}</b><small>{patient.age} yrs · {patient.sex[0].toUpperCase() + patient.sex.slice(1)} · Supervised withdrawal</small></div></div><div className="header-status"><RecordingStatus /><AcquisitionStatus /><Pill tone="amber">{engine.coverage(evidence, [2880, 4320]).wrist_pending}s wrist originals pending</Pill></div></header><Routes><Route path="/overview" element={<Overview />} /><Route path="/monitoring" element={<Monitoring />} /><Route path="/assessments" element={<Assessments />} /><Route path="/clinical-records" element={<Records />} /><Route path="/handoff" element={<Handoff />} /><Route path="/recording" element={<Recording />} /><Route path="*" element={<Navigate to="/overview" replace />} /></Routes></div><EvidenceDrawer /><PresenterPanel /></div>;
}

createRoot(document.getElementById('root')!).render(<BrowserRouter><AppShell /></BrowserRouter>);
