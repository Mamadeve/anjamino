// Cloudflare Pages advanced-mode worker for the Anjamino Mini App.
//
// POST /api/bridge is proxied to the bot's tgcloud bridge endpoint,
// forwarding the Authorization header (TMA <base64(initData)>) and the
// JSON body untouched; the bot validates initData server-side. Every
// other path is served from the static assets as before.
const BRIDGE_UPSTREAM = 'https://app9169014267.tgcloud.ai/api/bridge';

// Mini App-first downloads: Telegram's native WebApp.downloadFile needs
// an HTTPS URL, and blob:/data: anchors are silently ignored in the
// WebView. The Mini App POSTs the export blob here, it is parked in the
// edge cache under an unguessable token for one hour, and downloadFile
// fetches it straight to the phone — no bot chat involved. Secure-local
// tools never use this route (their secret stays on the device).
const FILE_CACHE = 'anjamino-files';
const FILE_MAX = 50 * 1024 * 1024;
async function handleFile(request, url) {
  const cache = await caches.open(FILE_CACHE);
  if (request.method === 'POST' && url.pathname === '/api/file') {
    if (!request.headers.get('Authorization'))
      return Response.json({ ok: false, error: 'unauthorized' },
        { status: 401, headers: { 'Cache-Control': 'no-store' } });
    const body = await request.arrayBuffer();
    if (!body.byteLength || body.byteLength > FILE_MAX)
      return Response.json({ ok: false, error: 'too_large' },
        { status: 413, headers: { 'Cache-Control': 'no-store' } });
    let name = 'anjamino-output';
    try {
      name = decodeURIComponent(request.headers.get('X-File-Name') || name)
        .replace(/[\r\n"]/g, '').slice(0, 180) || name;
    } catch {}
    const token = [...crypto.getRandomValues(new Uint8Array(16))]
      .map((b) => b.toString(16).padStart(2, '0')).join('');
    const fileUrl = new URL('/api/file/' + token, url.origin);
    await cache.put(new Request(fileUrl), new Response(body, {
      headers: {
        'Content-Type': request.headers.get('Content-Type') ||
          'application/octet-stream',
        'Content-Disposition':
          "attachment; filename*=UTF-8''" + encodeURIComponent(name),
        'Cache-Control': 'public, s-maxage=3600',
      },
    }));
    return Response.json({ ok: true, url: fileUrl.href },
      { headers: { 'Cache-Control': 'no-store' } });
  }
  if ((request.method === 'GET' || request.method === 'HEAD') &&
      /^\/api\/file\/[a-f0-9]{32}$/.test(url.pathname)) {
    const hit = await cache.match(new Request(url.href));
    if (!hit) return new Response('gone', { status: 410,
      headers: { 'Cache-Control': 'no-store' } });
    const out = new Headers(hit.headers);
    out.set('Cache-Control', 'private, no-store');
    return new Response(request.method === 'HEAD' ? null : hit.body,
      { status: 200, headers: out });
  }
  return Response.json({ ok: false, error: 'method_not_allowed' },
    { status: 405, headers: { 'Cache-Control': 'no-store' } });
}

export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    if (url.pathname === '/api/file' ||
        url.pathname.startsWith('/api/file/'))
      return handleFile(request, url);
    if (url.pathname !== '/api/bridge') {
      const res = await env.ASSETS.fetch(request);
      const out = new Headers(res.headers);
      // Advanced mode may bypass _headers; mirror its cache rules here.
      out.set('Cache-Control', url.pathname.startsWith('/vendor/')
        ? 'public, max-age=31536000, immutable'
        : 'public, max-age=0, must-revalidate');
      return new Response(res.body, { status: res.status,
        statusText: res.statusText, headers: out });
    }
    if (request.method === 'OPTIONS') {
      return new Response(null, {
        status: 204,
        headers: {
          'Access-Control-Allow-Origin': url.origin,
          'Access-Control-Allow-Methods': 'POST, OPTIONS',
          'Access-Control-Allow-Headers': 'Authorization, Content-Type',
          'Access-Control-Max-Age': '86400',
        },
      });
    }
    if (request.method !== 'POST') {
      return Response.json(
        { ok: false, error: 'method_not_allowed' },
        { status: 405, headers: { 'Cache-Control': 'no-store' } });
    }
    const headers = new Headers();
    const auth = request.headers.get('Authorization');
    if (auth) headers.set('Authorization', auth);
    headers.set('Content-Type',
      request.headers.get('Content-Type') || 'application/json');
    let upstream;
    try {
      upstream = await fetch(BRIDGE_UPSTREAM, {
        method: 'POST',
        headers,
        body: await request.arrayBuffer(),
      });
    } catch {
      return Response.json(
        { ok: false, error: 'bridge_unreachable' },
        { status: 502, headers: { 'Cache-Control': 'no-store' } });
    }
    const out = new Headers(upstream.headers);
    out.set('Cache-Control', 'no-store');
    out.delete('Content-Encoding');
    out.delete('Content-Length');
    return new Response(upstream.body, {
      status: upstream.status,
      statusText: upstream.statusText,
      headers: out,
    });
  },
};
