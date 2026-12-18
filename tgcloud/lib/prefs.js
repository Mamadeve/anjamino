import { db } from 'sdk';
import { desc, eq } from 'sdk/db';
import { jobs, settings } from '../schema.js';
import { mainKeyboard, TOOL_TITLE } from './ui.js';
import { INSTANT_BY_ID } from './instant.js';

export async function getSetting(key) {
  const row = await db.select().from(settings).where(eq(settings.key, key)).get().catch(() => null);
  return row?.value ?? null;
}

export async function setSetting(key, value) {
  await db.delete(settings).where(eq(settings.key, key)).run().catch(() => {});
  await db.insert(settings).values({ key, value: String(value) }).run().catch(() => {});
}

export const toolLabel = (toolId) =>
  TOOL_TITLE[toolId] || INSTANT_BY_ID[toolId]?.title || toolId;

export async function rememberTool(userId, toolId) {
  if (!userId || !toolId) return;
  const key = `recent:${userId}`;
  let list = [];
  try { list = JSON.parse(await getSetting(key) || '[]'); } catch { list = []; }
  list = [toolId, ...list.filter((id) => id !== toolId)].slice(0, 6);
  await setSetting(key, JSON.stringify(list));
}

export async function recentTools(userId, limit = 2) {
  const seen = new Set();
  const out = [];
  let stored = [];
  try { stored = JSON.parse(await getSetting(`recent:${userId}`) || '[]'); } catch { stored = []; }
  for (const toolId of stored) {
    if (toolId && !seen.has(toolId)) { seen.add(toolId); out.push([toolId, toolLabel(toolId)]); }
    if (out.length >= limit) return out;
  }
  const rows = await db.select().from(jobs)
    .where(eq(jobs.owner_telegram_id, userId))
    .orderBy(desc(jobs.created_at)).limit(12).all().catch(() => []);
  for (const row of rows) {
    if (row.tool_id && !seen.has(row.tool_id)) {
      seen.add(row.tool_id);
      out.push([row.tool_id, toolLabel(row.tool_id)]);
    }
    if (out.length >= limit) break;
  }
  return out;
}

export async function homeKeyboard(userId) {
  return mainKeyboard(await recentTools(userId, 2));
}

export async function getPref(userId, toolId) {
  try {
    return JSON.parse(await getSetting(`pref:${userId}:${toolId}`) || 'null');
  } catch { return null; }
}

export async function setPref(userId, toolId, params) {
  if (!userId || !toolId || !params) return;
  await setSetting(`pref:${userId}:${toolId}`, JSON.stringify(params));
}
