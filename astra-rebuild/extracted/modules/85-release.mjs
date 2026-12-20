/**
 * Wave 4 - File 85
 * PDF production release gate.
 */
import {
  ACCEPTANCE_VERSION,
  PDF_ACCEPTANCE_IDS,
  PDF_INDEPENDENT_CHECK_IDS,
  PDF_MANUAL_REVIEW_IDS,
  assertPdfAcceptanceEvidence
} from "./84-acceptance.mjs";
export const RELEASE_VERSION = "4.4.0";
export const PDF_RELEASE_REQUIREMENTS = Object.freeze({
  acceptanceVersion: ACCEPTANCE_VERSION,
  catalogCount: 63,
  passed: 63,
  failed: 0,
  manualReviewIds: PDF_MANUAL_REVIEW_IDS,
  independentCheckIds: PDF_INDEPENDENT_CHECK_IDS,
  requireIndependentReference: true,
  requireManualReviewReference: true,
  requireAcceptanceEvidence: true
});
export class PdfReleaseError extends Error {
  constructor(code, message, details = {}) {
    super(message);
    this.name = "PdfReleaseError";
    this.code = code;
    this.details = details;
  }
}
function fail(code, message, details) {
  throw new PdfReleaseError(code, message, details);
}
function freeze(value) {
  if (!value || typeof value !== "object") return value;
  for (const child of Object.values(value)) {
    freeze(child);
  }
  return Object.freeze(value);
}
function evidenceOptions(options) {
  return {
    requireReferences: true,
    independentReference: options.independentReference,
    manualReviewReference: options.manualReviewReference
  };
}
function validateSummary(summary, evidence) {
  if (
    !summary ||
    typeof summary !== "object" ||
    summary.version !== evidence.version ||
    summary.catalogCount !== 63 ||
    summary.passed !== 63 ||
    summary.failed !== 0
  ) {
    fail(
      "RELEASE_SUMMARY_INVALID",
      "The supplied release summary does not match acceptance.",
      { summary }
    );
  }
}
function validateReleaseInputs(options) {
  if (
    !options ||
    typeof options !== "object" ||
    Array.isArray(options)
  ) {
    fail(
      "RELEASE_OPTIONS_REQUIRED",
      "Release options are required."
    );
  }
  if (options.acceptanceVersion != null &&
      options.acceptanceVersion !== ACCEPTANCE_VERSION) {
    fail(
      "RELEASE_VERSION_MISMATCH",
      "The release acceptance version is incompatible.",
      {
        expected: ACCEPTANCE_VERSION,
        actual: options.acceptanceVersion
      }
    );
  }
  if (options.report == null) {
    fail(
      "RELEASE_ACCEPTANCE_REQUIRED",
      "A PDF acceptance report is required."
    );
  }
}
export function createPdfReleaseManifest(options = {}) {
  validateReleaseInputs(options);
  const evidence = assertPdfAcceptanceEvidence(
    options.report,
    evidenceOptions(options)
  );
  if (options.summary != null) {
    validateSummary(options.summary, evidence);
  }
  return freeze({
    releaseVersion: RELEASE_VERSION,
    acceptanceVersion: evidence.version,
    catalogCount: 63,
    total: 63,
    passed: evidence.passed,
    failed: evidence.failed,
    acceptanceIds: PDF_ACCEPTANCE_IDS,
    manualReviewIds: PDF_MANUAL_REVIEW_IDS,
    independentCheckIds: PDF_INDEPENDENT_CHECK_IDS,
    independentReference: evidence.independentReference,
    manualReviewReference: evidence.manualReviewReference,
    requirements: PDF_RELEASE_REQUIREMENTS,
    productionAuthorized: true
  });
}
export function assertPdfRelease(manifest) {
  if (
    !manifest ||
    typeof manifest !== "object" ||
    manifest.releaseVersion !== RELEASE_VERSION ||
    manifest.acceptanceVersion !== ACCEPTANCE_VERSION ||
    manifest.catalogCount !== 63 ||
    manifest.total !== 63 ||
    manifest.passed !== 63 ||
    manifest.failed !== 0 ||
    manifest.productionAuthorized !== true ||
    !Array.isArray(manifest.acceptanceIds) ||
    manifest.acceptanceIds.length !== 63 ||
    !Array.isArray(manifest.manualReviewIds) ||
    manifest.manualReviewIds.length !==
      PDF_MANUAL_REVIEW_IDS.length ||
    !Array.isArray(manifest.independentCheckIds) ||
    manifest.independentCheckIds.length !==
      PDF_INDEPENDENT_CHECK_IDS.length ||
    typeof manifest.independentReference !== "string" ||
    manifest.independentReference.length === 0 ||
    typeof manifest.manualReviewReference !== "string" ||
    manifest.manualReviewReference.length === 0
  ) {
    fail(
      "PDF_RELEASE_NOT_AUTHORIZED",
      "The PDF release manifest is incomplete or unauthorized."
    );
  }
  const same = (left, right) =>
    left.length === right.length &&
    left.every((value, index) => value === right[index]);
  if (
    !same(manifest.acceptanceIds, PDF_ACCEPTANCE_IDS) ||
    !same(manifest.manualReviewIds, PDF_MANUAL_REVIEW_IDS) ||
    !same(
      manifest.independentCheckIds,
      PDF_INDEPENDENT_CHECK_IDS
    )
  ) {
    fail(
      "PDF_RELEASE_REGISTER_MISMATCH",
      "The PDF release registers do not match acceptance."
    );
  }
  return true;
}
export function pdfReleaseSummary(manifest) {
  assertPdfRelease(manifest);
  return freeze({
    releaseVersion: manifest.releaseVersion,
    acceptanceVersion: manifest.acceptanceVersion,
    catalogCount: manifest.catalogCount,
    total: manifest.total,
    passed: manifest.passed,
    failed: manifest.failed,
    manualReviewPending: manifest.manualReviewIds.length,
    independentCheckPending:
      manifest.independentCheckIds.length,
    productionAuthorized: true
  });
}
export function pdfReleaseBlob(manifest) {
  assertPdfRelease(manifest);
  return new Blob([
    JSON.stringify(manifest, null, 2),
    "\n"
  ], {
    type: "application/json;charset=utf-8"
  });
}
