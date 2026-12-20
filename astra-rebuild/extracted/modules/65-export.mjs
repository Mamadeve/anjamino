/**
 * Wave 3 - File 65
 * Export and Download Consumer.
 * Native save, browser download, ZIP and
 * directory export for image artifacts.
 */
export const EXPORT_VERSION = "3.3.0";
export class ImageExportError extends Error {
  constructor(code, message, details = {}) {
    super(message); this.name = "ImageExportError";
    this.code = code; this.details = details;
  }
}
function fail(code, message, details) { throw new ImageExportError(code, message, details); 
}
function cancelled(signal) { if (signal?.aborted) fail("IMAGE_EXPORT_CANCELLED", "The image export was cancelled."); }
function safeName(value, fallback = "image.png") {
  const name = String(value || fallback).replace(/[\\/:*?"<>|\u0000-\u001f]/g, "-").trim();
  return name || fallback;
}
function artifactBlob(artifact) {
  if (artifact instanceof Blob) return artifact;
  if (artifact?.blob instanceof Blob) return artifact.blob;
  if (artifact?.data) return new Blob([artifact.data], { type: artifact.type || "image/png" 
});
  if (artifact?.text != null) return new Blob([String(artifact.text)], { type: artifact.type 
|| "text/plain" });
  return null;
}
function uniqueNames(artifacts) {
  const used = new Map();
  return artifacts.map((artifact, index) => {
    const original = safeName(artifact?.name, "image-" + (index + 1) + ".png");
    const count = used.get(original) || 0; used.set(original, count + 1);
    if (count === 0) return original;
    const dot = original.lastIndexOf(".");
    return dot > 0 ? original.slice(0, dot) + "-" + (count + 1) + original.slice(dot) : 
original + "-" + (count + 1);
  });
}
async function prepare(artifacts, signal) {
  cancelled(signal);
  if (!Array.isArray(artifacts) || artifacts.length === 0) 
fail("IMAGE_EXPORT_ARTIFACTS_REQUIRED", "At least one artifact is required.");
  const names = uniqueNames(artifacts); const prepared = [];
  for (let i = 0; i < artifacts.length; i++) {
    cancelled(signal);
    const blob = artifactBlob(artifacts[i]);
    if (!blob || blob.size === 0) fail("IMAGE_EXPORT_EMPTY_ARTIFACT", "An export artifact is empty.", { index: i });
    prepared.push({ name: names[i], type: artifacts[i]?.type || blob.type, size: blob.size, 
blob });
  }
  return prepared;
}
const CRC_TABLE = (() => {
  const table = new Uint32Array(256);
  for (let i = 0; i < 256; i++) { let v = i; for (let b = 0; b < 8; b++) v = v & 1 ? 
0xedb88320 ^ (v >>> 1) : v >>> 1; table[i] = v >>> 0; }
  return table;
})();
function crc32(bytes) { let v = 0xffffffff; for (const byte of bytes) v = CRC_TABLE[(v ^ 
byte) & 0xff] ^ (v >>> 8); return (v ^ 0xffffffff) >>> 0; }
async function createZip(prepared, signal) {
  const encoder = new TextEncoder(); const chunks = []; const central = []; let offset = 0;
  const push = bytes => { chunks.push(bytes); offset += bytes.length; };
  for (const item of prepared) {
    cancelled(signal);
    const nameBytes = encoder.encode(item.name);
    const data = new Uint8Array(await item.blob.arrayBuffer());
    const crc = crc32(data); const localOffset = offset;
    const local = new DataView(new ArrayBuffer(30));
    local.setUint32(0, 0x04034b50, true); local.setUint16(4, 20, true);
    local.setUint16(6, 0x0800, true); local.setUint32(14, crc, true);
    local.setUint32(18, data.length, true); local.setUint32(22, data.length, true);
    local.setUint16(26, nameBytes.length, true);
    push(new Uint8Array(local.buffer)); push(nameBytes); push(data);
    const dir = new DataView(new ArrayBuffer(46));
    dir.setUint32(0, 0x02014b50, true); dir.setUint16(4, 20, true); dir.setUint16(6, 20, 
true);
    dir.setUint16(8, 0x0800, true); dir.setUint32(16, crc, true);
    dir.setUint32(20, data.length, true); dir.setUint32(24, data.length, true);
    dir.setUint16(28, nameBytes.length, true); dir.setUint32(42, localOffset, true);
    central.push({ header: new Uint8Array(dir.buffer), nameBytes });
  }
  const centralOffset = offset;
  for (const entry of central) { push(entry.header); push(entry.nameBytes); }
  const end = new DataView(new ArrayBuffer(22));
  end.setUint32(0, 0x06054b50, true); end.setUint16(8, prepared.length, true);
  end.setUint16(10, prepared.length, true); end.setUint32(12, offset - centralOffset, true);
  end.setUint32(16, centralOffset, true); push(new Uint8Array(end.buffer));
  return new Blob(chunks, { type: "application/zip" });
}
function downloadBlob(blob, name) {
  if (typeof document === "undefined") fail("IMAGE_NATIVE_EXPORT_UNAVAILABLE", "Native export is unavailable.");
  const url = URL.createObjectURL(blob);
  try {
    const anchor = document.createElement("a");
    anchor.href = url; anchor.download = name; anchor.rel = "noopener";
    document.body.append(anchor); anchor.click(); anchor.remove();
  } finally { setTimeout(() => URL.revokeObjectURL(url), 1000); }
  return { name, bytes: blob.size, initiated: true, saved: false };
}
export function createExportConsumer(defaultOptions = {}) {
  async function exportArtifacts(artifacts, options = {}, signal) {
    const mode = String(options.mode || defaultOptions.mode || "native");
    const prepared = await prepare(artifacts, signal);
    if (mode === "zip") {
      const zip = await createZip(prepared, signal);
      const zipName = safeName(options.zipName || "wave3-images.zip", "wave3-images.zip");
      if (options.download !== false) downloadBlob(zip, zipName);
      return Object.freeze({ version: EXPORT_VERSION, mode, artifact: { name: zipName, type: 
"application/zip", size: zip.size, blob: zip }, files: prepared.map(i => ({ name: i.name, 
bytes: i.size, initiated: true, saved: false })) });
    }
    if (mode === "directory") {
      let directory = options.directoryHandle;
      if (!directory) {
        if (typeof globalThis.showDirectoryPicker !== "function") 
fail("IMAGE_DIRECTORY_EXPORT_UNAVAILABLE", "Directory export is unavailable.");
        directory = await globalThis.showDirectoryPicker({ mode: "readwrite" });
      }
      const files = [];
      for (const item of prepared) {
        cancelled(signal);
        const handle = await directory.getFileHandle(item.name, { create: true });
        const writable = await handle.createWritable();
        try { await writable.write(item.blob); } finally { await writable.close(); }
        files.push({ name: item.name, bytes: item.size, initiated: true, saved: true });
      }
      return Object.freeze({ version: EXPORT_VERSION, mode, files });
    }
    const files = [];
    for (const item of prepared) {
      cancelled(signal);
      if (mode === "native" && typeof globalThis.showSaveFilePicker === "function") {
        try {
          const handle = await globalThis.showSaveFilePicker({ suggestedName: item.name });
          const writable = await handle.createWritable();
          try { await writable.write(item.blob); } finally { await writable.close(); }
          files.push({ name: item.name, bytes: item.size, initiated: true, saved: true });
          continue;
        } catch (error) {
          if (error?.name === "AbortError") fail("IMAGE_EXPORT_CANCELLED", "The image export was cancelled.");
        }
      }
      files.push(downloadBlob(item.blob, item.name));
    }
    return Object.freeze({ version: EXPORT_VERSION, mode, files });
  }
  return Object.freeze({ version: EXPORT_VERSION, export: exportArtifacts, prepare });
}
