import { api, db, EndpointError, InputFile } from 'sdk';
import { and, desc, eq, inArray, or } from 'sdk/db';
import { favorites, inputs, jobs, users } from '../schema.js';
import { CATALOG_BY_ID, catalogIdForBotTool } from '../lib/catalog.js';
import {
  createHandoff, deleteSetting, getSetting, HANDOFF_TTL_SECONDS,
  resolveHandoff, setSetting,
} from '../lib/handoff.js';
import { INSTANT_BY_ID, runInstant } from '../lib/instant.js';
import { CHANNEL_URL, isMember } from '../lib/membership.js';
import {
  botToolTitle, catalogTitle, faError, getOwnedInput, isCompatible,
  isPlaceholderResult, kindFromFile, openCatalogTool, sendContinuePanel,
  sendInputPanel, sendTextResult,
} from '../lib/panel.js';
import { recentTools, rememberTool, getPref } from '../lib/prefs.js';
import { runTextTool, TEXT_TOOL_IDS } from '../lib/tools.js';
import { esc, jobCard, keyboard, PARAM_OPTIONS, sendCard } from '../lib/ui.js';

// Mini App <-> bot bridge. Called as Telegram.WebApp.Serverless.call(
// 'bridge', { action, ... }) with platform-verified ctx.initData; the
// caller is always ctx.initData.user, never an id from the body.
// Membership in the channel is required for every action, same as the bot.
//
// Limits: handoff download and Mini App upload are capped at 20 MB and
// move in base64 chunks of at most 768 KB decoded. Handoff tokens are
// user-bound and expire after 24 hours (lib/handoff.js).

const CHUNK = 768 * 1024;
const MAX_BYTES = 20 * 1024 * 1024;
const UPLOAD_TTL_SECONDS = 60 * 60;
const nowSec = () => Math.floor(Date.now() / 1000);

const B64 = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/';
const B64REV = Object.fromEntries([...B64].map((c, i) => [c, i]));
function bytesToB64(bytes) {
  let out = '';
  for (let i = 0; i < bytes.length; i += 3) {
    const a = bytes[i], b = bytes[i + 1], c = bytes[i + 2];
    out += B64[a >> 2] + B64[((a & 3) << 4) | ((b ?? 0) >> 4)];
    out += b === undefined ? '=' : B64[((b & 15) << 2) | ((c ?? 0) >> 6)];
    out += c === undefined ? '=' : B64[c & 63];
  }
  return out;
}
function b64ToBytes(b64) {
  const clean = String(b64 || '').replace(/\s/g, '').replace(/=+$/, '');
  if (!clean || clean.length % 4 === 1 || /[^A-Za-z0-9+/]/.test(clean)) {
    throw new EndpointError('داده فایل خراب رسیده رفیق؛ دوباره بفرست.', { code: 'BAD_BASE64' });
  }
  const bytes = new Uint8Array((clean.length * 3) >> 2);
  let pos = 0, buf = 0, bits = 0;
  for (const ch of clean) {
    buf = (buf << 6) | B64REV[ch]; bits += 6;
    if (bits >= 8) { bits -= 8; bytes[pos++] = (buf >> bits) & 0xff; }
  }
  return bytes.subarray(0, pos);
}

const fail = (message, code) => { throw new EndpointError(message, { code }); };

function catalogEntry(input) {
  const id = String(input?.tool || input?.catalog_id || input?.catalogId || input?.id || '');
  return CATALOG_BY_ID[id] || null;
}

function publicInput(row, handoff = '') {
  if (!row) return null;
  return {
    id: row.id, kind: row.kind,
    file_name: row.file_name || null, file_size: row.file_size || null,
    mime_type: row.mime_type || null,
    has_file: !!row.file_id, has_text: row.text_value != null,
    created_at: row.created_at || null,
    ...(handoff ? { handoff } : {}),
  };
}

async function ensureUser(user) {
  const existing = await db.select().from(users)
    .where(eq(users.telegram_id, user.id)).get().catch(() => null);
  if (!existing) {
    await db.insert(users).values({
      telegram_id: user.id, username: user.username || null,
      first_name: user.first_name || null, language: user.language_code || 'fa',
    }).run().catch(() => {});
  }
}

async function requireHandoffInput(input, userId) {
  const spec = await resolveHandoff(input?.token || input?.handoff, userId);
  if (!spec) {
    fail('این فایل دیگه در دسترس نیست رفیق؛ لینکش گذشته یا مال تو نیست. دوباره به ربات بفرستش.', 'HANDOFF_EXPIRED');
  }
  const row = await getOwnedInput(userId, spec.input);
  if (!row) fail('فایل قبلی رو پیدا نکردم رفیق؛ دوباره به ربات بفرستش.', 'INPUT_NOT_FOUND');
  return { spec, row };
}

function cleanParams(raw) {
  if (raw == null) return {};
  if (typeof raw !== 'object' || Array.isArray(raw)) fail('پارامترها درست نیستن رفیق.', 'BAD_PARAMS');
  const json = JSON.stringify(raw);
  if (json.length > 8000) fail('پارامترها خیلی بزرگن رفیق.', 'BAD_PARAMS');
  return JSON.parse(json);
}

const TWO_FILE = new Set([
  'image.combine', 'image.compare', 'pdf.compare', 'pdf.interleave',
  'pdf.merge', 'audio.join', 'file.compare',
]);
// Worker tools that need one extra typed value when params do not carry it.
function missingParam(botTool, params) {
  const has = (...keys) => keys.some((k) => params[k] != null && String(params[k]).length);
  if (botTool === 'image.meme_caption' && !has('top', 'text')) return 'top';
  if (['pdf.header_footer', 'pdf.redact', 'pdf.watermark_text', 'pdf.sign',
       'pdf.watermark_remove'].includes(botTool) && !has('text', 'header', 'footer')) return 'text';
  if (botTool === 'pdf.bates' && params.prefix == null) return 'prefix';
  if (botTool === 'pdf.encrypt' && !has('user_password', 'password')) return 'user_password';
  if (botTool === 'pdf.decrypt' && !has('password')) return 'password';
  if (botTool === 'pdf.change_password' && !(has('old_password') && has('new_password'))) return 'passwords';
  if (botTool === 'pdf.organize'
      && ['extract', 'delete', 'duplicate', 'reorder'].includes(params.mode)
      && !has('pages')) return 'pages';
  if (botTool === 'data.transform' && ['filter', 'split_column'].includes(params.mode)
      && !has('value')) return 'value';
  if (botTool === 'file.batch_rename_zip' && !has('pattern')) return 'pattern';
  return '';
}

const ACTIVE_JOB_STATUSES = ['queued', 'processing', 'uploading'];

// Work moved to the Mini App (phone): close the bot side. Cancel any
// still-active bot job for this input so the worker cannot also run it,
// delete its progress card (and the panel that carried the handoff
// button), then leave exactly one short notice. Idempotent per token:
// the popup action and the final download chunk may both call this.
async function closeBotProgressForMiniApp(userId, spec, row) {
  const markerKey = `miniapp_notice:${spec.token}`;
  let marker = null;
  try { marker = JSON.parse(await getSetting(markerKey) || 'null'); } catch {}
  if (marker?.notice_message_id) {
    return { already: true, notice_sent: true,
      notice_message_id: marker.notice_message_id,
      closed_jobs: marker.closed_jobs || [],
      deleted_messages: marker.deleted_messages || 0 };
  }
  // A pending marker from a concurrent/final-chunk call must not swallow
  // the notice forever: only a fresh claim (<8s) defers; stale/failed
  // claims fall through and retry the send below.
  if (marker?.pending && nowSec() - Number(marker.at || 0) < 8) {
    return { already: true, notice_sent: false, pending: true,
      closed_jobs: [], deleted_messages: 0 };
  }
  await setSetting(markerKey, JSON.stringify({ at: nowSec(), pending: true }));
  const match = spec.job
    ? eq(jobs.id, Number(spec.job))
    : or(eq(jobs.input_id, row.id), eq(jobs.input2_id, row.id));
  const active = await db.select().from(jobs).where(and(
    eq(jobs.owner_telegram_id, userId),
    inArray(jobs.status, ACTIVE_JOB_STATUSES), match,
  )).all().catch(() => []);
  const closedJobs = [];
  const toDelete = new Map();
  const queueDelete = (chatId, messageId) => {
    if (chatId && messageId) toDelete.set(`${chatId}:${messageId}`, [chatId, messageId]);
  };
  for (const job of active) {
    await db.update(jobs).set({
      status: 'cancelled', error: 'miniapp', updated_at: nowSec(),
    }).where(eq(jobs.id, job.id)).run().catch(() => {});
    closedJobs.push(job.id);
    queueDelete(job.chat_id, job.status_message_id);
  }
  queueDelete(spec.chat_id || userId, spec.panel_message_id);
  const entry = CATALOG_BY_ID[spec.catalog] || null;
  const title = entry ? catalogTitle(entry)
    : (spec.tool ? botToolTitle(spec.tool) : '');
  // Send the notice FIRST and only mark done once Telegram accepts it;
  // previously a failed/silent send left a done marker and no notice.
  let sent = null;
  for (let i = 0; i < 3 && !sent?.message_id; i++) {
    sent = await api.sendMessage({
      chat_id: userId,
      text: `🧰 کارت داره توی مینی‌اپ انجام می‌شه رفیق${title ? ` (${title})` : ''}.`,
    }).catch(() => null);
    if (sent?.result?.message_id) sent = sent.result;
  }
  let deleted = 0;
  for (const [chatId, messageId] of toDelete.values()) {
    if (sent?.message_id && Number(messageId) === Number(sent.message_id)) continue;
    const ok = await api.deleteMessage({ chat_id: chatId, message_id: messageId })
      .then(() => true).catch(() => false);
    if (ok) deleted++;
  }
  if (sent?.message_id) {
    await setSetting(markerKey, JSON.stringify({
      at: nowSec(), closed_jobs: closedJobs, deleted_messages: deleted,
      notice_message_id: sent.message_id,
    }));
  } else {
    // Leave a stale-able pending marker so the Mini App retry can resend.
    await setSetting(markerKey, JSON.stringify({
      at: nowSec() - 60, pending: true, failed: true,
      closed_jobs: closedJobs, deleted_messages: deleted,
    }));
  }
  return { already: false, notice_sent: !!sent?.message_id,
    notice_message_id: sent?.message_id || null,
    closed_jobs: closedJobs, deleted_messages: deleted };
}

async function createJobCard(userId, row, botTool, params, input2 = null) {
  const [job] = await db.insert(jobs).values({
    owner_telegram_id: userId, chat_id: userId,
    input_id: row.id, input2_id: input2?.id || null,
    tool_id: botTool, params: JSON.stringify(params), status: 'queued',
  }).returning().run();
  const sent = await sendCard(userId,
    jobCard({ id: job.id, toolId: botTool, fileName: row.file_name, stage: 'queued', percent: 0 }),
    keyboard([[{ text: '🚫 لغو کار', callback_data: `cancel:${job.id}` }]])).catch(() => null);
  if (sent?.message_id) {
    await db.update(jobs).set({ status_message_id: sent.message_id })
      .where(eq(jobs.id, job.id)).run().catch(() => {});
  }
  await rememberTool(userId, botTool).catch(() => {});
  return { job, message_id: sent?.message_id || null };
}

export default async function (input, ctx) {
  try {
    return await dispatch(input, ctx);
  } catch (err) {
    if (err instanceof EndpointError) throw err;
    throw new EndpointError(
      faError(err, 'یه مشکلی پیش اومد رفیق؛ دوباره امتحان کن.'),
      { code: 'INTERNAL' });
  }
}

async function dispatch(input, ctx) {
  const user = ctx?.initData?.user;
  const userId = Number(user?.id);
  if (!userId || userId <= 0) fail('اول از داخل تلگرام بازش کن رفیق.', 'UNAUTHORIZED');
  if (!(await isMember(userId))) {
    throw new EndpointError('اول عضو کانال شو رفیق، بعد برگرد.', {
      code: 'NOT_MEMBER', channel_url: CHANNEL_URL,
    });
  }
  const action = String(input?.action || '');
  // ping stays read-only (no user row), so it is safe to probe.
  if (action !== 'ping') await ensureUser(user);

  if (action === 'ping') {
    return {
      ok: true, action,
      user: { id: userId, username: user.username || null, first_name: user.first_name || null },
      member: true, server_time: nowSec(),
      limits: {
        chunk_bytes: CHUNK, max_file_bytes: MAX_BYTES,
        handoff_ttl_seconds: HANDOFF_TTL_SECONDS,
        upload_ttl_seconds: UPLOAD_TTL_SECONDS,
      },
    };
  }

  if (action === 'handoff_info') {
    const { spec, row } = await requireHandoffInput(input, userId);
    const entry = CATALOG_BY_ID[spec.catalog] || null;
    return {
      ok: true,
      handoff: {
        token: spec.token, expires_at: spec.expires_at,
        catalog_id: spec.catalog || null, bot_tool_id: spec.tool || null,
        job_id: spec.job || null,
      },
      tool: entry ? {
        catalog_id: entry.id, bot_tool_id: entry.botToolId || null,
        kind: entry.kind, title: catalogTitle(entry), status: entry.status,
      } : null,
      input: {
        ...publicInput(row),
        ...(row.text_value != null ? { text: String(row.text_value).slice(0, 50000) } : {}),
      },
    };
  }

  if (action === 'handoff_chunk') {
    const { spec, row } = await requireHandoffInput(input, userId);
    if (row.file_size && Number(row.file_size) > MAX_BYTES) {
      fail('این فایل بالای ۲۰ مگه و از این مسیر نمیاد رفیق.', 'TOO_BIG');
    }
    let bytes;
    if (row.file_id) {
      try {
        bytes = await api.getFileContent(row.file_id);
      } catch {
        fail('فایل رو نتونستم از تلگرام بگیرم رفیق؛ دوباره امتحان کن.', 'FILE_FETCH_FAILED');
      }
      if (bytes instanceof ArrayBuffer) bytes = new Uint8Array(bytes);
      if (!bytes || typeof bytes.length !== 'number') {
        fail('فایل رو نتونستم از تلگرام بگیرم رفیق؛ دوباره امتحان کن.', 'FILE_FETCH_FAILED');
      }
    } else if (row.text_value != null) {
      bytes = new TextEncoder().encode(String(row.text_value));
    } else {
      fail('این ورودی فایلی نداره رفیق.', 'NO_FILE');
    }
    if (bytes.length > MAX_BYTES) fail('این فایل بالای ۲۰ مگه و از این مسیر نمیاد رفیق.', 'TOO_BIG');
    const offset = Number(input?.offset) || 0;
    if (!Number.isInteger(offset) || offset < 0 || offset > bytes.length) {
      fail('ادامه فایل رو پیدا نکردم رفیق.', 'BAD_OFFSET');
    }
    const length = Math.min(CHUNK,
      Math.max(1, Math.floor(Number(input?.length)) || CHUNK));
    const slice = bytes.subarray(offset, Math.min(bytes.length, offset + length));
    if (offset + slice.length >= bytes.length) {
      await closeBotProgressForMiniApp(userId, spec, row).catch(() => {});
    }
    return {
      ok: true, offset, next_offset: offset + slice.length,
      total: bytes.length, eof: offset + slice.length >= bytes.length,
      chunk_bytes: slice.length, data_b64: bytesToB64(slice),
      file_name: row.file_name || null, mime_type: row.mime_type || null, kind: row.kind,
    };
  }

  if (action === 'handoff_miniapp') {
    const { spec, row } = await requireHandoffInput(input, userId);
    const closed = await closeBotProgressForMiniApp(userId, spec, row)
      .catch(() => ({ already: false, closed_jobs: [], deleted_messages: 0 }));
    return { ok: true, ...closed };
  }

  if (action === 'handoff_panel') {
    const { spec, row } = await requireHandoffInput(input, userId);
    const entry = catalogEntry(input) || CATALOG_BY_ID[spec.catalog] || null;
    const panel = await sendInputPanel(userId, userId, row, {
      preferredBotTool: entry?.botToolId || spec.tool || '',
      catalogId: entry?.id || spec.catalog || '',
      heading: `<b>${esc(row.file_name || 'ورودی‌ت')}</b> 📎\n\nادامه با همون ${row.file_id ? 'فایل' : 'متن'}؛ ابزار رو انتخاب کن:`,
    });
    return {
      ok: true, input: publicInput(row, panel.handoff),
      handoff: panel.handoff, message_id: panel.message_id,
      catalog_id: entry?.id || null, bot_tool_id: entry?.botToolId || null,
    };
  }

  if (action === 'handoff_run') {
    const { spec, row } = await requireHandoffInput(input, userId);
    const entry = catalogEntry(input) || CATALOG_BY_ID[spec.catalog] || null;
    if (!entry) fail('این ابزار رو پیدا نکردم رفیق.', 'TOOL_NOT_FOUND');
    if (!entry.botToolId) {
      const opened = await openCatalogTool(userId, userId, entry.id, { input: row });
      return { ok: true, mode: opened.mode, catalog_id: entry.id, job: null, ...opened };
    }
    if (!isCompatible(entry, row)) {
      fail('این ورودی به این ابزار نمی‌خوره رفیق؛ ورودی درست رو به ربات بفرست.', 'INCOMPATIBLE_INPUT');
    }
    const botTool = entry.botToolId;
    const params = cleanParams(input?.params);
    if (row.text_value != null && params.text == null
        && !INSTANT_BY_ID[botTool]) params.text = String(row.text_value).slice(0, 50000);

    // Instant / pure-text tools finish here instead of queueing a worker
    // job the pack does not know; the result lands in the bot chat with a
    // continue panel, exactly like send_result.
    if (INSTANT_BY_ID[botTool]
        || (row.text_value != null && TEXT_TOOL_IDS.has(botTool))) {
      try {
        const result = INSTANT_BY_ID[botTool]
          ? runInstant(botTool, String(row.text_value || ''), String(input?.args || ''))
          : runTextTool(botTool, String(row.text_value || ''));
        if (isPlaceholderResult(result)) {
          fail('نتیجه‌ای ساخته نشد رفیق؛ ورودی رو بررسی کن.', 'TOOL_FAILED');
        }
        const delivered = await sendTextResult(userId, userId, {
          title: catalogTitle(entry), text: String(result), catalogId: entry.id,
        });
        await rememberTool(userId, botTool).catch(() => {});
        return {
          ok: true, mode: 'instant', catalog_id: entry.id, bot_tool_id: botTool,
          job: null, result: String(result).slice(0, 50000),
          input: publicInput(delivered.input, delivered.handoff), handoff: delivered.handoff,
        };
      } catch (err) {
        if (err instanceof EndpointError) throw err;
        fail(faError(err), 'TOOL_FAILED');
      }
    }

    if (TWO_FILE.has(botTool) && !input?.second_token && !input?.input2_id) {
      await setSetting(`await_second:${userId}`,
        JSON.stringify({ input: row.id, tool: botTool, params }));
      await sendCard(userId,
        `<b>${esc(botToolTitle(botTool))}</b>\n\nفایل اول رو گرفتم ✅\nفایل دوم رو همین‌جا به ربات بفرست رفیق.`,
        keyboard([[{ text: '🚫 بی‌خیال', callback_data: 'awaitcancel' }]]));
      return { ok: true, mode: 'needs_second', catalog_id: entry.id, bot_tool_id: botTool, job: null };
    }
    let input2 = null;
    if (input?.second_token) {
      const second = await requireHandoffInput({ token: input.second_token }, userId);
      input2 = second.row;
    } else if (input?.input2_id) {
      input2 = await getOwnedInput(userId, input.input2_id);
      if (!input2) fail('فایل دوم رو پیدا نکردم رفیق.', 'INPUT_NOT_FOUND');
    }

    if (!Object.keys(params).length && PARAM_OPTIONS[botTool]) {
      const pref = await getPref(userId, botTool).catch(() => null);
      Object.assign(params, pref || PARAM_OPTIONS[botTool][1][0][1]);
    }
    const missing = missingParam(botTool, params);
    if (missing) {
      const opened = await openCatalogTool(userId, userId, entry.id, { input: row });
      return {
        ok: true, mode: 'needs_param', missing, catalog_id: entry.id,
        bot_tool_id: botTool, job: null, ...opened,
      };
    }
    const { job, message_id } = await createJobCard(userId, row, botTool, params, input2);
    return {
      ok: true, mode: 'queued', catalog_id: entry.id, bot_tool_id: botTool,
      job: { id: job.id, tool_id: botTool, status: 'queued', input_id: row.id },
      job_id: job.id, message_id, params,
    };
  }

  if (action === 'send_result') {
    const text = String(input?.text ?? input?.result ?? '');
    if (!text.trim()) fail('نتیجه خالیه رفیق.', 'EMPTY_RESULT');
    if (text.length > 50000) fail('نتیجه خیلی طولانیه رفیق؛ کوتاه‌ترش کن.', 'TOO_BIG');
    const entry = catalogEntry(input);
    const title = String(input?.title || (entry ? catalogTitle(entry) : 'نتیجه مینی‌اپ')).slice(0, 120);
    const delivered = await sendTextResult(userId, userId, {
      title, text, catalogId: entry?.id || '',
      preferredBotTool: entry?.botToolId || '',
    });
    if (entry) await rememberTool(userId, entry.botToolId || entry.id).catch(() => {});
    return {
      ok: true, input: publicInput(delivered.input, delivered.handoff),
      handoff: delivered.handoff, message_ids: delivered.message_ids,
      panel_message_id: delivered.panel_message_id,
    };
  }

  if (action === 'upload_start') {
    const size = Number(input?.size ?? input?.file_size);
    const name = String(input?.name || input?.file_name || 'anjamino-file').slice(0, 180);
    if (!size || size <= 0) fail('اندازه فایل رو نگرفتم رفیق.', 'BAD_SIZE');
    if (size > MAX_BYTES) fail('فایل بالای ۲۰ مگ از مینی‌اپ نمیاد رفیق؛ مستقیم به ربات بفرستش.', 'TOO_BIG');
    const uploadId = [...crypto.getRandomValues(new Uint8Array(16))]
      .map((b) => b.toString(16).padStart(2, '0')).join('');
    const entry = catalogEntry(input);
    const meta = {
      owner: userId, name, mime_type: String(input?.mime_type || input?.mime || 'application/octet-stream').slice(0, 120),
      size, total_chunks: Math.ceil(size / CHUNK),
      catalog_id: entry?.id || null,
      created_at: nowSec(), expires_at: nowSec() + UPLOAD_TTL_SECONDS,
    };
    await setSetting(`bridge_upload:${userId}:${uploadId}:meta`, JSON.stringify(meta));
    return {
      ok: true, upload_id: uploadId, chunk_bytes: CHUNK,
      total_chunks: meta.total_chunks, max_file_bytes: MAX_BYTES,
      expires_at: meta.expires_at,
    };
  }

  if (action === 'upload_chunk' || action === 'upload_finish') {
    const uploadId = String(input?.upload_id || '');
    if (!/^[a-f0-9]{32}$/.test(uploadId)) fail('آپلود رو پیدا نکردم رفیق؛ از اول شروع کن.', 'UPLOAD_NOT_FOUND');
    const metaKey = `bridge_upload:${userId}:${uploadId}:meta`;
    let meta = null;
    try { meta = JSON.parse(await getSetting(metaKey) || 'null'); } catch { meta = null; }
    if (!meta || Number(meta.owner) !== userId) fail('آپلود رو پیدا نکردم رفیق؛ از اول شروع کن.', 'UPLOAD_NOT_FOUND');
    if (Number(meta.expires_at) <= nowSec()) {
      await deleteSetting(metaKey);
      fail('وقت آپلود گذشت رفیق؛ از اول شروع کن.', 'UPLOAD_EXPIRED');
    }
    const chunkKey = (idx) => `bridge_upload:${userId}:${uploadId}:chunk:${idx}`;

    if (action === 'upload_chunk') {
      const idx = Number(input?.idx ?? input?.index);
      const data = String(input?.data_b64 || input?.chunk || '');
      if (!Number.isInteger(idx) || idx < 0 || idx >= meta.total_chunks || !data) {
        fail('تکه فایل درست نرسید رفیق.', 'BAD_CHUNK');
      }
      const bytes = b64ToBytes(data);
      const expected = Math.min(CHUNK, meta.size - idx * CHUNK);
      if (!bytes.length || bytes.length > CHUNK || bytes.length !== expected) {
        fail('اندازه تکه فایل درست نیست رفیق؛ همون تکه رو دوباره بفرست.', 'BAD_CHUNK');
      }
      await setSetting(chunkKey(idx), data.replace(/\s/g, ''));
      return { ok: true, upload_id: uploadId, idx, received_bytes: bytes.length, total_chunks: meta.total_chunks };
    }

    // upload_finish
    const bytes = new Uint8Array(meta.size);
    let pos = 0;
    for (let idx = 0; idx < meta.total_chunks; idx++) {
      const stored = await getSetting(chunkKey(idx));
      if (!stored) fail(`تکه ${idx + 1} فایل نرسیده رفیق؛ دوباره بفرستش.`, 'CHUNK_MISSING');
      const part = b64ToBytes(stored);
      if (pos + part.length > meta.size) fail('اندازه فایل جور درنمیاد رفیق.', 'SIZE_MISMATCH');
      bytes.set(part, pos);
      pos += part.length;
    }
    if (pos !== meta.size) fail('اندازه فایل جور درنمیاد رفیق.', 'SIZE_MISMATCH');
    const file = new InputFile(bytes, meta.name, { type: meta.mime_type });
    let sent = null;
    try {
      sent = await api.sendDocument({
        chat_id: userId, document: file,
        caption: '📎 از مینی‌اپ رسید رفیق',
      });
    } catch {
      fail('فایل رو نتونستم به چت بفرستم رفیق؛ دوباره امتحان کن.', 'SEND_FAILED');
    }
    if (sent?.result?.message_id) sent = sent.result;
    const doc = sent?.document || {};
    if (!doc.file_id) {
      // Storing a row without file_id would make every panel button on
      // it dead; keep the chunks so the Mini App can retry the finish.
      fail('فایل به چت نرسید رفیق؛ دوباره امتحان کن.', 'SEND_FAILED');
    }
    const [row] = await db.insert(inputs).values({
      owner_telegram_id: userId, chat_id: userId,
      kind: kindFromFile(doc.file_name || meta.name, doc.mime_type || meta.mime_type),
      file_id: doc.file_id || null,
      file_name: doc.file_name || meta.name,
      file_size: doc.file_size || meta.size,
      mime_type: doc.mime_type || meta.mime_type,
      source_message_id: sent?.message_id || null,
    }).returning().run();
    for (let idx = 0; idx < meta.total_chunks; idx++) await deleteSetting(chunkKey(idx));
    await deleteSetting(metaKey);
    const entry = meta.catalog_id ? CATALOG_BY_ID[meta.catalog_id] : null;
    const panel = await sendContinuePanel(userId, userId, row, {
      catalogId: entry?.id || '', preferredBotTool: entry?.botToolId || '',
    });
    return {
      ok: true, input: publicInput(row, panel.handoff), handoff: panel.handoff,
      message_id: sent?.message_id || null, panel_message_id: panel.message_id,
    };
  }

  if (action === 'open_tool') {
    const entry = catalogEntry(input);
    if (!entry) fail('این ابزار رو پیدا نکردم رفیق.', 'TOOL_NOT_FOUND');
    let row = null;
    if (input?.token || input?.handoff) {
      row = (await requireHandoffInput(input, userId)).row;
      if (!isCompatible(entry, row)) {
        fail('این ورودی به این ابزار نمی‌خوره رفیق؛ ورودی درست رو به ربات بفرست.', 'INCOMPATIBLE_INPUT');
      }
    }
    const opened = await openCatalogTool(userId, userId, entry.id, { input: row });
    return { ok: true, ...opened };
  }

  if (action === 'state') {
    const favRows = await db.select().from(favorites)
      .where(eq(favorites.owner_telegram_id, userId)).all().catch(() => []);
    const favSeen = new Set();
    const favs = [];
    for (const r of favRows) {
      const entry = CATALOG_BY_ID[r.tool_id]
        || CATALOG_BY_ID[catalogIdForBotTool(r.tool_id)] || null;
      const catalogId = entry?.id || r.tool_id;
      if (favSeen.has(catalogId)) continue;
      favSeen.add(catalogId);
      favs.push({
        catalog_id: catalogId, bot_tool_id: entry?.botToolId || r.tool_id,
        title: entry ? catalogTitle(entry) : botToolTitle(r.tool_id),
      });
    }
    const recent = (await recentTools(userId, 8).catch(() => [])).map(([toolId, label]) => {
      const entry = CATALOG_BY_ID[toolId] || CATALOG_BY_ID[catalogIdForBotTool(toolId)] || null;
      return {
        catalog_id: entry?.id || null, bot_tool_id: entry?.botToolId || toolId,
        title: entry ? catalogTitle(entry) : label,
      };
    });
    const inputRows = await db.select().from(inputs)
      .where(eq(inputs.owner_telegram_id, userId))
      .orderBy(desc(inputs.id)).limit(10).all().catch(() => []);
    const latestInputs = [];
    for (const row of inputRows) {
      const usable = !row.file_size || Number(row.file_size) <= MAX_BYTES;
      latestInputs.push(publicInput(row,
        usable ? await createHandoff(userId, row.id) : ''));
    }
    const jobRows = await db.select().from(jobs)
      .where(eq(jobs.owner_telegram_id, userId))
      .orderBy(desc(jobs.id)).limit(10).all().catch(() => []);
    const latestJobs = [];
    for (const job of jobRows) {
      let output = null;
      try { output = JSON.parse(await getSetting(`output:${job.id}`) || 'null'); } catch { output = null; }
      const tokenInput = output?.input_id || job.input_id;
      latestJobs.push({
        id: job.id, tool_id: job.tool_id,
        catalog_id: catalogIdForBotTool(job.tool_id) || null,
        title: botToolTitle(job.tool_id),
        status: job.status, progress: job.progress || 0,
        input_id: job.input_id || null,
        output: output ? {
          input_id: output.input_id || null, file_name: output.file_name || null,
          file_size: output.file_size || null, mime_type: output.mime_type || null,
          kind: output.kind || null,
        } : null,
        created_at: job.created_at || null, updated_at: job.updated_at || null,
        ...(tokenInput ? {
          handoff: await createHandoff(userId, tokenInput, {
            tool: job.tool_id, catalog: catalogIdForBotTool(job.tool_id) || null, job: job.id,
          }),
        } : {}),
      });
    }
    return {
      ok: true,
      user: { id: userId, username: user.username || null, first_name: user.first_name || null },
      member: true, favorites: favs, recent,
      inputs: latestInputs, jobs: latestJobs,
      limits: { chunk_bytes: CHUNK, max_file_bytes: MAX_BYTES, handoff_ttl_seconds: HANDOFF_TTL_SECONDS },
    };
  }

  if (action === 'toggle_favorite') {
    const entry = catalogEntry(input);
    if (!entry) fail('این ابزار رو پیدا نکردم رفیق.', 'TOOL_NOT_FOUND');
    const rows = await db.select().from(favorites).where(and(
      eq(favorites.owner_telegram_id, userId),
      eq(favorites.tool_id, entry.id))).all().catch(() => []);
    const legacy = entry.botToolId && entry.botToolId !== entry.id
      ? await db.select().from(favorites).where(and(
          eq(favorites.owner_telegram_id, userId),
          eq(favorites.tool_id, entry.botToolId))).all().catch(() => [])
      : [];
    if (rows.length || legacy.length) {
      for (const r of [...rows, ...legacy]) {
        await db.delete(favorites).where(eq(favorites.id, r.id)).run().catch(() => {});
      }
      return { ok: true, catalog_id: entry.id, favorite: false };
    }
    await db.insert(favorites).values({
      owner_telegram_id: userId, tool_id: entry.id,
    }).run().catch(() => {});
    return { ok: true, catalog_id: entry.id, favorite: true };
  }

  fail('این درخواست رو نمی‌شناسم رفیق.', 'BAD_ACTION');
}
