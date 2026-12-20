"use strict";
/*
 * Wave 4 - PDF Catalog Tools
 * Part 2/4 - Files 75-78
 * Implementation version 4.2.0
 *
 * Standalone PDF and source builder.
 * Node.js 18+
 * No third-party documentation dependencies.
 */
const fs = require("node:fs");
const path = require("node:path");
const { spawnSync } = require("node:child_process");
const { createHash } = require("node:crypto");
const VERSION = "4.2.0";
const output = path.resolve("Wave4-Part2");
fs.mkdirSync(output, { recursive: true });
const modules = {};
/* ============================================================
   FILE 75 - CONTROLLER
   ============================================================ */
modules["75-controller.mjs"] = String.raw`
/**
 * Wave 4 - File 75
 * Application controller.
 * Tool selection, document management, execution,
 * cancellation and export controls.
 */
import {
  PDF_TOOL_CATALOG,
  getTool,
  normalizeWatermarkOptions
} from "./71-contract.mjs";
import {
  createPdfView
} from "./74-view.mjs";
import {
  createPdfPreview
} from "./78-preview.mjs";
export const CONTROLLER_VERSION = "4.2.0";
export class PdfControllerError extends Error {
  constructor(code, message, details = {}) {
    super(message);
    this.name = "PdfControllerError";
    this.code = code;
    this.details = details;
  }
}
function fail(code, message, details) {
  throw new PdfControllerError(code, message, details);
}
function freeze(value) {
  if (!value || typeof value !== "object") return value;
  for (const child of Object.values(value)) freeze(child);
  return Object.freeze(value);
}
const SECURITY_IDS = new Set([
  "encrypt-pdf", "decrypt-pdf", "protect-pdf",
  "unlock-pdf", "permissions-pdf", "sign-pdf",
  "certify-pdf", "redact-pdf", "sanitize-pdf"
]);
export function createPdfController(options = {}) {
  const runtime = options.runtime || null;
  const executeTool = options.execute ||
    (runtime && runtime.execute
      ? (request, context) => runtime.execute(request, context)
      : null);
  const exportArtifacts = options.exportArtifacts || null;
  const listeners = new Map();
  let host = null;
  let view = null;
  let preview = null;
  let destroyed = false;
  let abortController = null;
  const state = {
    toolId: options.toolId || "merge-pdf",
    sources: [],
    options: {},
    status: "idle",
    progress: null,
    artifacts: [],
    error: null,
    route: "local"
  };
  getTool(state.toolId);
  function emit(type, detail = {}) {
    const event = freeze({ type, ...detail });
    for (const listener of listeners.get(type) || []) {
      try { listener(event); } catch { /* observer isolation */ }
    }
    for (const listener of listeners.get("*") || []) {
      try { listener(event); } catch { /* observer isolation */ }
    }
    if (typeof options.onEvent === "function") {
      try { options.onEvent(event); } catch { /* isolation */ }
    }
  }
  function snapshot() {
    return freeze({
      version: CONTROLLER_VERSION,
      toolId: state.toolId,
      tool: getTool(state.toolId),
      sourceCount: state.sources.length,
      sources: state.sources.map(source => ({
        name: source?.name || "document.pdf",
        type: source?.type || "application/pdf",
        size: source?.size ?? source?.blob?.size ?? null
      })),
      options: { ...state.options },
      status: state.status,
      progress: state.progress,
      artifactCount: state.artifacts.length,
      error: state.error,
      route: state.route,
      destroyed
    });
  }
  function render() {
    if (view && typeof view.render === "function") {
      view.render(snapshot());
    }
    emit("state", { state: snapshot() });
  }
  function assertAlive() {
    if (destroyed) {
      fail("PDF_CONTROLLER_DESTROYED", "The PDF controller was destroyed.");
    }
  }
  async function mount(nextHost) {
    assertAlive();
    host = nextHost || null;
    if (host && typeof document !== "undefined") {
      view = createPdfView({
        catalog: PDF_TOOL_CATALOG,
        onSelectTool: id => selectTool(id),
        onFiles: files => setSources(files),
        onExecute: () => execute(),
        onCancel: () => cancel(),
        onExport: mode => exportResults(mode)
      });
      if (typeof view.mount === "function") {
        await view.mount(host);
      } else if (view.element) {
        host.append(view.element);
      }
      preview = createPdfPreview({
        renderer: options.previewRenderer,
        watermark: state.options.watermark
      });
      if (typeof preview.mount === "function" && view.previewHost) {
        await preview.mount(view.previewHost);
      }
    }
    render();
    return controller;
  }
  function selectTool(toolId) {
    assertAlive();
    const tool = getTool(toolId);
    state.toolId = tool.id;
    state.route = SECURITY_IDS.has(tool.id) ? "local" : state.route;
    state.error = null;
    render();
    return snapshot();
  }
  function setSources(sources) {
    assertAlive();
    state.sources = Array.isArray(sources) ? [...sources] : [sources];
    state.artifacts = [];
    state.error = null;
    state.status = state.sources.length ? "ready" : "idle";
    render();
    return snapshot();
  }
  function addSources(sources) {
    return setSources([
      ...state.sources,
      ...(Array.isArray(sources) ? sources : [sources])
    ]);
  }
  function removeSource(index) {
    assertAlive();
    state.sources = state.sources.filter((_, i) => i !== index);
    render();
    return snapshot();
  }
  function setOptions(nextOptions = {}) {
    assertAlive();
    state.options = { ...state.options, ...nextOptions };
    if (state.toolId === "watermark-pdf" || nextOptions.watermark) {
      state.options.watermark = normalizeWatermarkOptions(
        nextOptions.watermark || state.options.watermark || {}
      );
      if (preview && typeof preview.setWatermark === "function") {
        preview.setWatermark(state.options.watermark);
      }
    }
    render();
    return snapshot();
  }
  function setRoute(route) {
    assertAlive();
    if (SECURITY_IDS.has(state.toolId) && route !== "local") {
      fail(
        "PDF_SECURITY_ROUTE_DENIED",
        "Security operations must remain local."
      );
    }
    state.route = route;
    render();
    return snapshot();
  }
  async function execute(request = {}, context = {}) {
    assertAlive();
    if (typeof executeTool !== "function") {
      fail(
        "PDF_CONTROLLER_EXECUTOR_REQUIRED",
        "A runtime executor is required."
      );
    }
    const toolId = request.toolId || state.toolId;
    getTool(toolId);
    const sources = request.sources || state.sources;
    if (!Array.isArray(sources) || sources.length === 0) {
      fail("PDF_SOURCES_REQUIRED", "At least one PDF source is required.");
    }
    abortController = new AbortController();
    const signal = context.signal || abortController.signal;
    state.status = "running";
    state.error = null;
    state.progress = { completed: 0, total: 1 };
    render();
    try {
      const result = await executeTool({
        toolId,
        sources,
        options: { ...state.options, ...(request.options || {}) },
        route: SECURITY_IDS.has(toolId) ? "local" : (request.route || state.route)
      }, {
        ...context,
        signal,
        onProgress: progress => {
          state.progress = progress;
          render();
          if (typeof context.onProgress === "function") {
            context.onProgress(progress);
          }
        }
      });
      state.artifacts = Array.isArray(result)
        ? result
        : result?.artifacts || [];
      state.status = "succeeded";
      state.progress = { completed: 1, total: 1 };
      render();
      emit("complete", { artifacts: state.artifacts });
      return result;
    } catch (error) {
      state.status = signal.aborted ? "cancelled" : "failed";
      state.error = {
        code: String(error?.code || "PDF_CONTROLLER_EXECUTION_FAILED"),
        message: "The PDF operation failed."
      };
      render();
      emit("error", { error: state.error });
      throw error;
    } finally {
      abortController = null;
    }
  }
  function cancel() {
    if (abortController) abortController.abort();
    if (runtime && typeof runtime.cancelAll === "function") {
      runtime.cancelAll();
    }
    state.status = "cancelled";
    render();
  }
  async function exportResults(mode = "native", exportOptions = {}) {
    assertAlive();
    if (!state.artifacts.length) {
      fail("PDF_EXPORT_ARTIFACTS_REQUIRED", "No artifacts are ready to export.");
    }
    if (typeof exportArtifacts !== "function") {
      fail("PDF_EXPORT_SERVICE_REQUIRED", "An export service is required.");
    }
    const result = await exportArtifacts(
      state.artifacts,
      { mode, ...exportOptions }
    );
    emit("export", { mode, result });
    return result;
  }
  function on(type, listener) {
    if (!listeners.has(type)) listeners.set(type, new Set());
    listeners.get(type).add(listener);
    return () => listeners.get(type)?.delete(listener);
  }
  async function destroy() {
    if (destroyed) return;
    cancel();
    destroyed = true;
    try { await preview?.destroy?.(); } catch { /* cleanup */ }
    try { await view?.destroy?.(); } catch { /* cleanup */ }
    listeners.clear();
    host = null;
    view = null;
    preview = null;
  }
  const controller = Object.freeze({
    version: CONTROLLER_VERSION,
    catalog: PDF_TOOL_CATALOG,
    mount,
    destroy,
    selectTool,
    setSources,
    addSources,
    removeSource,
    setOptions,
    setRoute,
    execute,
    cancel,
    exportResults,
    on,
    getState: snapshot,
    get preview() { return preview; },
    get view() { return view; }
  });
  return controller;
}
`.trim();
/* ============================================================
   FILE 76 - RUNTIME
   ============================================================ */
modules["76-runtime.mjs"] = String.raw`
/**
 * Wave 4 - File 76
 * Runtime and route dispatch.
 * Runtime integration, capability detection,
 * engine registration and routing.
 */
import {
  PDF_TOOL_CATALOG,
  PDF_ROUTE_REQUIREMENTS,
  getTool
} from "./71-contract.mjs";
import {
  createPdfPipeline
} from "./72-pipeline.mjs";
import {
  artifactToBlob
} from "./73-sources.mjs";
export const RUNTIME_VERSION = "4.2.0";
export class PdfRuntimeError extends Error {
  constructor(code, message, details = {}) {
    super(message);
    this.name = "PdfRuntimeError";
    this.code = code;
    this.details = details;
  }
}
function fail(code, message, details) {
  throw new PdfRuntimeError(code, message, details);
}
function freeze(value) {
  if (!value || typeof value !== "object") return value;
  for (const child of Object.values(value)) freeze(child);
  return Object.freeze(value);
}
const SECURITY_IDS = new Set([
  "encrypt-pdf", "decrypt-pdf", "protect-pdf",
  "unlock-pdf", "permissions-pdf", "sign-pdf",
  "certify-pdf", "redact-pdf", "sanitize-pdf"
]);
const OFFICE_IDS = new Set([
  "word-to-pdf", "excel-to-pdf", "powerpoint-to-pdf",
  "pdf-to-word", "pdf-to-excel", "pdf-to-powerpoint",
  "office-tools"
]);
const AUTOMATION_IDS = new Set([
  "native-export", "bot-route", "batch-process"
]);
function detectCapabilities(options) {
  const browser = typeof document !== "undefined";
  return freeze({
    preview: Boolean(options.previewRenderer || browser),
    office: options.office === true || Boolean(options.officeProvider),
    bot: Boolean(options.botAdapter),
    nativeExport: browser &&
      (typeof globalThis.showSaveFilePicker === "function" ||
       typeof URL?.createObjectURL === "function"),
    directoryExport: typeof globalThis.showDirectoryPicker === "function",
    crypto: Boolean(globalThis.crypto?.subtle)
  });
}
export function createPdfRuntime(options = {}) {
  const pipeline = options.pipeline || createPdfPipeline(options);
  const engines = new Map();
  const listeners = new Map();
  const active = new Set();
  let revision = 0;
  let disposed = false;
  const capabilities = detectCapabilities(options);
  const previewRenderer = options.previewRenderer || null;
  function emit(type, detail = {}) {
    const event = freeze({ type, revision, ...detail });
    for (const listener of listeners.get(type) || []) {
      try { listener(event); } catch { /* observer isolation */ }
    }
    for (const listener of listeners.get("*") || []) {
      try { listener(event); } catch { /* observer isolation */ }
    }
  }
  function assertAlive() {
    if (disposed) fail("PDF_RUNTIME_DISPOSED", "The PDF runtime was disposed.");
  }
  function registerEngine(toolId, handler) {
    assertAlive();
    getTool(toolId);
    if (typeof handler !== "function") {
      fail("PDF_ENGINE_INVALID", "An engine handler must be a function.", { toolId });
    }
    if (active.size > 0) {
      fail("PDF_RUNTIME_BUSY", "Engines cannot change while work is active.");
    }
    engines.set(toolId, handler);
    revision++;
    emit("engine-registered", { toolId });
    return runtime;
  }
  function registerEngines(register) {
    assertAlive();
    if (!register || typeof register !== "object") {
      fail("PDF_ENGINE_REGISTER_INVALID", "An engine register is required.");
    }
    if (active.size > 0) {
      fail("PDF_RUNTIME_BUSY", "Engines cannot change while work is active.");
    }
    const previous = new Map(engines);
    try {
      for (const [toolId, handler] of Object.entries(register)) {
        getTool(toolId);
        if (typeof handler !== "function") {
          fail("PDF_ENGINE_INVALID", "An engine handler must be a function.", { toolId });
        }
        engines.set(toolId, handler);
      }
    } catch (error) {
      engines.clear();
      for (const [toolId, handler] of previous) engines.set(toolId, handler);
      throw error;
    }
    revision++;
    emit("engines-registered", { count: engines.size });
    return runtime;
  }
  function readiness() {
    const expected = PDF_TOOL_CATALOG
      .map(tool => tool.id)
      .filter(id => !AUTOMATION_IDS.has(id));
    const missing = expected.filter(id => !engines.has(id));
    return freeze({
      version: RUNTIME_VERSION,
      revision,
      catalogCount: PDF_TOOL_CATALOG.length,
      engines: {
        expected: expected.length,
        registered: expected.length - missing.length,
        missing
      },
      capabilities,
      active: active.size,
      ready: missing.length === 0
    });
  }
  function resolveRoute(tool, request, context) {
    const route = request.route || tool.route || "local";
    if (SECURITY_IDS.has(tool.id) && route !== "local") {
      fail("PDF_SECURITY_ROUTE_DENIED", "Security operations must remain local.");
    }
    if (route === "bot") {
      if (context.remoteConsent !== true) {
        fail("BOT_CONSENT_REQUIRED", "Explicit consent is required for bot routing.");
      }
      if (SECURITY_IDS.has(tool.id) || AUTOMATION_IDS.has(tool.id) || context.credentials) {
        fail("BOT_TARGET_DENIED", "This operation cannot use the bot route.");
      }
      if (!options.botAdapter) {
        fail("BOT_ADAPTER_REQUIRED", "A bot adapter is required.");
      }
    }
    if (OFFICE_IDS.has(tool.id) && !capabilities.office && route === "local") {
      // The engine provider check produces the precise failure.
    }
    const requirement = PDF_ROUTE_REQUIREMENTS[route];
    if (requirement && requirement.allowed === false) {
      fail("PDF_ROUTE_DENIED", "The requested PDF route is denied.", { route });
    }
    return route;
  }
  async function execute(request = {}, context = {}) {
    assertAlive();
    const tool = getTool(request.toolId);
    const route = resolveRoute(tool, request, context);
    const sources = request.sources || [];
    if (!Array.isArray(sources) || sources.length === 0) {
      if (!AUTOMATION_IDS.has(tool.id)) {
        fail("PDF_SOURCES_REQUIRED", "At least one PDF source is required.");
      }
    }
    const controller = new AbortController();
    const signal = context.signal || controller.signal;
    const job = { toolId: tool.id, controller };
    active.add(job);
    emit("job-started", { toolId: tool.id, route });
    const started = performance.now();
    try {
      let result;
      if (route === "bot") {
        result = await options.botAdapter({
          toolId: tool.id,
          sources,
          options: request.options || {},
          signal
        });
      } else {
        const handler = engines.get(tool.id);
        if (typeof handler !== "function") {
          fail("PDF_ENGINE_MISSING", "No engine is registered for this tool.", { toolId: 
tool.id });
        }
        const prepared = pipeline && typeof pipeline.prepare === "function"
          ? await pipeline.prepare(request, { signal })
          : request;
        result = await handler({
          toolId: tool.id,
          sources: prepared.sources || sources,
          options: prepared.options || request.options || {},
          artifacts: request.artifacts,
          credentials: context.credentials,
          signal,
          onProgress: context.onProgress
        });
      }
      const artifacts = Array.isArray(result) ? result : result?.artifacts || [];
      emit("job-succeeded", { toolId: tool.id, route, artifactCount: artifacts.length });
      return freeze({
        status: "succeeded",
        toolId: tool.id,
        route,
        artifacts,
        batch: result?.batch || null,
        durationMs: Math.max(0, Math.round(performance.now() - started))
      });
    } catch (error) {
      emit("job-failed", {
        toolId: tool.id,
        route,
        code: String(error?.code || "PDF_RUNTIME_JOB_FAILED")
      });
      throw error;
    } finally {
      active.delete(job);
    }
  }
  async function executeBot(toolId, sources, botOptions = {}, context = {}) {
    return execute(
      { toolId, sources, options: botOptions, route: "bot" },
      context
    );
  }
  function cancelAll() {
    for (const job of active) job.controller.abort();
    emit("jobs-cancelled", { count: active.size });
  }
  function on(type, listener) {
    if (!listeners.has(type)) listeners.set(type, new Set());
    listeners.get(type).add(listener);
    return () => listeners.get(type)?.delete(listener);
  }
  async function dispose() {
    if (disposed) return;
    cancelAll();
    disposed = true;
    listeners.clear();
    engines.clear();
    if (pipeline && typeof pipeline.dispose === "function") {
      await pipeline.dispose();
    }
  }
  const runtime = Object.freeze({
    version: RUNTIME_VERSION,
    capabilities,
    previewRenderer,
    pipeline,
    get revision() { return revision; },
    get engines() { return Object.freeze(Object.fromEntries(engines)); },
    registerEngine,
    registerEngines,
    readiness,
    execute,
    executeBot,
    cancelAll,
    on,
    dispose,
    artifactToBlob
  });
  if (options.engines) registerEngines(options.engines);
  return runtime;
}
`.trim();
/* ============================================================
   FILE 77 - STYLES
   ============================================================ */
modules["77-styles.mjs"] = String.raw`
/**
 * Wave 4 - File 77
 * Responsive styles and themes.
 * Responsive layout, Persian RTL, themes,
 * accessibility and print styles.
 */
export const STYLES_VERSION = "4.2.0";
export class PdfStyleError extends Error {
  constructor(code, message, details = {}) {
    super(message);
    this.name = "PdfStyleError";
    this.code = code;
    this.details = details;
  }
}
function fail(code, message, details) {
  throw new PdfStyleError(code, message, details);
}
export const PDF_CSS = [
  ":root, .pdf-app { --pdf-bg:#f6f7f9; --pdf-panel:#fff; --pdf-text:#17202a; --pdf-muted:#5d6d7e; --pdf-border:#d5dbdb; --pdf-accent:#1a5276; --pdf-accent-text:#fff; --pdf-danger:#b03a2e; --pdf-success:#1e8449; --pdf-radius:12px; --pdf-shadow:0 8px 28px rgba(23,32,42,.12); }",
  ".pdf-app[data-theme='dark'] { --pdf-bg:#11161c; --pdf-panel:#1b242f; --pdf-text:#eef3f7; --pdf-muted:#aeb9c4; --pdf-border:#33414f; --pdf-accent:#5dade2; --pdf-accent-text:#0b1620; --pdf-shadow:0 8px 28px rgba(0,0,0,.4); }",
  ".pdf-app { box-sizing:border-box; min-height:100%; background:var(--pdf-bg); color:var(--pdf-text); font-family:Inter,system-ui,-apple-system,'Segoe UI',Tahoma,Arial,sans-serif; line-height:1.5; }",
  ".pdf-app *, .pdf-app *::before, .pdf-app *::after { box-sizing:border-box; }",
  ".pdf-app[dir='rtl'] { font-family:Vazirmatn,Tahoma,Inter,system-ui,sans-serif; }",
  ".pdf-shell { display:grid; grid-template-columns:300px minmax(0,1fr) 340px; gap:16px; max-width:1600px; margin:0 auto; padding:16px; }",
  ".pdf-panel { background:var(--pdf-panel); border:1px solid var(--pdf-border); border-radius:var(--pdf-radius); box-shadow:var(--pdf-shadow); padding:16px; }",
  ".pdf-toolbar { display:flex; flex-wrap:wrap; gap:8px; align-items:center; justify-content:space-between; }",
  ".pdf-title { font-size:1.25rem; font-weight:700; margin:0; }",
  ".pdf-muted { color:var(--pdf-muted); }",
  ".pdf-tool-grid { display:grid; grid-template-columns:repeat(auto-fill,minmax(150px,1fr)); gap:10px; }",
  ".pdf-tool { border:1px solid var(--pdf-border); border-radius:10px; background:transparent; color:inherit; padding:12px; text-align:start; cursor:pointer; }",
  ".pdf-tool:hover, .pdf-tool:focus-visible { border-color:var(--pdf-accent); outline:2px solid transparent; }",
  ".pdf-tool[aria-selected='true'] { background:var(--pdf-accent); color:var(--pdf-accent-text); border-color:var(--pdf-accent); }",
  ".pdf-dropzone { border:2px dashed var(--pdf-border); border-radius:var(--pdf-radius); padding:28px; text-align:center; }",
  ".pdf-dropzone[data-dragging='true'] { border-color:var(--pdf-accent); }",
  ".pdf-button { appearance:none; border:1px solid var(--pdf-border); border-radius:9px; background:var(--pdf-panel); color:var(--pdf-text); padding:9px 14px; cursor:pointer; font:inherit; }",
  ".pdf-button-primary { background:var(--pdf-accent); border-color:var(--pdf-accent); color:var(--pdf-accent-text); }",
  ".pdf-button-danger { background:var(--pdf-danger); border-color:var(--pdf-danger); color:#fff; }",
  ".pdf-button:disabled { opacity:.55; cursor:not-allowed; }",
  ".pdf-field { display:grid; gap:6px; margin-block:12px; }",
  ".pdf-field input, .pdf-field select, .pdf-field textarea { width:100%; border:1px solid var(--pdf-border); border-radius:9px; background:var(--pdf-panel); color:var(--pdf-text); padding:9px 11px; font:inherit; }",
  ".pdf-preview { position:relative; overflow:auto; background:#525659; border-radius:var(--pdf-radius); min-height:480px; display:grid; place-items:start center; padding:20px; }",
  ".pdf-page { position:relative; background:#fff; box-shadow:0 4px 18px rgba(0,0,0,.35); max-width:100%; }",
  ".pdf-page canvas { display:block; max-width:100%; height:auto; }",
  ".pdf-watermark { position:absolute; inset:0; display:grid; place-items:center; pointer-events:none; overflow:hidden; }",
  ".pdf-watermark span { font-family:Vazirmatn,Tahoma,sans-serif; font-weight:700; white-space:nowrap; }",
  ".pdf-progress { height:10px; border-radius:999px; background:var(--pdf-border); overflow:hidden; }",
  ".pdf-progress > div { height:100%; background:var(--pdf-accent); transition:width .2s ease; }",
  ".pdf-status-success { color:var(--pdf-success); }",
  ".pdf-status-error { color:var(--pdf-danger); }",
  ".pdf-sr-only { position:absolute; width:1px; height:1px; padding:0; margin:-1px; overflow:hidden; clip:rect(0,0,0,0); white-space:nowrap; border:0; }",
  "@media (max-width:1100px) { .pdf-shell { grid-template-columns:260px minmax(0,1fr); } .pdf-inspector { grid-column:1/-1; } }",
  "@media (max-width:760px) { .pdf-shell { grid-template-columns:minmax(0,1fr); padding:10px; } .pdf-preview { min-height:320px; padding:10px; } .pdf-tool-grid { grid-template-columns:repeat(auto-fill,minmax(128px,1fr)); } }",
  "@media (prefers-reduced-motion:reduce) { .pdf-app * { transition:none !important; animation:none !important; scroll-behavior:auto !important; } }",
  "@media (forced-colors:active) { .pdf-tool, .pdf-button, .pdf-panel { border:1px solid ButtonText; } .pdf-tool[aria-selected='true'] { background:Highlight; color:HighlightText; } }",
  "@media print { .pdf-toolbar, .pdf-tools, .pdf-inspector, .pdf-dropzone { display:none !important; } .pdf-shell { display:block; padding:0; } .pdf-preview { background:#fff; overflow:visible; padding:0; } .pdf-page { box-shadow:none; } }"
].join("\n");
export function installPdfStyles(host) {
  const root = host?.ownerDocument || globalThis.document;
  if (!root || typeof root.createElement !== "function") {
    fail("PDF_STYLES_DOCUMENT_REQUIRED", "A document is required to install PDF styles.");
  }
  const target = host?.shadowRoot || root.head || root.documentElement;
  let style = target.querySelector?.("style[data-wave4-pdf-styles]");
  if (!style) {
    style = root.createElement("style");
    style.dataset.wave4PdfStyles = STYLES_VERSION;
    target.append(style);
  }
  style.textContent = PDF_CSS;
  return Object.freeze({
    version: STYLES_VERSION,
    element: style,
    remove() { style.remove(); }
  });
}
function resolveTheme(theme) {
  if (theme === "dark" || theme === "light") return theme;
  if (theme !== "system") {
    fail("PDF_THEME_INVALID", "PDF theme must be light, dark, or system.", { theme });
  }
  return typeof globalThis.matchMedia === "function" &&
    globalThis.matchMedia("(prefers-color-scheme: dark)").matches
    ? "dark"
    : "light";
}
export function bindPdfTheme(host, theme = "system") {
  if (!host || typeof host.setAttribute !== "function") {
    fail("PDF_THEME_HOST_REQUIRED", "A host element is required to bind the PDF theme.");
  }
  const apply = () => {
    const resolved = resolveTheme(theme);
    host.dataset.theme = resolved;
    host.setAttribute("data-theme", resolved);
    return resolved;
  };
  apply();
  let media = null;
  let listener = null;
  if (theme === "system" && typeof globalThis.matchMedia === "function") {
    media = globalThis.matchMedia("(prefers-color-scheme: dark)");
    listener = () => apply();
    if (typeof media.addEventListener === "function") {
      media.addEventListener("change", listener);
    } else if (typeof media.addListener === "function") {
      media.addListener(listener);
    }
  }
  let stopped = false;
  return function stopPdfTheme() {
    if (stopped) return;
    stopped = true;
    if (media && listener) {
      if (typeof media.removeEventListener === "function") {
        media.removeEventListener("change", listener);
      } else if (typeof media.removeListener === "function") {
        media.removeListener(listener);
      }
    }
  };
}
`.trim();
/* ============================================================
   FILE 78 - PREVIEW
   ============================================================ */
modules["78-preview.mjs"] = String.raw`
/**
 * Wave 4 - File 78
 * Document and watermark preview.
 * Previews, page navigation, zoom and
 * Persian watermark visualization.
 */
import {
  normalizeWatermarkOptions
} from "./71-contract.mjs";
import {
  artifactToBlob
} from "./73-sources.mjs";
export const PREVIEW_VERSION = "4.2.0";
export class PdfPreviewError extends Error {
  constructor(code, message, details = {}) {
    super(message);
    this.name = "PdfPreviewError";
    this.code = code;
    this.details = details;
  }
}
function fail(code, message, details) {
  throw new PdfPreviewError(code, message, details);
}
function cancelled(signal) {
  if (signal?.aborted) {
    fail("PDF_PREVIEW_CANCELLED", "The PDF preview was cancelled.");
  }
}
const PERSIAN_DIGITS = ["۰", "۱", "۲", "۳", "۴", "۵", "۶", "۷", "۸", "۹"];
const ARABIC_DIGITS = ["٩" ,"٨" ,"٧" ,"٦" ,"٥" ,"٤" ,"٣" ,"٢" ,"١" ,"٠"];
export function watermarkDisplayText(options = {}) {
  const watermark = normalizeWatermarkOptions(options);
  let text = String(watermark.text || "");
  if (watermark.digitStyle === "persian") {
    text = text.replace(/[0-9]/g, digit => PERSIAN_DIGITS[Number(digit)]);
  } else if (watermark.digitStyle === "arabic") {
    text = text.replace(/[0-9]/g, digit => ARABIC_DIGITS[Number(digit)]);
  }
  return text;
}
export function watermarkAppliesToPage(range, page, total) {
  const pageNumber = Number(page);
  const pageCount = Number(total);
  if (!Number.isInteger(pageNumber) || pageNumber < 1 ||
      !Number.isInteger(pageCount) || pageCount < 1 ||
      pageNumber > pageCount) {
    return false;
  }
  const value = String(range ?? "all").trim().toLowerCase();
  if (!value || value === "all" || value === "*") return true;
  if (value === "first") return pageNumber === 1;
  if (value === "last") return pageNumber === pageCount;
  if (value === "odd") return pageNumber % 2 === 1;
  if (value === "even") return pageNumber % 2 === 0;
  for (const part of value.split(",")) {
    const item = part.trim();
    if (!item) continue;
    const match = item.match(/^(\d+)\s*-\s*(\d+)$/);
    if (match) {
      const start = Number(match[1]);
      const end = Number(match[2]);
      if (pageNumber >= Math.min(start, end) &&
          pageNumber <= Math.max(start, end)) return true;
    } else if (Number(item) === pageNumber) {
      return true;
    }
  }
  return false;
}
export async function prepareWatermarkFont(options = {}, signal) {
  cancelled(signal);
  const watermark = normalizeWatermarkOptions(options);
  const family = watermark.fontFamily || "Vazirmatn";
  if (typeof document === "undefined" || !document.fonts) {
    return Object.freeze({ family, loaded: false, browser: false });
  }
  const text = watermarkDisplayText(watermark) || "محرمانه";
  const loaded = await document.fonts.load(
    (watermark.fontSize || 42) + "px \"" + family + "\"",
    text
  );
  cancelled(signal);
  if (!loaded.length) {
    fail("PERSIAN_FONT_NOT_LOADED", "The Persian watermark font could not be loaded.", { 
family });
  }
  return Object.freeze({ family, loaded: true, browser: true });
}
export function createPdfPreview(options = {}) {
  const renderer = options.renderer || options.previewRenderer || null;
  let host = null;
  let handle = null;
  let canvas = null;
  let overlay = null;
  let page = 1;
  let zoom = Number(options.zoom ?? 1);
  let watermark = options.watermark
    ? normalizeWatermarkOptions(options.watermark)
    : null;
  let destroyed = false;
  function assertAlive() {
    if (destroyed) fail("PDF_PREVIEW_DESTROYED", "The PDF preview was destroyed.");
  }
  function drawWatermark() {
    if (!overlay || typeof document === "undefined") return;
    overlay.replaceChildren();
    if (!watermark || !handle) return;
    if (!watermarkAppliesToPage(watermark.pageRange, page, handle.pageCount)) return;
    const span = document.createElement("span");
    span.textContent = watermarkDisplayText(watermark);
    span.dir = watermark.resolvedDirection === "rtl" ? "rtl" : "ltr";
    span.style.fontFamily = "'" + (watermark.fontFamily || "Vazirmatn") + "', Tahoma, sans-serif";
    span.style.fontSize = (watermark.fontSize || 42) + "px";
    span.style.color = watermark.color || "#b91c1c";
    span.style.opacity = String(watermark.opacity ?? 0.28);
    span.style.transform = "rotate(" + (-Number(watermark.rotation || 0)) + "deg)";
    overlay.append(span);
  }
  async function render(signal) {
    assertAlive();
    if (!handle || !canvas) return null;
    cancelled(signal);
    await handle.renderPage(page, { canvas, scale: zoom, signal });
    drawWatermark();
    return state();
  }
  function state() {
    return Object.freeze({
      version: PREVIEW_VERSION,
      page,
      pageCount: handle?.pageCount || 0,
      zoom,
      watermark,
      destroyed
    });
  }
  async function mount(nextHost) {
    assertAlive();
    host = nextHost || null;
    if (host && typeof document !== "undefined") {
      host.classList?.add("pdf-preview");
      const pageElement = document.createElement("div");
      pageElement.className = "pdf-page";
      canvas = document.createElement("canvas");
      overlay = document.createElement("div");
      overlay.className = "pdf-watermark";
      overlay.setAttribute("aria-hidden", "true");
      pageElement.append(canvas, overlay);
      host.replaceChildren(pageElement);
    }
    return preview;
  }
  async function open(source, context = {}) {
    assertAlive();
    cancelled(context.signal);
    if (!renderer || typeof renderer.open !== "function") {
      fail("PDF_PREVIEW_RENDERER_REQUIRED", "A PDF preview renderer is required.");
    }
    const blob = await artifactToBlob(source);
    if (!blob) fail("PDF_SOURCE_REQUIRED", "A readable PDF source is required.");
    await closeHandle();
    handle = await renderer.open(blob, { signal: context.signal });
    page = 1;
    if (canvas) await render(context.signal);
    return handle;
  }
  async function closeHandle() {
    if (handle && typeof handle.close === "function") {
      await handle.close();
    }
    handle = null;
  }
  async function setPage(nextPage, signal) {
    assertAlive();
    const count = handle?.pageCount || 1;
    page = Math.max(1, Math.min(count, Number(nextPage) || 1));
    return render(signal);
  }
  async function nextPage(signal) { return setPage(page + 1, signal); }
  async function previousPage(signal) { return setPage(page - 1, signal); }
  async function setZoom(nextZoom, signal) {
    assertAlive();
    zoom = Math.max(0.25, Math.min(4, Number(nextZoom) || 1));
    return render(signal);
  }
  function setWatermark(nextWatermark) {
    assertAlive();
    watermark = nextWatermark
      ? normalizeWatermarkOptions(nextWatermark)
      : null;
    drawWatermark();
    return state();
  }
  async function destroy() {
    if (destroyed) return;
    destroyed = true;
    await closeHandle();
    if (host) host.replaceChildren();
    host = null;
    canvas = null;
    overlay = null;
  }
  const preview = Object.freeze({
    version: PREVIEW_VERSION,
    mount,
    open,
    render,
    setPage,
    nextPage,
    previousPage,
    setZoom,
    setWatermark,
    destroy,
    getState: state,
    get pageCount() { return handle?.pageCount || 0; },
    get handle() { return handle; }
  });
  return preview;
}
`.trim();
/* ============================================================
   SOURCE VERIFICATION
   ============================================================ */
const sourceEntries = Object.entries(modules).sort(
  ([left], [right]) => left.localeCompare(right)
);
const expectedFiles = [
  "75-controller.mjs",
  "76-runtime.mjs",
  "77-styles.mjs",
  "78-preview.mjs"
];
if (
  sourceEntries.length !== expectedFiles.length ||
  sourceEntries.some(
    ([name], index) => name !== expectedFiles[index]
  )
) {
  throw new Error("Unexpected Wave 4 Part 2 source register.");
}
const requiredMarkers = {
  "75-controller.mjs": [
    "createPdfController",
    "CONTROLLER_VERSION",
    "selectTool",
    "exportResults"
  ],
  "76-runtime.mjs": [
    "createPdfRuntime",
    "RUNTIME_VERSION",
    "registerEngines",
    "executeBot"
  ],
  "77-styles.mjs": [
    "installPdfStyles",
    "bindPdfTheme",
    "STYLES_VERSION",
    "PDF_CSS"
  ],
  "78-preview.mjs": [
    "createPdfPreview",
    "watermarkAppliesToPage",
    "watermarkDisplayText",
    "prepareWatermarkFont"
  ]
};
for (const [name, source] of sourceEntries) {
  if (!source || source.length < 1000) {
    throw new Error("Source " + name + " is incomplete.");
  }
  for (const marker of requiredMarkers[name]) {
    if (!source.includes(marker)) {
      throw new Error(
        "Source " + name + " is missing marker " + marker + "."
      );
    }
  }
}
const manifest = {
  wave: 4,
  part: 2,
  version: VERSION,
  generatedAt: new Date().toISOString(),
  catalogCount: 63,
  files: sourceEntries.map(([name, source]) => ({
    name,
    bytes: Buffer.byteLength(source, "utf8"),
    lines: source.split(/\r?\n/).length,
    sha256: createHash("sha256")
      .update(source, "utf8")
      .digest("hex")
  }))
};
for (const [name, source] of sourceEntries) {
  fs.writeFileSync(path.join(output, name), source + "\n", "utf8");
}
fs.writeFileSync(
  path.join(output, "manifest.json"),
  JSON.stringify(manifest, null, 2) + "\n",
  "utf8"
);
for (const [name] of sourceEntries) {
  const check = spawnSync(
    process.execPath,
    ["--check", path.join(output, name)],
    { encoding: "utf8" }
  );
  if (check.status !== 0) {
    throw new Error(
      "Syntax check failed for " + name + ":\n" +
      (check.stderr || check.stdout)
    );
  }
}
/* ============================================================
   PDF WRITER
   ============================================================ */
function sha256(data) {
  return createHash("sha256").update(data).digest("hex");
}
function escapePdf(value) {
  return String(value)
    .replace(/\\/g, "\\\\")
    .replace(/\(/g, "\\(")
    .replace(/\)/g, "\\)")
    .replace(/\r/g, " ")
    .replace(/\n/g, " ");
}
function printable(value) {
  return String(value)
    .replace(/\t/g, "  ")
    .replace(/[^\x20-\x7e]/g, "?");
}
function wrap(value, width) {
  const words = String(value).split(/\s+/);
  const lines = [];
  let line = "";
  for (const word of words) {
    const candidate = line ? line + " " + word : word;
    if (candidate.length > width && line) {
      lines.push(line);
      line = word;
    } else {
      line = candidate;
    }
  }
  if (line) lines.push(line);
  return lines;
}
const pages = [];
const outline = [];
function newPage(title) {
  const page = { title, commands: [] };
  pages.push(page);
  return page;
}
function txt(page, value, x, y, font = "F1", size = 10) {
  page.commands.push(
    "BT /" + font + " " + size + " Tf " + x + " " + y +
    " Td (" + escapePdf(printable(value)) + ") Tj ET"
  );
}
function header(page, title, subtitle) {
  txt(page, title, 54, 742, "F2", 18);
  if (subtitle) txt(page, subtitle, 54, 720, "F1", 10);
  return subtitle ? 692 : 714;
}
function paragraph(page, y, value, width = 88) {
  for (const line of wrap(value, width)) {
    txt(page, line, 54, y, "F1", 10);
    y -= 14;
  }
  return y - 6;
}
function heading(page, y, value) {
  txt(page, value, 54, y, "F2", 12);
  return y - 18;
}
function bullet(page, y, value) {
  wrap(value, 84).forEach((line, index) => {
    txt(page, (index === 0 ? "- " : "  ") + line, 66, y, "F1", 10);
    y -= 14;
  });
  return y;
}
function codeBox(page, y, lines) {
  for (const line of lines) {
    txt(page, line, 66, y, "F3", 8.5);
    y -= 12;
  }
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
  txt(page, "Part 2 of 4 - Files 75-78", 54, 642, "F1", 15);
  let y = 596;
  y = paragraph(page, y,
    "Controller, runtime, styles, and preview for all " +
    "63 PDF catalog tools.");
  y = heading(page, y, "Included files");
  for (const [name] of sourceEntries) y = bullet(page, y, name);
  y -= 8;
  y = heading(page, y, "Primary guarantees");
  y = bullet(page, y, "Tool selection and document management");
  y = bullet(page, y, "Execution, cancellation, and export controls");
  y = bullet(page, y, "Capability detection and route dispatch");
  y = bullet(page, y, "Responsive Persian RTL styles and themes");
  y = bullet(page, y, "Document preview with Persian watermark");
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
  let y = header(page, "1. Architecture",
    "How Files 75-78 connect the application");
  y = paragraph(page, y,
    "File 75 is the application controller. It owns tool " +
    "selection, document management, options, execution, " +
    "cancellation, progress, artifacts, and export controls.");
  y = paragraph(page, y,
    "File 76 is the runtime. It detects capabilities, " +
    "registers engines transactionally, resolves routes, " +
    "enforces local-only security operations, gates bot " +
    "routing behind explicit consent, and emits sanitized " +
    "job events.");
  y = paragraph(page, y,
    "File 77 supplies responsive styles, light and dark " +
    "themes, Persian RTL typography, accessibility states, " +
    "reduced-motion support, forced-colors support, and " +
    "print rules.");
  y = paragraph(page, y,
    "File 78 renders document previews with page navigation " +
    "and zoom, and visualizes the Persian watermark with " +
    "RTL direction, Vazirmatn, Persian digits, rotation, " +
    "opacity, and page-range selection.");
  y = heading(page, y, "Dependency direction");
  y = codeBox(page, y, [
    "71 contract",
    "72 pipeline",
    "73 sources",
    "74 view",
    "75 controller (imports 71, 74 and 78)",
    "76 runtime (imports 71, 72 and 73)",
    "77 styles (independent stylesheet)",
    "78 preview (imports 71 and 73)"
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
   RUNTIME AND PREVIEW INTEGRATION
   ============================================================ */
{
  const page = newPage("Integration");
  outline.push({ title: "3. Integration", pageIndex: pages.length - 1 });
  let y = header(page, "3. Integration",
    "Controller, runtime, styles, and preview");
  y = heading(page, y, "Controller");
  y = paragraph(page, y,
    "The controller mounts the view and preview, keeps a " +
    "frozen state snapshot, forwards progress, and keeps " +
    "security operations on the local route.");
  y = heading(page, y, "Runtime routes");
  y = paragraph(page, y,
    "Local execution uses registered engines. Bot routing " +
    "requires an adapter and explicit consent, and rejects " +
    "security, automation, and credential-bearing targets. " +
    "Office capability is detected before dispatch.");
  y = heading(page, y, "Styles and themes");
  y = paragraph(page, y,
    "Styles install once per host or shadow root. Theme " +
    "binding supports light, dark, and system modes and " +
    "returns a stop function for cleanup.");
  y = heading(page, y, "Persian watermark preview");
  y = paragraph(page, y,
    "Preview overlays show the resolved RTL watermark only " +
    "on selected pages. Font preparation loads Vazirmatn " +
    "with the display text before rendering.");
}
/* ============================================================
   COMPLETE SOURCE LISTINGS
   ============================================================ */
const LINES_PER_PAGE = 46;
const MAX_LINE = 104;
function splitLongLine(value) {
  if (value.length <= MAX_LINE) return [value];
  const result = [];
  let rest = value;
  while (rest.length > MAX_LINE) {
    result.push(rest.slice(0, MAX_LINE));
    rest = "    " + rest.slice(MAX_LINE);
  }
  result.push(rest);
  return result;
}
for (const [name, source] of sourceEntries) {
  const rawLines = source.split(/\r?\n/);
  const displayLines = [];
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
    let y = header(page, name,
      "Lines " + (start + 1) + "-" +
      Math.min(start + LINES_PER_PAGE, displayLines.length) +
      " of " + rawLines.length + "; exact source is attached");
    for (const line of displayLines.slice(start, start + LINES_PER_PAGE)) {
      txt(page, line, 36, y, "F3", 7.2);
      y -= 10.2;
    }
  }
  outline.push({ title: name, pageIndex: firstPageIndex });
}
/* ============================================================
   PDF SERIALIZATION
   ============================================================ */
pages.forEach((page, index) => {
  txt(page, "Wave 4 Part 2 - Files 75-78 - " + (index + 1), 54, 36, "F1", 8);
});
const objects = [];
function addObject(body) { objects.push(body); return objects.length; }
function reserveObject() { objects.push(null); return objects.length; }
function setObject(id, body) { objects[id - 1] = body; }
function streamObject(data, dictionary = "") {
  const buffer = Buffer.isBuffer(data) ? data : Buffer.from(String(data), "utf8");
  return Buffer.concat([
    Buffer.from("<< /Length " + buffer.length + " " + dictionary + " >>\nstream\n", "utf8"),
    buffer,
    Buffer.from("\nendstream", "utf8")
  ]);
}
const fontId = addObject("<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica /Encoding /WinAnsiEncoding >>");
const boldId = addObject("<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica-Bold /Encoding /WinAnsiEncoding >>");
const monoId = addObject("<< /Type /Font /Subtype /Type1 /BaseFont /Courier /Encoding /WinAnsiEncoding >>");
const pagesId = reserveObject();
const pageIds = [];
for (const page of pages) {
  const contentId = addObject(streamObject(page.commands.join("\n")));
  pageIds.push(addObject(
    "<< /Type /Page /Parent " + pagesId + " 0 R /MediaBox [0 0 612 792] " +
    "/Resources << /Font << /F1 " + fontId + " 0 R /F2 " + boldId +
    " 0 R /F3 " + monoId + " 0 R >> >> /Contents " + contentId + " 0 R >>"
  ));
}
setObject(pagesId,
  "<< /Type /Pages /Kids [" + pageIds.map(id => id + " 0 R").join(" ") +
  "] /Count " + pageIds.length + " >>");
const attachments = [];
function addAttachment(name, data, description) {
  const fileId = addObject(streamObject(data, "/Type /EmbeddedFile"));
  const specId = addObject(
    "<< /Type /Filespec /F (" + escapePdf(name) + ") /UF (" +
    escapePdf(name) + ") /Desc (" + escapePdf(description) +
    ") /EF << /F " + fileId + " 0 R /UF " + fileId + " 0 R >> >>"
  );
  attachments.push({ name, specId });
}
for (const [name, source] of sourceEntries) {
  addAttachment(name, source + "\n", "Exact UTF-8 source for " + name);
}
addAttachment("manifest.json", JSON.stringify(manifest, null, 2) + "\n",
  "Wave 4 Part 2 source manifest");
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
setObject(outlineRootId,
  "<< /Type /Outlines /First " + outlineIds[0] + " 0 R /Last " +
  outlineIds[outlineIds.length - 1] + " 0 R /Count " + outlineIds.length + " >>");
const namesId = addObject(
  "<< /EmbeddedFiles << /Names [" +
  attachments.map(item => "(" + escapePdf(item.name) + ") " + item.specId + " 0 R").join("\n") +
  "] >> >>");
const catalogId = addObject(
  "<< /Type /Catalog /Pages " + pagesId + " 0 R /Outlines " + outlineRootId +
  " 0 R /Names " + namesId + " 0 R /PageMode /UseOutlines >>");
const now = new Date();
const pdfDate = "D:" + now.toISOString().replace(/[-:T]/g, "").slice(0, 14) + "Z";
const infoId = addObject(
  "<< /Title (Wave 4 Part 2 - Files 75-78) /Author (Wave 4 PDF Catalog Tools) " +
  "/Subject (Controller runtime styles preview) " +
  "/Keywords (PDF catalog Persian watermark native export office) " +
  "/Creator (Wave4-Part2.cjs) /Producer (Standalone Node.js PDF builder) " +
  "/CreationDate (" + pdfDate + ") /ModDate (" + pdfDate + ") >>");
const chunks = [];
const offsets = [0];
let position = 0;
function pushChunk(data) {
  const buffer = Buffer.isBuffer(data) ? data : Buffer.from(String(data), "utf8");
  chunks.push(buffer);
  position += buffer.length;
}
pushChunk("%PDF-1.7\n%\xE2\xE3\xCF\xD3\n");
objects.forEach((body, index) => {
  const id = index + 1;
  offsets[id] = position;
  pushChunk(id + " 0 obj\n");
  pushChunk(body);
  pushChunk("\nendobj\n");
});
const xref = position;
pushChunk("xref\n0 " + (objects.length + 1) + "\n");
pushChunk("0000000000 65535 f \n");
for (let id = 1; id <= objects.length; id++) {
  pushChunk(String(offsets[id]).padStart(10, "0") + " 00000 n \n");
}
const documentId = sha256(
  sourceEntries.map(([name, source]) => name + "\u0000" + source).join("\u0000")
);
pushChunk(
  "trailer\n<< /Size " + (objects.length + 1) + " /Root " + catalogId +
  " 0 R /Info " + infoId + " 0 R /ID [<" + documentId.slice(0, 32) +
  "><" + documentId.slice(0, 32) + ">] >>\nstartxref\n" + xref + "\n%%EOF\n"
);
const pdf = Buffer.concat(chunks);
const pdfPath = path.resolve("Wave4-Part2-Files75-78.pdf");
fs.writeFileSync(pdfPath, pdf);
const totalSourceLines = manifest.files.reduce(
  (total, file) => total + file.lines, 0
);
console.log("");
console.log("WAVE 4 - PDF CATALOG TOOLS");
console.log("PART 2/4 - FILES 75-78");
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
  console.log(
    "  " + file.name + " - " + file.bytes +
    " bytes - " + file.lines + " lines"
  );
}
console.log("");
console.log("Reference catalog: 63 unique tool IDs");
console.log("Embedded source attachments: 4");
console.log("Controller and runtime: authored");
console.log("Responsive styles and themes: authored");
console.log("Persian watermark preview: authored");
console.log("");
console.log("Part 2 source generation complete.");
console.log("Part 3 awaits CONTINUE.");
console.log("");
