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
