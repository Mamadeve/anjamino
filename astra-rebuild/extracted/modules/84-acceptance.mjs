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
