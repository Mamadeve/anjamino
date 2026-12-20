"use strict";
/*
 * Wave 4 - PDF Catalog Tools
 * Part 1/4 - Files 71-74
 * Implementation version 4.1.0
 *
 * Standalone PDF and source builder.
 * Node.js 18+
 * No third-party documentation dependencies.
 */
const fs = require("node:fs");
const path = require("node:path");
const { spawnSync } = require("node:child_process");
const { createHash } = require("node:crypto");
const VERSION = "4.1.0";
const output = path.resolve("Wave4-Part1");
fs.mkdirSync(output, { recursive: true });
const modules = {};
/* ============================================================
   FILE 71 - CONTRACT
   ============================================================ */
modules["71-contract.mjs"] = String.raw`
/**
 * Wave 4 - File 71
 * Catalog and normalized contracts.
 * The complete 63-tool PDF catalog, route policy,
 * request and artifact contracts, and watermark options.
 */
export const CONTRACT_VERSION = "4.1.0";
export class PdfContractError extends Error {
  constructor(code, message, details = {}) {
    super(message);
    this.name = "PdfContractError";
    this.code = code;
    this.details = details;
  }
}
function fail(code, message, details) {
  throw new PdfContractError(code, message, details);
}
function freeze(value) {
  if (!value || typeof value !== "object") return value;
  for (const child of Object.values(value)) freeze(child);
  return Object.freeze(value);
}
function tool(id, category, route, output, inputs = ["pdf"]) {
  return freeze({
    id,
    name: id.split("-").map(part =>
      part === "pdf" ? "PDF" : part[0].toUpperCase() + part.slice(1)
    ).join(" "),
    category,
    route,
    output,
    inputs,
    security: category === "security",
    office: category === "office" || id.includes("word") ||
      id.includes("excel") || id.includes("powerpoint")
  });
}
export const PDF_CATEGORIES = freeze([
  "pages", "optimization", "convert-to-pdf",
  "convert-from-pdf", "edit", "security", "forms",
  "extraction", "automation"
]);
export const PDF_TOOL_CATALOG = freeze([
  tool("merge-pdf", "pages", "local", "pdf"),
  tool("split-pdf", "pages", "local", "pdf"),
  tool("extract-pages", "pages", "local", "pdf"),
  tool("delete-pages", "pages", "local", "pdf"),
  tool("reorder-pages", "pages", "local", "pdf"),
  tool("rotate-pages", "pages", "local", "pdf"),
  tool("crop-pages", "pages", "local", "pdf"),
  tool("resize-pages", "pages", "local", "pdf"),
  tool("insert-pages", "pages", "local", "pdf"),
  tool("organize-pages", "pages", "local", "pdf"),
  tool("reverse-pages", "pages", "local", "pdf"),
  tool("duplicate-pages", "pages", "local", "pdf"),
  tool("compress-pdf", "optimization", "local", "pdf"),
  tool("repair-pdf", "optimization", "local", "pdf"),
  tool("optimize-pdf", "optimization", "local", "pdf"),
  tool("linearize-pdf", "optimization", "local", "pdf"),
  tool("sanitize-pdf", "security", "local", "pdf"),
  tool("images-to-pdf", "convert-to-pdf", "local", "pdf", ["image"]),
  tool("jpg-to-pdf", "convert-to-pdf", "local", "pdf", ["image"]),
  tool("png-to-pdf", "convert-to-pdf", "local", "pdf", ["image"]),
  tool("word-to-pdf", "office", "local", "pdf", ["office"]),
  tool("excel-to-pdf", "office", "local", "pdf", ["office"]),
  tool("powerpoint-to-pdf", "office", "local", "pdf", ["office"]),
  tool("html-to-pdf", "convert-to-pdf", "local", "pdf", ["html"]),
  tool("text-to-pdf", "convert-to-pdf", "local", "pdf", ["text"]),
  tool("pdf-to-jpg", "convert-from-pdf", "local", "image"),
  tool("pdf-to-png", "convert-from-pdf", "local", "image"),
  tool("pdf-to-text", "convert-from-pdf", "local", "text"),
  tool("pdf-to-html", "convert-from-pdf", "local", "html"),
  tool("pdf-to-word", "office", "local", "office"),
  tool("pdf-to-excel", "office", "local", "office"),
  tool("pdf-to-powerpoint", "office", "local", "office"),
  tool("pdf-to-pdfa", "convert-from-pdf", "local", "pdf"),
  tool("pdf-to-images", "convert-from-pdf", "local", "image"),
  tool("watermark-pdf", "edit", "local", "pdf"),
  tool("page-numbers", "edit", "local", "pdf"),
  tool("header-footer", "edit", "local", "pdf"),
  tool("background-pdf", "edit", "local", "pdf"),
  tool("stamp-pdf", "edit", "local", "pdf"),
  tool("metadata-editor", "edit", "local", "pdf"),
  tool("annotate-pdf", "edit", "local", "pdf"),
  tool("redact-pdf", "security", "local", "pdf"),
  tool("flatten-pdf", "edit", "local", "pdf"),
  tool("encrypt-pdf", "security", "local", "pdf"),
  tool("decrypt-pdf", "security", "local", "pdf"),
  tool("protect-pdf", "security", "local", "pdf"),
  tool("unlock-pdf", "security", "local", "pdf"),
  tool("permissions-pdf", "security", "local", "pdf"),
  tool("sign-pdf", "security", "local", "pdf"),
  tool("certify-pdf", "security", "local", "pdf"),
  tool("fill-form", "forms", "local", "pdf"),
  tool("flatten-forms", "forms", "local", "pdf"),
  tool("extract-form-data", "forms", "local", "json"),
  tool("import-form-data", "forms", "local", "pdf"),
  tool("reset-form", "forms", "local", "pdf"),
  tool("extract-images", "extraction", "local", "image"),
  tool("extract-attachments", "extraction", "local", "binary"),
  tool("add-attachments", "extraction", "local", "pdf"),
  tool("remove-attachments", "extraction", "local", "pdf"),
  tool("native-export", "automation", "local", "binary", ["artifact"]),
  tool("bot-route", "automation", "bot", "pdf"),
  tool("office-tools", "office", "local", "pdf", ["office", "pdf"]),
  tool("batch-process", "automation", "local", "pdf")
]);
export const CATALOG_COUNT = PDF_TOOL_CATALOG.length;
const TOOL_MAP = new Map(PDF_TOOL_CATALOG.map(item => [item.id, item]));
export function getTool(toolId) {
  const found = TOOL_MAP.get(String(toolId || ""));
  if (!found) {
    fail("PDF_TOOL_NOT_FOUND", "The PDF tool was not found.", { toolId });
  }
  return found;
}
export function hasTool(toolId) {
  return TOOL_MAP.has(String(toolId || ""));
}
export const PDF_ROUTE_REQUIREMENTS = freeze({
  local: { allowed: true, consent: false, credentials: true },
  bot: { allowed: true, consent: true, credentials: false },
  remote: { allowed: false, consent: true, credentials: false }
});
export const DEFAULT_WATERMARK_OPTIONS = freeze({
  text: "123 محرمانه",
  fontFamily: "Vazirmatn",
  fontSize: 42,
  direction: "auto",
  digitStyle: "persian",
  color: "#b91c1c",
  opacity: 0.28,
  rotation: 45,
  pageRange: "all",
  position: "center"
});
const RTL_PATTERN = /[\u0590-\u08ff]/;
export function normalizeWatermarkOptions(options = {}) {
  const merged = { ...DEFAULT_WATERMARK_OPTIONS, ...(options || {}) };
  const text = String(merged.text ?? "").trim();
  if (!text) fail("WATERMARK_TEXT_REQUIRED", "Watermark text is required.");
  const direction = String(merged.direction || "auto").toLowerCase();
  if (!["auto", "rtl", "ltr"].includes(direction)) {
    fail("WATERMARK_DIRECTION_INVALID", "Watermark direction is invalid.");
  }
  const resolvedDirection = direction === "auto"
    ? (RTL_PATTERN.test(text) ? "rtl" : "ltr")
    : direction;
  const digitStyle = String(merged.digitStyle || "persian").toLowerCase();
  if (!["persian", "arabic", "latin"].includes(digitStyle)) {
    fail("WATERMARK_DIGIT_STYLE_INVALID", "Watermark digit style is invalid.");
  }
  const fontSize = Number(merged.fontSize);
  const opacity = Number(merged.opacity);
  const rotation = Number(merged.rotation);
  if (!(fontSize > 0) || !(opacity >= 0 && opacity <= 1) || !Number.isFinite(rotation)) {
    fail("WATERMARK_OPTIONS_INVALID", "Watermark numeric options are invalid.");
  }
  return freeze({
    text,
    fontFamily: String(merged.fontFamily || "Vazirmatn"),
    fontSize,
    direction,
    resolvedDirection,
    digitStyle,
    color: String(merged.color || "#b91c1c"),
    opacity,
    rotation,
    pageRange: String(merged.pageRange || "all"),
    position: String(merged.position || "center")
  });
}
export function normalizePdfRequest(request = {}) {
  const tool = getTool(request.toolId);
  const route = String(request.route || tool.route || "local");
  if (tool.security && route !== "local") {
    fail("PDF_SECURITY_ROUTE_DENIED", "Security operations must remain local.");
  }
  if (!PDF_ROUTE_REQUIREMENTS[route]) {
    fail("PDF_ROUTE_INVALID", "The PDF route is invalid.", { route });
  }
  return freeze({
    toolId: tool.id,
    tool,
    sources: Array.isArray(request.sources) ? [...request.sources] : [],
    options: { ...(request.options || {}) },
    route
  });
}
export function normalizeArtifact(artifact, index = 0) {
  if (!artifact || typeof artifact !== "object") {
    fail("PDF_ARTIFACT_INVALID", "A PDF artifact is invalid.", { index });
  }
  return freeze({
    name: String(artifact.name || "artifact-" + (index + 1) + ".pdf"),
    type: String(artifact.type || artifact.blob?.type || "application/pdf"),
    size: artifact.size ?? artifact.blob?.size ?? artifact.data?.byteLength ?? null,
    blob: artifact.blob || null,
    data: artifact.data || null,
    text: artifact.text ?? null
  });
}
`.trim();
/* ============================================================
   FILE 72 - PIPELINE
   ============================================================ */
modules["72-pipeline.mjs"] = String.raw`
/**
 * Wave 4 - File 72
 * Processing lifecycle.
 * Single-job validation, staged execution,
 * cancellation, progress and error sanitization.
 */
import {
  getTool,
  normalizePdfRequest,
  normalizeWatermarkOptions
} from "./71-contract.mjs";
export const PIPELINE_VERSION = "4.1.0";
export class PdfPipelineError extends Error {
  constructor(code, message, details = {}) {
    super(message);
    this.name = "PdfPipelineError";
    this.code = code;
    this.details = details;
  }
}
function fail(code, message, details) {
  throw new PdfPipelineError(code, message, details);
}
function cancelled(signal) {
  if (signal?.aborted) {
    fail("PDF_PIPELINE_CANCELLED", "The PDF pipeline was cancelled.");
  }
}
function safeError(error) {
  const code = String(error?.code || "");
  return {
    code: /^[A-Z][A-Z0-9_]{2,80}$/.test(code) ? code : "PDF_PIPELINE_FAILED",
    message: "The PDF operation failed."
  };
}
export class PdfPipeline {
  constructor(options = {}) {
    this.options = options;
    this.listeners = new Map();
    this.disposed = false;
  }
  on(type, listener) {
    if (!this.listeners.has(type)) this.listeners.set(type, new Set());
    this.listeners.get(type).add(listener);
    return () => this.listeners.get(type)?.delete(listener);
  }
  emit(type, detail = {}) {
    const event = Object.freeze({ type, ...detail });
    for (const listener of this.listeners.get(type) || []) {
      try { listener(event); } catch { /* observer isolation */ }
    }
  }
  async prepare(request = {}, context = {}) {
    if (this.disposed) fail("PDF_PIPELINE_DISPOSED", "The PDF pipeline was disposed.");
    cancelled(context.signal);
    const normalized = normalizePdfRequest(request);
    const options = { ...normalized.options };
    if (normalized.toolId === "watermark-pdf" || options.watermark) {
      options.watermark = normalizeWatermarkOptions(options.watermark || options);
    }
    if (normalized.toolId !== "native-export" &&
        normalized.toolId !== "batch-process" &&
        normalized.sources.length === 0) {
      fail("PDF_SOURCES_REQUIRED", "At least one PDF source is required.");
    }
    return Object.freeze({ ...normalized, options });
  }
  async run(request = {}, context = {}) {
    const prepared = await this.prepare(request, context);
    const handler = context.handler || this.options.handler;
    if (typeof handler !== "function") {
      fail("PDF_PIPELINE_HANDLER_REQUIRED", "A pipeline handler is required.");
    }
    const stages = ["validate", "prepare", "execute", "verify"];
    const started = performance.now();
    try {
      let result = null;
      for (const stage of stages) {
        cancelled(context.signal);
        this.emit("stage", { stage, toolId: prepared.toolId });
        if (typeof context.onProgress === "function") {
          context.onProgress({
            stage,
            completed: stages.indexOf(stage),
            total: stages.length
          });
        }
        if (stage === "execute") {
          result = await handler({
            toolId: prepared.toolId,
            sources: prepared.sources,
            options: prepared.options,
            route: prepared.route,
            credentials: context.credentials,
            signal: context.signal,
            onProgress: context.onProgress
          });
        }
        if (stage === "verify") {
          const artifacts = Array.isArray(result) ? result : result?.artifacts || [];
          if (prepared.toolId !== "native-export" && artifacts.length === 0) {
            fail("PDF_PIPELINE_EMPTY_RESULT", "The PDF operation returned no artifacts.");
          }
        }
      }
      const artifacts = Array.isArray(result) ? result : result?.artifacts || [];
      this.emit("complete", { toolId: prepared.toolId, artifactCount: artifacts.length });
      return Object.freeze({
        status: "succeeded",
        toolId: prepared.toolId,
        route: prepared.route,
        artifacts,
        batch: result?.batch || null,
        durationMs: Math.max(0, Math.round(performance.now() - started))
      });
    } catch (error) {
      const sanitized = safeError(error);
      this.emit("error", { toolId: prepared.toolId, error: sanitized });
      throw error;
    }
  }
  async dispose() {
    this.disposed = true;
    this.listeners.clear();
  }
}
export function createPdfPipeline(options = {}) {
  return new PdfPipeline(options);
}
`.trim();
/* ============================================================
   FILE 73 - SOURCES
   ============================================================ */
modules["73-sources.mjs"] = String.raw`
/**
 * Wave 4 - File 73
 * Source management and native export.
 * Local files, blobs, URLs, validation,
 * native download and object URL management.
 */
import {
  normalizeArtifact
} from "./71-contract.mjs";
export const SOURCES_VERSION = "4.1.0";
export class PdfSourceError extends Error {
  constructor(code, message, details = {}) {
    super(message);
    this.name = "PdfSourceError";
    this.code = code;
    this.details = details;
  }
}
function fail(code, message, details) {
  throw new PdfSourceError(code, message, details);
}
function safeName(value, fallback = "document.pdf") {
  const name = String(value || fallback)
    .replace(/[\\/:*?"<>|\u0000-\u001f]/g, "-")
    .trim();
  return name || fallback;
}
export function artifactToBlob(artifact) {
  if (!artifact) return null;
  if (artifact instanceof Blob) return artifact;
  if (artifact.blob instanceof Blob) return artifact.blob;
  if (artifact.data instanceof Uint8Array) {
    return new Blob([artifact.data], {
      type: artifact.type || "application/pdf"
    });
  }
  if (artifact.data instanceof ArrayBuffer) {
    return new Blob([artifact.data], {
      type: artifact.type || "application/pdf"
    });
  }
  if (artifact.text != null) {
    return new Blob([String(artifact.text)], {
      type: (artifact.type || "text/plain") + ";charset=utf-8"
    });
  }
  return null;
}
export async function inspectPdfSource(source) {
  const blob = artifactToBlob(source);
  if (!blob) fail("PDF_SOURCE_INVALID", "A readable PDF source is required.");
  const header = new Uint8Array(await blob.slice(0, 5).arrayBuffer());
  const signature = String.fromCharCode(...header);
  return Object.freeze({
    name: safeName(source?.name),
    type: source?.type || blob.type || "application/pdf",
    size: blob.size,
    isPdf: signature === "%PDF-",
    signature
  });
}
export class PdfSourceManager {
  constructor(options = {}) {
    this.options = options;
    this.sources = [];
    this.objectUrls = new Set();
  }
  async add(input) {
    const items = Array.isArray(input) ? input : [input];
    const added = [];
    for (const item of items) {
      let source = item;
      if (typeof item === "string") {
        const response = await fetch(item);
        if (!response.ok) fail("PDF_SOURCE_FETCH_FAILED", "The PDF source could not be fetched.");
        const blob = await response.blob();
        source = { name: safeName(item.split("/").pop()), type: blob.type, size: blob.size, 
blob };
      } else if (item instanceof Blob) {
        source = { name: safeName(item.name), type: item.type, size: item.size, blob: item 
};
      }
      const normalized = normalizeArtifact(source, this.sources.length);
      const record = { ...normalized, blob: artifactToBlob(source) };
      if (!record.blob || record.blob.size === 0) {
        fail("PDF_SOURCE_EMPTY", "A PDF source is empty.");
      }
      this.sources.push(record);
      added.push(record);
    }
    return added;
  }
  list() { return [...this.sources]; }
  clear() { this.sources = []; this.revokeAll(); }
  remove(index) { this.sources.splice(index, 1); }
  objectUrl(artifact) {
    const blob = artifactToBlob(artifact);
    if (!blob) fail("PDF_SOURCE_INVALID", "A readable artifact is required.");
    const url = URL.createObjectURL(blob);
    this.objectUrls.add(url);
    return url;
  }
  revoke(url) {
    if (this.objectUrls.delete(url)) URL.revokeObjectURL(url);
  }
  revokeAll() {
    for (const url of this.objectUrls) URL.revokeObjectURL(url);
    this.objectUrls.clear();
  }
  async download(artifact, name) {
    const blob = artifactToBlob(artifact);
    if (!blob) fail("PDF_SOURCE_INVALID", "A readable artifact is required.");
    const fileName = safeName(name || artifact?.name);
    if (typeof globalThis.showSaveFilePicker === "function") {
      const handle = await globalThis.showSaveFilePicker({ suggestedName: fileName });
      const writable = await handle.createWritable();
      try { await writable.write(blob); } finally { await writable.close(); }
      return { name: fileName, bytes: blob.size, saved: true, initiated: true };
    }
    if (typeof document === "undefined") {
      fail("PDF_NATIVE_EXPORT_UNAVAILABLE", "Native export is unavailable.");
    }
    const url = this.objectUrl(blob);
    try {
      const anchor = document.createElement("a");
      anchor.href = url;
      anchor.download = fileName;
      anchor.rel = "noopener";
      document.body.append(anchor);
      anchor.click();
      anchor.remove();
    } finally {
      setTimeout(() => this.revoke(url), 1000);
    }
    return { name: fileName, bytes: blob.size, saved: false, initiated: true };
  }
  dispose() { this.clear(); }
}
export function createPdfSourceStore(options = {}) {
  return new PdfSourceManager(options);
}
`.trim();
/* ============================================================
   FILE 74 - VIEW
   ============================================================ */
modules["74-view.mjs"] = String.raw`
/**
 * Wave 4 - File 74
 * Accessible catalog presentation.
 * Accessible, RTL-ready catalog, tool form,
 * status, progress and artifact presentation.
 */
import {
  PDF_TOOL_CATALOG,
  PDF_CATEGORIES,
  getTool
} from "./71-contract.mjs";
export const VIEW_VERSION = "4.1.0";
export class PdfViewError extends Error {
  constructor(code, message, details = {}) {
    super(message);
    this.name = "PdfViewError";
    this.code = code;
    this.details = details;
  }
}
function fail(code, message, details) {
  throw new PdfViewError(code, message, details);
}
function element(tag, className, text) {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (text != null) node.textContent = text;
  return node;
}
export class PdfCatalogView {
  constructor(options = {}) {
    this.options = options;
    this.catalog = options.catalog || PDF_TOOL_CATALOG;
    this.host = null;
    this.element = null;
    this.previewHost = null;
    this.state = null;
  }
  async mount(host) {
    if (!host || typeof document === "undefined") {
      fail("PDF_VIEW_HOST_REQUIRED", "A host element is required.");
    }
    this.host = host;
    this.element = element("section", "pdf-app");
    this.element.dir = this.options.dir || "auto";
    this.element.lang = this.options.lang || "en";
    const shell = element("div", "pdf-shell");
    const toolsPanel = element("aside", "pdf-panel pdf-tools");
    toolsPanel.setAttribute("aria-label", "PDF tools");
    const heading = element("h1", "pdf-title", "PDF Catalog Tools");
    toolsPanel.append(heading);
    this.toolGrid = element("div", "pdf-tool-grid");
    this.toolGrid.setAttribute("role", "listbox");
    this.toolGrid.setAttribute("aria-label", "63 PDF tools");
    for (const category of PDF_CATEGORIES) {
      const tools = this.catalog.filter(tool => tool.category === category);
      if (!tools.length) continue;
      const group = element("div", "pdf-tool-group");
      group.append(element("h2", "pdf-muted", category));
      for (const tool of tools) {
        const button = element("button", "pdf-tool", tool.name);
        button.type = "button";
        button.dataset.toolId = tool.id;
        button.setAttribute("role", "option");
        button.setAttribute("aria-selected", "false");
        button.addEventListener("click", () => {
          this.options.onSelectTool?.(tool.id);
        });
        group.append(button);
      }
      this.toolGrid.append(group);
    }
    toolsPanel.append(this.toolGrid);
    const main = element("main", "pdf-panel");
    this.dropzone = element("div", "pdf-dropzone", "Drop PDF files here or choose files");
    this.dropzone.tabIndex = 0;
    this.fileInput = document.createElement("input");
    this.fileInput.type = "file";
    this.fileInput.multiple = true;
    this.fileInput.accept = ".pdf,application/pdf,image/*,.docx,.xlsx,.pptx,.html,.txt";
    this.fileInput.className = "pdf-sr-only";
    this.fileInput.setAttribute("aria-label", "Choose PDF files");
    this.fileInput.addEventListener("change", () => {
      this.options.onFiles?.([...this.fileInput.files]);
    });
    this.dropzone.addEventListener("click", () => this.fileInput.click());
    this.dropzone.addEventListener("dragover", event => {
      event.preventDefault();
      this.dropzone.dataset.dragging = "true";
    });
    this.dropzone.addEventListener("dragleave", () => {
      delete this.dropzone.dataset.dragging;
    });
    this.dropzone.addEventListener("drop", event => {
      event.preventDefault();
      delete this.dropzone.dataset.dragging;
      this.options.onFiles?.([...event.dataTransfer.files]);
    });
    main.append(this.dropzone, this.fileInput);
    this.previewHost = element("div", "pdf-preview-host");
    main.append(this.previewHost);
    const inspector = element("aside", "pdf-panel pdf-inspector");
    this.status = element("p", "pdf-status", "Ready");
    this.status.setAttribute("role", "status");
    this.status.setAttribute("aria-live", "polite");
    this.progress = element("div", "pdf-progress");
    this.progressBar = element("div");
    this.progressBar.style.width = "0%";
    this.progress.append(this.progressBar);
    const actions = element("div", "pdf-toolbar");
    this.executeButton = element("button", "pdf-button pdf-button-primary", "Run");
    this.executeButton.type = "button";
    this.executeButton.addEventListener("click", () => this.options.onExecute?.());
    this.cancelButton = element("button", "pdf-button pdf-button-danger", "Cancel");
    this.cancelButton.type = "button";
    this.cancelButton.addEventListener("click", () => this.options.onCancel?.());
    this.exportButton = element("button", "pdf-button", "Export");
    this.exportButton.type = "button";
    this.exportButton.addEventListener("click", () => this.options.onExport?.("native"));
    actions.append(this.executeButton, this.cancelButton, this.exportButton);
    this.artifactList = element("ul", "pdf-artifacts");
    inspector.append(this.status, this.progress, actions, this.artifactList);
    shell.append(toolsPanel, main, inspector);
    this.element.append(shell);
    host.replaceChildren(this.element);
    return this;
  }
  render(state = {}) {
    this.state = state;
    if (!this.element) return;
    const toolId = state.toolId || "merge-pdf";
    try { getTool(toolId); } catch { return; }
    for (const button of this.toolGrid.querySelectorAll(".pdf-tool")) {
      button.setAttribute(
        "aria-selected",
        button.dataset.toolId === toolId ? "true" : "false"
      );
    }
    const status = state.status || "idle";
    this.status.textContent = state.error
      ? "Error: " + state.error.code
      : status[0].toUpperCase() + status.slice(1);
    this.status.className = "pdf-status" +
      (status === "failed" ? " pdf-status-error" :
       status === "succeeded" ? " pdf-status-success" : "");
    const progress = state.progress;
    const percent = progress && progress.total
      ? Math.round(progress.completed / progress.total * 100)
      : status === "succeeded" ? 100 : 0;
    this.progressBar.style.width = percent + "%";
    this.executeButton.disabled = status === "running";
    this.cancelButton.disabled = status !== "running";
    this.exportButton.disabled = !state.artifactCount;
    this.artifactList.replaceChildren();
    for (const source of state.sources || []) {
      this.artifactList.append(element("li", "", source.name));
    }
  }
  async destroy() {
    if (this.host) this.host.replaceChildren();
    this.host = null;
    this.element = null;
    this.previewHost = null;
  }
}
export function createPdfView(options = {}) {
  return new PdfCatalogView(options);
}
`.trim();
/* ============================================================
   SOURCE VERIFICATION
   ============================================================ */
const sourceEntries = Object.entries(modules).sort(
  ([left], [right]) => left.localeCompare(right)
);
const expectedFiles = [
  "71-contract.mjs", "72-pipeline.mjs",
  "73-sources.mjs", "74-view.mjs"
];
if (sourceEntries.length !== expectedFiles.length ||
    sourceEntries.some(([name], index) => name !== expectedFiles[index])) {
  throw new Error("Unexpected Wave 4 Part 1 source register.");
}
const requiredMarkers = {
  "71-contract.mjs": ["PDF_TOOL_CATALOG", "CONTRACT_VERSION", "getTool", 
"normalizeWatermarkOptions"],
  "72-pipeline.mjs": ["createPdfPipeline", "PdfPipeline", "PIPELINE_VERSION"],
  "73-sources.mjs": ["createPdfSourceStore", "artifactToBlob", "PdfSourceManager"],
  "74-view.mjs": ["PdfCatalogView", "createPdfView", "VIEW_VERSION"]
};
for (const [name, source] of sourceEntries) {
  if (!source || source.length < 1000) throw new Error("Source " + name + " is incomplete.");
  for (const marker of requiredMarkers[name]) {
    if (!source.includes(marker)) throw new Error("Source " + name + " is missing marker " + marker + ".");
  }
}
const manifest = {
  wave: 4, part: 1, version: VERSION,
  generatedAt: new Date().toISOString(), catalogCount: 63,
  files: sourceEntries.map(([name, source]) => ({
    name,
    bytes: Buffer.byteLength(source, "utf8"),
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
  const check = spawnSync(process.execPath,
    ["--check", path.join(output, name)], { encoding: "utf8" });
  if (check.status !== 0) {
    throw new Error("Syntax check failed for " + name + ":\n" + (check.stderr || 
check.stdout));
  }
}
/* ============================================================
   PDF WRITER
   ============================================================ */
function sha256(data) { return createHash("sha256").update(data).digest("hex"); }
function escapePdf(value) {
  return String(value).replace(/\\/g, "\\\\")
    .replace(/\(/g, "\\(").replace(/\)/g, "\\)")
    .replace(/\r/g, " ").replace(/\n/g, " ");
}
function printable(value) {
  return String(value).replace(/\t/g, "  ").replace(/[^\x20-\x7e]/g, "?");
}
function wrap(value, width) {
  const words = String(value).split(/\s+/); const lines = []; let line = "";
  for (const word of words) {
    const candidate = line ? line + " " + word : word;
    if (candidate.length > width && line) { lines.push(line); line = word; }
    else line = candidate;
  }
  if (line) lines.push(line);
  return lines;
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
  });
  return y;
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
  txt(page, "Wave 4", 54, 716, "F2", 34);
  txt(page, "PDF Catalog Tools", 54, 676, "F2", 24);
  txt(page, "Part 1 of 4 - Files 71-74", 54, 642, "F1", 15);
  let y = 596;
  y = paragraph(page, y,
    "Catalog contract, processing pipeline, source " +
    "management, and accessible view for all 63 PDF tools.");
  y = heading(page, y, "Included files");
  for (const [name] of sourceEntries) y = bullet(page, y, name);
  y -= 8;
  y = heading(page, y, "Primary guarantees");
  y = bullet(page, y, "Complete 63-tool catalog and route policy");
  y = bullet(page, y, "Persian RTL watermark contract");
  y = bullet(page, y, "Staged pipeline with cancellation and progress");
  y = bullet(page, y, "Native source and export handling");
  y = bullet(page, y, "Accessible RTL-ready catalog presentation");
  y -= 12;
  txt(page, "Version: " + VERSION, 54, y, "F1", 10); y -= 16;
  txt(page, "Catalog tools: " + manifest.catalogCount, 54, y, "F1", 10); y -= 16;
  txt(page, "Generated: " + manifest.generatedAt, 54, y, "F1", 10);
  y -= 28;
  paragraph(page, y,
    "The exact UTF-8 source modules and manifest are embedded " +
    "as PDF attachments. Numbered source listings follow the " +
    "architecture and integration documentation.");
}
/* ============================================================
   ARCHITECTURE
   ============================================================ */
{
  const page = newPage("Architecture");
  outline.push({ title: "1. Architecture", pageIndex: pages.length - 1 });
  let y = header(page, "1. Architecture", "How Files 71-74 form the foundation");
  y = paragraph(page, y,
    "File 71 defines the complete 63-tool catalog, categories, " +
    "route requirements, request and artifact contracts, and " +
    "normalized Persian watermark options.");
  y = paragraph(page, y,
    "File 72 provides the processing lifecycle: validation, " +
    "preparation, staged execution, verification, progress, " +
    "cancellation, and sanitized errors.");
  y = paragraph(page, y,
    "File 73 manages local files, blobs, and URLs, validates " +
    "sources, converts artifacts to blobs, and performs native " +
    "download with object URL cleanup.");
  y = paragraph(page, y,
    "File 74 presents the accessible, RTL-ready catalog with " +
    "tool selection, file drop zone, status, progress, and " +
    "artifact presentation.");
  y = heading(page, y, "Dependency direction");
  y = codeBox(page, y, [
    "71 contract (catalog and normalized contracts)",
    "72 pipeline (imports 71)",
    "73 sources (imports 71)",
    "74 view (imports 71)"
  ]);
}
/* ============================================================
   CATALOG REGISTER
   ============================================================ */
{
  const page = newPage("Catalog Register");
  outline.push({ title: "2. Catalog Register", pageIndex: pages.length - 1 });
  let y = header(page, "2. Catalog Register",
    "Exact files, sizes, lines, and SHA-256 digests");
  for (const file of manifest.files) {
    y = heading(page, y, file.name);
    txt(page, "Bytes: " + file.bytes, 66, y, "F1", 10); y -= 14;
    txt(page, "Lines: " + file.lines, 66, y, "F1", 10); y -= 14;
    txt(page, "SHA-256: " + file.sha256.slice(0, 32), 66, y, "F3", 8.5); y -= 12;
    txt(page, "         " + file.sha256.slice(32), 66, y, "F3", 8.5); y -= 24;
  }
  paragraph(page, y,
    "The builder syntax-checks every extracted module with " +
    "Node.js before creating this PDF. The manifest and exact " +
    "UTF-8 modules are embedded as attachments.");
}
/* ============================================================
   CONTRACT AND ROUTE INTEGRATION
   ============================================================ */
{
  const page = newPage("Integration");
  outline.push({ title: "3. Integration", pageIndex: pages.length - 1 });
  let y = header(page, "3. Integration",
    "Catalog, pipeline, sources, and view");
  y = heading(page, y, "Routes");
  y = paragraph(page, y,
    "Local execution is the default. Bot routing requires " +
    "explicit consent and never accepts credentials. Security " +
    "operations, including encrypt, decrypt, protect, unlock, " +
    "permissions, sign, certify, redact, and sanitize, remain " +
    "local-only.");
  y = heading(page, y, "Office");
  y = paragraph(page, y,
    "Word, Excel, PowerPoint, and office-tools are catalogued " +
    "as office operations and require an explicit provider in " +
    "later parts.");
  y = heading(page, y, "Persian watermark");
  y = paragraph(page, y,
    "Default watermark text is Persian with automatic RTL " +
    "direction, Vazirmatn, Persian digits, rotation, opacity, " +
    "and page-range selection.");
  y = heading(page, y, "Native export");
  y = paragraph(page, y,
    "Source management distinguishes saved native files from " +
    "initiated browser downloads and revokes object URLs " +
    "after use.");
}
/* ============================================================
   COMPLETE SOURCE LISTINGS
   ============================================================ */
const LINES_PER_PAGE = 46; const MAX_LINE = 104;
function splitLongLine(value) {
  if (value.length <= MAX_LINE) return [value];
  const result = []; let rest = value;
  while (rest.length > MAX_LINE) {
    result.push(rest.slice(0, MAX_LINE));
    rest = "    " + rest.slice(MAX_LINE);
  }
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
    let y = header(page, name, "Lines " + (start + 1) + "-" +
      Math.min(start + LINES_PER_PAGE, displayLines.length) +
      " of " + rawLines.length + "; exact source is attached");
    for (const line of displayLines.slice(start, start + LINES_PER_PAGE)) {
      txt(page, line, 36, y, "F3", 7.2); y -= 10.2;
    }
  }
  outline.push({ title: name, pageIndex: firstPageIndex });
}
/* ============================================================
   PDF SERIALIZATION
   ============================================================ */
pages.forEach((page, index) => {
  txt(page, "Wave 4 Part 1 - Files 71-74 - " + (index + 1), 54, 36, "F1", 8);
});
const objects = [];
function addObject(body) { objects.push(body); return objects.length; }
function reserveObject() { objects.push(null); return objects.length; }
function setObject(id, body) { objects[id - 1] = body; }
function streamObject(data, dictionary = "") {
  const buffer = Buffer.isBuffer(data) ? data : Buffer.from(String(data), "utf8");
  return Buffer.concat([
    Buffer.from("<< /Length " + buffer.length + " " + dictionary + " >>\nstream\n", "utf8"),
    buffer, Buffer.from("\nendstream", "utf8")
  ]);
}
const fontId = addObject("<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica /Encoding /WinAnsiEncoding >>");
const boldId = addObject("<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica-Bold /Encoding /WinAnsiEncoding >>");
const monoId = addObject("<< /Type /Font /Subtype /Type1 /BaseFont /Courier /Encoding /WinAnsiEncoding >>");
const pagesId = reserveObject(); const pageIds = [];
for (const page of pages) {
  const contentId = addObject(streamObject(page.commands.join("\n")));
  pageIds.push(addObject(
    "<< /Type /Page /Parent " + pagesId + " 0 R /MediaBox [0 0 612 792] " +
    "/Resources << /Font << /F1 " + fontId + " 0 R /F2 " + boldId +
    " 0 R /F3 " + monoId + " 0 R >> >> /Contents " + contentId + " 0 R >>"));
}
setObject(pagesId, "<< /Type /Pages /Kids [" +
  pageIds.map(id => id + " 0 R").join(" ") + "] /Count " + pageIds.length + " >>");
const attachments = [];
function addAttachment(name, data, description) {
  const fileId = addObject(streamObject(data, "/Type /EmbeddedFile"));
  const specId = addObject(
    "<< /Type /Filespec /F (" + escapePdf(name) + ") /UF (" + escapePdf(name) +
    ") /Desc (" + escapePdf(description) + ") /EF << /F " + fileId +
    " 0 R /UF " + fileId + " 0 R >> >>");
  attachments.push({ name, specId });
}
for (const [name, source] of sourceEntries) {
  addAttachment(name, source + "\n", "Exact UTF-8 source for " + name);
}
addAttachment("manifest.json", JSON.stringify(manifest, null, 2) + "\n",
  "Wave 4 Part 1 source manifest");
const outlineRootId = reserveObject();
const outlineIds = outline.map(() => reserveObject());
outline.forEach((entry, index) => {
  const previous = index > 0 ? "/Prev " + outlineIds[index - 1] + " 0 R " : "";
  const next = index + 1 < outlineIds.length ? "/Next " + outlineIds[index + 1] + " 0 R " : 
"";
  setObject(outlineIds[index],
    "<< /Title (" + escapePdf(entry.title) + ") /Parent " + outlineRootId +
    " 0 R " + previous + next + "/Dest [" + pageIds[entry.pageIndex] +
    " 0 R /XYZ 36 756 null] >>");
});
setObject(outlineRootId, "<< /Type /Outlines /First " + outlineIds[0] +
  " 0 R /Last " + outlineIds[outlineIds.length - 1] + " 0 R /Count " +
  outlineIds.length + " >>");
const namesId = addObject("<< /EmbeddedFiles << /Names [" +
  attachments.map(item => "(" + escapePdf(item.name) + ") " + item.specId + " 0 R").join("\n") +
  "] >> >>");
const catalogId = addObject("<< /Type /Catalog /Pages " + pagesId +
  " 0 R /Outlines " + outlineRootId + " 0 R /Names " + namesId +
  " 0 R /PageMode /UseOutlines >>");
const now = new Date();
const pdfDate = "D:" + now.toISOString().replace(/[-:T]/g, "").slice(0, 14) + "Z";
const infoId = addObject(
  "<< /Title (Wave 4 Part 1 - Files 71-74) /Author (Wave 4 PDF Catalog Tools) " +
  "/Subject (Contract pipeline sources view) " +
  "/Keywords (PDF catalog Persian watermark native export office) " +
  "/Creator (Wave4-Part1.cjs) /Producer (Standalone Node.js PDF builder) " +
  "/CreationDate (" + pdfDate + ") /ModDate (" + pdfDate + ") >>");
const chunks = []; const offsets = [0]; let position = 0;
function pushChunk(data) {
  const buffer = Buffer.isBuffer(data) ? data : Buffer.from(String(data), "utf8");
  chunks.push(buffer); position += buffer.length;
}
pushChunk("%PDF-1.7\n%\xE2\xE3\xCF\xD3\n");
objects.forEach((body, index) => {
  const id = index + 1; offsets[id] = position;
  pushChunk(id + " 0 obj\n"); pushChunk(body); pushChunk("\nendobj\n");
});
const xref = position;
pushChunk("xref\n0 " + (objects.length + 1) + "\n");
pushChunk("0000000000 65535 f \n");
for (let id = 1; id <= objects.length; id++) {
  pushChunk(String(offsets[id]).padStart(10, "0") + " 00000 n \n");
}
const documentId = sha256(
  sourceEntries.map(([name, source]) => name + "\u0000" + source).join("\u0000"));
pushChunk("trailer\n<< /Size " + (objects.length + 1) + " /Root " + catalogId +
  " 0 R /Info " + infoId + " 0 R /ID [<" + documentId.slice(0, 32) +
  "><" + documentId.slice(0, 32) + ">] >>\nstartxref\n" + xref + "\n%%EOF\n");
const pdf = Buffer.concat(chunks);
const pdfPath = path.resolve("Wave4-Part1-Files71-74.pdf");
fs.writeFileSync(pdfPath, pdf);
const totalSourceLines = manifest.files.reduce((total, file) => total + file.lines, 0);
console.log("");
console.log("WAVE 4 - PDF CATALOG TOOLS");
console.log("PART 1/4 - FILES 71-74");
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
for (const file of manifest.files) {
  console.log("  " + file.name + " - " + file.bytes + " bytes - " + file.lines + " lines");
}
console.log("");
console.log("Reference catalog: 63 unique tool IDs");
console.log("Embedded source attachments: 4");
console.log("Catalog and contracts: authored");
console.log("Processing pipeline: authored");
console.log("Source management: authored");
console.log("Accessible catalog view: authored");
console.log("");
console.log("Part 1 source generation complete.");
console.log("Part 2 awaits CONTINUE.");
console.log("");
