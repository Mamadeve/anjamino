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
