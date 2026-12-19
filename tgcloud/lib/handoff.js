import { db } from 'sdk';
import { eq } from 'sdk/db';
import { settings } from '../schema.js';

// Expiring, user-bound handoff tokens shared by the bot, the Mini App
// bridge endpoint and the worker endpoint. A token points at one stored
// input row; it never encodes the input id itself, so guessing ids (the
// old numeric web_app_data path) cannot reach another user's file.
export const HANDOFF_TTL_SECONDS = 24 * 60 * 60;

const nowSec = () => Math.floor(Date.now() / 1000);

export async function setSetting(key, value) {
  await db.delete(settings).where(eq(settings.key, key)).run().catch(() => {});
  await db.insert(settings).values({ key, value: String(value) }).run().catch(() => {});
}

export async function getSetting(key) {
  const row = await db.select().from(settings).where(eq(settings.key, key)).get().catch(() => null);
  return row?.value ?? null;
}

export async function deleteSetting(key) {
  await db.delete(settings).where(eq(settings.key, key)).run().catch(() => {});
}

function randomToken() {
  const bytes = new Uint8Array(24);
  crypto.getRandomValues(bytes);
  let out = '';
  for (const b of bytes) out += b.toString(16).padStart(2, '0');
  return out;
}

// createHandoff(userId, inputId, { tool, catalog, job }) -> token string.
// Returns '' when there is nothing to hand off, so callers can pass the
// result straight into a keyboard builder.
export async function createHandoff(userId, inputId, opts = {}) {
  const owner = Number(userId);
  const input = Number(inputId);
  if (!owner || !input) return '';
  const token = randomToken();
  const created = nowSec();
  const spec = {
    v: 1,
    owner,
    input,
    tool: opts.tool || null,
    catalog: opts.catalog || null,
    job: opts.job ? Number(opts.job) : null,
    chat_id: opts.chat_id ? Number(opts.chat_id) : null,
    panel_message_id: opts.panel_message_id ? Number(opts.panel_message_id) : null,
    created_at: created,
    expires_at: created + HANDOFF_TTL_SECONDS,
  };
  await setSetting(`handoff:${token}`, JSON.stringify(spec));
  return token;
}

// resolveHandoff(token, userId) -> spec | null.
// Enforces shape, expiry and ownership. Expired tokens are deleted.
// A token owned by someone else resolves to null without being deleted,
// so probing cannot destroy the real owner's handoff.
export async function resolveHandoff(token, userId) {
  const clean = String(token || '').trim();
  if (!/^[a-f0-9]{32,64}$/.test(clean)) return null;
  let spec = null;
  try { spec = JSON.parse(await getSetting(`handoff:${clean}`) || 'null'); } catch { spec = null; }
  if (!spec || typeof spec !== 'object' || !spec.input || !spec.owner) return null;
  if (!spec.expires_at || Number(spec.expires_at) <= nowSec()) {
    await deleteSetting(`handoff:${clean}`);
    return null;
  }
  if (userId != null && Number(spec.owner) !== Number(userId)) return null;
  return { ...spec, token: clean };
}

// Attach the bot panel/progress message that carries this token, so the
// bridge can close that exact window once work moves to the Mini App.
export async function updateHandoff(token, patch = {}) {
  const clean = String(token || '').trim();
  if (!/^[a-f0-9]{32,64}$/.test(clean)) return false;
  let spec = null;
  try { spec = JSON.parse(await getSetting(`handoff:${clean}`) || 'null'); } catch { spec = null; }
  if (!spec || typeof spec !== 'object') return false;
  await setSetting(`handoff:${clean}`, JSON.stringify({ ...spec, ...patch }));
  return true;
}
