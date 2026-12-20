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
