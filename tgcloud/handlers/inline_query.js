import { api } from 'sdk';
import { runTextTool } from '../lib/tools.js';

export default async function (query) {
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
