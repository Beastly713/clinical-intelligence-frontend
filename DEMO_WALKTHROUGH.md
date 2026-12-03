# Demo and acceptance contract

## Presenter setup and choreography (8–12 minutes)

Say once: “This is the interactive clinician workflow for our final architecture, using a fictional longitudinal patient course and prepared service responses. The component experiments are separate.” Avoid repeated labels or explaining implementation internals; focus on clinician value and actual research. Start in a fresh opening state, browser 1440×900 or 1366×768, local production preview or dev server. The app opens fully populated, no login or scenario selector.

Use presenter panel (Alt+Shift+D, not a primary clinician control) for reset, controlled virtual time advance, accelerated assessment and indexed recovery / archive-only transition. Do not reset during demo. Current live time separate from historical review. Keep historical default fixed. The main clock moves while viewing history; if rehearsal spent time, use presenter reset before opening, not during live demo. A05 replay uses canonical intervals if cursor passed start.

| Time | Action | What must happen |
|---|---|---|
| 0:00–1:00 | Overview | Last completed Day3, current metrics, trend, six learned groups, A04 −12 bpm, coverage; click meaningful row and return |
| 1:00–2:00 | Monitoring Live; pause/resume; Timeline zoom `[2995,3015)` | Moving synchronized signals, paused display not acquisition, timeline aligned at Dec2 09:55–10:15, PPG/EDA gap at 10:05–10:07, ECG remains. Select 20s raw segment |
| 2:00–3:00 | Assessments A01, A04, A03 | HR88→76, classifier mean separate, A03 2/5 paired invalid classifier despite valid HR; constituent table and sources |
| 3:00–4:15 | M1 sort cumulative then peak; select first REC `[3002,3005)`; rule `[3000,3052)` | 3 min 4.8 peak2.1 vs isolated 09:00 peak3.4. Input vector table + PPG gate. HR95 any vs low removes walking [3048,3050); 100/low none. Independently visible lanes |
| 4:15–5:15 | Import DOC15 from `src/fixtures/DOC15_nursing_addendum.txt`, select first span, correct 09:58 to 09:57–09:59, accept all/publish | Highlight original; uncertain event band, observed 10:08 sign, exact symptom report and completed administration deduped. M1 unchanged. Click timeline |
| 5:15–6:45 | D2 Q04, Q05, Q07/Q08; Q09 Save | Q04 HR median92 vs88 +4, EDA7 vs4.2 +2.8 passive. Q05 4 groups/13 min. Q07 exact 12 min, Q08 bounds/certain 13 min. Save Q09 360/480 wrist. Source link/back |
| 6:45–8:15 | Recording & evidence, hero `[3002,3010)`; presenter Recover originals | 120 originals restored; L4 & source lineage; 480/480; 6→8 eligible, split 4.8/3.5 → merged 12.6; rank and charts update. Q09 saved still 360/480, fresh 480/480; true gap persists. Optional archive-only +120s verified, same groups |
| 8:15–9:30 | Handoff Day3 generate, click claim source, edit, save, approve, print | Independently selected all relevant physiology/clinical events, 5 learned groups/16 min; appropriate source attribution. Export fictional case/version. Edits/new generation invalidate current approval only |
| 9:30–10:30 | Optional A05 accelerated assessment & select R02; or research basis | Complete supported five-minute seated recording (after acclim), HR75; prospective new reference only. Research shows scoped, actual component-level experiments |

Do not force all 10 questions in primary presentation. Optional technical drilldowns: PPG quality at `[3200,3204)`, two clock maps and receipt progression, distinct archive-only custody, true gap `[187220,187230)` seconds, A03 limited, saved revision, unsupported question, different handoff scope. Mentor can freely navigate; no brittle hardcoded click order.

## Pass 2 acceptance (manual and automated)

1. `npm run verify:engine`, `npm run verify:fixtures`, `npm run check`, `npm run build` successful. Check browser console, no external requests after local install, no errors. Do not change oracle to fit implementation. Small Playwright smoke tests on key transitions only, use role/test IDs and stable data, no visual snapshots full suite. If browser unavailable, presenter performs manual steps and note test status.
2. Open `/overview`, inspect at 1440×900/1366×768/1920×1080, screenshot actual application. Verify reference-aligned design, readable text/axes, no horizontal overflow, sidebar stable, no clipped primary actions. Check all six routes, back, keyboard/focus/Escape. No inert controls or filler placeholders.
3. Verify timeline scope change and zoom not confused; source gap not filled; clinical event range vs exact, same HR trace through wrist outage. Live changes while historical view open; freeze display but not clock; tail boundary and partial minutes honored.
4. Verify exact fixture anchors above, each sort (peak/duration/recent/cumulative) and thresholds. Separate epochs and group count; compare A03, A04; A05 incomplete doesn't publish. New ref never changes pre-selection scores. All links resolve valid evidence.
5. DOC15 import twice, no duplicate occurrence; accept/correct/publish; reject candidate stays unpublished. Unknown note requires manual entry, add a manual supported structured record; check D2/D3 see it. Exact source spans and statuses remain. Unsupported question returns limitation. D2 all four families + all ten recipes, correct scope, actual numerical evidence and saved snapshot after recovery.
6. Recovery 360/480→480/480, two groups→one 12.6, true gap remains, archive-only no physiology change, current and saved different. Repeated recovery idempotent, state remains on page and refresh. Reset clears local demo mutations and snapshots.
7. D3 generated independently even if no D2 performed; alternate scope changes selected evidence, include non-learned events. Verify citations, editing/approve current revision, new draft unapproved, prior version remains. Print preview readable and fictional case identified. Test reload and reset.

## Exact canonical evidence checkpoints

S0 opening cursor 4320; S1 note published; S2 originals recovered; S3 separate archive verified; S4 A05 completed cursor 4330; S5 R02 selected effective 4330 then advance cursor 4345. Real actions may occur in other order; do not jump to checkpoints or backdate. `verification/expected.json` holds all numerical oracles. Engine tests executed before frontend; actual UI tests must be run in implementation passes. Scope and test counts reflect fixture integrity, not clinical validation.
