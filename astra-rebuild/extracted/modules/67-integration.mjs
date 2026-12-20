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
