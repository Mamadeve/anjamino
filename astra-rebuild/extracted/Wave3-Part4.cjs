"use strict";
/*
 * Wave 3 - Image System
 * Part 4/4 - Files 67-70
 * Implementation version 3.4.0
 *
 * Standalone PDF and source builder.
 * Node.js 18+
 * No third-party documentation dependencies.
 */
const fs = require("node:fs");
const path = require("node:path");
const { spawnSync } = require("node:child_process");
const { createHash } = require("node:crypto");
const VERSION = "3.4.0";
const output = path.resolve("Wave3-Part4");
fs.mkdirSync(output, { recursive: true });
const modules = {};
/* ============================================================
   FILE 67 - INTEGRATION
   ============================================================ */
modules["67-integration.mjs"] = String.raw`
/**
 * Wave 3 - File 67
 * Application Integration.
 * Unified application integration and runtime lifecycle
 * for the 88-tool image catalog.
 */
import { IMAGE_CATALOG, getImageTool } from "./55-contract.mjs";
import { createImagePipeline } from "./56-pipeline.mjs";
import { createImageSources } from "./57-sources.mjs";
import { createImageView } from "./58-view.mjs";
import { createImageController } from "./59-controller.mjs";
import { createImageRuntime } from "./60-runtime.mjs";
import { installImageStyles, bindImageTheme } from "./61-styles.mjs";
import { createImagePreview } from "./62-preview.mjs";
import { createImageEngines } from "./63-engines.mjs";
import { createBatch } from "./64-batch.mjs";
import { createExportConsumer } from "./65-export.mjs";
import { prepareAcceptance } from "./66-acceptance-prep.mjs";
export const INTEGRATION_VERSION = "3.4.0";
export class ImageIntegrationError extends Error {
  constructor(code, message, details = {}) {
    super(message);
    this.name = "ImageIntegrationError";
    this.code = code;
    this.details = details;
  }
}
function fail(code, message, details) {
  throw new ImageIntegrationError(code, message, details);
}
function freeze(value) {
  if (!value || typeof value !== "object") return value;
  for (const child of Object.values(value)) freeze(child);
  return Object.freeze(value);
}
export function createImageSystem(configuration = {}) {
  const catalog = configuration.catalog || IMAGE_CATALOG;
  if (!Array.isArray(catalog) || catalog.length !== 88) {
    fail("IMAGE_CATALOG_INVALID", "The image catalog must contain 88 tools.", {
      count: Array.isArray(catalog) ? catalog.length : null
    });
  }
  const listeners = new Map();
  let host = null;
  let view = null;
  let preview = null;
  let controller = null;
  let stopTheme = null;
  let removeStyles = null;
  let destroyed = false;
  const abortControllers = new Set();
  const pipeline = configuration.pipeline || createImagePipeline(configuration);
  const sources = configuration.sources || createImageSources(configuration);
  const runtime = configuration.runtime || createImageRuntime({
    ...configuration, catalog, pipeline, sources
  });
  const engines = configuration.engines || createImageEngines(configuration);
  const exporter = configuration.exporter || createExportConsumer(configuration);
  if (runtime && typeof runtime.registerEngines === "function" && engines) {
    runtime.registerEngines(engines);
  }
  function emit(type, detail = {}) {
    const event = freeze({ type, ...detail });
    for (const listener of listeners.get(type) || []) {
      try { listener(event); } catch { /* observer isolation */ }
    }
    for (const listener of listeners.get("*") || []) {
      try { listener(event); } catch { /* observer isolation */ }
    }
  }
  function assertAlive() {
    if (destroyed) fail("IMAGE_SYSTEM_DESTROYED", "The image system was destroyed.");
  }
  function readiness() {
    const runtimeState = typeof runtime.readiness === "function"
      ? runtime.readiness() : null;
    return freeze({
      version: INTEGRATION_VERSION,
      catalogCount: catalog.length,
      runtime: runtimeState,
      mounted: Boolean(host),
      destroyed,
      ready: catalog.length === 88 && !destroyed
    });
  }
  async function mount(nextHost) {
    assertAlive();
    host = nextHost || null;
    if (host && typeof document !== "undefined") {
      const styles = installImageStyles(host);
      removeStyles = typeof styles === "function" ? styles : styles?.remove;
      stopTheme = bindImageTheme(host, configuration.theme || "system");
      preview = createImagePreview(configuration);
      controller = createImageController({
        ...configuration, catalog, runtime, sources, exporter, preview,
        execute: (request, context) => execute(request, context)
      });
      view = createImageView({
        ...configuration, catalog,
        onSelectTool: id => controller?.selectTool?.(id),
        onFiles: files => controller?.setSources?.(files),
        onExecute: () => controller?.execute?.(),
        onCancel: () => cancelAll(),
        onExport: mode => controller?.exportResults?.(mode)
      });
      if (typeof view.mount === "function") await view.mount(host);
      else if (view.element) host.append(view.element);
      if (preview && typeof preview.mount === "function" && view.previewHost) {
        await preview.mount(view.previewHost);
      }
      if (controller && typeof controller.mount === "function") {
        await controller.mount(host);
      }
    }
    emit("mounted", { readiness: readiness() });
    return system;
  }
  async function execute(request = {}, context = {}) {
    assertAlive();
    const tool = getImageTool(request.toolId);
    const controllerAbort = new AbortController();
    abortControllers.add(controllerAbort);
    const signal = context.signal || controllerAbort.signal;
    emit("job-started", { toolId: tool.id });
    try {
      const result = typeof runtime.execute === "function"
        ? await runtime.execute({ ...request, toolId: tool.id }, { ...context, signal })
        : await pipeline.run({ ...request, toolId: tool.id }, {
            ...context, signal,
            handler: engines[tool.id]
          });
      const artifacts = Array.isArray(result) ? result : result?.artifacts || [];
      emit("job-succeeded", { toolId: tool.id, artifactCount: artifacts.length });
      return freeze({
        status: "succeeded", toolId: tool.id, artifacts,
        batch: result?.batch || null
      });
    } catch (error) {
      emit("job-failed", {
        toolId: tool.id,
        code: String(error?.code || "IMAGE_JOB_FAILED")
      });
      throw error;
    } finally {
      abortControllers.delete(controllerAbort);
    }
  }
  async function executeBatch(jobs, options = {}, context = {}) {
    assertAlive();
    const batch = createBatch(jobs, {
      ...options,
      execute: (job, jobContext) => execute(job, { ...context, ...jobContext })
    });
    return typeof batch.run === "function" ? batch.run(context) : batch;
  }
  async function exportArtifacts(artifacts, options = {}, signal) {
    assertAlive();
    if (!exporter || typeof exporter.export !== "function") {
      fail("IMAGE_EXPORT_REQUIRED", "An image export consumer is required.");
    }
    return exporter.export(artifacts, options, signal);
  }
  async function prepare(signal) {
    assertAlive();
    return prepareAcceptance({ catalog, runtime, engines, signal });
  }
  function cancelAll() {
    for (const item of abortControllers) item.abort();
    if (runtime && typeof runtime.cancelAll === "function") runtime.cancelAll();
    emit("jobs-cancelled", { count: abortControllers.size });
  }
  function on(type, listener) {
    if (!listeners.has(type)) listeners.set(type, new Set());
    listeners.get(type).add(listener);
    return () => listeners.get(type)?.delete(listener);
  }
  async function destroy() {
    if (destroyed) return;
    cancelAll();
    destroyed = true;
    try { await controller?.destroy?.(); } catch { /* cleanup */ }
    try { await preview?.destroy?.(); } catch { /* cleanup */ }
    try { await view?.destroy?.(); } catch { /* cleanup */ }
    try { stopTheme?.(); } catch { /* cleanup */ }
    try { removeStyles?.(); } catch { /* cleanup */ }
    try { await runtime?.dispose?.(); } catch { /* cleanup */ }
    listeners.clear();
    host = null; view = null; preview = null; controller = null;
  }
  const system = Object.freeze({
    version: INTEGRATION_VERSION,
    catalog,
    runtime,
    pipeline,
    sources,
    engines,
    exporter,
    mount,
    destroy,
    execute,
    executeBatch,
    exportArtifacts,
    prepare,
    readiness,
    cancelAll,
    on,
    get controller() { return controller; },
    get preview() { return preview; },
    get view() { return view; }
  });
  return system;
}
`.trim();
/* ============================================================
   FILE 68 - ACCEPTANCE
   ============================================================ */
modules["68-acceptance.mjs"] = String.raw`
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
`.trim();
/* ============================================================
   FILE 69 - RELEASE
   ============================================================ */
modules["69-release.mjs"] = String.raw`
/**
 * Wave 3 - File 69
 * Release Gate.
 * Production authorization requires complete
 * 88-tool acceptance evidence and review references.
 */
import {
  ACCEPTANCE_VERSION,
  IMAGE_ACCEPTANCE_IDS,
  assertAcceptanceEvidence
} from "./68-acceptance.mjs";
export const RELEASE_VERSION = "3.4.0";
export class ImageReleaseError extends Error {
  constructor(code, message, details = {}) {
    super(message);
    this.name = "ImageReleaseError";
    this.code = code;
    this.details = details;
  }
}
function fail(code, message, details) {
  throw new ImageReleaseError(code, message, details);
}
function freeze(value) {
  if (!value || typeof value !== "object") return value;
  for (const child of Object.values(value)) freeze(child);
  return Object.freeze(value);
}
function safeReference(value, code) {
  const reference = String(value || "").trim();
  if (!/^[A-Za-z0-9_.:/-]{1,160}$/.test(reference)) {
    fail(code, "A valid review reference is required.");
  }
  return reference;
}
export function createRelease(options = {}) {
  if (!options.report) {
    fail("RELEASE_ACCEPTANCE_REQUIRED", "An acceptance report is required.");
  }
  const evidence = assertAcceptanceEvidence(options.report);
  const independentReference = safeReference(
    options.independentReference,
    "INDEPENDENT_REVIEW_REFERENCE_REQUIRED"
  );
  const manualReviewReference = safeReference(
    options.manualReviewReference,
    "MANUAL_REVIEW_REFERENCE_REQUIRED"
  );
  return freeze({
    releaseVersion: RELEASE_VERSION,
    acceptanceVersion: ACCEPTANCE_VERSION,
    catalogCount: 88,
    total: 88,
    passed: evidence.passed,
    failed: evidence.failed,
    acceptanceIds: IMAGE_ACCEPTANCE_IDS,
    independentReference,
    manualReviewReference,
    productionAuthorized: true
  });
}
export function assertRelease(manifest) {
  if (!manifest || manifest.releaseVersion !== RELEASE_VERSION ||
      manifest.acceptanceVersion !== ACCEPTANCE_VERSION ||
      manifest.catalogCount !== 88 || manifest.passed !== 88 ||
      manifest.failed !== 0 || manifest.productionAuthorized !== true ||
      !Array.isArray(manifest.acceptanceIds) ||
      manifest.acceptanceIds.length !== 88 ||
      !manifest.independentReference || !manifest.manualReviewReference) {
    fail("IMAGE_RELEASE_NOT_AUTHORIZED", "The image release is not authorized.");
  }
  const same = manifest.acceptanceIds.every(
    (id, index) => id === IMAGE_ACCEPTANCE_IDS[index]
  );
  if (!same) fail("IMAGE_RELEASE_REGISTER_MISMATCH", "The release register does not match acceptance.");
  return true;
}
`.trim();
/* ============================================================
   FILE 70 - INDEX
   ============================================================ */
modules["70-index.mjs"] = String.raw`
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
`.trim();
/* ============================================================
   SOURCE VERIFICATION
   ============================================================ */
const sourceEntries = Object.entries(modules).sort(([a],[b]) => a.localeCompare(b));
const expectedFiles = ["67-integration.mjs","68-acceptance.mjs","69-release.mjs","70-index.mjs"];
if (sourceEntries.length !== expectedFiles.length ||
    sourceEntries.some(([name], index) => name !== expectedFiles[index])) {
  throw new Error("Unexpected Wave 3 Part 4 source register.");
}
const requiredMarkers = {
  "67-integration.mjs": ["createImageSystem", "INTEGRATION_VERSION"],
  "68-acceptance.mjs": ["runAcceptance", "createAcceptanceFixture", "ACCEPTANCE_VERSION"],
  "69-release.mjs": ["createRelease", "assertRelease", "RELEASE_VERSION"],
  "70-index.mjs": ["createWave3", "WAVE3_VERSION", "WAVE3_MODULES"]
};
for (const [name, source] of sourceEntries) {
  if (!source || source.length < 1000) throw new Error("Source " + name + " is incomplete.");
  for (const marker of requiredMarkers[name]) {
    if (!source.includes(marker)) throw new Error("Source " + name + " is missing marker " + marker + ".");
  }
}
const manifest = {
  wave: 3, part: 4, version: VERSION,
  generatedAt: new Date().toISOString(), catalogCount: 88,
  files: sourceEntries.map(([name, source]) => ({
    name, bytes: Buffer.byteLength(source, "utf8"),
    lines: source.split(/\r?\n/).length,
    sha256: createHash("sha256").update(source, "utf8").digest("hex")
  }))
};
for (const [name, source] of sourceEntries) {
  fs.writeFileSync(path.join(output, name), source + "\n", "utf8");
}
fs.writeFileSync(path.join(output, "manifest.json"),
  JSON.stringify(manifest, null, 2) + "\n", "utf8");
for (const [name] of sourceEntries) {
  const check = spawnSync(process.execPath, ["--check", path.join(output, name)], { 
encoding: "utf8" });
  if (check.status !== 0) throw new Error("Syntax check failed for " + name + ":\n" + 
(check.stderr || check.stdout));
}
/* ============================================================
   PDF WRITER
   ============================================================ */
function sha256(data) { return createHash("sha256").update(data).digest("hex"); }
function escapePdf(value) {
  return String(value).replace(/\\/g, "\\\\").replace(/\(/g, "\\(")
    .replace(/\)/g, "\\)").replace(/\r/g, " ").replace(/\n/g, " ");
}
function printable(value) { return String(value).replace(/\t/g, "  ").replace(/[^\x20-\x7e]/g, "?"); }
function wrap(value, width) {
  const words = String(value).split(/\s+/); const lines = []; let line = "";
  for (const word of words) {
    const candidate = line ? line + " " + word : word;
    if (candidate.length > width && line) { lines.push(line); line = word; } else line = 
candidate;
  }
  if (line) lines.push(line); return lines;
}
const pages = []; const outline = [];
function newPage(title) { const page = { title, commands: [] }; pages.push(page); return page; }
function txt(page, value, x, y, font = "F1", size = 10) {
  page.commands.push("BT /" + font + " " + size + " Tf " + x + " " + y +
    " Td (" + escapePdf(printable(value)) + ") Tj ET");
}
function header(page, title, subtitle) {
  txt(page, title, 54, 742, "F2", 18);
  if (subtitle) txt(page, subtitle, 54, 720, "F1", 10);
  return subtitle ? 692 : 714;
}
function paragraph(page, y, value, width = 88) {
  for (const line of wrap(value, width)) { txt(page, line, 54, y, "F1", 10); y -= 14; }
  return y - 6;
}
function heading(page, y, value) { txt(page, value, 54, y, "F2", 12); return y - 18; }
function bullet(page, y, value) {
  wrap(value, 84).forEach((line, index) => {
    txt(page, (index === 0 ? "- " : "  ") + line, 66, y, "F1", 10); y -= 14;
  }); return y;
}
function codeBox(page, y, lines) {
  for (const line of lines) { txt(page, line, 66, y, "F3", 8.5); y -= 12; }
  return y - 6;
}
/* ============================================================
   COVER
   ============================================================ */
{
  const page = newPage("Cover");
  outline.push({ title: "Cover", pageIndex: 0 });
  txt(page, "Wave 3", 54, 716, "F2", 34);
  txt(page, "Image System", 54, 676, "F2", 24);
  txt(page, "Part 4 of 4 - Files 67-70", 54, 642, "F1", 15);
  let y = 596;
  y = paragraph(page, y, "Application integration, acceptance suite, release gate, and public API for all 88 image tools.");
  y = heading(page, y, "Included files");
  for (const [name] of sourceEntries) y = bullet(page, y, name);
  y -= 8;
  y = heading(page, y, "Primary guarantees");
  y = bullet(page, y, "Unified application integration and lifecycle");
  y = bullet(page, y, "Deterministic full-catalog acceptance");
  y = bullet(page, y, "Production release requires review references");
  y = bullet(page, y, "Public API for Files 55-70");
  y -= 12;
  txt(page, "Version: " + VERSION, 54, y, "F1", 10); y -= 16;
  txt(page, "Catalog tools: " + manifest.catalogCount, 54, y, "F1", 10); y -= 16;
  txt(page, "Generated: " + manifest.generatedAt, 54, y, "F1", 10); y -= 28;
  paragraph(page, y, "The exact UTF-8 source modules and manifest are embedded as PDF attachments. Numbered source listings follow the architecture and integration documentation.");
}
/* ============================================================
   ARCHITECTURE
   ============================================================ */
{
  const page = newPage("Architecture");
  outline.push({ title: "1. Architecture", pageIndex: pages.length - 1 });
  let y = header(page, "1. Architecture", "How Files 67-70 complete Wave 3");
  y = paragraph(page, y, "File 67 composes contract, pipeline, sources, view, controller, runtime, styles, preview, engines, batch, export, and acceptance preparation into one lifecycle-managed image system.");
  y = paragraph(page, y, "File 68 runs deterministic acceptance for every one of the 88 image tools, verifies artifacts and digests, and records trusted evidence.");
  y = paragraph(page, y, "File 69 refuses production authorization unless acceptance passes all 88 cases and independent and manual review references are present. File 70 publishes the complete public API.");
  y = heading(page, y, "Dependency direction");
  y = codeBox(page, y, ["55 contract","56 pipeline","57 sources","58 view","59 controller","60 runtime","61 styles","62 preview","63 engines","64 batch","65 export","66 acceptance preparation","67 integration","68 acceptance","69 release","70 public index"]);
}
/* ============================================================
   CATALOG REGISTER
   ============================================================ */
{
  const page = newPage("Catalog Register");
  outline.push({ title: "2. Catalog Register", pageIndex: pages.length - 1 });
  let y = header(page, "2. Catalog Register", "Exact files, sizes, lines, and SHA-256 digests");
  for (const file of manifest.files) {
    y = heading(page, y, file.name);
    txt(page, "Bytes: " + file.bytes, 66, y, "F1", 10); y -= 14;
    txt(page, "Lines: " + file.lines, 66, y, "F1", 10); y -= 14;
    txt(page, "SHA-256: " + file.sha256.slice(0, 32), 66, y, "F3", 8.5); y -= 12;
    txt(page, "         " + file.sha256.slice(32), 66, y, "F3", 8.5); y -= 24;
  }
  paragraph(page, y, "The builder syntax-checks every extracted module with Node.js before creating this PDF. The manifest and exact UTF-8 modules are embedded as attachments.");
}
/* ============================================================
   ACCEPTANCE AND RELEASE
   ============================================================ */
{
  const page = newPage("Acceptance and Release");
  outline.push({ title: "3. Acceptance and Release", pageIndex: pages.length - 1 });
  let y = header(page, "3. Acceptance and Release", "Evidence required before production authorization");
  y = heading(page, y, "Acceptance matrix");
  y = paragraph(page, y, "All 88 image tools run once in catalog order with deterministic fixtures. Each case verifies non-empty artifacts and records SHA-256 digests, byte counts, and duration.");
  y = heading(page, y, "Release gate");
  y = paragraph(page, y, "File 69 authorizes production only when trusted acceptance evidence is complete and both independent-review and manual-review references are present.");
  y = heading(page, y, "Public API");
  y = paragraph(page, y, "File 70 re-exports Files 55-69, publishes WAVE3_VERSION, WAVE3_MODULES, and WAVE3_FEATURES, and provides createWave3 as the default export.");
}
/* ============================================================
   COMPLETE SOURCE LISTINGS
   ============================================================ */
const LINES_PER_PAGE = 46; const MAX_LINE = 104;
function splitLongLine(value) {
  if (value.length <= MAX_LINE) return [value];
  const result = []; let rest = value;
  while (rest.length > MAX_LINE) { result.push(rest.slice(0, MAX_LINE)); rest = "    " + 
rest.slice(MAX_LINE); }
  result.push(rest); return result;
}
for (const [name, source] of sourceEntries) {
  const rawLines = source.split(/\r?\n/); const displayLines = [];
  rawLines.forEach((line, index) => {
    const prefix = String(index + 1).padStart(4, " ") + "  ";
    splitLongLine(printable(line)).forEach((chunk, chunkIndex) => {
      displayLines.push(chunkIndex === 0 ? prefix + chunk : "      " + chunk);
    });
  });
  let firstPageIndex = null;
  for (let start = 0; start < displayLines.length; start += LINES_PER_PAGE) {
    const page = newPage(name);
    if (firstPageIndex === null) firstPageIndex = pages.length - 1;
    let y = header(page, name, "Lines " + (start + 1) + "-" + Math.min(start + 
LINES_PER_PAGE, displayLines.length) + " of " + rawLines.length + "; exact source is attached");
    for (const line of displayLines.slice(start, start + LINES_PER_PAGE)) { txt(page, line, 
36, y, "F3", 7.2); y -= 10.2; }
  }
  outline.push({ title: name, pageIndex: firstPageIndex });
}
/* ============================================================
   PDF SERIALIZATION
   ============================================================ */
pages.forEach((page, index) => { txt(page, "Wave 3 Part 4 - Files 67-70 - " + (index + 1), 
54, 36, "F1", 8); });
const objects = [];
function addObject(body) { objects.push(body); return objects.length; }
function reserveObject() { objects.push(null); return objects.length; }
function setObject(id, body) { objects[id - 1] = body; }
function streamObject(data, dictionary = "") {
  const buffer = Buffer.isBuffer(data) ? data : Buffer.from(String(data), "utf8");
  return Buffer.concat([Buffer.from("<< /Length " + buffer.length + " " + dictionary + " >>\nstream\n", "utf8"), buffer, Buffer.from("\nendstream", "utf8")]);
}
const fontId = addObject("<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica /Encoding /WinAnsiEncoding >>");
const boldId = addObject("<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica-Bold /Encoding /WinAnsiEncoding >>");
const monoId = addObject("<< /Type /Font /Subtype /Type1 /BaseFont /Courier /Encoding /WinAnsiEncoding >>");
const pagesId = reserveObject(); const pageIds = [];
for (const page of pages) {
  const contentId = addObject(streamObject(page.commands.join("\n")));
  pageIds.push(addObject("<< /Type /Page /Parent " + pagesId + " 0 R /MediaBox [0 0 612 792] /Resources << /Font << /F1 " + fontId + " 0 R /F2 " + boldId + " 0 R /F3 " + monoId + " 0 R >> >> /Contents " + contentId + " 0 R >>"));
}
setObject(pagesId, "<< /Type /Pages /Kids [" + pageIds.map(id => id + " 0 R").join(" ") + "] /Count " + pageIds.length + " >>");
const attachments = [];
function addAttachment(name, data, description) {
  const fileId = addObject(streamObject(data, "/Type /EmbeddedFile"));
  const specId = addObject("<< /Type /Filespec /F (" + escapePdf(name) + ") /UF (" + 
escapePdf(name) + ") /Desc (" + escapePdf(description) + ") /EF << /F " + fileId + " 0 R /UF " + fileId + " 0 R >> >>");
  attachments.push({ name, specId });
}
for (const [name, source] of sourceEntries) addAttachment(name, source + "\n", "Exact UTF-8 source for " + name);
addAttachment("manifest.json", JSON.stringify(manifest, null, 2) + "\n", "Wave 3 Part 4 source manifest");
const outlineRootId = reserveObject(); const outlineIds = outline.map(() => 
reserveObject());
outline.forEach((entry, index) => {
  const previous = index > 0 ? "/Prev " + outlineIds[index - 1] + " 0 R " : "";
  const next = index + 1 < outlineIds.length ? "/Next " + outlineIds[index + 1] + " 0 R " : 
"";
  setObject(outlineIds[index], "<< /Title (" + escapePdf(entry.title) + ") /Parent " + 
outlineRootId + " 0 R " + previous + next + "/Dest [" + pageIds[entry.pageIndex] + " 0 R /XYZ 36 756 null] >>");
});
setObject(outlineRootId, "<< /Type /Outlines /First " + outlineIds[0] + " 0 R /Last " + 
outlineIds[outlineIds.length - 1] + " 0 R /Count " + outlineIds.length + " >>");
const namesId = addObject("<< /EmbeddedFiles << /Names [" + attachments.map(item => "(" + 
escapePdf(item.name) + ") " + item.specId + " 0 R").join(" ") + "] >> >>");
const catalogId = addObject("<< /Type /Catalog /Pages " + pagesId + " 0 R /Outlines " + 
outlineRootId + " 0 R /Names " + namesId + " 0 R /PageMode /UseOutlines >>");
const now = new Date(); const pdfDate = "D:" + now.toISOString().replace(/[-:T]/g, 
"").slice(0, 14) + "Z";
const infoId = addObject("<< /Title (Wave 3 Part 4 - Files 67-70) /Author (Wave 3 Image System) /Subject (Integration acceptance release index) /Keywords (image catalog acceptance release) /Creator (Wave3-Part4.cjs) /Producer (Standalone Node.js PDF builder) /CreationDate (" + pdfDate + ") /ModDate (" + pdfDate + ") >>");
const chunks = []; const offsets = [0]; let position = 0;
function pushChunk(data) { const buffer = Buffer.isBuffer(data) ? data : 
Buffer.from(String(data), "utf8"); chunks.push(buffer); position += buffer.length; }
pushChunk("%PDF-1.7\n%\xE2\xE3\xCF\xD3\n");
objects.forEach((body, index) => { const id = index + 1; offsets[id] = position; 
pushChunk(id + " 0 obj\n"); pushChunk(body); pushChunk("\nendobj\n"); });
const xref = position;
pushChunk("xref\n0 " + (objects.length + 1) + "\n"); pushChunk("0000000000 65535 f \n");
for (let id = 1; id <= objects.length; id++) pushChunk(String(offsets[id]).padStart(10, "0") 
+ " 00000 n \n");
const documentId = sha256(sourceEntries.map(([name, source]) => name + "\u0000" + 
source).join("\u0000"));
pushChunk("trailer\n<< /Size " + (objects.length + 1) + " /Root " + catalogId + " 0 R /Info " + infoId + " 0 R /ID [<" + documentId.slice(0, 32) + "><" + documentId.slice(0, 32) + ">] >>\nstartxref\n" + xref + "\n%%EOF\n");
const pdf = Buffer.concat(chunks);
const pdfPath = path.resolve("Wave3-Part4-Files67-70.pdf");
fs.writeFileSync(pdfPath, pdf);
const totalSourceLines = manifest.files.reduce((total, file) => total + file.lines, 0);
console.log("");
console.log("WAVE 3 - IMAGE SYSTEM");
console.log("PART 4/4 - FILES 67-70");
console.log("==========================");
console.log("");
console.log("PDF generated:");
console.log(pdfPath);
console.log("");
console.log("Pages:", pages.length);
console.log("PDF bytes:", pdf.length);
console.log("Source lines:", totalSourceLines);
console.log("");
console.log("Source register:");
for (const file of manifest.files) console.log("  " + file.name + " - " + file.bytes + " bytes - " + file.lines + " lines");
console.log("");
console.log("Reference catalog: 88 unique tool IDs");
console.log("Embedded source attachments: 4");
console.log("Application integration: authored");
console.log("Acceptance suite: authored");
console.log("Release gate: authored");
console.log("Public API: authored");
console.log("");
console.log("Part 4 source generation complete.");
console.log("End of Wave 3 - Part 4/4, File 70.");
console.log("");
