/**
 * Wave 4 - File 86
 * Public PDF catalog application API.
 */
export {
  PDF_TOOL_CATALOG,
  CATALOG_COUNT,
  PDF_CATEGORIES,
  PDF_ROUTE_REQUIREMENTS,
  DEFAULT_WATERMARK_OPTIONS,
  normalizeWatermarkOptions,
  getTool
} from "./71-contract.mjs";
export {
  createPdfPipeline,
  PdfPipelineError
} from "./72-pipeline.mjs";
export {
  createPdfSourceStore,
  inspectPdfSource,
  artifactToBlob,
  PdfSourceError
} from "./73-sources.mjs";
export {
  createPdfView,
  PdfViewError
} from "./74-view.mjs";
export {
  createPdfController,
  PdfControllerError
} from "./75-controller.mjs";
export {
  createPdfRuntime,
  PdfRuntimeError
} from "./76-runtime.mjs";
export {
  installPdfStyles,
  bindPdfTheme,
  PdfStyleError
} from "./77-styles.mjs";
export {
  createPdfPreview,
  watermarkAppliesToPage,
  watermarkDisplayText,
  prepareWatermarkFont,
  PdfPreviewError
} from "./78-preview.mjs";
export {
  createPdfEngines,
  PdfEngineError
} from "./79-engines.mjs";
export {
  runPdfBatch,
  createBatchToolHandler,
  PdfBatchError
} from "./80-batch.mjs";
export {
  preparePdfExport,
  exportPdfArtifacts,
  createExportService,
  artifactSha256,
  PdfExportError
} from "./81-export.mjs";
export {
  EXPECTED_PDF_TOOL_IDS,
  inspectPdfCatalog,
  inspectEngineReadiness,
  verifyPageSelection,
  verifyPersianWatermark,
  createPdfFixture,
  verifyPdfArtifact,
  preparePdfAcceptance,
  PdfAcceptancePrepError
} from "./82-acceptance-prep.mjs";
export {
  INTEGRATION_VERSION,
  PDF_APPLICATION_DEFAULTS,
  PERSIAN_WATERMARK_PRESET,
  PdfIntegrationError,
  PdfApplication,
  createPdfApplication,
  createHeadlessPdfApplication
} from "./83-integration.mjs";
export {
  ACCEPTANCE_VERSION,
  PDF_ACCEPTANCE_IDS,
  PDF_MANUAL_REVIEW_IDS,
  PDF_INDEPENDENT_CHECK_IDS,
  pdfAcceptanceMatrix,
  createPdfAcceptanceFixtures,
  verifyAcceptanceArtifacts,
  verifyProcessedPersianWatermark,
  runPdfAcceptance,
  assertPdfAcceptanceEvidence,
  pdfAcceptanceSummary,
  pdfAcceptanceBlob
} from "./84-acceptance.mjs";
export {
  RELEASE_VERSION,
  PDF_RELEASE_REQUIREMENTS,
  PdfReleaseError,
  createPdfReleaseManifest,
  assertPdfRelease,
  pdfReleaseSummary,
  pdfReleaseBlob
} from "./85-release.mjs";
export const PDF_CATALOG_VERSION = "4.4.0";
export const PDF_CATALOG_MODULES = Object.freeze([
  "71-contract.mjs",
  "72-pipeline.mjs",
  "73-sources.mjs",
  "74-view.mjs",
  "75-controller.mjs",
  "76-runtime.mjs",
  "77-styles.mjs",
  "78-preview.mjs",
  "79-engines.mjs",
  "80-batch.mjs",
  "81-export.mjs",
  "82-acceptance-prep.mjs",
  "83-integration.mjs",
  "84-acceptance.mjs",
  "85-release.mjs",
  "86-index.mjs"
]);
export const PDF_CATALOG_FEATURES = Object.freeze({
  toolCount: 63,
  persianWatermark: true,
  nativeExport: true,
  botRoute: true,
  encryption: true,
  office: true,
  batch: true,
  acceptance: true,
  releaseGate: true
});
