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
