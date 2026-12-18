# Worker integration plan

Status 2026-12-18: `anjamino-worker-pack1.zip` is being built externally
(Freebuff, Powerful High). Gateway is live at revision 2 with the worker
endpoint; VM runner claim verified against an empty queue. On arrival: run
the acceptance check first (static, executes no pack code), then review,
run its full test suite, then wire it to the gateway queue. Do not trust
its self-reported tests.

```bash
cd ~/workspace/anjamino
python3 worker/accept_pack.py <anjamino-worker-pack1.zip> \
  --extract-to worker-pack1.staging
# only if static acceptance is OK and code review is clean:
python3 worker/accept_pack.py <anjamino-worker-pack1.zip> \
  --extract-to worker-pack1.staging --run-tests
```

The checker verifies zip safety (traversal/symlinks/bomb guards), required
structure, all 26 tool ids, pinned requirements, valid JSON examples, and
red flags (shell=True, os.system, eval/exec, network imports, token-shaped
strings) without printing secret values.

## Flow

1. Gateway (Telegram Serverless) queues a row in `jobs` with `tool_id`,
   `input_id`, `params`, status `queued`.
2. VM worker polls a Serverless endpoint with a shared secret, claims one
   queued job atomically (status `queued` -> `processing`, claim timestamp),
   and receives input metadata: Telegram `file_id`, source message id,
   file name/size/mime, tool id, params.
3. Worker downloads the file once (Bot API for small files, MTProto path
   for large files), writes `job.json`, runs:
   `python -m anjamino_worker run --job job.json --out-dir ./out`
4. Worker reads `result.json`:
   - `ok=true`: upload output file(s) back through the Serverless endpoint
     in chunks (manage/run payload cap ~1 MB) or via MTProto, then mark
     job `done` with the real report (sizes, saved percent).
   - `ok=false`: mark job `failed` with `error_code`; gateway sends the
     Persian `message_fa` to the user. Never send tracebacks.
5. Cleanup: delete local input/output after delivery; expire abandoned
   job directories. Reclaim stale `processing` jobs after a timeout so a
   VM restart never loses a job silently; claims must be idempotent.

## Rules carried from the compression bot

- Download once; reuse the same copy for analysis and processing.
- Progress reports are best-effort and throttled; they never block delivery.
- Honest numbers only: report measured sizes, never fixed-ratio estimates.
- `NO_IMPROVEMENT` is a normal outcome with a plain Persian message and
  no forced options.
- Shared secret lives in locked config, never in code, logs, or memory.
