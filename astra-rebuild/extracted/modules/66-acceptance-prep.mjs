/**
 * Wave 3 - File 66
 * Acceptance Preparation.
 * Catalog inspection, deterministic fixtures and
 * readiness checks before full acceptance.
 */
import { IMAGE_CATALOG, getImageTool } from "./55-contract.mjs";
import { inspectEngineReadiness } from "./63-engines.mjs";
export const ACCEPTANCE_PREP_VERSION = "3.3.0";
export class ImageAcceptancePrepError extends Error {
  constructor(code, message, details = {}) {
    super(message); this.name = "ImageAcceptancePrepError";
    this.code = code; this.details = details;
  }
}
function fail(code, message, details) { throw new ImageAcceptancePrepError(code, message, 
details); }
function freeze(value) {
  if (!value || typeof value !== "object") return value;
  for (const child of Object.values(value)) freeze(child);
  return Object.freeze(value);
}
export const EXPECTED_IMAGE_TOOL_COUNT = 88;
export function inspectCatalog(catalog = IMAGE_CATALOG) {
  const ids = catalog.map(tool => tool.id);
  const unique = new Set(ids);
  const duplicates = ids.filter((id, index) => ids.indexOf(id) !== index);
  return freeze({
    version: ACCEPTANCE_PREP_VERSION,
    count: ids.length,
    expected: EXPECTED_IMAGE_TOOL_COUNT,
    unique: unique.size,
    duplicates,
    ready: ids.length === 88 && unique.size === 88 && duplicates.length === 0
  });
}
export function createFixture(toolId) {
  const tool = getImageTool(toolId);
  const width = 64; const height = 48;
  const data = new Uint8ClampedArray(width * height * 4);
  for (let y = 0; y < height; y++) for (let x = 0; x < width; x++) {
    const i = (y * width + x) * 4;
    data[i] = Math.round(x / (width - 1) * 255);
    data[i + 1] = Math.round(y / (height - 1) * 255);
    data[i + 2] = 128; data[i + 3] = 255;
  }
  return freeze({ toolId: tool.id, sources: [{ name: "fixture.png", type: "image/png", 
width, height, data }], options: {} });
}
export async function prepareAcceptance({ catalog = IMAGE_CATALOG, runtime, engines, signal 
} = {}) {
  if (signal?.aborted) fail("IMAGE_ACCEPTANCE_CANCELLED", "Acceptance preparation was cancelled.");
  const catalogReport = inspectCatalog(catalog);
  if (!catalogReport.ready) fail("IMAGE_CATALOG_NOT_READY", "The image catalog is not ready.", { catalog: catalogReport });
  const engineReport = engines ? inspectEngineReadiness(engines) : null;
  const runtimeReport = runtime && typeof runtime.readiness === "function" ? 
runtime.readiness() : null;
  const fixture = createFixture(catalog[0].id);
  return freeze({
    version: ACCEPTANCE_PREP_VERSION,
    ready: catalogReport.ready && (!engineReport || engineReport.ready),
    catalog: catalogReport,
    engines: engineReport,
    runtime: runtimeReport,
    fixture: { toolId: fixture.toolId, sourceCount: fixture.sources.length }
  });
}
