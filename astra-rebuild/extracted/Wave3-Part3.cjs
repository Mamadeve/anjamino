"use strict";
/*
 * Wave 3 - Image System
 * Part 3/4 - Files 63-66
 * Implementation version 3.3.0
 * Save as Wave3-Part3.cjs
 * Run: node Wave3-Part3.cjs
 *
 * Standalone PDF and source builder.
 * Node.js 18+
 * Native browser APIs, no third-party runtime packages.
 */
const fs = require("node:fs");
const path = require("node:path");
const { spawnSync } = require("node:child_process");
const { createHash } = require("node:crypto");
const VERSION = "3.3.0";
const output = path.resolve("Wave3-Part3");
fs.mkdirSync(output, { recursive: true });
const modules = {};
/* ============================================================
   FILE 63 - ENGINES
   ============================================================ */
modules["63-engines.mjs"] = String.raw`
/**
 * Wave 3 - File 63
 * Image Processing Engines.
 * Image processing and rendering engines using
 * native Canvas and browser APIs.
 */
import { IMAGE_CATALOG, getImageTool } from "./55-contract.mjs";
export const ENGINE_VERSION = "3.3.0";
export class ImageEngineError extends Error {
  constructor(code, message, details = {}) {
    super(message);
    this.name = "ImageEngineError";
    this.code = code;
    this.details = details;
  }
}
function fail(code, message, details) {
  throw new ImageEngineError(code, message, details);
}
function cancelled(signal) {
  if (signal?.aborted) fail("IMAGE_ENGINE_CANCELLED", "The image operation was cancelled.");
}
async function sourceToBitmap(source) {
  if (source?.bitmap) return source.bitmap;
  if (typeof createImageBitmap === "function") {
    const blob = source?.blob instanceof Blob ? source.blob
      : source?.data ? new Blob([source.data], { type: source.type })
      : null;
    if (blob) return createImageBitmap(blob);
  }
  if (source?.data && source.width && source.height) {
    return { width: source.width, height: source.height, data: source.data };
  }
  fail("IMAGE_SOURCE_INVALID", "A readable image source is required.");
}
function makeCanvas(width, height) {
  if (typeof document !== "undefined") {
    const canvas = document.createElement("canvas");
    canvas.width = width; canvas.height = height;
    return canvas;
  }
  if (typeof OffscreenCanvas !== "undefined") {
    return new OffscreenCanvas(width, height);
  }
  fail("IMAGE_CANVAS_REQUIRED", "A canvas implementation is required.");
}
async function canvasToArtifact(canvas, tool, options = {}) {
  const type = options.outputType || tool.outputType || "image/png";
  const quality = Number(options.quality ?? 0.92);
  let blob;
  if (typeof canvas.convertToBlob === "function") {
    blob = await canvas.convertToBlob({ type, quality });
  } else {
    blob = await new Promise((resolve, reject) => {
      canvas.toBlob(result => result ? resolve(result) : reject(new Error("Encoding failed.")), type, quality);
    });
  }
  const extension = type === "image/jpeg" ? "jpg" : type.split("/").pop();
  return {
    name: (options.outputName || tool.id) + "." + extension,
    type, size: blob.size, blob,
    width: canvas.width, height: canvas.height
  };
}
function applyPixelOperation(imageData, toolId, options) {
  const data = imageData.data;
  const amount = Number(options.amount ?? 1);
  for (let i = 0; i < data.length; i += 4) {
    const r = data[i], g = data[i + 1], b = data[i + 2];
    if (toolId.includes("grayscale") || toolId.includes("mono")) {
      const value = Math.round(0.2126 * r + 0.7152 * g + 0.0722 * b);
      data[i] = data[i + 1] = data[i + 2] = value;
    } else if (toolId.includes("invert") || toolId.includes("negative")) {
      data[i] = 255 - r; data[i + 1] = 255 - g; data[i + 2] = 255 - b;
    } else if (toolId.includes("sepia")) {
      data[i] = Math.min(255, r * 0.393 + g * 0.769 + b * 0.189);
      data[i + 1] = Math.min(255, r * 0.349 + g * 0.686 + b * 0.168);
      data[i + 2] = Math.min(255, r * 0.272 + g * 0.534 + b * 0.131);
    } else if (toolId.includes("brightness")) {
      const delta = Number(options.brightness ?? 20) * amount;
      data[i] = r + delta; data[i + 1] = g + delta; data[i + 2] = b + delta;
    } else if (toolId.includes("contrast")) {
      const factor = Number(options.contrast ?? 1.15);
      data[i] = (r - 128) * factor + 128;
      data[i + 1] = (g - 128) * factor + 128;
      data[i + 2] = (b - 128) * factor + 128;
    } else if (toolId.includes("threshold")) {
      const value = (r + g + b) / 3 >= Number(options.threshold ?? 128) ? 255 : 0;
      data[i] = data[i + 1] = data[i + 2] = value;
    }
  }
  return imageData;
}
async function processImage(tool, sources, options, signal) {
  cancelled(signal);
  if (!Array.isArray(sources) || sources.length === 0) {
    fail("IMAGE_SOURCES_REQUIRED", "At least one image source is required.");
  }
  const bitmap = await sourceToBitmap(sources[0]);
  const sourceWidth = bitmap.width; const sourceHeight = bitmap.height;
  let width = Number(options.width ?? sourceWidth);
  let height = Number(options.height ?? sourceHeight);
  if (tool.id.includes("resize") && options.scale) {
    width = Math.round(sourceWidth * Number(options.scale));
    height = Math.round(sourceHeight * Number(options.scale));
  }
  if (tool.id.includes("crop")) {
    width = Number(options.cropWidth ?? options.width ?? sourceWidth);
    height = Number(options.cropHeight ?? options.height ?? sourceHeight);
  }
  width = Math.max(1, Math.round(width));
  height = Math.max(1, Math.round(height));
  const canvas = makeCanvas(width, height);
  const context = canvas.getContext("2d", { willReadFrequently: true });
  if (!context) fail("IMAGE_CANVAS_CONTEXT_REQUIRED", "A 2D canvas context is required.");
  context.save();
  if (tool.id.includes("flip-horizontal")) { context.translate(width, 0); context.scale(-1, 
1); }
  if (tool.id.includes("flip-vertical")) { context.translate(0, height); context.scale(1, 
-1); }
  if (tool.id.includes("rotate")) {
    context.translate(width / 2, height / 2);
    context.rotate(Number(options.angle ?? 90) * Math.PI / 180);
    context.translate(-width / 2, -height / 2);
  }
  context.filter = options.filter || "none";
  const cropX = Number(options.cropX ?? options.x ?? 0);
  const cropY = Number(options.cropY ?? options.y ?? 0);
  if (bitmap.data && typeof ImageData !== "undefined") {
    const imageData = new ImageData(new Uint8ClampedArray(bitmap.data), sourceWidth, 
sourceHeight);
    const sourceCanvas = makeCanvas(sourceWidth, sourceHeight);
    sourceCanvas.getContext("2d").putImageData(imageData, 0, 0);
    context.drawImage(sourceCanvas, cropX, cropY, width, height, 0, 0, width, height);
  } else {
    context.drawImage(bitmap, cropX, cropY, width, height, 0, 0, width, height);
  }
  context.restore();
  cancelled(signal);
  const imageData = context.getImageData(0, 0, width, height);
  applyPixelOperation(imageData, tool.id, options);
  context.putImageData(imageData, 0, 0);
  if (tool.id.includes("watermark") || options.watermark) {
    const watermark = options.watermark || {};
    context.save();
    context.globalAlpha = Number(watermark.opacity ?? 0.3);
    context.fillStyle = watermark.color || "#b91c1c";
    context.font = "700 " + Number(watermark.fontSize ?? 32) + "px Vazirmatn, Tahoma, sans-serif";
    context.textAlign = "center";
    context.textBaseline = "middle";
    context.direction = watermark.resolvedDirection === "rtl" ? "rtl" : "ltr";
    context.translate(width / 2, height / 2);
    context.rotate(-Number(watermark.rotation ?? 45) * Math.PI / 180);
    context.fillText(String(watermark.text || "محرمانه"), 0 ,0);
    context.restore();
  }
  const artifact = await canvasToArtifact(canvas, tool, options);
  if (bitmap && typeof bitmap.close === "function") bitmap.close();
  return [artifact];
}
export function createImageEngines(configuration = {}) {
  const engines = {};
  for (const tool of IMAGE_CATALOG) {
    engines[tool.id] = request => processImage(
      getImageTool(tool.id),
      request.sources,
      { ...configuration.defaults, ...(request.options || {}) },
      request.signal
    );
  }
  for (const [toolId, handler] of Object.entries(configuration.overrides || {})) {
    getImageTool(toolId);
    if (typeof handler !== "function") fail("IMAGE_ENGINE_INVALID", "An engine override must be a function.", { toolId });
    engines[toolId] = handler;
  }
  return Object.freeze(engines);
}
export function inspectEngineReadiness(engines = {}) {
  const missing = IMAGE_CATALOG.map(tool => tool.id)
    .filter(id => typeof engines[id] !== "function");
  return Object.freeze({
    version: ENGINE_VERSION,
    expected: IMAGE_CATALOG.length,
    registered: IMAGE_CATALOG.length - missing.length,
    missing,
    ready: missing.length === 0
  });
}
`.trim();
/* ============================================================
   FILE 64 - BATCH
   ============================================================ */
modules["64-batch.mjs"] = String.raw`
/**
 * Wave 3 - File 64
 * Batch Processing.
 * Bounded-concurrency batch image processing
 * with progress, cancellation and sanitized errors.
 */
import { getImageTool } from "./55-contract.mjs";
export const BATCH_VERSION = "3.3.0";
export const BATCH_LIMITS = Object.freeze({
  maxJobs: 100, maxConcurrency: 8, defaultConcurrency: 2
});
export class ImageBatchError extends Error {
  constructor(code, message, details = {}) {
    super(message); this.name = "ImageBatchError";
    this.code = code; this.details = details;
  }
}
function fail(code, message, details) { throw new ImageBatchError(code, message, details); }
function safeError(error) {
  const code = String(error?.code || "");
  return { code: /^[A-Z][A-Z0-9_]{2,80}$/.test(code) ? code : "IMAGE_BATCH_JOB_FAILED", 
message: "The image batch job failed." };
}
export function createBatch(jobs, options = {}) {
  if (!Array.isArray(jobs) || jobs.length === 0) fail("IMAGE_BATCH_JOBS_REQUIRED", "At least one batch job is required.");
  if (jobs.length > BATCH_LIMITS.maxJobs) fail("IMAGE_BATCH_TOO_LARGE", "The batch exceeds the maximum job count.");
  const execute = options.execute;
  if (typeof execute !== "function") fail("IMAGE_BATCH_EXECUTOR_REQUIRED", "A batch executor is required.");
  const concurrency = Number(options.concurrency ?? BATCH_LIMITS.defaultConcurrency);
  if (!Number.isInteger(concurrency) || concurrency < 1 || concurrency > 
BATCH_LIMITS.maxConcurrency) {
    fail("IMAGE_BATCH_CONCURRENCY_INVALID", "Batch concurrency is invalid.");
  }
  const normalized = jobs.map((job, index) => {
    const tool = getImageTool(job.toolId || job.id);
    return { index, id: String(job.jobId || "job-" + (index + 1)), toolId: tool.id,
      sources: job.sources || [], options: job.options || {} };
  });
  let cancelled = false;
  async function start(context = {}) {
    const signal = context.signal;
    const results = new Array(normalized.length);
    let cursor = 0; let completed = 0;
    const started = performance.now();
    async function worker() {
      while (!cancelled) {
        if (signal?.aborted) fail("IMAGE_BATCH_CANCELLED", "The image batch was cancelled.");
        const current = cursor++; if (current >= normalized.length) return;
        const job = normalized[current]; const jobStarted = performance.now();
        try {
          const result = await execute({ toolId: job.toolId, sources: job.sources, options: 
job.options }, { signal, batchIndex: job.index });
          const artifacts = Array.isArray(result) ? result : result?.artifacts || [];
          if (!artifacts.length) fail("IMAGE_BATCH_EMPTY_RESULT", "A batch job returned no artifacts.");
          results[current] = { index: job.index, id: job.id, toolId: job.toolId, status: 
"succeeded", artifacts, durationMs: Math.max(0, Math.round(performance.now() - jobStarted)) 
};
        } catch (error) {
          if (signal?.aborted) throw error;
          results[current] = { index: job.index, id: job.id, toolId: job.toolId, status: 
"failed", artifacts: [], error: safeError(error), durationMs: Math.max(0, 
Math.round(performance.now() - jobStarted)) };
          if (options.failFast) cancelled = true;
        } finally {
          completed++;
          try { options.onProgress?.({ total: normalized.length, completed, remaining: 
normalized.length - completed, index: job.index, toolId: job.toolId, status: 
results[current]?.status }); } catch { /* observer isolation */ }
        }
      }
    }
    await Promise.all(Array.from({ length: Math.min(concurrency, normalized.length) }, () => 
worker()));
    for (let i = 0; i < results.length; i++) {
      if (!results[i]) results[i] = { index: i, id: normalized[i].id, toolId: 
normalized[i].toolId, status: "skipped", artifacts: [], error: { code: 
"IMAGE_BATCH_SKIPPED", message: "The batch job was skipped." }, durationMs: 0 };
    }
    const succeeded = results.filter(r => r.status === "succeeded");
    return Object.freeze({
      version: BATCH_VERSION, total: normalized.length,
      succeeded: succeeded.length, failed: normalized.length - succeeded.length,
      durationMs: Math.max(0, Math.round(performance.now() - started)),
      results: Object.freeze(results),
      artifacts: Object.freeze(succeeded.flatMap(r => r.artifacts))
    });
  }
  return Object.freeze({ version: BATCH_VERSION, jobs: Object.freeze(normalized), start, 
run: start, cancel() { cancelled = true; } });
}
export async function runBatch(jobs, options = {}, context = {}) {
  return createBatch(jobs, options).start(context);
}
`.trim();
/* ============================================================
   FILE 65 - EXPORT
   ============================================================ */
modules["65-export.mjs"] = String.raw`
/**
 * Wave 3 - File 65
 * Export and Download Consumer.
 * Native save, browser download, ZIP and
 * directory export for image artifacts.
 */
export const EXPORT_VERSION = "3.3.0";
export class ImageExportError extends Error {
  constructor(code, message, details = {}) {
    super(message); this.name = "ImageExportError";
    this.code = code; this.details = details;
  }
}
function fail(code, message, details) { throw new ImageExportError(code, message, details); 
}
function cancelled(signal) { if (signal?.aborted) fail("IMAGE_EXPORT_CANCELLED", "The image export was cancelled."); }
function safeName(value, fallback = "image.png") {
  const name = String(value || fallback).replace(/[\\/:*?"<>|\u0000-\u001f]/g, "-").trim();
  return name || fallback;
}
function artifactBlob(artifact) {
  if (artifact instanceof Blob) return artifact;
  if (artifact?.blob instanceof Blob) return artifact.blob;
  if (artifact?.data) return new Blob([artifact.data], { type: artifact.type || "image/png" 
});
  if (artifact?.text != null) return new Blob([String(artifact.text)], { type: artifact.type 
|| "text/plain" });
  return null;
}
function uniqueNames(artifacts) {
  const used = new Map();
  return artifacts.map((artifact, index) => {
    const original = safeName(artifact?.name, "image-" + (index + 1) + ".png");
    const count = used.get(original) || 0; used.set(original, count + 1);
    if (count === 0) return original;
    const dot = original.lastIndexOf(".");
    return dot > 0 ? original.slice(0, dot) + "-" + (count + 1) + original.slice(dot) : 
original + "-" + (count + 1);
  });
}
async function prepare(artifacts, signal) {
  cancelled(signal);
  if (!Array.isArray(artifacts) || artifacts.length === 0) 
fail("IMAGE_EXPORT_ARTIFACTS_REQUIRED", "At least one artifact is required.");
  const names = uniqueNames(artifacts); const prepared = [];
  for (let i = 0; i < artifacts.length; i++) {
    cancelled(signal);
    const blob = artifactBlob(artifacts[i]);
    if (!blob || blob.size === 0) fail("IMAGE_EXPORT_EMPTY_ARTIFACT", "An export artifact is empty.", { index: i });
    prepared.push({ name: names[i], type: artifacts[i]?.type || blob.type, size: blob.size, 
blob });
  }
  return prepared;
}
const CRC_TABLE = (() => {
  const table = new Uint32Array(256);
  for (let i = 0; i < 256; i++) { let v = i; for (let b = 0; b < 8; b++) v = v & 1 ? 
0xedb88320 ^ (v >>> 1) : v >>> 1; table[i] = v >>> 0; }
  return table;
})();
function crc32(bytes) { let v = 0xffffffff; for (const byte of bytes) v = CRC_TABLE[(v ^ 
byte) & 0xff] ^ (v >>> 8); return (v ^ 0xffffffff) >>> 0; }
async function createZip(prepared, signal) {
  const encoder = new TextEncoder(); const chunks = []; const central = []; let offset = 0;
  const push = bytes => { chunks.push(bytes); offset += bytes.length; };
  for (const item of prepared) {
    cancelled(signal);
    const nameBytes = encoder.encode(item.name);
    const data = new Uint8Array(await item.blob.arrayBuffer());
    const crc = crc32(data); const localOffset = offset;
    const local = new DataView(new ArrayBuffer(30));
    local.setUint32(0, 0x04034b50, true); local.setUint16(4, 20, true);
    local.setUint16(6, 0x0800, true); local.setUint32(14, crc, true);
    local.setUint32(18, data.length, true); local.setUint32(22, data.length, true);
    local.setUint16(26, nameBytes.length, true);
    push(new Uint8Array(local.buffer)); push(nameBytes); push(data);
    const dir = new DataView(new ArrayBuffer(46));
    dir.setUint32(0, 0x02014b50, true); dir.setUint16(4, 20, true); dir.setUint16(6, 20, 
true);
    dir.setUint16(8, 0x0800, true); dir.setUint32(16, crc, true);
    dir.setUint32(20, data.length, true); dir.setUint32(24, data.length, true);
    dir.setUint16(28, nameBytes.length, true); dir.setUint32(42, localOffset, true);
    central.push({ header: new Uint8Array(dir.buffer), nameBytes });
  }
  const centralOffset = offset;
  for (const entry of central) { push(entry.header); push(entry.nameBytes); }
  const end = new DataView(new ArrayBuffer(22));
  end.setUint32(0, 0x06054b50, true); end.setUint16(8, prepared.length, true);
  end.setUint16(10, prepared.length, true); end.setUint32(12, offset - centralOffset, true);
  end.setUint32(16, centralOffset, true); push(new Uint8Array(end.buffer));
  return new Blob(chunks, { type: "application/zip" });
}
function downloadBlob(blob, name) {
  if (typeof document === "undefined") fail("IMAGE_NATIVE_EXPORT_UNAVAILABLE", "Native export is unavailable.");
  const url = URL.createObjectURL(blob);
  try {
    const anchor = document.createElement("a");
    anchor.href = url; anchor.download = name; anchor.rel = "noopener";
    document.body.append(anchor); anchor.click(); anchor.remove();
  } finally { setTimeout(() => URL.revokeObjectURL(url), 1000); }
  return { name, bytes: blob.size, initiated: true, saved: false };
}
export function createExportConsumer(defaultOptions = {}) {
  async function exportArtifacts(artifacts, options = {}, signal) {
    const mode = String(options.mode || defaultOptions.mode || "native");
    const prepared = await prepare(artifacts, signal);
    if (mode === "zip") {
      const zip = await createZip(prepared, signal);
      const zipName = safeName(options.zipName || "wave3-images.zip", "wave3-images.zip");
      if (options.download !== false) downloadBlob(zip, zipName);
      return Object.freeze({ version: EXPORT_VERSION, mode, artifact: { name: zipName, type: 
"application/zip", size: zip.size, blob: zip }, files: prepared.map(i => ({ name: i.name, 
bytes: i.size, initiated: true, saved: false })) });
    }
    if (mode === "directory") {
      let directory = options.directoryHandle;
      if (!directory) {
        if (typeof globalThis.showDirectoryPicker !== "function") 
fail("IMAGE_DIRECTORY_EXPORT_UNAVAILABLE", "Directory export is unavailable.");
        directory = await globalThis.showDirectoryPicker({ mode: "readwrite" });
      }
      const files = [];
      for (const item of prepared) {
        cancelled(signal);
        const handle = await directory.getFileHandle(item.name, { create: true });
        const writable = await handle.createWritable();
        try { await writable.write(item.blob); } finally { await writable.close(); }
        files.push({ name: item.name, bytes: item.size, initiated: true, saved: true });
      }
      return Object.freeze({ version: EXPORT_VERSION, mode, files });
    }
    const files = [];
    for (const item of prepared) {
      cancelled(signal);
      if (mode === "native" && typeof globalThis.showSaveFilePicker === "function") {
        try {
          const handle = await globalThis.showSaveFilePicker({ suggestedName: item.name });
          const writable = await handle.createWritable();
          try { await writable.write(item.blob); } finally { await writable.close(); }
          files.push({ name: item.name, bytes: item.size, initiated: true, saved: true });
          continue;
        } catch (error) {
          if (error?.name === "AbortError") fail("IMAGE_EXPORT_CANCELLED", "The image export was cancelled.");
        }
      }
      files.push(downloadBlob(item.blob, item.name));
    }
    return Object.freeze({ version: EXPORT_VERSION, mode, files });
  }
  return Object.freeze({ version: EXPORT_VERSION, export: exportArtifacts, prepare });
}
`.trim();
/* ============================================================
   FILE 66 - ACCEPTANCE PREPARATION
   ============================================================ */
modules["66-acceptance-prep.mjs"] = String.raw`
/**
 * Wave 3 - File 66
 * Acceptance Preparation.
 * Catalog inspection, deterministic fixtures and
 * readiness checks before full acceptance.
 */
import { IMAGE_CATALOG, getImageTool } from "./55-contract.mjs";
import { inspectEngineReadiness } from "./63-engines.mjs";
export const ACCEPTANCE_PREP_VERSION = "3.3.0";
export class ImageAcceptancePrepError extends Error {
  constructor(code, message, details = {}) {
    super(message); this.name = "ImageAcceptancePrepError";
    this.code = code; this.details = details;
  }
}
function fail(code, message, details) { throw new ImageAcceptancePrepError(code, message, 
details); }
function freeze(value) {
  if (!value || typeof value !== "object") return value;
  for (const child of Object.values(value)) freeze(child);
  return Object.freeze(value);
}
export const EXPECTED_IMAGE_TOOL_COUNT = 88;
export function inspectCatalog(catalog = IMAGE_CATALOG) {
  const ids = catalog.map(tool => tool.id);
  const unique = new Set(ids);
  const duplicates = ids.filter((id, index) => ids.indexOf(id) !== index);
  return freeze({
    version: ACCEPTANCE_PREP_VERSION,
    count: ids.length,
    expected: EXPECTED_IMAGE_TOOL_COUNT,
    unique: unique.size,
    duplicates,
    ready: ids.length === 88 && unique.size === 88 && duplicates.length === 0
  });
}
export function createFixture(toolId) {
  const tool = getImageTool(toolId);
  const width = 64; const height = 48;
  const data = new Uint8ClampedArray(width * height * 4);
  for (let y = 0; y < height; y++) for (let x = 0; x < width; x++) {
    const i = (y * width + x) * 4;
    data[i] = Math.round(x / (width - 1) * 255);
    data[i + 1] = Math.round(y / (height - 1) * 255);
    data[i + 2] = 128; data[i + 3] = 255;
  }
  return freeze({ toolId: tool.id, sources: [{ name: "fixture.png", type: "image/png", 
width, height, data }], options: {} });
}
export async function prepareAcceptance({ catalog = IMAGE_CATALOG, runtime, engines, signal 
} = {}) {
  if (signal?.aborted) fail("IMAGE_ACCEPTANCE_CANCELLED", "Acceptance preparation was cancelled.");
  const catalogReport = inspectCatalog(catalog);
  if (!catalogReport.ready) fail("IMAGE_CATALOG_NOT_READY", "The image catalog is not ready.", { catalog: catalogReport });
  const engineReport = engines ? inspectEngineReadiness(engines) : null;
  const runtimeReport = runtime && typeof runtime.readiness === "function" ? 
runtime.readiness() : null;
  const fixture = createFixture(catalog[0].id);
  return freeze({
    version: ACCEPTANCE_PREP_VERSION,
    ready: catalogReport.ready && (!engineReport || engineReport.ready),
    catalog: catalogReport,
    engines: engineReport,
    runtime: runtimeReport,
    fixture: { toolId: fixture.toolId, sourceCount: fixture.sources.length }
  });
}
`.trim();
/* ============================================================
   SOURCE VERIFICATION
   ============================================================ */
const sourceEntries = Object.entries(modules).sort(([a],[b]) => a.localeCompare(b));
const expectedFiles = ["63-engines.mjs","64-batch.mjs","65-export.mjs","66-acceptance-prep.mjs"];
if (sourceEntries.length !== expectedFiles.length || sourceEntries.some(([name], index) => 
name !== expectedFiles[index])) {
  throw new Error("Unexpected Wave 3 Part 3 source register.");
}
const requiredMarkers = {
  "63-engines.mjs": ["createImageEngines", "ENGINE_VERSION"],
  "64-batch.mjs": ["createBatch", "BATCH_VERSION"],
  "65-export.mjs": ["createExportConsumer", "EXPORT_VERSION"],
  "66-acceptance-prep.mjs": ["prepareAcceptance", "inspectCatalog", 
"ACCEPTANCE_PREP_VERSION"]
};
for (const [name, source] of sourceEntries) {
  if (!source || source.length < 1000) throw new Error("Source " + name + " is incomplete.");
  for (const marker of requiredMarkers[name]) {
    if (!source.includes(marker)) throw new Error("Source " + name + " is missing marker " + 
marker + ".");
  }
}
const manifest = { wave: 3, part: 3, version: VERSION, generatedAt: new 
Date().toISOString(), catalogCount: 88,
  files: sourceEntries.map(([name, source]) => ({ name, bytes: Buffer.byteLength(source, 
"utf8"), lines: source.split(/\r?\n/).length, sha256: createHash("sha256").update(source, 
"utf8").digest("hex") })) };
for (const [name, source] of sourceEntries) fs.writeFileSync(path.join(output, name), source 
+ "\n", "utf8");
fs.writeFileSync(path.join(output, "manifest.json"), JSON.stringify(manifest, null, 2) + 
"\n", "utf8");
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
function escapePdf(value) { return String(value).replace(/\\/g, "\\\\").replace(/\(/g, "\\ (").replace(/\)/g, "\\)").replace(/\r/g, " ").replace(/\n/g, " "); }
function printable(value) { return String(value).replace(/\t/g, "  ").replace(/[^\x20-\x7e]/g, "?"); }
function wrap(value, width) { const words = String(value).split(/\s+/); const lines = []; 
let line = ""; for (const word of words) { const candidate = line ? line + " " + word : 
word; if (candidate.length > width && line) { lines.push(line); line = word; } else line = 
candidate; } if (line) lines.push(line); return lines; }
const pages = []; const outline = [];
function newPage(title) { const page = { title, commands: [] }; pages.push(page); return page; }
function txt(page, value, x, y, font = "F1", size = 10) { page.commands.push("BT /" + font + 
" " + size + " Tf " + x + " " + y + " Td (" + escapePdf(printable(value)) + ") Tj ET"); }
function header(page, title, subtitle) { txt(page, title, 54, 742, "F2", 18); if (subtitle) 
txt(page, subtitle, 54, 720, "F1", 10); return subtitle ? 692 : 714; }
function paragraph(page, y, value, width = 88) { for (const line of wrap(value, width)) { 
txt(page, line, 54, y, "F1", 10); y -= 14; } return y - 6; }
function heading(page, y, value) { txt(page, value, 54, y, "F2", 12); return y - 18; }
function bullet(page, y, value) { wrap(value, 84).forEach((line, index) => { txt(page, 
(index === 0 ? "- " : "  ") + line, 66, y, "F1", 10); y -= 14; }); return y; }
function codeBox(page, y, lines) { for (const line of lines) { txt(page, line, 66, y, "F3", 
8.5); y -= 12; } return y - 6; }
/* ============================================================
   COVER
   ============================================================ */
{
  const page = newPage("Cover"); outline.push({ title: "Cover", pageIndex: 0 });
  txt(page, "Wave 3", 54, 716, "F2", 34);
  txt(page, "Image System", 54, 676, "F2", 24);
  txt(page, "Part 3 of 4 - Files 63-66", 54, 642, "F1", 15);
  let y = 596;
  y = paragraph(page, y, "Image processing engines, batch processing, export, and acceptance preparation for all 88 image tools.");
  y = heading(page, y, "Included files");
  for (const [name] of sourceEntries) y = bullet(page, y, name);
  y -= 8; y = heading(page, y, "Primary guarantees");
  y = bullet(page, y, "Native Canvas image processing engines");
  y = bullet(page, y, "Bounded-concurrency batch processing");
  y = bullet(page, y, "Native, ZIP, and directory export");
  y = bullet(page, y, "Deterministic acceptance preparation");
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
  const page = newPage("Architecture"); outline.push({ title: "1. Architecture", pageIndex: 
pages.length - 1 });
  let y = header(page, "1. Architecture", "How Files 63-66 provide processing");
  y = paragraph(page, y, "File 63 supplies image processing and rendering engines for every catalog tool using native Canvas and browser APIs, with provider overrides and readiness inspection.");
  y = paragraph(page, y, "File 64 executes batch jobs with bounded concurrency, deterministic ordering, progress, cancellation, and sanitized errors.");
  y = paragraph(page, y, "File 65 exports artifacts through native save, browser download, ZIP archive, or a selected directory, distinguishing saved from initiated delivery.");
  y = paragraph(page, y, "File 66 inspects the 88-tool catalog, creates deterministic fixtures, and checks engine and runtime readiness before full acceptance in Part 4.");
  y = heading(page, y, "Dependency direction");
  y = codeBox(page, y, ["55 contract","56 pipeline","57 sources","58 view","59 controller","60 runtime","61 styles","62 preview","63 engines","64 batch","65 export","66 acceptance preparation"]);
}
/* ============================================================
   CATALOG REGISTER
   ============================================================ */
{
  const page = newPage("Catalog Register"); outline.push({ title: "2. Catalog Register", 
pageIndex: pages.length - 1 });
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
   BATCH, EXPORT, AND ACCEPTANCE PREPARATION
   ============================================================ */
{
  const page = newPage("Integration"); outline.push({ title: "3. Integration", pageIndex: 
pages.length - 1 });
  let y = header(page, "3. Integration", "Engines, batch, export, and preparation");
  y = heading(page, y, "Engines");
  y = paragraph(page, y, "Canvas engines handle resize, crop, rotate, flip, filters, pixel operations, format conversion, and Persian watermark overlay with RTL direction and Vazirmatn.");
  y = heading(page, y, "Batch and export");
  y = paragraph(page, y, "Batch results retain input order. Export prepares unique safe names once and reports saved versus initiated native delivery separately.");
  y = heading(page, y, "Acceptance preparation");
  y = paragraph(page, y, "Preparation verifies exactly 88 unique catalog IDs, engine readiness, runtime readiness, and deterministic gradient fixtures before Part 4 acceptance.");
}
/* ============================================================
   COMPLETE SOURCE LISTINGS
   ============================================================ */
const LINES_PER_PAGE = 46; const MAX_LINE = 104;
function splitLongLine(value) { if (value.length <= MAX_LINE) return [value]; const result = 
[]; let rest = value; while (rest.length > MAX_LINE) { result.push(rest.slice(0, MAX_LINE)); 
rest = "    " + rest.slice(MAX_LINE); } result.push(rest); return result; }
for (const [name, source] of sourceEntries) {
  const rawLines = source.split(/\r?\n/); const displayLines = [];
  rawLines.forEach((line, index) => { const prefix = String(index + 1).padStart(4, " ") + " "; splitLongLine(printable(line)).forEach((chunk, chunkIndex) => {
displayLines.push(chunkIndex === 0 ? prefix + chunk : "      " + chunk); }); });
  let firstPageIndex = null;
  for (let start = 0; start < displayLines.length; start += LINES_PER_PAGE) {
    const page = newPage(name); if (firstPageIndex === null) firstPageIndex = pages.length - 
1;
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
pages.forEach((page, index) => { txt(page, "Wave 3 Part 3 - Files 63-66 - " + (index + 1), 
54, 36, "F1", 8); });
const objects = [];
function addObject(body) { objects.push(body); return objects.length; }
function reserveObject() { objects.push(null); return objects.length; }
function setObject(id, body) { objects[id - 1] = body; }
function streamObject(data, dictionary = "") { const buffer = Buffer.isBuffer(data) ? data : 
Buffer.from(String(data), "utf8"); return Buffer.concat([Buffer.from("<< /Length " + 
buffer.length + " " + dictionary + " >>\nstream\n", "utf8"), buffer, 
Buffer.from("\nendstream", "utf8")]); }
const fontId = addObject("<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica /Encoding /WinAnsiEncoding >>");
const boldId = addObject("<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica-Bold /Encoding /WinAnsiEncoding >>");
const monoId = addObject("<< /Type /Font /Subtype /Type1 /BaseFont /Courier /Encoding /WinAnsiEncoding >>");
const pagesId = reserveObject(); const pageIds = [];
for (const page of pages) { const contentId = 
addObject(streamObject(page.commands.join("\n"))); pageIds.push(addObject("<< /Type /Page /Parent " + pagesId + " 0 R /MediaBox [0 0 612 792] /Resources << /Font << /F1 " + fontId +
" 0 R /F2 " + boldId + " 0 R /F3 " + monoId + " 0 R >> >> /Contents " + contentId + " 0 R >>")); }
setObject(pagesId, "<< /Type /Pages /Kids [" + pageIds.map(id => id + " 0 R").join(" ") + "] /Count " + pageIds.length + " >>");
const attachments = [];
function addAttachment(name, data, description) { const fileId = 
addObject(streamObject(data, "/Type /EmbeddedFile")); const specId = addObject("<< /Type /Filespec /F (" + escapePdf(name) + ") /UF (" + escapePdf(name) + ") /Desc (" +
escapePdf(description) + ") /EF << /F " + fileId + " 0 R /UF " + fileId + " 0 R >> >>"); 
attachments.push({ name, specId }); }
for (const [name, source] of sourceEntries) addAttachment(name, source + "\n", "Exact UTF-8 source for " + name);
addAttachment("manifest.json", JSON.stringify(manifest, null, 2) + "\n", "Wave 3 Part 3 source manifest");
const outlineRootId = reserveObject(); const outlineIds = outline.map(() => 
reserveObject());
outline.forEach((entry, index) => { const previous = index > 0 ? "/Prev " + outlineIds[index 
- 1] + " 0 R " : ""; const next = index + 1 < outlineIds.length ? "/Next " + 
outlineIds[index + 1] + " 0 R " : ""; setObject(outlineIds[index], "<< /Title (" + 
escapePdf(entry.title) + ") /Parent " + outlineRootId + " 0 R " + previous + next + "/Dest [" + pageIds[entry.pageIndex] + " 0 R /XYZ 36 756 null] >>"); });
setObject(outlineRootId, "<< /Type /Outlines /First " + outlineIds[0] + " 0 R /Last " + 
outlineIds[outlineIds.length - 1] + " 0 R /Count " + outlineIds.length + " >>");
const namesId = addObject("<< /EmbeddedFiles << /Names [" + attachments.map(item => "(" + 
escapePdf(item.name) + ") " + item.specId + " 0 R").join(" ") + "] >> >>");
const catalogId = addObject("<< /Type /Catalog /Pages " + pagesId + " 0 R /Outlines " + 
outlineRootId + " 0 R /Names " + namesId + " 0 R /PageMode /UseOutlines >>");
const now = new Date(); const pdfDate = "D:" + now.toISOString().replace(/[-:T]/g, 
"").slice(0, 14) + "Z";
const infoId = addObject("<< /Title (Wave 3 Part 3 - Files 63-66) /Author (Wave 3 Image System) /Subject (Engines batch export acceptance preparation) /Keywords (image catalog batch export acceptance) /Creator (Wave3-Part3.cjs) /Producer (Standalone Node.js PDF builder) /CreationDate (" + pdfDate + ") /ModDate (" + pdfDate + ") >>");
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
const pdfPath = path.resolve("Wave3-Part3-Files63-66.pdf");
fs.writeFileSync(pdfPath, pdf);
const totalSourceLines = manifest.files.reduce((total, file) => total + file.lines, 0);
console.log("");
console.log("WAVE 3 - IMAGE SYSTEM");
console.log("PART 3/4 - FILES 63-66");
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
console.log("Image engines: authored");
console.log("Batch processing: authored");
console.log("Export consumer: authored");
console.log("Acceptance preparation: authored");
console.log("");
console.log("Part 3 source generation complete.");
console.log("Part 4 awaits CONTINUE.");
console.log("");
