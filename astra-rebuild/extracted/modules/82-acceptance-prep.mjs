/**
 * Wave 4 - File 82
 * Catalog, fixture, watermark, and artifact acceptance prep.
 */
import {
  PDF_TOOL_CATALOG,
  PDF_ROUTE_REQUIREMENTS,
  normalizeWatermarkOptions,
  getTool
} from "./71-contract.mjs";
import {
  artifactToBlob
} from "./73-sources.mjs";
import {
  watermarkDisplayText,
  watermarkAppliesToPage,
  prepareWatermarkFont
} from "./78-preview.mjs";
import {
  inspectEngineReadiness
} from "./79-engines.mjs";
export const ACCEPTANCE_PREP_VERSION = "4.3.0";
export const EXPECTED_PDF_TOOL_IDS = Object.freeze([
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
export class PdfAcceptancePrepError extends Error {
  constructor(code, message, details = {}) {
    super(message);
    this.name = "PdfAcceptancePrepError";
    this.code = code;
    this.details = details;
  }
}
function fail(code, message, details) {
  throw new PdfAcceptancePrepError(code, message, details);
}
function cancelled(signal) {
  if (signal?.aborted) {
    fail(
      "PDF_ACCEPTANCE_CANCELLED",
      "PDF acceptance preparation was cancelled."
    );
  }
}
function freeze(value) {
  if (!value || typeof value !== "object") return value;
  for (const child of Object.values(value)) freeze(child);
  return Object.freeze(value);
}
export function inspectPdfCatalog() {
  const ids = PDF_TOOL_CATALOG.map(tool => tool.id);
  const unique = new Set(ids);
  const missing = EXPECTED_PDF_TOOL_IDS.filter(
    id => !unique.has(id)
  );
  const unexpected = ids.filter(
    id => !EXPECTED_PDF_TOOL_IDS.includes(id)
  );
  const duplicates = ids.filter(
    (id, index) => ids.indexOf(id) !== index
  );
  const orderMatches =
    ids.length === EXPECTED_PDF_TOOL_IDS.length &&
    ids.every(
      (id, index) => id === EXPECTED_PDF_TOOL_IDS[index]
    );
  const routeIssues = [];
  for (const tool of PDF_TOOL_CATALOG) {
    const requirement = PDF_ROUTE_REQUIREMENTS[tool.route];
    if (!requirement) {
      routeIssues.push({
        id: tool.id,
        route: tool.route,
        issue: "unknown-route"
      });
    }
  }
  return freeze({
    version: ACCEPTANCE_PREP_VERSION,
    count: ids.length,
    expected: EXPECTED_PDF_TOOL_IDS.length,
    unique: unique.size,
    missing,
    unexpected,
    duplicates,
    orderMatches,
    routeIssues,
    ready:
      ids.length === 63 &&
      unique.size === 63 &&
      missing.length === 0 &&
      unexpected.length === 0 &&
      duplicates.length === 0 &&
      orderMatches &&
      routeIssues.length === 0
  });
}
export { inspectEngineReadiness };
export function verifyPageSelection() {
  const checks = [
    ["all", 1, 5, true],
    ["all", 5, 5, true],
    ["first", 1, 5, true],
    ["first", 2, 5, false],
    ["last", 5, 5, true],
    ["last", 4, 5, false],
    ["odd", 1, 5, true],
    ["odd", 2, 5, false],
    ["even", 2, 5, true],
    ["even", 3, 5, false],
    ["1,3,5", 3, 5, true],
    ["1,3,5", 4, 5, false],
    ["2-4", 3, 5, true],
    ["2-4", 5, 5, false]
  ];
  for (const [range, page, total, expected] of checks) {
    const actual = watermarkAppliesToPage(range, page, total);
    if (actual !== expected) {
      fail(
        "PDF_PAGE_SELECTION_INVALID",
        "PDF page selection verification failed.",
        { range, page, total, expected, actual }
      );
    }
  }
  return freeze({
    checks: checks.length,
    ready: true
  });
}
export async function verifyPersianWatermark(
  options = {},
  pageCount = 3,
  signal
) {
  cancelled(signal);
  const watermark = normalizeWatermarkOptions({
    text: "123 محرمانه",
    fontFamily: "Vazirmatn",
    direction: "auto",
    digitStyle: "persian",
    pageRange: "1,3",
    ...options
  });
  const displayText = watermarkDisplayText(watermark);
  if (watermark.resolvedDirection !== "rtl") {
    fail(
      "PERSIAN_WATERMARK_DIRECTION_INVALID",
      "Persian watermark direction must resolve to RTL."
    );
  }
  if (!displayText.includes("محرمانه")) {
    fail(
      "PERSIAN_WATERMARK_TEXT_INVALID",
      "Persian watermark text was not preserved."
    );
  }
  if (
    watermark.digitStyle === "persian" &&
    !displayText.includes("۱۲۳")
  ) {
    fail(
      "PERSIAN_WATERMARK_DIGITS_INVALID",
      "Persian watermark digits were not converted."
    );
  }
  const selected = [];
  for (let page = 1; page <= pageCount; page++) {
    if (watermarkAppliesToPage(
      watermark.pageRange,
      page,
      pageCount
    )) {
      selected.push(page);
    }
  }
  if (
    selected.length !== 2 ||
    selected[0] !== 1 ||
    selected[1] !== 3
  ) {
    fail(
      "PERSIAN_WATERMARK_PAGES_INVALID",
      "Persian watermark page selection is invalid.",
      { selected }
    );
  }
  await prepareWatermarkFont(watermark, signal);
  if (typeof document !== "undefined" && document.fonts) {
    const loaded = await document.fonts.load(
      watermark.fontSize + "px \"" +
        (watermark.fontFamily || "Vazirmatn") + "\"",
      displayText
    );
    if (!loaded.length) {
      fail(
        "PERSIAN_WATERMARK_FONT_INVALID",
        "The Persian watermark font did not load."
      );
    }
  }
  return freeze({
    ready: true,
    direction: watermark.resolvedDirection,
    displayText,
    selectedPages: selected,
    fontFamily: watermark.fontFamily || "Vazirmatn"
  });
}
export async function createPdfFixture(
  pdfLib,
  options = {},
  signal
) {
  cancelled(signal);
  if (!pdfLib?.PDFDocument) {
    fail(
      "PDF_LIB_REQUIRED",
      "A PDFDocument implementation is required."
    );
  }
  const pages = Math.max(
    1,
    Math.min(20, Number(options.pages ?? 3))
  );
  const document = await pdfLib.PDFDocument.create();
  const font = await document.embedFont(
    pdfLib.StandardFonts.Helvetica
  );
  const bold = await document.embedFont(
    pdfLib.StandardFonts.HelveticaBold
  );
  document.setTitle(options.title || "Wave 4 fixture");
  document.setAuthor("Wave 4 PDF Catalog Tools");
  document.setSubject("Acceptance fixture");
  document.setKeywords(["wave4", "pdf", "acceptance"]);
  document.setCreator("Wave 4 acceptance preparation");
  document.setProducer("Wave 4 PDF Catalog Tools");
  for (let index = 0; index < pages; index++) {
    cancelled(signal);
    const page = document.addPage([612, 792]);
    page.drawText("Wave 4 PDF fixture", {
      x: 54,
      y: 720,
      size: 20,
      font: bold,
      color: pdfLib.rgb(0.08, 0.16, 0.32)
    });
    page.drawText("Page " + (index + 1) + " of " + pages, {
      x: 54,
      y: 688,
      size: 12,
      font,
      color: pdfLib.rgb(0.2, 0.2, 0.2)
    });
    page.drawText(
      "Deterministic acceptance content for catalog tools.",
      {
        x: 54,
        y: 656,
        size: 11,
        font,
        color: pdfLib.rgb(0.25, 0.25, 0.25)
      }
    );
    page.drawRectangle({
      x: 54,
      y: 560,
      width: 220,
      height: 64,
      color: pdfLib.rgb(0.9, 0.94, 1),
      borderColor: pdfLib.rgb(0.2, 0.35, 0.7),
      borderWidth: 1
    });
  }
  if (options.form !== false) {
    const form = document.getForm();
    const page = document.getPage(0);
    const name = form.createTextField("testName");
    name.setText(options.formName || "Wave 4");
    name.addToPage(page, {
      x: 54,
      y: 500,
      width: 240,
      height: 24
    });
    const accepted = form.createCheckBox("accepted");
    accepted.addToPage(page, {
      x: 54,
      y: 464,
      width: 18,
      height: 18
    });
  }
  const bytes = await document.save({
    useObjectStreams: false,
    addDefaultPage: false
  });
  return {
    name: options.name || "wave4-fixture.pdf",
    type: "application/pdf",
    size: bytes.byteLength,
    data: bytes,
    blob: new Blob([bytes], { type: "application/pdf" }),
    pages
  };
}
export async function verifyPdfArtifact(
  pdfLib,
  artifact,
  expectedPages
) {
  if (!pdfLib?.PDFDocument) {
    fail(
      "PDF_LIB_REQUIRED",
      "A PDFDocument implementation is required."
    );
  }
  const blob = await artifactToBlob(artifact);
  if (!blob || blob.size === 0) {
    fail(
      "PDF_ARTIFACT_EMPTY",
      "The PDF artifact is empty."
    );
  }
  const bytes = new Uint8Array(await blob.arrayBuffer());
  const header = String.fromCharCode(...bytes.slice(0, 5));
  if (header !== "%PDF-") {
    fail(
      "PDF_ARTIFACT_HEADER_INVALID",
      "The artifact does not have a PDF header."
    );
  }
  const document = await pdfLib.PDFDocument.load(bytes, {
    updateMetadata: false
  });
  const pages = document.getPageCount();
  if (pages < 1) {
    fail(
      "PDF_ARTIFACT_NO_PAGES",
      "The PDF artifact has no pages."
    );
  }
  if (expectedPages != null && pages !== expectedPages) {
    fail(
      "PDF_ARTIFACT_PAGE_COUNT_INVALID",
      "The PDF artifact page count is invalid.",
      { pages, expectedPages }
    );
  }
  return freeze({
    ready: true,
    bytes: blob.size,
    pages,
    title: document.getTitle() || null
  });
}
export async function preparePdfAcceptance({
  pdfLib,
  engines,
  watermarkOptions,
  signal
} = {}) {
  cancelled(signal);
  const catalog = inspectPdfCatalog();
  if (!catalog.ready) {
    fail(
      "PDF_CATALOG_NOT_READY",
      "The PDF catalog is not ready for acceptance.",
      { catalog }
    );
  }
  const pageSelection = verifyPageSelection();
  const watermark = await verifyPersianWatermark(
    watermarkOptions,
    3,
    signal
  );
  let fixture = null;
  let artifact = null;
  if (pdfLib) {
    fixture = await createPdfFixture(pdfLib, {}, signal);
    artifact = await verifyPdfArtifact(pdfLib, fixture, 3);
  }
  const engineReadiness = engines
    ? inspectEngineReadiness(engines)
    : null;
  return freeze({
    version: ACCEPTANCE_PREP_VERSION,
    ready:
      catalog.ready &&
      pageSelection.ready &&
      watermark.ready &&
      (!artifact || artifact.ready),
    catalog,
    pageSelection,
    watermark,
    fixture: fixture
      ? {
          name: fixture.name,
          type: fixture.type,
          size: fixture.size,
          pages: fixture.pages
        }
      : null,
    artifact,
    engines: engineReadiness
  });
}
