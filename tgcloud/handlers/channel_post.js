import { db } from 'sdk';
import { eq } from 'sdk/db';
import { settings } from '../schema.js';

// Private asset channel: owner posts GIFs/stickers here for the bot to reuse.
// Capture file_ids into settings; never reply in the channel.
const setSetting = async (key, value) => {
  await db.delete(settings).where(eq(settings.key, key)).run().catch(() => {});
  await db.insert(settings).values({ key, value }).run().catch(() => {});
};
const getSetting = async (key) => {
  const row = await db.select().from(settings).where(eq(settings.key, key)).get().catch(() => null);
  return row?.value || '';
};

export default async function (post) {
  if (!post?.chat) return;
  const items = [];
  if (post.sticker?.file_id) items.push({ kind: 'sticker', file_id: post.sticker.file_id,
    emoji: post.sticker.emoji || null });
  if (post.animation?.file_id) items.push({ kind: 'gif', file_id: post.animation.file_id });
  if (!items.length) return;
  let library = [];
  try { library = JSON.parse(await getSetting('asset_media_library') || '[]'); } catch {}
  for (const item of items) {
    await setSetting(item.kind === 'sticker' ? 'asset_sticker_file_id' : 'asset_gif_file_id',
      item.file_id);
    library = library.filter((x) => x.file_id !== item.file_id);
    library.push({ ...item, chat_id: post.chat.id, message_id: post.message_id || null,
      at: Math.floor(Date.now() / 1000) });
  }
  await setSetting('asset_media_library', JSON.stringify(library.slice(-100)));
  await setSetting('asset_channel_chat_id', String(post.chat.id));
}
