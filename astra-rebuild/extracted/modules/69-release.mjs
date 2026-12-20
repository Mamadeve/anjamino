/**
 * Wave 3 - File 69
 * Release Gate.
 * Production authorization requires complete
 * 88-tool acceptance evidence and review references.
 */
import {
  ACCEPTANCE_VERSION,
  IMAGE_ACCEPTANCE_IDS,
  assertAcceptanceEvidence
} from "./68-acceptance.mjs";
export const RELEASE_VERSION = "3.4.0";
export class ImageReleaseError extends Error {
  constructor(code, message, details = {}) {
    super(message);
    this.name = "ImageReleaseError";
    this.code = code;
    this.details = details;
  }
}
function fail(code, message, details) {
  throw new ImageReleaseError(code, message, details);
}
function freeze(value) {
  if (!value || typeof value !== "object") return value;
  for (const child of Object.values(value)) freeze(child);
  return Object.freeze(value);
}
function safeReference(value, code) {
  const reference = String(value || "").trim();
  if (!/^[A-Za-z0-9_.:/-]{1,160}$/.test(reference)) {
    fail(code, "A valid review reference is required.");
  }
  return reference;
}
export function createRelease(options = {}) {
  if (!options.report) {
    fail("RELEASE_ACCEPTANCE_REQUIRED", "An acceptance report is required.");
  }
  const evidence = assertAcceptanceEvidence(options.report);
  const independentReference = safeReference(
    options.independentReference,
    "INDEPENDENT_REVIEW_REFERENCE_REQUIRED"
  );
  const manualReviewReference = safeReference(
    options.manualReviewReference,
    "MANUAL_REVIEW_REFERENCE_REQUIRED"
  );
  return freeze({
    releaseVersion: RELEASE_VERSION,
    acceptanceVersion: ACCEPTANCE_VERSION,
    catalogCount: 88,
    total: 88,
    passed: evidence.passed,
    failed: evidence.failed,
    acceptanceIds: IMAGE_ACCEPTANCE_IDS,
    independentReference,
    manualReviewReference,
    productionAuthorized: true
  });
}
export function assertRelease(manifest) {
  if (!manifest || manifest.releaseVersion !== RELEASE_VERSION ||
      manifest.acceptanceVersion !== ACCEPTANCE_VERSION ||
      manifest.catalogCount !== 88 || manifest.passed !== 88 ||
      manifest.failed !== 0 || manifest.productionAuthorized !== true ||
      !Array.isArray(manifest.acceptanceIds) ||
      manifest.acceptanceIds.length !== 88 ||
      !manifest.independentReference || !manifest.manualReviewReference) {
    fail("IMAGE_RELEASE_NOT_AUTHORIZED", "The image release is not authorized.");
  }
  const same = manifest.acceptanceIds.every(
    (id, index) => id === IMAGE_ACCEPTANCE_IDS[index]
  );
  if (!same) fail("IMAGE_RELEASE_REGISTER_MISMATCH", "The release register does not match acceptance.");
  return true;
}
