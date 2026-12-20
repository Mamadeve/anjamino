/**
 * Wave 3 - File 64
 * Batch Processing.
 * Bounded-concurrency batch image processing
 * with progress, cancellation and sanitized errors.
 */
import { getImageTool } from "./55-contract.mjs";
export const BATCH_VERSION = "3.3.0";
export const BATCH_LIMITS = Object.freeze({
  maxJobs: 100, maxConcurrency: 8, defaultConcurrency: 2
});
export class ImageBatchError extends Error {
  constructor(code, message, details = {}) {
    super(message); this.name = "ImageBatchError";
    this.code = code; this.details = details;
  }
}
function fail(code, message, details) { throw new ImageBatchError(code, message, details); }
function safeError(error) {
  const code = String(error?.code || "");
  return { code: /^[A-Z][A-Z0-9_]{2,80}$/.test(code) ? code : "IMAGE_BATCH_JOB_FAILED", 
message: "The image batch job failed." };
}
export function createBatch(jobs, options = {}) {
  if (!Array.isArray(jobs) || jobs.length === 0) fail("IMAGE_BATCH_JOBS_REQUIRED", "At least one batch job is required.");
  if (jobs.length > BATCH_LIMITS.maxJobs) fail("IMAGE_BATCH_TOO_LARGE", "The batch exceeds the maximum job count.");
  const execute = options.execute;
  if (typeof execute !== "function") fail("IMAGE_BATCH_EXECUTOR_REQUIRED", "A batch executor is required.");
  const concurrency = Number(options.concurrency ?? BATCH_LIMITS.defaultConcurrency);
  if (!Number.isInteger(concurrency) || concurrency < 1 || concurrency > 
BATCH_LIMITS.maxConcurrency) {
    fail("IMAGE_BATCH_CONCURRENCY_INVALID", "Batch concurrency is invalid.");
  }
  const normalized = jobs.map((job, index) => {
    const tool = getImageTool(job.toolId || job.id);
    return { index, id: String(job.jobId || "job-" + (index + 1)), toolId: tool.id,
      sources: job.sources || [], options: job.options || {} };
  });
  let cancelled = false;
  async function start(context = {}) {
    const signal = context.signal;
    const results = new Array(normalized.length);
    let cursor = 0; let completed = 0;
    const started = performance.now();
    async function worker() {
      while (!cancelled) {
        if (signal?.aborted) fail("IMAGE_BATCH_CANCELLED", "The image batch was cancelled.");
        const current = cursor++; if (current >= normalized.length) return;
        const job = normalized[current]; const jobStarted = performance.now();
        try {
          const result = await execute({ toolId: job.toolId, sources: job.sources, options: 
job.options }, { signal, batchIndex: job.index });
          const artifacts = Array.isArray(result) ? result : result?.artifacts || [];
          if (!artifacts.length) fail("IMAGE_BATCH_EMPTY_RESULT", "A batch job returned no artifacts.");
          results[current] = { index: job.index, id: job.id, toolId: job.toolId, status: 
"succeeded", artifacts, durationMs: Math.max(0, Math.round(performance.now() - jobStarted)) 
};
        } catch (error) {
          if (signal?.aborted) throw error;
          results[current] = { index: job.index, id: job.id, toolId: job.toolId, status: 
"failed", artifacts: [], error: safeError(error), durationMs: Math.max(0, 
Math.round(performance.now() - jobStarted)) };
          if (options.failFast) cancelled = true;
        } finally {
          completed++;
          try { options.onProgress?.({ total: normalized.length, completed, remaining: 
normalized.length - completed, index: job.index, toolId: job.toolId, status: 
results[current]?.status }); } catch { /* observer isolation */ }
        }
      }
    }
    await Promise.all(Array.from({ length: Math.min(concurrency, normalized.length) }, () => 
worker()));
    for (let i = 0; i < results.length; i++) {
      if (!results[i]) results[i] = { index: i, id: normalized[i].id, toolId: 
normalized[i].toolId, status: "skipped", artifacts: [], error: { code: 
"IMAGE_BATCH_SKIPPED", message: "The batch job was skipped." }, durationMs: 0 };
    }
    const succeeded = results.filter(r => r.status === "succeeded");
    return Object.freeze({
      version: BATCH_VERSION, total: normalized.length,
      succeeded: succeeded.length, failed: normalized.length - succeeded.length,
      durationMs: Math.max(0, Math.round(performance.now() - started)),
      results: Object.freeze(results),
      artifacts: Object.freeze(succeeded.flatMap(r => r.artifacts))
    });
  }
  return Object.freeze({ version: BATCH_VERSION, jobs: Object.freeze(normalized), start, 
run: start, cancel() { cancelled = true; } });
}
export async function runBatch(jobs, options = {}, context = {}) {
  return createBatch(jobs, options).start(context);
}
