# Use only these two substantial Codex prompts

Use one Codex thread in fresh VS Code repository if context remains useful. If quota or compaction forces new thread, use the second prompt and current repo state; no need to repeat original docs. Copy prompt 1 once after manual setup; don't issue separate prompts for each page. Prompt 2 only after first build and actual screenshots. If one targeted blocker remains, request a narrowly scoped fix.

## Pass 1 — complete integrated application

```text
Implement the entire clinician-facing frontend now in this fresh repository. Read AGENTS.md, IMPLEMENTATION_SPEC.md, ENGINE_GUIDE.md and DEMO_WALKTHROUGH.md, and view design-references/overview.png and monitoring.png once. The compact spec is the build authority; reference-docs is targeted lookup only. Do not re-research, regenerate data, read full fixture JSON into context, rewrite the prepared evidence/waveform/artifact engine, add backend/ML/LLM services, or produce another plan. Dependencies/config/data/design tokens are already supplied; I handle manual setup/install and launch.

Build the complete React/TypeScript application with the six routes and shared persistent state, rich ECharts longitudinal charts and uPlot waveforms, reusable evidence inspector, contextual investigation panel, all note/assessment/recovery/episode/handoff interactions and presenter controls exactly as specified. The premium UI and clinical visualization are the main evaluation priority; follow visual references and precise layout/tokens, not a generic admin dashboard. All seven research buckets must be demonstrable through one connected patient course. Use engine outputs for every calculation and link; no per-page fake data, dead controls or repetitive demo banners. We disclose fictional data/prepared responses verbally and label standalone exports. Preserve gaps, reference policies, model eligibility, source action states, as-used snapshots and approval versions.

Work directly in files and complete all core workflows in this pass. Keep code compact and reusable; no unnecessary architecture or library changes. Run npm run check, npm run build, npm run verify:engine; run a focused browser smoke check if environment permits. Fix genuine blockers, don't expand scope. End with concise summary, actual tests run, any remaining specific issue and the exact command for me to launch. No additional planning phases.
```

## Pass 2 — visual refinement, functional integration and rehearsal readiness

```text
Refine and validate the existing application, not redesign it. Use the current repo and the two design reference PNGs; review actual screenshots at 1440x900 and 1366x768 (I can supply screenshots if browser unavailable). Read DEMO_WALKTHROUGH.md as the acceptance sequence; targeted lookups in IMPLEMENTATION_SPEC.md and ENGINE_GUIDE.md only if needed. Prioritize first-screen visual impact, chart readability/alignment, interaction polish, source drilldown, D1/D2/D3, assessment and recording recovery. Verify all six pages, all ten D2 recipes and unsupported input, shared state and snapshot links, actual recovery merge 4.8/3.5 -> 12.6, archive-only invariance, true gaps, prospective reference epoch, handoff edit/approve/export, refresh/reset. Ensure no inert controls, wrong data, clipping, missing charts, broken routes or console errors. Fix only real UI/functional issues; don't replace working architecture, regenerate fixtures, add features or start another stage. Run build/check and engine tests plus focused browser smoke tests where possible; report exact test results and any manual check I need to perform. Deliver polished runnable frontend ready for the live demonstration.
```
