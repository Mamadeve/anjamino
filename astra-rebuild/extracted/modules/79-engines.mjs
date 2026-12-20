
/**
 * Wave 4 - File 79
 * Local and provider-backed PDF engines.
 */
import {
  PDF_TOOL_CATALOG,
  PDF_ROUTE_REQUIREMENTS,
  getTool,
  normalizeWatermarkOptions
} from "./71-contract.mjs";
import {
  artifactToBlob
} from "./73-sources.mjs";
import {
  watermarkDisplayText,
  watermarkAppliesToPage,
  prepareWatermarkFont
} from "./78-preview.mjs";
export const ENGINE_VERSION = "4.3.0";
export const SECURITY_TOOL_IDS = Object.freeze([
  "encrypt-pdf",
  "decrypt-pdf",
  "protect-pdf",
  "unlock-pdf",
  "permissions-pdf",
  "sign-pdf",
  "certify-pdf",
  "redact-pdf",
  "sanitize-pdf"
]);
export const OFFICE_TOOL_IDS = Object.freeze([
  "word-to-pdf",
  "excel-to-pdf",
  "powerpoint-to-pdf",
  "pdf-to-word",
  "pdf-to-excel",
  "pdf-to-powerpoint",
  "office-tools"
]);
export const BROWSER_RENDER_TOOL_IDS = Object.freeze([
  "pdf-to-jpg",
  "pdf-to-png",
  "pdf-to-images"
]);
export class PdfEngineError extends Error {
  constructor(code, message, details = {}) {
    super(message);
    this.name = "PdfEngineError";
    this.code = code;
    this.details = details;
  }
}
function fail(code, message, details) {
  throw new PdfEngineError(code, message, details);
}
function cancelled(signal) {
  if (signal?.aborted) {
    fail(
      "PDF_OPERATION_CANCELLED",
      "The PDF operation was cancelled."
    );
  }
}
function deepFreeze(value) {
  if (!value || typeof value !== "object") return value;
  for (const child of Object.values(value)) {
    deepFreeze(child);
  }
  return Object.freeze(value);
}
async function toBytes(source) {
  if (source instanceof Uint8Array) return source;
  if (source instanceof ArrayBuffer) {
    return new Uint8Array(source);
  }
  const blob = await artifactToBlob(source);
  if (!blob) {
    fail(
      "PDF_SOURCE_REQUIRED",
      "A readable PDF source is required."
    );
  }
  return new Uint8Array(await blob.arrayBuffer());
}
function pdfArtifact(bytes, name) {
  const data = bytes instanceof Uint8Array
    ? bytes
    : new Uint8Array(bytes);
  return {
    name,
    type: "application/pdf",
    size: data.byteLength,
    data,
    blob: new Blob([data], {
      type: "application/pdf"
    })
  };
}
function binaryArtifact(bytes, name, type) {
  const data = bytes instanceof Uint8Array
    ? bytes
    : new Uint8Array(bytes);
  return {
    name,
    type,
    size: data.byteLength,
    data,
    blob: new Blob([data], { type })
  };
}
function textArtifact(text, name, type = "text/plain") {
  const data = new TextEncoder().encode(String(text));
  return {
    name,
    type,
    size: data.byteLength,
    data,
    text: String(text),
    blob: new Blob([data], {
      type: type + ";charset=utf-8"
    })
  };
}
function outputName(source, suffix, extension = "pdf") {
  const raw = String(source?.name || "document.pdf");
  const base = raw.replace(/\.pdf$/i, "");
  return base + suffix + "." + extension;
}
function requirePdfLib(pdfLib) {
  if (!pdfLib?.PDFDocument) {
    fail(
      "PDF_LIB_REQUIRED",
      "A PDFDocument implementation is required."
    );
  }
  return pdfLib;
}
async function loadDocument(pdfLib, source, options = {}) {
  requirePdfLib(pdfLib);
  return pdfLib.PDFDocument.load(
    await toBytes(source),
    {
      ignoreEncryption: options.ignoreEncryption === true,
      updateMetadata: false
    }
  );
}
async function saveDocument(document, source, suffix) {
  const bytes = await document.save({
    useObjectStreams: false,
    addDefaultPage: false
  });
  return pdfArtifact(
    bytes,
    outputName(source, suffix)
  );
}
function pageIndexes(document, options = {}) {
  const count = document.getPageCount();
  const requested = options.pages || options.pageIndexes;
  if (!Array.isArray(requested) || requested.length === 0) {
    return Array.from({ length: count }, (_, index) => index);
  }
  const indexes = [];
  for (const value of requested) {
    const index = Number(value) > 0 && options.oneBased !== false
      ? Number(value) - 1
      : Number(value);
    if (
      !Number.isInteger(index) ||
      index < 0 ||
      index >= count
    ) {
      fail(
        "PDF_PAGE_OUT_OF_RANGE",
        "A requested PDF page is out of range.",
        { page: value, pageCount: count }
      );
    }
    if (!indexes.includes(index)) indexes.push(index);
  }
  return indexes;
}
async function localPageOperation(
  pdfLib,
  id,
  sources,
  options,
  signal
) {
  cancelled(signal);
  const source = sources[0];
  const document = await loadDocument(pdfLib, source);
  const indexes = pageIndexes(document, options);
  if (id === "extract-pages") {
    const output = await pdfLib.PDFDocument.create();
    const copied = await output.copyPages(document, indexes);
    copied.forEach(page => output.addPage(page));
    return [await saveDocument(output, source, "-extracted")];
  }
  if (id === "delete-pages") {
    const remove = new Set(indexes);
    if (remove.size >= document.getPageCount()) {
      fail(
        "PDF_DELETE_ALL_PAGES",
        "At least one PDF page must remain."
      );
    }
    [...remove]
      .sort((a, b) => b - a)
      .forEach(index => document.removePage(index));
    return [await saveDocument(document, source, "-pages-deleted")];
  }
  if (id === "rotate-pages") {
    const angle = Number(options.angle ?? 90);
    if (![0, 90, 180, 270, -90, -180, -270].includes(angle)) {
      fail(
        "PDF_ROTATION_INVALID",
        "PDF rotation must be a multiple of 90 degrees."
      );
    }
    for (const index of indexes) {
      const page = document.getPage(index);
      const current = page.getRotation().angle;
      page.setRotation(pdfLib.degrees(current + angle));
    }
    return [await saveDocument(document, source, "-rotated")];
  }
  if (id === "crop-pages") {
    const crop = options.crop || {};
    for (const index of indexes) {
      const page = document.getPage(index);
      const size = page.getSize();
      const left = Number(crop.left ?? options.left ?? 0);
      const bottom = Number(crop.bottom ?? options.bottom ?? 0);
      const width = Number(crop.width ?? options.width ?? size.width - left);
      const height = Number(crop.height ?? options.height ?? size.height - bottom);
      if (left < 0 || bottom < 0 || width <= 0 || height <= 0 ||
          left + width > size.width || bottom + height > size.height) {
        fail("PDF_CROP_INVALID", "The PDF crop box is invalid.");
      }
      page.setCropBox(left, bottom, width, height);
    }
    return [await saveDocument(document, source, "-cropped")];
  }
  if (id === "resize-pages") {
    const width = Number(options.width);
    const height = Number(options.height);
    if (!(width > 0) || !(height > 0)) {
      fail(
        "PDF_PAGE_SIZE_INVALID",
        "A positive PDF page width and height are required."
      );
    }
    for (const index of indexes) {
      document.getPage(index).setSize(width, height);
    }
    return [await saveDocument(document, source, "-resized")];
  }
  if (id === "duplicate-pages") {
    const copied = await document.copyPages(document, indexes);
    copied.forEach(page => document.addPage(page));
    return [await saveDocument(document, source, "-duplicated")];
  }
  if (id === "reverse-pages") {
    const output = await pdfLib.PDFDocument.create();
    const order = Array.from(
      { length: document.getPageCount() },
      (_, index) => document.getPageCount() - index - 1
    );
    const copied = await output.copyPages(document, order);
    copied.forEach(page => output.addPage(page));
    return [await saveDocument(output, source, "-reversed")];
  }
  if (id === "reorder-pages" || id === "organize-pages") {
    const output = await pdfLib.PDFDocument.create();
    const copied = await output.copyPages(document, indexes);
    copied.forEach(page => output.addPage(page));
    return [await saveDocument(output, source, "-organized")];
  }
  fail(
    "PDF_LOCAL_OPERATION_UNSUPPORTED",
    "The local PDF operation is unsupported.",
    { id }
  );
}
function createLocalEngines(pdfLib) {
  requirePdfLib(pdfLib);
  const engines = {};
  engines["merge-pdf"] = async ({ sources, signal }) => {
    cancelled(signal);
    if (!Array.isArray(sources) || sources.length < 2) {
      fail(
        "PDF_MERGE_SOURCES_REQUIRED",
        "At least two PDF sources are required to merge."
      );
    }
    const output = await pdfLib.PDFDocument.create();
    for (const source of sources) {
      cancelled(signal);
      const document = await loadDocument(pdfLib, source);
      const copied = await output.copyPages(
        document,
        document.getPageIndices()
      );
      copied.forEach(page => output.addPage(page));
    }
    return [pdfArtifact(await output.save(), "merged.pdf")];
  };
  engines["split-pdf"] = async ({ sources, options = {}, signal }) => {
    cancelled(signal);
    const source = sources[0];
    const document = await loadDocument(pdfLib, source);
    const groups = Array.isArray(options.groups) && options.groups.length
      ? options.groups
      : document.getPageIndices().map(index => [index + 1]);
    const artifacts = [];
    for (let groupIndex = 0; groupIndex < groups.length; groupIndex++) {
      cancelled(signal);
      const indexes = pageIndexes(document, {
        pages: groups[groupIndex]
      });
      const output = await pdfLib.PDFDocument.create();
      const copied = await output.copyPages(document, indexes);
      copied.forEach(page => output.addPage(page));
      artifacts.push(
        pdfArtifact(
          await output.save(),
          outputName(source, "-part-" + (groupIndex + 1))
        )
      );
    }
    return artifacts;
  };
  for (const id of [
    "extract-pages",
    "delete-pages",
    "reorder-pages",
    "rotate-pages",
    "crop-pages",
    "resize-pages",
    "organize-pages",
    "reverse-pages",
    "duplicate-pages"
  ]) {
    engines[id] = ({ sources, options = {}, signal }) =>
      localPageOperation(pdfLib, id, sources, options, signal);
  }
  engines["insert-pages"] = async ({
    sources,
    options = {},
    signal
  }) => {
    cancelled(signal);
    if (!Array.isArray(sources) || sources.length < 2) {
      fail(
        "PDF_INSERT_SOURCES_REQUIRED",
        "A base PDF and an insert PDF are required."
      );
    }
    const base = await loadDocument(pdfLib, sources[0]);
    const insert = await loadDocument(pdfLib, sources[1]);
    const indexes = pageIndexes(insert, options);
    const copied = await base.copyPages(insert, indexes);
    const position = Math.max(
      0,
      Math.min(
        base.getPageCount(),
        Number(options.position ?? base.getPageCount())
      )
    );
    copied.forEach((page, offset) => {
      base.insertPage(position + offset, page);
    });
    return [await saveDocument(base, sources[0], "-inserted")];
  };
  for (const id of [
    "compress-pdf",
    "repair-pdf",
    "optimize-pdf",
    "linearize-pdf"
  ]) {
    engines[id] = async ({ sources, signal }) => {
      cancelled(signal);
      const document = await loadDocument(
        pdfLib,
        sources[0],
        { ignoreEncryption: true }
      );
      document.setProducer("Wave 4 PDF Catalog Tools");
      document.setCreator("Wave 4 PDF Catalog Tools");
      document.setModificationDate(new Date());
      const bytes = await document.save({
        useObjectStreams: id !== "repair-pdf",
        addDefaultPage: false
      });
      return [
        pdfArtifact(
          bytes,
          outputName(sources[0], "-" + id.replace("-pdf", ""))
        )
      ];
    };
  }
  engines["metadata-editor"] = async ({
    sources,
    options = {},
    signal
  }) => {
    cancelled(signal);
    const document = await loadDocument(pdfLib, sources[0]);
    if (options.title != null) document.setTitle(String(options.title));
    if (options.author != null) document.setAuthor(String(options.author));
    if (options.subject != null) document.setSubject(String(options.subject));
    if (Array.isArray(options.keywords)) {
      document.setKeywords(options.keywords.map(String));
    }
    if (options.creator != null) document.setCreator(String(options.creator));
    if (options.producer != null) document.setProducer(String(options.producer));
    document.setModificationDate(new Date());
    return [await saveDocument(document, sources[0], "-metadata")];
  };
  engines["annotate-pdf"] = async ({
    sources,
    options = {},
    signal
  }) => {
    cancelled(signal);
    const document = await loadDocument(pdfLib, sources[0]);
    const font = await document.embedFont(
      pdfLib.StandardFonts.Helvetica
    );
    const annotations = Array.isArray(options.annotations)
      ? options.annotations
      : [options];
    for (const annotation of annotations) {
      const pageIndex = Math.max(
        0,
        Math.min(
          document.getPageCount() - 1,
          Number(annotation.page ?? 1) - 1
        )
      );
      const page = document.getPage(pageIndex);
      const size = page.getSize();
      page.drawText(String(annotation.text || "Annotation"), {
        x: Number(annotation.x ?? 54),
        y: Number(annotation.y ?? size.height - 54),
        size: Number(annotation.size ?? 11),
        font,
        color: pdfLib.rgb(0.75, 0.1, 0.1)
      });
    }
    return [await saveDocument(document, sources[0], "-annotated")];
  };
  engines["background-pdf"] = async ({
    sources,
    options = {},
    signal
  }) => {
    cancelled(signal);
    const document = await loadDocument(pdfLib, sources[0]);
    const color = options.color || [0.96, 0.97, 1];
    for (const page of document.getPages()) {
      const size = page.getSize();
      page.drawRectangle({
        x: 0,
        y: 0,
        width: size.width,
        height: size.height,
        color: pdfLib.rgb(color[0], color[1], color[2]),
        opacity: Number(options.opacity ?? 0.35)
      });
    }
    return [await saveDocument(document, sources[0], "-background")];
  };
  engines["stamp-pdf"] = async ({
    sources,
    options = {},
    signal
  }) => {
    cancelled(signal);
    const document = await loadDocument(pdfLib, sources[0]);
    const font = await document.embedFont(
      pdfLib.StandardFonts.HelveticaBold
    );
    const text = String(options.text || "APPROVED");
    for (const page of document.getPages()) {
      const size = page.getSize();
      page.drawText(text, {
        x: Number(options.x ?? size.width - 180),
        y: Number(options.y ?? 54),
        size: Number(options.size ?? 18),
        font,
        color: pdfLib.rgb(0.1, 0.45, 0.2),
        opacity: Number(options.opacity ?? 0.8),
        rotate: pdfLib.degrees(Number(options.rotation ?? 0))
      });
    }
    return [await saveDocument(document, sources[0], "-stamped")];
  };
  engines["header-footer"] = async ({
    sources,
    options = {},
    signal
  }) => {
    cancelled(signal);
    const document = await loadDocument(pdfLib, sources[0]);
    const font = await document.embedFont(
      pdfLib.StandardFonts.Helvetica
    );
    document.getPages().forEach((page, index) => {
      const size = page.getSize();
      if (options.header) {
        page.drawText(String(options.header), {
          x: 54,
          y: size.height - 36,
          size: 9,
          font,
          color: pdfLib.rgb(0.25, 0.25, 0.25)
        });
      }
      if (options.footer) {
        page.drawText(
          String(options.footer)
            .replaceAll("{page}", String(index + 1))
            .replaceAll("{pages}", String(document.getPageCount())),
          {
            x: 54,
            y: 36,
            size: 9,
            font,
            color: pdfLib.rgb(0.25, 0.25, 0.25)
          }
        );
      }
    });
    return [await saveDocument(document, sources[0], "-header-footer")];
  };
  engines["page-numbers"] = async ({
    sources,
    options = {},
    signal
  }) => {
    cancelled(signal);
    const document = await loadDocument(pdfLib, sources[0]);
    const font = await document.embedFont(
      pdfLib.StandardFonts.Helvetica
    );
    const start = Number(options.start ?? 1);
    const format = String(options.format || "{page}");
    document.getPages().forEach((page, index) => {
      const size = page.getSize();
      const text = format
        .replaceAll("{page}", String(start + index))
        .replaceAll("{pages}", String(document.getPageCount()));
      const width = font.widthOfTextAtSize(text, 10);
      page.drawText(text, {
        x: (size.width - width) / 2,
        y: Number(options.y ?? 36),
        size: 10,
        font,
        color: pdfLib.rgb(0.2, 0.2, 0.2)
      });
    });
    return [await saveDocument(document, sources[0], "-numbered")];
  };
  engines["watermark-pdf"] = async ({
    sources,
    options = {},
    signal
  }) => {
    cancelled(signal);
    const document = await loadDocument(pdfLib, sources[0]);
    const watermark = normalizeWatermarkOptions(
      options.watermark || options
    );
    const displayText = watermarkDisplayText(watermark);
    await prepareWatermarkFont(watermark, signal);
    if (typeof document === "undefined" || !document.fonts) {
      fail(
        "PERSIAN_FONT_RENDERER_REQUIRED",
        "A browser font renderer is required for Persian watermark text."
      );
    }
    const family = watermark.fontFamily || "Vazirmatn";
    const loaded = await document.fonts.load(
      watermark.fontSize + "px \"" + family + "\"",
      displayText
    );
    if (!loaded.length) {
      fail(
        "PERSIAN_FONT_NOT_LOADED",
        "The Persian watermark font could not be loaded."
      );
    }
    const pageCount = document.getPageCount();
    for (let index = 0; index < pageCount; index++) {
      cancelled(signal);
      if (!watermarkAppliesToPage(
        watermark.pageRange,
        index + 1,
        pageCount
      )) {
        continue;
      }
      const page = document.getPage(index);
      const size = page.getSize();
      const scale = 2;
      const canvas = document.createElement("canvas");
      canvas.width = Math.ceil(size.width * scale);
      canvas.height = Math.ceil(size.height * scale);
      const context = canvas.getContext("2d");
      context.scale(scale, scale);
      context.clearRect(0, 0, size.width, size.height);
      context.save();
      context.translate(size.width / 2, size.height / 2);
      context.rotate(
        -Number(watermark.rotation || 0) * Math.PI / 180
      );
      context.globalAlpha = Number(watermark.opacity ?? 0.28);
      context.fillStyle = watermark.color || "#b91c1c";
      context.font =
        watermark.fontSize + "px \"" + family + "\"";
      context.textAlign = "center";
      context.textBaseline = "middle";
      context.direction =
        watermark.resolvedDirection === "rtl" ? "rtl" : "ltr";
      context.fillText(displayText, 0, 0);
      context.restore();
      const png = await new Promise((resolve, reject) => {
        canvas.toBlob(blob => {
          if (blob) resolve(blob);
          else reject(new Error("Watermark rendering failed."));
        }, "image/png");
      });
      const image = await document.embedPng(
        await png.arrayBuffer()
      );
      page.drawImage(image, {
        x: 0,
        y: 0,
        width: size.width,
        height: size.height
      });
      canvas.width = canvas.height = 0;
    }
    return [await saveDocument(document, sources[0], "-watermarked")];
  };
  engines["flatten-pdf"] = async ({ sources, signal }) => {
    cancelled(signal);
    const document = await loadDocument(pdfLib, sources[0]);
    try {
      document.getForm().flatten();
    } catch {
      // A document without form fields is already flat.
    }
    return [await saveDocument(document, sources[0], "-flattened")];
  };
  engines["fill-form"] = async ({
    sources,
    options = {},
    signal
  }) => {
    cancelled(signal);
    const document = await loadDocument(pdfLib, sources[0]);
    const form = document.getForm();
    const values = options.values || options.fields || {};
    for (const [name, value] of Object.entries(values)) {
      const field = form.getFieldMaybe(name);
      if (!field) continue;
      if (typeof field.setText === "function") {
        field.setText(String(value));
      } else if (value === true && typeof field.check === "function") {
        field.check();
      } else if (value === false && typeof field.uncheck === "function") {
        field.uncheck();
      } else if (typeof field.select === "function") {
        field.select(String(value));
      }
    }
    if (options.flatten) form.flatten();
    return [await saveDocument(document, sources[0], "-filled")];
  };
  engines["flatten-forms"] = async ({ sources, signal }) => {
    cancelled(signal);
    const document = await loadDocument(pdfLib, sources[0]);
    document.getForm().flatten();
    return [await saveDocument(document, sources[0], "-forms-flattened")];
  };
  engines["extract-form-data"] = async ({ sources, signal }) => {
    cancelled(signal);
    const document = await loadDocument(pdfLib, sources[0]);
    const values = {};
    for (const field of document.getForm().getFields()) {
      const name = field.getName();
      if (typeof field.getText === "function") {
        values[name] = field.getText() || "";
      } else if (typeof field.isChecked === "function") {
        values[name] = field.isChecked();
      } else if (typeof field.getSelected === "function") {
        values[name] = field.getSelected();
      } else {
        values[name] = null;
      }
    }
    return [
      textArtifact(
        JSON.stringify(values, null, 2),
        outputName(sources[0], "-form-data", "json"),
        "application/json"
      )
    ];
  };
  engines["import-form-data"] = engines["fill-form"];
  engines["reset-form"] = async ({ sources, signal }) => {
    cancelled(signal);
    const document = await loadDocument(pdfLib, sources[0]);
    for (const field of document.getForm().getFields()) {
      if (typeof field.setText === "function") field.setText("");
      if (typeof field.uncheck === "function") field.uncheck();
      if (typeof field.clear === "function") field.clear();
    }
    return [await saveDocument(document, sources[0], "-form-reset")];
  };
  return engines;
}
async function imageToPdf(pdfLib, sources, options, signal) {
  cancelled(signal);
  const document = await pdfLib.PDFDocument.create();
  for (const source of sources) {
    cancelled(signal);
    const bytes = await toBytes(source);
    const type = String(source?.type || "");
    const name = String(source?.name || "");
    let image;
    if (type.includes("png") || /\.png$/i.test(name)) {
      image = await document.embedPng(bytes);
    } else if (
      type.includes("jpeg") ||
      type.includes("jpg") ||
      /\.jpe?g$/i.test(name)
    ) {
      image = await document.embedJpg(bytes);
    } else {
      fail(
        "PDF_IMAGE_TYPE_UNSUPPORTED",
        "Only PNG and JPEG images can be embedded locally."
      );
    }
    const pageWidth = Number(options.pageWidth ?? 612);
    const pageHeight = Number(options.pageHeight ?? 792);
    const margin = Number(options.margin ?? 36);
    const maxWidth = pageWidth - margin * 2;
    const maxHeight = pageHeight - margin * 2;
    const scale = Math.min(
      maxWidth / image.width,
      maxHeight / image.height,
      1
    );
    const width = image.width * scale;
    const height = image.height * scale;
    const page = document.addPage([pageWidth, pageHeight]);
    page.drawImage(image, {
      x: (pageWidth - width) / 2,
      y: (pageHeight - height) / 2,
      width,
      height
    });
  }
  return [pdfArtifact(await document.save(), "images.pdf")];
}
async function textToPdf(pdfLib, sources, options, signal) {
  cancelled(signal);
  const document = await pdfLib.PDFDocument.create();
  const font = await document.embedFont(
    pdfLib.StandardFonts.Helvetica
  );
  const size = Number(options.fontSize ?? 11);
  const leading = Number(options.leading ?? size * 1.45);
  const margin = Number(options.margin ?? 54);
  const maxWidth = 612 - margin * 2;
  let page = document.addPage([612, 792]);
  let y = 792 - margin;
  function newPage() {
    page = document.addPage([612, 792]);
    y = 792 - margin;
  }
  for (const source of sources) {
    const blob = await artifactToBlob(source);
    const text = source?.text != null
      ? String(source.text)
      : await blob.text();
    for (const paragraph of text.split(/\r?\n/)) {
      cancelled(signal);
      const words = paragraph.split(/\s+/).filter(Boolean);
      let line = "";
      const drawLine = value => {
        if (y < margin) newPage();
        page.drawText(value, {
          x: margin,
          y,
          size,
          font,
          color: pdfLib.rgb(0.1, 0.1, 0.1)
        });
        y -= leading;
      };
      if (!words.length) {
        y -= leading;
        continue;
      }
      for (const word of words) {
        const candidate = line ? line + " " + word : word;
        if (
          font.widthOfTextAtSize(candidate, size) > maxWidth &&
          line
        ) {
          drawLine(line);
          line = word;
        } else {
          line = candidate;
        }
      }
      if (line) drawLine(line);
    }
  }
  return [pdfArtifact(await document.save(), "text.pdf")];
}
async function htmlToPdf(pdfLib, sources, options, signal) {
  cancelled(signal);
  const converted = [];
  for (const source of sources) {
    const blob = await artifactToBlob(source);
    const html = source?.text != null
      ? String(source.text)
      : await blob.text();
    const text = html
      .replace(/<script[\s\S]*?<\/script>/gi, " ")
      .replace(/<style[\s\S]*?<\/style>/gi, " ")
      .replace(/<br\s*\/?>/gi, "\n")
      .replace(/<\/(p|div|section|article|li|h[1-6])>/gi, "\n")
      .replace(/<[^>]+>/g, " ")
      .replace(/&nbsp;/gi, " ")
      .replace(/&amp;/gi, "&")
      .replace(/&lt;/gi, "<")
      .replace(/&gt;/gi, ">")
      .replace(/&quot;/gi, '"')
      .replace(/&#39;/gi, "'")
      .replace(/[ \t]+/g, " ")
      .replace(/\n{3,}/g, "\n\n")
      .trim();
    converted.push({ text, name: "document.txt" });
  }
  const artifacts = await textToPdf(
    pdfLib,
    converted,
    options,
    signal
  );
  artifacts[0].name = "html.pdf";
  return artifacts;
}
async function extractImages(pdfLib, sources, signal) {
  cancelled(signal);
  const document = await loadDocument(pdfLib, sources[0]);
  const artifacts = [];
  const seen = new Set();
  for (const [ref, object] of document.context.enumerateIndirectObjects()) {
    cancelled(signal);
    const dict = object?.dict;
    if (!dict) continue;
    const subtype = dict.get(pdfLib.PDFName.of("Subtype"));
    if (subtype?.toString() !== "/Image") continue;
    const key = ref.toString();
    if (seen.has(key)) continue;
    seen.add(key);
    const bytes = object.getContents?.();
    if (!bytes?.length) continue;
    const filter = dict.get(pdfLib.PDFName.of("Filter"))?.toString() || "";
    const isJpeg = filter.includes("DCTDecode");
    const extension = isJpeg ? "jpg" : "bin";
    const type = isJpeg ? "image/jpeg" : "application/octet-stream";
    artifacts.push(
      binaryArtifact(
        bytes,
        "image-" + (artifacts.length + 1) + "." + extension,
        type
      )
    );
  }
  if (!artifacts.length) {
    fail(
      "PDF_IMAGES_NOT_FOUND",
      "No embedded images were found in the PDF."
    );
  }
  return artifacts;
}
async function addAttachments(pdfLib, sources, options, signal) {
  cancelled(signal);
  if (!Array.isArray(sources) || sources.length < 2) {
    fail(
      "PDF_ATTACHMENTS_REQUIRED",
      "A PDF and at least one attachment are required."
    );
  }
  const document = await loadDocument(pdfLib, sources[0]);
  for (const attachment of sources.slice(1)) {
    cancelled(signal);
    const bytes = await toBytes(attachment);
    const name = String(attachment?.name || "attachment.bin");
    await document.attach(bytes, name, {
      mimeType: attachment?.type || "application/octet-stream",
      description: String(options.description || "Wave 4 attachment"),
      creationDate: new Date(),
      modificationDate: new Date()
    });
  }
  return [await saveDocument(document, sources[0], "-attachments")];
}
async function extractAttachments(pdfLib, sources, signal) {
  cancelled(signal);
  const document = await loadDocument(pdfLib, sources[0]);
  const names = document
    .catalog
    .get(pdfLib.PDFName.of("Names"));
  if (!names) {
    fail(
      "PDF_ATTACHMENTS_NOT_FOUND",
      "No embedded attachments were found."
    );
  }
  const embedded = document.context.lookup(names)
    .get(pdfLib.PDFName.of("EmbeddedFiles"));
  if (!embedded) {
    fail(
      "PDF_ATTACHMENTS_NOT_FOUND",
      "No embedded attachments were found."
    );
  }
  const nameArray = document.context.lookup(embedded)
    .get(pdfLib.PDFName.of("Names"));
  const values = document.context.lookup(nameArray).asArray();
  const artifacts = [];
  for (let index = 0; index + 1 < values.length; index += 2) {
    const name = values[index].decodeText();
    const spec = document.context.lookup(values[index + 1]);
    const ef = document.context.lookup(
      spec.get(pdfLib.PDFName.of("EF"))
    );
    const fileRef = ef.get(pdfLib.PDFName.of("F")) ||
      ef.get(pdfLib.PDFName.of("UF"));
    const stream = document.context.lookup(fileRef);
    const bytes = stream.getContents();
    artifacts.push(
      binaryArtifact(
        bytes,
        name,
        "application/octet-stream"
      )
    );
  }
  if (!artifacts.length) {
    fail(
      "PDF_ATTACHMENTS_NOT_FOUND",
      "No embedded attachments were found."
    );
  }
  return artifacts;
}
async function removeAttachments(pdfLib, sources, signal) {
  cancelled(signal);
  const document = await loadDocument(pdfLib, sources[0]);
  document.catalog.delete(pdfLib.PDFName.of("Names"));
  return [
    await saveDocument(
      document,
      sources[0],
      "-attachments-removed"
    )
  ];
}
async function renderPdfPages(
  previewRenderer,
  sources,
  options,
  signal,
  format
) {
  cancelled(signal);
  if (!previewRenderer?.open) {
    fail(
      "PDF_PREVIEW_RENDERER_REQUIRED",
      "A PDF preview renderer is required for image conversion."
    );
  }
  const blob = await artifactToBlob(sources[0]);
  const handle = await previewRenderer.open(blob, { signal });
  const artifacts = [];
  try {
    const pages = Array.isArray(options.pages) && options.pages.length
      ? options.pages
      : Array.from(
          { length: handle.pageCount },
          (_, index) => index + 1
        );
    for (const pageNumber of pages) {
      cancelled(signal);
      if (
        !Number.isInteger(pageNumber) ||
        pageNumber < 1 ||
        pageNumber > handle.pageCount
      ) {
        fail(
          "PDF_PAGE_OUT_OF_RANGE",
          "A requested PDF page is out of range."
        );
      }
      const canvas = document.createElement("canvas");
      try {
        await handle.renderPage(pageNumber, {
          canvas,
          scale: Number(options.scale ?? 2),
          signal
        });
        const type = format === "jpg" ? "image/jpeg" : "image/png";
        const rendered = await new Promise((resolve, reject) => {
          canvas.toBlob(result => {
            if (result) resolve(result);
            else reject(new Error("Page rendering failed."));
          }, type, Number(options.quality ?? 0.92));
        });
        artifacts.push(
          binaryArtifact(
            new Uint8Array(await rendered.arrayBuffer()),
            outputName(
              sources[0],
              "-page-" + pageNumber,
              format
            ),
            type
          )
        );
      } finally {
        canvas.width = canvas.height = 0;
      }
    }
  } finally {
    await handle.close?.();
  }
  return artifacts;
}
function decodePdfText(bytes) {
  const text = new TextDecoder("latin1").decode(bytes);
  const values = [];
  const pattern = /\((?:\\.|[^\\,)])*\)\s*Tj/g;
  let match;
  while ((match = pattern.exec(text))) {
    const raw = match[0].slice(1, match[0].lastIndexOf(")"));
    values.push(
      raw
        .replace(/\\n/g, "\n")
        .replace(/\\r/g, "\r")
        .replace(/\\t/g, "\t")
        .replace(/\\\(/g, "(")
        .replace(/\\\)/g, ")")
        .replace(/\\\\/g, "\\")
    );
  }
  return values.join("\n");
}
async function pdfToText(sources, signal) {
  cancelled(signal);
  const bytes = await toBytes(sources[0]);
  const text = decodePdfText(bytes);
  if (!text.trim()) {
    fail(
      "PDF_TEXT_NOT_FOUND",
      "No extractable text was found in the PDF."
    );
  }
  return [
    textArtifact(
      text,
      outputName(sources[0], "", "txt")
    )
  ];
}
function escapeHtml(value) {
  return String(value)
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#39;");
}
async function pdfToHtml(sources, signal) {
  const [artifact] = await pdfToText(sources, signal);
  const paragraphs = artifact.text
    .split(/\n{2,}/)
    .map(paragraph =>
      "<p>" +
      escapeHtml(paragraph).replaceAll("\n", "<br>") +
      "</p>"
    )
    .join("\n");
  const html =
    "<!doctype html>\n" +
    '<html lang="en">\n<head>\n' +
    '<meta charset="utf-8">\n' +
    "<title>" +
    escapeHtml(outputName(sources[0], "", "html")) +
    "</title>\n</head>\n<body>\n" +
    paragraphs +
    "\n</body>\n</html>\n";
  return [
    textArtifact(
      html,
      outputName(sources[0], "", "html"),
      "text/html"
    )
  ];
}
function normalizeProviderResult(result, fallbackName, fallbackType) {
  const items = Array.isArray(result)
    ? result
    : result?.artifacts || [result];
  if (!items.length || !items[0]) {
    fail(
      "PDF_PROVIDER_EMPTY_RESULT",
      "The PDF provider returned no artifacts."
    );
  }
  return items.map((item, index) => {
    if (item?.blob || item?.data || item?.text != null) {
      return item;
    }
    if (item instanceof Uint8Array || item instanceof ArrayBuffer) {
      return binaryArtifact(
        item,
        index === 0 ? fallbackName : "output-" + (index + 1),
        fallbackType
      );
    }
    if (typeof item === "string") {
      return textArtifact(
        item,
        index === 0 ? fallbackName : "output-" + (index + 1) + ".txt",
        fallbackType
      );
    }
    fail(
      "PDF_PROVIDER_RESULT_INVALID",
      "The PDF provider returned an invalid artifact."
    );
  });
}
function providerArtifactSpec(id, source) {
  const specs = {
    "word-to-pdf": ["document.pdf", "application/pdf"],
    "excel-to-pdf": ["document.pdf", "application/pdf"],
    "powerpoint-to-pdf": ["document.pdf", "application/pdf"],
    "pdf-to-word": [
      outputName(source, "", "docx"),
      "application/vnd.openxmlformats-officedocument.wordprocessingml.document"
    ],
    "pdf-to-excel": [
      outputName(source, "", "xlsx"),
      "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"
    ],
    "pdf-to-powerpoint": [
      outputName(source, "", "pptx"),
      "application/vnd.openxmlformats-officedocument.presentationml.presentation"
    ],
    "pdf-to-pdfa": [
      outputName(source, "-pdfa"),
      "application/pdf"
    ],
    "office-tools": [
      outputName(source, "-office"),
      "application/pdf"
    ]
  };
  return specs[id] || ["output.pdf", "application/pdf"];
}
const PYTHON_SECURITY_WORKER_SOURCE = String.raw`

import base64
import io
import json
import sys
try:
    from pypdf import PdfReader, PdfWriter
    from pypdf.constants import UserAccessPermissions
except Exception as error:
    print(json.dumps({
        "ok": False,
        "code": "PYPDF_REQUIRED",
        "message": str(error)
    }))
    sys.exit(0)
def decode(value):
    return base64.b64decode(value.encode("ascii"))
def encode(value):
    return base64.b64encode(value).decode("ascii")
def permissions(options):
    value = UserAccessPermissions(0)
    requested = options.get("permissions") or {}
    if requested.get("print", True):
        value |= UserAccessPermissions.PRINT
    if requested.get("modify", False):
        value |= UserAccessPermissions.MODIFY
    if requested.get("copy", True):
        value |= UserAccessPermissions.EXTRACT
    if requested.get("annotate", False):
        value |= UserAccessPermissions.ADD_OR_MODIFY
    if requested.get("fillForms", True):
        value |= UserAccessPermissions.FILL_FORM_FIELDS
    if requested.get("accessibility", True):
        value |= UserAccessPermissions.EXTRACT_TEXT_AND_GRAPHICS
    if requested.get("assemble", False):
        value |= UserAccessPermissions.ASSEMBLE_DOC
    if requested.get("printHighQuality", True):
        value |= UserAccessPermissions.PRINT_TO_REPRESENTATION
    return value
def open_reader(data, password):
    reader = PdfReader(io.BytesIO(data), strict=False)
    if reader.is_encrypted:
        result = reader.decrypt(password or "")
        if result == 0:
            raise ValueError("PDF_PASSWORD_INVALID")
    return reader
def copy_pages(reader, writer):
    for page in reader.pages:
        writer.add_page(page)
def process(request):
    tool = request["toolId"]
    options = request.get("options") or {}
    credentials = request.get("credentials") or {}
    source = decode(request["sources"][0]["data"])
    password = (
        credentials.get("password")
        or options.get("password")
        or ""
    )
    owner_password = (
        credentials.get("ownerPassword")
        or options.get("ownerPassword")
        or password
    )
    reader = open_reader(source, password)
    writer = PdfWriter()
    if tool in ("encrypt-pdf", "protect-pdf", "permissions-pdf"):
        if not password and not owner_password:
            raise ValueError("PDF_PASSWORD_REQUIRED")
        copy_pages(reader, writer)
        writer.encrypt(
            user_password=password,
            owner_password=owner_password or password,
            permissions_flag=permissions(options),
            algorithm="AES-256"
        )
    elif tool in ("decrypt-pdf", "unlock-pdf"):
        copy_pages(reader, writer)
    elif tool == "sanitize-pdf":
        copy_pages(reader, writer)
        writer.add_metadata({
            "/Producer": "Wave 4 PDF Catalog Tools",
            "/Creator": "Wave 4 PDF Catalog Tools"
        })
    elif tool == "redact-pdf":
        # The browser provider must perform true content removal.
        # This worker refuses to pretend that drawing a box is
        # secure redaction.
        raise ValueError("PDF_TRUE_REDACTION_PROVIDER_REQUIRED")
    elif tool in ("sign-pdf", "certify-pdf"):
        raise ValueError("PDF_SIGNATURE_PROVIDER_REQUIRED")
    else:
        raise ValueError("PDF_SECURITY_TOOL_UNSUPPORTED")
    output = io.BytesIO()
    writer.write(output)
    return output.getvalue()
try:
    request = json.loads(sys.stdin.read())
    result = process(request)
    print(json.dumps({
        "ok": True,
        "data": encode(result),
        "type": "application/pdf"
    }))
except Exception as error:
    print(json.dumps({
        "ok": False,
        "code": str(error) or "PDF_SECURITY_WORKER_FAILED",
        "message": str(error)
    }))
`;
function bytesToBase64(bytes) {
  let binary = "";
  const chunk = 0x8000;
  for (let index = 0; index < bytes.length; index += chunk) {
    binary += String.fromCharCode(
      ...bytes.subarray(index, index + chunk)
    );
  }
  return btoa(binary);
}
function base64ToBytes(value) {
  const binary = atob(String(value));
  const bytes = new Uint8Array(binary.length);
  for (let index = 0; index < binary.length; index++) {
    bytes[index] = binary.charCodeAt(index);
  }
  return bytes;
}
async function providerSources(sources) {
  const result = [];
  for (const source of sources) {
    const bytes = await toBytes(source);
    result.push({
      name: source?.name || "document.pdf",
      type: source?.type || "application/pdf",
      data: bytesToBase64(bytes)
    });
  }
  return result;
}
function createProviderEngines(providers = {}) {
  const engines = {};
  async function runProvider(id, request) {
    cancelled(request.signal);
    const provider = providers[id] ||
      providers.office ||
      providers.security ||
      providers.default;
    if (typeof provider !== "function") {
      fail(
        "PDF_PROVIDER_REQUIRED",
        "A provider is required for this PDF operation.",
        { id }
      );
    }
    const result = await provider({
      toolId: id,
      sources: request.sources,
      options: request.options || {},
      credentials: request.credentials,
      signal: request.signal,
      pythonWorkerSource: PYTHON_SECURITY_WORKER_SOURCE
    });
    const [name, type] = providerArtifactSpec(
      id,
      request.sources[0]
    );
    if (result?.data && typeof result.data === "string") {
      return [
        binaryArtifact(
          base64ToBytes(result.data),
          result.name || name,
          result.type || type
        )
      ];
    }
    return normalizeProviderResult(result, name, type);
  }
  for (const id of OFFICE_TOOL_IDS) {
    engines[id] = request => runProvider(id, request);
  }
  engines["pdf-to-pdfa"] = request =>
    runProvider("pdf-to-pdfa", request);
  for (const id of SECURITY_TOOL_IDS) {
    engines[id] = request => runProvider(id, request);
  }
  return engines;
}
export function createPdfEngines({
  pdfLib,
  previewRenderer,
  providers = {},
  overrides = {}
} = {}) {
  requirePdfLib(pdfLib);
  const engines = {
    ...createLocalEngines(pdfLib),
    ...createProviderEngines(providers)
  };
  engines["images-to-pdf"] = request =>
    imageToPdf(pdfLib, request.sources, request.options || {}, request.signal);
  engines["jpg-to-pdf"] = engines["images-to-pdf"];
  engines["png-to-pdf"] = engines["images-to-pdf"];
  engines["text-to-pdf"] = request =>
    textToPdf(pdfLib, request.sources, request.options || {}, request.signal);
  engines["html-to-pdf"] = request =>
    htmlToPdf(pdfLib, request.sources, request.options || {}, request.signal);
  engines["pdf-to-jpg"] = request =>
    renderPdfPages(
      previewRenderer,
      request.sources,
      request.options || {},
      request.signal,
      "jpg"
    );
  engines["pdf-to-png"] = request =>
    renderPdfPages(
      previewRenderer,
      request.sources,
      request.options || {},
      request.signal,
      "png"
    );
  engines["pdf-to-images"] = request =>
    renderPdfPages(
      previewRenderer,
      request.sources,
      request.options || {},
      request.signal,
      request.options?.format === "jpg" ? "jpg" : "png"
    );
  engines["pdf-to-text"] = request =>
    pdfToText(request.sources, request.signal);
  engines["pdf-to-html"] = request =>
    pdfToHtml(request.sources, request.signal);
  engines["extract-images"] = request =>
    extractImages(pdfLib, request.sources, request.signal);
  engines["add-attachments"] = request =>
    addAttachments(
      pdfLib,
      request.sources,
      request.options || {},
      request.signal
    );
  engines["extract-attachments"] = request =>
    extractAttachments(pdfLib, request.sources, request.signal);
  engines["remove-attachments"] = request =>
    removeAttachments(pdfLib, request.sources, request.signal);
  for (const [id, handler] of Object.entries(overrides)) {
    getTool(id);
    if (typeof handler !== "function") {
      fail(
        "PDF_ENGINE_OVERRIDE_INVALID",
        "An engine override must be a function.",
        { id }
      );
    }
    engines[id] = handler;
  }
  return Object.freeze(engines);
}
export function inspectEngineReadiness(engines = {}) {
  const expected = PDF_TOOL_CATALOG
    .map(tool => tool.id)
    .filter(id => !["native-export", "bot-route", "batch-process"].includes(id));
  const registered = expected.filter(
    id => typeof engines[id] === "function"
  );
  const missing = expected.filter(
    id => typeof engines[id] !== "function"
  );
  return deepFreeze({
    version: ENGINE_VERSION,
    expected: expected.length,
    registered: registered.length,
    missing,
    ready: missing.length === 0,
    routes: PDF_ROUTE_REQUIREMENTS
  });
}
