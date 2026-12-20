/**
 * Wave 3 - File 70
 * Public API.
 * Public entry point for the complete
 * 88-tool image system, Files 55-70.
 */
export * from "./55-contract.mjs";
export * from "./56-pipeline.mjs";
export * from "./57-sources.mjs";
export * from "./58-view.mjs";
export * from "./59-controller.mjs";
export * from "./60-runtime.mjs";
export * from "./61-styles.mjs";
export * from "./62-preview.mjs";
export * from "./63-engines.mjs";
export * from "./64-batch.mjs";
export * from "./65-export.mjs";
export * from "./66-acceptance-prep.mjs";
export * from "./67-integration.mjs";
export * from "./68-acceptance.mjs";
export * from "./69-release.mjs";
import { createImageSystem } from "./67-integration.mjs";
export const WAVE3_VERSION = "3.4.0";
export const WAVE3_MODULES = Object.freeze([
  "55-contract.mjs", "56-pipeline.mjs", "57-sources.mjs",
  "58-view.mjs", "59-controller.mjs", "60-runtime.mjs",
  "61-styles.mjs", "62-preview.mjs", "63-engines.mjs",
  "64-batch.mjs", "65-export.mjs", "66-acceptance-prep.mjs",
  "67-integration.mjs", "68-acceptance.mjs", "69-release.mjs",
  "70-index.mjs"
]);
export const WAVE3_FEATURES = Object.freeze({
  toolCount: 88,
  integration: true,
  batch: true,
  nativeExport: true,
  acceptance: true,
  releaseGate: true
});
export function createWave3(configuration = {}) {
  return createImageSystem(configuration);
}
export default createWave3;
