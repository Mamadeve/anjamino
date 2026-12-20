/**
 * Wave 3 - File 63
 * Image Processing Engines.
 * Image processing and rendering engines using
 * native Canvas and browser APIs.
 */
import { IMAGE_CATALOG, getImageTool } from "./55-contract.mjs";
export const ENGINE_VERSION = "3.3.0";
export class ImageEngineError extends Error {
  constructor(code, message, details = {}) {
    super(message);
    this.name = "ImageEngineError";
    this.code = code;
    this.details = details;
  }
}
function fail(code, message, details) {
  throw new ImageEngineError(code, message, details);
}
function cancelled(signal) {
  if (signal?.aborted) fail("IMAGE_ENGINE_CANCELLED", "The image operation was cancelled.");
}
async function sourceToBitmap(source) {
  if (source?.bitmap) return source.bitmap;
  if (typeof createImageBitmap === "function") {
    const blob = source?.blob instanceof Blob ? source.blob
      : source?.data ? new Blob([source.data], { type: source.type })
      : null;
    if (blob) return createImageBitmap(blob);
  }
  if (source?.data && source.width && source.height) {
    return { width: source.width, height: source.height, data: source.data };
  }
  fail("IMAGE_SOURCE_INVALID", "A readable image source is required.");
}
function makeCanvas(width, height) {
  if (typeof document !== "undefined") {
    const canvas = document.createElement("canvas");
    canvas.width = width; canvas.height = height;
    return canvas;
  }
  if (typeof OffscreenCanvas !== "undefined") {
    return new OffscreenCanvas(width, height);
  }
  fail("IMAGE_CANVAS_REQUIRED", "A canvas implementation is required.");
}
async function canvasToArtifact(canvas, tool, options = {}) {
  const type = options.outputType || tool.outputType || "image/png";
  const quality = Number(options.quality ?? 0.92);
  let blob;
  if (typeof canvas.convertToBlob === "function") {
    blob = await canvas.convertToBlob({ type, quality });
  } else {
    blob = await new Promise((resolve, reject) => {
      canvas.toBlob(result => result ? resolve(result) : reject(new Error("Encoding failed.")), type, quality);
    });
  }
  const extension = type === "image/jpeg" ? "jpg" : type.split("/").pop();
  return {
    name: (options.outputName || tool.id) + "." + extension,
    type, size: blob.size, blob,
    width: canvas.width, height: canvas.height
  };
}
function applyPixelOperation(imageData, toolId, options) {
  const data = imageData.data;
  const amount = Number(options.amount ?? 1);
  for (let i = 0; i < data.length; i += 4) {
    const r = data[i], g = data[i + 1], b = data[i + 2];
    if (toolId.includes("grayscale") || toolId.includes("mono")) {
      const value = Math.round(0.2126 * r + 0.7152 * g + 0.0722 * b);
      data[i] = data[i + 1] = data[i + 2] = value;
    } else if (toolId.includes("invert") || toolId.includes("negative")) {
      data[i] = 255 - r; data[i + 1] = 255 - g; data[i + 2] = 255 - b;
    } else if (toolId.includes("sepia")) {
      data[i] = Math.min(255, r * 0.393 + g * 0.769 + b * 0.189);
      data[i + 1] = Math.min(255, r * 0.349 + g * 0.686 + b * 0.168);
      data[i + 2] = Math.min(255, r * 0.272 + g * 0.534 + b * 0.131);
    } else if (toolId.includes("brightness")) {
      const delta = Number(options.brightness ?? 20) * amount;
      data[i] = r + delta; data[i + 1] = g + delta; data[i + 2] = b + delta;
    } else if (toolId.includes("contrast")) {
      const factor = Number(options.contrast ?? 1.15);
      data[i] = (r - 128) * factor + 128;
      data[i + 1] = (g - 128) * factor + 128;
      data[i + 2] = (b - 128) * factor + 128;
    } else if (toolId.includes("threshold")) {
      const value = (r + g + b) / 3 >= Number(options.threshold ?? 128) ? 255 : 0;
      data[i] = data[i + 1] = data[i + 2] = value;
    }
  }
  return imageData;
}
async function processImage(tool, sources, options, signal) {
  cancelled(signal);
  if (!Array.isArray(sources) || sources.length === 0) {
    fail("IMAGE_SOURCES_REQUIRED", "At least one image source is required.");
  }
  const bitmap = await sourceToBitmap(sources[0]);
  const sourceWidth = bitmap.width; const sourceHeight = bitmap.height;
  let width = Number(options.width ?? sourceWidth);
  let height = Number(options.height ?? sourceHeight);
  if (tool.id.includes("resize") && options.scale) {
    width = Math.round(sourceWidth * Number(options.scale));
    height = Math.round(sourceHeight * Number(options.scale));
  }
  if (tool.id.includes("crop")) {
    width = Number(options.cropWidth ?? options.width ?? sourceWidth);
    height = Number(options.cropHeight ?? options.height ?? sourceHeight);
  }
  width = Math.max(1, Math.round(width));
  height = Math.max(1, Math.round(height));
  const canvas = makeCanvas(width, height);
  const context = canvas.getContext("2d", { willReadFrequently: true });
  if (!context) fail("IMAGE_CANVAS_CONTEXT_REQUIRED", "A 2D canvas context is required.");
  context.save();
  if (tool.id.includes("flip-horizontal")) { context.translate(width, 0); context.scale(-1, 
1); }
  if (tool.id.includes("flip-vertical")) { context.translate(0, height); context.scale(1, 
-1); }
  if (tool.id.includes("rotate")) {
    context.translate(width / 2, height / 2);
    context.rotate(Number(options.angle ?? 90) * Math.PI / 180);
    context.translate(-width / 2, -height / 2);
  }
  context.filter = options.filter || "none";
  const cropX = Number(options.cropX ?? options.x ?? 0);
  const cropY = Number(options.cropY ?? options.y ?? 0);
  if (bitmap.data && typeof ImageData !== "undefined") {
    const imageData = new ImageData(new Uint8ClampedArray(bitmap.data), sourceWidth, 
sourceHeight);
    const sourceCanvas = makeCanvas(sourceWidth, sourceHeight);
    sourceCanvas.getContext("2d").putImageData(imageData, 0, 0);
    context.drawImage(sourceCanvas, cropX, cropY, width, height, 0, 0, width, height);
  } else {
    context.drawImage(bitmap, cropX, cropY, width, height, 0, 0, width, height);
  }
  context.restore();
  cancelled(signal);
  const imageData = context.getImageData(0, 0, width, height);
  applyPixelOperation(imageData, tool.id, options);
  context.putImageData(imageData, 0, 0);
  if (tool.id.includes("watermark") || options.watermark) {
    const watermark = options.watermark || {};
    context.save();
    context.globalAlpha = Number(watermark.opacity ?? 0.3);
    context.fillStyle = watermark.color || "#b91c1c";
    context.font = "700 " + Number(watermark.fontSize ?? 32) + "px Vazirmatn, Tahoma, sans-serif";
    context.textAlign = "center";
    context.textBaseline = "middle";
    context.direction = watermark.resolvedDirection === "rtl" ? "rtl" : "ltr";
    context.translate(width / 2, height / 2);
    context.rotate(-Number(watermark.rotation ?? 45) * Math.PI / 180);
    context.fillText(String(watermark.text || "محرمانه"), 0 ,0);
    context.restore();
  }
  const artifact = await canvasToArtifact(canvas, tool, options);
  if (bitmap && typeof bitmap.close === "function") bitmap.close();
  return [artifact];
}
export function createImageEngines(configuration = {}) {
  const engines = {};
  for (const tool of IMAGE_CATALOG) {
    engines[tool.id] = request => processImage(
      getImageTool(tool.id),
      request.sources,
      { ...configuration.defaults, ...(request.options || {}) },
      request.signal
    );
  }
  for (const [toolId, handler] of Object.entries(configuration.overrides || {})) {
    getImageTool(toolId);
    if (typeof handler !== "function") fail("IMAGE_ENGINE_INVALID", "An engine override must be a function.", { toolId });
    engines[toolId] = handler;
  }
  return Object.freeze(engines);
}
export function inspectEngineReadiness(engines = {}) {
  const missing = IMAGE_CATALOG.map(tool => tool.id)
    .filter(id => typeof engines[id] !== "function");
  return Object.freeze({
    version: ENGINE_VERSION,
    expected: IMAGE_CATALOG.length,
    registered: IMAGE_CATALOG.length - missing.length,
    missing,
    ready: missing.length === 0
  });
}
