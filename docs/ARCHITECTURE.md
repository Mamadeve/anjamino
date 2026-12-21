# Architecture — Anjamino v1.0.0-beta.1
See HANDOFF-AGENT.md §3–6 for diagram, code map, flows, schema.
Principles: reusable engines not 552 buttons; platform-independent core;
heavy work in VM worker, visual work on-phone in Mini App; shared catalog
manifest maps bot buttons ↔ Mini App tools so either side can change
independently; temporary per-job storage deleted after delivery/cancel/failure;
natural language selects registered tools with validated params only.
Components: tgcloud gateway (Serverless JS), VM worker (Python runner +
worker-pack1 engines, ffmpeg), MTProto large-file path (≤2GB), Mini App
(static vanilla JS, Cloudflare Pages, _worker.js bridge proxy), core library.
