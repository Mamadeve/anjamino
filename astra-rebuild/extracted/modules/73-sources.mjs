/**
 * Wave 4 - File 73
 * Source management and native export.
 * Local files, blobs, URLs, validation,
 * native download and object URL management.
 */
import {
  normalizeArtifact
} from "./71-contract.mjs";
export const SOURCES_VERSION = "4.1.0";
export class PdfSourceError extends Error {
  constructor(code, message, details = {}) {
    super(message);
    this.name = "PdfSourceError";
    this.code = code;
    this.details = details;
  }
}
function fail(code, message, details) {
  throw new PdfSourceError(code, message, details);
}
function safeName(value, fallback = "document.pdf") {
  const name = String(value || fallback)
    .replace(/[\\/:*?"<>|\u0000-\u001f]/g, "-")
    .trim();
  return name || fallback;
}
export function artifactToBlob(artifact) {
  if (!artifact) return null;
  if (artifact instanceof Blob) return artifact;
  if (artifact.blob instanceof Blob) return artifact.blob;
  if (artifact.data instanceof Uint8Array) {
    return new Blob([artifact.data], {
      type: artifact.type || "application/pdf"
    });
  }
  if (artifact.data instanceof ArrayBuffer) {
    return new Blob([artifact.data], {
      type: artifact.type || "application/pdf"
    });
  }
  if (artifact.text != null) {
    return new Blob([String(artifact.text)], {
      type: (artifact.type || "text/plain") + ";charset=utf-8"
    });
  }
  return null;
}
export async function inspectPdfSource(source) {
  const blob = artifactToBlob(source);
  if (!blob) fail("PDF_SOURCE_INVALID", "A readable PDF source is required.");
  const header = new Uint8Array(await blob.slice(0, 5).arrayBuffer());
  const signature = String.fromCharCode(...header);
  return Object.freeze({
    name: safeName(source?.name),
    type: source?.type || blob.type || "application/pdf",
    size: blob.size,
    isPdf: signature === "%PDF-",
    signature
  });
}
export class PdfSourceManager {
  constructor(options = {}) {
    this.options = options;
    this.sources = [];
    this.objectUrls = new Set();
  }
  async add(input) {
    const items = Array.isArray(input) ? input : [input];
    const added = [];
    for (const item of items) {
      let source = item;
      if (typeof item === "string") {
        const response = await fetch(item);
        if (!response.ok) fail("PDF_SOURCE_FETCH_FAILED", "The PDF source could not be fetched.");
        const blob = await response.blob();
        source = { name: safeName(item.split("/").pop()), type: blob.type, size: blob.size, 
blob };
      } else if (item instanceof Blob) {
        source = { name: safeName(item.name), type: item.type, size: item.size, blob: item 
};
      }
      const normalized = normalizeArtifact(source, this.sources.length);
      const record = { ...normalized, blob: artifactToBlob(source) };
      if (!record.blob || record.blob.size === 0) {
        fail("PDF_SOURCE_EMPTY", "A PDF source is empty.");
      }
      this.sources.push(record);
      added.push(record);
    }
    return added;
  }
  list() { return [...this.sources]; }
  clear() { this.sources = []; this.revokeAll(); }
  remove(index) { this.sources.splice(index, 1); }
  objectUrl(artifact) {
    const blob = artifactToBlob(artifact);
    if (!blob) fail("PDF_SOURCE_INVALID", "A readable artifact is required.");
    const url = URL.createObjectURL(blob);
    this.objectUrls.add(url);
    return url;
  }
  revoke(url) {
    if (this.objectUrls.delete(url)) URL.revokeObjectURL(url);
  }
  revokeAll() {
    for (const url of this.objectUrls) URL.revokeObjectURL(url);
    this.objectUrls.clear();
  }
  async download(artifact, name) {
    const blob = artifactToBlob(artifact);
    if (!blob) fail("PDF_SOURCE_INVALID", "A readable artifact is required.");
    const fileName = safeName(name || artifact?.name);
    if (typeof globalThis.showSaveFilePicker === "function") {
      const handle = await globalThis.showSaveFilePicker({ suggestedName: fileName });
      const writable = await handle.createWritable();
      try { await writable.write(blob); } finally { await writable.close(); }
      return { name: fileName, bytes: blob.size, saved: true, initiated: true };
    }
    if (typeof document === "undefined") {
      fail("PDF_NATIVE_EXPORT_UNAVAILABLE", "Native export is unavailable.");
    }
    const url = this.objectUrl(blob);
    try {
      const anchor = document.createElement("a");
      anchor.href = url;
      anchor.download = fileName;
      anchor.rel = "noopener";
      document.body.append(anchor);
      anchor.click();
      anchor.remove();
    } finally {
      setTimeout(() => this.revoke(url), 1000);
    }
    return { name: fileName, bytes: blob.size, saved: false, initiated: true };
  }
  dispose() { this.clear(); }
}
export function createPdfSourceStore(options = {}) {
  return new PdfSourceManager(options);
}
