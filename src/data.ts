// JSON parsed from Vite raw imports to avoid huge inferred literal union types in tsc.
import scenarioText from './fixtures/scenario.json?raw';
import observationsText from './fixtures/observations.json?raw';
import { createEvidenceEngine, createWaveformReader } from './engine/index.mjs';
export const scenario = JSON.parse(scenarioText);
export const observations = JSON.parse(observationsText);
export const engine = createEvidenceEngine(scenario, observations);
export const waveform = createWaveformReader(observations, scenario);
