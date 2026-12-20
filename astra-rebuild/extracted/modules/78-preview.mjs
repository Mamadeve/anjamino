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
