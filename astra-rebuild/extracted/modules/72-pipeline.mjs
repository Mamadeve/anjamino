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
