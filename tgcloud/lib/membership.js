import { api, db } from 'sdk';
import { eq } from 'sdk/db';
import { settings } from '../schema.js';
import { keyboard } from './ui.js';

export const CHANNEL = '@mamadeve';
export const CHANNEL_URL = 'https://t.me/mamadeve';
const CACHE_SECONDS = 3600;

export const JOIN_BANNER = `<b>انجامینو</b> 🧰

برای استفاده از ربات،
اول عضو کانال ما شو:

📣 <b>мамаdev</b>
${CHANNEL}

عضو که شدی، دکمه بررسی رو بزن.`;

export function joinKeyboard() {
  return keyboard([
    [{ text: '📣 عضویت در کانال', url: CHANNEL_URL }],
    [{ text: '✅ عضو شدم، بررسی کن', callback_data: 'check:member' }],
  ]);
}

export async function isMember(userId, { fresh = false } = {}) {
  const key = `member:${userId}`;
  if (!fresh) {
    const row = await db.select().from(settings).where(eq(settings.key, key)).get().catch(() => null);
    if (row?.value) {
      try {
        const cached = JSON.parse(row.value);
        if (cached.until > Math.floor(Date.now() / 1000)) return cached.member;
      } catch { /* ignore */ }
    }
  }
  let member;
  try {
    const result = await api.getChatMember({ chat_id: CHANNEL, user_id: userId });
    member = ['creator', 'administrator', 'member'].includes(result?.status)
      || (result?.status === 'restricted' && result?.is_member);
  } catch {
    // ربات هنوز ادمین کانال نیست و نمی‌تواند عضویت را بخواند؛
    // تا وقتی ادمین شود، کاربر را قفل نمی‌کنیم.
    return true;
  }
  const value = JSON.stringify({
    member, until: Math.floor(Date.now() / 1000) + CACHE_SECONDS,
  });
  await db.delete(settings).where(eq(settings.key, key)).run().catch(() => {});
  await db.insert(settings).values({ key, value }).run().catch(() => {});
  return member;
}

export async function sendJoin(chatId) {
  const row = await db.select().from(settings)
    .where(eq(settings.key, 'join_banner_file_id')).get().catch(() => null);
  if (row?.value) {
    const sent = await api.sendPhoto({
      chat_id: chatId, photo: row.value, caption: JOIN_BANNER,
      parse_mode: 'HTML', reply_markup: joinKeyboard(),
    }).catch(() => null);
    if (sent) return sent;
  }
  return api.sendMessage({
    chat_id: chatId, text: JOIN_BANNER, parse_mode: 'HTML',
    reply_markup: joinKeyboard(),
  });
}

const JOIN_NAGS = [
  'چک کردم رفیق، عضو نشدی 🙂',
  'بازم چک کردم دیوث 😂 هنوز عضو نشدی؛ اول عضو شو بعد این دکمه رو بزن',
  'بابا چند بار بزنم؟ 😂 کانال فرار نمی‌کنه، جوین بده بعد بیا',
  'تو هنوز اینجایی؟ 😂 عضویت یه دکمه‌ست رفیق، بزنش خلاص',
];

export async function joinNag(userId) {
  const key = `join_attempts:${userId}`;
  const row = await db.select().from(settings).where(eq(settings.key, key)).get().catch(() => null);
  const attempts = (Number(row?.value) || 0) + 1;
  await db.delete(settings).where(eq(settings.key, key)).run().catch(() => {});
  await db.insert(settings).values({ key, value: String(attempts) }).run().catch(() => {});
  return JOIN_NAGS[Math.min(attempts, JOIN_NAGS.length) - 1];
}

export async function resetJoinNag(userId) {
  await db.delete(settings).where(eq(settings.key, `join_attempts:${userId}`)).run().catch(() => {});
}
