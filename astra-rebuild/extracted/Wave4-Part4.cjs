"use strict";
/*
 * Wave 4 - PDF Catalog Tools
 * Part 4/4 - Files 83-86
 * Implementation version 4.4.0
 *
 * Standalone PDF and source builder.
 * Node.js 18+
 * No third-party documentation dependencies.
 */
const fs = require("node:fs");
const path = require("node:path");
const { spawnSync } = require("node:child_process");
const { createHash } = require("node:crypto");
const VERSION = "4.4.0";
const output = path.resolve("Wave4-Part4");
fs.mkdirSync(output, { recursive: true });
const modules = {};
/* ============================================================
 * FILE 83 - INTEGRATION
 * ============================================================ */
modules["83-integration.mjs"] = String.raw`
/**
 * Wave 4 - File 83
 * Unified PDF application integration.
 */
import {
  PDF_TOOL_CATALOG,
  CATALOG_COUNT,
  getTool,
  normalizeWatermarkOptions
} from "./71-contract.mjs";
import {
  createPdfController
} from "./75-controller.mjs";
import {
  createPdfRuntime
} from "./76-runtime.mjs";
import {
  installPdfStyles,
  bindPdfTheme
} from "./77-styles.mjs";
import {
  createPdfEngines
} from "./79-engines.mjs";
import {
  createBatchToolHandler,
  runPdfBatch
} from "./80-batch.mjs";
import {
  preparePdfExport,
  exportPdfArtifacts,
  createExportService
} from "./81-export.mjs";
import {
  inspectPdfCatalog,
  inspectEngineReadiness,
  preparePdfAcceptance
} from "./82-acceptance-prep.mjs";
export const INTEGRATION_VERSION = "4.4.0";
export const PDF_APPLICATION_DEFAULTS = Object.freeze({
  locale: "fa",
  theme: "system",
  allowBot: false,
  allowOffice: false,
  allowRemote: false,
  timeout: 120000,
  maxSourceBytes: 104857600,
  maxTotalBytes: 314572800,
  maxSourceCount: 100,
  installStyles: true,
  hashSources: false
});
export const PERSIAN_WATERMARK_PRESET = Object.freeze({
  text: "محرمانه",
  locale: "fa",
  direction: "auto",
  fontFamily: "Vazirmatn",
  fontSize: 48,
  opacity: 0.25,
  rotation: -45,
  color: "#333333",
  position: "center",
  pageRange: "all",
  persianDigits: true
});
export class PdfIntegrationError extends Error {
  constructor(code, message, details = {}) {
    super(message);
    this.name = "PdfIntegrationError";
    this.code = code;
    this.details = details;
  }
}
function fail(code, message, details) {
  throw new PdfIntegrationError(code, message, details);
}
function providerEntries(providers) {
  if (providers == null) return [];
  if (providers instanceof Map) {
    return Array.from(providers.entries());
  }
  if (
    typeof providers !== "object" ||
    Array.isArray(providers)
  ) {
    fail(
      "INVALID_PROVIDER_COLLECTION",
      "Providers must be an object or Map."
    );
  }
  return Object.entries(providers);
}
function validateProvider(id, handler) {
  const tool = getTool(id);
  if (!tool || typeof handler !== "function") {
    fail(
      "INVALID_PROVIDER",
      "A provider must identify a tool and supply a function.",
      { id }
    );
  }
  if (
    id === "native-export" ||
    id === "bot-route" ||
    id === "batch-process"
  ) {
    fail(
      "RESERVED_PROVIDER",
      "Automation routes use their dedicated integration.",
      { id }
    );
  }
  return handler;
}
function providersObject(input) {
  const result = Object.create(null);
  for (const [id, handler] of providerEntries(input)) {
    result[id] = validateProvider(id, handler);
  }
  return result;
}
function resolveHost(host) {
  if (host == null) return null;
  if (typeof document === "undefined") {
    fail(
      "DOM_UNAVAILABLE",
      "A mounted PDF application requires a browser DOM."
    );
  }
  const element = typeof host === "string"
    ? document.querySelector(host)
    : host;
  if (!element || element.nodeType !== 1) {
    fail(
      "INVALID_HOST",
      "The PDF application host could not be resolved."
    );
  }
  return element;
}
function safeEvent(event) {
  const detail = event && event.detail
    ? event.detail
    : {};
  const allowed = [
    "requestId",
    "toolId",
    "route",
    "stage",
    "progress",
    "duration",
    "code"
  ];
  const result = {};
  for (const key of allowed) {
    const value = detail[key];
    if (
      typeof value === "string" ||
      typeof value === "number" ||
      typeof value === "boolean"
    ) {
      result[key] = value;
    }
  }
  return Object.freeze({
    type: String(event && event.type || "runtime"),
    timestamp: Date.now(),
    detail: Object.freeze(result)
  });
}
function assertBotTarget(targetToolId) {
  const target = getTool(targetToolId);
  if (
    !target ||
    !target.botEligible ||
    target.category === "security" ||
    target.category === "automation"
  ) {
    fail(
      "BOT_TARGET_DENIED",
      "This PDF operation cannot be routed to a bot.",
      { targetToolId }
    );
  }
  return target;
}
function validateConfig(config) {
  for (const key of [
    "timeout",
    "maxSourceBytes",
    "maxTotalBytes",
    "maxSourceCount"
  ]) {
    if (
      !Number.isSafeInteger(config[key]) ||
      config[key] <= 0
    ) {
      fail(
        "INVALID_LIMIT",
        "Application limits must be positive integers.",
        { key }
      );
    }
  }
  if (config.maxSourceBytes > config.maxTotalBytes) {
    fail(
      "INVALID_SOURCE_LIMITS",
      "Individual source limits exceed the total limit."
    );
  }
  if (!["light", "dark", "system"].includes(config.theme)) {
    fail("INVALID_THEME", "Unsupported PDF theme.");
  }
  if (
    config.allowBot &&
    typeof config.adapters?.bot !== "function"
  ) {
    fail(
      "BOT_PROVIDER_REQUIRED",
      "Bot routing requires an authenticated bot adapter."
    );
  }
}
export class PdfApplication {
  #state = "new";
  #listeners = new Set();
  #unsubscribe = null;
  #stopTheme = null;
  #styles = null;
  #config;
  #controller = null;
  #runtime = null;
  #bundle = null;
  #revision = 0;
  #shutdown = new AbortController();
  #idleWaiters = new Set();
  #active = 0;
  constructor(configuration = {}) {
    this.#config = {
      ...PDF_APPLICATION_DEFAULTS,
      ...configuration,
      adapters: {
        ...(configuration.adapters || {})
      }
    };
    validateConfig(this.#config);
    this.watermark = Object.freeze(
      normalizeWatermarkOptions({
        ...PERSIAN_WATERMARK_PRESET,
        ...(configuration.watermark || {})
      })
    );
    this.exportService = createExportService({
      hashes: true,
      includeManifest: true,
      ...(configuration.exportDefaults || {})
    });
  }
  get state() {
    return this.#state;
  }
  get revision() {
    return this.#revision;
  }
  get active() {
    return this.#active;
  }
  get runtime() {
    this.#assertReady();
    return this.#runtime;
  }
  get controller() {
    return this.#controller;
  }
  get engines() {
    this.#assertReady();
    return this.#bundle;
  }
  #assertReady() {
    if (this.#state !== "ready") {
      fail(
        "APPLICATION_NOT_READY",
        "The PDF application is not ready.",
        { state: this.#state }
      );
    }
  }
  #emit(type, detail = {}) {
    const event = Object.freeze({
      type,
      timestamp: Date.now(),
      detail: Object.freeze({ ...detail })
    });
    for (const listener of this.#listeners) {
      try {
        listener(event);
      } catch {
        // Observer failures must not interrupt processing.
      }
    }
  }
  subscribe(listener) {
    if (typeof listener !== "function") {
      fail("INVALID_LISTENER", "A listener is required.");
    }
    if (this.#state === "disposed") {
      fail("APPLICATION_DISPOSED", "Application disposed.");
    }
    this.#listeners.add(listener);
    return () => this.#listeners.delete(listener);
  }
  initialize() {
    if (this.#state === "ready") return this;
    if (this.#state !== "new") {
      fail(
        "INVALID_INITIALIZATION_STATE",
        "The application cannot be initialized again."
      );
    }
    this.#state = "initializing";
    const config = this.#config;
    try {
      const catalog = inspectPdfCatalog();
      if (
        !catalog.ready ||
        PDF_TOOL_CATALOG.length !== CATALOG_COUNT ||
        CATALOG_COUNT !== 63
      ) {
        fail(
          "CATALOG_INCOMPATIBLE",
          "The expected 63-tool PDF contract is unavailable."
        );
      }
      const providers = providersObject(config.providers);
      const host = resolveHost(config.host);
      this.#runtime = createPdfRuntime({
        allowRemote: config.allowRemote === true,
        allowBot: config.allowBot === true,
        allowOffice: config.allowOffice === true,
        maxSourceBytes: config.maxSourceBytes,
        maxTotalBytes: config.maxTotalBytes,
        maxSourceCount: config.maxSourceCount,
        timeout: config.timeout,
        hashSources: config.hashSources === true,
        adapters: config.adapters
      });
      this.#bundle = createPdfEngines({
        pdfLib: config.pdfLib,
        pdfjs: config.pdfjs,
        renderer: config.renderer,
        providers,
        office: config.office,
        security: config.security,
        bot: config.adapters.bot
      });
      this.#bundle.install(this.#runtime);
      // Apply explicit overrides even when File 79 has a
      // built-in engine for the same catalog operation.
      for (const [id, handler] of Object.entries(providers)) {
        this.#runtime.registerEngine(id, handler, {
          replace: true
        });
      }
      this.#runtime.registerEngine(
        "batch-process",
        createBatchToolHandler(
          this.#runtime,
          {
            concurrency: 2,
            ...(config.batchDefaults || {})
          }
        ),
        { replace: true }
      );
      this.#unsubscribe = this.#runtime.subscribe(event => {
        const clean = safeEvent(event);
        this.#emit(clean.type, clean.detail);
      });
      if (host) {
        if (config.installStyles !== false) {
          this.#styles = installPdfStyles({
            ...(config.styleOptions || {})
          });
        }
        this.#controller = createPdfController(host, {
          runtime: this.#runtime,
          locale: config.locale,
          watermark: this.watermark,
          onError: error => {
            this.#emit("controller-error", {
              code: String(error?.code || "CONTROLLER_ERROR")
            });
            if (typeof config.onError === "function") {
              config.onError(error);
            }
          }
        });
        this.#stopTheme = bindPdfTheme(
          this.#controller.root,
          config.theme
        );
      }
      this.#state = "ready";
      this.#revision++;
      this.#emit("application-ready", {
        version: INTEGRATION_VERSION,
        catalogCount: CATALOG_COUNT,
        revision: this.#revision
      });
      return this;
    } catch (error) {
      this.#cleanup();
      this.#state = "failed";
      throw error;
    }
  }
  registerProviders(providers) {
    this.#assertReady();
    if (this.#active !== 0 || this.#controller?.busy) {
      fail(
        "APPLICATION_BUSY",
        "Wait for current operations before changing providers."
      );
    }
    const entries = Object.entries(
      providersObject(providers)
    );
    const previous = new Map();
    try {
      for (const [id, handler] of entries) {
        previous.set(id, this.#runtime.engines.get(id));
        this.#runtime.registerEngine(id, handler, {
          replace: true
        });
      }
    } catch (error) {
      for (const [id, handler] of previous) {
        if (handler) {
          this.#runtime.registerEngine(id, handler, {
            replace: true
          });
        } else {
          this.#runtime.unregisterEngine(id);
        }
      }
      throw error;
    }
    if (entries.length) {
      this.#revision++;
      this.#controller?.updateCapabilities();
      this.#emit("providers-changed", {
        count: entries.length,
        revision: this.#revision
      });
    }
    return this.readiness();
  }
  readiness() {
    this.#assertReady();
    return Object.freeze({
      version: INTEGRATION_VERSION,
      revision: this.#revision,
      state: this.#state,
      catalog: inspectPdfCatalog(),
      engines: inspectEngineReadiness(this.#runtime),
      capabilities: this.#runtime.capabilities(),
      mounted: Boolean(this.#controller),
      preview: Boolean(this.#runtime.previewRenderer),
      active: this.#active
    });
  }
  async #operation(signal, task) {
    this.#assertReady();
    const controller = new AbortController();
    const shutdownSignal = this.#shutdown.signal;
    const onExternalAbort = () => {
      controller.abort(signal?.reason);
    };
    const onShutdown = () => {
      controller.abort("application-disposed");
    };
    if (signal?.aborted) onExternalAbort();
    if (shutdownSignal.aborted) onShutdown();
    signal?.addEventListener(
      "abort",
      onExternalAbort,
      { once: true }
    );
    shutdownSignal.addEventListener(
      "abort",
      onShutdown,
      { once: true }
    );
    this.#active++;
    try {
      if (controller.signal.aborted) {
        fail("OPERATION_CANCELLED", "Operation cancelled.");
      }
      return await task(controller.signal);
    } finally {
      signal?.removeEventListener(
        "abort",
        onExternalAbort
      );
      shutdownSignal.removeEventListener(
        "abort",
        onShutdown
      );
      this.#active--;
      if (this.#active === 0) {
        for (const resolve of this.#idleWaiters) {
          resolve();
        }
        this.#idleWaiters.clear();
      }
    }
  }
  async execute(request, execution = {}) {
    this.#assertReady();
    if (!request || typeof request !== "object") {
      fail("INVALID_REQUEST", "A PDF request is required.");
    }
    const tool = getTool(request.toolId);
    if (tool.id === "native-export") {
      const artifacts = request.artifacts ||
        request.input ||
        request.sources;
      return this.exportArtifacts(artifacts, {
        ...(request.options || {}),
        signal: execution.signal
      });
    }
    if (tool.id === "bot-route") {
      return this.executeBot(
        request.targetToolId ||
          request.options?.targetToolId,
        request.sources,
        request.options?.toolOptions || {},
        execution
      );
    }
    if (request.route === "bot") {
      return this.executeBot(
        tool.id,
        request.sources,
        request.options || {},
        execution
      );
    }
    if (
      tool.category === "security" &&
      request.route &&
      request.route !== "local"
    ) {
      fail(
        "SECURITY_ROUTE_DENIED",
        "Security operations require local processing."
      );
    }
    return this.#operation(
      execution.signal,
      signal => this.#runtime.execute(request, {
        signal,
        credentials: execution.credentials,
        remoteConsent: execution.remoteConsent === true
      })
    );
  }
  async executeBot(
    targetToolId,
    sources,
    options = {},
    execution = {}
  ) {
    this.#assertReady();
    const target = assertBotTarget(targetToolId);
    if (!this.#config.allowBot) {
      fail("BOT_DISABLED", "Bot routing is disabled.");
    }
    if (execution.remoteConsent !== true) {
      fail(
        "BOT_CONSENT_REQUIRED",
        "Explicit remote processing consent is required."
      );
    }
    if (execution.credentials != null) {
      fail(
        "BOT_CREDENTIALS_DENIED",
        "Document credentials cannot be sent to a bot."
      );
    }
    return this.#operation(
      execution.signal,
      signal => this.#runtime.execute({
        toolId: target.id,
        route: "bot",
        sources,
        options
      }, {
        remoteConsent: true,
        signal
      })
    );
  }
  async watermarkPdf(sources, watermark = {}, execution = {}) {
    return this.execute({
      toolId: "watermark-pdf",
      sources,
      options: {
        rasterScale: 2,
        watermark: normalizeWatermarkOptions({
          ...this.watermark,
          ...watermark
        })
      }
    }, execution);
  }
  async runBatch(jobs, options = {}) {
    return this.#operation(
      options.signal,
      signal => runPdfBatch(
        this.#runtime,
        jobs,
        {
          ...options,
          signal
        }
      )
    );
  }
  async exportArtifacts(input, options = {}) {
    return this.#operation(
      options.signal,
      async signal => {
        const artifacts = preparePdfExport(input, {
          allowPartial: options.allowPartial === true
        });
        const mode = options.mode || "download";
        if (mode === "picker" || mode === "download") {
          return this.#runtime.exportArtifacts(
            artifacts,
            { ...options, mode, signal }
          );
        }
        if (mode === "zip" || mode === "directory") {
          return exportPdfArtifacts(
            artifacts,
            { ...options, mode, signal }
          );
        }
        fail(
          "INVALID_EXPORT_MODE",
          "Unsupported PDF export mode.",
          { mode }
        );
      }
    );
  }
  async prepareAcceptance(options = {}) {
    return this.#operation(
      options.signal,
      signal => preparePdfAcceptance(
        this.#runtime,
        {
          ...options,
          pdfLib: options.pdfLib || this.#config.pdfLib,
          signal
        }
      )
    );
  }
  cancel(requestId, reason = "user-cancelled") {
    this.#assertReady();
    return this.#runtime.cancel(requestId, reason);
  }
  cancelAll(reason = "user-cancelled") {
    if (this.#runtime) {
      this.#runtime.cancelAll(reason);
    }
    this.#controller?.cancel();
  }
  whenIdle() {
    if (this.#active === 0) {
      return Promise.resolve();
    }
    return new Promise(resolve => {
      this.#idleWaiters.add(resolve);
    });
  }
  #cleanup() {
    const steps = [
      () => this.#unsubscribe?.(),
      () => this.#stopTheme?.(),
      () => this.#controller?.destroy(),
      () => this.#runtime?.dispose(),
      () => this.#styles?.remove()
    ];
    for (const step of steps) {
      try {
        step();
      } catch {
        // Continue releasing the remaining resources.
      }
    }
    this.#unsubscribe = null;
    this.#stopTheme = null;
    this.#controller = null;
    this.#runtime = null;
    this.#bundle = null;
    this.#styles = null;
  }
  dispose() {
    if (this.#state === "disposed") return;
    this.#state = "disposing";
    this.#shutdown.abort("application-disposed");
    try {
      this.cancelAll("application-disposed");
    } finally {
      this.#cleanup();
      this.#state = "disposed";
      this.#revision++;
      this.#emit("application-disposed", {
        revision: this.#revision
      });
      this.#listeners.clear();
    }
  }
}
export function createPdfApplication(configuration = {}) {
  return new PdfApplication(configuration).initialize();
}
export function createHeadlessPdfApplication(
  configuration = {}
) {
  return createPdfApplication({
    ...configuration,
    host: null,
    installStyles: false
  });
}
`.trim();
/* ============================================================
 * FILE 84 - ACCEPTANCE
 * ============================================================ */
modules["84-acceptance.mjs"] = String.raw`
/**
 * Wave 4 - File 84
 * Full-catalog PDF acceptance and evidence.
 */
import {
  PDF_TOOL_CATALOG,
  getTool,
  normalizeWatermarkOptions
} from "./71-contract.mjs";
import {
  artifactToBlob
} from "./73-sources.mjs";
import {
  watermarkAppliesToPage,
  watermarkDisplayText,
  prepareWatermarkFont
} from "./78-preview.mjs";
import {
  artifactSha256
} from "./81-export.mjs";
import {
  EXPECTED_PDF_TOOL_IDS,
  inspectPdfCatalog,
  inspectEngineReadiness,
  verifyPageSelection,
  verifyPersianWatermark,
  createPdfFixture,
  verifyPdfArtifact,
  preparePdfAcceptance
} from "./82-acceptance-prep.mjs";
export const ACCEPTANCE_VERSION = "4.4.0";
export const PDF_ACCEPTANCE_IDS = Object.freeze([
  "merge-pdf",
  "split-pdf",
  "extract-pages",
  "delete-pages",
  "reorder-pages",
  "rotate-pages",
  "crop-pages",
  "resize-pages",
  "insert-pages",
  "organize-pages",
  "reverse-pages",
  "duplicate-pages",
  "compress-pdf",
  "repair-pdf",
  "optimize-pdf",
  "linearize-pdf",
  "sanitize-pdf",
  "images-to-pdf",
  "jpg-to-pdf",
  "png-to-pdf",
  "word-to-pdf",
  "excel-to-pdf",
  "powerpoint-to-pdf",
  "html-to-pdf",
  "text-to-pdf",
  "pdf-to-jpg",
  "pdf-to-png",
  "pdf-to-text",
  "pdf-to-html",
  "pdf-to-word",
  "pdf-to-excel",
  "pdf-to-powerpoint",
  "pdf-to-pdfa",
  "pdf-to-images",
  "watermark-pdf",
  "page-numbers",
  "header-footer",
  "background-pdf",
  "stamp-pdf",
  "metadata-editor",
  "annotate-pdf",
  "redact-pdf",
  "flatten-pdf",
  "encrypt-pdf",
  "decrypt-pdf",
  "protect-pdf",
  "unlock-pdf",
  "permissions-pdf",
  "sign-pdf",
  "certify-pdf",
  "fill-form",
  "flatten-forms",
  "extract-form-data",
  "import-form-data",
  "reset-form",
  "extract-images",
  "extract-attachments",
  "add-attachments",
  "remove-attachments",
  "native-export",
  "bot-route",
  "office-tools",
  "batch-process"
]);
export const PDF_MANUAL_REVIEW_IDS = Object.freeze([
  "watermark-pdf",
  "redact-pdf",
  "pdf-to-pdfa",
  "sign-pdf",
  "certify-pdf",
  "native-export",
  "bot-route"
]);
export const PDF_INDEPENDENT_CHECK_IDS = Object.freeze([
  "encrypt-pdf",
  "protect-pdf",
  "decrypt-pdf",
  "unlock-pdf",
  "permissions-pdf",
  "sign-pdf",
  "certify-pdf",
  "redact-pdf",
  "sanitize-pdf",
  "linearize-pdf",
  "pdf-to-pdfa",
  "word-to-pdf",
  "excel-to-pdf",
  "powerpoint-to-pdf",
  "pdf-to-word",
  "pdf-to-excel",
  "pdf-to-powerpoint",
  "office-tools",
  "bot-route",
  "native-export"
]);
const REVIEW = new Set(PDF_MANUAL_REVIEW_IDS);
const INDEPENDENT = new Set(PDF_INDEPENDENT_CHECK_IDS);
const PROTECTED_OUTPUT = new Set([
  "encrypt-pdf",
  "protect-pdf",
  "permissions-pdf"
]);
const CREDENTIAL_TOOLS = new Set([
  "encrypt-pdf",
  "protect-pdf",
  "decrypt-pdf",
  "unlock-pdf",
  "permissions-pdf"
]);
const EVIDENCE = new WeakMap();
function deepFreeze(value) {
  if (!value || typeof value !== "object") return value;
  for (const child of Object.values(value)) {
    deepFreeze(child);
  }
  return Object.freeze(value);
}
function check(condition, code) {
  if (condition !== true) {
    const error = new Error(code);
    error.code = code;
    throw error;
  }
}
function cancelled(signal) {
  check(!signal?.aborted, "ACCEPTANCE_CANCELLED");
}
function safeReference(value) {
  const reference = String(value || "");
  check(
    /^[A-Za-z0-9_.:/-]{1,160}$/.test(reference),
    "INVALID_EVIDENCE_REFERENCE"
  );
  return reference;
}
function sameIds(left, right) {
  return left.length === right.length &&
    left.every((value, index) => value === right[index]);
}
function exactMatrix() {
  const unique = new Set(PDF_ACCEPTANCE_IDS);
  check(
    PDF_ACCEPTANCE_IDS.length === 63 &&
    unique.size === 63,
    "ACCEPTANCE_MATRIX_INVALID"
  );
  check(
    sameIds(
      PDF_ACCEPTANCE_IDS,
      Array.from(EXPECTED_PDF_TOOL_IDS)
    ),
    "REFERENCE_REGISTER_MISMATCH"
  );
  const catalogIds = PDF_TOOL_CATALOG.map(tool => tool.id);
  check(
    catalogIds.length === 63 &&
    new Set(catalogIds).size === 63 &&
    catalogIds.every(id => unique.has(id)),
    "CATALOG_REGISTER_MISMATCH"
  );
}
export function pdfAcceptanceMatrix() {
  exactMatrix();
  return deepFreeze(
    PDF_ACCEPTANCE_IDS.map((id, index) => {
      const tool = getTool(id);
      return {
        index: index + 1,
        id,
        category: tool.category,
        route: tool.route,
        output: tool.output,
        minSources: tool.minSources,
        manualReview: REVIEW.has(id),
        independentCheck: INDEPENDENT.has(id),
        semanticCheck: true
      };
    })
  );
}
function textFile(name, text, type) {
  return {
    name,
    type,
    data: new Blob([text], { type })
  };
}
function standardOptions(id) {
  switch (id) {
    case "split-pdf":
      return { groupSize: 1 };
    case "extract-pages":
      return { pages: "1,3" };
    case "delete-pages":
      return { pages: "2" };
    case "reorder-pages":
    case "organize-pages":
      return { order: "3,1,2" };
    case "rotate-pages":
      return { pages: "1", angle: 90 };
    case "crop-pages":
      return {
        pages: "all",
        x: 20,
        y: 20,
        width: 380,
        height: 555
      };
    case "resize-pages":
      return {
        width: 500,
        height: 700,
        scaleContent: true
      };
    case "insert-pages":
      return { afterPage: 1 };
    case "duplicate-pages":
      return { pages: "1", copies: 1 };
    case "watermark-pdf":
      return {
        rasterScale: 2,
        watermark: {
          text: "123 محرمانه",
          locale: "fa",
          direction: "auto",
          fontFamily: "Vazirmatn",
          fontSize: 42,
          color: "#333333",
          opacity: 0.35,
          rotation: -30,
          pageRange: "1,3",
          position: "center",
          persianDigits: true
        }
      };
    case "stamp-pdf":
      return {
        text: "APPROVED",
        watermark: {
          text: "APPROVED",
          direction: "ltr",
          pageRange: "all",
          opacity: 0.6,
          position: "center"
        }
      };
    case "page-numbers":
      return {
        start: 1,
        template: "Page {page}",
        position: "bottom"
      };
    case "header-footer":
      return {
        text: "Wave 4 acceptance",
        position: "top"
      };
    case "background-pdf":
      return { color: "#e6f3ff" };
    case "metadata-editor":
      return {
        metadata: {
          title: "Wave 4 acceptance",
          author: "PDF QA"
        }
      };
    case "annotate-pdf":
      return {
        annotations: [
          { page: 1, x: 80, y: 100, text: "QA note" }
        ]
      };
    case "redact-pdf":
      return {
        regions: [
          { page: 1, rect: [25, 20, 390, 180] }
        ]
      };
    case "fill-form":
    case "import-form-data":
      return {
        values: {
          testName: "Wave 4 verified",
          accepted: true
        }
      };
    case "pdf-to-jpg":
      return { format: "jpg", scale: 1, quality: 0.9 };
    case "pdf-to-png":
      return { format: "png", scale: 1 };
    case "pdf-to-images":
      return { format: "png", scale: 1 };
    case "batch-process":
      return {
        targetToolId: "reverse-pages",
        toolOptions: {}
      };
    default:
      return {};
  }
}
function standardExpected(id) {
  switch (id) {
    case "merge-pdf":
    case "insert-pages":
      return { count: 1, pages: 6 };
    case "split-pdf":
      return { count: 3, pages: 1 };
    case "extract-pages":
    case "delete-pages":
      return { count: 1, pages: 2 };
    case "duplicate-pages":
      return { count: 1, pages: 4 };
    case "pdf-to-png":
    case "pdf-to-jpg":
    case "pdf-to-images":
      return { count: 3 };
    case "batch-process":
      return { count: 2, pages: 3 };
    case "bot-route":
      return { count: 1, pages: 3 };
    case "native-export":
      return { count: 1 };
    default:
      return {};
  }
}
const DEFAULT_SOURCE_KEYS = Object.freeze({
  "images-to-pdf": "png",
  "png-to-pdf": "png",
  "jpg-to-pdf": "jpg",
  "word-to-pdf": "docx",
  "excel-to-pdf": "xlsx",
  "powerpoint-to-pdf": "pptx",
  "office-tools": "office",
  "decrypt-pdf": "encrypted",
  "unlock-pdf": "encrypted",
  "extract-images": "imagePdf",
  "redact-pdf": "redactionPdf",
  "sanitize-pdf": "sanitizationPdf",
  "repair-pdf": "repairPdf"
});
export function createPdfAcceptanceFixtures(
  pdfLib,
  assets = {}
) {
  check(
    Boolean(pdfLib?.PDFDocument),
    "PDF_LIB_REQUIRED"
  );
  const registry = Object.create(null);
  for (const id of PDF_ACCEPTANCE_IDS) {
    registry[id] = async ({ signal } = {}) => {
      cancelled(signal);
      const fixture = async (options = {}) =>
        createPdfFixture(pdfLib, {
          pages: 3,
          ...options
        });
      const sample = DEFAULT_SOURCE_KEYS[id];
      let sources;
      let artifacts;
      if (sample) {
        check(
          Boolean(assets[sample]),
          "REQUIRED_SAMPLE_MISSING"
        );
        const source = typeof assets[sample] === "function"
          ? await assets[sample]({ id, signal })
          : assets[sample];
        sources = Array.isArray(source)
          ? source
          : [source];
      } else if (
        id === "merge-pdf" ||
        id === "insert-pages" ||
        id === "batch-process"
      ) {
        sources = [
          await fixture({ name: "first.pdf" }),
          await fixture({ name: "second.pdf" })
        ];
      } else if (
        id === "fill-form" ||
        id === "extract-form-data" ||
        id === "import-form-data" ||
        id === "flatten-forms" ||
        id === "reset-form"
      ) {
        sources = [
          await fixture({ form: true })
        ];
      } else if (
        id === "extract-attachments" ||
        id === "remove-attachments"
      ) {
        sources = [
          await fixture({ attachment: true })
        ];
      } else if (id === "add-attachments") {
        sources = [
          await fixture(),
          textFile(
            "attachment.txt",
            "Wave 4 attachment QA",
            "text/plain"
          )
        ];
      } else if (id === "text-to-pdf") {
        sources = [
          textFile(
            "text.txt",
            "Wave 4 PDF\n۱۲۳ متن فارسی",
            "text/plain"
          )
        ];
      } else if (id === "html-to-pdf") {
        sources = [
          textFile(
            "page.html",
            "<!doctype html><html><body>" +
            "<h1>Wave 4 PDF</h1>" +
            "<p dir=\"rtl\">متن فارسی</p>" +
            "</body></html>",
            "text/html"
          )
        ];
      } else if (id === "native-export") {
        artifacts = [await fixture()];
        sources = [];
      } else {
        sources = [await fixture()];
      }
      cancelled(signal);
      return {
        sources,
        artifacts,
        options: {
          ...standardOptions(id),
          ...(assets.options?.[id] || {})
        },
        expected: {
          ...standardExpected(id),
          ...(assets.expected?.[id] || {})
        },
        targetToolId: id === "bot-route"
          ? "reverse-pages"
          : undefined
      };
    };
  }
  return Object.freeze(registry);
}
async function readHeader(blob, length = 12) {
  return new Uint8Array(
    await blob.slice(0, length).arrayBuffer()
  );
}
function startsWithBytes(data, prefix) {
  return data.length >= prefix.length &&
    prefix.every((byte, index) => data[index] === byte);
}
function pdfHeader(data) {
  return startsWithBytes(
    data,
    [37, 80, 68, 70, 45]
  );
}
function validPng(data) {
  return startsWithBytes(
    data,
    [137, 80, 78, 71, 13, 10, 26, 10]
  );
}
function validJpeg(data) {
  return startsWithBytes(
    data,
    [255, 216, 255]
  );
}
async function inspectOneArtifact(
  pdfLib,
  artifact,
  id,
  expected
) {
  const blob = await artifactToBlob(artifact);
  check(
    Boolean(blob && blob.size > 0),
    "EMPTY_OUTPUT"
  );
  const header = await readHeader(blob);
  const tool = getTool(id);
  let pages = null;
  let format = "binary";
  const requirePdf =
    tool.output === "pdf" ||
    id === "bot-route" ||
    id === "batch-process";
  if (requirePdf || pdfHeader(header)) {
    check(pdfHeader(header), "INVALID_PDF_HEADER");
    format = "pdf";
    if (!PROTECTED_OUTPUT.has(id)) {
      await verifyPdfArtifact(
        pdfLib,
        artifact,
        expected.pages
      );
      const document = await pdfLib.PDFDocument.load(
        await blob.arrayBuffer()
      );
      pages = document.getPageCount();
      check(pages > 0, "OUTPUT_HAS_NO_PAGES");
      if (expected.pages != null) {
        check(
          pages === expected.pages,
          "PAGE_COUNT_MISMATCH"
        );
      }
      if (id === "metadata-editor") {
        check(
          document.getTitle() === "Wave 4 acceptance",
          "METADATA_NOT_UPDATED"
        );
      }
      if (id === "rotate-pages") {
        const rotation = document
          .getPage(0)
          .getRotation()
          .angle;
        check(
          ((rotation % 360) + 360) % 360 === 90,
          "ROTATION_NOT_APPLIED"
        );
      }
      if (id === "resize-pages") {
        const size = document.getPage(0).getSize();
        check(
          Math.abs(size.width - 500) < 0.1 &&
          Math.abs(size.height - 700) < 0.1,
          "PAGE_SIZE_NOT_APPLIED"
        );
      }
      if (
        id === "fill-form" ||
        id === "import-form-data"
      ) {
        const form = document.getForm();
        check(
          form.getTextField("testName").getText() ===
            "Wave 4 verified",
          "FORM_TEXT_NOT_APPLIED"
        );
        check(
          form.getCheckBox("accepted").isChecked(),
          "FORM_CHECKBOX_NOT_APPLIED"
        );
      }
      if (id === "flatten-forms") {
        check(
          document.getForm().getFields().length === 0,
          "FORM_NOT_FLATTENED"
        );
      }
    } else {
      // Encryption and permissions must be validated by
      // an independent password-aware PDF inspector.
      format = "protected-pdf";
    }
  } else if (
    id === "pdf-to-png" ||
    id === "pdf-to-jpg" ||
    id === "pdf-to-images"
  ) {
    const png = validPng(header);
    const jpg = validJpeg(header);
    check(
      id === "pdf-to-jpg" ? jpg : png,
      "INVALID_IMAGE_OUTPUT"
    );
    format = png ? "png" : "jpeg";
  } else if (
    id === "pdf-to-word" ||
    id === "pdf-to-excel" ||
    id === "pdf-to-powerpoint"
  ) {
    check(
      startsWithBytes(header, [80, 75, 3, 4]),
      "INVALID_OFFICE_CONTAINER"
    );
    format = "office-container";
  } else if (
    id === "pdf-to-text" ||
    id === "pdf-to-html"
  ) {
    const text = await blob.text();
    check(
      text.trim().length > 0,
      "EMPTY_TEXT_OUTPUT"
    );
    if (id === "pdf-to-text") {
      check(
        text.includes("Wave 4"),
        "EXPECTED_TEXT_NOT_EXTRACTED"
      );
    }
    format = id === "pdf-to-html" ? "html" : "text";
  } else if (id === "extract-form-data") {
    const parsed = JSON.parse(await blob.text());
    check(
      Boolean(parsed && typeof parsed === "object"),
      "INVALID_FORM_DATA"
    );
    format = "json";
  }
  const sha256 = await artifactSha256(artifact);
  check(
    /^[0-9a-f]{64}$/i.test(sha256),
    "INVALID_ARTIFACT_DIGEST"
  );
  return Object.freeze({
    bytes: blob.size,
    format,
    pages,
    sha256
  });
}
export async function verifyAcceptanceArtifacts(
  pdfLib,
  id,
  result,
  expected = {}
) {
  check(
    result?.status === "succeeded",
    "PROCESSING_NOT_SUCCESSFUL"
  );
  const artifacts = result.artifacts;
  check(
    Array.isArray(artifacts) &&
    artifacts.length > 0,
    "NO_OUTPUT_ARTIFACTS"
  );
  if (expected.count != null) {
    check(
      artifacts.length === expected.count,
      "ARTIFACT_COUNT_MISMATCH"
    );
  }
  const inspected = [];
  for (const artifact of artifacts) {
    inspected.push(
      await inspectOneArtifact(
        pdfLib,
        artifact,
        id,
        expected
      )
    );
  }
  return Object.freeze(inspected);
}
export async function verifyProcessedPersianWatermark({
  application,
  fixture,
  result,
  signal
}) {
  cancelled(signal);
  const options = normalizeWatermarkOptions(
    fixture.options.watermark
  );
  check(
    options.resolvedDirection === "rtl",
    "PERSIAN_DIRECTION_INVALID"
  );
  const display = watermarkDisplayText(options);
  check(
    display.includes("محرمانه") &&
    display.includes("۱۲۳"),
    "PERSIAN_DISPLAY_TEXT_INVALID"
  );
  check(
    watermarkAppliesToPage(options.pageRange, 1, 3) &&
    !watermarkAppliesToPage(options.pageRange, 2, 3) &&
    watermarkAppliesToPage(options.pageRange, 3, 3),
    "PERSIAN_PAGE_SELECTION_INVALID"
  );
  check(
    typeof document !== "undefined" &&
    Boolean(document.fonts),
    "BROWSER_FONT_CHECK_REQUIRED"
  );
  await prepareWatermarkFont(options, signal);
  const loadedFaces = await document.fonts.load(
    '42px "Vazirmatn"',
    display
  );
  check(
    loadedFaces.length > 0 &&
    loadedFaces.some(face => face.status === "loaded"),
    "PERSIAN_FONT_NOT_LOADED"
  );
  const renderer = application.runtime.previewRenderer;
  check(
    typeof renderer?.open === "function",
    "PERSIAN_RENDERER_REQUIRED"
  );
  const original = await artifactToBlob(
    fixture.sources[0]
  );
  const processed = await artifactToBlob(
    result.artifacts[0]
  );
  let before;
  let after;
  try {
    before = await renderer.open(original, { signal });
    after = await renderer.open(processed, { signal });
    check(
      before.pageCount === 3 &&
      after.pageCount === 3,
      "WATERMARK_DOCUMENT_SHAPE_INVALID"
    );
    const differences = [];
    for (let page = 1; page <= 3; page++) {
      cancelled(signal);
      const a = document.createElement("canvas");
      const b = document.createElement("canvas");
      try {
        await before.renderPage(page, {
          canvas: a,
          scale: 1,
          signal
        });
        await after.renderPage(page, {
          canvas: b,
          scale: 1,
          signal
        });
        check(
          a.width === b.width &&
          a.height === b.height &&
          a.width > 0 &&
          a.height > 0,
          "WATERMARK_RENDER_SIZE_MISMATCH"
        );
        const left = a.getContext("2d")
          .getImageData(0, 0, a.width, a.height).data;
        const right = b.getContext("2d")
          .getImageData(0, 0, b.width, b.height).data;
        let changed = 0;
        for (let i = 0; i < left.length; i += 4) {
          const distance =
            Math.abs(left[i] - right[i]) +
            Math.abs(left[i + 1] - right[i + 1]) +
            Math.abs(left[i + 2] - right[i + 2]);
          if (distance > 24) changed++;
        }
        differences.push(changed);
      } finally {
        a.width = a.height = 0;
        b.width = b.height = 0;
      }
    }
    check(
      differences[0] > 80 &&
      differences[2] > 80,
      "WATERMARK_NOT_VISIBLE"
    );
    check(
      differences[1] <= 20,
      "WATERMARK_WRONG_PAGE"
    );
    return Object.freeze({
      direction: "rtl",
      digits: "persian",
      font: "Vazirmatn",
      processedPages: 3,
      changedPixels: Object.freeze(differences)
    });
  } finally {
    try {
      await before?.close();
    } finally {
      await after?.close();
    }
  }
}
async function validateNativeDelivery(result, fixture) {
  const items = Array.isArray(result)
    ? result
    : [result];
  check(
    items.length === fixture.artifacts.length,
    "NATIVE_DELIVERY_COUNT_MISMATCH"
  );
  const evidence = [];
  for (let index = 0; index < items.length; index++) {
    const item = items[index];
    check(
      item?.saved === true || item?.initiated === true,
      "NATIVE_DELIVERY_FAILED"
    );
    const original = await artifactToBlob(
      fixture.artifacts[index]
    );
    check(
      item.bytes === original.size,
      "NATIVE_DELIVERY_SIZE_MISMATCH"
    );
    evidence.push({
      bytes: item.bytes,
      saved: item.saved === true,
      initiated: item.initiated === true,
      sha256: await artifactSha256(
        fixture.artifacts[index]
      )
    });
  }
  return evidence;
}
async function runNegativeBotCheck(application, spec, signal) {
  let denied = false;
  try {
    await application.executeBot(
      spec.targetToolId,
      spec.sources,
      spec.options,
      { remoteConsent: false, signal }
    );
  } catch (error) {
    denied = error?.code === "BOT_CONSENT_REQUIRED";
  }
  check(denied, "BOT_CONSENT_GATE_FAILED");
  let securityDenied = false;
  try {
    await application.executeBot(
      "encrypt-pdf",
      spec.sources,
      {},
      { remoteConsent: true, signal }
    );
  } catch (error) {
    securityDenied = error?.code === "BOT_TARGET_DENIED";
  }
  check(securityDenied, "BOT_SECURITY_GATE_FAILED");
}
async function runCase({
  application,
  pdfLib,
  id,
  fixture,
  credentials,
  signal
}) {
  cancelled(signal);
  const tool = getTool(id);
  const started = performance.now();
  const checks = ["catalog", "fixture", "semantic"];
  let artifacts = [];
  let evidenceDetails = {};
  if (id === "native-export") {
    const exported = await application.execute({
      toolId: id,
      artifacts: fixture.artifacts,
      options: fixture.options
    }, { signal });
    artifacts = await validateNativeDelivery(
      exported,
      fixture
    );
    evidenceDetails = {
      delivery: "native",
      artifacts: fixture.artifacts.length
    };
    checks.push("native-delivery", "artifact-digest");
  } else if (id === "bot-route") {
    await runNegativeBotCheck(
      application,
      fixture,
      signal
    );
    const result = await application.executeBot(
      fixture.targetToolId,
      fixture.sources,
      fixture.options,
      { remoteConsent: true, signal }
    );
    artifacts = await verifyAcceptanceArtifacts(
      pdfLib,
      id,
      result,
      fixture.expected
    );
    evidenceDetails = {
      consentDenied: true,
      securityDenied: true,
      targetToolId: fixture.targetToolId
    };
    checks.push(
      "consent",
      "security-denial",
      "artifact"
    );
  } else {
    const request = {
      toolId: id,
      sources: fixture.sources,
      options: fixture.options,
      route: "local"
    };
    const result = await application.execute(request, {
      signal,
      remoteConsent: false,
      credentials: CREDENTIAL_TOOLS.has(id)
        ? credentials
        : undefined
    });
    check(
      result?.route === "local",
      "UNEXPECTED_PROCESSING_ROUTE"
    );
    artifacts = await verifyAcceptanceArtifacts(
      pdfLib,
      id,
      result,
      fixture.expected
    );
    checks.push("local-route", "artifact");
    if (id === "watermark-pdf") {
      const preparation = await verifyPersianWatermark(
        normalizeWatermarkOptions(
          fixture.options.watermark
        ),
        3
      );
      check(
        preparation?.direction === "rtl" &&
        preparation?.displayText?.includes("محرمانه"),
        "PERSIAN_WATERMARK_PREPARATION_INVALID"
      );
      const rendered =
        await verifyProcessedPersianWatermark({
          application,
          fixture,
          result,
          signal
        });
      evidenceDetails = {
        persianPreparation: true,
        rendered
      };
      checks.push(
        "persian-direction",
        "persian-digits",
        "persian-font",
        "processed-pixels"
      );
    }
    if (id === "batch-process") {
      check(
        result.batch?.total === 2 &&
        result.batch?.succeeded === 2 &&
        result.batch?.failed === 0,
        "BATCH_EVIDENCE_INVALID"
      );
      evidenceDetails = {
        batch: result.batch
      };
      checks.push("batch-counts");
    }
    if (id === "office-tools") {
      check(
        result.route === "local" &&
        application.readiness().capabilities.office === true,
        "OFFICE_ROUTE_INVALID"
      );
      evidenceDetails = {
        officeLocal: true
      };
      checks.push("office-route");
    }
    if (PROTECTED_OUTPUT.has(id)) {
      checks.push("independent-inspection-required");
    }
  }
  const digest = await artifactSha256(
    new Blob([
      JSON.stringify({
        id,
        artifacts,
        evidenceDetails
      })
    ])
  );
  return {
    id,
    category: tool.category,
    route: tool.route,
    status: "passed",
    durationMs: Math.max(
      0,
      Math.round(performance.now() - started)
    ),
    checks,
    artifacts,
    evidenceDetails,
    digest,
    manualReview: REVIEW.has(id),
    independentCheck: INDEPENDENT.has(id)
  };
}
function failureCode(error) {
  const code = String(error?.code || "");
  return /^[A-Z][A-Z0-9_]{2,80}$/.test(code)
    ? code
    : "ACCEPTANCE_CASE_FAILED";
}
function engineSnapshot(application) {
  const readiness = application.readiness();
  const readinessData = readiness.engines;
  return {
    revision: application.revision,
    registered: readinessData.registered,
    missing: Array.from(readinessData.missing || [])
  };
}
function unchangedEngines(before, after) {
  return before.revision === after.revision &&
    before.registered === after.registered &&
    before.missing.length === after.missing.length &&
    before.missing.every(
      (id, index) => id === after.missing[index]
    );
}
export async function runPdfAcceptance({
  application,
  pdfLib,
  fixtures,
  assets = {},
  credentials,
  independentReference,
  manualReviewReference,
  signal
} = {}) {
  cancelled(signal);
  check(
    Boolean(application?.runtime && application?.readiness),
    "APPLICATION_REQUIRED"
  );
  check(
    Boolean(pdfLib?.PDFDocument),
    "PDF_LIB_REQUIRED"
  );
  exactMatrix();
  verifyPageSelection();
  const catalog = inspectPdfCatalog();
  check(
    catalog.ready === true &&
    catalog.count === 63,
    "CATALOG_NOT_READY"
  );
  const registry = fixtures ||
    createPdfAcceptanceFixtures(pdfLib, assets);
  const beforeEngines = engineSnapshot(application);
  const readiness = application.readiness();
  const engineReadiness = inspectEngineReadiness(
    application.runtime
  );
  check(
    readiness.engines.missing.length === 0 &&
    engineReadiness.missing.length === 0,
    "ACCEPTANCE_ENGINES_MISSING"
  );
  const prepared = await application.prepareAcceptance({
    pdfLib,
    signal
  });
  check(
    prepared?.ready === true &&
    prepared?.catalog?.count === 63 &&
    prepared?.engines?.missing?.length === 0,
    "ACCEPTANCE_PREPARATION_FAILED"
  );
  check(
    readiness.capabilities.preview === true,
    "PREVIEW_CAPABILITY_REQUIRED"
  );
  check(
    readiness.capabilities.office === true,
    "OFFICE_CAPABILITY_REQUIRED"
  );
  check(
    readiness.capabilities.bot === true,
    "BOT_CAPABILITY_REQUIRED"
  );
  check(
    credentials &&
    typeof credentials === "object",
    "SECURITY_CREDENTIALS_REQUIRED"
  );
  const started = performance.now();
  const results = [];
  for (const id of PDF_ACCEPTANCE_IDS) {
    cancelled(signal);
    const startedCase = performance.now();
    try {
      const factory = registry[id];
      check(
        typeof factory === "function",
        "FIXTURE_FACTORY_MISSING"
      );
      const fixture = await factory({ signal });
      check(
        fixture && typeof fixture === "object",
        "FIXTURE_INVALID"
      );
      const result = await runCase({
        application,
        pdfLib,
        id,
        fixture,
        credentials,
        signal
      });
      results.push(result);
    } catch (error) {
      if (signal?.aborted) throw error;
      results.push({
        id,
        category: getTool(id).category,
        route: getTool(id).route,
        status: "failed",
        durationMs: Math.max(
          0,
          Math.round(performance.now() - startedCase)
        ),
        checks: [],
        artifacts: [],
        evidenceDetails: {},
        digest: null,
        failureCode: failureCode(error),
        manualReview: REVIEW.has(id),
        independentCheck: INDEPENDENT.has(id)
      });
    }
  }
  const afterEngines = engineSnapshot(application);
  check(
    unchangedEngines(beforeEngines, afterEngines),
    "ENGINE_REGISTRY_CHANGED"
  );
  const passed = results.filter(
    result => result.status === "passed"
  );
  const failed = results.filter(
    result => result.status !== "passed"
  );
  const report = {
    version: ACCEPTANCE_VERSION,
    suite: "pdf-catalog",
    catalogCount: 63,
    total: 63,
    passed: passed.length,
    failed: failed.length,
    manualReviewPending: PDF_MANUAL_REVIEW_IDS.length,
    independentCheckPending:
      PDF_INDEPENDENT_CHECK_IDS.length,
    independentReference: independentReference == null
      ? null
      : safeReference(independentReference),
    manualReviewReference: manualReviewReference == null
      ? null
      : safeReference(manualReviewReference),
    durationMs: Math.max(
      0,
      Math.round(performance.now() - started)
    ),
    results
  };
  EVIDENCE.set(report, true);
  return deepFreeze(report);
}
export function assertPdfAcceptanceEvidence(
  report,
  {
    requireReferences = false,
    independentReference,
    manualReviewReference
  } = {}
) {
  check(
    report &&
    EVIDENCE.get(report) === true,
    "UNTRUSTED_ACCEPTANCE_EVIDENCE"
  );
  check(
    report.version === ACCEPTANCE_VERSION &&
    report.suite === "pdf-catalog" &&
    report.catalogCount === 63 &&
    report.total === 63 &&
    report.passed === 63 &&
    report.failed === 0 &&
    Array.isArray(report.results) &&
    report.results.length === 63,
    "PDF_ACCEPTANCE_INCOMPLETE"
  );
  const ids = report.results.map(result => result.id);
  check(
    sameIds(ids, Array.from(PDF_ACCEPTANCE_IDS)),
    "PDF_ACCEPTANCE_ORDER_INVALID"
  );
  for (const result of report.results) {
    check(
      result.status === "passed" &&
      Array.isArray(result.checks) &&
      result.checks.length >= 3 &&
      Array.isArray(result.artifacts) &&
      result.artifacts.length > 0 &&
      /^[0-9a-f]{64}$/i.test(result.digest),
      "PDF_ACCEPTANCE_RESULT_INVALID"
    );
    check(
      result.manualReview === REVIEW.has(result.id) &&
      result.independentCheck ===
        INDEPENDENT.has(result.id),
      "PDF_REVIEW_MARKER_INVALID"
    );
  }
  check(
    report.manualReviewPending ===
      PDF_MANUAL_REVIEW_IDS.length &&
    report.independentCheckPending ===
      PDF_INDEPENDENT_CHECK_IDS.length,
    "PDF_REVIEW_COUNT_INVALID"
  );
  const independent = independentReference == null
    ? report.independentReference
    : safeReference(independentReference);
  const manual = manualReviewReference == null
    ? report.manualReviewReference
    : safeReference(manualReviewReference);
  if (requireReferences) {
    check(
      typeof independent === "string" &&
      independent.length > 0,
      "INDEPENDENT_REVIEW_REFERENCE_REQUIRED"
    );
    check(
      typeof manual === "string" &&
      manual.length > 0,
      "MANUAL_REVIEW_REFERENCE_REQUIRED"
    );
  }
  return Object.freeze({
    version: report.version,
    catalogCount: 63,
    passed: 63,
    failed: 0,
    manualReviewPending:
      report.manualReviewPending,
    independentCheckPending:
      report.independentCheckPending,
    independentReference: independent || null,
    manualReviewReference: manual || null
  });
}
export function pdfAcceptanceSummary(report) {
  const evidence = assertPdfAcceptanceEvidence(report);
  return Object.freeze({
    version: evidence.version,
    catalogCount: evidence.catalogCount,
    total: 63,
    passed: evidence.passed,
    failed: evidence.failed,
    durationMs: report.durationMs,
    manualReviewIds: PDF_MANUAL_REVIEW_IDS,
    independentCheckIds: PDF_INDEPENDENT_CHECK_IDS
  });
}
export function pdfAcceptanceBlob(report) {
  assertPdfAcceptanceEvidence(report);
  return new Blob([
    JSON.stringify(report, null, 2),
    "\n"
  ], {
    type: "application/json;charset=utf-8"
  });
}
`.trim();
/* ============================================================
 * FILE 85 - RELEASE
 * ============================================================ */
modules["85-release.mjs"] = String.raw`
/**
 * Wave 4 - File 85
 * PDF production release gate.
 */
import {
  ACCEPTANCE_VERSION,
  PDF_ACCEPTANCE_IDS,
  PDF_INDEPENDENT_CHECK_IDS,
  PDF_MANUAL_REVIEW_IDS,
  assertPdfAcceptanceEvidence
} from "./84-acceptance.mjs";
export const RELEASE_VERSION = "4.4.0";
export const PDF_RELEASE_REQUIREMENTS = Object.freeze({
  acceptanceVersion: ACCEPTANCE_VERSION,
  catalogCount: 63,
  passed: 63,
  failed: 0,
  manualReviewIds: PDF_MANUAL_REVIEW_IDS,
  independentCheckIds: PDF_INDEPENDENT_CHECK_IDS,
  requireIndependentReference: true,
  requireManualReviewReference: true,
  requireAcceptanceEvidence: true
});
export class PdfReleaseError extends Error {
  constructor(code, message, details = {}) {
    super(message);
    this.name = "PdfReleaseError";
    this.code = code;
    this.details = details;
  }
}
function fail(code, message, details) {
  throw new PdfReleaseError(code, message, details);
}
function freeze(value) {
  if (!value || typeof value !== "object") return value;
  for (const child of Object.values(value)) {
    freeze(child);
  }
  return Object.freeze(value);
}
function evidenceOptions(options) {
  return {
    requireReferences: true,
    independentReference: options.independentReference,
    manualReviewReference: options.manualReviewReference
  };
}
function validateSummary(summary, evidence) {
  if (
    !summary ||
    typeof summary !== "object" ||
    summary.version !== evidence.version ||
    summary.catalogCount !== 63 ||
    summary.passed !== 63 ||
    summary.failed !== 0
  ) {
    fail(
      "RELEASE_SUMMARY_INVALID",
      "The supplied release summary does not match acceptance.",
      { summary }
    );
  }
}
function validateReleaseInputs(options) {
  if (
    !options ||
    typeof options !== "object" ||
    Array.isArray(options)
  ) {
    fail(
      "RELEASE_OPTIONS_REQUIRED",
      "Release options are required."
    );
  }
  if (options.acceptanceVersion != null &&
      options.acceptanceVersion !== ACCEPTANCE_VERSION) {
    fail(
      "RELEASE_VERSION_MISMATCH",
      "The release acceptance version is incompatible.",
      {
        expected: ACCEPTANCE_VERSION,
        actual: options.acceptanceVersion
      }
    );
  }
  if (options.report == null) {
    fail(
      "RELEASE_ACCEPTANCE_REQUIRED",
      "A PDF acceptance report is required."
    );
  }
}
export function createPdfReleaseManifest(options = {}) {
  validateReleaseInputs(options);
  const evidence = assertPdfAcceptanceEvidence(
    options.report,
    evidenceOptions(options)
  );
  if (options.summary != null) {
    validateSummary(options.summary, evidence);
  }
  return freeze({
    releaseVersion: RELEASE_VERSION,
    acceptanceVersion: evidence.version,
    catalogCount: 63,
    total: 63,
    passed: evidence.passed,
    failed: evidence.failed,
    acceptanceIds: PDF_ACCEPTANCE_IDS,
    manualReviewIds: PDF_MANUAL_REVIEW_IDS,
    independentCheckIds: PDF_INDEPENDENT_CHECK_IDS,
    independentReference: evidence.independentReference,
    manualReviewReference: evidence.manualReviewReference,
    requirements: PDF_RELEASE_REQUIREMENTS,
    productionAuthorized: true
  });
}
export function assertPdfRelease(manifest) {
  if (
    !manifest ||
    typeof manifest !== "object" ||
    manifest.releaseVersion !== RELEASE_VERSION ||
    manifest.acceptanceVersion !== ACCEPTANCE_VERSION ||
    manifest.catalogCount !== 63 ||
    manifest.total !== 63 ||
    manifest.passed !== 63 ||
    manifest.failed !== 0 ||
    manifest.productionAuthorized !== true ||
    !Array.isArray(manifest.acceptanceIds) ||
    manifest.acceptanceIds.length !== 63 ||
    !Array.isArray(manifest.manualReviewIds) ||
    manifest.manualReviewIds.length !==
      PDF_MANUAL_REVIEW_IDS.length ||
    !Array.isArray(manifest.independentCheckIds) ||
    manifest.independentCheckIds.length !==
      PDF_INDEPENDENT_CHECK_IDS.length ||
    typeof manifest.independentReference !== "string" ||
    manifest.independentReference.length === 0 ||
    typeof manifest.manualReviewReference !== "string" ||
    manifest.manualReviewReference.length === 0
  ) {
    fail(
      "PDF_RELEASE_NOT_AUTHORIZED",
      "The PDF release manifest is incomplete or unauthorized."
    );
  }
  const same = (left, right) =>
    left.length === right.length &&
    left.every((value, index) => value === right[index]);
  if (
    !same(manifest.acceptanceIds, PDF_ACCEPTANCE_IDS) ||
    !same(manifest.manualReviewIds, PDF_MANUAL_REVIEW_IDS) ||
    !same(
      manifest.independentCheckIds,
      PDF_INDEPENDENT_CHECK_IDS
    )
  ) {
    fail(
      "PDF_RELEASE_REGISTER_MISMATCH",
      "The PDF release registers do not match acceptance."
    );
  }
  return true;
}
export function pdfReleaseSummary(manifest) {
  assertPdfRelease(manifest);
  return freeze({
    releaseVersion: manifest.releaseVersion,
    acceptanceVersion: manifest.acceptanceVersion,
    catalogCount: manifest.catalogCount,
    total: manifest.total,
    passed: manifest.passed,
    failed: manifest.failed,
    manualReviewPending: manifest.manualReviewIds.length,
    independentCheckPending:
      manifest.independentCheckIds.length,
    productionAuthorized: true
  });
}
export function pdfReleaseBlob(manifest) {
  assertPdfRelease(manifest);
  return new Blob([
    JSON.stringify(manifest, null, 2),
    "\n"
  ], {
    type: "application/json;charset=utf-8"
  });
}
`.trim();
/* ============================================================
 * FILE 86 - INDEX
 * ============================================================ */
modules["86-index.mjs"] = String.raw`
/**
 * Wave 4 - File 86
 * Public PDF catalog application API.
 */
export {
  PDF_TOOL_CATALOG,
  CATALOG_COUNT,
  PDF_CATEGORIES,
  PDF_ROUTE_REQUIREMENTS,
  DEFAULT_WATERMARK_OPTIONS,
  normalizeWatermarkOptions,
  getTool
} from "./71-contract.mjs";
export {
  createPdfPipeline,
  PdfPipelineError
} from "./72-pipeline.mjs";
export {
  createPdfSourceStore,
  inspectPdfSource,
  artifactToBlob,
  PdfSourceError
} from "./73-sources.mjs";
export {
  createPdfView,
  PdfViewError
} from "./74-view.mjs";
export {
  createPdfController,
  PdfControllerError
} from "./75-controller.mjs";
export {
  createPdfRuntime,
  PdfRuntimeError
} from "./76-runtime.mjs";
export {
  installPdfStyles,
  bindPdfTheme,
  PdfStyleError
} from "./77-styles.mjs";
export {
  createPdfPreview,
  watermarkAppliesToPage,
  watermarkDisplayText,
  prepareWatermarkFont,
  PdfPreviewError
} from "./78-preview.mjs";
export {
  createPdfEngines,
  PdfEngineError
} from "./79-engines.mjs";
export {
  runPdfBatch,
  createBatchToolHandler,
  PdfBatchError
} from "./80-batch.mjs";
export {
  preparePdfExport,
  exportPdfArtifacts,
  createExportService,
  artifactSha256,
  PdfExportError
} from "./81-export.mjs";
export {
  EXPECTED_PDF_TOOL_IDS,
  inspectPdfCatalog,
  inspectEngineReadiness,
  verifyPageSelection,
  verifyPersianWatermark,
  createPdfFixture,
  verifyPdfArtifact,
  preparePdfAcceptance,
  PdfAcceptancePrepError
} from "./82-acceptance-prep.mjs";
export {
  INTEGRATION_VERSION,
  PDF_APPLICATION_DEFAULTS,
  PERSIAN_WATERMARK_PRESET,
  PdfIntegrationError,
  PdfApplication,
  createPdfApplication,
  createHeadlessPdfApplication
} from "./83-integration.mjs";
export {
  ACCEPTANCE_VERSION,
  PDF_ACCEPTANCE_IDS,
  PDF_MANUAL_REVIEW_IDS,
  PDF_INDEPENDENT_CHECK_IDS,
  pdfAcceptanceMatrix,
  createPdfAcceptanceFixtures,
  verifyAcceptanceArtifacts,
  verifyProcessedPersianWatermark,
  runPdfAcceptance,
  assertPdfAcceptanceEvidence,
  pdfAcceptanceSummary,
  pdfAcceptanceBlob
} from "./84-acceptance.mjs";
export {
  RELEASE_VERSION,
  PDF_RELEASE_REQUIREMENTS,
  PdfReleaseError,
  createPdfReleaseManifest,
  assertPdfRelease,
  pdfReleaseSummary,
  pdfReleaseBlob
} from "./85-release.mjs";
export const PDF_CATALOG_VERSION = "4.4.0";
export const PDF_CATALOG_MODULES = Object.freeze([
  "71-contract.mjs",
  "72-pipeline.mjs",
  "73-sources.mjs",
  "74-view.mjs",
  "75-controller.mjs",
  "76-runtime.mjs",
  "77-styles.mjs",
  "78-preview.mjs",
  "79-engines.mjs",
  "80-batch.mjs",
  "81-export.mjs",
  "82-acceptance-prep.mjs",
  "83-integration.mjs",
  "84-acceptance.mjs",
  "85-release.mjs",
  "86-index.mjs"
]);
export const PDF_CATALOG_FEATURES = Object.freeze({
  toolCount: 63,
  persianWatermark: true,
  nativeExport: true,
  botRoute: true,
  encryption: true,
  office: true,
  batch: true,
  acceptance: true,
  releaseGate: true
});
`.trim();
/* ============================================================
 * SOURCE PREPARATION AND VERIFICATION
 * ============================================================ */
const sourceEntries = Object.entries(modules).sort(
  ([left], [right]) => left.localeCompare(right)
);
const expectedFiles = [
  "83-integration.mjs",
  "84-acceptance.mjs",
  "85-release.mjs",
  "86-index.mjs"
];
if (
  sourceEntries.length !== expectedFiles.length ||
  sourceEntries.some(
    ([name], index) => name !== expectedFiles[index]
  )
) {
  throw new Error("Unexpected Wave 4 Part 4 source register.");
}
for (const [name, source] of sourceEntries) {
  if (!source || source.length < 1000) {
    throw new Error(`Source ${name} is incomplete.`);
  }
  if (
    source.includes("String.fromCharCode(96)") ||
    source.includes("`")
  ) {
    throw new Error(
      `Source ${name} contains an unsupported template delimiter.`
    );
  }
}
const requiredMarkers = {
  "83-integration.mjs": [
    "PdfApplication",
    "executeBot",
    "PERSIAN_WATERMARK_PRESET",
    "BOT_TARGET_DENIED",
    "createHeadlessPdfApplication"
  ],
  "84-acceptance.mjs": [
    "PDF_ACCEPTANCE_IDS",
    "verifyProcessedPersianWatermark",
    "runPdfAcceptance",
    "assertPdfAcceptanceEvidence",
    "independentCheck"
  ],
  "85-release.mjs": [
    "createPdfReleaseManifest",
    "assertPdfRelease",
    "productionAuthorized"
  ],
  "86-index.mjs": [
    "PDF_CATALOG_MODULES",
    "PDF_CATALOG_FEATURES",
    "86-index.mjs"
  ]
};
for (const [name, markers] of Object.entries(requiredMarkers)) {
  for (const marker of markers) {
    if (!modules[name].includes(marker)) {
      throw new Error(
        `Source ${name} is missing required marker ${marker}.`
      );
    }
  }
}
const manifest = {
  wave: 4,
  part: 4,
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
  fs.writeFileSync(
    path.join(output, name),
    source + "\n",
    "utf8"
  );
}
fs.writeFileSync(
  path.join(output, "manifest.json"),
  JSON.stringify(manifest, null, 2) + "\n",
  "utf8"
);
for (const [name] of sourceEntries) {
  const file = path.join(output, name);
  const check = spawnSync(
    process.execPath,
    ["--check", file],
    { encoding: "utf8" }
  );
  if (check.status !== 0) {
    throw new Error(
      `Syntax check failed for ${name}:\n` +
      `${check.stderr || check.stdout}`
    );
  }
}
function sha256(data) {
  return createHash("sha256")
    .update(data)
    .digest("hex");
}
function escapePdf(value) {
  return String(value)
    .replace(/\\/g, "\\\\")
    .replace(/\(/g, "\\(")
    .replace(/\)/g, "\\)")
    .replace(/\r/g, " ")
    .replace(/\n/g, " ");
}
function wrap(value, width) {
  const words = String(value).split(/\s+/);
  const lines = [];
  let line = "";
  for (const word of words) {
    const candidate = line ? `${line} ${word}` : word;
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
/* ============================================================
 * PDF AUTHORING ENGINE
 * ============================================================ */
class Pdf {
  constructor() {
    this.objects = [];
    this.pages = [];
    this.outline = [];
    this.attachments = [];
  }
  object(body) {
    this.objects.push(body);
    return this.objects.length;
  }
  reserve() {
    this.objects.push(null);
    return this.objects.length;
  }
  set(id, body) {
    this.objects[id - 1] = body;
  }
  stream(data, dictionary = "") {
    const buffer = Buffer.isBuffer(data)
      ? data
      : Buffer.from(String(data), "utf8");
    return Buffer.concat([
      Buffer.from(
        `<< /Length ${buffer.length} ${dictionary} >>\nstream\n`,
        "utf8"
      ),
      buffer,
      Buffer.from("\nendstream", "utf8")
    ]);
  }
  addPage(content, resources = "") {
    const contentId = this.object(this.stream(content));
    const pageId = this.object(
      `<< /Type /Page /Parent {{PAGES}} 0 R ` +
      `/MediaBox [0 0 612 792] ` +
      `/Resources << /Font << /F1 {{FONT}} 0 R ` +
      `/F2 {{BOLD}} 0 R /F3 {{MONO}} 0 R >> ` +
      `${resources} >> /Contents ${contentId} 0 R >>`
    );
    this.pages.push(pageId);
    return pageId;
  }
  textPage(lines, options = {}) {
    const {
      title = "",
      subtitle = "",
      font = "F1",
      size = 10,
      leading = 14,
      left = 54,
      top = 738,
      footer = true
    } = options;
    const commands = [];
    let y = top;
    const draw = (value, x, yy, f, s) => {
      commands.push(
        `BT /${f} ${s} Tf ${x} ${yy} Td ` +
        `(${escapePdf(value)}) Tj ET`
      );
    };
    if (title) {
      draw(title, left, y, "F2", 18);
      y -= 26;
    }
    if (subtitle) {
      draw(subtitle, left, y, "F1", 10);
      y -= 22;
    }
    for (const item of lines) {
      const value = typeof item === "string"
        ? item
        : item.text;
      const itemFont = typeof item === "string"
        ? font
        : item.font || font;
      const itemSize = typeof item === "string"
        ? size
        : item.size || size;
      const itemLeading = typeof item === "string"
        ? leading
        : item.leading || leading;
      const indent = typeof item === "string"
        ? 0
        : item.indent || 0;
      if (value === "") {
        y -= itemLeading;
        continue;
      }
      draw(value, left + indent, y, itemFont, itemSize);
      y -= itemLeading;
    }
    if (footer) {
      draw(
        `Wave 4 Part 4 - Files 83-86 - ${this.pages.length + 1}`,
        54,
        36,
        "F1",
        8
      );
    }
    return this.addPage(commands.join("\n"));
  }
  addOutline(title, pageId) {
    this.outline.push({ title, pageId });
  }
  addAttachment(name, data, description) {
    const buffer = Buffer.from(String(data), "utf8");
    const key = name.replace(/\s+/g, "_");
    const fileId = this.object(
      this.stream(buffer, "/Type /EmbeddedFile")
    );
    const specId = this.object(
      `<< /Type /Filespec /F (${escapePdf(name)}) ` +
      `/UF (${escapePdf(name)}) ` +
      `/Desc (${escapePdf(description)}) ` +
      `/EF << /F ${fileId} 0 R /UF ${fileId} 0 R >> >>`
    );
    this.attachments.push({ name, key, specId });
  }
}
const pdf = new Pdf();
function sectionPage(title, subtitle, lines) {
  const page = pdf.textPage(lines, { title, subtitle });
  pdf.addOutline(title, page);
  return page;
}
/* ============================================================
 * COVER
 * ============================================================ */
const coverLines = [
  { text: "Wave 4", font: "F2", size: 34, leading: 42 },
  {
    text: "PDF Catalog Tools",
    font: "F2",
    size: 24,
    leading: 34
  },
  {
    text: "Part 4 of 4 - Files 83-86",
    font: "F1",
    size: 15,
    leading: 30
  },
  "",
  "Integration, full-catalog acceptance, release gate, and",
  "the public application index for all 63 PDF tools.",
  "",
  { text: "Included files", font: "F2", size: 13, leading: 22 },
  ...sourceEntries.map(([name]) => `  ${name}`),
  "",
  { text: "Primary guarantees", font: "F2", size: 13, leading: 22 },
  "  - Persian RTL watermark verification",
  "  - Native export delivery verification",
  "  - Consent-gated bot routing",
  "  - Local-only encryption and security operations",
  "  - Office conversion routes",
  "  - Batch processing verification",
  "  - Production release requires independent and manual",
  "    review references.",
  "",
  `Version: ${VERSION}`,
  `Catalog tools: ${manifest.catalogCount}`,
  `Generated: ${manifest.generatedAt}`,
  "",
  "The exact UTF-8 source modules and manifest are embedded",
  "as PDF attachments. Numbered listings follow the design",
  "and acceptance documentation."
];
const coverPage = pdf.textPage(coverLines, {
  top: 720,
  leading: 17
});
pdf.addOutline("Cover", coverPage);
/* ============================================================
 * ARCHITECTURE
 * ============================================================ */
sectionPage(
  "1. Architecture",
  "How Files 83-86 complete Wave 4",
  [
    ...wrap(
      "File 83 composes the catalog, controller, runtime, " +
      "styles, engines, batch handler, export service, and " +
      "acceptance preparation into one lifecycle-managed " +
      "application. Security operations remain local. Bot " +
      "routing requires explicit consent and rejects " +
      "credentials, security operations, and automation " +
      "targets.",
      88
    ),
    "",
    ...wrap(
      "File 84 executes every one of the 63 catalog tools " +
      "with deterministic fixtures. It verifies semantic " +
      "results, artifact headers, page counts, form values, " +
      "metadata, rotation, page size, office containers, " +
      "native delivery, bot consent denial, batch counts, " +
      "and the processed Persian watermark pixels.",
      88
    ),
    "",
    ...wrap(
      "File 85 refuses production authorization unless the " +
      "trusted acceptance report passes all 63 cases and " +
      "both independent-review and manual-review references " +
      "are present. File 86 publishes the complete Wave 4 " +
      "public API without exposing internal constructors.",
      88
    ),
    "",
    { text: "Dependency direction", font: "F2", size: 12 },
    "  71 contract",
    "  72 pipeline",
    "  73 sources",
    "  74 view",
    "  75 controller",
    "  76 runtime",
    "  77 styles",
    "  78 preview and Persian watermark",
    "  79 engines",
    "  80 batch",
    "  81 export",
    "  82 acceptance preparation",
    "  83 integration",
    "  84 acceptance",
    "  85 release",
    "  86 public index"
  ]
);
/* ============================================================
 * SOURCE REGISTER
 * ============================================================ */
sectionPage(
  "2. Source Register",
  "Exact files, sizes, lines, and SHA-256 digests",
  manifest.files.flatMap(file => [
    { text: file.name, font: "F2", size: 12, leading: 18 },
    `  Bytes: ${file.bytes}`,
    `  Lines: ${file.lines}`,
    `  SHA-256: ${file.sha256.slice(0, 32)}`,
    `           ${file.sha256.slice(32)}`,
    ""
  ])
);
/* ============================================================
 * REQUIREMENTS
 * ============================================================ */
sectionPage(
  "3. Requirements and Safety",
  "Persian watermark, native export, bot route, encrypt, office",
  [
    { text: "Persian watermark", font: "F2", size: 12 },
    ...wrap(
      "The preset uses Persian text, automatic RTL " +
      "direction, Vazirmatn, Persian digits, rotation, " +
      "opacity, and page-range selection. Acceptance checks " +
      "the processed PDF pixels on selected and unselected " +
      "pages.",
      88
    ),
    "",
    { text: "Native export", font: "F2", size: 12 },
    ...wrap(
      "Native delivery must report saved or initiated for " +
      "every artifact and preserve the exact artifact byte " +
      "count. ZIP and directory modes remain separate from " +
      "native picker and download delivery.",
      88
    ),
    "",
    { text: "Bot route", font: "F2", size: 12 },
    ...wrap(
      "Bot routing is disabled by default. It requires an " +
      "authenticated adapter, explicit consent, and a " +
      "bot-eligible target. Security, automation, and " +
      "credential-bearing operations are denied before any " +
      "remote request.",
      88
    ),
    "",
    { text: "Encryption and security", font: "F2", size: 12 },
    ...wrap(
      "Encrypt, decrypt, protect, unlock, permissions, " +
      "signing, certification, redaction, and sanitization " +
      "remain local. Protected outputs require independent " +
      "password-aware or document-security inspection.",
      88
    ),
    "",
    { text: "Office", font: "F2", size: 12 },
    ...wrap(
      "Word, Excel, PowerPoint, and general office tools " +
      "require an explicitly enabled office capability. " +
      "Acceptance validates office container signatures and " +
      "the selected processing route.",
      88
    ),
    "",
    { text: "Batch", font: "F2", size: 12 },
    ...wrap(
      "Batch acceptance processes two sources and requires " +
      "total, succeeded, and failed counts to match the " +
      "returned artifacts exactly.",
      88
    )
  ]
);
/* ============================================================
 * CATALOG DOCUMENTATION
 * ============================================================ */
const catalogGroups = [
  [
    "Page operations",
    [
      "merge-pdf", "split-pdf", "extract-pages",
      "delete-pages", "reorder-pages", "rotate-pages",
      "crop-pages", "resize-pages", "insert-pages",
      "organize-pages", "reverse-pages",
      "duplicate-pages"
    ]
  ],
  [
    "Optimization and integrity",
    [
      "compress-pdf", "repair-pdf", "optimize-pdf",
      "linearize-pdf", "sanitize-pdf"
    ]
  ],
  [
    "Convert to PDF",
    [
      "images-to-pdf", "jpg-to-pdf", "png-to-pdf",
      "word-to-pdf", "excel-to-pdf",
      "powerpoint-to-pdf", "html-to-pdf",
      "text-to-pdf"
    ]
  ],
  [
    "Convert from PDF",
    [
      "pdf-to-jpg", "pdf-to-png", "pdf-to-text",
      "pdf-to-html", "pdf-to-word", "pdf-to-excel",
      "pdf-to-powerpoint", "pdf-to-pdfa",
      "pdf-to-images"
    ]
  ],
  [
    "Edit and annotate",
    [
      "watermark-pdf", "page-numbers", "header-footer",
      "background-pdf", "stamp-pdf", "metadata-editor",
      "annotate-pdf", "redact-pdf", "flatten-pdf"
    ]
  ],
  [
    "Security",
    [
      "encrypt-pdf", "decrypt-pdf", "protect-pdf",
      "unlock-pdf", "permissions-pdf", "sign-pdf",
      "certify-pdf"
    ]
  ],
  [
    "Forms",
    [
      "fill-form", "flatten-forms", "extract-form-data",
      "import-form-data", "reset-form"
    ]
  ],
  [
    "Extraction and attachments",
    [
      "extract-images", "extract-attachments",
      "add-attachments", "remove-attachments"
    ]
  ],
  [
    "Automation",
    [
      "native-export", "bot-route", "office-tools",
      "batch-process"
    ]
  ]
];
let catalogNumber = 0;
for (const [group, ids] of catalogGroups) {
  const lines = [];
  for (const id of ids) {
    catalogNumber++;
    lines.push(
      `${String(catalogNumber).padStart(2, "0")}  ${id}`
    );
  }
  sectionPage(
    `Catalog - ${group}`,
    `${ids.length} tools in this group`,
    [
      ...lines,
      "",
      ...wrap(
        "Each operation is covered by the File 84 " +
        "acceptance matrix. Fixture construction, semantic " +
        "checks, artifact inspection, and digest recording " +
        "are required before a result can pass.",
        88
      )
    ]
  );
}
if (catalogNumber !== 63) {
  throw new Error("Catalog documentation is incomplete.");
}
/* ============================================================
 * RUNTIME DOCUMENTATION
 * ============================================================ */
sectionPage(
  "4. Runtime Integration",
  "Lifecycle, provider replacement, and route enforcement",
  [
    { text: "Initialization", font: "F2", size: 12 },
    ...wrap(
      "The application verifies the 63-tool catalog, " +
      "creates the runtime, installs the engine bundle, " +
      "applies provider overrides, registers batch " +
      "processing, subscribes to sanitized runtime events, " +
      "and optionally mounts the controller and theme.",
      88
    ),
    "",
    { text: "Provider replacement", font: "F2", size: 12 },
    ...wrap(
      "Provider changes are rejected while work is active. " +
      "Replacement is transactional: if any registration " +
      "fails, the previous engine register is restored.",
      88
    ),
    "",
    { text: "Execution", font: "F2", size: 12 },
    ...wrap(
      "Native export, bot route, and ordinary operations " +
      "share operation accounting and cancellation. " +
      "Security operations cannot use a non-local route. " +
      "Credentials are forwarded only to the runtime and " +
      "are never included in sanitized events.",
      88
    ),
    "",
    { text: "Disposal", font: "F2", size: 12 },
    ...wrap(
      "Disposal aborts active work, cancels runtime jobs, " +
      "destroys the controller, removes styles, unbinds " +
      "the theme, and clears listeners. Resource cleanup " +
      "continues even if one cleanup step fails.",
      88
    )
  ]
);
/* ============================================================
 * ACCEPTANCE DOCUMENTATION
 * ============================================================ */
sectionPage(
  "5. Acceptance and Release",
  "Evidence required before production authorization",
  [
    { text: "Acceptance matrix", font: "F2", size: 12 },
    ...wrap(
      "All 63 operations run once, in catalog order. Each " +
      "case records checks, artifact byte counts, formats, " +
      "page counts where applicable, SHA-256 digests, " +
      "duration, manual-review markers, and independent-" +
      "check markers.",
      88
    ),
    "",
    { text: "Semantic checks", font: "F2", size: 12 },
    "  - PDF, PNG, JPEG, office, text, HTML, and JSON",
    "    signatures",
    "  - Expected page and artifact counts",
    "  - Metadata, rotation, and page-size changes",
    "  - Form values and flattened forms",
    "  - Persian watermark direction, digits, font, and",
    "    processed pixels",
    "  - Native saved or initiated delivery",
    "  - Bot consent and security denial",
    "  - Batch totals and office route",
    "",
    { text: "Manual review", font: "F2", size: 12 },
    "  watermark-pdf, redact-pdf, pdf-to-pdfa, sign-pdf,",
    "  certify-pdf, native-export, bot-route",
    "",
    { text: "Independent checks", font: "F2", size: 12 },
    ...wrap(
      "Encryption, protection, decryption, unlocking, " +
      "permissions, signing, certification, redaction, " +
      "sanitization, linearization, PDF/A, office " +
      "conversions, bot routing, and native export require " +
      "independent evidence references.",
      88
    ),
    "",
    { text: "Release gate", font: "F2", size: 12 },
    ...wrap(
      "File 85 authorizes production only when the trusted " +
      "acceptance evidence is complete and both review " +
      "references are present. A summary alone cannot " +
      "authorize release.",
      88
    )
  ]
);
/* ============================================================
 * NUMBERED SOURCE LISTINGS
 * ============================================================ */
const LINES_PER_PAGE = 46;
const MAX_LINE = 104;
function printable(value) {
  return value
    .replace(/\t/g, "  ")
    .replace(/[^\x20-\x7e]/g, "?");
}
function splitLongLine(value) {
  if (value.length <= MAX_LINE) return [value];
  const result = [];
  let rest = value;
  while (rest.length > MAX_LINE) {
    result.push(rest.slice(0, MAX_LINE));
    rest = `    ${rest.slice(MAX_LINE)}`;
  }
  result.push(rest);
  return result;
}
for (const [name, source] of sourceEntries) {
  const rawLines = source.split(/\r?\n/);
  const displayLines = [];
  rawLines.forEach((line, index) => {
    const prefix = `${String(index + 1).padStart(4, " ")}  `;
    const chunks = splitLongLine(printable(line));
    chunks.forEach((chunk, chunkIndex) => {
      displayLines.push(
        chunkIndex === 0
          ? prefix + chunk
          : "      " + chunk
      );
    });
  });
  let firstPage = null;
  for (
    let start = 0;
    start < displayLines.length;
    start += LINES_PER_PAGE
  ) {
    const pageLines = displayLines.slice(
      start,
      start + LINES_PER_PAGE
    );
    const page = pdf.textPage(
      pageLines.map(text => ({
        text,
        font: "F3",
        size: 7.2,
        leading: 10.2
      })),
      {
        title: name,
        subtitle:
          `Lines ${start + 1}-` +
          `${Math.min(
            start + LINES_PER_PAGE,
            displayLines.length
          )} of ${rawLines.length}; ` +
          "exact source is attached",
        left: 36,
        top: 742
      }
    );
    if (!firstPage) firstPage = page;
  }
  pdf.addOutline(name, firstPage);
}
/* ============================================================
 * FINAL BUILD INDEX
 * ============================================================ */
sectionPage(
  "6. Build Index",
  "Outputs created by this builder",
  [
    "Wave4-Part4/",
    ...sourceEntries.map(([name]) => `  ${name}`),
    "  manifest.json",
    "",
    "Wave4-Part4-Files83-86.pdf",
    "",
    ...wrap(
      "Run node Wave4-Part4.cjs with Node.js 18 or later. " +
      "The builder verifies source markers, writes the " +
      "modules and manifest, syntax-checks every module, " +
      "creates this PDF, embeds the exact source files, " +
      "and reports page count, byte count, and SHA-256.",
      88
    ),
    "",
    ...wrap(
      "This builder does not claim that live provider, " +
      "browser, office, security, bot, or native-export " +
      "acceptance has already passed. Production " +
      "authorization remains controlled by File 85.",
      88
    )
  ]
);
/* ============================================================
 * ATTACHMENTS, BOOKMARKS, AND CATALOG
 * ============================================================ */
for (const [name, source] of sourceEntries) {
  pdf.addAttachment(
    name,
    source + "\n",
    `Exact UTF-8 source for ${name}`
  );
}
pdf.addAttachment(
  "manifest.json",
  JSON.stringify(manifest, null, 2) + "\n",
  "Wave 4 Part 4 source manifest"
);
const fontId = pdf.object(
  "<< /Type /Font /Subtype /Type1 " +
  "/BaseFont /Helvetica /Encoding /WinAnsiEncoding >>"
);
const boldId = pdf.object(
  "<< /Type /Font /Subtype /Type1 " +
  "/BaseFont /Helvetica-Bold " +
  "/Encoding /WinAnsiEncoding >>"
);
const monoId = pdf.object(
  "<< /Type /Font /Subtype /Type1 " +
  "/BaseFont /Courier /Encoding /WinAnsiEncoding >>"
);
const pagesId = pdf.reserve();
pdf.set(
  pagesId,
  `<< /Type /Pages /Kids [` +
  `${pdf.pages.map(id => `${id} 0 R`).join(" ")}] ` +
  `/Count ${pdf.pages.length} >>`
);
const outlineRootId = pdf.reserve();
const outlineIds = pdf.outline.map(() => pdf.reserve());
pdf.outline.forEach((entry, index) => {
  const previous = index > 0
    ? `/Prev ${outlineIds[index - 1]} 0 R `
    : "";
  const next = index + 1 < outlineIds.length
    ? `/Next ${outlineIds[index + 1]} 0 R `
    : "";
  pdf.set(
    outlineIds[index],
    `<< /Title (${escapePdf(entry.title)}) ` +
    `/Parent ${outlineRootId} 0 R ${previous}${next}` +
    `/Dest [${entry.pageId} 0 R /XYZ 36 756 null] >>`
  );
});
pdf.set(
  outlineRootId,
  `<< /Type /Outlines /First ${outlineIds[0]} 0 R ` +
  `/Last ${outlineIds[outlineIds.length - 1]} 0 R ` +
  `/Count ${outlineIds.length} >>`
);
const namesId = pdf.object(
  `<< /EmbeddedFiles << /Names [` +
  `${pdf.attachments.map(item =>
    `(${escapePdf(item.key)}) ${item.specId} 0 R`
  ).join(" ")}] >> >>`
);
const catalogId = pdf.object(
  `<< /Type /Catalog /Pages ${pagesId} 0 R ` +
  `/Outlines ${outlineRootId} 0 R ` +
  `/Names ${namesId} 0 R /PageMode /UseOutlines >>`
);
const now = new Date();
const pdfDate =
  "D:" +
  now.toISOString()
    .replace(/[-:T]/g, "")
    .slice(0, 14) +
  "Z";
const infoId = pdf.object(
  `<< /Title (Wave 4 Part 4 - Files 83-86) ` +
  `/Author (Wave 4 PDF Catalog Tools) ` +
  `/Subject (Integration acceptance release index) ` +
  `/Keywords (PDF catalog Persian watermark native export bot office) ` +
  `/Creator (Wave4-Part4.cjs) ` +
  `/Producer (Standalone Node.js PDF builder) ` +
  `/CreationDate (${pdfDate}) /ModDate (${pdfDate}) >>`
);
/* ============================================================
 * PDF SERIALIZATION
 * ============================================================ */
const chunks = [];
const offsets = [0];
let position = 0;
function push(data) {
  const buffer = Buffer.isBuffer(data)
    ? data
    : Buffer.from(String(data), "utf8");
  chunks.push(buffer);
  position += buffer.length;
}
push("%PDF-1.7\n%\xE2\xE3\xCF\xD3\n");
pdf.objects.forEach((body, index) => {
  const id = index + 1;
  offsets[id] = position;
  let value = body;
  if (typeof value === "string") {
    value = value
      .replaceAll("{{PAGES}}", String(pagesId))
      .replaceAll("{{FONT}}", String(fontId))
      .replaceAll("{{BOLD}}", String(boldId))
      .replaceAll("{{MONO}}", String(monoId));
  }
  push(`${id} 0 obj\n`);
  push(value);
  push("\nendobj\n");
});
const xref = position;
push(`xref\n0 ${pdf.objects.length + 1}\n`);
push("0000000000 65535 f \n");
for (let id = 1; id <= pdf.objects.length; id++) {
  push(
    `${String(offsets[id]).padStart(10, "0")} 00000 n \n`
  );
}
const documentId = sha256(
  sourceEntries
    .map(([name, source]) => `${name}\u0000${source}`)
    .join("\u0000")
);
push(
  `trailer\n<< /Size ${pdf.objects.length + 1} ` +
  `/Root ${catalogId} 0 R /Info ${infoId} 0 R ` +
  `/ID [<${documentId.slice(0, 32)}>` +
  `<${documentId.slice(0, 32)}>] >>\n` +
  `startxref\n${xref}\n%%EOF\n`
);
const pdfBuffer = Buffer.concat(chunks);
const pdfName = "Wave4-Part4-Files83-86.pdf";
const pdfPath = path.resolve(pdfName);
fs.writeFileSync(pdfPath, pdfBuffer);
console.log("==============================================");
console.log("Wave 4 Part 4 build complete");
console.log("==============================================");
console.log(`Output directory: ${output}`);
console.log(`PDF: ${pdfPath}`);
console.log(`PDF pages: ${pdf.pages.length}`);
console.log(`PDF bytes: ${pdfBuffer.length}`);
console.log(`PDF SHA-256: ${sha256(pdfBuffer)}`);
console.log("Files:");
for (const file of manifest.files) {
  console.log(
    `  ${file.name} - ${file.bytes} bytes - ` +
    `${file.lines} lines`
  );
}
console.log("Syntax checks: passed");
console.log("Catalog tools: 63");
console.log("==============================================");
