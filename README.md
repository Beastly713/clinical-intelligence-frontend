# Stage 4 — implementation-ready development package

This is the final preparation package, **not the completed React frontend**. Stage 1–3 requirements and datasets are preserved, and the browser-side evidence engine is supplied and tested. Codex's job is now UI implementation and integration, not research or data creation. Two substantial passes, not a rabbit hole of stages.

## Manual setup (presenter — not Codex)

1. Extract this ZIP into a new empty directory, e.g. `~/clinical-intelligence-frontend`. The archive contains the project files directly (no need to create Vite via create-vite). Open that folder in VS Code. Do not clone old objective-monitoring-backend. Keep original ZIP unchanged as backup.
2. Open terminal in project root. Node 22.12+ recommended/required by starter; check `node -v`, `npm -v`. Run:

```bash
git init
npm install
npm run verify:engine
npm run verify:fixtures
# optional: if browser automation is needed and chromium not installed
npx playwright install chromium
```

`verify:fixtures` requires Python 3; `verify:engine` uses only Node and bundled files, and can run even before npm install. If package resolution fails, fix the actual package version/install problem; don't use `--force` blindly. Commit the installed lockfile with the project. Dependencies were selected to avoid package churn, but npm install was not performed in package preparation. Starter contains Vite entry pointing to `src/main.tsx` that Codex must create; do not try to run the UI until pass 1 builds it.

3. (Optional) `git add . && git commit -m "Stage 4 implementation-ready baseline"` after install; start Codex with the first prompt in `CODEX_PROMPTS.md`. It should read only the compact spec + engine guide + references/walkthrough, not full original documents/data. No need to paste 200KB of docs.
4. After pass 1, manually launch:

```bash
npm run dev
# open http://127.0.0.1:5173
```

Take actual screenshots of Overview, Monitoring, and any area that is visually weak. Use VS Code/browser capture or OS screenshot. Bring them to ChatGPT for concise critique, then use prompt 2 with specific fixes. Avoid repeating broad redesign instructions. Use `npm run build` and `npm run preview` at http://127.0.0.1:4173 if using production preview on presentation day. Rehearse the walkthrough in `DEMO_WALKTHROUGH.md`. Reset immediately before presentation. Local app does not need internet after install; do not enter real patient data.

## Contents

- `AGENTS.md`: Codex constraints automatically discoverable; no repeated planning.
- `IMPLEMENTATION_SPEC.md`: consolidated six-workspace build authority; detailed visual + functional acceptance.
- `ENGINE_GUIDE.md`: integration API and state/evidence contract, exact scenarios and usage.
- `CODEX_PROMPTS.md`: two copyable prompts.
- `DEMO_WALKTHROUGH.md`: sequence, exact expected values and acceptance checks.
- `design-references/overview.png`, `monitoring.png`: custom 1440×900 rendered visual direction, actual Stage 3 fixture data, static reference only (not implemented UI).
- `src/fixtures/`: unmodified Stage3 scenario/observations/note; `src/engine/`: tested browser-safe evidence operations, supplied waveform generator and artifact revision helpers. `src/data.ts`, design tokens, dependency manifest, config and index are supplied.
- `verification/`: expected numerical oracle, engine tests, Stage3 checks (paths adapted), verification log. Do not import oracle into UI.
- `reference-docs/`: original Blueprint v1.9, Stages 1–3 and original Stage3 prompt/generator. Original generator is archival; don't execute in project root or regenerate data for implementation.

## What is prebuilt vs Codex responsibility

Prebuilt: canonical 4,365 rows, 15 docs and 32 assertions; all source data, waveform generation, time/scope and coverage calculations, measurement masking, assessment references, M1 inputs/groups/rank, deterministic rule, source lookup, note recognition/correction and publication, clinical occurrence deduplication, D2 ten bounded recipes and narratives, independent D3 selection and claim templates, evidence transitions, snapshots and artifact version helpers. Actual computations checked against six Stage3 checkpoints plus additional interactive edge cases. UI-facing state binding, components, chart wrappers, navigation, forms, accessibility, print layout, persistence and final browser checks remain Codex work. Engine is intentionally bounded to this case; no actual backend/LLM/DSP/deployed model. Static reference images are not proof of implementation. Presenter disclosure once and standalone fictional-case exports preserve scientific credibility.

## Selected technical decisions and rationale

Stage4 retains the established React/Vite/TypeScript/ECharts/uPlot/Zustand/Tailwind direction. Radix-backed shadcn-style component primitives rather than CLI scaffolding; use native controls where sufficient. Starter package versions are compatible ranges selected for a local Node22 environment; resolve/lock locally. No additional Figma, API docs, research or new dataset. Vite's Node requirements: https://vite.dev/guide/ ; ECharts axis/events: https://echarts.apache.org/handbook/en/concepts/axis/ and https://echarts.apache.org/handbook/en/concepts/event/ ; uPlot columnar data and setData: https://github.com/leeoniya/uPlot/blob/master/docs/README.md . Original design/clinical literature links remain in stages. No claims of package-install, production or UI test completion until actual implementation. Numerical checks are fixture integrity only.
