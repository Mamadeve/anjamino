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
