/**
 * Wave 3 - File 68
 * Acceptance Suite.
 * Deterministic full-catalog acceptance for all
 * 88 image tools with artifact verification.
 */
import { IMAGE_CATALOG, getImageTool } from "./55-contract.mjs";
import { prepareAcceptance } from "./66-acceptance-prep.mjs";
export const ACCEPTANCE_VERSION = "3.4.0";
export class ImageAcceptanceError extends Error {
  constructor(code, message, details = {}) {
    super(message);
    this.name = "ImageAcceptanceError";
    this.code = code;
    this.details = details;
  }
}
function fail(code, message, details) {
  throw new ImageAcceptanceError(code, message, details);
}
function freeze(value) {
  if (!value || typeof value !== "object") return value;
  for (const child of Object.values(value)) freeze(child);
  return Object.freeze(value);
}
function cancelled(signal) {
  if (signal?.aborted) fail("IMAGE_ACCEPTANCE_CANCELLED", "Acceptance was cancelled.");
}
const EVIDENCE = new WeakMap();
export const IMAGE_ACCEPTANCE_IDS = Object.freeze(
  IMAGE_CATALOG.map(tool => tool.id)
);
export function createAcceptanceFixture(toolId) {
  const tool = getImageTool(toolId);
  const width = 64; const height = 48;
  const data = new Uint8ClampedArray(width * height * 4);
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      const index = (y * width + x) * 4;
      data[index] = Math.round(x / (width - 1) * 255);
      data[index + 1] = Math.round(y / (height - 1) * 255);
      data[index + 2] = 128;
      data[index + 3] = 255;
    }
  }
  return freeze({
    toolId: tool.id,
    sources: [{
      name: "acceptance-fixture.png",
      type: "image/png",
      width, height, data
    }],
    options: {}
  });
}
async function sha256Hex(blob) {
  const digest = await crypto.subtle.digest("SHA-256", await blob.arrayBuffer());
  return Array.from(new Uint8Array(digest))
    .map(byte => byte.toString(16).padStart(2, "0")).join("");
}
async function verifyArtifacts(artifacts) {
  if (!Array.isArray(artifacts) || artifacts.length === 0) {
    fail("IMAGE_ACCEPTANCE_NO_ARTIFACTS", "Acceptance produced no artifacts.");
  }
  const inspected = [];
  for (const artifact of artifacts) {
    const blob = artifact?.blob instanceof Blob ? artifact.blob
      : artifact?.data ? new Blob([artifact.data], { type: artifact.type })
      : null;
    if (!blob || blob.size === 0) {
      fail("IMAGE_ACCEPTANCE_EMPTY_ARTIFACT", "Acceptance produced an empty artifact.");
    }
    inspected.push({
      name: artifact.name || "artifact",
      type: artifact.type || blob.type,
      bytes: blob.size,
      sha256: await sha256Hex(blob)
    });
  }
  return inspected;
}
export async function runAcceptance({ system, execute, signal } = {}) {
  cancelled(signal);
  if (IMAGE_ACCEPTANCE_IDS.length !== 88) {
    fail("IMAGE_CATALOG_INVALID", "Acceptance requires exactly 88 tools.");
  }
  const run = execute || (system && system.execute);
  if (typeof run !== "function") {
    fail("IMAGE_ACCEPTANCE_EXECUTOR_REQUIRED", "An acceptance executor is required.");
  }
  if (system && typeof system.prepare === "function") {
    await system.prepare(signal);
  } else {
    await prepareAcceptance({ catalog: IMAGE_CATALOG, signal });
  }
  const started = performance.now();
  const results = [];
  for (const toolId of IMAGE_ACCEPTANCE_IDS) {
    cancelled(signal);
    const caseStarted = performance.now();
    try {
      const fixture = createAcceptanceFixture(toolId);
      const result = await run({
        toolId, sources: fixture.sources, options: fixture.options
      }, { signal });
      const artifacts = Array.isArray(result) ? result : result?.artifacts || [];
      const inspected = await verifyArtifacts(artifacts);
      results.push({
        toolId, status: "passed", artifacts: inspected,
        durationMs: Math.max(0, Math.round(performance.now() - caseStarted))
      });
    } catch (error) {
      if (signal?.aborted) throw error;
      results.push({
        toolId, status: "failed", artifacts: [],
        failureCode: String(error?.code || "IMAGE_ACCEPTANCE_CASE_FAILED"),
        durationMs: Math.max(0, Math.round(performance.now() - caseStarted))
      });
    }
  }
  const passed = results.filter(result => result.status === "passed").length;
  const report = freeze({
    version: ACCEPTANCE_VERSION,
    catalogCount: 88, total: 88, passed, failed: 88 - passed,
    durationMs: Math.max(0, Math.round(performance.now() - started)),
    results
  });
  EVIDENCE.set(report, true);
  return report;
}
export function assertAcceptanceEvidence(report) {
  if (!report || EVIDENCE.get(report) !== true) {
    fail("UNTRUSTED_ACCEPTANCE_EVIDENCE", "Acceptance evidence is not trusted.");
  }
  if (report.catalogCount !== 88 || report.passed !== 88 || report.failed !== 0) {
    fail("IMAGE_ACCEPTANCE_INCOMPLETE", "Image acceptance is incomplete.");
  }
  return freeze({ version: report.version, catalogCount: 88, passed: 88, failed: 0 });
}
