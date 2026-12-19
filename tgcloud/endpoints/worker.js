import { api, db, EndpointError, InputFile } from 'sdk';
import { and, asc, desc, eq, inArray, lt, or } from 'sdk/db';
import { inputs, jobs, settings, uploadChunks, users } from '../schema.js';
import { doneKeyboard, jobCard, replyKeyboard } from '../lib/ui.js';
import { catalogIdForBotTool } from '../lib/catalog.js';
import { createHandoff } from '../lib/handoff.js';

const DOWNLOAD_LIMIT = 20 * 1024 * 1024;
const UPLOAD_LIMIT = 50 * 1024 * 1024;
const CHUNK = 768 * 1024;
const ACTIVE = ['processing', 'uploading'];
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
  const clean = b64.replace(/=+$/, '');
  const bytes = new Uint8Array((clean.length * 3) >> 2);
  let pos = 0, buf = 0, bits = 0;
  for (const ch of clean) {
    buf = (buf << 6) | B64REV[ch]; bits += 6;
    if (bits >= 8) { bits -= 8; bytes[pos++] = (buf >> bits) & 0xff; }
  }
  return bytes.subarray(0, pos);
}
function safeEqual(a, b) {
  if (typeof a !== 'string' || typeof b !== 'string' || a.length !== b.length) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i++) diff |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return diff === 0;
}
async function requireWorker(input) {
  const row = await db.select().from(settings).where(eq(settings.key, 'worker_secret')).get();
  if (!row?.value) throw new EndpointError('worker not seeded', { code: 'NOT_SEEDED' });
  if (!safeEqual(input?.secret, row.value)) throw new EndpointError('unauthorized', { code: 'UNAUTHORIZED' });
}
async function getJob(id) {
  const job = await db.select().from(jobs).where(eq(jobs.id, Number(id))).get();
  if (!job) throw new EndpointError('job not found', { code: 'NOT_FOUND' });
  return job;
}
async function editStatus(job, html, replyMarkup) {
  if (!job.chat_id || !job.status_message_id) return;
  await api.editMessageText({ chat_id: job.chat_id, message_id: job.status_message_id,
    text: html, parse_mode: 'HTML',
    ...(replyMarkup ? { reply_markup: replyMarkup } : {}) }).catch(() => {});
}
async function jobInput(job) {
  if (!job.input_id) return null;
  return db.select().from(inputs).where(eq(inputs.id, job.input_id)).get().catch(() => null);
}
async function jobOutput(job) {
  const row = await db.select().from(settings)
    .where(eq(settings.key, `output:${job.id}`)).get().catch(() => null);
  try { return row?.value ? JSON.parse(row.value) : null; } catch { return null; }
}
function outputKind(name, mime) {
  const ext = String(name || '').split('.').pop().toLowerCase();
  const type = String(mime || '');
  if (type === 'application/pdf' || ext === 'pdf') return 'pdf';
  if (type.startsWith('image/') || ['jpg','jpeg','png','webp','gif','bmp','avif'].includes(ext)) return 'image';
  if (type.startsWith('video/') || ['mp4','webm','mkv','mov'].includes(ext)) return 'video';
  if (type.startsWith('audio/') || ['mp3','m4a','ogg','wav','flac'].includes(ext)) return 'audio';
  if (['zip','rar','7z','tar','gz'].includes(ext)) return 'archive';
  if (['csv','tsv'].includes(ext)) return 'data';
  if (ext === 'svg') return 'svg';
  if (['docx','pptx','xlsx','doc','ppt','odt','ods','odp','rtf','html','htm'].includes(ext)) return 'office';
  return 'file';
}
async function showJob(job, stage, percent, note) {
  const input = await jobInput(job);
  const output = stage === 'done' ? await jobOutput(job) : null;
  // Done card's Mini App button carries a fresh handoff token for the
  // output input row (falling back to the job input for older outputs).
  const handoff = stage === 'done'
    ? await createHandoff(job.owner_telegram_id, output?.input_id || input?.id, {
        tool: job.tool_id, catalog: catalogIdForBotTool(job.tool_id) || null, job: job.id,
        chat_id: job.chat_id, panel_message_id: job.status_message_id,
      }).catch(() => '')
    : '';
  const buttons = stage === 'done'
    ? doneKeyboard(job, input, output, handoff)
    : stage === 'failed' || stage === 'cancelled'
      ? { inline_keyboard: [[
          { text: '🔍 جستجوی ابزار', callback_data: 'menu:search' },
          { text: '🏠 منوی اصلی', callback_data: 'menu:home' },
        ]] }
      : { inline_keyboard: [[{ text: '🚫 لغو کار', callback_data: `cancel:${job.id}` }]] };
  await editStatus(job, jobCard({ id: job.id, toolId: job.tool_id,
    fileName: input?.file_name || null, stage, percent, note }), buttons);
}

export default async function (input) {
  await requireWorker(input);
  const action = input?.action;

  if (action === 'set_banner') {
    const bytes = b64ToBytes(String(input.data_b64 || ''));
    if (!bytes.length || bytes.length > 5 * 1024 * 1024) {
      throw new EndpointError('banner size invalid', { code: 'BAD_BANNER' });
    }
    const owner = await db.select().from(users).limit(1).get();
    if (!owner) throw new EndpointError('no user yet', { code: 'NO_USER' });
    const file = new InputFile(bytes, 'anjamino-join-banner.jpg', { type: 'image/jpeg' });
    const sent = await api.sendPhoto({ chat_id: owner.telegram_id, photo: file,
      caption: 'بنر عضویت انجامینو 📣' });
    const photos = sent?.photo || [];
    const fileId = photos[photos.length - 1]?.file_id;
    if (!fileId) throw new EndpointError('no file_id', { code: 'NO_FILE_ID' });
    await db.delete(settings).where(eq(settings.key, 'join_banner_file_id')).run().catch(() => {});
    await db.insert(settings).values({ key: 'join_banner_file_id', value: fileId }).run();
    return { ok: true };
  }

  if (action === 'set_maintenance_photo') {
    const bytes = b64ToBytes(String(input.data_b64 || ''));
    if (!bytes.length || bytes.length > 5 * 1024 * 1024) {
      throw new EndpointError('photo size invalid', { code: 'BAD_PHOTO' });
    }
    const owner = await db.select().from(users).limit(1).get();
    if (!owner) throw new EndpointError('no user yet', { code: 'NO_USER' });
    const file = new InputFile(bytes, 'maintenance-update.jpg', { type: 'image/jpeg' });
    const sent = await api.sendPhoto({ chat_id: owner.telegram_id, photo: file,
      caption: '🛠 ربات داره آپدیت می‌شه رفیق، یه کم دیگه برگرد' });
    const photos = sent?.photo || [];
    const fileId = photos[photos.length - 1]?.file_id;
    if (!fileId) throw new EndpointError('no file_id', { code: 'NO_FILE_ID' });
    await db.delete(settings).where(eq(settings.key, 'maintenance_photo_file_id')).run().catch(() => {});
    await db.insert(settings).values({ key: 'maintenance_photo_file_id', value: fileId }).run();
    return { ok: true };
  }

  if (action === 'jobs_probe') {
    const rows = await db.select().from(jobs).orderBy(desc(jobs.id)).limit(6).all();
    return { jobs: rows.map((r) => ({ id: r.id, tool: r.tool_id, status: r.status,
      progress: r.progress, error: r.error })) };
  }

  if (action === 'requeue_job') {
    const job = await getJob(input.job_id);
    if (job.status !== 'failed') return { ok: false, status: job.status };
    await db.update(jobs).set({ status: 'queued', progress: 0, error: null,
      updated_at: nowSec() }).where(eq(jobs.id, job.id)).run();
    return { ok: true, job_id: job.id, status: 'queued' };
  }

  if (action === 'asset_status') {
    const rows = await db.select().from(settings).all();
    const get = (k) => rows.find((r) => r.key === k)?.value || '';
    let library = []; try { library = JSON.parse(get('asset_media_library') || '[]'); } catch {}
    return { ok: true, has_sticker: !!get('asset_sticker_file_id'),
      has_gif: !!get('asset_gif_file_id'), library_count: library.length,
      kinds: library.map((x) => x.kind) };
  }

  if (action === 'broadcast_update') {
    const broadcastId = String(input.broadcast_id || 'update-2026-12-19').replace(/[^a-z0-9_-]/gi, '').slice(0, 64);
    const offset = Math.max(0, Number(input.offset) || 0);
    const limit = Math.min(25, Math.max(1, Number(input.limit) || 20));
    const all = await db.select().from(users).orderBy(asc(users.id)).all();
    if (input.dry_run) return { ok: true, total: all.length, offset, limit };
    const bannerRow = await db.select().from(settings)
      .where(eq(settings.key, 'join_banner_file_id')).get().catch(() => null);
    const caption = [
      '🧰 <b>انجامینو آپدیت شد رفیق</b>',
      '',
      'نسخه جدید رسید و کلی بهتر شده:',
      '• مینی‌اپ با ۵۵۲ ابزار، مستقیم روی گوشی تو',
      '• سرچ سریع‌تر و مرتب‌تر',
      '• منو و تنظیمات تمیزتر',
      '• فونت فارسی و انگلیسی زیباتر',
      '• کلی باگ هم درست شد',
      '',
      'برای دیدنش <b>/start</b> بزن 🚀',
    ].join('\n');
    const stickerRow = await db.select().from(settings)
      .where(eq(settings.key, 'asset_sticker_file_id')).get().catch(() => null);
    const gifRow = await db.select().from(settings)
      .where(eq(settings.key, 'asset_gif_file_id')).get().catch(() => null);
    const replyMarkup = { inline_keyboard: [[
      { text: '🚀 شروع دوباره', callback_data: 'menu:home' },
      { text: '🧰 مینی‌اپ', web_app: { url: 'https://anjamino.pages.dev/' } },
    ]] };
    let sent = 0, failed = 0, skipped = 0;
    const batch = all.slice(offset, offset + limit);
    for (const user of batch) {
      const marker = `broadcast:${broadcastId}:${user.telegram_id}`;
      const already = await db.select().from(settings)
        .where(eq(settings.key, marker)).get().catch(() => null);
      if (already) { skipped++; continue; }
      try {
        const sentMsg = bannerRow?.value
          ? await api.sendPhoto({ chat_id: user.telegram_id, photo: bannerRow.value,
              caption, parse_mode: 'HTML', reply_markup: replyMarkup })
          : await api.sendMessage({ chat_id: user.telegram_id, text: caption,
              parse_mode: 'HTML', reply_markup: replyMarkup });
        let stickerMsg = null, gifMsg = null;
        if (stickerRow?.value) stickerMsg = await api.sendSticker({
          chat_id: user.telegram_id, sticker: stickerRow.value }).catch(() => null);
        if (gifRow?.value) gifMsg = await api.sendAnimation({
          chat_id: user.telegram_id, animation: gifRow.value }).catch(() => null);
        await db.insert(settings).values({ key: marker, value: JSON.stringify({
          chat_id: user.telegram_id, message_id: sentMsg?.message_id || null,
          sticker_message_id: stickerMsg?.message_id || null,
          gif_message_id: gifMsg?.message_id || null, at: nowSec() }) }).run().catch(() => {});
        sent++;
      } catch { failed++; }
    }
    return { ok: true, total: all.length, offset, next_offset: offset + batch.length,
      sent, failed, skipped, done: offset + batch.length >= all.length };
  }

  if (action === 'broadcast_status' || action === 'broadcast_delete') {
    const broadcastId = String(input.broadcast_id || 'update-2026-12-19').replace(/[^a-z0-9_-]/gi, '').slice(0, 64);
    const rows = await db.select().from(settings).all();
    const marks = rows.filter((r) => r.key.startsWith(`broadcast:${broadcastId}:`));
    let deleted = 0, deleteFailed = 0, noId = 0;
    if (action === 'broadcast_delete') {
      for (const row of marks) {
        let v = null; try { v = JSON.parse(row.value); } catch {}
        if (!v?.message_id || !v?.chat_id) { noId++; continue; }
        try { await api.deleteMessage({ chat_id: v.chat_id, message_id: v.message_id }); deleted++; }
        catch { deleteFailed++; }
      }
    }
    return { ok: true, marked: marks.length, deleted, delete_failed: deleteFailed, no_message_id: noId };
  }

  if (action === 'broadcast_delete_recent') {
    // Owner-requested one-time cleanup: delete the last N messages (both
    // sides) in each broadcast recipient chat. The broadcast message_id was
    // not stored, so anchor on the newest message ids we do have per chat
    // (inputs.source_message_id / jobs.status_message_id / marker), probe
    // upward for the real top of the chat, then delete downward.
    const broadcastId = String(input.broadcast_id || 'update-2026-12-19').replace(/[^a-z0-9_-]/gi, '').slice(0, 64);
    // all=true: owner-requested full wipe — every id from chat top down to 1,
    // no count cap and no consecutive-failure stop. Separate one-time marker.
    const all = !!input.all;
    const count = all ? Infinity : Math.min(50, Math.max(1, Number(input.count) || 50));
    const rows = await db.select().from(settings).all();
    const marks = rows.filter((r) => r.key.startsWith(`broadcast:${broadcastId}:`));
    const allInputs = await db.select().from(inputs).all().catch(() => []);
    const allJobs = await db.select().from(jobs).all().catch(() => []);
    const chats = marks.map((row, idx) => {
      let v = null; try { v = JSON.parse(row.value); } catch {}
      const chatId = Number(v?.chat_id || row.key.split(':').pop());
      let anchor = Number(v?.message_id) || 0, anchorAt = 0;
      for (const r of allInputs) {
        if (Number(r.chat_id) === chatId && Number(r.source_message_id) > anchor) {
          anchor = Number(r.source_message_id); anchorAt = Number(r.created_at) || 0;
        }
      }
      for (const r of allJobs) {
        if (Number(r.chat_id) === chatId && Number(r.status_message_id) > anchor) {
          anchor = Number(r.status_message_id); anchorAt = Number(r.created_at) || 0;
        }
      }
      return { idx, chatId, anchor, anchorAt, markerAt: Number(v?.at) || 0,
        hasMarkerId: !!v?.message_id };
    }).filter((c) => c.chatId);
    if (input.dry_run) {
      return { ok: true, recipients: chats.length, count: all ? 'all' : count,
        chats: chats.map(({ idx, anchor, anchorAt, markerAt, hasMarkerId }) =>
          ({ idx, anchor, anchorAt, markerAt, hasMarkerId })) };
    }
    // Existence probe without sending anything: set a reaction, then clear
    // it. Only used on ids at/above the anchor; messages in the deletion
    // window are deleted right after anyway.
    const exists = async (chatId, messageId) => {
      try {
        await api.setMessageReaction({ chat_id: chatId, message_id: messageId,
          reaction: [{ type: 'emoji', emoji: '👀' }] });
        await api.setMessageReaction({ chat_id: chatId, message_id: messageId,
          reaction: [] }).catch(() => {});
        return true;
      } catch { return false; }
    };
    if (input.probe_only) {
      const out = [];
      for (const chat of chats) {
        out.push({ idx: chat.idx, anchor: chat.anchor,
          anchor_exists: chat.anchor ? await exists(chat.chatId, chat.anchor) : null,
          far_exists: await exists(chat.chatId, Math.max(1, chat.anchor) + 100000) });
      }
      return { ok: true, probe: out };
    }
    const results = [];
    const todo = input.only_idx === undefined ? chats
      : chats.filter((c) => c.idx === Number(input.only_idx));
    for (const chat of todo) {
      const doneKey = all
        ? `broadcast_delete_all:${broadcastId}:${chat.chatId}`
        : `broadcast_delete_recent:${broadcastId}:${chat.chatId}`;
      const doneRow = await db.select().from(settings)
        .where(eq(settings.key, doneKey)).get().catch(() => null);
      if (doneRow && !input.force) {
        let prev = null; try { prev = JSON.parse(doneRow.value); } catch {}
        results.push({ idx: chat.idx, skipped_already_done: true, prev });
        continue;
      }
      // Reuse the previous cleanup's known top as anchor when present, so
      // the upward probe only has to cover messages sent since then.
      let anchor = chat.anchor;
      const prevRow = await db.select().from(settings)
        .where(eq(settings.key, `broadcast_delete_recent:${broadcastId}:${chat.chatId}`))
        .get().catch(() => null);
      if (prevRow) {
        try { anchor = Math.max(anchor, Number(JSON.parse(prevRow.value)?.top) || 0); } catch {}
      }
      // Find the top: linear probe upward from the anchor. Sparse chats
      // (only a menu + the broadcast left, big deleted-id gaps) break
      // exponential probing, so scan until 150 consecutive missing ids
      // (60 when re-anchored on the previous known top).
      const missCap = anchor > chat.anchor ? 60 : 150;
      let top = Math.max(1, anchor), probes = 0, misses = 0;
      if (all && anchor <= 1) {
        // No stored anchor at all: scan from id 1 upward to find the top.
        top = 1;
        for (let id = 1; id <= 500; id++) {
          probes++;
          if (await exists(chat.chatId, id)) top = id;
        }
      } else {
        for (let id = top + 1; misses < missCap && id < top + 5000; id++) {
          probes++;
          if (await exists(chat.chatId, id)) { top = id; misses = 0; }
          else misses++;
        }
      }
      if (input.force) {
        await db.delete(settings).where(eq(settings.key, doneKey)).run().catch(() => {});
      }
      // Delete downward from the top until `count` messages are gone
      // (all=true: every id down to 1). Stop at id 1 or, unless all,
      // after 120 consecutive failures (old/deleted ids).
      let deleted = 0, failed = 0, consecutiveFail = 0, lowestTried = top;
      for (let id = top; id >= 1 && deleted < count && (all || consecutiveFail < 120); id--) {
        lowestTried = id;
        try {
          await api.deleteMessage({ chat_id: chat.chatId, message_id: id });
          deleted++; consecutiveFail = 0;
        } catch { failed++; consecutiveFail++; }
      }
      const result = { idx: chat.idx, anchor: chat.anchor, top, probes,
        deleted, failed, lowest_tried: lowestTried };
      await db.insert(settings).values({ key: doneKey,
        value: JSON.stringify({ ...result, at: nowSec() }) }).run().catch(() => {});
      results.push(result);
    }
    return { ok: true, recipients: chats.length, count: all ? 'all' : count,
      total_deleted: results.reduce((s, r) => s + (r.deleted || 0), 0), results };
  }

  if (action === 'membership_probe') {
    const me = await api.getMe();
    const self = await api.getChatMember({ chat_id: '@mamadeve', user_id: me.id })
      .catch((e) => ({ error: String(e?.message || e) }));
    const stranger = await api.getChatMember({ chat_id: '@mamadeve', user_id: 777000 })
      .catch((e) => ({ error: String(e?.message || e) }));
    return { bot: me.username, self_status: self.status || self.error,
             stranger_status: stranger.status || stranger.error };
  }

  if (action === 'claim') {
    const staleBefore = nowSec() - 30 * 60;
    const job = await db.select().from(jobs).where(or(
      eq(jobs.status, 'queued'),
      input.boot ? inArray(jobs.status, ACTIVE)
        : and(inArray(jobs.status, ACTIVE), lt(jobs.updated_at, staleBefore)),
    )).orderBy(asc(jobs.created_at)).limit(1).get();
    if (!job) return { job: null };
    const inputRow = job.input_id
      ? await db.select().from(inputs).where(eq(inputs.id, job.input_id)).get() : null;
    const input2Row = job.input2_id
      ? await db.select().from(inputs).where(eq(inputs.id, job.input2_id)).get().catch(() => null) : null;
    const meta = (r) => r ? {
        kind: r.kind, chat_id: r.chat_id, file_id: r.file_id, file_name: r.file_name,
        file_size: r.file_size, mime_type: r.mime_type,
        source_message_id: r.source_message_id, text_value: r.text_value,
      } : null;
    await db.update(jobs).set({ status: 'processing', progress: 0, error: null, updated_at: nowSec() })
      .where(eq(jobs.id, job.id)).run();
    await showJob(job, 'downloading', 10);
    return { job: {
      id: job.id, tool_id: job.tool_id,
      params: JSON.parse(job.params || '{}'),
      chat_id: job.chat_id, owner_telegram_id: job.owner_telegram_id,
      input: meta(inputRow),
      input2: meta(input2Row),
    } };
  }

  if (action === 'status') {
    const job = await getJob(input.job_id);
    if (job.status === 'cancelled') return { ok: true, cancelled: true };
    const stage = ['downloading', 'processing', 'uploading'].includes(input.stage)
      ? input.stage : 'processing';
    const percent = Math.max(0, Math.min(100, Number(input.percent) || 0));
    await db.update(jobs).set({ status: 'processing', progress: percent, updated_at: nowSec() })
      .where(eq(jobs.id, job.id)).run();
    await showJob(job, stage, percent);
    return { ok: true };
  }

  if (action === 'download_chunk') {
    const job = await getJob(input.job_id);
    const whichId = Number(input.input_index) === 1 ? job.input2_id : job.input_id;
    const inputRow = await db.select().from(inputs).where(eq(inputs.id, whichId)).get();
    if (!inputRow?.file_id) throw new EndpointError('no file', { code: 'NO_FILE' });
    if (inputRow.file_size && inputRow.file_size > DOWNLOAD_LIMIT) {
      throw new EndpointError('فایل بزرگ از مسیر MTProto میاد رفیق.', { code: 'USE_MTPROTO' });
    }
    const offset = Math.max(0, Number(input.offset) || 0);
    const bytes = await api.getFileContent(inputRow.file_id);
    const slice = bytes.subarray(offset, Math.min(bytes.length, offset + CHUNK));
    return { offset, total: bytes.length, eof: offset + slice.length >= bytes.length, data_b64: bytesToB64(slice) };
  }

  if (action === 'upload_chunk') {
    const jobId = Number(input.job_id), idx = Number(input.idx), data = String(input.data_b64 || '');
    if (!jobId || !(idx >= 0) || !data || data.length > 2 * 1024 * 1024) {
      throw new EndpointError('bad chunk', { code: 'BAD_CHUNK' });
    }
    await db.delete(uploadChunks).where(and(eq(uploadChunks.job_id, jobId), eq(uploadChunks.idx, idx))).run();
    await db.insert(uploadChunks).values({ job_id: jobId, idx, data }).run();
    return { ok: true, idx };
  }

  if (action === 'upload_finish') {
    const job = await getJob(input.job_id);
    if (job.status === 'cancelled') {
      await db.delete(uploadChunks).where(eq(uploadChunks.job_id, job.id)).run().catch(() => {});
      return { ok: true, cancelled: true };
    }
    const totalChunks = Number(input.total_chunks) || 0;
    const size = Number(input.size) || 0;
    if (!totalChunks || size <= 0 || size > UPLOAD_LIMIT) {
      throw new EndpointError('خروجی بالای سقف آپلود ۵۰ مگ است', { code: 'TOO_BIG' });
    }
    const bytes = new Uint8Array(size);
    let pos = 0;
    for (let idx = 0; idx < totalChunks; idx++) {
      const row = await db.select().from(uploadChunks)
        .where(and(eq(uploadChunks.job_id, job.id), eq(uploadChunks.idx, idx))).get();
      if (!row) throw new EndpointError(`chunk missing ${idx}`, { code: 'CHUNK_MISMATCH' });
      const part = b64ToBytes(row.data);
      bytes.set(part, pos); pos += part.length;
    }
    if (pos !== size) throw new EndpointError('size mismatch', { code: 'SIZE_MISMATCH' });
    const name = String(input.name || 'anjamino-output');
    const file = new InputFile(bytes, name, { type: input.mime_type || 'application/octet-stream' });
    const sent = await api.sendDocument({ chat_id: job.chat_id, document: file,
      caption: String(input.caption || '').slice(0, 1000) });
    const outFileId = sent?.document?.file_id;
    if (outFileId) {
      const outName = sent.document.file_name || name;
      const outMime = sent.document.mime_type || input.mime_type || null;
      const outKind = outputKind(outName, outMime);
      // The output becomes a first-class input row so continue-tools,
      // done-card suggestions and Mini App handoff all reuse it.
      let outInputId = null;
      try {
        const [outRow] = await db.insert(inputs).values({
          owner_telegram_id: job.owner_telegram_id, chat_id: job.chat_id,
          kind: outKind, file_id: outFileId, file_name: outName,
          file_size: sent.document.file_size || size, mime_type: outMime,
          source_message_id: sent?.message_id || null,
        }).returning().run();
        outInputId = outRow.id;
      } catch { /* output setting below still carries the file_id */ }
      const outKey = `output:${job.id}`;
      await db.delete(settings).where(eq(settings.key, outKey)).run().catch(() => {});
      await db.insert(settings).values({ key: outKey, value: JSON.stringify({
        file_id: outFileId, input_id: outInputId,
        file_name: outName, mime_type: outMime,
        file_size: sent.document.file_size || size, kind: outKind,
      }) }).run().catch(() => {});
    }
    await db.delete(uploadChunks).where(eq(uploadChunks.job_id, job.id)).run();
    return { ok: true, message_id: sent?.message_id || null };
  }

  if (action === 'register_output') {
    // MTProto upload (>50MB) already delivered by the worker; register the
    // output as a first-class input so continue-tools reuse it via its
    // source message (MTProto download), even without a Bot API file_id.
    const job = await getJob(input.job_id);
    if (job.status === 'cancelled') return { ok: true, cancelled: true };
    const name = String(input.name || 'anjamino-output').slice(0, 200);
    const size = Number(input.size) || 0;
    const kind = outputKind(name, input.mime_type || null);
    let outInputId = null;
    try {
      const [outRow] = await db.insert(inputs).values({
        owner_telegram_id: job.owner_telegram_id, chat_id: job.chat_id,
        kind, file_id: null, file_name: name, file_size: size || null,
        mime_type: input.mime_type || null,
        source_message_id: Number(input.message_id) || null,
      }).returning().run();
      outInputId = outRow.id;
    } catch { /* output setting below still records it */ }
    const outKey = `output:${job.id}`;
    await db.delete(settings).where(eq(settings.key, outKey)).run().catch(() => {});
    await db.insert(settings).values({ key: outKey, value: JSON.stringify({
      file_id: null, input_id: outInputId, file_name: name,
      mime_type: input.mime_type || null, file_size: size, kind,
      source_message_id: Number(input.message_id) || null,
    }) }).run().catch(() => {});
    return { ok: true, input_id: outInputId };
  }

  if (action === 'complete') {
    const job = await getJob(input.job_id);
    if (job.status === 'cancelled') return { ok: true, cancelled: true };
    await db.update(jobs).set({ status: 'done', progress: 100, error: null, updated_at: nowSec() })
      .where(eq(jobs.id, job.id)).run();
    await showJob(job, 'done', 100, String(input.message_fa || '').slice(0, 300));
    if (job.chat_id) await api.sendMessage({ chat_id: job.chat_id,
      text: '✅ قدم بعدی رو از پیشنهادهای بالا یا دکمه‌های پایین انتخاب کن.',
      reply_markup: replyKeyboard('done') }).catch(() => {});
    return { ok: true };
  }

  if (action === 'fail') {
    const job = await getJob(input.job_id);
    if (job.status === 'cancelled') return { ok: true, cancelled: true };
    const message = String(input.message_fa || 'نشد رفیق؛ دوباره بفرست.').slice(0, 500);
    await db.update(jobs).set({ status: 'failed', error: String(input.error_code || 'FAILED').slice(0, 100), updated_at: nowSec() })
      .where(eq(jobs.id, job.id)).run();
    await db.delete(uploadChunks).where(eq(uploadChunks.job_id, job.id)).run().catch(() => {});
    await showJob(job, 'failed', job.progress || 0, message);
    if (job.chat_id) await api.sendMessage({ chat_id: job.chat_id,
      text: 'از دکمه‌های پایین دوباره تلاش کن رفیق.',
      reply_markup: replyKeyboard('main') }).catch(() => {});
    return { ok: true };
  }

  throw new EndpointError('unknown action', { code: 'BAD_ACTION' });
}
