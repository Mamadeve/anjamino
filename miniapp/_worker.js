// Cloudflare Pages advanced-mode worker for the Anjamino Mini App.
//
// POST /api/bridge is proxied to the bot's tgcloud bridge endpoint,
// forwarding the Authorization header (TMA <base64(initData)>) and the
// JSON body untouched; the bot validates initData server-side. Every
// other path is served from the static assets as before.
const BRIDGE_UPSTREAM = 'https://app9169014267.tgcloud.ai/api/bridge';

export default {
  async fetch(request, env) {
    const url = new URL(request.url);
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
