# Stage 2 — Clinician Workspace: Visual Identity & Experience Design

**Design authority:** Final Integrated Blueprint v1.9 (3 December 2026) and Stage 1 — Clinician Workspace: Functional Scope. **Audience:** clinicians in supervised AUD/SUD monitoring; evaluation audience: research mentors. This document fixes the visual and interaction direction for the standalone frontend. Stage 3 supplies actual fixture values; Stage 4 turns these specifications into a compact implementation brief. The layouts below specify intended behavior, not new backend requirements.

## 1. Design objective and evaluation strategy

Build a premium clinical intelligence workstation, not an admin dashboard, a bedside alarm monitor, an AI chatbot or seven disconnected research demonstrations. Show one coherent longitudinal course, with current physiology, personal references, learned episode discovery, clinical documentation, evidence investigation, reconstruction and handoff connected through real UI state. The product must be understandable in the first 30–60 seconds and technically interesting after the first meaningful click.

Three levels of disclosure:

1. **Clinical snapshot:** what is being monitored, what changed, which intervals deserve review, what evidence is available. Readable without a technical explanation.
2. **Exploration:** synchronized plots, linked clinical events, comparisons, episode ranking, source-linked investigation and document review.
3. **Technical inspection:** actual measurement support, quality gates, named reference construction, exact model inputs and margin, recording custody and revision lineage, evidence operations and research basis.

Use the six Stage 1 destinations. Do not add pages for every bucket, research algorithm or sub-feature. No patient companion, generic authentication, admin/settings suite or separate chatbot. Present fictional patient data and prepared service responses as an interactive product walkthrough: establish this once at the beginning of the presentation, not through repeated banners or implementation-status labels. Do not represent the walkthrough as live patient acquisition, deployed inference or clinical validation. Independently circulated handoffs identify the fictional case. The UI uses clinical product terminology and only meaningful clinical/recording/evidence states.

### 1.1 What must be visually unmistakable

| Contribution | First visible manifestation | Deeper interaction demonstrating why it matters |
|---|---|---|
| Source-authoritative reconstruction (B1–3) | Distinct chest/wrist status, recording availability and recovery activity | Follow original-block custody and clock mapping; compare before/after gap, restored support and changed episode grouping while genuine acquisition gap persists |
| Signal measurement and quality (B4) | Clean aligned traces and modality-specific usable/accepted measurements | Inspect a short waveform and beat/pulse support, quality reason and excluded feature; show ECG remains usable when PPG fails the M1 gate |
| Assessment personalization (B5) | Named reference and signed matched-assessment change | Inspect procedure, eligible slots, distinct general and classifier references, and passive-vs-matched semantics |
| Learned episode discovery (M1) | Ranked physiological review queue beside longitudinal trends | Select episode, inspect margin track/input vector, alternate ranking and deterministic rule comparison |
| Clinical extraction (D1) | Clinical events embedded in timeline | Upload known note, highlight actual source span, review/correct assertion, publish event |
| Evidence investigation (D2) | Contextual Investigate action wherever evidence is selected | Ask a scoped question; see computed facts, linked plot/records, operations and as-used version |
| Independent synthesis (D3) | Handoff action in patient context | Choose scope, inspect evidence selection, edit/approve and resolve citations; saved version remains stable |

No page should exist simply to explain architecture. Each of these visual manifestations belongs in an existing clinical task. Technical details should be understandable without a giant architecture diagram.

## 2. Visual identity (selected direction)

**Clinical precision / editorial intelligence.** Light, calm, data-dense, high-contrast workstation. Deep ink navigation, near-white canvas, white chart surfaces, restrained teal for primary actions, semantic chart accents. Use a simple waveform/linked-evidence mark and the working product name **Clinical Intelligence** with secondary text **AUD/SUD monitoring**. This is a working visual identity, not a claim of commercial or clinical certification. No elaborate logo or illustration task.

### 2.1 Design tokens

Use CSS variables throughout, including chart options. The following palette is the starting theme; preserve text contrast when applying it to tints. No gradient backgrounds or interchangeable rainbow color schemes.

| Role | Color | Use |
|---|---|---|
| App background | `#F4F7FA` | Main canvas |
| Surface | `#FFFFFF` | Panels, tables, chart canvas |
| Subtle surface | `#F0F4F7` | Toolbars, grouped data, hover |
| Sidebar | `#14283B` | Single dark navigation rail |
| Sidebar active | `#244358` | Selected destination, teal edge |
| Sidebar text | `#E8EFF5` | Active and primary nav text |
| Sidebar secondary | `#B9CBD9` | Muted labels on dark rail |
| Ink | `#172B3D` | Primary text |
| Secondary ink | `#475C70` | Labels and secondary text |
| Muted ink | `#5D7082` | Metadata and axes |
| Border | `#DCE4EC` | Panel dividers, decorative boundaries |
| Control border | `#8797A6` | Where outline is needed to identify a control |
| Primary | `#087B78` | Primary CTA, ECG, selection accent |
| Primary hover | `#066662` | Primary CTA hover |
| Focus | `#2563EB` | Visible focus ring, not ordinary status |
| Learned evidence | `#7251B5` | Learned episodes and model margin |
| Deterministic findings | `#8A5B15` | Outlined/amber feature-rule findings |
| Clinical events | `#245FA4` | Documentary event marks and links |
| Success/verified | `#197449` | Verified custody/accepted action, not clinical normality |
| Pending/limited | `#94620D` | Pending recording, limited quality |
| Failure/conflict | `#B42332` | Confirmed technical failure/conflict only |

Modality colors: ECG/HR `#087B78`; PPG/pulse `#2467A7`; EDA `#8A4D85`; chest IMU `#805B24`; wrist IMU `#A47639` (dashed or separately labeled); local skin temperature `#A34E45`; environment `#526B7D`. Distinguish purple M1 overlays from EDA using placement, boundaries and labels, not hue alone. Personal references use neutral dashed lines plus named label; assessment spans use teal outlines. Gaps use gray hatching and explicit reason; pending recovery uses muted amber hatch; recovered recording is a teal/green outline or small tag, not a permanently solid green plot. Quality states use text + icon. Never use green/red for low/high HR or for learned model margin as if they denote clinical risk.

### 2.2 Typography, density and components

- Inter locally if available; otherwise a system sans stack. No external font/network dependency. Monospace only for IDs, native ticks, digests and technical fields; use tabular numerals for physiological values, dates and counts.
- Page title 26–28 px, 600 weight; section title 16–18 px, 600; body 13–14 px, line height 1.45–1.55; chart ticks/metadata 12 px; metric numbers 28–32 px, units 13 px. Avoid tiny secondary text, giant headings and all-caps paragraphs.
- 4/8 px spacing grid; 24 px content gutter (16 at compact widths), 16 px panel gap, 12–16 px panel padding. Cards 10–12 px radius, thin border, minimal shadow. Group related metrics in a single panel separated by dividers rather than dozens of floating cards.
- Controls 36–40 px tall; 16–18 px icons; icon-only controls must have labels/tooltips and accessible names. One visually dominant primary action per task. Use short precise labels, e.g. **Investigate interval**, **View recording**, **Review assertions**, **Generate handoff**. Use text links for source navigation.
- Tables use subtle horizontal dividers, sticky headers where useful, right-aligned numerical fields, aligned dates/units and clear selected row. Do not add pagination for short lists. Status pills reserved for meaningful states. Tooltips explain meaning, never hide essential context.
- Motion: 120–180 ms hover/selection, 180–220 ms panel transition, restrained live update pulse; no bouncing, auto-rotating carousels, animated gradients or page entrance animations. Respect reduced motion. No stock images or decorative 3D assets; charts and evidence are the visual interest.

## 3. Application shell and layout geometry

Design primarily for 1440×900 and 1920×1080; verify 1366×768 for laptop/projector. At 1280 or narrower, allow a compact 64 px navigation rail; no horizontal page overflow. Support desktop zoom and legible charts; no elaborate mobile redesign required. Use normal browser zoom/keyboard behavior.

- Left rail 216 px wide (collapsed 64 px), full height; brand above six destinations. Active nav is obvious. Group primary clinical pages and Recording & evidence as a secondary destination. Bottom can show compact recording status and a real collapse control, not account/settings links with no function.
- Sticky top context bar approximately 60 px: patient ID/name, supervised monitoring day, current recording status, data age/current revision, date/time and period context. Selected historical range is distinct from latest live sample time. Always show timezone once in context.
- Page heading and controls row 56–72 px; main content 12-column responsive CSS grid. On overview approximately 8/4 or 7/5 split for chart vs review queue; chart width has priority. Keep hero charts in sight without scrolling the first screen. Use a single vertical main scroll, sticky table headers where needed; don't trap normal scrolling in nested tiny cards.
- One reusable right-side contextual panel, 400–460 px wide, with modes Investigation and Evidence details (plus return/back breadcrumb). Dock beside chart at wide widths; overlay at narrower widths, with keyboard focus management and escape close. Never open a stack of drawers. Preserve chart range, cursor, selected episode and prior response when inspecting a source. When panel opens, resize plots rather than clipping.
- A normal clinician page never exposes presenter reset/speed/recovery controls. Keep deterministic replay/reset outside the ordinary workflow as specified in Stage 1. Do not disguise such controls as operational production infrastructure.

## 4. View compositions and interaction choreography

These wireframes are layout contracts, not static screenshots. Values and labels for individual patient facts come from Stage 3's shared dataset; never copy unrelated sample numbers into screens. All display calculations use scoped shared data.

### 4.1 Overview — immediate evaluation impact

```text
┌──────────────┬──────────────── Patient / course context · period · recording state ──────────┐
│ Brand        │ Patient overview                                  [Investigate] [Timeline] │
│ Overview     │ Monitoring-course descriptor + concise evidence-backed change summary        │
│ Monitoring   ├──────────────────────────────────────────────────────────────────────────────┤
│ Assessments  │ ECG HR     PPG pulse      EDA       Skin temp.       Movement                 │
│ Clinical     │ value/unit + mini trend + time/quality (one strip, distinct metrics)           │
│ records      ├────────────────────────────────────────────┬─────────────────────────────────┤
│ Handoff      │ Course at a glance                         │ Prioritized physiological       │
│              │ Aligned HR / EDA trend + personal reference│ episodes · sort                 │
│ Recording &  │ Assessment/event/episode markers            │ Ranked rows + context & span    │
│ evidence     │ Common time range and selection             │ [Open selected interval]        │
│              ├──────────────────────────────┬─────────────┴─────────────────────────────────┤
│              │ Personal assessment change   │ Recording availability / M1 eligibility       │
│              │ Reference vs follow-up       │ Per-modality support + linked recovery detail  │
│              ├──────────────────────────────┴───────────────────────────────────────────────┤
│              │ Recent clinical events · attributed time / action / source                   │
└──────────────┴──────────────────────────────────────────────────────────────────────────────┘
```

- First screen communicates clinical purpose, one important matched change, ranked intervals and at least one coverage/continuity insight. Use a concise deterministic summary with a source link, not a generic AI-generated welcome. Do not waste vertical space on a marketing banner.
- Compact metric strip: current accepted value, unit, short sparkline, timestamp/age and quality. Reference delta only when supported; comparison type explicit. A missing value is em dash + reason. Do not use population-normal ranges or severity grading not specified in the blueprint.
- Main chart: stacked aligned HR and EDA trend tracks, reference dashed line on compatible HR track; clinical markers and compact M1 episode lane. Small but meaningful interactions: period filter, hover synchronized values, click episode/event/assessment, open full timeline. Use a shared chart component with reduced tracks rather than another implementation.
- Right column: top 3–5 ranked episodes, readable interval, duration, movement/context and source support, count for full scope. Purple ranked marker; cumulative margin available, not a big risk gauge. Expand or open full queue. Avoid "urgent" or "critical" interpretations.
- Lower panels: matched assessment connected-dot comparison and compact coverage table/bars (different denominators explicitly named). Recent clinical events ordered by occurrence with time precision and action type. Clicking everything meaningful opens corresponding evidence rather than a generic detail page.

### 4.2 Monitoring — flagship data visualization

A single workspace, **Timeline | Live** tabs. Overview deep links open the relevant tab and selected scope. Timeline is default on entering from an episode or historical period; Live opens a rolling latest-sample viewport. The streaming clock continues while reviewing history.

```text
Timeline / Live     Review period [24h] [Course] [Custom]     [Investigate interval]
┌───────────────────────────────────────────────────────┬──────────────────────────┐
│ Full-course miniature navigator + brushed extent     │ Review queue             │
│ Selected interval · zoom / reset / layer controls    │ Learned pattern | Rules  │
│ Time-aligned lanes                                    │ Sort · filter            │
│   Assessments / references      ━━━                    │ Ranked episode rows      │
│   Clinical events                   ◆   □             │ Selected episode summary │
│   Learned episodes              ▰▰     ▰              │ Context · linked events  │
│   Deterministic findings             ▱▱               │ [Inspect] [Investigate]  │
│   Recording gaps / recovery        ▧                  │                          │
│ ECG HR (bpm)         trace + named reference           │                          │
│ PPG pulse (bpm)      separate trace                    │                          │
│ EDA (µS)             trace                             │                          │
│ Chest / wrist motion separate labeled tracks           │                          │
│ Skin temp. (°C)      trace                             │                          │
│ Common x-axis / shared crosshair / selection readout  │                          │
└───────────────────────────────────────────────────────┴──────────────────────────┘
```

- Full-course navigator remains visible above detailed chart; shows available evidence extent and important intervals. Presets 1h/6h/24h/course and custom range choose scope; brush/zoom/pan choose detailed viewport. Clearly display both when different. Range changes query actual data and update scoped queue and summaries, not just axis text. Zooming need not silently change D2's previously bound investigation scope.
- One vertical crosshair, one synchronized x extent. Each track has modality, unit and appropriate y scale; no mixed-unit overlay or normalized value without explicit transformation. Plot 4–6 tracks at comfortable height (~70–100 px trend, expand any track); keep additional context under collapsible tracks. Avoid a giant scroll of tiny sparklines. Event lanes align exactly with chart plotting area, including axis gutters. Range selection has explicit start/end, duration, and actions **Investigate**, **Inspect recording**, **Mark for review**. Clicking an episode focuses its interval plus modest context padding, without erasing the full-course navigator.
- Clinical events have small labeled shapes: symptom/report diamond, observation circle, assessment span, medication action square with action status in tooltip. Approximate event bounds are translucent bands; use compact lane grouping and select/expand when crowded. Never invent exact timestamps for approximate events. Three independently visible streams: learned M1, clinician rule findings, documentary events. All may be selected and independently toggled.
- M1 queue supports four sorts; show rank, interval, qualifying minutes, context, linked clinical events and review state. Episode detail: mini margin bars at actual minute cadence with zero line, peak/mean/cumulative margin, support by modality, named model/reference version, 4-column input table (HR, ΔHR, ΔEDA, EDA endpoint change), and PPG gate as eligibility (not predictor). Display unavailable and below-threshold minutes distinctly. Explain in one sentence what ranked pattern preference means; not probability of withdrawal. No invented feature importance or calibrated confidence.
- Deterministic rule editor: compact inline controls for named HR threshold and optional movement condition, Apply; return independently marked findings. Explicitly label clinician-configured review rule, not a clinical threshold. Demonstrate intervals differing from learned episode selection.
- Raw drill-down: selected short segment in the same workspace or evidence panel, shows high-frequency traces, event/beat markers where supplied, actual unit, channel/site, source and method. Do not fabricate markers unsupported by fixtures. Expand to full width for inspection. Crosshair reveals sample time and value; no carry-forward through gaps.

**Live layout:** compact current metric/connection bar; synchronized rolling short ECG, PPG, EDA, chest/wrist motion and temperature traces (e.g. 10–30 s; temperature/EDA may use a clearly indicated longer supported trend interval only if separate time axis is shown). Per-row label, unit, channel and sample age/quality; show independent node connection vs recording state. Use consistent modality colors. Pause display / resume / return to live must work and not stop acquisition. Plot latest measurements smoothly without reflowing the entire page. Use a restrained last-sample update indicator; stale values show actual age, not fabricated streaming. Environment and qualified HRV/oscillatory-motion measurements appear in expanded context, not unsupported bedside metrics. No SpO2 or core-temperature card.

### 4.3 Assessments — visibly explain personalization

- Header: **Personal physiological reference** and **Start seated assessment**. Two distinct reference panels: general descriptive ECG HR median; classifier-specific ECG HR and DC EDA means with paired-qualified slots. Each panel includes named assessment, effective reference epoch, date/condition/support; not a generic baseline badge.
- Main row: time-ordered connected-dot plot or aligned comparison bars for matched seated HR assessments, reference dashed line, signed delta in bpm and support/eligibility; show actual scale (bar baselines at zero, or dot plot clearly scaled). Passive descriptive comparisons in a separate labeled region, never merged into matched trend. Below: assessment table with procedure, adherence, reference status and actions.
- Guided assessment: focused dialog with phase stepper, 5-min seated acclimatization then 5-min recording, actual scenario countdown/progress, quiet waveform/quality readout and interruption control. Completion screen displays supported reference calculation and slot strip (5 slots, accepted/excluded reasons, ≥3/5 paired-qualified for classifier). A failed/partial recording does not quietly become a valid reference. Presenter acceleration/replay is outside ordinary clinician controls. Selecting a new reference explicitly shows epoch consequence; old comparisons remain resolvable.
- Selecting an assessment opens same evidence viewer with observations, median/mean definition, qualification and source interval; one click opens timeline at recording interval. Follow-up change propagates to overview.

### 4.4 Clinical records — D1's flagship interaction

Use a document review workstation, not a file-manager mockup. Header has **Add record** and **Import note**. List/filter by source class, occurrence period and review state; rows distinguish reported vs observed vs clinician assessment and actual action status. Show source title, occurrence time precision, documented time, assertion count and review state. Existing patient reports are attributed records.

Selecting/importing the supplied note opens a 45/55 split: original document at left with selectable exact text highlights; assertion list at right with type, wording, event-time bounds, action/experiencer status, source span, semantic-support and review state. Selecting either side highlights its counterpart and scrolls into view. Inline edit/accept/reject is real, with clear Save/publish action, no fabricated automatic extraction on arbitrary text. Upon publish, show a brief confirmation and **View in timeline**; timeline/event count and D2/D3 available evidence update from shared store. Structured entry uses a compact dialog and real state mutation. Source identity/deduplication and prior versions remain accessible in details.

### 4.5 Contextual investigation — D2, not a generic chatbot

A reusable persistent context panel opened from metric, episode, assessment, event or selection; also from Overview. Header **Investigate evidence** and editable scope chips (patient, range, selected episode/reference/event, revision). Context-specific suggested questions and a multiline input; Enter/send behavior documented, with keyboard focus. Show brief determinate workflow status such as resolving observations / computing comparison / preparing response, without fake chain-of-thought or pretending to call a remote model. Prepared local routing supports four question families; an unsupported question says what can be investigated rather than inventing a result.

Response layout, in this order: answerability + clear finding; 2–4 compact numerical facts with units/denominators; one relevant mini chart/table if warranted; reference/condition and limitations; numbered clickable evidence links; collapsed **How this finding was derived** (typed operation names and inputs/outputs, scope, exclusions, revision). Reuse existing timeline/comparison chart logic; no bespoke dashboard per question. Q1 uses interval trend/coverage; Q2 reference-vs-target comparison; Q3 previous qualifying episode table; Q4 time-ordered clinical anchors and associated physiology with uncertainty. Do not make temporal association causal. Clicking citation focuses the matching evidence in the same panel with a back action, or highlights timeline at exact interval. Save investigation preserves the as-used revision; later current projection shows a visible update notice and offers a fresh investigation without rewriting the saved one.

### 4.6 Handoff — D3, professional output

Top scope/focus row with **Generate handoff**. Two columns: readable report/editor (~65%) and evidence selection/coverage panel (~35%). Draft feels like a clinical document: title, patient/period, compact overview, coverage, observed physiology/context, matched assessment change, learned and deterministic findings, clinical chronology/intervention statuses, uncertainty, inline numbered evidence references. Plain section headings, no decorative AI framing. Evidence column groups selected categories, includes/excludes and coverage; makes independent D3 selection visible (not simply copying D2 or selected M1 episode). One click opens as-used evidence. Use a simple editable form/textarea per report section if rich text would consume time. Actions Save draft, Approve revision, Print/export; explicit state and updated-at time. Approving one revision never approves later edits or regenerated drafts. Print CSS produces readable document without sidebar; fictional case identified on standalone export.

### 4.7 Recording & evidence — make the invisible pipeline tangible

Use a clinical technical-inspection workspace, visually consistent with Overview. Header **Recording integrity & evidence**; top metric strip: source inventory, processing-access coverage, archive-verified coverage, pending originals/revision. All counts labeled with scope and denominator.

- Main panel: horizontally connected chest + wrist source nodes → Android gateway → server receipt → verified archive → measurement/evidence. Use compact cards/lines/icons and real state labels; not a sprawling Mermaid diagram. Source nodes remain independently recording during disconnect when scenario supports that. Select stage to inspect matching receipts or evidence. L0–L4 stepper for selected block shows radio receipt, validated, phone durable, server observed, archive verified; separate current retrieval status. Inventory/processing access/archive verification remain distinct.
- Per-source aligned coverage lanes: recorded extent, accessible/verified support, pending original and genuine acquisition gap; exact span via hover/click. Distinguish native timing and mapped event time; two clock rows with epoch/map revision, offset/drift/uncertainty from prepared records and mapping inspection. Keep dense calibration/block data in a details table.
- Recovery hero: before/after synchronized short chart or coverage tracks with affected range and counts; revision activity timeline (original received → archive verified → feature support restored → eligible score windows restored → episode groups/ranks revised). State-driven values change, not just a success toast. Show prior split episodes and new merged episode only when supported by positive contiguous windows. Persistent acquisition gap remains visible. Archive-only changes must not falsely alter model score. Links open actual affected interval, episode and saved/current investigation.
- Quality inspector: distinct rows for availability, signal validity, event validity, feature acceptance, context/reference and model eligibility. Show accepted ECG even where PPG gate excludes M1. Display relevant source and reason for exclusion.
- **Evidence lineage** view (same reusable inspector): ordered chain from selected measurement or score through feature, named reference, recording block and method/version. Clinical assertion chain instead links original document span and review state. Make source IDs copyable if useful; show abbreviated digest with expand, not a wall of JSON. Saved artifact displays as-used revision, current evidence displays latest revision and a visible link between them.

## 5. Visualization standards — reusable primitives only

| Primitive | Use and rule |
|---|---|
| Synchronized stacked time series | Overview/Monitoring/D2/recovery; shared time scale, explicit units, aligned cursor, no smoothing that invents data |
| Rolling waveform | ECG/PPG/EDA/IMU/temp; realistic shape, stable timebase and amplitude semantics, bounded buffer |
| Time-lane spans and markers | Assessments, learned and deterministic episodes, clinical events, missingness/recovery; interval and time-precision semantics preserved |
| Compact sparkline | Context for metric only; labeled main value and period, no independent data source |
| Reference comparison dots/bars | Matched assessment, D2 Q2, named reference + target + signed difference; passive comparisons separately identified |
| Margin bars/step trace | Exact 60 s window cadence, zero threshold, below/above and unavailable states; cumulative score calculated from constituent windows |
| Coverage strip and horizontal bars | Actual support, recording access, qualification, model eligibility and archive coverage; explicit denominators, no overlapping-window double count |
| Evidence/custody stepper | Recording and review provenance, actual transitions and prior/current version |
| Small ranked table | Episode list, previous occurrences, source inspection, research results; sort and select must function |

Use Apache ECharts for longitudinal, comparison and coverage charts and uPlot for rolling high-frequency waveforms (already proposed earlier). ECharts multi-grid shared x-axis pointer, dataZoom and mark areas/lines are suitable; do not hand-code a charting library. Use a single shared range/selection adapter; one chart wrapper per rendering engine, consistent theme, resize and cleanup. Use actual nulls and gap segments (`connectNulls: false`, uPlot equivalent); no zeros or interpolation for missing physiology. Downsample long views with supported aggregation/min–max where appropriate, preserving gaps and extremes, and keep exact samples available in short drill-down. Distinguish raw sample from minute/other aggregate in chart title or tooltip. Limit streaming update frequency and data buffer; live updates should not cause layout shifts, repeated full-page rerenders or runaway listeners. Use local fixtures and bundled fonts/assets; no remote chart CDN.

Each chart has title, modality/measurement, unit, time range, legend when needed, meaningful tooltip and explicit unavailable state. Use faint gridlines, ~1.5–2 px traces, no unnecessary point markers on dense curves; selected/hover point and reference lines more prominent. All essential status encoding has text/shape/pattern as well as color. Use local time with date and timezone for multi-day scope; preserve actual event-time uncertainty. Provide numerical text/table equivalents in the inspector for chart-dependent findings. No 3D pies, decorative radars, meaningless gauge scores or false precision.

## 6. Make research results accessible without confusing them with patient evidence

**Design addition:** a compact collapsed **Research & validation basis** section in Recording & evidence, optionally reachable from detail links on the reference, M1 and investigation panels. No seventh navigation page, no new analytics subsystem. This provides mentors a direct way to connect observed workflows to the work already documented in Blueprint §11. A single reusable table/bar component suffices; the core patient interaction always has priority. Do not show these as patient KPIs, live model performance, clinical accuracy, or an aggregate system score. Keep each study's denominator, comparator and evaluation setting with its result.

| Evidence area | Selected display | Required scope caption |
|---|---|---|
| Reconstruction | Paired bars: exact preserved 93.72% → 100% (2,240/2,390 → 2,390/2,390); joint ECG–PPG support 87.50% → 99.17% (1,050 → 1,190 s) | Controlled C2 software-infrastructure evaluation, broker-confirmed retirement vs archive-confirmed retention/repair; genuine 10 s acquisition gap remains; 44 total runs across evaluation; not measured downstream model coverage |
| Personalization | Horizontal error bars: heterogeneous 26.21, motion-conditioned 22.97, HR-only 10th percentile 13.74, documented sitting 2.03 bpm MAE; separate forward-time personal 2.03 vs other-participant 9.44 bpm | PPG-DaLiA, 10 evaluable intended held-out participants, within-session HR reference fidelity; not clinical outcome |
| M1 | Metric row: condition-aware BA 93.68%, target/baseline BA 96.66%; target vs baseline AUROC 98.47%; optionally show sensitivity and non-target rejection in table | WESAD selected exploratory participant-held-out recipe, 14 participants/529 evaluation windows, 300 binary comparison windows; task-pattern discrimination, not withdrawal diagnosis or episode-level relevance |
| D2 | Grouped bars: strict grounded success A/C/B 48.3/90.8/90.8%; consequential-error incidence 51.7/9.2/0%; detail grounded-claim precision 78.5/96.8/99.4% and numerical correctness 82.4/97.3/90.5% | 120 held-out questions over 24 fictional cases, same-model configurations; D1 fixtures, D3 and M1 ranking out of scope; B ties C on strict success, not universally superior |

Use the exact source report names/dates from Blueprint §11, not invented references. Chart baselines and denominators honest; label differences in percentage points if shown. If time is constrained, render a concise factual table instead of adding chart variants. Do not spend scarce implementation time building a research showcase separate from the actual workflow.

## 7. Interaction consistency and states

- Every patient/time/revision selection uses shared state. One period selection and one chart selection contract. Deep links carry context, back returns to same selection, selected table row and chart range. A page change does not reset a live clock or silently change reference policy.
- Default populated states must be immediately useful; avoid forcing setup before demonstration. Loading is localized, short and nonblocking where possible. Show real empty/no eligible data, limited/failed, pending recovery, successful review, and stale evidence states only when scenario supports them. Use actionable next step. Never fake asynchronous work to suggest a backend is running.
- Every visible CTA, tab, filter, sort, chart interaction, source link, close/back, form submit, edit and review action works. Remove controls not implemented. Do not render fake notification, user-switch, cloud sync or download controls.
- No hidden navigation path required to show major contributions. From Overview to episode investigation or source: maximum two meaningful clicks; from a selected evidence item to provenance: one action. From a published D1 event to timeline: one action. Maintain scroll/selection on return.
- Form validation in context, explicit success feedback, keyboard accessible dialog/panel, Escape, visible focus, labels and contrast; aim for WCAG 2.2 AA design targets (4.5:1 normal text, 3:1 large text and necessary UI graphical objects); no claim of audited conformance. Ensure chart evidence accessible as text. Avoid status conveyed by color alone.

## 8. Evaluation-first visual acceptance and implementation economy

Prioritize these screenshots and live interactions in this order, without turning them into separate Codex passes:

| Priority | Visual moment | Acceptance |
|---|---|---|
| P0 | Overview first impression | Immediate purpose, patient status, actual chart + ranked queue, clear assessment/coverage context; all coherent above fold at 1440×900 |
| P0 | Monitoring timeline and live | Legible synchronized charts, usable zoom/selection, smooth waveforms, distinct event/episode lanes and no fabricated gap bridging |
| P0 | M1 → D2 → source | Selecting episode changes chart/scope; computed answer and evidence source are consistent and navigable |
| P0 | D1 and D3 | Note-span highlighting/publish changes timeline; independent handoff with working review/print and citation resolution |
| P0 | Recovery and assessments | Before/after state actually changes dependent evidence; reference construction and comparison visible |
| P1 | Technical and research details | Reused inspector, compact accurate study results and provenance; no extra primary page |

P0 is the complete agreed functional scope, not permission to omit any core workflow. P1 is a lightweight supporting presentation enhancement. Review screenshots at 1440×900 and 1366×768, plus 1920×1080 if convenient; check no clipping, overlapping labels or unreadable axes. Verify keyboard/focus, narrow desktop layout, actual selection/filter/close behaviors, recovery propagation, save/refresh/reset and offline local operation. Target smooth interaction on presenter laptop; no claim of measured performance until tested. Use one reusable component family, shared chart wrappers and scoped state. Choose quality of actual interaction over number of visual variants.

**Codex economy:** Stage 4 should merge Stage 1 behavior, this selected design system/layout and Stage 3 fixtures into one authoritative concise brief. Do not ask Codex to research visual identity, design several themes, clone old repo, install unnecessary packages, create separate pages per bucket, or implement backend substitutes beyond observable state. Presenter handles repo creation, copying fixtures/specs, startup and screenshot capture when convenient. Two or three substantial implementation passes total plus targeted fixes; no cascading substage plan. Visual quality and functional coherence are both non-negotiable; use existing UI primitives rather than writing a full component library.

## 9. Sources and design rationale

**Project sources:** Blueprint v1.9 §§3–7 (physiology, recording, intelligence and evidence meanings); §8.1 (clinician workspace); §9.2 (interfaces); §10 (integrated workflow); §11 (experimental results). Stage 1 §§1–5 (scope, destinations, interactions and acceptance). Visual identity, dimensions, component selections, hierarchy and the compact research-basis panel are design decisions introduced here, not pre-existing blueprint requirements. Stage 3 must supply exact shared case data. The following external sources inform design patterns and accessibility, not claims that this product has been clinically validated:

- [Supporting clinical reasoning through visual summarization and presentation of patient data: a systematic review (2025)](https://pubmed.ncbi.nlm.nih.gov/40581801/) — snapshot and timeline approaches serve complementary clinical review tasks.
- [Visualization of Patient-Generated Health Data: A Scoping Review of Dashboard Designs (2023)](https://pubmed.ncbi.nlm.nih.gov/37704021/) — clinician-oriented presentation of longitudinal patient data; interactive exploration is relevant to the workspace.
- [Design Practices for Data Dashboards in Health Care: Scoping Review (2026)](https://www.jmir.org/2026/1/e77361/) — user-centered design, information quality and usable presentation.
- [W3C WCAG 2.2](https://www.w3.org/TR/WCAG22/) and [Non-text contrast guidance](https://www.w3.org/WAI/WCAG22/Understanding/non-text-contrast.html) — contrast, visible focus and non-color-only communication.
- [Apache ECharts axis handbook](https://echarts.apache.org/handbook/en/concepts/axis/), [event/action handbook](https://echarts.apache.org/handbook/en/concepts/event/) and [options reference](https://echarts.apache.org/en/option.html) — zoom, cursor and chart interaction implementation affordances.
- [uPlot demos](https://leeoniya.github.io/uPlot/demos/index.html) — streaming and synchronized cursor behavior.
- [shadcn/ui Vite integration](https://ui.shadcn.com/docs/installation/vite) — practical component foundation, not a prescribed generic dashboard template.

**Next:** Stage 3 — construct the single longitudinal patient course, exact physiological fixtures, supported intelligence responses, clinical sources, assessment slots and deterministic revision sequence. No Codex invocation yet.
