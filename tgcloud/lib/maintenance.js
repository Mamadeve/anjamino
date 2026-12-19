import { api, db } from 'sdk';
import { eq } from 'sdk/db';
import { settings } from '../schema.js';

// Maintenance mode (2026-12-19, Mohammad): bot is off for update.
// Every message/callback/inline gets ONLY this photo + caption.
// To turn back on: set MAINTENANCE=false and redeploy.
export const MAINTENANCE = true;
export const MAINTENANCE_TEXT = '🛠 ربات داره آپدیت می‌شه رفیق، یه کم دیگه برگرد';

export async function sendMaintenance(chatId) {
  if (!chatId) return null;
  const row = await db.select().from(settings)
    .where(eq(settings.key, 'maintenance_photo_file_id')).get().catch(() => null);
  if (row?.value) {
    const sent = await api.sendPhoto({
      chat_id: chatId, photo: row.value, caption: MAINTENANCE_TEXT,
    }).catch(() => null);
    if (sent) return sent;
  }
  return api.sendMessage({ chat_id: chatId, text: MAINTENANCE_TEXT })
    .catch(() => null);
}
