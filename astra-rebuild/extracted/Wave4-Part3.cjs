"use strict";
/*
 * Wave 4 - PDF Catalog Tools
 * Part 3/4 - Files 79-82
 * Implementation version 4.3.0
 *
 * Standalone PDF and source builder.
 * Node.js 18+
 * No third-party documentation dependencies.
 */
const fs = require("node:fs");
const path = require("node:path");
const { spawnSync } = require("node:child_process");
const { createHash } = require("node:crypto");
const VERSION = "4.3.0";
const output = path.resolve("Wave4-Part3");
fs.mkdirSync(output, { recursive: true });
const modules = {};
/* ============================================================
   FILE 79 - ENGINES
   ============================================================ */
modules["79-engines.mjs"] = String.raw`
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
const PYTHON_SECURITY_WORKER_SOURCE = String.raw` + "`\n" + String.raw`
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
` + "`;\n" + String.raw`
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
`.trim();
/* ============================================================
   FILE 80 - BATCH
   ============================================================ */
modules["80-batch.mjs"] = String.raw`
/**
 * Wave 4 - File 80
 * Bounded-concurrency PDF batch processing.
 */
import {
  getTool
} from "./71-contract.mjs";
export const BATCH_VERSION = "4.3.0";
export const BATCH_LIMITS = Object.freeze({
  maxJobs: 100,
  maxConcurrency: 8,
  defaultConcurrency: 2,
  maxSourcesPerJob: 20
});
export class PdfBatchError extends Error {
  constructor(code, message, details = {}) {
    super(message);
    this.name = "PdfBatchError";
    this.code = code;
    this.details = details;
  }
}
function fail(code, message, details) {
  throw new PdfBatchError(code, message, details);
}
function cancelled(signal) {
  if (signal?.aborted) {
    fail(
      "PDF_BATCH_CANCELLED",
      "The PDF batch was cancelled."
    );
  }
}
function safeError(error) {
  const code = String(error?.code || "");
  return {
    code: /^[A-Z][A-Z0-9_]{2,80}$/.test(code)
      ? code
      : "PDF_BATCH_JOB_FAILED",
    message: "The PDF batch job failed."
  };
}
function normalizeConcurrency(value) {
  const concurrency = Number(
    value ?? BATCH_LIMITS.defaultConcurrency
  );
  if (
    !Number.isInteger(concurrency) ||
    concurrency < 1 ||
    concurrency > BATCH_LIMITS.maxConcurrency
  ) {
    fail(
      "PDF_BATCH_CONCURRENCY_INVALID",
      "Batch concurrency is outside the supported range.",
      { concurrency }
    );
  }
  return concurrency;
}
function normalizeJobs(jobs) {
  if (!Array.isArray(jobs) || jobs.length === 0) {
    fail(
      "PDF_BATCH_JOBS_REQUIRED",
      "At least one PDF batch job is required."
    );
  }
  if (jobs.length > BATCH_LIMITS.maxJobs) {
    fail(
      "PDF_BATCH_TOO_LARGE",
      "The PDF batch exceeds the maximum job count.",
      { jobs: jobs.length, maxJobs: BATCH_LIMITS.maxJobs }
    );
  }
  return jobs.map((job, index) => {
    if (!job || typeof job !== "object") {
      fail(
        "PDF_BATCH_JOB_INVALID",
        "A PDF batch job is invalid.",
        { index }
      );
    }
    const toolId = String(job.toolId || job.id || "");
    getTool(toolId);
    if (toolId === "batch-process") {
      fail(
        "PDF_BATCH_NESTED",
        "Nested PDF batch processing is not allowed."
      );
    }
    const sources = Array.isArray(job.sources)
      ? job.sources
      : job.source != null
        ? [job.source]
        : [];
    if (
      sources.length === 0 ||
      sources.length > BATCH_LIMITS.maxSourcesPerJob
    ) {
      fail(
        "PDF_BATCH_SOURCES_INVALID",
        "A PDF batch job has an invalid source count.",
        { index, sources: sources.length }
      );
    }
    return {
      index,
      id: String(job.jobId || "job-" + (index + 1)),
      toolId,
      sources,
      options: job.options || {},
      credentials: job.credentials,
      route: job.route || "local"
    };
  });
}
export async function runPdfBatch({
  jobs,
  execute,
  concurrency,
  failFast = false,
  onProgress,
  signal
} = {}) {
  cancelled(signal);
  if (typeof execute !== "function") {
    fail(
      "PDF_BATCH_EXECUTOR_REQUIRED",
      "A PDF batch executor is required."
    );
  }
  const normalized = normalizeJobs(jobs);
  const limit = normalizeConcurrency(concurrency);
  const results = new Array(normalized.length);
  const started = performance.now();
  let cursor = 0;
  let completed = 0;
  let stopped = false;
  async function worker() {
    while (!stopped) {
      cancelled(signal);
      const current = cursor++;
      if (current >= normalized.length) return;
      const job = normalized[current];
      const jobStarted = performance.now();
      try {
        const result = await execute({
          toolId: job.toolId,
          sources: job.sources,
          options: job.options,
          credentials: job.credentials,
          route: job.route
        }, {
          signal,
          batchIndex: job.index,
          batchId: job.id
        });
        const artifacts = Array.isArray(result)
          ? result
          : result?.artifacts || [];
        if (!Array.isArray(artifacts) || artifacts.length === 0) {
          fail(
            "PDF_BATCH_EMPTY_RESULT",
            "A PDF batch job returned no artifacts.",
            { index: job.index, toolId: job.toolId }
          );
        }
        results[current] = {
          index: job.index,
          id: job.id,
          toolId: job.toolId,
          status: "succeeded",
          artifacts,
          durationMs: Math.max(
            0,
            Math.round(performance.now() - jobStarted)
          )
        };
      } catch (error) {
        if (signal?.aborted) throw error;
        results[current] = {
          index: job.index,
          id: job.id,
          toolId: job.toolId,
          status: "failed",
          artifacts: [],
          error: safeError(error),
          durationMs: Math.max(
            0,
            Math.round(performance.now() - jobStarted)
          )
        };
        if (failFast) stopped = true;
      } finally {
        completed++;
        if (typeof onProgress === "function") {
          try {
            onProgress({
              total: normalized.length,
              completed,
              remaining: normalized.length - completed,
              index: job.index,
              toolId: job.toolId,
              status: results[current]?.status || "failed"
            });
          } catch {
            // Progress observers cannot fail the batch.
          }
        }
      }
    }
  }
  const workers = Array.from(
    { length: Math.min(limit, normalized.length) },
    () => worker()
  );
  await Promise.all(workers);
  for (let index = 0; index < results.length; index++) {
    if (!results[index]) {
      const job = normalized[index];
      results[index] = {
        index: job.index,
        id: job.id,
        toolId: job.toolId,
        status: "skipped",
        artifacts: [],
        error: {
          code: "PDF_BATCH_SKIPPED",
          message: "The PDF batch job was skipped."
        },
        durationMs: 0
      };
    }
  }
  const succeeded = results.filter(
    result => result.status === "succeeded"
  );
  const failed = results.filter(
    result => result.status !== "succeeded"
  );
  return Object.freeze({
    version: BATCH_VERSION,
    total: normalized.length,
    succeeded: succeeded.length,
    failed: failed.length,
    durationMs: Math.max(
      0,
      Math.round(performance.now() - started)
    ),
    results: Object.freeze(results),
    artifacts: Object.freeze(
      succeeded.flatMap(result => result.artifacts)
    )
  });
}
export function createBatchToolHandler(execute) {
  if (typeof execute !== "function") {
    fail(
      "PDF_BATCH_EXECUTOR_REQUIRED",
      "A PDF batch executor is required."
    );
  }
  return async function batchProcess(request = {}) {
    const options = request.options || {};
    const jobs = options.jobs || request.jobs;
    if (!Array.isArray(jobs)) {
      fail(
        "PDF_BATCH_JOBS_REQUIRED",
        "Batch jobs must be supplied in options.jobs."
      );
    }
    const result = await runPdfBatch({
      jobs,
      execute,
      concurrency: options.concurrency,
      failFast: options.failFast === true,
      onProgress: options.onProgress,
      signal: request.signal
    });
    return {
      status: result.failed === 0 ? "succeeded" : "partial",
      artifacts: result.artifacts,
      batch: {
        version: result.version,
        total: result.total,
        succeeded: result.succeeded,
        failed: result.failed,
        durationMs: result.durationMs,
        results: result.results.map(item => ({
          index: item.index,
          id: item.id,
          toolId: item.toolId,
          status: item.status,
          durationMs: item.durationMs,
          artifactCount: item.artifacts.length,
          error: item.error || null
        }))
      }
    };
  };
}
`.trim();
/* ============================================================
   FILE 81 - EXPORT
   ============================================================ */
modules["81-export.mjs"] = String.raw`
/**
 * Wave 4 - File 81
 * Native, ZIP, and directory PDF artifact export.
 */
import {
  artifactToBlob
} from "./73-sources.mjs";
export const EXPORT_VERSION = "4.3.0";
export const EXPORT_MODES = Object.freeze([
  "native",
  "download",
  "zip",
  "directory"
]);
export class PdfExportError extends Error {
  constructor(code, message, details = {}) {
    super(message);
    this.name = "PdfExportError";
    this.code = code;
    this.details = details;
  }
}
function fail(code, message, details) {
  throw new PdfExportError(code, message, details);
}
function cancelled(signal) {
  if (signal?.aborted) {
    fail(
      "PDF_EXPORT_CANCELLED",
      "The PDF export was cancelled."
    );
  }
}
function safeName(value, fallback = "document.pdf") {
  const name = String(value || fallback)
    .replace(/[\\/:*?"<>|\u0000-\u001f]/g, "-")
    .replace(/\s+/g, " ")
    .trim();
  return name || fallback;
}
function uniqueNames(artifacts) {
  const used = new Map();
  return artifacts.map((artifact, index) => {
    const original = safeName(
      artifact?.name,
      "artifact-" + (index + 1) + ".pdf"
    );
    const count = used.get(original) || 0;
    used.set(original, count + 1);
    if (count === 0) return original;
    const dot = original.lastIndexOf(".");
    return dot > 0
      ? original.slice(0, dot) +
          "-" + (count + 1) + original.slice(dot)
      : original + "-" + (count + 1);
  });
}
export async function preparePdfExport(artifacts, signal) {
  cancelled(signal);
  if (!Array.isArray(artifacts) || artifacts.length === 0) {
    fail(
      "PDF_EXPORT_ARTIFACTS_REQUIRED",
      "At least one artifact is required for export."
    );
  }
  const names = uniqueNames(artifacts);
  const prepared = [];
  for (let index = 0; index < artifacts.length; index++) {
    cancelled(signal);
    const artifact = artifacts[index];
    const blob = await artifactToBlob(artifact);
    if (!blob || blob.size === 0) {
      fail(
        "PDF_EXPORT_EMPTY_ARTIFACT",
        "An export artifact is empty.",
        { index }
      );
    }
    prepared.push({
      name: names[index],
      type: artifact?.type || blob.type || "application/octet-stream",
      size: blob.size,
      blob,
      artifact
    });
  }
  return Object.freeze(prepared);
}
export async function artifactSha256(artifact) {
  const blob = await artifactToBlob(artifact);
  if (!blob) {
    fail(
      "PDF_EXPORT_ARTIFACT_REQUIRED",
      "An artifact is required for digest calculation."
    );
  }
  const digest = await crypto.subtle.digest(
    "SHA-256",
    await blob.arrayBuffer()
  );
  return Array.from(new Uint8Array(digest))
    .map(byte => byte.toString(16).padStart(2, "0"))
    .join("");
}
const CRC_TABLE = (() => {
  const table = new Uint32Array(256);
  for (let index = 0; index < 256; index++) {
    let value = index;
    for (let bit = 0; bit < 8; bit++) {
      value = value & 1
        ? 0xedb88320 ^ (value >>> 1)
        : value >>> 1;
    }
    table[index] = value >>> 0;
  }
  return table;
})();
function crc32(bytes) {
  let value = 0xffffffff;
  for (const byte of bytes) {
    value = CRC_TABLE[(value ^ byte) & 0xff] ^ (value >>> 8);
  }
  return (value ^ 0xffffffff) >>> 0;
}
function dosDateTime(date = new Date()) {
  const year = Math.max(1980, date.getFullYear());
  const dosDate =
    ((year - 1980) << 9) |
    ((date.getMonth() + 1) << 5) |
    date.getDate();
  const dosTime =
    (date.getHours() << 11) |
    (date.getMinutes() << 5) |
    Math.floor(date.getSeconds() / 2);
  return { dosDate, dosTime };
}
async function createZip(prepared, signal) {
  const encoder = new TextEncoder();
  const chunks = [];
  const central = [];
  let offset = 0;
  const push = bytes => {
    chunks.push(bytes);
    offset += bytes.length;
  };
  for (const item of prepared) {
    cancelled(signal);
    const nameBytes = encoder.encode(item.name);
    const data = new Uint8Array(await item.blob.arrayBuffer());
    const crc = crc32(data);
    const { dosDate, dosTime } = dosDateTime();
    const localOffset = offset;
    const local = new DataView(new ArrayBuffer(30));
    local.setUint32(0, 0x04034b50, true);
    local.setUint16(4, 20, true);
    local.setUint16(6, 0x0800, true);
    local.setUint16(8, 0, true);
    local.setUint16(10, dosTime, true);
    local.setUint16(12, dosDate, true);
    local.setUint32(14, crc, true);
    local.setUint32(18, data.length, true);
    local.setUint32(22, data.length, true);
    local.setUint16(26, nameBytes.length, true);
    local.setUint16(28, 0, true);
    push(new Uint8Array(local.buffer));
    push(nameBytes);
    push(data);
    const directory = new DataView(new ArrayBuffer(46));
    directory.setUint32(0, 0x02014b50, true);
    directory.setUint16(4, 20, true);
    directory.setUint16(6, 20, true);
    directory.setUint16(8, 0x0800, true);
    directory.setUint16(10, 0, true);
    directory.setUint16(12, dosTime, true);
    directory.setUint16(14, dosDate, true);
    directory.setUint32(16, crc, true);
    directory.setUint32(20, data.length, true);
    directory.setUint32(24, data.length, true);
    directory.setUint16(28, nameBytes.length, true);
    directory.setUint32(42, localOffset, true);
    central.push({
      header: new Uint8Array(directory.buffer),
      nameBytes
    });
  }
  const centralOffset = offset;
  for (const entry of central) {
    push(entry.header);
    push(entry.nameBytes);
  }
  const centralSize = offset - centralOffset;
  const end = new DataView(new ArrayBuffer(22));
  end.setUint32(0, 0x06054b50, true);
  end.setUint16(8, prepared.length, true);
  end.setUint16(10, prepared.length, true);
  end.setUint32(12, centralSize, true);
  end.setUint32(16, centralOffset, true);
  push(new Uint8Array(end.buffer));
  return new Blob(chunks, { type: "application/zip" });
}
function downloadBlob(blob, name) {
  if (
    typeof document === "undefined" ||
    typeof URL === "undefined" ||
    typeof URL.createObjectURL !== "function"
  ) {
    fail(
      "PDF_NATIVE_EXPORT_UNAVAILABLE",
      "Native browser export is unavailable."
    );
  }
  const url = URL.createObjectURL(blob);
  try {
    const anchor = document.createElement("a");
    anchor.href = url;
    anchor.download = name;
    anchor.rel = "noopener";
    anchor.style.display = "none";
    document.body.append(anchor);
    anchor.click();
    anchor.remove();
  } finally {
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }
  return {
    name,
    bytes: blob.size,
    initiated: true,
    saved: false
  };
}
async function nativeExport(prepared, options, signal) {
  const results = [];
  for (const item of prepared) {
    cancelled(signal);
    if (typeof globalThis.showSaveFilePicker === "function") {
      try {
        const handle = await globalThis.showSaveFilePicker({
          suggestedName: item.name,
          types: [{
            description: "PDF artifact",
            accept: {
              [item.type || "application/octet-stream"]: [
                "." + (item.name.split(".").pop() || "pdf")
              ]
            }
          }]
        });
        const writable = await handle.createWritable();
        try {
          await writable.write(item.blob);
        } finally {
          await writable.close();
        }
        results.push({
          name: item.name,
          bytes: item.size,
          initiated: true,
          saved: true
        });
        continue;
      } catch (error) {
        if (error?.name === "AbortError") {
          fail(
            "PDF_EXPORT_CANCELLED",
            "The PDF export was cancelled."
          );
        }
        if (options.allowDownloadFallback === false) throw error;
      }
    }
    results.push(downloadBlob(item.blob, item.name));
  }
  return results;
}
async function directoryExport(prepared, options, signal) {
  cancelled(signal);
  let directory = options.directoryHandle;
  if (!directory) {
    if (typeof globalThis.showDirectoryPicker !== "function") {
      fail(
        "PDF_DIRECTORY_EXPORT_UNAVAILABLE",
        "Directory export is unavailable in this browser."
      );
    }
    directory = await globalThis.showDirectoryPicker({
      mode: "readwrite"
    });
  }
  const results = [];
  for (const item of prepared) {
    cancelled(signal);
    const handle = await directory.getFileHandle(item.name, {
      create: true
    });
    const writable = await handle.createWritable();
    try {
      await writable.write(item.blob);
    } finally {
      await writable.close();
    }
    results.push({
      name: item.name,
      bytes: item.size,
      initiated: true,
      saved: true
    });
  }
  return results;
}
export async function exportPdfArtifacts(
  artifacts,
  options = {},
  signal
) {
  cancelled(signal);
  const mode = String(options.mode || "native");
  if (!EXPORT_MODES.includes(mode)) {
    fail(
      "PDF_EXPORT_MODE_INVALID",
      "The PDF export mode is invalid.",
      { mode }
    );
  }
  const prepared = await preparePdfExport(artifacts, signal);
  if (mode === "native" || mode === "download") {
    return Object.freeze({
      version: EXPORT_VERSION,
      mode,
      files: Object.freeze(
        await nativeExport(prepared, options, signal)
      )
    });
  }
  if (mode === "directory") {
    return Object.freeze({
      version: EXPORT_VERSION,
      mode,
      files: Object.freeze(
        await directoryExport(prepared, options, signal)
      )
    });
  }
  const zip = await createZip(prepared, signal);
  const zipName = safeName(
    options.zipName || "wave4-pdf-artifacts.zip",
    "wave4-pdf-artifacts.zip"
  );
  const artifact = {
    name: zipName,
    type: "application/zip",
    size: zip.size,
    blob: zip
  };
  if (options.download !== false) {
    downloadBlob(zip, zipName);
  }
  return Object.freeze({
    version: EXPORT_VERSION,
    mode,
    artifact,
    files: Object.freeze(prepared.map(item => ({
      name: item.name,
      bytes: item.size,
      initiated: true,
      saved: false
    })))
  });
}
export function createExportService(defaultOptions = {}) {
  return Object.freeze({
    version: EXPORT_VERSION,
    modes: EXPORT_MODES,
    prepare: (artifacts, signal) =>
      preparePdfExport(artifacts, signal),
    export: (artifacts, options = {}, signal) =>
      exportPdfArtifacts(
        artifacts,
        { ...defaultOptions, ...options },
        signal
      ),
    sha256: artifactSha256
  });
}
`.trim();
/* ============================================================
   FILE 82 - ACCEPTANCE PREPARATION
   ============================================================ */
modules["82-acceptance-prep.mjs"] = String.raw`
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
`.trim();
/* ============================================================
   SOURCE VERIFICATION
   ============================================================ */
const sourceEntries = Object.entries(modules).sort(
  ([left], [right]) => left.localeCompare(right)
);
const expectedFiles = [
  "79-engines.mjs",
  "80-batch.mjs",
  "81-export.mjs",
  "82-acceptance-prep.mjs"
];
if (
  sourceEntries.length !== expectedFiles.length ||
  sourceEntries.some(
    ([name], index) => name !== expectedFiles[index]
  )
) {
  throw new Error("Unexpected Wave 4 Part 3 source register.");
}
const requiredMarkers = {
  "79-engines.mjs": [
    "createPdfEngines",
    "PYTHON_SECURITY_WORKER_SOURCE",
    "watermark-pdf",
    "inspectEngineReadiness"
  ],
  "80-batch.mjs": [
    "runPdfBatch",
    "createBatchToolHandler",
    "BATCH_LIMITS"
  ],
  "81-export.mjs": [
    "exportPdfArtifacts",
    "showSaveFilePicker",
    "createZip",
    "artifactSha256"
  ],
  "82-acceptance-prep.mjs": [
    "EXPECTED_PDF_TOOL_IDS",
    "verifyPersianWatermark",
    "createPdfFixture",
    "preparePdfAcceptance"
  ]
};
for (const [name, source] of sourceEntries) {
  if (!source || source.length < 1000) {
    throw new Error("Source " + name + " is incomplete.");
  }
  for (const marker of requiredMarkers[name]) {
    if (!source.includes(marker)) {
      throw new Error(
        "Source " + name + " is missing marker " + marker + "."
      );
    }
  }
}
const manifest = {
  wave: 4,
  part: 3,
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
      "Syntax check failed for " + name + ":\n" +
      (check.stderr || check.stdout)
    );
  }
}
/* ============================================================
   PDF WRITER
   ============================================================ */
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
function printable(value) {
  return String(value)
    .replace(/\t/g, "  ")
    .replace(/[^\x20-\x7e]/g, "?");
}
function wrap(value, width) {
  const words = String(value).split(/\s+/);
  const lines = [];
  let line = "";
  for (const word of words) {
    const candidate = line ? line + " " + word : word;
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
const pages = [];
const outline = [];
function newPage(title) {
  const page = {
    title,
    commands: []
  };
  pages.push(page);
  return page;
}
function txt(page, value, x, y, font = "F1", size = 10) {
  page.commands.push(
    "BT /" + font + " " + size + " Tf " +
    x + " " + y + " Td (" +
    escapePdf(printable(value)) + ") Tj ET"
  );
}
function header(page, title, subtitle) {
  txt(page, title, 54, 742, "F2", 18);
  if (subtitle) {
    txt(page, subtitle, 54, 720, "F1", 10);
  }
  return subtitle ? 692 : 714;
}
function paragraph(page, y, value, width = 88) {
  for (const line of wrap(value, width)) {
    txt(page, line, 54, y, "F1", 10);
    y -= 14;
  }
  return y - 6;
}
function heading(page, y, value) {
  txt(page, value, 54, y, "F2", 12);
  return y - 18;
}
function bullet(page, y, value) {
  const lines = wrap(value, 84);
  lines.forEach((line, index) => {
    txt(
      page,
      (index === 0 ? "- " : "  ") + line,
      66,
      y,
      "F1",
      10
    );
    y -= 14;
  });
  return y;
}
function codeBox(page, y, lines) {
  for (const line of lines) {
    txt(page, line, 66, y, "F3", 8.5);
    y -= 12;
  }
  return y - 6;
}
/* ============================================================
   COVER
   ============================================================ */
{
  const page = newPage("Cover");
  outline.push({ title: "Cover", pageIndex: 0 });
  txt(page, "Wave 4", 54, 716, "F2", 34);
  txt(page, "PDF Catalog Tools", 54, 676, "F2", 24);
  txt(page, "Part 3 of 4 - Files 79-82", 54, 642, "F1", 15);
  let y = 596;
  y = paragraph(
    page,
    y,
    "Engines, batch processing, native export, and " +
    "acceptance preparation for all 63 PDF catalog tools."
  );
  y = heading(page, y, "Included files");
  for (const [name] of sourceEntries) {
    y = bullet(page, y, name);
  }
  y -= 8;
  y = heading(page, y, "Primary guarantees");
  y = bullet(page, y, "Persian RTL watermark rendering");
  y = bullet(page, y, "Native export with saved or initiated evidence");
  y = bullet(page, y, "Local-only security operations");
  y = bullet(page, y, "Office conversion through explicit providers");
  y = bullet(page, y, "Bounded-concurrency batch processing");
  y = bullet(page, y, "Deterministic acceptance fixtures");
  y -= 12;
  txt(page, "Version: " + VERSION, 54, y, "F1", 10);
  y -= 16;
  txt(page, "Catalog tools: " + manifest.catalogCount, 54, y, "F1", 10);
  y -= 16;
  txt(page, "Generated: " + manifest.generatedAt, 54, y, "F1", 10);
  y -= 28;
  paragraph(
    page,
    y,
    "The exact UTF-8 source modules and manifest are embedded " +
    "as PDF attachments. Numbered source listings follow the " +
    "architecture and integration documentation."
  );
}
/* ============================================================
   ARCHITECTURE
   ============================================================ */
{
  const page = newPage("Architecture");
  outline.push({
    title: "1. Architecture",
    pageIndex: pages.length - 1
  });
  let y = header(
    page,
    "1. Architecture",
    "How Files 79-82 complete the processing layer"
  );
  y = paragraph(
    page,
    y,
    "File 79 supplies the engine register. Local operations " +
    "use the injected PDF library, browser rendering uses the " +
    "preview renderer, and office or security operations use " +
    "explicit providers. Security operations are never " +
    "silently routed to a remote service."
  );
  y = paragraph(
    page,
    y,
    "File 80 executes independent jobs with bounded " +
    "concurrency, deterministic result ordering, sanitized " +
    "errors, progress reporting, and optional fail-fast " +
    "behavior. Nested batch processing is rejected."
  );
  y = paragraph(
    page,
    y,
    "File 81 prepares artifacts once and exports them through " +
    "the native save picker, browser download, ZIP archive, " +
    "or a user-selected directory. Native results distinguish " +
    "saved files from initiated downloads."
  );
  y = paragraph(
    page,
    y,
    "File 82 verifies the exact 63-tool catalog, engine " +
    "readiness, page selection, Persian watermark behavior, " +
    "deterministic fixtures, and generated PDF artifacts " +
    "before full acceptance begins in Part 4."
  );
  y = heading(page, y, "Dependency direction");
  y = codeBox(page, y, [
    "71 contract",
    "72 pipeline",
    "73 sources",
    "74 view",
    "75 controller",
    "76 runtime",
    "77 styles",
    "78 preview and Persian watermark",
    "79 engines",
    "80 batch",
    "81 export",
    "82 acceptance preparation"
  ]);
}
/* ============================================================
   CATALOG REGISTER
   ============================================================ */
{
  const page = newPage("Catalog Register");
  outline.push({
    title: "2. Catalog Register",
    pageIndex: pages.length - 1
  });
  let y = header(
    page,
    "2. Catalog Register",
    "Exact files, sizes, lines, and SHA-256 digests"
  );
  for (const file of manifest.files) {
    y = heading(page, y, file.name);
    txt(page, "Bytes: " + file.bytes, 66, y, "F1", 10);
    y -= 14;
    txt(page, "Lines: " + file.lines, 66, y, "F1", 10);
    y -= 14;
    txt(page, "SHA-256: " + file.sha256.slice(0, 32), 66, y, "F3", 8.5);
    y -= 12;
    txt(page, "         " + file.sha256.slice(32), 66, y, "F3", 8.5);
    y -= 24;
  }
  y = paragraph(
    page,
    y,
    "The builder syntax-checks every extracted module with " +
    "Node.js before creating this PDF. The manifest and exact " +
    "UTF-8 modules are embedded as attachments."
  );
}
/* ============================================================
   ENGINE INTEGRATION
   ============================================================ */
{
  const page = newPage("Engine Integration");
  outline.push({
    title: "3. Engine Integration",
    pageIndex: pages.length - 1
  });
  let y = header(
    page,
    "3. Engine Integration",
    "Local, browser, office, and security providers"
  );
  y = heading(page, y, "Local operations");
  y = paragraph(
    page,
    y,
    "Merge, split, page operations, metadata, annotation, " +
    "background, stamp, header and footer, page numbers, " +
    "watermark, flattening, forms, image embedding, text and " +
    "HTML conversion, extraction, and attachments run through " +
    "the injected PDF library."
  );
  y = heading(page, y, "Browser rendering");
  y = paragraph(
    page,
    y,
    "PDF to JPG, PNG, and images require the preview " +
    "renderer. Pages are rendered to canvas, converted to " +
    "the requested image format, and released immediately " +
    "after each artifact is created."
  );
  y = heading(page, y, "Office and PDF/A");
  y = paragraph(
    page,
    y,
    "Word, Excel, PowerPoint, office-tools, and PDF/A " +
    "require an explicit provider. Missing providers fail " +
    "with PDF_PROVIDER_REQUIRED instead of producing a " +
    "misleading artifact."
  );
  y = heading(page, y, "Security");
  y = paragraph(
    page,
    y,
    "Encryption, decryption, protection, unlocking, " +
    "permissions, signing, certification, redaction, and " +
    "sanitization are local-only. The embedded Python worker " +
    "source supports password and permission operations " +
    "through pypdf. True redaction and signatures require a " +
    "capable local provider."
  );
}
/* ============================================================
   PERSIAN WATERMARK
   ============================================================ */
{
  const page = newPage("Persian Watermark");
  outline.push({
    title: "4. Persian Watermark",
    pageIndex: pages.length - 1
  });
  let y = header(
    page,
    "4. Persian Watermark",
    "RTL text, Vazirmatn, Persian digits, and page selection"
  );
  y = paragraph(
    page,
    y,
    "The watermark engine normalizes options through the " +
    "File 71 contract, resolves automatic direction to RTL " +
    "for Persian text, converts digits when requested, and " +
    "loads Vazirmatn before rendering."
  );
  y = paragraph(
    page,
    y,
    "Each selected page is rendered through a transparent " +
    "canvas overlay at twice page scale, embedded as PNG, " +
    "and drawn over the original page. Unselected pages are " +
    "left unchanged."
  );
  y = heading(page, y, "Verification");
  y = bullet(page, y, "Direction resolves to rtl");
  y = bullet(page, y, "Persian text is preserved");
  y = bullet(page, y, "Digits convert to Persian form");
  y = bullet(page, y, "Page range 1,3 selects pages 1 and 3");
  y = bullet(page, y, "Font loading is verified before rendering");
}
/* ============================================================
   BATCH AND EXPORT
   ============================================================ */
{
  const page = newPage("Batch and Export");
  outline.push({
    title: "5. Batch and Export",
    pageIndex: pages.length - 1
  });
  let y = header(
    page,
    "5. Batch and Export",
    "Bounded concurrency and native delivery"
  );
  y = paragraph(
    page,
    y,
    "Batch processing accepts at most 100 jobs with " +
    "concurrency between 1 and 8. Results retain input " +
    "order, errors are sanitized, progress observers cannot " +
    "fail the batch, and nested batch jobs are rejected."
  );
  y = paragraph(
    page,
    y,
    "Export prepares each artifact once, assigns unique " +
    "safe names, and delivers through the native save " +
    "picker, browser download, ZIP archive, or a selected " +
    "directory. Saved and initiated delivery are reported " +
    "separately."
  );
  y = heading(page, y, "Acceptance preparation");
  y = paragraph(
    page,
    y,
    "File 82 verifies the exact 63-tool catalog order, " +
    "engine readiness, page selection, Persian watermark " +
    "behavior, deterministic fixtures with form fields, and " +
    "generated PDF headers and page counts."
  );
}
/* ============================================================
   COMPLETE SOURCE LISTINGS
   ============================================================ */
const LINES_PER_PAGE = 46;
const MAX_LINE = 104;
function splitLongLine(value) {
  if (value.length <= MAX_LINE) return [value];
  const result = [];
  let rest = value;
  while (rest.length > MAX_LINE) {
    result.push(rest.slice(0, MAX_LINE));
    rest = "    " + rest.slice(MAX_LINE);
  }
  result.push(rest);
  return result;
}
for (const [name, source] of sourceEntries) {
  const rawLines = source.split(/\r?\n/);
  const displayLines = [];
  rawLines.forEach((line, index) => {
    const prefix = String(index + 1).padStart(4, " ") + "  ";
    const chunks = splitLongLine(printable(line));
    chunks.forEach((chunk, chunkIndex) => {
      displayLines.push(
        chunkIndex === 0 ? prefix + chunk : "      " + chunk
      );
    });
  });
  let firstPageIndex = null;
  for (
    let start = 0;
    start < displayLines.length;
    start += LINES_PER_PAGE
  ) {
    const page = newPage(name);
    if (firstPageIndex === null) {
      firstPageIndex = pages.length - 1;
    }
    let y = header(
      page,
      name,
      "Lines " + (start + 1) + "-" +
      Math.min(start + LINES_PER_PAGE, displayLines.length) +
      " of " + rawLines.length + "; exact source is attached"
    );
    for (const line of displayLines.slice(
      start,
      start + LINES_PER_PAGE
    )) {
      txt(page, line, 36, y, "F3", 7.2);
      y -= 10.2;
    }
  }
  outline.push({ title: name, pageIndex: firstPageIndex });
}
/* ============================================================
   PDF SERIALIZATION
   ============================================================ */
pages.forEach((page, index) => {
  txt(
    page,
    "Wave 4 Part 3 - Files 79-82 - " + (index + 1),
    54,
    36,
    "F1",
    8
  );
});
const objects = [];
function addObject(body) {
  objects.push(body);
  return objects.length;
}
function reserveObject() {
  objects.push(null);
  return objects.length;
}
function setObject(id, body) {
  objects[id - 1] = body;
}
function streamObject(data, dictionary = "") {
  const buffer = Buffer.isBuffer(data)
    ? data
    : Buffer.from(String(data), "utf8");
  return Buffer.concat([
    Buffer.from(
      "<< /Length " + buffer.length + " " + dictionary + " >>\nstream\n",
      "utf8"
    ),
    buffer,
    Buffer.from("\nendstream", "utf8")
  ]);
}
const fontId = addObject(
  "<< /Type /Font /Subtype /Type1 " +
  "/BaseFont /Helvetica /Encoding /WinAnsiEncoding >>"
);
const boldId = addObject(
  "<< /Type /Font /Subtype /Type1 " +
  "/BaseFont /Helvetica-Bold /Encoding /WinAnsiEncoding >>"
);
const monoId = addObject(
  "<< /Type /Font /Subtype /Type1 " +
  "/BaseFont /Courier /Encoding /WinAnsiEncoding >>"
);
const pagesId = reserveObject();
const pageIds = [];
for (const page of pages) {
  const contentId = addObject(
    streamObject(page.commands.join("\n"))
  );
  const pageId = addObject(
    "<< /Type /Page /Parent " + pagesId + " 0 R " +
    "/MediaBox [0 0 612 792] " +
    "/Resources << /Font << /F1 " + fontId + " 0 R " +
    "/F2 " + boldId + " 0 R /F3 " + monoId + " 0 R >> >> " +
    "/Contents " + contentId + " 0 R >>"
  );
  pageIds.push(pageId);
}
setObject(
  pagesId,
  "<< /Type /Pages /Kids [" +
  pageIds.map(id => id + " 0 R").join(" ") +
  "] /Count " + pageIds.length + " >>"
);
const attachments = [];
function addAttachment(name, data, description) {
  const fileId = addObject(
    streamObject(data, "/Type /EmbeddedFile")
  );
  const specId = addObject(
    "<< /Type /Filespec /F (" + escapePdf(name) + ") " +
    "/UF (" + escapePdf(name) + ") " +
    "/Desc (" + escapePdf(description) + ") " +
    "/EF << /F " + fileId + " 0 R /UF " + fileId + " 0 R >> >>"
  );
  attachments.push({ name, specId });
}
for (const [name, source] of sourceEntries) {
  addAttachment(
    name,
    source + "\n",
    "Exact UTF-8 source for " + name
  );
}
addAttachment(
  "manifest.json",
  JSON.stringify(manifest, null, 2) + "\n",
  "Wave 4 Part 3 source manifest"
);
const outlineRootId = reserveObject();
const outlineIds = outline.map(() => reserveObject());
outline.forEach((entry, index) => {
  const previous = index > 0
    ? "/Prev " + outlineIds[index - 1] + " 0 R "
    : "";
  const next = index + 1 < outlineIds.length
    ? "/Next " + outlineIds[index + 1] + " 0 R "
    : "";
  setObject(
    outlineIds[index],
    "<< /Title (" + escapePdf(entry.title) + ") " +
    "/Parent " + outlineRootId + " 0 R " + previous + next +
    "/Dest [" + pageIds[entry.pageIndex] + " 0 R /XYZ 36 756 null] >>"
  );
});
setObject(
  outlineRootId,
  "<< /Type /Outlines /First " + outlineIds[0] + " 0 R " +
  "/Last " + outlineIds[outlineIds.length - 1] + " 0 R " +
  "/Count " + outlineIds.length + " >>"
);
const namesId = addObject(
  "<< /EmbeddedFiles << /Names [" +
  attachments.map(item =>
    "(" + escapePdf(item.name) + ") " + item.specId + " 0 R"
  ).join(" ") +
  "] >> >>"
);
const catalogId = addObject(
  "<< /Type /Catalog /Pages " + pagesId + " 0 R " +
  "/Outlines " + outlineRootId + " 0 R " +
  "/Names " + namesId + " 0 R /PageMode /UseOutlines >>"
);
const now = new Date();
const pdfDate =
  "D:" +
  now.toISOString().replace(/[-:T]/g, "").slice(0, 14) +
  "Z";
const infoId = addObject(
  "<< /Title (Wave 4 Part 3 - Files 79-82) " +
  "/Author (Wave 4 PDF Catalog Tools) " +
  "/Subject (Engines batch export acceptance preparation) " +
  "/Keywords (PDF catalog Persian watermark native export office) " +
  "/Creator (Wave4-Part3.cjs) " +
  "/Producer (Standalone Node.js PDF builder) " +
  "/CreationDate (" + pdfDate + ") /ModDate (" + pdfDate + ") >>"
);
const chunks = [];
const offsets = [0];
let position = 0;
function pushChunk(data) {
  const buffer = Buffer.isBuffer(data)
    ? data
    : Buffer.from(String(data), "utf8");
  chunks.push(buffer);
  position += buffer.length;
}
pushChunk("%PDF-1.7\n%\xE2\xE3\xCF\xD3\n");
objects.forEach((body, index) => {
  const id = index + 1;
  offsets[id] = position;
  pushChunk(id + " 0 obj\n");
  pushChunk(body);
  pushChunk("\nendobj\n");
});
const xref = position;
pushChunk("xref\n0 " + (objects.length + 1) + "\n");
pushChunk("0000000000 65535 f \n");
for (let id = 1; id <= objects.length; id++) {
  pushChunk(
    String(offsets[id]).padStart(10, "0") + " 00000 n \n"
  );
}
const documentId = sha256(
  sourceEntries
    .map(([name, source]) => name + "\u0000" + source)
    .join("\u0000")
);
pushChunk(
  "trailer\n<< /Size " + (objects.length + 1) +
  " /Root " + catalogId + " 0 R /Info " + infoId + " 0 R " +
  "/ID [<" + documentId.slice(0, 32) + ">" +
  "<" + documentId.slice(0, 32) + ">] >>\n" +
  "startxref\n" + xref + "\n%%EOF\n"
);
const pdf = Buffer.concat(chunks);
const pdfPath = path.resolve("Wave4-Part3-Files79-82.pdf");
fs.writeFileSync(pdfPath, pdf);
const totalSourceLines = manifest.files.reduce(
  (total, file) => total + file.lines,
  0
);
console.log("");
console.log("WAVE 4 - PDF CATALOG TOOLS");
console.log("PART 3/4 - FILES 79-82");
console.log("==========================");
console.log("");
console.log("PDF generated:");
console.log(pdfPath);
console.log("");
console.log("Pages:", pages.length);
console.log("PDF bytes:", pdf.length);
console.log("Source lines:", totalSourceLines);
console.log("");
console.log("Source register:");
for (const file of manifest.files) {
  console.log(
    "  " + file.name + " - " + file.bytes +
    " bytes - " + file.lines + " lines"
  );
}
console.log("");
console.log("Reference catalog: 63 unique tool IDs");
console.log("Embedded source attachments: 4");
console.log("Persian watermark engine: authored");
console.log("PDF page processing: authored");
console.log("Document worker source: included");
console.log("Batch processing: authored");
console.log("Native export and ZIP writer: authored");
console.log("Acceptance preparation: authored");
console.log("");
console.log("Runtime dependencies must be installed separately.");
console.log("Production acceptance has not been executed.");
console.log("");
console.log("Part 3 source generation complete.");
console.log("Part 4 awaits CONTINUE.");
console.log("");
