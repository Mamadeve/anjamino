'use strict';
/* Anjamino Mini App — AppShell per docs/JELLYKIT-BLUEPRINT.md (Gemini live-site
   analysis): sidebar 248px, topbar 56px, Ctrl+K palette, home/dashboard,
   /tools directory, category hubs, tool-page anatomy, settings.
   Catalog-driven from catalog.json (552 tools, shared with the bot).
   Image/PDF studios + client engines run fully on-device. */
const tg = window.Telegram && window.Telegram.WebApp;
try { if (tg) { tg.ready(); tg.expand(); tg.disableVerticalSwipes && tg.disableVerticalSwipes(); } } catch {}

/* ---------- access + per-account local database ----------
   PUBLIC_ACCESS (temporary, owner decision 2026-12-19): the Mini App is
   open to everyone for public testing. Outside Telegram it runs under a
   per-browser guest account; inside Telegram the Telegram account is used.
   Flip PUBLIC_ACCESS to false to restore the Telegram-only lock (the
   locked screen code below is kept for that). The BOT membership gate is
   separate and unchanged.
   Inside Telegram, clients differ in what they
   expose: some inline-button / Telegram Desktop launches have an empty
   tg.initData, and the SDK script itself can fail to load. So accept ANY
   genuine Telegram launch signal, in order:
     1. a user from tg.initDataUnsafe.user (even if initData is empty),
     2. a user parsed out of tg.initData,
     3. a user parsed out of the tgWebAppData launch parameter
        (URL hash or query — present even when the SDK never loaded),
     4. tg.platform set to anything but 'unknown'
        (the SDK also loads in plain browsers, where platform='unknown'),
     5. a tgWebAppPlatform / tgWebAppData launch parameter.
   Signals 4-5 may carry no user; then the app still opens, under a
   per-platform anonymous namespace, instead of locking a real Telegram
   user out. Outside Telegram none of these exist, so only the locked
   screen renders and the catalog is never fetched. ?dev=1 is honored only
   on localhost. NOTE: this is a client-side gate, not server
   authentication — real auth needs a backend endpoint that validates
   initData's HMAC with the bot token; no such endpoint exists yet. */
const PUBLIC_ACCESS = true;
const IS_LOCALHOST = ['localhost', '127.0.0.1', '::1'].includes(location.hostname);
const DEV_MODE = IS_LOCALHOST &&
  new URLSearchParams(location.search).get('dev') === '1';
function launchParamsFrom(url) {
  /* Telegram appends #tgWebAppData=...&tgWebAppPlatform=... to the launch
     URL; a few clients use the query string instead. Our own router also
     uses the hash (#/tool/...), so only read it when it carries tgWebApp*. */
  const out = new URLSearchParams();
  try {
    const hash = (url.hash || '').replace(/^#/, '');
    if (hash.includes('tgWebApp')) {
      const q = hash.includes('?') ? hash.slice(hash.indexOf('?') + 1) : hash;
      for (const [k, v] of new URLSearchParams(q)) out.set(k, v);
    }
    for (const [k, v] of new URLSearchParams(url.search || ''))
      if (k.startsWith('tgWebApp') && !out.has(k)) out.set(k, v);
  } catch {}
  return out;
}
function userFromInitData(raw) {
  if (!raw || typeof raw !== 'string') return null;
  try {
    const user = new URLSearchParams(raw).get('user');
    const parsed = user && JSON.parse(user);
    return parsed && typeof parsed === 'object' ? parsed : null;
  } catch { return null; }
}
function validTgUser(u) {
  return u && Number.isSafeInteger(Number(u.id)) && Number(u.id) > 0 ? u : null;
}
/* Telegram may include photo_url in the WebApp user object (only when
   the bot is allowed to see it). Accept https URLs only; anything else
   falls back to the initials avatar. */
function validPhotoUrl(raw) {
  if (!raw || typeof raw !== 'string' || raw.length > 2048) return '';
  try {
    const url = new URL(raw);
    return url.protocol === 'https:' ? url.href : '';
  } catch { return ''; }
}
const launch = launchParamsFrom(location);
const hashInitData = launch.get('tgWebAppData') || '';
const tgUser = validTgUser(tg && tg.initDataUnsafe && tg.initDataUnsafe.user) ||
  validTgUser(userFromInitData(tg && tg.initData)) ||
  validTgUser(userFromInitData(hashInitData));
const tgPlatform = String((tg && tg.platform) ||
  launch.get('tgWebAppPlatform') || '').trim().toLowerCase();
const inTelegram = Boolean(tgUser) || Boolean(hashInitData) ||
  (tgPlatform !== '' && tgPlatform !== 'unknown');
function guestAccount() {
  let gid = '';
  try {
    gid = localStorage.getItem('anjamino:guest-id') || '';
    if (!/^[a-z0-9-]{8,64}$/.test(gid)) {
      gid = 'g-' + Array.from(crypto.getRandomValues(new Uint8Array(8)),
        (b) => b.toString(16).padStart(2, '0')).join('');
      localStorage.setItem('anjamino:guest-id', gid);
    }
  } catch { gid = 'guest'; }
  return { id: 'guest-' + gid, name: 'مهمان', username: '', language: '', photoUrl: '', guest: true };
}
const ACCOUNT = DEV_MODE
  ? { id: 'dev', name: 'Local Dev', username: 'localhost', photoUrl: '', dev: true }
  : (tgUser
    ? { id: String(tgUser.id),
        name: [tgUser.first_name, tgUser.last_name].filter(Boolean).join(' ') || 'Telegram',
        username: tgUser.username || '', language: tgUser.language_code || '',
        photoUrl: validPhotoUrl(tgUser.photo_url) }
    : (inTelegram
      ? { id: 'tg-anon-' + (tgPlatform.replace(/[^a-z0-9_-]/g, '') || 'telegram'),
          name: 'Telegram', username: '', language: '', photoUrl: '', anonymous: true }
      : (PUBLIC_ACCESS ? guestAccount() : null)));
const AUTHORIZED = Boolean(ACCOUNT);
const NS = ACCOUNT ? `anjamino:${ACCOUNT.id}:` : '';
const nsKey = (k) => NS + k;
const $ = (id) => document.getElementById(id);
const esc = (s) => String(s ?? '').replace(/[&<>"']/g,
  (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
/* Catalog titles/descriptions are Latin text inside an RTL shell: isolate
   each run so trailing punctuation (., (), %) stays with its own text
   instead of jumping to the wrong end of the line. */
const bdi = (s) => `<bdi>${esc(s)}</bdi>`;
/* Settings profile picture: the Telegram photo_url when Telegram sent
   one, otherwise an initials avatar (first letters of first + last
   name). The initials stay underneath the photo, so a photo that fails
   to load simply reveals them (wireAvatarFallback removes the img). */
function accountInitials() {
  const parts = String(ACCOUNT?.name || '').trim().split(/\s+/).filter(Boolean);
  const letters = parts.slice(0, 2)
    .map((p) => Array.from(p.replace(/^[^\p{L}\p{N}]+/u, ''))[0])
    .filter(Boolean);
  if (letters.length) return letters.join('').toUpperCase();
  const user = Array.from(String(ACCOUNT?.username || ''))[0];
  return user ? user.toUpperCase() : '🧰';
}
function avatarHtml() {
  const initials = accountInitials();
  const photo = ACCOUNT?.photoUrl
    ? `<img class="avatar-img" src="${esc(ACCOUNT.photoUrl)}" alt=""
        referrerpolicy="no-referrer" decoding="async">`
    : '';
  return `<div class="avatar${Array.from(initials).length > 1 ? ' avatar-2' : ''}" aria-hidden="true">` +
    `<span class="avatar-initials">${esc(initials)}</span>${photo}</div>`;
}
function wireAvatarFallback(root) {
  const img = root && root.querySelector('.avatar-img');
  if (!img) return;
  const drop = () => img.remove(); /* initials underneath take over */
  img.addEventListener('error', drop, { once: true });
  if (img.complete && img.naturalWidth === 0) drop();
}

/* ---------- bot connection (@AnjaminoToolsBot) + bridge ----------
   Bridge: POST /api/bridge (Cloudflare Pages _worker.js proxies to the
   bot's tgcloud endpoint) with Authorization: TMA <base64(initData)>.
   The server validates initData's HMAC with the bot token, so bridge
   actions are real per-account operations, unlike the client-side gate.
   If the HTTP route is unreachable (no proxy deployed yet, network
   failure), fall back to tg.Serverless.call('bridge', payload) when the
   client exposes it. Application errors (expired handoff, wrong owner,
   auth) are never retried through the fallback: they are answers, and
   retrying could duplicate a send. Guests / public-web visitors have no
   initData, so bridge actions honestly report that they need Telegram. */
const BOT_USERNAME = 'AnjaminoToolsBot';
let toastTimer = 0;
function toast(msg) {
  let el = document.getElementById('toast');
  if (!el) {
    el = document.createElement('div');
    el.id = 'toast'; el.className = 'toast'; el.setAttribute('role', 'status');
    document.body.appendChild(el);
  }
  el.textContent = msg; el.hidden = false;
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => { el.hidden = true; }, 3400);
}
async function copyText(text) {
  try { await navigator.clipboard.writeText(text); return true; } catch {}
  try {
    const ta = document.createElement('textarea');
    ta.value = text; ta.style.position = 'fixed'; ta.style.opacity = '0';
    document.body.appendChild(ta); ta.select();
    const ok = document.execCommand('copy'); ta.remove(); return ok;
  } catch { return false; }
}
function botToolUrl(tool) {
  const id = typeof tool === 'string' ? tool : tool.id;
  return `https://t.me/${BOT_USERNAME}?start=tool_${encodeURIComponent(id)}`;
}
function openTelegramUrl(url) {
  try {
    if (tg && tg.openTelegramLink) { tg.openTelegramLink(url); return; }
  } catch {}
  window.open(url, '_blank', 'noopener');
}
function openInBot(tool) { openTelegramUrl(botToolUrl(tool)); }
function openBotChat() { openTelegramUrl(`https://t.me/${BOT_USERNAME}`); }

const initDataRaw = () => (tg && tg.initData) || hashInitData || '';
function bridgeAvailable() {
  return Boolean(initDataRaw()) && Boolean(ACCOUNT) &&
    !ACCOUNT.guest && !ACCOUNT.dev;
}
function bridgeError(code, status, message) {
  const e = new Error(message || code || 'bridge_error');
  e.code = code || ''; e.status = status || 0; e.isBridgeError = true;
  return e;
}
function unwrapBridge(data, status) {
  if (!data || typeof data !== 'object')
    throw bridgeError('bad_response', status);
  const code = data.code || data.error_type ||
    (data.error && typeof data.error === 'object' ? data.error.code : data.error) || '';
  if (data.ok === false || (status >= 400 && code))
    throw bridgeError(String(code || 'http_' + status),
      status || Number(data.error_code) || 0,
      typeof data.message === 'string' ? data.message
        : typeof data.description === 'string' ? data.description
        : (data.error && typeof data.error.message === 'string'
          ? data.error.message : ''));
  /* The HTTP tgcloud endpoint wraps endpoint returns Bot-API style as
     {ok:true,result:{...}}; Serverless.call may add another result layer
     ({result:{...},time,log}), and older shapes used {ok,data:{...}}.
     Unwrap object wrappers recursively. A string `data` field is a
     base64 chunk, not a wrapper, so keep it as-is. Without the result
     unwrap, handoff_info looked empty (anjamino-file, no size) and
     handoff_chunk had no visible data_b64, so a fresh photo was
     misreported as expired. */
  for (const key of ['result', 'data']) {
    const inner = data[key];
    if (inner && typeof inner === 'object' && !Array.isArray(inner)) {
      const unwrapped = unwrapBridge(inner, status);
      return { ...data, ...unwrapped, ok: unwrapped.ok ?? data.ok };
    }
  }
  return data;
}
async function bridgeViaServerless(payload) {
  const call = tg && tg.Serverless && tg.Serverless.call;
  if (typeof call !== 'function') return null;
  let res = await call.call(tg.Serverless, 'bridge', payload);
  if (typeof res === 'string') {
    try { res = JSON.parse(res); } catch { return null; }
  }
  if (!res || typeof res !== 'object') return null;
  return unwrapBridge(res, 200);
}
async function bridge(action, params = {}, timeoutMs = 30000) {
  if (!bridgeAvailable()) throw bridgeError('guest', 0);
  const payload = { action, ...params };
  let transportFailed = false;
  try {
    const ctl = new AbortController();
    const timer = setTimeout(() => ctl.abort(), timeoutMs);
    let res;
    try {
      res = await fetch('/api/bridge', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: 'TMA ' + btoa(unescape(encodeURIComponent(initDataRaw()))),
        },
        body: JSON.stringify(payload),
        signal: ctl.signal,
      });
    } finally { clearTimeout(timer); }
    const text = await res.text();
    let data = null;
    try { data = JSON.parse(text); } catch {}
    if (!data) {
      /* No JSON: the proxy route is missing (static host 404 page) or an
         upstream HTML error — a transport problem, fallback may work. */
      if ([404, 405, 501, 502, 503].includes(res.status))
        transportFailed = true;
      else throw bridgeError('bad_response', res.status);
    } else if (res.status >= 500) {
      transportFailed = true; /* upstream/proxy failure: try Serverless */
    } else {
      return unwrapBridge(data, res.status);
    }
  } catch (e) {
    if (e && e.isBridgeError) throw e;
    transportFailed = true; /* network error / timeout / abort */
  }
  if (transportFailed) {
    const via = await bridgeViaServerless(payload).catch((e) => {
      if (e && e.isBridgeError) throw e;
      return null;
    });
    if (via) return via;
    throw bridgeError('unreachable', 0);
  }
  throw bridgeError('unreachable', 0);
}
function bridgeErrText(e) {
  const code = String((e && e.code) || '').toLowerCase();
  const status = (e && e.status) || 0;
  if (code === 'guest') return t().guestBot;
  if (/not_member|membership/.test(code)) return t().notMember;
  if (status === 410 || /expired|not_found|gone|no_handoff/.test(code))
    return t().handoffExpired;
  if (status === 403 || /not_owner|owner|forbidden/.test(code))
    return t().handoffOwner;
  if (status === 401 || /unauthor|auth|initdata|signature/.test(code))
    return t().bridgeAuth;
  if (/too_big|too_large/.test(code) || status === 413) return t().tooLarge;
  /* Server messages are friendly Persian; use them as-is in fa UI. */
  const msg = e && e.message && e.message !== code ? e.message : '';
  if (lang === 'fa' && msg && msg.length <= 160) return msg;
  return t().bridgeFail;
}
const humanSize = (n) => {
  const v = Number(n) || 0;
  if (v < 1024) return `${faNum(v)} B`;
  if (v < 1024 * 1024) return `${faNum((v / 1024).toFixed(1))} KB`;
  return `${faNum((v / 1024 / 1024).toFixed(1))} MB`;
};
function bytesToB64(buf) {
  const bytes = new Uint8Array(buf);
  let bin = '';
  for (let i = 0; i < bytes.length; i += 0x8000)
    bin += String.fromCharCode(...bytes.subarray(i, i + 0x8000));
  return btoa(bin);
}
function b64ToBytes(b64) {
  const bin = atob(String(b64).replace(/\s/g, ''));
  const bytes = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
  return bytes;
}
/* Progress row inside a CTA/banner container (markup from botCtaHtml /
   handoff banner); pct null hides it. */
function setBotProgress(root, pct, label) {
  const box = root && root.querySelector('.bot-progress');
  if (!box) return;
  if (pct === null || pct === undefined) { box.hidden = true; return; }
  box.hidden = false;
  const bar = box.querySelector('i');
  if (bar) bar.style.width = Math.max(0, Math.min(100, pct)) + '%';
  const cap = box.querySelector('span');
  if (cap) cap.textContent = label || '';
}
const progressHtml = `<div class="bot-progress" hidden>
  <div class="bot-progress-bar"><i></i></div><span></span></div>`;

/* Native Telegram download: park the blob on the Mini App's own
   /api/file route (edge cache, unguessable token, 1h), then hand the
   HTTPS URL to WebApp.downloadFile so Telegram saves it to the phone.
   Resolves false when the API is missing or the user declines. */
async function nativeDownload(blob, name) {
  if (!tg || typeof tg.downloadFile !== 'function') return false;
  const headers = {
    'Content-Type': blob.type || 'application/octet-stream',
    'X-File-Name': encodeURIComponent(name || 'anjamino-output'),
  };
  if (initDataRaw())
    headers.Authorization =
      'TMA ' + btoa(unescape(encodeURIComponent(initDataRaw())));
  const res = await fetch('/api/file', { method: 'POST', headers, body: blob });
  const data = await res.json().catch(() => null);
  if (!res.ok || !data || !data.url) return false;
  return new Promise((resolve) => {
    let done = false;
    const finish = (ok) => { if (!done) { done = true; resolve(!!ok); } };
    try {
      tg.downloadFile({ url: data.url, file_name: name || 'anjamino-output' },
        finish);
    } catch { finish(false); }
    setTimeout(() => finish(false), 45000);
  });
}

/* ---------- capture: selected files + download outputs ----------
   Studios produce downloads through blob: anchors and take input through
   file inputs, without telling the shell. Intercept both so "send to
   bot chat" can offer the current selected file or the last output. */
const blobUrlMap = new Map(); /* object URL -> Blob */
const lastSelectedByTool = new Map(); /* tool id -> {files, at} */
const lastOutputByTool = new Map(); /* tool id -> {blob, name, at} */
const lastTextByTool = new Map(); /* tool id -> {text, at} */
const currentToolId = () =>
  (routeState && routeState.tool && routeState.tool.id) || '';
try {
  const origCreate = URL.createObjectURL.bind(URL);
  const origRevoke = URL.revokeObjectURL.bind(URL);
  URL.createObjectURL = (obj) => {
    const url = origCreate(obj);
    if (obj instanceof Blob) {
      blobUrlMap.set(url, obj);
      if (blobUrlMap.size > 64)
        blobUrlMap.delete(blobUrlMap.keys().next().value);
    }
    return url;
  };
  URL.revokeObjectURL = (url) => {
    /* Keep the blob reachable for send-to-bot even after the studio
       revokes its URL; the map above is capped. */
    origRevoke(url);
  };
} catch {}
function recordSelected(files) {
  const list = [...(files || [])].filter((f) => f instanceof Blob);
  if (!list.length) return;
  lastSelectedByTool.set(currentToolId(), { files: list, at: Date.now() });
}
document.addEventListener('change', (e) => {
  if (e.target && e.target.matches &&
      e.target.matches('input[type=file]'))
    recordSelected(e.target.files);
}, true);
document.addEventListener('drop', (e) => {
  if (e.dataTransfer) recordSelected(e.dataTransfer.files);
}, true);
document.addEventListener('paste', (e) => {
  if (e.clipboardData) recordSelected(e.clipboardData.files);
}, true);
document.addEventListener('click', (e) => {
  const a = e.target && e.target.closest && e.target.closest('a');
  if (!a) return;
  const href = a.getAttribute('href') || '';
  const name = a.getAttribute('download') || '';
  const isDownload = name || a.hasAttribute('download');
  if (!isDownload) return;
  const deliver = (blob, fname) => {
    lastOutputByTool.set(currentToolId(),
      { blob, name: fname, at: Date.now() });
    /* Mini App-first: a user who started in the Mini App finishes in
       the Mini App. Telegram WebView silently ignores blob:/data:
       anchor downloads, so exports go through the native
       WebApp.downloadFile API (blob parked briefly on the Mini App's
       own /api/file route) and land on the phone — no bot chat, even
       for a file that arrived via bot handoff. A file goes to the bot
       only when the user explicitly taps send/continue-in-bot, and
       then the bot resumes from that stage (continue panel).
       Secure-local tools never upload: their secret stays on-device
       and the plain anchor is left alone. */
    const tool = routeState && routeState.tool;
    if (!inTelegram || !tg || !tool || tool.surface === 'secure-local' ||
        (tg.isVersionAtLeast && !tg.isVersionAtLeast('8.0'))) return;
    e.preventDefault();
    e.stopPropagation();
    toast(t().downloadingFile);
    nativeDownload(blob, fname)
      .then((ok) => toast(ok ? t().downloadedPhone : t().downloadFail))
      .catch(() => toast(t().downloadFail));
  };
  if (href.startsWith('blob:')) {
    const blob = blobUrlMap.get(href);
    if (blob) deliver(blob, name || 'anjamino-output');
  } else if (href.startsWith('data:') && name &&
             href.length < 32 * 1024 * 1024) {
    const tool = routeState && routeState.tool;
    if (tg && tool && tool.surface !== 'secure-local') {
      e.preventDefault(); e.stopPropagation();
    }
    fetch(href).then((r) => r.blob())
      .then((blob) => deliver(blob, name)).catch(() => {});
  }
}, true);

/* ---------- bridge state (recent bot files/jobs, favorites) ---------- */
let bridgeState = null;
let bridgeStatePromise = null;
function applyBridgeFavorites(state) {
  const remote = state && (state.favorites || state.favs);
  if (!Array.isArray(remote)) return;
  const remoteIds = remote
    .map((x) => (x && typeof x === 'object'
      ? (x.catalog_id || x.id || x.tool_id) : x))
    .filter(Boolean).map(String);
  const merged = [...new Set([...remoteIds, ...favs])];
  if (merged.length !== favs.length) {
    favs = merged;
    store.set('favorites', favs);
    if (catalog.tools.length) renderSidebar();
  }
}
function fetchBridgeState(force = false) {
  if (!bridgeAvailable()) return Promise.resolve(null);
  if (bridgeState && !force) return Promise.resolve(bridgeState);
  if (bridgeStatePromise && !force) return bridgeStatePromise;
  bridgeStatePromise = bridge('state')
    .then((res) => {
      bridgeState = (res && res.state) || res || {};
      applyBridgeFavorites(bridgeState);
      return bridgeState;
    })
    .catch(() => { bridgeStatePromise = null; return null; });
  return bridgeStatePromise;
}
async function bridgeBoot() {
  if (!bridgeAvailable()) return; /* guest/public: stay silent until a CTA */
  try { await bridge('ping'); } catch { return; }
  const state = await fetchBridgeState();
  /* Handoff token without a tool (bot could not deep-link the tool):
     ask the bridge which tool the file belongs to, then go there. */
  const h = getHandoffAny();
  if (h && !h.tool) {
    try {
      const info = await bridge('handoff_info', { token: h.token });
      const toolId = (info.tool && info.tool.catalog_id) ||
        (info.handoff && info.handoff.catalog_id) ||
        info.catalog_id || info.tool_id;
      if (toolId && byId(toolId)) {
        setHandoffToken(h.token, toolId);
        location.hash = '#/tool/' + toolId;
      }
    } catch {}
  }
  return state;
}

/* ---------- send result / file to the bot chat ---------- */
const SEND_RESULT_CAP = 50000; /* server rejects longer results */
async function sendToChat(tool, text) {
  const id = typeof tool === 'string' ? tool : (tool && tool.id);
  const toolObj = (tool && typeof tool === 'object') ? tool : byId(id);
  const result = String(text ?? '');
  if (!result.trim()) { toast(t().noResult); return false; }
  if (id) lastTextByTool.set(id, { text: result, at: Date.now() });
  /* Secure-local tools: the secret never leaves the device, not even to
     the bot chat. Copy is the only way out. */
  if (toolObj && toolObj.surface === 'secure-local') {
    toast(await copyText(result) ? t().copied : t().copyFail);
    return false;
  }
  if (bridgeAvailable()) {
    const clipped = result.slice(0, SEND_RESULT_CAP);
    try {
      await bridge('send_result', {
        tool: id, tool_id: id, text: clipped, result: clipped,
        truncated: result.length > SEND_RESULT_CAP,
      });
      toast(result.length > SEND_RESULT_CAP ? t().sentTruncated : t().sentChat);
      return true;
    } catch (e) {
      if (e && e.code !== 'unreachable') { toast(bridgeErrText(e)); return false; }
      /* unreachable: fall through to sendData/copy below */
    }
  }
  /* sendData only reaches the bot when the Mini App was opened from a
     reply-keyboard button and caps at ~4 KB; failure falls back to copy. */
  const payload = JSON.stringify({ tool: id, result });
  if (tg && tg.sendData && new Blob([payload]).size <= 4000) {
    try { tg.sendData(payload); toast(t().sentChat); return true; } catch {}
  }
  toast(await copyText(result) ? t().copied : t().copyFail);
  return false;
}
const UPLOAD_CHUNK = 768 * 1024; /* server chunk_bytes; begin may override */
const UPLOAD_MAX = 20 * 1024 * 1024; /* bridge upload/handoff cap */
async function uploadBlobToBot(tool, blob, name, onProgress) {
  if (blob.size > UPLOAD_MAX) throw bridgeError('too_large', 413);
  const mime = blob.type || 'application/octet-stream';
  const begin = await bridge('upload_start', {
    tool: tool.id, tool_id: tool.id, name, filename: name, file_name: name,
    size: blob.size, mime, mime_type: mime, type: mime,
    purpose: 'send_to_chat',
  });
  const uploadId = begin.upload_id || begin.uploadId || begin.id || begin.token;
  if (!uploadId) throw bridgeError('bad_response', 0);
  /* Chunk size is server-dictated: it validates each chunk's exact
     decoded length against its own chunk_bytes. */
  const chunkSize = Number(begin.chunk_bytes) || UPLOAD_CHUNK;
  const chunks = Number(begin.total_chunks) ||
    Math.max(1, Math.ceil(blob.size / chunkSize));
  for (let index = 0; index < chunks; index++) {
    const offset = index * chunkSize;
    const slice = blob.slice(offset, offset + chunkSize);
    const data = bytesToB64(await slice.arrayBuffer());
    await bridge('upload_chunk', {
      upload_id: uploadId, id: uploadId, idx: index, index, offset,
      data_b64: data, data, chunk: data,
    }, 60000);
    if (onProgress)
      onProgress(Math.min(blob.size, offset + slice.size), blob.size);
  }
  return bridge('upload_finish', {
    upload_id: uploadId, id: uploadId, tool: tool.id, tool_id: tool.id,
    name, filename: name, size: blob.size, mime, type: mime, chunks,
    purpose: 'send_to_chat',
  }, 60000);
}
function scanTextResult() {
  const body = $('toolBody');
  if (!body) return '';
  let best = '';
  body.querySelectorAll('.out, [data-result], output, textarea[readonly]')
    .forEach((el) => {
      const text = (el.value !== undefined && el.tagName === 'TEXTAREA'
        ? el.value : el.textContent || '').trim();
      if (text.length > best.length) best = text;
    });
  return best;
}
/* Send whatever the user most recently produced/selected in this tool:
   the fresher of (selected input file, downloaded output), else the
   text result on screen. */
async function sendCurrentToBot(tool, root) {
  if (tool.surface === 'secure-local') { toast(t().secureNoSend); return; }
  if (!bridgeAvailable()) { toast(t().guestBot); return; }
  const selected = lastSelectedByTool.get(tool.id);
  const output = lastOutputByTool.get(tool.id);
  const files = [];
  if (output && (!selected || output.at >= selected.at))
    files.push({ blob: output.blob, name: output.name });
  else if (selected)
    selected.files.forEach((f) =>
      files.push({ blob: f, name: f.name || 'anjamino-file' }));
  if (!files.length) {
    const text = scanTextResult() ||
      (lastTextByTool.get(tool.id) || {}).text || '';
    if (text.trim()) { await sendToChat(tool, text); return; }
    toast(t().noSendable);
    return;
  }
  const total = files.reduce((a, f) => a + f.blob.size, 0);
  let done = 0;
  try {
    for (const f of files) {
      const base = done;
      await uploadBlobToBot(tool, f.blob, f.name, (sent) => {
        setBotProgress(root, total ? (base + sent) / total * 100 : 100,
          `${t().sendingBot} ${bdiText(f.name)} · ` +
          `${humanSize(base + sent)} / ${humanSize(total)}`);
      });
      done += f.blob.size;
    }
    setBotProgress(root, 100, t().sentBotFile);
    toast(t().sentBotFile);
    fetchBridgeState(true);
    setTimeout(() => setBotProgress(root, null), 2600);
  } catch (e) {
    setBotProgress(root, null);
    toast(bridgeErrText(e));
  }
}
/* Plain-text bdi for progress labels (textContent, so no esc needed). */
const bdiText = (s) => '\u2066' + String(s ?? '') + '\u2069';
/* Continue in the bot: bridge open_tool asks the bot to post this tool's
   panel in the chat; any failure falls back to the start deep link. */
async function openToolInBot(tool) {
  if (!bridgeAvailable()) { toast(t().guestBot); openInBot(tool); return; }
  try {
    const res = await bridge('open_tool', { tool: tool.id, tool_id: tool.id });
    toast(t().openedBot);
    openTelegramUrl(res.url || res.deep_link || res.link ||
      `https://t.me/${BOT_USERNAME}`);
  } catch { openInBot(tool); }
}
/* Deep links: ?tool=<id>, ?start=tool_<id>, tg start_param tool_<id>,
   and bot handoff ?handoff=<token>&tool=<id> (token kept in sessionStorage
   only, stripped from the URL; the file is fetched via the bridge). */
function parseLaunchParams() {
  const q = new URLSearchParams(location.search);
  const startParam = (tg && tg.initDataUnsafe && tg.initDataUnsafe.start_param) ||
    new URLSearchParams(hashInitData).get('start_param') || '';
  let toolId = q.get('tool') || '';
  const start = q.get('start') || '';
  if (!toolId && start.startsWith('tool_')) toolId = start.slice(5);
  if (!toolId && startParam.startsWith('tool_')) toolId = startParam.slice(5);
  let handoff = q.get('handoff') || '';
  if (!handoff && start.startsWith('handoff_')) handoff = start.slice(8);
  if (!handoff && startParam.startsWith('handoff_'))
    handoff = startParam.slice(8);
  if (handoff) {
    try {
      sessionStorage.setItem(nsKey('handoff'),
        JSON.stringify({ token: handoff, tool: toolId || null, at: Date.now() }));
      q.delete('handoff');
      const qs = q.toString();
      history.replaceState(null, '',
        location.pathname + (qs ? '?' + qs : '') + location.hash);
    } catch {}
  }
  return { toolId, handoff };
}
const launchParams = AUTHORIZED ? parseLaunchParams() : { toolId: '', handoff: '' };
function getHandoffAny() {
  try {
    const h = JSON.parse(sessionStorage.getItem(nsKey('handoff')) || 'null');
    if (h && h.token) return h;
  } catch {}
  return null;
}
function getHandoff(tool) {
  const h = getHandoffAny();
  return h && (!h.tool || h.tool === tool.id) ? h : null;
}
function setHandoffToken(token, toolId) {
  try {
    sessionStorage.setItem(nsKey('handoff'),
      JSON.stringify({ token, tool: toolId || null, at: Date.now() }));
  } catch {}
}
function clearHandoff() {
  try { sessionStorage.removeItem(nsKey('handoff')); } catch {}
}
function toolCtx(tool) {
  return {
    tool, lang, tg, botUsername: BOT_USERNAME, toast, copyText,
    openInBot: () => openToolInBot(tool),
    sendToChat: (a, b) => (typeof a === 'string' && b === undefined)
      ? sendToChat(tool, a) : sendToChat(a || tool, b),
    sendFileToBot: (blob, name) => bridgeAvailable()
      ? uploadBlobToBot(tool, blob, name || 'anjamino-output')
      : Promise.reject(bridgeError('guest', 0)),
    bridge, bridgeAvailable,
    handoff: getHandoff(tool),
    isFav: () => favs.includes(tool.id),
    toggleFav: () => toggleFav(tool.id),
  };
}

/* ---------- categories (blueprint order, pastel tokens, featured) ---------- */
const CATS = [
  { slug: 'images', key: 'Image tools', fa: 'عکس', en: 'Images', icon: '🖼️', color: 'var(--coral)',
    descFa: 'ویرایش، تبدیل و بهینه‌سازی عکس روی گوشی', descEn: 'Edit, convert, optimize and transform images locally.',
    featured: ['photo-editor', 'screenshot-studio', 'image-compress'] },
  { slug: 'pdf', key: 'PDF tools', fa: 'PDF', en: 'PDF', icon: '📄', color: 'var(--coral)',
    descFa: 'کار با PDF با حریم خصوصی کامل', descEn: 'Work with PDFs privately. Merge, split, organize, sign and convert.',
    featured: ['pdf-editor', 'pdf-studio', 'pdf-merge'] },
  { slug: 'data', key: 'Data tools', fa: 'داده', en: 'Data', icon: '📊', color: 'var(--cyan)',
    descFa: 'کاوش، پاک‌سازی و تبدیل CSV و JSON', descEn: 'Explore, clean, chart and convert CSV and JSON.',
    featured: ['csv-studio', 'json-studio', 'mock-data-generator'] },
  { slug: 'developer', key: 'Developer tools', fa: 'توسعه‌دهنده', en: 'Developer', icon: '💻', color: 'var(--lavender)',
    descFa: 'قالب‌بندی، کدگذاری و ابزار برنامه‌نویس', descEn: 'Formatters, encoders, decoders, generators and references.',
    featured: ['regex-tester', 'diff-checker', 'color-tools'] },
  { slug: 'text', key: 'Text tools', fa: 'متن', en: 'Text', icon: '✍️', color: 'var(--mint)',
    descFa: 'نوشتن، پاک‌سازی، شمارش و تبدیل متن', descEn: 'Write, clean, count and transform text.',
    featured: ['markdown-editor', 'text-cleaner', 'word-counter'] },
  { slug: 'design', key: 'Design tools', fa: 'طراحی', en: 'Design', icon: '🎨', color: 'var(--pink)',
    descFa: 'رنگ، گرادیان، CSS و تایپوگرافی', descEn: 'Color, gradients, CSS, SVG and typography.',
    featured: ['color-tools', 'gradient-generator', 'contrast-checker'] },
  { slug: 'files', key: 'File tools', fa: 'فایل', en: 'Files', icon: '🗂️', color: 'var(--tan)',
    descFa: 'بررسی، آرشیو و مقایسه فایل‌ها', descEn: 'Inspect, archive, rename, compare and analyze files.',
    featured: ['file-inspector', 'zip-tool'] },
  { slug: 'utilities', key: 'Utilities', fa: 'ابزارهای کاربردی', en: 'Utilities', icon: '🧮', color: 'var(--acid)',
    descFa: 'تبدیل واحد و ماشین‌حساب‌های روزمره', descEn: 'Unit converters and everyday calculators.',
    featured: ['qr-generator', 'unit-converter', 'compound-interest'] },
  { slug: 'business', key: 'Business tools', fa: 'کسب‌وکار', en: 'Business', icon: '🧾', color: 'var(--orange)',
    descFa: 'فاکتور، رسید و اعداد کسب‌وکار', descEn: 'Invoices, receipts, quotes and the numbers behind a business.',
    featured: ['invoice-generator', 'receipt-generator', 'profit-margin'] },
  { slug: 'social', key: 'Social media tools', fa: 'شبکه‌های اجتماعی', en: 'Social', icon: '📱', color: 'var(--magenta)',
    descFa: 'عکس پست، کپشن و هشتگ هر پلتفرم', descEn: 'Post images, captions, hashtags and character limits.',
    featured: ['social-image-maker', 'caption-formatter', 'hashtag-formatter'] },
  { slug: 'security', key: 'Privacy & security', fa: 'حریم و امنیت', en: 'Privacy & Security', icon: '🔐', color: 'var(--blue)',
    descFa: 'رمز، حذف متادیتا و سانسور امن', descEn: 'Passwords, secrets, metadata removal and redaction.',
    featured: ['password-generator', 'exif-remover', 'text-redactor'] },
  { slug: 'media', key: 'Media tools', fa: 'رسانه', en: 'Media', icon: '🎬', color: 'var(--rose)',
    descFa: 'بررسی و برش صدا، فریم ویدیو و GIF', descEn: 'Inspect and trim audio, extract video frames, make GIFs.',
    featured: ['audio-trimmer', 'video-trim', 'extract-audio'] },
];
const CAT_BY_KEY = Object.fromEntries(CATS.map((c) => [c.key, c]));
const CAT_BY_SLUG = Object.fromEntries(CATS.map((c) => [c.slug, c]));
const TOP_TOOLS = ['photo-editor', 'pdf-editor', 'screenshot-studio', 'image-compress',
  'pdf-studio', 'pdf-merge', 'pdf-compress', 'password-generator', 'invoice-generator',
  'image-convert', 'social-image-maker', 'csv-studio', 'color-tools', 'gradient-generator',
  'regex-tester', 'qr-generator', 'receipt-generator', 'file-inspector', 'markdown-editor', 'word-counter'];
const QUICK_ACTIONS = ['image-compress', 'pdf-merge', 'qr-generator', 'password-generator',
  'word-counter', 'color-tools', 'invoice-generator', 'regex-tester', 'unit-converter',
  'image-convert', 'pdf-compress', 'text-cleaner'];
const COMMON_TASKS = [
  ['🖼️', 'عکس رو کوچیک کن', 'Shrink an image', 'image-compress'],
  ['📄', 'PDFها رو یکی کن', 'Merge PDFs', 'pdf-merge'],
  ['🔳', 'QR بساز', 'Make a QR code', 'qr-generator'],
  ['🧾', 'فاکتور بزن', 'Create an invoice', 'invoice-generator'],
  ['🔐', 'رمز قوی بساز', 'Generate a password', 'password-generator'],
  ['🎨', 'رنگ انتخاب کن', 'Pick a color', 'color-tools'],
  ['✂️', 'عکس رو برش بزن', 'Crop a photo', 'image-crop'],
  ['📊', 'CSV رو بررسی کن', 'Analyze a CSV', 'csv-studio'],
  ['🔤', 'کلمات رو بشمار', 'Count words', 'word-counter'],
  ['🎵', 'صدای ویدیو رو بگیر', 'Extract audio', 'extract-audio'],
  ['🧮', 'درصد حساب کن', 'Calculate percent', 'percentage-calculator'],
];

/* ---------- i18n ---------- */
const I18N = {
  fa: { dir: 'rtl', brand: 'انجامینو', tag: 'بفرست، انجامش می‌دم.', home: 'خانه',
    allTools: 'همه ابزارها', about: 'درباره', recent: 'اخیر', favorites: 'محبوب‌ها',
    tools: 'ابزارها', settings: 'تنظیمات', searchAll: 'جستجوی همه‌چیز',
    hero: (n) => `${n} ابزار رایگان`, heroSub: 'همه‌چیز روی گوشی خودت انجام می‌شه؛ فایلت هیچ‌وقت از گوشی بیرون نمی‌ره. بدون ثبت‌نام، بدون واترمارک، بدون محدودیت.',
    dropTitle: 'فایل رو بنداز اینجا', dropSub: 'یا انتخاب کن، یا پیست کن', choose: 'انتخاب فایل', paste: 'پیست',
    quick: 'دسترسی سریع', recentT: 'ابزارهای اخیر', favT: 'محبوب‌ها', top: 'پرمصرف‌ترین‌ها',
    common: 'کارهای رایج', cats: 'دسته‌بندی‌ها', local: 'محلی',
    runsLocal: 'روی همین دستگاه اجرا می‌شه · چیزی آپلود نمی‌شه',
    phone: 'روی گوشی', worker: 'در ربات', miniapp: 'مینی‌اپ', excluded: 'در دسترس نیست', secure: 'فقط محلی',
    empty: 'ابزاری پیدا نشد رفیق.', emptyFav: 'هنوز ابزاری رو محبوب نکردی؛ روی ستاره هر ابزار بزن.',
    emptyRecent: 'هنوز ابزاری استفاده نکردی.',
    directory: (n) => `هر ${n} ابزار`, glance: 'دسته‌بندی‌ها در یک نگاه',
    catCol: 'دسته', toolsCol: 'ابزار', coversCol: 'چه کارهایی', mostCol: 'پرمصرف‌ترین',
    featured: 'ویژه', popular: 'محبوب', allOf: (c) => `همه ابزارهای ${c}`,
    filter: (n) => `فیلتر ${n} ابزار…`, worksWith: 'کار می‌کنه با',
    sortRec: 'پیشنهادی', sortPop: 'محبوب', sortRecent: 'اخیراً استفاده‌شده', sortAZ: 'الفبایی',
    related: 'ابزارهای مرتبط', howTo: 'چطور کار می‌کنه', faq: 'پرسش‌های رایج',
    step1: 'فایل یا متن رو وارد کن', step1d: 'از گوشی انتخاب کن یا بنداز و رها کن؛ چیزی آپلود نمی‌شه.',
    step2: 'تنظیمش کن', step2d: 'گزینه‌ها رو با پیش‌نمایش زنده تغییر بده.',
    step3: 'خروجی بگیر', step3d: 'دانلود کن یا مستقیم به چت بفرست.',
    faq1: 'فایلم آپلود می‌شه؟', faq1a: 'نه. پردازش روی گوشی خودت انجام می‌شه و فایل از دستگاه بیرون نمی‌ره.',
    faq2: 'رایگانه؟', faq2a: 'آره، بدون ثبت‌نام و بدون واترمارک.',
    run: 'انجامش بده', copy: 'کپی', send: 'ارسال به چت', download: 'دانلود',
    continueBot: 'ادامه در ربات 🤖',
    continueBotHint: 'همین فایل یا نتیجه رو به چت ربات بفرست، یا اونجا ادامه بده.',
    continueBotHintSecure: 'بدون فرستادن رازت؛ ربات فقط راهنماییت می‌کنه.',
    copied: 'کپی شد ✓', copyFail: 'کپی نشد؛ دستی کپی کن.',
    sentChat: 'به چت فرستاده شد ✓', noResult: 'اول نتیجه رو بساز.',
    handoffT: '📎 فایلت از ربات اومده',
    handoffB: 'این فایل از ربات اومده. می‌تونی بیاریش روی گوشی و همین‌جا توی ابزار بذاریش، یا بگی ربات خودش انجامش بده.',
    handoffBtn: 'ادامه با فایل ربات',
    handoffSent: 'درخواست به ربات فرستاده شد',
    handoffNoTg: 'این دکمه فقط داخل تلگرام کار می‌کنه؛ فایل رو دوباره به ربات بفرست.',
    guestBot: 'این کار فقط داخل تلگرام و از راه ربات انجام می‌شه؛ اینجا مهمانی و به چتت دسترسی ندارم.',
    sendBotChat: 'فرستادن به چت ربات 📤', sendingBot: 'دارم می‌فرستم به ربات…', downloadingFile: 'دارم دانلودش می‌کنم روی گوشی…', downloadFail: 'دانلود نشد رفیق؛ دوباره بزن.',
    sentBotFile: 'به چت ربات فرستاده شد ✓', openedBot: 'ابزار توی ربات باز شد؛ برو چت ربات 🤖',
    bridgeFail: 'ارتباط با ربات نشد رفیق؛ دوباره بزن.',
    bridgeAuth: 'تلگرام هویتت رو تأیید نکرد؛ مینی‌اپ رو از داخل ربات دوباره باز کن.',
    tooLarge: 'این فایل برای این مسیر زیادی بزرگه (حداکثر ۲۰ مگابایت)؛ مستقیم به ربات بفرستش.',
    notMember: 'اول عضو کانال انجامینو شو رفیق، بعد برگرد.',
    noSendable: 'اول یه فایل انتخاب کن یا نتیجه بساز، بعد بفرستش به ربات.',
    sentTruncated: 'به چت فرستاده شد ✓ (متن خیلی بلند بود، کوتاه شد)',
    secureNoSend: 'این ابزار امنه و رازش از گوشی بیرون نمی‌ره؛ خودت کپی‌اش کن.',
    handoffLoading: 'دارم مشخصات فایل رو از ربات می‌گیرم…',
    downloadInject: 'پردازش روی گوشی خودت انجام می‌شه 📱',
    downloadingBot: 'دارم از ربات می‌گیرم…',
    runBotWorker: 'ربات انجامش بده 🤖', openBotPanel: 'پنل ربات',
    handoffExpired: 'این فایل دیگه دست ربات نیست یا مهلتش تموم شده؛ دوباره به ربات بفرستش.',
    handoffOwner: 'این فایل مال یه حساب دیگه‌ست؛ با همون حسابی که به ربات فرستادی بازش کن.',
    injected: 'فایل اومد توی ابزار ✓', downloadedPhone: 'فایل دانلود شد روی گوشی ✓',
    handoffRunSent: 'به ربات گفتم انجامش بده؛ نتیجه توی چت ربات میاد 🤖',
    transferTitle: 'در حال انتقال فایل…', transferAsk: 'پردازش کجا انجام بشه؟',
    processPhone: '📱 روی گوشی خودم', processCloud: '☁️ روی سرور ابری',
    bigWarn: 'این فایل از ۲۰۰ مگابایت بزرگ‌تره و دانلودش روی گوشی ممکنه حجم اینترنتت رو زیاد مصرف کنه. ادامه بدم؟',
    continueAnyway: 'آره، ادامه بده', cancel: 'بی‌خیال',
    handoffPanelSent: 'پنل ربات باز شد؛ برو چت ربات 🤖',
    recentBot: 'فایل‌ها و کارهای اخیر ربات', recentJob: 'کار ربات',
    continueHere: 'ادامه همین‌جا',
    input: 'متن رو اینجا بنویس…', result: 'نتیجه',
    soon: 'این ابزار فعلاً در ربات انجام می‌شه؛ فایل یا متن رو به ربات بفرست تا انجامش بده.',
    excludedNote: 'این ابزار به سخت‌افزار یا اجرای کد نیاز داره و در انجامینو ارائه نمی‌شه.',
    secureNote: 'برای امنیت، این کار فقط روی دستگاه خودت انجام می‌شه و رازش از چت رد نمی‌شه.',
    setTitle: 'تنظیمات', setSub: 'همه‌چیز فقط توی همین مرورگر ذخیره می‌شه؛ چیزی همگام یا ارسال نمی‌شه.',
    theme: 'تم', themeD: 'ظاهر انجامینو رو انتخاب کن.', light: 'روشن', dark: 'تیره', system: 'سیستم',
    recentFiles: 'فایل‌های اخیر', recentFilesD: 'نام و اندازه فایل‌های اخیر رو نگه دار.',
    sidebar: 'نوار کناری', sidebarD: 'باز یا جمع‌شده به شکل آیکون.', expanded: 'باز', collapsed: 'جمع‌شده', on: 'روشن', off: 'خاموش',
    clearHistory: 'پاک‌کردن تاریخچه ابزارها', localData: 'داده محلی',
    stored: (s) => `${s} توی این مرورگر ذخیره شده.`, erase: 'پاک‌کردن همه داده محلی',
    support: 'حمایت از انجامینو', coffee: '☕ کانال انجامینو',
    aboutT: 'درباره انجامینو', aboutD: 'جعبه‌ابزار هوشمند داخل تلگرام؛ بفرست، انجامش می‌دم. پردازش تا جای ممکن روی گوشی خودت انجام می‌شه.',
    palPh: 'جستجوی ابزار، دسته، فایل اخیر…', palFoot: 'ابزار · اجرای محلی',
    suggest: 'برای این فایل این ابزارها رو پیشنهاد می‌دم:', open: 'بازش کن',
    lockedT: 'از داخل ربات بازش کن', lockedB: 'انجامینو فقط داخل تلگرام و از راه ربات کار می‌کنه؛ حساب و داده هر کاربر جدا و مخصوص خودشه.',
    openBot: 'باز کردن ربات انجامینو 🤖',
    account: 'حساب تلگرام تو', guestAccount: 'حساب مهمان (تست عمومی)', accountDb: 'داده‌های این حساب جدا از بقیه کاربرها روی همین دستگاه نگه داشته می‌شه.',
    username: 'نام کاربری', userId: 'شناسه تلگرام', noUsername: 'ندارد',
    loading: 'دارم بازش می‌کنم', loadFail: 'این ابزار لود نشد رفیق؛ اینترنت رو چک کن و دوباره بزن.', retry: 'دوباره تلاش کن',
    stats: (n, p) => `${n} ابزار · ${p} ابزار همین حالا روی گوشی` },
  en: { dir: 'ltr', brand: 'Anjamino', tag: 'Send it, I will do it.', home: 'Home',
    allTools: 'All tools', about: 'About', recent: 'Recent', favorites: 'Favorites',
    tools: 'Tools', settings: 'Settings', searchAll: 'Search everything',
    hero: (n) => `${n} free tools`, heroSub: 'Everything runs on your phone; your files never leave your device. No sign-up, no watermark, no limits.',
    dropTitle: 'Drop a file here', dropSub: 'or choose one, or paste', choose: 'Choose file', paste: 'Paste',
    quick: 'Quick actions', recentT: 'Recently used', favT: 'Favorites', top: 'Most used',
    common: 'Common tasks', cats: 'Categories', local: 'Local',
    runsLocal: 'Runs in this browser · nothing uploaded',
    phone: 'On phone', worker: 'In bot', miniapp: 'Mini App', excluded: 'Unavailable', secure: 'Local only',
    empty: 'No tool found.', emptyFav: 'No favorites yet; tap the star on any tool.',
    emptyRecent: 'You have not used any tool yet.',
    directory: (n) => `All ${n} tools`, glance: 'Categories at a glance',
    catCol: 'Category', toolsCol: 'Tools', coversCol: 'What it covers', mostCol: 'Most used',
    featured: 'Featured', popular: 'Popular', allOf: (c) => `All ${c} tools`,
    filter: (n) => `Filter ${n} tools…`, worksWith: 'Works with',
    sortRec: 'Recommended', sortPop: 'Popular', sortRecent: 'Recently used', sortAZ: 'A–Z',
    related: 'Related tools', howTo: 'How it works', faq: 'FAQ',
    step1: 'Add your file or text', step1d: 'Pick it from your device or drag and drop; nothing is uploaded.',
    step2: 'Adjust it', step2d: 'Change the options with a live preview.',
    step3: 'Export', step3d: 'Download the result or send it straight to chat.',
    faq1: 'Is my file uploaded?', faq1a: 'No. Processing happens on your phone and the file never leaves it.',
    faq2: 'Is it free?', faq2a: 'Yes, with no sign-up and no watermark.',
    run: 'Do it', copy: 'Copy', send: 'Send to chat', download: 'Download',
    continueBot: 'Continue in bot 🤖',
    continueBotHint: 'Send this file or result to the bot chat, or continue there.',
    continueBotHintSecure: 'Without sending your secret; the bot only guides you.',
    copied: 'Copied ✓', copyFail: 'Copy failed; copy it manually.',
    sentChat: 'Sent to chat ✓', noResult: 'Create a result first.',
    handoffT: '📎 Your file came from the bot',
    handoffB: 'This file came from the bot. Bring it to your phone and drop it into this tool, or let the bot run it for you.',
    handoffBtn: 'Continue with bot file',
    handoffSent: 'Request sent to the bot',
    handoffNoTg: 'This button only works inside Telegram; send the file to the bot again.',
    guestBot: 'That only works inside Telegram through the bot; you are a guest here and I cannot reach your chat.',
    sendBotChat: 'Send to bot chat 📤', sendingBot: 'Sending to the bot…', downloadingFile: 'Downloading to your phone…', downloadFail: 'Download failed; try again.',
    sentBotFile: 'Sent to the bot chat ✓', openedBot: 'Tool opened in the bot; check the bot chat 🤖',
    bridgeFail: 'Could not reach the bot; try again.',
    bridgeAuth: 'Telegram did not verify you; reopen the Mini App from inside the bot.',
    tooLarge: 'This file is too large for this route (20 MB max); send it straight to the bot.',
    notMember: 'Join the Anjamino channel first, then come back.',
    noSendable: 'Pick a file or create a result first, then send it to the bot.',
    sentTruncated: 'Sent to chat ✓ (the text was very long and got trimmed)',
    secureNoSend: 'This is a secure tool and its secret never leaves your phone; copy it yourself.',
    handoffLoading: 'Getting the file details from the bot…',
    downloadInject: 'Processing happens on your phone 📱',
    downloadingBot: 'Fetching from the bot…',
    runBotWorker: 'Let the bot run it 🤖', openBotPanel: 'Bot panel',
    handoffExpired: 'The bot no longer has this file, or it expired; send it to the bot again.',
    handoffOwner: 'This file belongs to a different account; open it with the account that sent it to the bot.',
    injected: 'File is in the tool ✓', downloadedPhone: 'Downloaded to your phone ✓',
    handoffRunSent: 'Told the bot to run it; the result lands in the bot chat 🤖',
    transferTitle: 'Transferring your file…', transferAsk: 'Where should processing happen?',
    processPhone: '📱 On my phone', processCloud: '☁️ On the cloud server',
    bigWarn: 'This file is over 200 MB; downloading it to your phone may use a lot of mobile data. Continue?',
    continueAnyway: 'Yes, continue', cancel: 'Cancel',
    handoffPanelSent: 'Bot panel opened; check the bot chat 🤖',
    recentBot: 'Recent bot files & jobs', recentJob: 'Bot job',
    continueHere: 'Continue here',
    input: 'Type your text here…', result: 'Result',
    soon: 'This tool currently runs in the bot; send the file or text there.',
    excludedNote: 'This tool needs device hardware or code execution and is not offered in Anjamino.',
    secureNote: 'For safety this runs only on your own device; secrets never pass through chat.',
    setTitle: 'Settings', setSub: 'Everything here is stored in this browser only. Nothing is synced or sent anywhere.',
    theme: 'Theme', themeD: 'Choose how Anjamino looks.', light: 'Light', dark: 'Dark', system: 'System',
    recentFiles: 'Recent files', recentFilesD: 'Keep names and sizes of recent files.',
    sidebar: 'Sidebar', sidebarD: 'Expanded or collapsed to icons.', expanded: 'Expanded', collapsed: 'Collapsed', on: 'On', off: 'Off',
    clearHistory: 'Clear tool history', localData: 'Local data',
    stored: (s) => `${s} stored by this app in this browser.`, erase: 'Erase all local data',
    support: 'Support Anjamino', coffee: '☕ Anjamino channel',
    aboutT: 'About Anjamino', aboutD: 'A smart toolbox inside Telegram; send it, I will do it. Processing runs on your phone whenever possible.',
    palPh: 'Search tools, categories, recent files…', palFoot: 'tools · runs locally',
    suggest: 'Suggested tools for this file:', open: 'Open',
    lockedT: 'Open it from inside the bot', lockedB: 'Anjamino only works inside Telegram, through the bot. Each user has their own separate account and data.',
    openBot: 'Open the Anjamino bot 🤖',
    account: 'Your Telegram account', guestAccount: 'Guest account (public test)', accountDb: 'This account’s data is kept separately from other users on this device.',
    username: 'Username', userId: 'Telegram ID', noUsername: 'none',
    loading: 'Loading', loadFail: 'This tool failed to load; check your connection and try again.', retry: 'Try again',
    stats: (n, p) => `${n} tools · ${p} already on-phone` },
};
/* One-time migration of the pre-account keys into the first authorized
   account's namespace, then the legacy keys are removed so no second
   account on this device can ever inherit them. */
if (AUTHORIZED) {
  try {
    /* A launch that exposed no user ran under an anonymous per-platform
       namespace; once a real account appears on this device, adopt that
       data (missing keys only) and drop the anonymous copies. */
    if (!ACCOUNT.anonymous && !ACCOUNT.dev && !ACCOUNT.guest &&
        !localStorage.getItem(nsKey('migrated-anon-v1'))) {
      const anonKeys = [];
      for (let i = 0; i < localStorage.length; i++) {
        const k = localStorage.key(i);
        if (k && /^anjamino:tg-anon-[^:]+:/.test(k)) anonKeys.push(k);
      }
      for (const k of anonKeys) {
        const suffix = k.slice(k.indexOf(':', 'anjamino:'.length) + 1);
        if (suffix !== 'account' && localStorage.getItem(nsKey(suffix)) === null)
          localStorage.setItem(nsKey(suffix), localStorage.getItem(k));
      }
      for (const k of anonKeys) localStorage.removeItem(k);
      localStorage.setItem(nsKey('migrated-anon-v1'), '1');
    }
    if (!localStorage.getItem(nsKey('migrated-v1'))) {
      const legacy = [['anjamino-lang', 'lang'], ['anjamino-settings', 'settings'],
        ['anjamino-favs', 'favorites'], ['anjamino-recent', 'recent'],
        ['anjamino-recent', 'history'], ['anjamino-history', 'history'],
        ['anjamino-recent-files', 'recent-files']];
      for (const [oldKey, newKey] of legacy) {
        const raw = localStorage.getItem(oldKey);
        if (raw !== null && localStorage.getItem(nsKey(newKey)) === null)
          localStorage.setItem(nsKey(newKey), raw);
      }
      for (const oldKey of new Set(legacy.map(([k]) => k)))
        localStorage.removeItem(oldKey);
      localStorage.setItem(nsKey('migrated-v1'), '1');
    }
    localStorage.setItem(nsKey('account'), JSON.stringify({
      id: ACCOUNT.id, name: ACCOUNT.name, username: ACCOUNT.username,
      photoUrl: ACCOUNT.photoUrl || '',
      updatedAt: new Date().toISOString(),
    }));
  } catch {}
}
/* Default language is Persian on first load, regardless of the Telegram
   client's language_code; only an explicit saved choice overrides it. */
let lang = AUTHORIZED && ['fa', 'en'].includes(localStorage.getItem(nsKey('lang')))
  ? localStorage.getItem(nsKey('lang'))
  : 'fa';
const t = () => I18N[lang];
const faNum = (n) => lang === 'fa'
  ? String(n).replace(/\d/g, (d) => '۰۱۲۳۴۵۶۷۸۹'[d]) : String(n);

/* ---------- store: per-account favorites / recent / history / settings ---------- */
const store = {
  get(k, d) {
    if (!AUTHORIZED) return d;
    try { return JSON.parse(localStorage.getItem(nsKey(k))) ?? d; } catch { return d; }
  },
  set(k, v) {
    if (!AUTHORIZED) return;
    try { localStorage.setItem(nsKey(k), JSON.stringify(v)); } catch {}
  },
};
let settings = Object.assign(
  { theme: 'system', recentFiles: true, sidebar: true },
  store.get('settings', {}));
delete settings.style; /* legacy liquid-glass style key: classic UI only */
let favs = store.get('favorites', []);
let recents = store.get('recent', store.get('history', []));
let catalog = { tools: [] };
const byId = (id) => catalog.tools.find((x) => x.id === id);
const catTools = (cat) => catalog.tools.filter((x) => x.category === cat.key);
const catLabel = (cat) => (lang === 'fa' ? cat.fa : cat.en);
const toolCat = (tool) => CAT_BY_KEY[tool.category];

function applyTheme() {
  const dark = settings.theme === 'dark' ||
    (settings.theme === 'system' && ((tg && tg.colorScheme) ? tg.colorScheme === 'dark' : matchMedia('(prefers-color-scheme: dark)').matches));
  document.documentElement.dataset.theme = dark ? 'dark' : 'light';
  if (tg && tg.setHeaderColor) {
    try { tg.setHeaderColor(dark ? '#1e1d1b' : '#fdfcf9'); } catch {}
  }
}
function saveSettings() { store.set('settings', settings); applyTheme(); }
function toggleFav(id) {
  favs = favs.includes(id) ? favs.filter((x) => x !== id) : [id, ...favs];
  store.set('favorites', favs);
  /* Best-effort sync to the bot account; local state already applied. */
  if (bridgeAvailable())
    bridge('toggle_favorite', {
      tool: id, tool_id: id, favorite: favs.includes(id),
    }).then((res) => {
      /* The server toggles its own row; if we were out of sync its
         answer is authoritative, so reconcile local state to it. */
      if (res && typeof res.favorite === 'boolean' &&
          res.favorite !== favs.includes(id)) {
        favs = res.favorite ? [id, ...favs] : favs.filter((x) => x !== id);
        store.set('favorites', favs);
        if (catalog.tools.length) renderSidebar();
        const star = $('favBtn');
        if (star && routeState.tool && routeState.tool.id === id)
          star.textContent = res.favorite ? '⭐' : '☆';
      }
    }).catch(() => {});
}
function pushRecent(id) {
  recents = [id, ...recents.filter((x) => x !== id)].slice(0, 30);
  store.set('recent', recents);
  store.set('history', recents);
}
/* ---------- lazy studios (studio-map.js, generated) ----------
   Studios (~1.3 MB total) are no longer loaded upfront. studio-map.js
   maps every tool id to its studio memberships in old render-precedence
   order (first = the studio that renders it, rest = fallbacks) plus the
   full-editor flag, so badge/isPhone/isEditor and routing work before
   any studio file arrives. A studio script (and its vendor deps, e.g.
   qrcode) is fetched on first use, cached as a promise, and prefetched
   on card hover/touch/focus and once at idle. Nothing loads while the
   access gate is locked. */
const STUDIO_MAP = window.AnjaminoStudioMap || { studios: {}, tools: {} };
const studioEntry = (tool) => STUDIO_MAP.tools[tool.id] || null;
const studioKeys = (tool) => {
  const e = studioEntry(tool); return e ? e[0].split(',') : [];
};
const isEditorTool = (tool) => {
  const e = studioEntry(tool); return Boolean(e && e[1]);
};
const studioLoaded = (key) => {
  const meta = STUDIO_MAP.studios[key];
  return Boolean(meta && window[meta.global]);
};
/* PdfStudio tools that still run in the bot, so no on-phone badge. */
const PDF_OFF_PHONE = new Set(['pdf-unlock', 'pdf-protect',
  'pdf-change-password', 'pdf-restrict', 'docx-to-pdf', 'pptx-to-pdf',
  'xlsx-to-pdf', 'html-to-pdf']);
function badge(tool) {
  const keys = studioKeys(tool);
  if (keys.some((k) => k !== 'pdf') ||
      (keys.includes('pdf') && !PDF_OFF_PHONE.has(tool.id)))
    return ['phone', t().phone];
  if (tool.client) return ['phone', t().phone];
  if (tool.surface === 'excluded') return ['off', t().excluded];
  if (tool.surface === 'secure-local') return ['off', t().secure];
  if (tool.surface === 'miniapp') return ['', t().miniapp];
  return ['', t().worker];
}
const isPhone = (tool) => badge(tool)[0] === 'phone';

const scriptCache = new Map(); /* src -> Promise, shared by deps+studios */
function loadScript(src) {
  let p = scriptCache.get(src);
  if (!p) {
    p = new Promise((resolve, reject) => {
      const el = document.createElement('script');
      el.src = src; el.async = true;
      el.onload = () => resolve();
      el.onerror = () => {
        scriptCache.delete(src); el.remove(); reject(new Error(src));
      };
      document.head.appendChild(el);
    });
    scriptCache.set(src, p);
  }
  return p;
}
const studioCache = new Map(); /* studio key -> Promise<studio global> */
function loadStudio(key) {
  const meta = STUDIO_MAP.studios[key];
  if (!meta) return Promise.reject(new Error('unknown studio ' + key));
  if (window[meta.global]) return Promise.resolve(window[meta.global]);
  let p = studioCache.get(key);
  if (!p) {
    p = (async () => {
      for (const dep of meta.deps || []) await loadScript(dep);
      await loadScript(meta.file);
      const studio = window[meta.global];
      if (!studio || typeof studio.render !== 'function')
        throw new Error(meta.global + ' did not initialise');
      return studio;
    })();
    /* A failed load must not poison the cache: next tap retries. */
    p.catch(() => studioCache.delete(key));
    studioCache.set(key, p);
  }
  return p;
}
function prefetchTool(id) {
  if (!AUTHORIZED || !id) return;
  const entry = STUDIO_MAP.tools[id];
  if (!entry) return;
  const key = entry[0].split(',')[0];
  if (key && !studioLoaded(key)) loadStudio(key).catch(() => {});
}
/* Hover / touch / keyboard focus on any tool card or tool link warms its
   studio, so the tap that follows usually renders instantly. Delegated,
   so sidebar, palette, related and suggestion cards are all covered. */
function prefetchFromEvent(e) {
  const el = e.target && e.target.closest &&
    e.target.closest('[data-tool], .pal-row[data-id], a[href^="#/tool/"]');
  if (!el) return;
  prefetchTool(el.dataset.tool || el.dataset.id ||
    decodeURIComponent(el.getAttribute('href').slice('#/tool/'.length)));
}
document.addEventListener('pointerover', prefetchFromEvent, { passive: true });
document.addEventListener('touchstart', prefetchFromEvent, { passive: true });
document.addEventListener('focusin', prefetchFromEvent);
/* Once, at idle after boot (never on a deep-linked tool page): warm the
   studios of the most likely next tools — recents, favorites, then top
   tools — at most two studios, so idle never pulls the whole 1.3 MB. */
let idlePrefetchDone = false;
function scheduleIdlePrefetch() {
  if (idlePrefetchDone || !AUTHORIZED || routeState.name === 'tool') return;
  idlePrefetchDone = true;
  const run = () => {
    /* Deep link / quick tap landed on a tool meanwhile: stand down and
       let a later home route reschedule. */
    if (routeState.name === 'tool' || !catalog.tools.length) {
      idlePrefetchDone = false; return;
    }
    const keys = [];
    for (const id of [...recents, ...favs, ...TOP_TOOLS]) {
      const entry = STUDIO_MAP.tools[id];
      const key = entry && entry[0].split(',')[0];
      if (key && !keys.includes(key)) keys.push(key);
      if (keys.length >= 2) break;
    }
    keys.forEach((key) => loadStudio(key).catch(() => {}));
  };
  if (window.requestIdleCallback) requestIdleCallback(run, { timeout: 3000 });
  else setTimeout(run, 1500);
}
function studioSkeletonHtml(tool) {
  return `<div class="studio-loading" role="status" aria-label="${esc(t().loading)}">
    <p style="color:var(--ink-3);font-weight:650">${esc(t().loading)} ${esc(tool.title)}…</p></div>`;
}

/* ---------- shell: sidebar + topbar + footer ---------- */
let routeState = { name: 'home' };
let openCatSlug = null; /* session var: at most one submenu open */
let lastAutoCatKey = '';
/* html{scroll-behavior:smooth} would animate scrollTo(0,0) on every
   navigation, so a tool opened from the bottom of a page (word counter
   from a related card) visibly glides instead of landing at the top. */
function scrollTopInstant() {
  try { window.scrollTo({ top: 0, left: 0, behavior: 'instant' }); }
  catch { window.scrollTo(0, 0); }
}
function nav(hash) {
  closeDrawer();
  if (location.hash === hash) { scrollTopInstant(); return; }
  location.hash = hash;
}
function closeDrawer() {
  $('sidebar').classList.remove('open'); $('scrim').hidden = true;
  document.body.classList.remove('drawer-open');
  const b = $('burger'); if (b) b.setAttribute('aria-expanded', 'false');
}
function toggleDrawer() {
  const open = $('sidebar').classList.toggle('open');
  $('scrim').hidden = !open;
  document.body.classList.toggle('drawer-open', open);
  const b = $('burger'); if (b) b.setAttribute('aria-expanded', String(open));
}
function renderSidebar() {
  const sb = $('sidebar');
  sb.classList.toggle('collapsed', !settings.sidebar);
  const active = (name, slug) =>
    routeState.name === name && (!slug || routeState.slug === slug) ? ' active' : '';
  const catRows = CATS.map((cat) => {
    const tools = catTools(cat);
    const open = openCatSlug === cat.slug;
    const sub = (cat.featured || []).map((id) => {
      const tool = byId(id); if (!tool) return '';
      return `<a class="${routeState.tool && routeState.tool.id === id ? 'active' : ''}"
        href="#/tool/${id}">${bdi(tool.title)}</a>`;
    }).join('') + `<a class="sb-all" href="#/cat/${cat.slug}">${
      lang === 'fa' ? `همه ${faNum(tools.length)} ابزار` : `All ${faNum(tools.length)} tools`}</a>`;
    return `<div class="sb-cat ${open ? 'open' : ''}" data-catwrap="${cat.slug}">
      <button type="button" class="sb-link${active('cat', cat.slug)}" data-cat="${cat.slug}"
        aria-expanded="${open}" aria-controls="sb-sub-${cat.slug}"
        style="--cat:${cat.color}">
        <span class="sb-ico">${cat.icon}</span><span class="sb-label">${esc(catLabel(cat))}</span>
        <span class="sb-count">${faNum(tools.length)}</span><span class="sb-chev" aria-hidden="true">›</span></button>
      <div class="sb-sub" id="sb-sub-${cat.slug}">${sub}</div></div>`;
  }).join('');
  sb.innerHTML = `
    <div class="sb-brand"><span class="logo">🧰</span>
      <div><strong>${t().brand}</strong><small>${t().tag}</small></div>
      <button type="button" class="sb-collapse" id="sbCollapse" aria-label="sidebar"
        aria-expanded="${settings.sidebar}">${settings.sidebar ? '⇤' : '⇥'}</button></div>
    <button type="button" class="sb-search" id="sbSearch" aria-haspopup="dialog"
      aria-label="${esc(t().searchAll)}">🔍<span>${t().searchAll}</span><kbd>Ctrl K</kbd></button>
    <nav class="sb-nav">
      <button class="sb-link${active('home')}" data-nav="#/">🏠<span class="sb-label">${t().home}</span></button>
      <button class="sb-link${active('tools')}" data-nav="#/tools">🧰<span class="sb-label">${t().allTools}</span></button>
      <button class="sb-link${active('about')}" data-nav="#/about">ℹ️<span class="sb-label">${t().about}</span></button>
      <button class="sb-link${active('recent')}" data-nav="#/recent">🕘<span class="sb-label">${t().recent}</span></button>
      <button class="sb-link${active('favorites')}" data-nav="#/favorites">⭐<span class="sb-label">${t().favorites}</span>
        ${favs.length ? `<span class="sb-count">${faNum(favs.length)}</span>` : ''}</button>
    </nav>
    <div class="sb-head">${t().tools}</div>
    <nav class="sb-nav">${catRows}</nav>
    <div class="sb-bottom">
      <button class="sb-cta" id="sbCoffee">${t().coffee}</button>
      <button class="sb-link${active('settings')}" data-nav="#/settings">⚙️<span class="sb-label">${t().settings}</span></button>
    </div>`;
  sb.querySelectorAll('[data-nav]').forEach((b) => { b.onclick = () => nav(b.dataset.nav); });
  /* Category row only expands/collapses its submenu (one open at a time);
     navigation to the hub is the separate "all" link inside the submenu. */
  sb.querySelectorAll('[data-cat]').forEach((b) => {
    b.onclick = () => {
      const slug = b.dataset.cat;
      if (!settings.sidebar && window.innerWidth > 860) {
        settings.sidebar = true; saveSettings();
        sb.classList.remove('collapsed');
        const c = $('sbCollapse');
        if (c) { c.textContent = '⇤'; c.setAttribute('aria-expanded', 'true'); }
        openCatSlug = slug;
      } else {
        openCatSlug = openCatSlug === slug ? null : slug;
      }
      sb.querySelectorAll('.sb-cat').forEach((w) => {
        const isOpen = w.dataset.catwrap === openCatSlug;
        w.classList.toggle('open', isOpen);
        w.querySelector('[data-cat]').setAttribute('aria-expanded', String(isOpen));
      });
    };
  });
  sb.querySelectorAll('.sb-sub a').forEach((a) => { a.onclick = closeDrawer; });
  $('sbSearch').onclick = openPalette;
  $('sbCollapse').onclick = () => {
    if (window.innerWidth <= 860) { closeDrawer(); return; }
    settings.sidebar = !settings.sidebar; saveSettings(); renderSidebar();
  };
  $('sbCoffee').onclick = () => {
    if (tg && tg.openTelegramLink) tg.openTelegramLink('https://t.me/mamadeve');
    else window.open('https://t.me/mamadeve', '_blank');
  };
}
function crumbHtml() {
  const r = routeState;
  if (r.name === 'home') return `<span>${t().home}</span>`;
  if (r.name === 'tools') return `<span>${t().allTools}</span>`;
  if (r.name === 'cat') return `<span>${r.cat.icon} ${esc(catLabel(r.cat))}</span>`;
  if (r.name === 'tool') {
    const cat = toolCat(r.tool);
    return `<a href="#/cat/${cat.slug}">${cat.icon} ${esc(catLabel(cat))}</a>
      <span class="sep">/</span><span>${bdi(r.tool.title)}</span>`;
  }
  const names = { settings: t().settings, favorites: t().favorites,
    recent: t().recent, about: t().about };
  return `<span>${names[r.name] || t().home}</span>`;
}
const TB_ICON = {
  menu: '<path d="M4 7h16M4 12h16M4 17h16"/>',
  sun: '<circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4"/>',
  moon: '<path d="M21 12.8A9 9 0 1 1 11.2 3a7 7 0 0 0 9.8 9.8z"/>',
  gear: '<path d="M10.3 4.1a1.7 1.7 0 0 1 3.4 0l.3 1.7 1.6-.7a1.7 1.7 0 0 1 2.4 2.4l-.7 1.6 1.7.3a1.7 1.7 0 0 1 0 3.4l-1.7.3.7 1.6a1.7 1.7 0 0 1-2.4 2.4l-1.6-.7-.3 1.7a1.7 1.7 0 0 1-3.4 0l-.3-1.7-1.6.7a1.7 1.7 0 0 1-2.4-2.4l.7-1.6-1.7-.3a1.7 1.7 0 0 1 0-3.4l1.7-.3-.7-1.6a1.7 1.7 0 0 1 2.4-2.4l1.6.7z"/><circle cx="12" cy="12" r="3"/>',
  search: '<circle cx="11" cy="11" r="7"/><path d="m20 20-3.8-3.8"/>',
};
const tbIcon = (n) => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor"
  stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${TB_ICON[n]}</svg>`;
function renderTopbar() {
  $('topbar').innerHTML = `
    <button type="button" class="burger" id="burger" aria-label="menu"
      aria-controls="sidebar" aria-expanded="${$('sidebar').classList.contains('open')}">${tbIcon('menu')}</button>
    <nav class="crumb">${crumbHtml()}<span class="hint"><kbd>Ctrl K</kbd></span></nav>
    <div class="tb-right">
      <button type="button" class="iconbtn tb-search" id="tbSearch"
        aria-label="${esc(t().searchAll)}" aria-haspopup="dialog">${tbIcon('search')}</button>
      <button class="langbtn" id="langToggle">${lang === 'fa' ? 'EN' : 'فا'}</button>
      <span class="local-pill">${t().local}</span>
      <button class="iconbtn" id="themeToggle" aria-label="theme">${tbIcon(
        document.documentElement.dataset.theme === 'dark' ? 'sun' : 'moon')}</button>
      <button class="iconbtn" id="gearBtn" aria-label="settings">${tbIcon('gear')}</button>
    </div>`;
  $('burger').onclick = toggleDrawer;
  /* Phones have no Ctrl+K and the sidebar search sits in the closed
     drawer, so the topbar carries the same palette's entry point
     (CSS shows it only at the drawer breakpoint). */
  $('tbSearch').onclick = openPalette;
  $('langToggle').onclick = () => {
    lang = lang === 'fa' ? 'en' : 'fa';
    try { localStorage.setItem(nsKey('lang'), lang); } catch {}
    document.documentElement.lang = lang;
    document.documentElement.dir = t().dir;
    renderAll();
  };
  $('themeToggle').onclick = () => {
    settings.theme = document.documentElement.dataset.theme === 'dark' ? 'light' : 'dark';
    saveSettings(); renderTopbar();
  };
  $('gearBtn').onclick = () => nav('#/settings');
}
function renderFooter() {
  $('foot').innerHTML = `<div class="cols">
    <span>🧰 <b>${t().brand}</b>\u00A0· ${t().tag}</span>
    <a href="#/tools">${t().allTools}</a><a href="#/about">${t().about}</a>
    <a href="#/settings">${t().settings}</a>
    ${CATS.map((c) => `<a href="#/cat/${c.slug}">${esc(catLabel(c))}</a>`).join('')}
  </div>`;
}

/* ---------- command palette (Ctrl+K) ---------- */
let palIndex = 0; let palResults = [];
/* Word-boundary relevance: a plain substring match made "qr" return
   Percentile Calculator (its description mentions IQR) and every tool
   whose blurb merely contains the letters. Exact title/id word beats
   title word, beats id segment, beats description word; a bare
   substring inside another word scores nothing. */
function palSearch(q) {
  /* Fold Arabic-script variants (ي/ك/ة, ZWNJ, diacritics, tatweel) so a
     Persian query typed on any keyboard still matches the catalog. */
  const norm = (s) => String(s || '').toLowerCase()
    .replace(/[يى]/g, 'ی').replace(/ك/g, 'ک').replace(/ة/g, 'ه')
    .replace(/[\u064B-\u0652\u0640]/g, '').replace(/\u200C/g, ' ');
  q = norm(q).trim();
  if (!q) {
    /* Empty query: recents, then favorites, then top tools (deduped,
       same 20-row list on desktop and phone). */
    const seen = new Set(); const out = [];
    for (const id of [...recents, ...favs, ...TOP_TOOLS]) {
      if (seen.has(id)) continue;
      seen.add(id);
      const tool = byId(id);
      if (tool) out.push(tool);
      if (out.length >= TOP_TOOLS.length) break;
    }
    return out;
  }
  const terms = q.split(/\s+/).filter(Boolean);
  const wordsOf = (text) => norm(text)
    .split(/[^a-z0-9\u0600-\u06FF]+/).filter(Boolean);
  const scored = catalog.tools.map((tool) => {
    const title = norm(tool.title);
    const titleWords = wordsOf(tool.title);
    const idWords = tool.id.split('-');
    const descWords = wordsOf(tool.desc);
    const catWords = wordsOf(`${tool.category} ${tool.categoryFa}`);
    let score = 0;
    for (const term of terms) {
      let best = 0;
      if (title === term || tool.id === term) best = 100;
      else if (titleWords[0] === term || idWords[0] === term) best = 80;
      else if (titleWords.includes(term)) best = 60;
      else if (idWords.includes(term)) best = 50;
      else if (titleWords.some((w) => w.startsWith(term)) ||
               idWords.some((w) => w.startsWith(term))) best = 35;
      else if (catWords.includes(term)) best = 20;
      else if (descWords.includes(term)) best = 15;
      else if (descWords.some((w) => w.startsWith(term))) best = 8;
      if (!best) return [0, tool]; /* every term must match somewhere */
      score += best;
    }
    if (title.startsWith(q)) score += 10;
    if (TOP_TOOLS.includes(tool.id)) score += 2;
    return [score, tool];
  }).filter(([score]) => score > 0)
    .sort((a, b) => b[0] - a[0] || a[1].title.localeCompare(b[1].title));
  return scored.slice(0, 30).map(([, tool]) => tool);
}
/* Palette rows used the category icon for every tool, so QR tools showed
   a calculator. Pick an icon from the tool id, category as fallback. */
const TOOL_ICON_RULES = [
  [/qr/, '🔳'], [/pdf/, '📄'], [/password|totp|secret|hash|encrypt|redact|exif|metadata/, '🔐'],
  [/invoice|receipt|quote|profit|interest|loan|tax|salary|budget/, '🧾'],
  [/image|photo|screenshot|favicon|icon|svg|gif|meme|social-image/, '🖼️'],
  [/video/, '🎬'], [/audio|voice|music|sound/, '🎵'],
  [/csv|json|xml|yaml|sql|data|chart|table|spreadsheet/, '📊'],
  [/regex|code|developer|uuid|base64|url|jwt|cron|diff|markdown/, '💻'],
  [/color|gradient|palette|contrast|font|typography|css/, '🎨'],
  [/zip|file|archive|rename|inspector/, '🗂️'],
  [/word|text|caption|hashtag|lorem|slug|case/, '✍️'],
  [/calculator|converter|unit|percent|bmi|age|date|time|timer|stopwatch/, '🧮'],
  [/wifi|network|ip-|dns|ping/, '📶'], [/social|instagram|youtube|tiktok|twitter/, '📱'],
];
function toolIcon(tool) {
  for (const [re, icon] of TOOL_ICON_RULES)
    if (re.test(tool.id)) return icon;
  const cat = toolCat(tool);
  return cat ? cat.icon : '🧰';
}
/* One palette for desktop and phone: same markup/styles/behavior,
   only the width adapts (styles.css). Mobile was dead for two reasons:
   the only entry points were Ctrl+K and a search button inside the
   closed drawer, and each row's mouseenter handler redrew the list --
   on touch, the synthesized mouseenter fires before click and the
   redraw destroyed the tapped row, so the click never landed. Rows
   are now delegated and hover/arrows only toggle the active class. */
let palReturnFocus = null;
function openPalette(opener) {
  if (!AUTHORIZED) return;
  const pal = $('palette');
  if (!pal.hidden) { const i = $('palInput'); if (i) i.focus(); return; }
  /* onclick handlers pass the event; Ctrl+K / paste pass nothing. */
  palReturnFocus = (opener && opener.currentTarget) ||
    (opener && opener.nodeType === 1 ? opener : null) ||
    (document.activeElement && document.activeElement !== document.body
      ? document.activeElement : null);
  closeDrawer();
  palIndex = 0;
  pal.hidden = false;
  document.body.classList.add('pal-open');
  pal.innerHTML = `<div class="pal-box">
    <div class="pal-head"><span aria-hidden="true">🔍</span><input id="palInput"
      type="search" inputmode="search" enterkeyhint="search" role="combobox"
      aria-expanded="true" aria-controls="palList" aria-label="${esc(t().searchAll)}"
      placeholder="${esc(t().palPh)}" autocomplete="off" autocapitalize="off"
      autocorrect="off" spellcheck="false"><kbd>Esc</kbd></div>
    <div class="pal-list" id="palList" role="listbox" aria-label="${esc(t().searchAll)}"></div>
    <div class="pal-foot"><span>↑ ↓</span><span>Enter ↵</span>
      <span style="margin-inline-start:auto"><span class="dot"></span>
      ${faNum(catalog.tools.length)} ${t().palFoot}</span></div></div>`;
  const input = $('palInput');
  const list = $('palList');
  const choose = (tool) => {
    if (!tool) return;
    closePalette(false); nav('#/tool/' + tool.id);
  };
  /* Move the highlight without touching the DOM nodes themselves, so
     a tap/click already in flight on a row still completes. */
  const setActive = (i, scroll) => {
    if (!palResults.length) return;
    palIndex = ((i % palResults.length) + palResults.length) % palResults.length;
    list.querySelectorAll('.pal-row').forEach((row, j) => {
      row.classList.toggle('active', j === palIndex);
      row.setAttribute('aria-selected', String(j === palIndex));
    });
    input.setAttribute('aria-activedescendant', 'pal-opt-' + palIndex);
    if (scroll) {
      const row = list.children[palIndex];
      if (row) row.scrollIntoView({ block: 'nearest' });
    }
  };
  const draw = () => {
    palResults = palSearch(input.value);
    palIndex = Math.min(palIndex, Math.max(0, palResults.length - 1));
    list.innerHTML = palResults.map((tool, i) => {
      const cat = toolCat(tool);
      return `<button type="button" role="option" id="pal-opt-${i}"
        aria-selected="${i === palIndex}"
        class="pal-row ${i === palIndex ? 'active' : ''}" data-id="${tool.id}"
        style="--cat:${cat.color}"><span class="sb-ico" aria-hidden="true">${toolIcon(tool)}</span>
        <span class="pal-text"><b>${bdi(tool.title)}</b><small>${esc(catLabel(cat))} · ${bdi(tool.desc || '')}</small></span></button>`;
    }).join('') || `<p class="empty">${t().empty}</p>`;
    if (palResults.length)
      input.setAttribute('aria-activedescendant', 'pal-opt-' + palIndex);
    else input.removeAttribute('aria-activedescendant');
    list.scrollTop = 0;
  };
  /* Delegated once per open: survives live-result redraws, and a tap
     resolves through closest() even on the icon/text inside the row. */
  list.onclick = (e) => {
    const row = e.target.closest && e.target.closest('.pal-row');
    if (row) choose(byId(row.dataset.id));
  };
  list.onpointerover = (e) => {
    if (e.pointerType !== 'mouse') return; /* touch: never pre-empt the tap */
    const row = e.target.closest && e.target.closest('.pal-row');
    if (row) setActive([...list.children].indexOf(row), false);
  };
  input.oninput = () => { palIndex = 0; draw(); };
  input.onkeydown = (e) => {
    if (e.isComposing || e.keyCode === 229) return; /* IME candidate keys */
    if (e.key === 'ArrowDown') { e.preventDefault(); setActive(palIndex + 1, true); }
    else if (e.key === 'ArrowUp') { e.preventDefault(); setActive(palIndex - 1, true); }
    else if (e.key === 'PageDown') { e.preventDefault(); setActive(palIndex + 8, true); }
    else if (e.key === 'PageUp') { e.preventDefault(); setActive(palIndex - 8, true); }
    else if (e.key === 'Enter') { e.preventDefault(); choose(palResults[palIndex]); }
    else if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); closePalette(); }
  };
  pal.onclick = (e) => { if (e.target === pal) closePalette(); };
  draw();
  /* Synchronous focus inside the tap/click handler, so the phone
     keyboard opens with the palette instead of needing a second tap. */
  try { input.focus({ preventScroll: true }); } catch { input.focus(); }
}
function closePalette(restoreFocus = true) {
  const pal = $('palette');
  if (pal.hidden) return;
  pal.hidden = true; pal.innerHTML = '';
  document.body.classList.remove('pal-open');
  let back = palReturnFocus; palReturnFocus = null;
  /* Opened from the drawer search on a phone: the drawer is closed by
     now, so hand focus to the topbar search button instead. */
  if (back && back.closest && back.closest('#sidebar') &&
      !$('sidebar').classList.contains('open') &&
      window.matchMedia('(max-width:860px)').matches)
    back = $('tbSearch');
  if (restoreFocus && back && back.isConnected) {
    try { back.focus({ preventScroll: true }); } catch { back.focus(); }
  }
}
document.addEventListener('keydown', (e) => {
  if ((e.ctrlKey || e.metaKey) && (e.key || '').toLowerCase() === 'k') {
    e.preventDefault(); openPalette();
  } else if (e.key === 'Escape') { closePalette(); closeDrawer(); }
});
/* Back/forward or a deep link while the palette is up: don't leave it
   floating over the new route. */
window.addEventListener('hashchange', () => closePalette(false));
$('scrim').onclick = closeDrawer;

/* ---------- cards ---------- */
function toolCard(tool, i = 0) {
  const [cls, label] = badge(tool);
  const cat = toolCat(tool);
  return `<button class="card" data-tool="${tool.id}" style="--cat:${cat.color};
    animation-delay:${Math.min(96, i * 8)}ms">
    <span class="cat">${esc(catLabel(cat))}</span><strong>${bdi(tool.title)}</strong>
    ${tool.desc ? `<span class="desc">${bdi(tool.desc)}</span>` : ''}
    <span class="badge ${cls}">${label}</span></button>`;
}
function gridHtml(tools) {
  return `<section class="grid">${tools.map((x, i) => toolCard(x, i)).join('')}</section>`;
}
function bindCards(root = document) {
  root.querySelectorAll('[data-tool]').forEach((el) => {
    el.onclick = () => nav('#/tool/' + el.dataset.tool);
  });
}
function section(title, inner, sub) {
  return `<section class="sec"><h2>${title}</h2>${sub ? `<p class="sub">${sub}</p>` : ''}${inner}</section>`;
}

/* ---------- universal dropzone ---------- */
function suggestForFile(file) {
  const type = file.type || ''; const name = file.name.toLowerCase();
  const pick = (ids) => ids.map(byId).filter(Boolean);
  if (type.startsWith('image/')) return pick(['photo-editor', 'image-compress', 'image-convert', 'image-resize', 'image-crop', 'remove-metadata']);
  if (type === 'application/pdf' || name.endsWith('.pdf')) return pick(['pdf-editor', 'pdf-merge', 'pdf-compress', 'pdf-split', 'pdf-to-images', 'pdf-extract']);
  if (name.endsWith('.csv') || name.endsWith('.tsv')) return pick(['csv-studio', 'csv-analyzer', 'csv-cleaner', 'csv-to-json']);
  if (name.endsWith('.json')) return pick(['json-studio', 'json-formatter', 'json-validator', 'json-to-csv']);
  if (name.endsWith('.zip')) return pick(['zip-tool', 'file-inspector', 'file-hash']);
  if (type.startsWith('audio/')) return pick(['audio-trimmer', 'audio-inspector', 'audio-converter', 'normalize-audio']);
  if (type.startsWith('video/')) return pick(['video-trim', 'extract-audio', 'video-compress', 'video-to-gif']);
  if (name.endsWith('.svg')) return pick(['svg-optimizer', 'svg-to-png', 'svg-inspector']);
  return pick(['file-inspector', 'file-hash', 'text-cleaner', 'word-counter']);
}
function bindDropzone(el) {
  if (!el) return;
  const input = el.querySelector('input[type=file]');
  const show = (file) => {
    if (!file) return;
    if (settings.recentFiles) {
      const rf = store.get('recent-files', []);
      store.set('recent-files',
        [{ name: file.name, size: file.size, at: Date.now() },
         ...rf.filter((x) => x.name !== file.name)].slice(0, 10));
    }
    const box = el.parentElement.querySelector('.suggest-box');
    box.innerHTML = `<p style="font-weight:850">${bdi(file.name)} · ${t().suggest}</p>
      ${gridHtml(suggestForFile(file))}`;
    bindCards(box);
    box.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
  };
  let picking = false;
  const pick = () => {
    if (picking) return; picking = true;
    input.click();
    setTimeout(() => { picking = false; }, 600);
  };
  /* Container click opens the picker, but clicks on the inner buttons must
     not bubble into it too (that fired input.click() twice). */
  el.onclick = (e) => {
    if (e.target === input || e.target.closest('button')) return;
    pick();
  };
  const chooseBtn = el.querySelector('[data-choose]');
  if (chooseBtn) chooseBtn.onclick = (e) => { e.stopPropagation(); pick(); };
  input.onchange = () => show(input.files[0]);
  ['dragover', 'dragenter'].forEach((ev) => el.addEventListener(ev, (e) => {
    e.preventDefault(); el.classList.add('over');
  }));
  ['dragleave', 'drop'].forEach((ev) => el.addEventListener(ev, (e) => {
    e.preventDefault(); el.classList.remove('over');
  }));
  el.addEventListener('drop', (e) => show(e.dataTransfer.files[0]));
  el.querySelector('[data-paste]').onclick = async (e) => {
    e.stopPropagation();
    try {
      const items = await navigator.clipboard.read();
      for (const item of items) {
        const imgType = item.types.find((x) => x.startsWith('image/'));
        if (imgType) { show(new File([await item.getType(imgType)], 'pasted.png', { type: imgType })); return; }
      }
    } catch {}
    openPalette();
  };
}

/* ---------- views ---------- */
function viewHome() {
  const phone = catalog.tools.filter(isPhone).length;
  const recentTools = recents.map(byId).filter(Boolean).slice(0, 8);
  const favTools = favs.map(byId).filter(Boolean).slice(0, 8);
  const top = TOP_TOOLS.map(byId).filter(Boolean);
  const quick = QUICK_ACTIONS.map(byId).filter(Boolean);
  $('view').innerHTML = `
    <section class="hero2">
      <h1>${t().hero(faNum(catalog.tools.length))}</h1>
      <p>${t().heroSub}</p>
      <div class="udrop" id="udrop">
        <input type="file" hidden>
        <div class="drop-icon">📥</div>
        <b style="font-size:19px">${t().dropTitle}</b>
        <span style="color:var(--ink-3);font-weight:700">${t().dropSub}</span>
        <div class="fmt-chips">${['Image', 'PDF', 'CSV', 'JSON', 'ZIP', 'Text', 'Audio', 'Video', 'SVG', 'Font']
          .map((x) => `<span>${x}</span>`).join('')}</div>
        <div class="row wrap" style="justify-content:center">
          <button class="primary" type="button" data-choose>${t().choose}</button>
          <button class="secondary" type="button" data-paste>${t().paste} <kbd>Ctrl V</kbd></button>
        </div>
        <small style="color:var(--success);font-weight:850">● ${t().runsLocal}</small>
      </div>
      <div class="suggest-box" style="max-width:900px;margin:16px auto 0;text-align:start"></div>
      <div class="pillrow">${CATS.map((c) =>
        `<button class="chip" data-catlink="${c.slug}">${c.icon} ${esc(catLabel(c))}</button>`).join('')}</div>
      <p class="stats">${t().stats(faNum(catalog.tools.length), faNum(phone))}</p>
    </section>
    ${section(t().quick, gridHtml(quick))}
    ${recentTools.length ? section(t().recentT, gridHtml(recentTools)) : ''}
    ${favTools.length ? section(t().favT, gridHtml(favTools)) : ''}
    ${section(t().top, gridHtml(top))}
    ${section(t().common, `<div class="grid">${COMMON_TASKS.map(([icon, fa, en, id], i) => {
      const tool = byId(id); if (!tool) return '';
      return `<button class="card" data-tool="${id}" style="--cat:${toolCat(tool).color};
        animation-delay:${Math.min(88, i * 8)}ms"><span class="cat">${icon}</span>
        <strong>${lang === 'fa' ? fa : en}</strong>
        <span class="desc">${bdi(tool.title)}</span></button>`;
    }).join('')}</div>`)}
    ${section(t().cats, `<div class="catcards">${CATS.map((cat, i) => {
      const tools = catTools(cat);
      const most = (cat.featured || []).map(byId).filter(Boolean)
        .map((x) => bdi(x.title)).join('\u00A0· '); /* NBSP: separator never leads a wrapped line */
      return `<button class="catcard" data-catlink="${cat.slug}" style="--cat:${cat.color};
        animation-delay:${Math.min(88, i * 8)}ms">
        <span class="num">${faNum(String(i + 1).padStart(2, '0'))} / ${faNum(12)}\u00A0· ${faNum(tools.length)} ${t().tools}</span>
        <h3>${cat.icon} ${esc(catLabel(cat))}</h3>
        <p>${lang === 'fa' ? cat.descFa : cat.descEn}</p>
        <div class="most">${most}</div></button>`;
    }).join('')}</div>`)}`;
  bindCards($('view'));
  $('view').querySelectorAll('[data-catlink]').forEach((b) => {
    b.onclick = () => nav('#/cat/' + b.dataset.catlink);
  });
  bindDropzone($('udrop'));
}
function viewTools() {
  const glance = CATS.map((cat) => {
    const tools = catTools(cat);
    const most = (cat.featured || []).map(byId).filter(Boolean)
      .map((x) => `<a href="#/tool/${x.id}">${bdi(x.title)}</a>`).join('\u00A0· ');
    return `<tr><td><a href="#/cat/${cat.slug}">${cat.icon} ${esc(catLabel(cat))}</a></td>
      <td>${faNum(tools.length)}</td><td>${lang === 'fa' ? cat.descFa : cat.descEn}</td>
      <td>${most}</td></tr>`;
  }).join('');
  const sections = CATS.map((cat) => {
    const tools = catTools(cat);
    return `<section class="sec" id="dir-${cat.slug}">
      <h2>${cat.icon} ${esc(catLabel(cat))} <small style="color:var(--ink-4)">${faNum(tools.length)}</small></h2>
      <div class="dir-tools">${tools.map((tool) => `
        <details><summary>${bdi(tool.title)}</summary>
          ${tool.desc ? `<p class="d">${bdi(tool.desc)}</p>` : ''}
          <button class="chipbtn" data-tool="${tool.id}">${t().open} <span class="dir-arrow" aria-hidden="true">→</span></button>
        </details>`).join('')}</div></section>`;
  }).join('');
  $('view').innerHTML = `
    <section class="hero2" style="padding-top:10px">
      <h1>${t().directory(faNum(catalog.tools.length))}</h1><p>${t().heroSub}</p></section>
    <nav class="jumpchips">${CATS.map((c) =>
      `<button class="chip" data-jump="${c.slug}">${c.icon} ${esc(catLabel(c))}</button>`).join('')}</nav>
    ${section(t().glance, `<div style="overflow-x:auto"><table class="glance">
      <tr><th>${t().catCol}</th><th>${t().toolsCol}</th><th>${t().coversCol}</th><th>${t().mostCol}</th></tr>
      ${glance}</table></div>`)}
    ${sections}`;
  bindCards($('view'));
  $('view').querySelectorAll('[data-jump]').forEach((b) => {
    b.onclick = () => document.getElementById('dir-' + b.dataset.jump)
      .scrollIntoView({ behavior: 'smooth' });
  });
}
function viewCategory(cat) {
  const tools = catTools(cat);
  const idx = CATS.indexOf(cat);
  const featured = (cat.featured || []).map(byId).filter(Boolean);
  const popular = tools.filter((x) => TOP_TOOLS.includes(x.id) && !featured.includes(x));
  $('view').innerHTML = `
    <section class="cathero" style="--cat:${cat.color}">
      <span class="num">${faNum(String(idx + 1).padStart(2, '0'))} / ${faNum(12)} · ${esc(catLabel(cat))}</span>
      <h1>${cat.icon} ${esc(catLabel(cat))}</h1>
      <p>${lang === 'fa' ? cat.descFa : cat.descEn} · ${faNum(tools.length)} ${t().tools}</p>
    </section>
    ${featured.length ? section(t().featured, `<div class="featgrid">${featured.map((tool, i) => {
      const [cls, label] = badge(tool);
      return `<button class="card featcard" data-tool="${tool.id}" style="--cat:${cat.color};
        animation-delay:${Math.min(88, i * 8)}ms"><span class="art">${cat.icon}</span>
        <strong>${bdi(tool.title)}</strong>
        ${tool.desc ? `<span class="desc">${bdi(tool.desc)}</span>` : ''}
        <span class="badge ${cls}">${label}</span></button>`;
    }).join('')}</div>`) : ''}
    ${popular.length ? section(t().popular, gridHtml(popular)) : ''}
    <section class="sec"><h2>${t().allOf(esc(catLabel(cat)))}</h2>
      <div class="toolbar">
        <input class="grow" id="catFilter" type="search" placeholder="${esc(t().filter(faNum(tools.length)))}">
        <select id="catSort">
          <option value="rec">${t().sortRec}</option><option value="pop">${t().sortPop}</option>
          <option value="recent">${t().sortRecent}</option><option value="az">${t().sortAZ}</option>
        </select>
      </div>
      <div class="pillrow" style="justify-content:flex-start;margin:0 0 14px">
        <span style="font-weight:850;color:var(--ink-3)">${t().worksWith}:</span>
        ${[['all', t().home === 'خانه' ? 'همه' : 'All', tools.length],
           ['phone', t().phone, tools.filter(isPhone).length],
           ['worker', t().worker, tools.filter((x) => !isPhone(x)).length]]
          .map(([k, label, n], i) =>
            `<button class="chip ${i === 0 ? 'active' : ''}" data-works="${k}">${label} ${faNum(n)}</button>`).join('')}
      </div>
      <div id="catGrid"></div>
      <p class="empty" id="catEmpty" hidden>${t().empty}</p>
    </section>`;
  let works = 'all';
  const draw = () => {
    const q = $('catFilter').value.trim().toLowerCase();
    const sort = $('catSort').value;
    let list = tools.filter((x) =>
      (works === 'all' || (works === 'phone') === isPhone(x)) &&
      (!q || x.title.toLowerCase().includes(q) || x.id.includes(q) ||
        (x.desc || '').toLowerCase().includes(q)));
    if (sort === 'az') list = [...list].sort((a, b) => a.title.localeCompare(b.title));
    else if (sort === 'pop') list = [...list].sort((a, b) =>
      TOP_TOOLS.indexOf(b.id) - TOP_TOOLS.indexOf(a.id));
    else if (sort === 'recent') list = [...list].sort((a, b) =>
      recents.indexOf(b.id) - recents.indexOf(a.id));
    $('catGrid').innerHTML = gridHtml(list);
    $('catEmpty').hidden = list.length > 0;
    bindCards($('catGrid'));
  };
  $('catFilter').oninput = draw;
  $('catSort').onchange = draw;
  $('view').querySelectorAll('[data-works]').forEach((b) => {
    b.onclick = () => {
      works = b.dataset.works;
      $('view').querySelectorAll('[data-works]').forEach((x) =>
        x.classList.toggle('active', x === b));
      draw();
    };
  });
  bindCards($('view'));
  draw();
}

/* ---------- client engines (on-device, kept from first slice) ---------- */
const words = (s) => s.trim().split(/\s+/).filter(Boolean);
const ENGINES = {
  'word-count': (s) => {
    const w = words(s).length;
    const lines = s ? s.split('\n').length : 0;
    const sentences = (s.match(/[.!؟?。]+/g) || []).length;
    const mins = Math.max(1, Math.round(w / 180));
    return lang === 'fa'
      ? `کلمه: ${faNum(w)}\nنویسه: ${faNum(s.length)}\nخط: ${faNum(lines)}\nجمله: ${faNum(sentences)}\nزمان خواندن: حدود ${faNum(mins)} دقیقه`
      : `Words: ${w}\nCharacters: ${s.length}\nLines: ${lines}\nSentences: ${sentences}\nReading time: ~${mins} min`;
  },
  case: (s) => {
    const w = words(s.toLowerCase().replace(/[^a-z0-9\u0600-\u06FF ]/gi, ' '));
    const cap = (x) => x.charAt(0).toUpperCase() + x.slice(1);
    return ['UPPER: ' + s.toUpperCase(), 'lower: ' + s.toLowerCase(),
      'Title: ' + words(s).map(cap).join(' '),
      'camelCase: ' + w.map((x, i) => i ? cap(x) : x).join(''),
      'PascalCase: ' + w.map(cap).join(''),
      'snake_case: ' + w.join('_'), 'kebab-case: ' + w.join('-'),
      'CONSTANT: ' + w.join('_').toUpperCase()].join('\n');
  },
  slug: (s) => s.trim().toLowerCase()
    .replace(/[\u200c\s]+/g, '-').replace(/[^\w\u0600-\u06FF-]/g, '')
    .replace(/-+/g, '-').replace(/^-|-$/g, ''),
  base64: (s) => {
    try { return btoa(String.fromCharCode(...new TextEncoder().encode(s))); }
    catch { return lang === 'fa' ? 'نشد رفیق.' : 'Failed.'; }
  },
  json: (s) => {
    try { return JSON.stringify(JSON.parse(s), null, 2); }
    catch (e) { return (lang === 'fa' ? 'JSON معتبر نیست: ' : 'Invalid JSON: ') + e.message; }
  },
  hash: async (s) => {
    const buf = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(s));
    return [...new Uint8Array(buf)].map((b) => b.toString(16).padStart(2, '0')).join('');
  },
};
function textTool(tool, body) {
  body.innerHTML = `<textarea id="in" placeholder="${t().input}"></textarea>
    <div class="row wrap" style="margin-top:10px"><button class="primary" id="run">${t().run}</button>
    <button class="secondary" id="copy">${t().copy}</button>
    <button class="secondary" id="send">${t().send}</button></div>
    <label style="margin-top:12px">${t().result}</label><div class="out" id="out"></div>`;
  const out = body.querySelector('#out');
  body.querySelector('#run').onclick = async () => {
    out.textContent = await ENGINES[tool.client](body.querySelector('#in').value);
    out.classList.toggle('fa', lang === 'fa' && tool.client === 'word-count');
  };
  body.querySelector('#copy').onclick = async () =>
    toast(await copyText(out.textContent) ? t().copied : t().copyFail);
  body.querySelector('#send').onclick = () => sendToChat(tool, out.textContent);
}
function colorTool(tool, body) {
  body.innerHTML = `<div class="row">
    <div><label>HEX</label><input type="text" id="hex" value="#0B4F5C"></div>
    <div><label>${lang === 'fa' ? 'رنگ دوم (کنتراست)' : 'Second color (contrast)'}</label>
    <input type="text" id="hex2" value="#F7F0DF"></div></div>
    <button class="primary" id="run" style="margin-top:10px">${t().run}</button>
    <div class="out" id="out" style="margin-top:10px"></div>`;
  const parse = (h) => {
    const m = h.trim().match(/^#?([0-9a-f]{6})$/i);
    if (!m) return null;
    const n = parseInt(m[1], 16);
    return [n >> 16 & 255, n >> 8 & 255, n & 255];
  };
  const lum = ([r, g, b]) => [r, g, b].map((v) => {
    v /= 255; return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4;
  }).reduce((a, v, i) => a + v * [0.2126, 0.7152, 0.0722][i], 0);
  body.querySelector('#run').onclick = () => {
    const a = parse(body.querySelector('#hex').value);
    const b = parse(body.querySelector('#hex2').value);
    const out = body.querySelector('#out');
    if (!a || !b) { out.textContent = 'HEX ?'; return; }
    const [r, g, bl] = a;
    const mx = Math.max(r, g, bl) / 255, mn = Math.min(r, g, bl) / 255;
    const ratio = (Math.max(lum(a), lum(b)) + 0.05) / (Math.min(lum(a), lum(b)) + 0.05);
    out.textContent = `RGB: ${r}, ${g}, ${bl}\n` +
      `HSL lightness: ${Math.round((mx + mn) / 2 * 100)}%\n` +
      `Contrast: ${ratio.toFixed(2)}:1 ${ratio >= 4.5 ? '✅ WCAG AA' : '⚠️ < AA'}`;
  };
}
function calcTool(tool, body) {
  const isPercent = tool.client === 'percent';
  body.innerHTML = isPercent
    ? `<div class="row"><div><label>%</label><input type="number" id="a" value="25"></div>
       <div><label>${lang === 'fa' ? 'از عدد' : 'of'}</label>
       <input type="number" id="b" value="200"></div></div>
       <button class="primary" id="run" style="margin-top:10px">${t().run}</button>
       <div class="out" id="out" style="margin-top:10px"></div>`
    : `<div class="row"><div><label>${lang === 'fa' ? 'مقدار' : 'Value'}</label>
       <input type="number" id="a" value="1"></div>
       <div><label>${lang === 'fa' ? 'تبدیل' : 'Convert'}</label><select id="u">
       <option value="km-mi">km → mile</option><option value="mi-km">mile → km</option>
       <option value="kg-lb">kg → lb</option><option value="lb-kg">lb → kg</option>
       <option value="c-f">°C → °F</option><option value="f-c">°F → °C</option>
       <option value="mb-gb">MB → GB</option><option value="gb-mb">GB → MB</option>
       </select></div></div>
       <button class="primary" id="run" style="margin-top:10px">${t().run}</button>
       <div class="out" id="out" style="margin-top:10px"></div>`;
  body.querySelector('#run').onclick = () => {
    const a = parseFloat(body.querySelector('#a').value) || 0;
    const out = body.querySelector('#out');
    if (isPercent) {
      const b = parseFloat(body.querySelector('#b').value) || 0;
      out.textContent = `${a}% × ${b} = ${(a * b / 100).toLocaleString()}`;
      return;
    }
    const conv = { 'km-mi': (x) => x * 0.621371, 'mi-km': (x) => x / 0.621371,
      'kg-lb': (x) => x * 2.20462, 'lb-kg': (x) => x / 2.20462,
      'c-f': (x) => x * 9 / 5 + 32, 'f-c': (x) => (x - 32) * 5 / 9,
      'mb-gb': (x) => x / 1024, 'gb-mb': (x) => x * 1024 };
    out.textContent = conv[body.querySelector('#u').value](a).toFixed(4);
  };
}
function imageTool(tool, body) {
  body.innerHTML = `<input type="file" id="file" accept="image/*">
    <div class="row" style="margin-top:10px">
      <div><label>${lang === 'fa' ? 'فرمت خروجی' : 'Format'}</label>
        <select id="fmt"><option value="image/jpeg">JPG</option>
        <option value="image/png">PNG</option><option value="image/webp">WebP</option></select></div>
      <div><label>${lang === 'fa' ? 'کیفیت' : 'Quality'} <span id="qv">80</span>%</label>
        <input type="range" id="q" min="10" max="100" value="80"></div>
      <div><label>${lang === 'fa' ? 'عرض (۰ = اصلی)' : 'Width (0 = original)'}</label>
        <input type="number" id="w" value="0"></div></div>
    <button class="primary" id="run" style="margin-top:10px">${t().run}</button>
    <div class="out" id="out" style="margin-top:10px"></div><img class="preview" id="prev" alt="">
    <a class="secondary" id="dl" hidden>${t().download}</a>`;
  const q = body.querySelector('#q');
  q.oninput = () => { body.querySelector('#qv').textContent = q.value; };
  body.querySelector('#run').onclick = () => {
    const file = body.querySelector('#file').files[0];
    const out = body.querySelector('#out');
    if (!file) { out.textContent = lang === 'fa' ? 'اول عکس رو انتخاب کن.' : 'Pick an image first.'; return; }
    const img = new Image();
    img.onload = () => {
      const targetW = parseInt(body.querySelector('#w').value, 10) || img.width;
      const canvas = document.createElement('canvas');
      canvas.width = Math.round(img.width * (targetW / img.width));
      canvas.height = Math.round(img.height * (targetW / img.width));
      canvas.getContext('2d').drawImage(img, 0, 0, canvas.width, canvas.height);
      const fmt = body.querySelector('#fmt').value;
      canvas.toBlob((blob) => {
        const url = URL.createObjectURL(blob);
        body.querySelector('#prev').src = url;
        const dl = body.querySelector('#dl');
        dl.href = url; dl.hidden = false;
        dl.download = 'anjamino.' + fmt.split('/')[1].replace('jpeg', 'jpg');
        out.textContent = `${img.width}×${img.height} → ${canvas.width}×${canvas.height} · ` +
          `${(file.size / 1024).toFixed(0)}KB → ${(blob.size / 1024).toFixed(0)}KB`;
        URL.revokeObjectURL(img.src);
      }, fmt, q.value / 100);
    };
    img.src = URL.createObjectURL(file);
  };
}

/* ---------- continue-in-bot CTA + handoff banner ---------- */
function botCtaHtml(tool, prominent) {
  const hint = tool.surface === 'secure-local'
    ? t().continueBotHintSecure : t().continueBotHint;
  const sendBtn = tool.surface === 'secure-local' ? ''
    : `<button type="button" class="secondary" data-bot-send>${t().sendBotChat}</button>`;
  return `<div class="bot-cta${prominent ? ' prominent' : ' compact'}" data-bot-cta>
    <div class="bot-cta-btns">
      <button type="button" class="${prominent ? 'primary' : 'secondary'}" data-bot-tool="${tool.id}">${t().continueBot}</button>
      ${sendBtn}
    </div>
    ${prominent ? `<span class="bot-cta-hint">${hint}</span>` : ''}
    ${progressHtml}
    <div class="bot-recent" hidden></div></div>`;
}
function handoffHtml(tool) {
  const h = getHandoff(tool);
  if (!h) return '';
  return `<div class="handoff-banner" role="note" data-handoff-banner>
    <b>${t().handoffT}</b><p>${t().handoffB}</p>
    <div class="handoff-body"><p class="handoff-meta">${t().handoffLoading}</p></div>
    ${progressHtml}</div>`;
}
/* Recent bot files/jobs from bridge state: one tap continues the file
   here in the Mini App (sets the handoff token and opens its tool). */
function renderBotRecent(root, tool) {
  const box = root.querySelector('.bot-recent');
  if (!box || !bridgeAvailable()) return;
  fetchBridgeState().then((state) => {
    if (!state || !box.isConnected) return;
    const files = state.inputs || state.recent_files ||
      state.recentFiles || state.files || [];
    const jobs = state.recent_jobs || state.recentJobs || state.jobs || [];
    const items = [
      ...(Array.isArray(files) ? files : []).map((f) => ({ ...f, kind: 'file' })),
      ...(Array.isArray(jobs) ? jobs : []).map((j) => ({ ...j, kind: 'job' })),
    ].slice(0, 6);
    if (!items.length) return;
    box.hidden = false;
    box.innerHTML = `<h4>${t().recentBot}</h4><div class="bot-recent-list">` +
      items.map((it, i) => {
        const name = it.file_name || it.name || it.filename ||
          (it.output && it.output.file_name) || it.title ||
          (it.kind === 'job' ? t().recentJob : t().recentBot);
        const toolObj = byId(it.catalog_id || it.tool || '');
        const size = it.file_size || it.size ||
          (it.output && it.output.file_size);
        const meta = [toolObj ? toolObj.title : (it.title || ''),
          size ? humanSize(size) : '',
          it.status || ''].filter(Boolean).join(' · ');
        return `<button type="button" class="bot-recent-item" data-recent="${i}">
          <span>${it.kind === 'job' ? '⚙️' : '📎'} ${bdi(name)}</span>
          ${meta ? `<small>${bdi(meta)}</small>` : ''}</button>`;
      }).join('') + '</div>';
    box.querySelectorAll('[data-recent]').forEach((b) => {
      b.onclick = () => {
        const it = items[Number(b.dataset.recent)];
        const token = it.handoff || it.token || it.handoff_token || '';
        const toolId = it.catalog_id || it.tool || tool.id;
        if (token) {
          setHandoffToken(String(token), toolId);
          if (toolId !== tool.id && byId(toolId))
            location.hash = '#/tool/' + toolId;
          else renderAll();
        } else if (byId(toolId)) {
          openToolInBot(byId(toolId));
        } else {
          toast(it.status ? `${t().recentJob}: ${it.status}` : t().bridgeFail);
        }
      };
    });
  });
}
async function downloadHandoffBlob(tool, token, info, root) {
  if (typeof info.text === 'string' && info.text &&
      (info.kind === 'text' || !info.size))
    return new Blob([info.text], { type: info.mime || 'text/plain' });
  const total = Number(info.size || info.file_size) || 0;
  const parts = [];
  let received = 0;
  for (let index = 0; index < 4096; index++) {
    const res = await bridge('handoff_chunk', {
      token, tool: tool.id, tool_id: tool.id, index, offset: received,
      length: 262144, /* small chunks: HTTP bridge response stays safe */
    }, 60000);
    const b64 = res.data_b64 ||
      (typeof res.data === 'string' ? res.data : '') ||
      res.base64 || res.chunk || '';
    if (!b64) throw bridgeError('bad_response', 0);
    const bytes = b64ToBytes(b64);
    if (!bytes.length) throw bridgeError('bad_response', 0);
    parts.push(bytes);
    received += bytes.length;
    if (received > 64 * 1024 * 1024) throw bridgeError('too_large', 413);
    setBotProgress(root, total ? received / total * 100 : 50,
      `${t().downloadingBot} ${humanSize(received)}` +
      (total ? ` / ${humanSize(total)}` : ''));
    if (res.done || res.eof || (total && received >= total)) break;
  }
  if (!received || (total && received < total))
    throw bridgeError('bad_response', 0);
  const ext = String(info.name || '').split('.').pop().toLowerCase();
  const mimeByExt = { jpg: 'image/jpeg', jpeg: 'image/jpeg', png: 'image/png',
    webp: 'image/webp', gif: 'image/gif', pdf: 'application/pdf',
    mp4: 'video/mp4', mp3: 'audio/mpeg', zip: 'application/zip' };
  return new Blob(parts, { type: info.mime || info.type ||
    mimeByExt[ext] || 'application/octet-stream' });
}
/* Put the fetched file into the tool: its file input if it has one, else
   a textarea for text, else a plain download to the phone. */
async function injectHandoffFile(tool, blob, name) {
  const body = $('toolBody');
  const file = new File([blob], name, { type: blob.type });
  /* Studio may still be lazy-loading; wait for its file input. */
  let input = body && body.querySelector('input[type=file]');
  for (let i = 0; !input && i < 25; i++) {
    await new Promise((r) => setTimeout(r, 200));
    input = body && body.querySelector('input[type=file]');
  }
  if (input) {
    const fire = () => {
      recordSelected([file]);
      input.dispatchEvent(new Event('input', { bubbles: true }));
      input.dispatchEvent(new Event('change', { bubbles: true }));
      body.scrollIntoView({ behavior: 'smooth', block: 'start' });
    };
    try {
      const dt = new DataTransfer();
      dt.items.add(file);
      input.files = dt.files;
      if (input.files && input.files.length) { fire(); return 'injected'; }
    } catch {}
    try { /* WebViews without DataTransfer constructor */
      Object.defineProperty(input, 'files',
        { value: [file], configurable: true });
      fire(); return 'injected';
    } catch {}
    try { /* last resort: synthetic drop on the dropzone/editor */
      const zone = input.closest('.drop,.ied-viewport,section') || body;
      const ev = new Event('drop', { bubbles: true, cancelable: true });
      Object.defineProperty(ev, 'dataTransfer', { value: { files: [file] } });
      zone.dispatchEvent(ev);
      recordSelected([file]);
      return 'injected';
    } catch {}
  }
  const isText = blob.type.startsWith('text/') ||
    /\.(txt|md|csv|json|xml|ya?ml|log|html?|css|js|ts|py)$/i.test(name);
  const area = body && body.querySelector('textarea:not([readonly])');
  if (area && isText) {
    area.value = await blob.text();
    area.dispatchEvent(new Event('input', { bubbles: true }));
    area.dispatchEvent(new Event('change', { bubbles: true }));
    body.scrollIntoView({ behavior: 'smooth', block: 'start' });
    return 'injected';
  }
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url; a.download = name;
  document.body.appendChild(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 4000);
  return 'downloaded';
}

/* Transfer popup: shown automatically when arriving from the bot with a
   file. Asks phone vs cloud; phone downloads+injects (warning first only
   when the file is over 200 MB), cloud runs on the bot worker. */
const PHONE_WARN_BYTES = 200 * 1024 * 1024;
let transferShownFor = '';

async function notifyBotMiniApp(tool, token) {
  for (let i = 0; i < 3; i++) {
    try {
      const res = await bridge('handoff_miniapp', { token, tool: tool.id });
      if (res && (res.notice_sent || res.notice_message_id)) return true;
    } catch {}
    await new Promise((r) => setTimeout(r, 1200));
  }
  return false;
}
function showTransferPopup(tool, h, info, name, banner) {
  const key = h.token + ':' + tool.id;
  if (transferShownFor === key) return;
  transferShownFor = key;
  document.querySelector('.transfer-overlay')?.remove();
  const ov = document.createElement('div');
  ov.className = 'transfer-overlay';
  ov.innerHTML = `<div class="transfer-card" role="dialog" aria-modal="true">
    <div class="transfer-spin" aria-hidden="true"></div>
    <b>${t().transferTitle}</b>
    <p class="handoff-meta">📎 ${bdi(name)}${info.size ? ' · ' + bdi(humanSize(info.size)) : ''}</p>
    <div class="transfer-body"><p>${t().transferAsk}</p>
      <div class="handoff-actions">
        <button type="button" class="primary phone-primary" data-tr-phone>${t().processPhone}</button>
        <button type="button" class="secondary" data-tr-cloud>${t().processCloud}</button>
        <button type="button" class="secondary" data-tr-close>${t().cancel}</button>
      </div></div></div>`;
  document.body.appendChild(ov);
  const body = ov.querySelector('.transfer-body');
  const close = () => ov.remove();
  ov.querySelector('[data-tr-close]').onclick = close;
  const doPhone = async () => {
    body.innerHTML = `<p>${t().downloadingBot}</p>${progressHtml}`;
    try {
      const blob = await downloadHandoffBlob(tool, h.token, info, ov);
      const how = await injectHandoffFile(tool, blob, name);
      /* In the Mini App now: bot closes its progress window + one notice. */
      await notifyBotMiniApp(tool, h.token);
      body.innerHTML = `<p>✅ ${how === 'injected' ? t().injected : t().downloadedPhone}</p>
        <div class="handoff-actions">
          <button type="button" class="primary" data-tr-done>${t().cancel}</button>
        </div>`;
      body.querySelector('[data-tr-done]').onclick = close;
      toast(how === 'injected' ? t().injected : t().downloadedPhone);
      setTimeout(close, 1800);
    } catch (e) {
      /* Never fail silently: keep popup, show reason + retry. */
      body.innerHTML = `<p>⚠️ ${esc(bridgeErrText(e))}</p>
        <div class="handoff-actions">
          <button type="button" class="primary" data-tr-retry>${t().retry}</button>
          <button type="button" class="secondary" data-tr-close2>${t().cancel}</button>
        </div>`;
      body.querySelector('[data-tr-retry]').onclick = doPhone;
      body.querySelector('[data-tr-close2]').onclick = close;
      toast(bridgeErrText(e));
    }
  };
  ov.querySelector('[data-tr-phone]').onclick = () => {
    if (Number(info.size) > PHONE_WARN_BYTES) {
      body.innerHTML = `<p>⚠️ ${t().bigWarn}</p><div class="handoff-actions">
        <button type="button" class="primary" data-tr-yes>${t().continueAnyway}</button>
        <button type="button" class="secondary" data-tr-no>${t().cancel}</button></div>`;
      body.querySelector('[data-tr-yes]').onclick = doPhone;
      body.querySelector('[data-tr-no]').onclick = close;
    } else doPhone();
  };
  ov.querySelector('[data-tr-cloud]').onclick = async () => {
    body.innerHTML = `<p>${t().transferTitle}</p>`;
    try {
      const res = await bridge('handoff_run',
        { token: h.token, tool: tool.id, tool_id: tool.id });
      toast(t().handoffRunSent); close();
      openTelegramUrl(res.url || res.deep_link || res.link ||
        `https://t.me/${BOT_USERNAME}`);
    } catch (e) { toast(bridgeErrText(e)); close(); }
  };
}
function bindHandoffBanner(root, tool) {
  const banner = root.querySelector('[data-handoff-banner]');
  if (!banner) return;
  const bodyEl = banner.querySelector('.handoff-body');
  const h = getHandoff(tool);
  if (!h) return;
  if (!bridgeAvailable()) {
    bodyEl.innerHTML = `<p class="handoff-error">${t().guestBot}</p>
      <div class="handoff-actions">
        <button type="button" class="primary" data-handoff-openbot>${t().continueBot}</button>
      </div>`;
    bodyEl.querySelector('[data-handoff-openbot]').onclick =
      () => openInBot(tool);
    return;
  }
  const fail = (e) => {
    const code = String((e && e.code) || '');
    if ((e && (e.status === 410 || e.status === 403)) ||
        /expired|not_found|not_owner|owner/.test(code))
      clearHandoff(); /* dead token: do not resurrect the banner */
    bodyEl.innerHTML = `<p class="handoff-error">${esc(bridgeErrText(e))}</p>
      <div class="handoff-actions">
        <button type="button" class="secondary" data-handoff-retry>${t().retry}</button>
        <button type="button" class="primary" data-handoff-openbot>${t().continueBot}</button>
      </div>`;
    bodyEl.querySelector('[data-handoff-retry]').onclick = () => load();
    bodyEl.querySelector('[data-handoff-openbot]').onclick =
      () => openInBot(tool);
  };
  const load = async () => {
    bodyEl.innerHTML = `<p class="handoff-meta">${t().handoffLoading}</p>`;
    let info;
    try {
      info = await bridge('handoff_info',
        { token: h.token, tool: tool.id, tool_id: tool.id });
    } catch (e) { fail(e); return; }
    if (!banner.isConnected) return;
    /* Server shape: {handoff:{expires_at(sec),catalog_id}, tool:{...},
       input:{file_name,file_size,mime_type,kind,text?}} — flatten it. */
    const inp = info.input || {};
    info = { ...info, ...inp,
      name: inp.file_name || info.name || info.filename,
      size: inp.file_size || info.size,
      mime: inp.mime_type || info.mime || info.type,
      text: inp.text || info.text,
      kind: inp.kind || info.kind,
      expires_at: (info.handoff && info.handoff.expires_at) ||
        info.expires_at };
    const name = info.name || 'anjamino-file';
    const expiresMs = Number(info.expires_at) > 0
      ? (Number(info.expires_at) < 1e12
        ? Number(info.expires_at) * 1000 : Number(info.expires_at)) : 0;
    const meta = [name, info.size ? humanSize(info.size) : '',
      info.mime || '',
      expiresMs ? new Date(expiresMs).toLocaleString(
        lang === 'fa' ? 'fa-IR' : 'en-GB') : ''].filter(Boolean);
    bodyEl.innerHTML = `
      <p class="handoff-meta">📎 ${meta.map((m) => bdi(m)).join(' · ')}</p>
      <div class="handoff-actions">
        <button type="button" class="primary phone-primary" data-handoff-download>${t().downloadInject}</button>
        <button type="button" class="secondary" data-handoff-run>${t().runBotWorker}</button>
        <button type="button" class="secondary" data-handoff-panel>${t().openBotPanel}</button>
      </div>`;
    const busy = (on) => bodyEl.querySelectorAll('button')
      .forEach((b) => { b.disabled = on; });
    bodyEl.querySelector('[data-handoff-download]').onclick = async () => {
      busy(true);
      try {
        const blob = await downloadHandoffBlob(tool, h.token, info, banner);
        const how = await injectHandoffFile(tool, blob, name);
        await notifyBotMiniApp(tool, h.token);
        setBotProgress(banner, 100,
          how === 'injected' ? t().injected : t().downloadedPhone);
        toast(how === 'injected' ? t().injected : t().downloadedPhone);
        setTimeout(() => setBotProgress(banner, null), 2600);
      } catch (e) {
        setBotProgress(banner, null);
        if (e && (e.status === 410 || e.status === 403)) fail(e);
        else toast(bridgeErrText(e));
      } finally { busy(false); }
    };
    const botAction = (action, doneMsg) => async () => {
      busy(true);
      try {
        const res = await bridge(action,
          { token: h.token, tool: tool.id, tool_id: tool.id });
        toast(doneMsg);
        openTelegramUrl(res.url || res.deep_link || res.link ||
          `https://t.me/${BOT_USERNAME}`);
      } catch (e) {
        if (e && (e.status === 410 || e.status === 403)) fail(e);
        else { toast(bridgeErrText(e)); openInBot(tool); }
      } finally { busy(false); }
    };
    bodyEl.querySelector('[data-handoff-run]').onclick =
      botAction('handoff_run', t().handoffRunSent);
    bodyEl.querySelector('[data-handoff-panel]').onclick =
      botAction('handoff_panel', t().handoffPanelSent);
    showTransferPopup(tool, h, info, name, banner);
  };
  load();
}
function bindBotButtons(root, tool) {
  root.querySelectorAll('[data-bot-cta]').forEach((cta) => {
    const go = cta.querySelector('[data-bot-tool]');
    if (go) go.onclick = () => openToolInBot(tool);
    const send = cta.querySelector('[data-bot-send]');
    if (send) send.onclick = async () => {
      send.disabled = true;
      try { await sendCurrentToBot(tool, cta); }
      finally { send.disabled = false; }
    };
    renderBotRecent(cta, tool);
  });
  bindHandoffBanner(root, tool);
}

/* ---------- tool page anatomy ---------- */
/* Client-only fallbacks for tools no studio claims (or whose studios all
   declined): the tail of the old synchronous dispatch chain. */
function renderClientFallback(tool, body) {
  if (tool.client === 'image') imageTool(tool, body);
  else if (tool.client === 'color') colorTool(tool, body);
  else if (tool.client === 'percent' || tool.client === 'unit') calcTool(tool, body);
  else if (tool.client) textTool(tool, body);
  else body.innerHTML = `<p>${tool.surface === 'excluded' ? t().excludedNote
    : tool.surface === 'secure-local' ? t().secureNote : t().soon}</p>
    <p style="color:var(--ink-3);font-weight:650">${t().continueBotHint}</p>`;
}
/* Async studio render: load the tool's primary studio (skeleton is
   already in the shell), fall back to its other memberships if a load
   fails or render() declines, then to the client fallbacks. A sequence
   token + isConnected check drops results for pages already left. */
let toolRenderSeq = 0;
async function renderStudio(tool, body, seq) {
  const keys = studioKeys(tool);
  let loadFailed = false;
  for (const key of keys) {
    let studio;
    try { studio = await loadStudio(key); }
    catch { loadFailed = true; continue; }
    if (seq !== toolRenderSeq || !body.isConnected) return;
    body.removeAttribute('aria-busy');
    let handled = false;
    try { handled = studio.render(tool, body, lang, toolCtx(tool)); }
    catch { handled = false; }
    if (handled !== false) return;
    body.innerHTML = '';
  }
  if (seq !== toolRenderSeq || !body.isConnected) return;
  body.removeAttribute('aria-busy');
  if (keys.length && loadFailed) {
    body.innerHTML = `<p>${t().loadFail}</p>
      <button type="button" class="primary" data-studio-retry>${t().retry}</button>`;
    body.querySelector('[data-studio-retry]').onclick = () => {
      body.setAttribute('aria-busy', 'true');
      body.innerHTML = studioSkeletonHtml(tool);
      renderStudio(tool, body, seq);
    };
    return;
  }
  renderClientFallback(tool, body);
}
/* Related and popular were two 8-card grids: each left an orphan row
   with empty space beside it, and the lists overlapped. Merge them into
   one de-duplicated grid (12 cards = full rows at desktop width). */
function relatedSectionHtml(related, popular) {
  const seen = new Set();
  const merged = [...related, ...popular].filter((x) => {
    if (seen.has(x.id)) return false;
    seen.add(x.id); return true;
  }).slice(0, 12);
  if (!merged.length) return '';
  return `<div id="related">${section(t().related, gridHtml(merged))}</div>`;
}
function viewTool(tool) {
  pushRecent(tool.id);
  const seq = ++toolRenderSeq;
  const cat = toolCat(tool);
  const [cls, label] = badge(tool);
  const related = catTools(cat).filter((x) => x.id !== tool.id).slice(0, 8);
  const popular = TOP_TOOLS.map(byId).filter((x) => x && x.id !== tool.id).slice(0, 8);
  const primary = studioKeys(tool)[0];
  const skeleton = primary && !studioLoaded(primary)
    ? studioSkeletonHtml(tool) : '';
  if (isEditorTool(tool)) {
    $('view').innerHTML = `
    ${handoffHtml(tool)}
    <section id="toolBody" class="editor-host"${skeleton ? ' aria-busy="true"' : ''}>${skeleton}</section>
    ${botCtaHtml(tool, false)}
    ${relatedSectionHtml(related, popular)}`;
    bindBotButtons($('view'), tool);
    bindCards($('view'));
    scrollTopInstant();
    renderStudio(tool, $('toolBody'), seq).then(() => {
      /* Word counter's studio focuses its textarea on render, which can
         pull the page back down after navigation; land at the top. */
      if (tool.id === 'word-counter' && seq === toolRenderSeq)
        scrollTopInstant();
    });
    return;
  }
  $('view').innerHTML = `
    <div class="jk"><div class="jk-top"><span class="jk-cat">${esc(catLabel(cat))}</span>
      <h1>${bdi(tool.title)}</h1>
      <button class="jk-ico" id="favBtn">${favs.includes(tool.id) ? '⭐' : '☆'}</button>
      <a class="jk-link" href="#related">↗ ${t().related}</a><span class="jk-spacer"></span>
      <span class="badge ${cls}">${label}</span>
      <span class="jk-local">● ${t().local}</span></div>
    <div class="jk-tip">💡 <span>${bdi(tool.desc || tool.title)}</span>
      <button class="jk-x" onclick="this.parentElement.remove()">✕</button></div>
    <div class="jk-main"><section class="jk-center">
    ${handoffHtml(tool)}
    ${isPhone(tool) ? '' : botCtaHtml(tool, true)}
    <section id="toolBody"${skeleton ? ' aria-busy="true"' : ''}>${skeleton}</section>
    ${isPhone(tool) ? botCtaHtml(tool, false) : ''}
    </section><aside class="jk-right"><h3>${t().related}</h3>
      ${related.slice(0,5).map(x=>`<a class="jk-card" href="#/tool/${x.id}"><span aria-hidden="true">${toolIcon(x)}</span> ${bdi(x.title)}</a>`).join('')}
      <h3>${esc(catLabel(cat))}</h3><p class="jk-hint">${esc(catLabel(cat))} · ${label}</p></aside></div>
    <div class="jk-status"><span>● ${bdi(tool.desc || tool.title)}</span>
      <span class="jk-end">${t().runsLocal}</span></div></div>
    ${section(t().howTo, `<div class="guide">
      <div class="step"><b class="n">${faNum(1)}</b><h3>${t().step1}</h3><p>${t().step1d}</p></div>
      <div class="step"><b class="n">${faNum(2)}</b><h3>${t().step2}</h3><p>${t().step2d}</p></div>
      <div class="step"><b class="n">${faNum(3)}</b><h3>${t().step3}</h3><p>${t().step3d}</p></div>
    </div>`)}
    ${section(t().faq, `<div class="faq">
      <details><summary>${t().faq1}</summary><p>${t().faq1a}</p></details>
      <details><summary>${t().faq2}</summary><p>${t().faq2a}</p></details>
    </div>`)}
    ${relatedSectionHtml(related, popular)}`;
  $('favBtn').onclick = () => { toggleFav(tool.id); renderAll(); };
  bindBotButtons($('view'), tool);
  bindCards($('view'));
  scrollTopInstant();
  renderStudio(tool, $('toolBody'), seq);
}

/* ---------- list / about / settings ---------- */
function viewList(kind) {
  const ids = kind === 'favorites' ? favs : recents;
  const tools = ids.map(byId).filter(Boolean);
  $('view').innerHTML = `<section class="hero2" style="padding-top:10px">
      <h1>${kind === 'favorites' ? '⭐ ' + t().favorites : '🕘 ' + t().recent}</h1></section>
    ${tools.length ? gridHtml(tools)
      : `<p class="empty">${kind === 'favorites' ? t().emptyFav : t().emptyRecent}</p>`}`;
  bindCards($('view'));
}
function viewAbout() {
  $('view').innerHTML = `<section class="hero2"><div class="drop-icon">🧰</div>
    <h1>${t().aboutT}</h1><p>${t().aboutD}</p>
    <p class="stats">${t().stats(faNum(catalog.tools.length),
      faNum(catalog.tools.filter(isPhone).length))}</p></section>
    ${section(t().cats, `<div class="catcards">${CATS.map((cat, i) =>
      `<button class="catcard" data-catlink="${cat.slug}" style="--cat:${cat.color}">
        <span class="num">${faNum(String(i + 1).padStart(2, '0'))} / ${faNum(12)}</span>
        <h3>${cat.icon} ${esc(catLabel(cat))}</h3>
        <p>${lang === 'fa' ? cat.descFa : cat.descEn}</p></button>`).join('')}</div>`)}`;
  $('view').querySelectorAll('[data-catlink]').forEach((b) => {
    b.onclick = () => nav('#/cat/' + b.dataset.catlink);
  });
}
function localBytes() {
  let n = 0;
  for (let i = 0; i < localStorage.length; i++) {
    const k = localStorage.key(i);
    if (!k || !k.startsWith(NS)) continue;
    n += (k.length + (localStorage.getItem(k) || '').length) * 2;
  }
  const size = n < 1024 ? `${faNum(n)} B` : `${faNum((n / 1024).toFixed(1))} KB`;
  return `<bdi dir="ltr">${size}</bdi>`; /* unit stays after the number in RTL */
}
function viewSettings() {
  const themeCard = (key, label, bg) =>
    `<button class="themecard ${settings.theme === key ? 'on' : ''}" data-theme="${key}">
      <div class="sw" style="background:${bg}"></div>${label}</button>`;
  $('view').innerHTML = `<div class="settings-wrap">
    <h1 style="font-size:32px;font-weight:800;letter-spacing:-.03em;margin:6px 0 4px">${t().setTitle}</h1>
    <p style="color:var(--ink-3);font-weight:650;margin:0 0 22px">${t().setSub}</p>
    <div class="setrow account-card">${avatarHtml()}
      <div class="grow"><h3>${bdi(ACCOUNT.name)}</h3><p>${ACCOUNT.guest ? t().guestAccount : t().account}\u00A0· ${t().accountDb}</p>
      <p class="account-meta"><span>${t().username}: <bdi dir="ltr">${ACCOUNT.username ? '@' + esc(ACCOUNT.username) : t().noUsername}</bdi></span>
      <span>${t().userId}: <bdi dir="ltr">${esc(ACCOUNT.id)}</bdi></span></p></div></div>
    <div class="setrow"><div class="grow"><h3>${t().theme}</h3><p>${t().themeD}</p></div>
      <div class="themecards">
        ${themeCard('light', t().light, 'linear-gradient(135deg,#fdfcf9 55%,#f6dc84)')}
        ${themeCard('dark', t().dark, 'linear-gradient(135deg,#1e1d1b 55%,#8ea2ff)')}
        ${themeCard('system', t().system, 'linear-gradient(90deg,#fdfcf9 50%,#1e1d1b 50%)')}
      </div></div>
    <div class="setrow"><div class="grow"><h3>${t().recentFiles}</h3><p>${t().recentFilesD}</p></div>
      <span class="switch-ctl"><span class="switch-state" id="setRecentState">${settings.recentFiles ? t().on : t().off}</span>
      <label class="switch"><input type="checkbox" id="setRecent" aria-label="${t().recentFiles}" ${settings.recentFiles ? 'checked' : ''}><i></i></label></span></div>
    <div class="setrow"><div class="grow"><h3>${t().sidebar}</h3><p>${t().sidebarD}</p></div>
      <span class="switch-ctl"><span class="switch-state" id="setSidebarState">${settings.sidebar ? t().expanded : t().collapsed}</span>
      <label class="switch"><input type="checkbox" id="setSidebar" aria-label="${t().sidebar}" ${settings.sidebar ? 'checked' : ''}><i></i></label></span></div>
    <div class="setrow"><div class="grow"><h3>${t().recent}</h3><p>${faNum(recents.length)} ${t().tools}</p></div>
      <button class="secondary" id="clearHistory">${t().clearHistory}</button></div>
    <div class="setrow"><div class="grow"><h3>${t().localData}</h3><p>${t().stored(localBytes())}</p></div>
      <button class="dangerbtn" id="eraseAll">${t().erase}</button></div>
    <div class="setrow"><div class="grow"><h3>${t().support}</h3><p>${t().tag}</p></div>
      <button class="sb-cta" id="setCoffee" style="margin:0">${t().coffee}</button></div></div>`;
  wireAvatarFallback($('view'));
  $('view').querySelectorAll('[data-theme]').forEach((b) => {
    b.onclick = () => { settings.theme = b.dataset.theme; saveSettings(); renderAll(); };
  });
  const syncRecentState = () => { const el = $('setRecentState');
    if (el) { el.textContent = settings.recentFiles ? t().on : t().off;
      el.classList.toggle('off', !settings.recentFiles); } };
  syncRecentState();
  $('setRecent').onchange = (e) => { settings.recentFiles = e.target.checked; saveSettings(); syncRecentState(); };
  const syncSidebarState = () => {
    const el = $('setSidebarState');
    if (el) {
      el.textContent = settings.sidebar ? t().expanded : t().collapsed;
      el.classList.toggle('off', !settings.sidebar);
    }
  };
  syncSidebarState();
  $('setSidebar').onchange = (e) => {
    settings.sidebar = e.target.checked; saveSettings(); renderSidebar();
    syncSidebarState();
  };
  $('clearHistory').onclick = () => {
    recents = []; store.set('recent', recents); store.set('history', recents); renderAll();
  };
  $('eraseAll').onclick = () => {
    Object.keys(localStorage).filter((k) => k.startsWith(NS))
      .forEach((k) => localStorage.removeItem(k));
    try { sessionStorage.removeItem(nsKey('handoff')); } catch {}
    favs = []; recents = [];
    settings = { theme: 'system', recentFiles: true, sidebar: true };
    applyTheme(); renderAll();
  };
  $('setCoffee').onclick = () => {
    if (tg && tg.openTelegramLink) tg.openTelegramLink('https://t.me/mamadeve');
    else window.open('https://t.me/mamadeve', '_blank');
  };
}

/* ---------- locked screen (outside Telegram) ---------- */
function renderLocked() {
  document.documentElement.lang = lang;
  document.documentElement.dir = t().dir;
  $('sidebar').innerHTML = ''; $('topbar').innerHTML = ''; $('foot').innerHTML = '';
  $('palette').hidden = true;
  $('view').innerHTML = `<section class="locked" role="alert">
    <div class="locked-card">
      <div class="locked-icon" aria-hidden="true">🔒</div>
      <h1>${t().lockedT}</h1><p>${t().lockedB}</p>
      <a class="primary locked-btn" href="https://t.me/${BOT_USERNAME}"
        target="_blank" rel="noopener">${t().openBot}</a>
      <div class="locked-lang">
        <button type="button" data-lock-lang="fa" class="${lang === 'fa' ? 'on' : ''}">فارسی</button>
        <button type="button" data-lock-lang="en" class="${lang === 'en' ? 'on' : ''}">English</button>
      </div>
    </div></section>`;
  $('view').querySelectorAll('[data-lock-lang]').forEach((b) => {
    b.onclick = () => { lang = b.dataset.lockLang; renderLocked(); };
  });
}

/* ---------- router / boot ---------- */
function renderAll() {
  if (!AUTHORIZED) { renderLocked(); return; }
  renderSidebar(); renderTopbar(); renderFooter(); route(false);
}
function route(scroll = true) {
  if (!AUTHORIZED) { renderLocked(); return; }
  closeDrawer();
  const hash = location.hash || '#/';
  let m;
  if ((m = hash.match(/^#\/tool\/(.+)/))) {
    let tool=null;try{tool=byId(decodeURIComponent(m[1]));}catch{tool=null;}
    if (!tool) { location.hash = '#/tools'; return; }
    routeState = { name: 'tool', tool, slug: toolCat(tool).slug };
    renderSidebar(); renderTopbar(); viewTool(tool);
  } else if ((m = hash.match(/^#\/cat\/([\w-]+)/)) && CAT_BY_SLUG[m[1]]) {
    routeState = { name: 'cat', cat: CAT_BY_SLUG[m[1]], slug: m[1] };
    renderSidebar(); renderTopbar(); viewCategory(routeState.cat);
  } else if (hash === '#/tools') {
    routeState = { name: 'tools' }; renderSidebar(); renderTopbar(); viewTools();
  } else if (hash === '#/settings') {
    routeState = { name: 'settings' }; renderSidebar(); renderTopbar(); viewSettings();
  } else if (hash === '#/favorites') {
    routeState = { name: 'favorites' }; renderSidebar(); renderTopbar(); viewList('favorites');
  } else if (hash === '#/recent') {
    routeState = { name: 'recent' }; renderSidebar(); renderTopbar(); viewList('recent');
  } else if (hash === '#/about') {
    routeState = { name: 'about' }; renderSidebar(); renderTopbar(); viewAbout();
  } else {
    routeState = { name: 'home' }; renderSidebar(); renderTopbar(); viewHome();
    scheduleIdlePrefetch();
  }
  const autoKey = routeState.name + ':' + (routeState.slug || '');
  if (autoKey !== lastAutoCatKey) {
    lastAutoCatKey = autoKey;
    if ((routeState.name === 'cat' || routeState.name === 'tool') && routeState.slug &&
        openCatSlug !== routeState.slug) {
      openCatSlug = routeState.slug;
      renderSidebar();
    }
  }
  if (tg && tg.BackButton) {
    if (routeState.name === 'home') tg.BackButton.hide();
    else {
      tg.BackButton.show();
    }
  }
  if (scroll && routeState.name !== 'tool') scrollTopInstant();
}
/* Slider fill: keep --fill in sync with value (studios set value directly). */
function syncRange(el){
  const min=Number(el.min)||0;
  const max=el.max===''||el.max==null?100:Number(el.max);
  const span=(max-min)||1;
  const frac=Math.min(1,Math.max(0,((Number(el.value)||0)-min)/span));
  el.style.setProperty('--fill',(frac*100)+'%');
  /* Unitless fraction lets CSS inset the fill by the thumb radius, so
     the fill edge lands on the thumb centre at 0% and 100% too. */
  el.style.setProperty('--fill-frac',String(frac));
}
function syncRanges(root){(root||document).querySelectorAll('input[type=range]').forEach(syncRange);}
document.addEventListener('input',(e)=>{if(e.target.matches&&e.target.matches('input[type=range]'))syncRange(e.target);},true);
new MutationObserver(()=>syncRanges()).observe(document.body,{childList:true,subtree:true});
if(tg&&tg.BackButton)try{tg.BackButton.onClick(()=>{location.hash='#/';});}catch{}
document.addEventListener('click',(e)=>{const a=e.target.closest&&e.target.closest('a[href="#related"]');
  if(a){e.preventDefault();const el=document.getElementById('related');
    if(el)el.scrollIntoView({behavior:'smooth',block:'start'});}});
window.addEventListener('hashchange', () => route());
matchMedia('(prefers-color-scheme: dark)').addEventListener('change', applyTheme);
document.addEventListener('paste', (e) => {
  if (routeState.name !== 'home') return;
  const file = [...(e.clipboardData?.files || [])][0];
  if (!file) return;
  const drop = $('udrop');
  if (drop) {
    const box = drop.parentElement.querySelector('.suggest-box');
    box.innerHTML = `<p style="font-weight:850">${bdi(file.name)} · ${t().suggest}</p>
      ${gridHtml(suggestForFile(file))}`;
    bindCards(box);
  }
});
if (!AUTHORIZED) {
  renderLocked();
} else {
$('view').innerHTML = `<div class="grid">${Array.from({ length: 12 },
  () => '<div class="skeleton"></div>').join('')}</div>`;
applyTheme();
fetch('catalog.json').then((r) => r.json()).then((data) => {
  catalog = data;
  document.documentElement.lang = lang;
  document.documentElement.dir = t().dir;
  renderFooter();
  route();
  bridgeBoot();
  scheduleIdlePrefetch();
  const startTool = launchParams.toolId;
  if (startTool && byId(startTool))
    location.hash = '#/tool/' + startTool; /* exact selected tool, even if a stale hash persisted */
}).catch(() => { $('view').innerHTML = '<p class="empty">catalog.json ?</p>'; });
}
