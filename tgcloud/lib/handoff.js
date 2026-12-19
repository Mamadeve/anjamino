import { db } from 'sdk';
import { eq } from 'sdk/db';
import { settings } from '../schema.js';

// Expiring, user-bound handoff tokens shared by the bot, the Mini App
// bridge endpoint and the worker endpoint. A token points at one stored
// input row; it never encodes the input id itself, so guessing ids (the
// old numeric web_app_data path) cannot reach another user's file.
export const HANDOFF_TTL_SECONDS = 24 * 60 * 60;

const nowSec = () => Math.floor(Date.now() / 1000);
const posInt = (value) => {
  const n = Number(value);
  return Number.isInteger(n) && n > 0 ? n : null;
};
const chatInt = (value) => { // group chat ids are negative
  const n = Number(value);
  return Number.isInteger(n) && n !== 0 ? n : null;
};
const cleanId = (value) => {
  const s = typeof value === 'string' ? value.trim() : '';
  return /^[A-Za-z0-9][A-Za-z0-9._-]{0,127}$/.test(s) ? s : null;
};

// Settings helpers report success instead of swallowing it: a handoff
// token whose row never landed is a dead Mini App button, so callers
// (createHandoff) must know the write failed and degrade gracefully.
export async function setSetting(key, value) {
  await db.delete(settings).where(eq(settings.key, key)).run().catch(() => {});
  try {
    await db.insert(settings).values({ key, value: String(value) }).run();
    return true;
  } catch { return false; }
}

export async function getSetting(key) {
  const row = await db.select().from(settings).where(eq(settings.key, key)).get().catch(() => null);
  return row?.value ?? null;
}

export async function deleteSetting(key) {
  try {
    await db.delete(settings).where(eq(settings.key, key)).run();
    return true;
  } catch { return false; }
}

function randomToken() {
  const bytes = new Uint8Array(24);
  crypto.getRandomValues(bytes);
  let out = '';
  for (const b of bytes) out += b.toString(16).padStart(2, '0');
  return out;
}

// createHandoff(userId, inputId, { tool, catalog, job }) -> token string.
// Returns '' when there is nothing to hand off (or the token could not be
// stored), so callers can pass the result straight into a keyboard
// builder and the Mini App button simply opens without a file.
export async function createHandoff(userId, inputId, opts = {}) {
  const owner = posInt(userId);
  const input = posInt(inputId);
  if (!owner || !input) return '';
  const token = randomToken();
  const created = nowSec();
  const spec = {
    v: 1,
    owner,
    input,
    tool: cleanId(opts.tool),
    catalog: cleanId(opts.catalog),
    job: posInt(opts.job),
    chat_id: chatInt(opts.chat_id),
    panel_message_id: posInt(opts.panel_message_id),
    created_at: created,
    expires_at: created + HANDOFF_TTL_SECONDS,
  };
  return (await setSetting(`handoff:${token}`, JSON.stringify(spec))) ? token : '';
}

async function readSpec(token) {
  const clean = String(token || '').trim();
  if (!/^[a-f0-9]{32,64}$/.test(clean)) return { clean, spec: null };
  let spec = null;
  try { spec = JSON.parse(await getSetting(`handoff:${clean}`) || 'null'); } catch { spec = null; }
  if (!spec || typeof spec !== 'object' || Array.isArray(spec)) return { clean, spec: null };
  return { clean, spec };
}

// resolveHandoff(token, userId) -> spec | null.
// Enforces shape, expiry and ownership. Expired tokens are deleted.
// A token owned by someone else resolves to null without being deleted,
// so probing cannot destroy the real owner's handoff.
export async function resolveHandoff(token, userId) {
  const { clean, spec } = await readSpec(token);
  if (!spec || !posInt(spec.input) || !posInt(spec.owner)) return null;
  if (!Number.isFinite(Number(spec.expires_at)) || Number(spec.expires_at) <= nowSec()) {
    await deleteSetting(`handoff:${clean}`);
    return null;
  }
  if (userId != null && Number(spec.owner) !== Number(userId)) return null;
  return { ...spec, token: clean };
}

// Attach the bot panel/progress message that carries this token, so the
// bridge can close that exact window once work moves to the Mini App.
// Only routing fields may be patched — never owner/input/expiry, so a
// patch can neither rebind nor resurrect a token.
export async function updateHandoff(token, patch = {}) {
  const { clean, spec } = await readSpec(token);
  if (!spec) return false;
  if (!Number.isFinite(Number(spec.expires_at)) || Number(spec.expires_at) <= nowSec()) {
    await deleteSetting(`handoff:${clean}`);
    return false;
  }
  const next = { ...spec };
  if ('chat_id' in patch) next.chat_id = chatInt(patch.chat_id);
  if ('panel_message_id' in patch) next.panel_message_id = posInt(patch.panel_message_id);
  if ('job' in patch) next.job = posInt(patch.job);
  if ('tool' in patch) next.tool = cleanId(patch.tool);
  if ('catalog' in patch) next.catalog = cleanId(patch.catalog);
  return setSetting(`handoff:${clean}`, JSON.stringify(next));
}
