# Stage 1 — Clinician Workspace: Functional Scope

**Purpose:** A high-fidelity, self-contained interactive demonstration of the AUD/SUD Objective Monitoring and Clinical Intelligence System, based on Final Integrated Blueprint v1.9 (3 December 2026). This specifies what the clinician can see and do, and how actions affect the rest of the application. It is not a production implementation plan or a visual design specification.

## 1. Product boundary and delivery constraints

- Fresh standalone browser application; no dependency on either branch of `objective-monitoring-backend`.
- Clinician-only, desktop-first workspace. One rich fictional supervised withdrawal monitoring course spanning approximately three days; multiple historical assessments plus a live tail. Exact scenario and fixtures belong to Stage 3.
- Local generated waveforms, prepared signal features, model scores and language-service outputs replace external services. Real UI interactions, shared state, evidence retrieval, simple calculations, episode grouping, ranking and revisions connect the entire workflow.
- Premium clinical product presentation is the main objective. Disclose once to mentors that the walkthrough uses fictional data and local service representations; do not repeat implementation-status banners throughout the workspace or imply production/clinical validation. Exports circulated independently should retain fictional-case identification.
- No backend, device flashing, model training, external API calls, cloud, authentication system, patient companion, infrastructure deployment or real clinical decision automation. No emergency alerting, risk scoring or treatment recommendations.
- All core flows below are part of one delivery, not separate development phases. Stages 2–4 refine this scope without expanding it. Stage 5 should use a small number of substantial Codex implementation passes, not one task per view. Manual repository initialization, file copying and launch/rehearsal are done by the presenter where straightforward.

## 2. Information architecture

Six primary destinations, with one common patient/course context. The existing product capabilities are organized by clinician tasks, not by seven research buckets.

| Destination | Primary purpose | Key entry/exit points |
|---|---|---|
| Overview | Understand current status and the course at a glance | Open episode, assessment, clinical event or recording issue |
| Monitoring | Live waveforms and historical timeline, with episode queue | Select any interval, feature, event or episode; open investigation |
| Assessments | Establish and compare named personal references | Start assessment, inspect reference evidence, compare history |
| Clinical records | Source documents, patient reports and reviewed clinical assertions | Enter/import a record; open linked timeline event |
| Handoff | Generate, inspect, edit and approve a longitudinal review | Select period/focus; inspect any supporting source |
| Recording & evidence | Inspect chest/wrist acquisition, synchronization, custody, quality and recovery | Open affected interval, source lineage or revision history |

**Shared application shell:** persistent sidebar; patient/course identity and day; selected review period with useful presets and custom range; live connection/recording state and evidence revision; contextual investigation drawer and reusable evidence inspector. A navigation action carries the relevant selection, time range and patient context. Closing a drawer returns to the same selection. Current live time is distinct from historical review time; browsing history must not stop live recording. A patient-list/authentication experience is not necessary for this single-case presentation.

**No separate M1, D1, D2 or D3 product silos.** M1 lives in Overview and Monitoring; D1 in Clinical records; D2 is accessible wherever the clinician selects evidence; D3 is Handoff. Technical information lives in Recording & evidence and in contextual detail drawers, not on the main clinical canvas.

## 3. Functional destinations

### 3.1 Overview — clinical landing page

Show current accepted ECG HR, PPG pulse rate, EDA conductance, local skin temperature and movement context with units, recent trend, time and quality. Missing/limited observations have explicit states, never a fabricated zero. Display metric-specific recording availability, current M1-eligible coverage, recent matched assessment changes, prioritized learned episodes and recent clinical events. A compact longitudinal trend anchors the selected review period. Device and recording exceptions are compact and expandable rather than overwhelming the main view.

Interactions:
- Changing period updates trends, coverage, episode ordering and relevant events together; current measurements retain their actual timestamp.
- Selecting a metric opens its corresponding historical trace or live view. Selecting an episode focuses the timeline on its interval. Selecting an assessment opens the comparison; selecting a clinical event opens its record/source.
- An investigation entry uses the current period as its effective scope. A handoff entry carries that period to Handoff.

### 3.2 Monitoring — core visual workspace

**Live tab:** simultaneously scrolling chest ECG, wrist multichannel PPG, DC EDA, chest/wrist IMU and local skin temperature; ambient temperature/humidity available as context. Display current derived measurements, signal quality, source connectivity, sample age and relevant channel identity. Use a short rolling waveform viewport with synchronized time and inspection. Pause/resume the display (not acquisition); return to live. Raw sensor view exposes the selected channel, units and support rather than treating pulse and heart rate as equivalent. No SpO2 or core-temperature feature is implied by this architecture.

**Timeline tab:** multi-day navigator, synchronized stacked trends for ECG HR, PPG pulse rate, conductance, movement (per node), skin temperature; supported HRV and environmental/oscillatory-motion details on inspection. A common time axis contains distinct lanes/overlays for:

- Named reference and assessment intervals.
- Learned M1 episodes and clinician-configured deterministic feature findings.
- Documentary clinical events, with uncertain occurrence times represented as ranges.
- Missing acquisition, pending delivery, recovered recordings and feature/model exclusion states.

Working controls: period selection; zoom/pan and time brush; common crosshair; modality/overlay visibility; event and episode selection; raw waveform drill-down over a short selected segment; linked evidence inspector; mark a selected interval for review; open investigation. Preserve gaps in plots; no interpolation across unavailable recordings. Keep long-period trend views separate from high-frequency waveform views.

**M1 review queue:** accessible on Overview and beside the timeline. Display interval, qualifying duration, rank, movement and coverage context, linked clinical events and review state. Detail includes cumulative/peak/mean model margin, eligible minutes, actual modality support, reference/model version, input vector and source links. Sort by cumulative margin (default), peak, duration or recency within compatible epochs. A selected item focuses the chart and offers investigation. Do not label the learned ranking as risk, urgency or withdrawal severity; deterministic findings and documentary events remain accessible independently of rank.

Include one editable, explicitly clinician-configured feature rule (e.g., ECG HR threshold plus optional movement constraint) to show that deterministic episodes and M1 episodes use the same interval grouping utility but different predicates. Rule thresholds are review filters, not clinical thresholds. Learned grouping uses contiguous eligible positive 60-second windows, zero allowed gap, compatible reference/model/configuration, and ranking by cumulative positive margin-minutes. Ineligible or missing windows split groups. An isolated eligible positive minute is retained. (Blueprint §6.1–6.2.)

### 3.3 Assessments — personalization

Show a chronological assessment list with procedure, documented condition, adherence, support, reference status and comparison eligibility. Provide a reference card for the general descriptive HR median and a separate classifier-specific HR/EDA mean reference, with constituent slots and qualification status on inspection.

A guided assessment dialog supports start, acclimatization, recording, interruption and completion; the real workflow represents five minutes seated acclimatization plus five minutes recording. For presentation, allow an accelerated clock or replay a completed assessment using a presenter-only control outside the clinician's ordinary workflow. Persist the actual scenario interval and adherence; incomplete sessions do not silently become valid references. Calculate reference summaries from eligible prepared observations (classifier needs at least 3 of 5 paired-qualified minute slots). Show resulting values, coverage and source evidence; authorized selection of a new reference creates a new epoch. Historical observations keep their original reference; prepared score records are available for the supported reference epochs, otherwise M1 is explicitly unavailable.

Compare a follow-up seated assessment to the selected compatible named reference and show absolute difference in physical units; passive observation comparison is distinctly labeled with its condition. Include an example where descriptive HR is available but classifier reference is not, or where passive measurements are accepted but not matched. Assessment completion updates the overview and timeline immediately.

### 3.4 Clinical records — documentation and D1

A searchable/filterable list of notes, structured assessment/medication/intervention records and attributed patient reports. Distinguish occurrence time from documentation time, reported from observed, and medication ordered/held/administered/reported use. Preserve uncertainty and original wording.

Working flow: select a supplied fictional note file (and support paste/text entry); show processing; render prepared extraction for recognized source documents in a side-by-side original note and assertion review. Select assertion to highlight its exact source text; edit concept/time/status or accept/reject; publish accepted/reviewed assertions into the shared timeline. Structural source match, semantic support and clinician review are separate. Unknown documents may be entered/reviewed manually; do not invent automatic extractions for arbitrary uploads. Provide a structured record form with actual state changes and a small supported CSV/FHIR JSON fixture import if used in the walkthrough, not a generalized interoperability engine. Reimport of an identical source should not duplicate occurrences. Corrected records retain prior versions.

Clicking a timeline event, D2 citation or handoff reference opens the same source viewer. Patient reports appear here as attributed incoming records, not a new patient-facing application.

### 3.5 Contextual investigation — D2

A reusable drawer/panel available from any selected episode, time range, metric, reference or clinical event, with scope visible and editable. Provide natural-language input, sensible context-specific suggested questions and a concise processing state. A supported local intent/parameter router selects typed evidence operations and templates; results calculate from the same current records rather than independent hardcoded answers. Unsupported requests receive a scoped limitation or suggested supported investigation.

Cover all four families with at least one fully working route each:

| Family | Example | Result and interaction |
|---|---|---|
| Q1 — observation/coverage | What ECG HR was recorded during this interval? | Accepted values, requested/eligible support, aggregate and gaps; click sources |
| Q2 — reference | How did the follow-up seated HR differ from the initial assessment? | Target/reference values, signed difference, comparison type, support and reference sources |
| Q3 — episodes/recurrence | Were similar qualifying episodes present yesterday? | Same-rule compatible episodes, intervals, duration/coverage and links to timeline; also support named deterministic rule |
| Q4 — clinical chronology | What changes were recorded between symptom onset and completed administration? | Resolved clinical anchors, chronology, physiology/context aggregates and evidence; uncertain anchors yield qualified or partial findings |

Answer layout: readable finding, compact computed facts, relevant mini-chart/table when useful, limitations and clickable evidence. Expose scope, executed operations and evidence revision in an expandable detail area, not raw agent internals by default. Provide saved investigations bound to their original revision; a new investigation uses the current revision and may differ. Never treat temporal association as causation or convert orders into completed actions.

### 3.6 Handoff — D3

Select review period and clinical focus, then generate from an independent evidence selector over the shared records, without requiring D2 or M1-positive intervals. Display an organized draft with monitoring coverage, physiological changes and context, matched assessments, learned and deterministic episodes, clinical chronology/interventions, uncertainty and evidence references. Provide access to structured facts and the inclusion/coverage manifest; clicking a claim citation resolves its as-used source.

Working actions: generate, edit, save draft, approve specific revision, print/export. Changing the evidence or editing an approved draft requires a new review; prior artifacts remain inspectable. Use prepared composition templates and actual selected evidence. Do not claim an independent clinical verification has occurred merely because a local draft was generated.

### 3.7 Recording & evidence — upstream operation and recovery

This is an integrated secondary workspace for demonstrating Buckets 1–4 and downstream lineage. Show two node cards (chest, wrist), their streams and source recording state, Android gateway, native clock epochs and map uncertainty, per-source coverage and a compact block-custody progression L0 radio received → L1 validated → L2 phone durable → L3 server accepted → L4 archive verified. Show receipt history separately from current retrievability, and source inventory vs processing access vs verified archive coverage; do not equate HTTP success with L3/L4. Keep block IDs/digests, native ticks, mapped timestamps, sample support, method/calibration and revisions available in detail, not raw infrastructure logs by default.

A controlled scenario delivers delayed original wrist records after connectivity is restored. The normal application shows disconnection, retained source blocks, indexed recovery, archive verification and affected evidence changes; a separate presenter-only clock/recovery trigger makes the sequence repeatable. There is no clinician-facing button pretending to operate production repair infrastructure. Existing genuine acquisition gaps remain gaps. A source record recovered for archive custody only does not change physiology if processing input was already accessible.

At least one recovered interval must genuinely update shared availability, restore prepared feature and score records where admitted, recompute M1 grouping/ranking, and refresh Overview/Monitoring. A previously saved D2 answer remains on its original revision; newly requested D2/D3 consume the revised evidence. Show a before/after revision detail and the affected time span. Include quality inspection distinguishing availability, signal/event validity, feature acceptance and reference/model applicability. PPG quality may block M1 while accepted ECG remains visible.

## 4. Shared interaction contract

Every screen reads a single patient-scoped, time-aware evidence state. Shared IDs link recording blocks, features, references, scores, episodes, clinical assertions and artifacts. Generated stream events append to a common clock; historical review uses the same data. Mutations (assessment completion, D1 review, recovery, reference selection, approval) publish one coherent state change. Current projections use latest applicable revisions; saved artifacts resolve as-used revisions. Store changes locally for navigation/refresh; provide a reliable presenter reset outside the ordinary clinician flow.

Reuse one timeline, one evidence inspector, one episode queue and one contextual investigation panel. Derive summary counts, coverage, comparisons and ranks from records. Do not create independent per-page datasets or inert controls. Distinguish actual support from nominal interval/window coverage; use interval unions for duration and explicit denominators. Display unavailable reasons without substituting zero. Use natural clinical labels at overview level; technical identifiers and detailed quality/model semantics belong in progressive disclosure.

## 5. End-to-end demonstration acceptance

The following single walkthrough is the integration test, not a list of additional implementation phases. Each step should work without restarting the app.

1. Open a populated monitoring course; watch live chest/wrist signals and inspect current quality. Switch to history and navigate a shared time range while acquisition continues.
2. Inspect/complete a guided assessment and its distinct reference projections; compare follow-up HR. See corresponding changes in Overview and the timeline.
3. Open the M1 queue, change sort, select an episode and inspect its input/context/source evidence. Apply the deterministic HR rule and compare the independently selectable intervals.
4. Ingest the supplied clinical note, inspect its source spans, review/edit assertions and see the published events on the same timeline.
5. Investigate the selected episode through D2; demonstrate reference comparison, recurrence and a clinical-anchor query. Open a citation and save the answer.
6. Show delayed wrist records and custody recovery. Observe restored signal/feature support, eligible score windows, merged or revised episode groups and rank; an acquisition gap remains. Reopen saved investigation and run a fresh one to demonstrate revision distinction.
7. Generate a period-specific D3 handoff containing both prioritized and independent evidence; inspect a citation, edit, approve and export. Verify updated data yields a new draft rather than inheriting approval.

Before presentation: test all seven steps, alternate sort/period selection, unsupported question, no-data state and refresh/reset. Confirm local operation without internet and usable desktop layout. Every visible primary action must work; remove decorative actions that cannot be exercised. Prefer a polished, coherent single-case workflow to extra shallow screens.

## 6. Source basis and deliberate design choices

**Functional authority:** Final Integrated Blueprint v1.9, §§3–7 (upstream and evidence semantics), §8.1 (clinician functions), §9.2 (logical application boundaries), §10 (integrated workflow). No earlier prototype semantics override it. Six destinations, shared drawers, compact status views, single fictional case, local service substitution and presenter-only time/recovery controls are demonstration design choices, not production architecture requirements. Clinical visualization literature informs the layout principle, not clinical validation of this application:

- [Supporting clinical reasoning through visual summarization and presentation of patient data: a systematic review (2025)](https://pubmed.ncbi.nlm.nih.gov/40581801/) — snapshot and timeline views address complementary clinical reasoning needs.
- [Visualization of Patient-Generated Health Data: A Scoping Review of Dashboard Designs (2023)](https://pubmed.ncbi.nlm.nih.gov/37704021/) — supports longitudinal display, combined data types and interactive/actionable presentation.
- [Design Practices for Data Dashboards in Health Care: Scoping Review (2026)](https://www.jmir.org/2026/1/e77361/) — informs information quality, presentation, usability and accessibility priorities.

**Next handoff:** Stage 2 specifies visual identity and layout; Stage 3 specifies the coherent patient scenario and exact fixtures; Stage 4 consolidates them into a concise Codex-ready implementation brief with a bounded delivery plan. No Codex invocation is required for Stage 1.
