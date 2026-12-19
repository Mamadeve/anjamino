import { api } from 'sdk';
import { runTextTool } from '../lib/tools.js';
import { CHANNEL, isMember } from '../lib/membership.js';
import { MAINTENANCE, MAINTENANCE_TEXT } from '../lib/maintenance.js';

export default async function (query) {
  if (MAINTENANCE) {
    return api.answerInlineQuery({
      inline_query_id: query.id,
      results: [{
        type: 'article', id: 'maintenance', title: MAINTENANCE_TEXT,
        description: 'یه کم دیگه برگرد رفیق',
        input_message_content: { message_text: MAINTENANCE_TEXT },
      }],
      cache_time: 0, is_personal: true,
    });
  }
  // Inline mode is bot access outside the Mini App: same mandatory
  // channel membership as messages/callbacks, no bypass.
  if (!(await isMember(query.from.id))) {
    return api.answerInlineQuery({
      inline_query_id: query.id,
      results: [{
        type: 'article', id: 'join', title: 'اول عضو کانال شو 📣',
        description: `برای استفاده از انجامینو عضو ${CHANNEL} شو و بعد توی ربات شروع کن`,
        input_message_content: {
          message_text: `🧰 انجامینو — اول عضو ${CHANNEL} شو، بعد از ربات استفاده کن.`,
        },
      }],
      cache_time: 0,
      is_personal: true,
    });
  }
  const text = (query.query || '').trim();
  if (!text) {
    return api.answerInlineQuery({
      inline_query_id: query.id,
      results: [{
        type: 'article', id: 'help', title: 'انجامینو 🧰',
        description: 'متن رو بنویس تا ابزارهای سریع بیان',
        input_message_content: { message_text: '🧰 انجامینو — بفرست، انجامش می‌دم.' },
      }],
      cache_time: 0,
    });
  }
  const options = [
    ['text.analyze', 'تحلیل متن'],
    ['text.clean', 'پاک‌سازی متن'],
    ['text.slug', 'ساخت اسلاگ'],
    ['text.case_snake', 'snake_case'],
    ['text.case_upper', 'حروف بزرگ'],
    ['text.fancy_bold', 'متن بولد'],
    ['dev.hash', 'هش SHA-256'],
    ['dev.base64_encode', 'Base64'],
  ];
  const results = [];
  for (const [toolId, title] of options) {
    try {
      const result = runTextTool(toolId, text);
      results.push({
        type: 'article', id: toolId, title,
        description: result.slice(0, 80),
        input_message_content: { message_text: result.slice(0, 3900) },
      });
    } catch { /* skip */ }
  }
  return api.answerInlineQuery({ inline_query_id: query.id, results, cache_time: 0 });
}
