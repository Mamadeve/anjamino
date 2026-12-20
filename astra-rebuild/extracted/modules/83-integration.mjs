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
