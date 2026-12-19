import { api, db } from 'sdk';
import { desc, eq } from 'sdk/db';
import { favorites, inputs, jobs, settings, users } from '../schema.js';
import { detectFile, detectText, FILE_TOOLS, runTextTool, searchTools, TEXT_TOOLS } from '../lib/tools.js';
import { categoriesKeyboard, ensureMenuButton, esc, keyboard, miniAppButton, favoritesText, formatSize, HELP, historyText, jobCard, KIND_LABEL, REPLY_ACTIONS, replyKeyboard, searchCard, send, sendCard, TOOL_TITLE, toolKeyboard, TOOLS_TEXT, WELCOME } from '../lib/ui.js';
import { homeKeyboard, rememberTool, toolLabel } from '../lib/prefs.js';
import { isMember, sendJoin } from '../lib/membership.js';
import { INSTANT_BY_ID, INSTANT_GROUPS, instantGroupsKeyboard, instantKeyboard, runInstant } from '../lib/instant.js';
import { CATALOG_BY_ID } from '../lib/catalog.js';

const instantResult = async (chatId, tool, input, args, userId) => {
  if (userId) await rememberTool(userId, tool.id);
  try {
    return send(chatId, runInstant(tool.id, input, args), replyKeyboard('main'));
  } catch (err) {
    return send(chatId, `❌ نشد رفیق.\n${err?.message || tool.usage}`, replyKeyboard('main'));
  }
};

async function ensureUser(from) {
  const existing = await db.select().from(users).where(eq(users.telegram_id, from.id)).get().catch(() => null);
  if (!existing) {
    await db.insert(users).values({
      telegram_id: from.id,
      username: from.username || null,
      first_name: from.first_name || null,
      language: from.language_code || 'fa',
    }).run().catch(() => {});
  }
}


// --- Mini App bridge (rev26): catalog deep links + web_app_data ---
const setSetting = async (key, value) => {
  await db.delete(settings).where(eq(settings.key, key)).run().catch(() => {});
  await db.insert(settings).values({ key, value }).run().catch(() => {});
};
const getSetting = async (key) => {
  const row = await db.select().from(settings).where(eq(settings.key, key)).get().catch(() => null);
  return row?.value || '';
};
const TEXT_INPUT_TOOLS = new Set(['business.documents', 'barcode.generate', 'qr.wifi_vcard', 'qr.generate', 'pdf.from_text', 'code.to_image']);
async function openCatalogTool(chatId, userId, catalogId) {
  const entry = CATALOG_BY_ID[catalogId];
  if (!entry) {
    return sendCard(chatId,
      '<b>این ابزار رو پیدا نکردم</b> 🔍\n\nاز جستجو پیداش کن یا توی مینی‌اپ ببینش.',
      keyboard([[miniAppButton('🧰 باز کردن مینی‌اپ')],
        [{ text: '🔍 جستجو', callback_data: 'menu:search' },
         { text: '🏠 منوی اصلی', callback_data: 'menu:home' }]]));
  }
  await rememberTool(userId, entry.botToolId || entry.id).catch(() => {});
  const title = TOOL_TITLE[entry.botToolId] || INSTANT_BY_ID[entry.botToolId]?.title || entry.title;
  const appRow = [miniAppButton('🧰 همین ابزار در مینی‌اپ', entry.id)];
  const homeRow = [{ text: '🏠 منوی اصلی', callback_data: 'menu:home' }];
  if (!entry.botToolId) {
    const why = entry.status === 'excluded'
      ? 'این یکی فقط توی مرورگر/مینی‌اپ اجرا می‌شه رفیق.'
      : entry.status && entry.status.startsWith('secure')
        ? 'این ابزار حساسه و فقط روی گوشی خودت توی مینی‌اپ اجرا می‌شه؛ چیزی به ربات نمی‌فرسته. 🛡'
        : 'این ابزار توی مینی‌اپ روی گوشی خودت اجرا می‌شه رفیق.';
    return sendCard(chatId, `<b>${esc(title)}</b>\n\n${why}`,
      keyboard([appRow, homeRow]));
  }
  const instant = INSTANT_BY_ID[entry.botToolId];
  if (instant) {
    if (!instant.needsArgs) {
      try {
        const result = runInstant(instant.id, '', '');
        return sendCard(chatId, `<b>${esc(instant.title)}</b>\n\n<code>${esc(result)}</code>`,
          keyboard([appRow,
            [{ text: '⭐ محبوب کن', callback_data: `fav:${instant.id}` }, ...homeRow]]));
      } catch { /* fall through to prompt */ }
    }
    await setSetting(`await_tool:${userId}`, instant.id);
    await sendCard(chatId,
      `<b>${esc(instant.title)}</b>\n\n${esc(instant.usage)}\n\nهمین‌جا بنویسش، یا توی مینی‌اپ انجامش بده:`,
      keyboard([appRow, homeRow]));
    return send(chatId, '⌨️ منتظر ورودی‌ام؛ لغو از دکمه‌های پایین.', replyKeyboard('await'));
  }
  if (TEXT_INPUT_TOOLS.has(entry.botToolId)) {
    const params = entry.botToolId === 'business.documents' ? { kind: 'invoice' }
      : entry.botToolId === 'barcode.generate' ? { kind: 'code128' }
      : entry.botToolId === 'qr.wifi_vcard' ? { mode: entry.id === 'vcard-qr' ? 'vcard' : 'wifi' } : {};
    await setSetting(`await_text:${userId}`,
      JSON.stringify({ tool: entry.botToolId, params }));
    const prompt = entry.botToolId === 'business.documents'
      ? 'ردیف‌ها رو این‌جوری بفرست:\n<code>فروشنده: فروشگاه من | خریدار: مشتری</code>\n<code>عنوان کالا | تعداد | قیمت تومان</code>'
      : entry.botToolId === 'qr.wifi_vcard'
        ? (params.mode === 'wifi' ? 'اسم شبکه و رمز رو بفرست:\n<code>اسم شبکه | رمز</code>' : 'نام و شماره رو بفرست:\n<code>نام | شماره | ایمیل</code>')
        : 'متن رو همین‌جا بفرست رفیق.';
    await sendCard(chatId, `<b>${esc(title)}</b>\n\n${prompt}`, keyboard([appRow, homeRow]));
    return send(chatId, '⌨️ منتظر ورودی‌ام؛ لغو از دکمه‌های پایین.', replyKeyboard('await'));
  }
  if (entry.kind === 'text') {
    await setSetting(`await_tool:${userId}`, entry.botToolId);
    await sendCard(chatId,
      `<b>${esc(title)}</b>\n\nمتن رو همین‌جا بفرست، یا توی مینی‌اپ انجامش بده:`,
      keyboard([appRow, homeRow]));
    return send(chatId, '⌨️ منتظر ورودی‌ام؛ لغو از دکمه‌های پایین.', replyKeyboard('await'));
  }
  await setSetting(`await_catalog:${userId}`, entry.id);
  await sendCard(chatId,
    `<b>${esc(title)}</b>\n\n${KIND_LABEL[entry.kind] || 'فایل'} رو بفرست رفیق؛ دکمه همین ابزار اول پنل میاد.\nاگه خواستی روی گوشی خودت انجام بشه، مینی‌اپ رو باز کن:`,
    keyboard([appRow, homeRow]));
  return send(chatId, '⌨️ فایل رو بفرست، یا از دکمه‌های پایین ادامه بده.', replyKeyboard('file'));
}
async function handleWebAppData(chatId, userId, raw) {
  let data = null;
  try { data = JSON.parse(String(raw || '').slice(0, 4096)); } catch { data = null; }
  if (!data || typeof data !== 'object') {
    return send(chatId, 'داده مینی‌اپ رو نفهمیدم رفیق؛ دوباره امتحان کن.', replyKeyboard('main'));
  }
  if (data.action === 'handoff_download') {
    const entry = CATALOG_BY_ID[data.tool] || null;
    const token = String(data.token || '');
    let spec = null;
    if (token) {
      try { spec = JSON.parse(await getSetting(`handoff:${token}`) || 'null'); } catch { spec = null; }
      if (!spec && /^\d+$/.test(token)) spec = { input: Number(token) };
    }
    const input = spec?.input
      ? await db.select().from(inputs).where(eq(inputs.id, Number(spec.input))).get().catch(() => null)
      : null;
    if (!input || input.owner_telegram_id !== userId || !entry?.botToolId) {
      return sendCard(chatId,
        '<b>فایل قبلی رو پیدا نکردم</b> 📎\n\nفایل رو دوباره به ربات بفرست رفیق؛ دکمه ابزارش خودش میاد.',
        keyboard([[miniAppButton('🧰 باز کردن مینی‌اپ', entry?.id || '')],
          [{ text: '🏠 منوی اصلی', callback_data: 'menu:home' }]]));
    }
    const tools = FILE_TOOLS[input.kind] || FILE_TOOLS.file;
    const title = TOOL_TITLE[entry.botToolId] || entry.title;
    const panel = [[entry.botToolId, `▶️ ${title}`],
      ...tools.filter(([id]) => id !== entry.botToolId)];
    await sendCard(chatId,
      `<b>${esc(input.file_name || 'فایلت')}</b> 📎\n\nادامه با همون فایل؛ ابزار انتخاب‌شده اوله:`,
      toolKeyboard(panel, input.id));
    return send(chatId, '⌨️ ابزار رو از بالا انتخاب کن.', replyKeyboard('file'));
  }
  if (typeof data.result === 'string' && data.result.trim()) {
    const entry = CATALOG_BY_ID[data.tool] || null;
    const title = entry ? (TOOL_TITLE[entry.botToolId] || entry.title) : 'نتیجه مینی‌اپ';
    await send(chatId, `✅ ${title}\n\n${data.result.slice(0, 3900)}`);
    return sendCard(chatId, 'قدم بعدی چیه رفیق؟', keyboard([
      [miniAppButton('🧰 ادامه در مینی‌اپ', entry?.id || '')],
      [{ text: '🧰 ابزارها', callback_data: 'menu:tools' },
       { text: '🏠 منوی اصلی', callback_data: 'menu:home' }],
    ]));
  }
  return send(chatId, 'از مینی‌اپ چیزی رسید ولی خالی بود رفیق.', replyKeyboard('main'));
}

export default async function (message) {
  if (!message?.chat || !message?.from) return;
  const chatId = message.chat.id;
  await ensureUser(message.from);
  let text = (message.text || '').trim();
  if (!(await isMember(message.from.id))) {
    return sendJoin(chatId);
  }
  if (message.web_app_data?.data) {
    return handleWebAppData(chatId, message.from.id, message.web_app_data.data);
  }
  // ضربه روی کیبورد پاسخ = دستور؛ حالت انتظار قبلی پاک می‌شود.
  if (REPLY_ACTIONS[text]) {
    if (REPLY_ACTIONS[text] !== '/cancel') for (const prefix of ['await_tool', 'await_text', 'await_meme', 'await_pdf', 'await_search', 'await_second', 'await_catalog']) {
      await db.delete(settings).where(eq(settings.key, `${prefix}:${message.from.id}`)).run().catch(() => {});
    }
    text = REPLY_ACTIONS[text];
  }

  if (text && !text.startsWith('/')) {
    const toolKey = `await_tool:${message.from.id}`;
    const waitingTool = await db.select().from(settings).where(eq(settings.key, toolKey)).get().catch(() => null);
    if (waitingTool?.value) {
      await db.delete(settings).where(eq(settings.key, toolKey)).run().catch(() => {});
      if (INSTANT_BY_ID[waitingTool.value]) {
        return instantResult(chatId, INSTANT_BY_ID[waitingTool.value], '', text, message.from.id);
      }
      try {
        await rememberTool(message.from.id, waitingTool.value).catch(() => {});
        return send(chatId, String(runTextTool(waitingTool.value, text)).slice(0, 3900), replyKeyboard('main'));
      } catch (err) {
        return send(chatId, `❌ نشد رفیق.\n${err?.message || 'ورودی رو یه جور دیگه بفرست.'}`, replyKeyboard('main'));
      }
    }
    const textKey = `await_text:${message.from.id}`;
    const waitingText = await db.select().from(settings).where(eq(settings.key, textKey)).get().catch(() => null);
    if (waitingText?.value) {
      await db.delete(settings).where(eq(settings.key, textKey)).run().catch(() => {});
      let spec = null;
      try { spec = JSON.parse(waitingText.value); } catch { /* ignore */ }
      if (spec?.tool) {
        const params = { ...(spec.params || {}) };
        if (spec.field === 'pattern') params.pattern = text;
        else if (spec.field === 'value') params.value = text;
        else params.text = text;
        const [row] = await db.insert(inputs).values({
          owner_telegram_id: message.from.id, chat_id: chatId,
          kind: 'text', text_value: text,
        }).returning().run();
        const [job] = await db.insert(jobs).values({
          owner_telegram_id: message.from.id, chat_id: chatId,
          input_id: spec.input ? Number(spec.input) : row.id,
          tool_id: spec.tool, params: JSON.stringify(params), status: 'queued',
        }).returning().run();
        const sent = await sendCard(chatId,
          jobCard({ id: job.id, toolId: spec.tool, stage: 'queued', percent: 0 }),
          { inline_keyboard: [[{ text: '🚫 لغو کار', callback_data: `cancel:${job.id}` }]] });
        if (sent?.message_id) {
          await db.update(jobs).set({ status_message_id: sent.message_id })
            .where(eq(jobs.id, job.id)).run().catch(() => {});
        }
        return sent;
      }
    }
    const memeKey = `await_meme:${message.from.id}`;
    const waitingMeme = await db.select().from(settings).where(eq(settings.key, memeKey)).get().catch(() => null);
    if (waitingMeme?.value) {
      await db.delete(settings).where(eq(settings.key, memeKey)).run().catch(() => {});
      const [top, bottom] = text.split('|').map((v) => v.trim());
      const [job] = await db.insert(jobs).values({
        owner_telegram_id: message.from.id, chat_id: chatId,
        input_id: Number(waitingMeme.value), tool_id: 'image.meme_caption',
        params: JSON.stringify(bottom ? { mode: 'meme', top, bottom } : { mode: 'meme', top }),
        status: 'queued',
      }).returning().run();
      const sent = await sendCard(chatId,
        jobCard({ id: job.id, toolId: 'image.meme_caption', stage: 'queued', percent: 0 }),
        { inline_keyboard: [[{ text: '🚫 لغو کار', callback_data: `cancel:${job.id}` }]] });
      if (sent?.message_id) {
        await db.update(jobs).set({ status_message_id: sent.message_id })
          .where(eq(jobs.id, job.id)).run().catch(() => {});
      }
      return sent;
    }
    const pdfKey = `await_pdf:${message.from.id}`;
    const waitingPdf = await db.select().from(settings).where(eq(settings.key, pdfKey)).get().catch(() => null);
    if (waitingPdf?.value) {
      await db.delete(settings).where(eq(settings.key, pdfKey)).run().catch(() => {});
      let spec = null;
      try { spec = JSON.parse(waitingPdf.value); } catch { /* ignore */ }
      if (spec?.tool) {
        const params = { ...(spec.params || {}) };
        if (spec.tool === 'pdf.organize') params.pages = text;
        else if (spec.tool === 'pdf.header_footer') {
          const [header, footer] = text.split('|').map((v) => v.trim());
          params.header = header || ''; params.footer = footer || '';
        } else if (spec.tool === 'pdf.bates') params.prefix = text === '-' ? '' : text;
        else if (spec.tool === 'pdf.encrypt') params.user_password = text;
        else if (spec.tool === 'pdf.decrypt') params.password = text;
        else if (spec.tool === 'pdf.change_password') {
          const [oldPassword, newPassword] = text.split('|').map((v) => v.trim());
          if (!oldPassword || !newPassword) return send(chatId, 'رمز فعلی و جدید رو با | جدا کن رفیق.');
          params.old_password = oldPassword; params.new_password = newPassword;
        } else params.text = text;
        const [job] = await db.insert(jobs).values({
          owner_telegram_id: message.from.id, chat_id: chatId,
          input_id: Number(spec.input), tool_id: spec.tool,
          params: JSON.stringify(params), status: 'queued',
        }).returning().run();
        const sent = await sendCard(chatId,
          jobCard({ id: job.id, toolId: spec.tool, stage: 'queued', percent: 0 }),
          { inline_keyboard: [[{ text: '🚫 لغو کار', callback_data: `cancel:${job.id}` }]] });
        if (sent?.message_id) {
          await db.update(jobs).set({ status_message_id: sent.message_id })
            .where(eq(jobs.id, job.id)).run().catch(() => {});
        }
        return sent;
      }
    }
    const key = `await_search:${message.from.id}`;
    const waiting = await db.select().from(settings).where(eq(settings.key, key)).get().catch(() => null);
    if (waiting) {
      await db.delete(settings).where(eq(settings.key, key)).run().catch(() => {});
      const [html, kb] = searchCard(searchTools(text), text);
      await sendCard(chatId, html, kb);
      return send(chatId, '⌨️ از دکمه‌های پایین هم می‌تونی ادامه بدی.', replyKeyboard('main'));
    }
  }
  if (text.startsWith('/qr')) {
    const payload = text.slice(3).trim();
    if (!payload) return send(chatId, 'متن یا لینک QR رو بعد از دستور بنویس؛ مثلاً: /qr https://t.me/mamadeve');
    const [row] = await db.insert(inputs).values({
      owner_telegram_id: message.from.id, chat_id: chatId,
      kind: 'text', text_value: payload,
    }).returning().run();
    const [job] = await db.insert(jobs).values({
      owner_telegram_id: message.from.id, chat_id: chatId,
      input_id: row.id, tool_id: 'qr.generate', status: 'queued',
    }).returning().run();
    const sent = await sendCard(chatId,
      jobCard({ id: job.id, toolId: 'qr.generate', stage: 'queued', percent: 0 }));
    if (sent?.message_id) {
      await db.update(jobs).set({ status_message_id: sent.message_id })
        .where(eq(jobs.id, job.id)).run().catch(() => {});
    }
    return sent;
  }
  if (text.startsWith('/placeholder')) {
    const parts = text.slice('/placeholder'.length).trim().split(/\s+/).filter(Boolean);
    const w = Math.min(4000, Math.max(16, parseInt(parts[0]) || 800));
    const h = Math.min(4000, Math.max(16, parseInt(parts[1]) || 600));
    const label = parts.slice(2).join(' ') || `${w}×${h}`;
    const [row] = await db.insert(inputs).values({
      owner_telegram_id: message.from.id, chat_id: chatId, kind: 'text', text_value: label,
    }).returning().run();
    const [job] = await db.insert(jobs).values({
      owner_telegram_id: message.from.id, chat_id: chatId, input_id: row.id,
      tool_id: 'image.placeholder',
      params: JSON.stringify({ width: w, height: h, text: label }), status: 'queued',
    }).returning().run();
    const sent = await sendCard(chatId,
      jobCard({ id: job.id, toolId: 'image.placeholder', stage: 'queued', percent: 0 }));
    if (sent?.message_id) {
      await db.update(jobs).set({ status_message_id: sent.message_id })
        .where(eq(jobs.id, job.id)).run().catch(() => {});
    }
    return sent;
  }
  if (text.startsWith('/noise') || text.startsWith('/pattern')) {
    const isNoise = text.startsWith('/noise');
    const arg = text.slice(isNoise ? 6 : 8).trim().toLowerCase();
    const modes = isNoise ? ['gray','color','film'] : ['dots','stripes','grid','checker','diagonal'];
    const faModes = isNoise ? { 'خاکستری':'gray','رنگی':'color','فیلم':'film' }
      : { 'خال':'dots','راه':'stripes','شبکه':'grid','شطرنجی':'checker','مورب':'diagonal' };
    const mode = modes.includes(arg) ? arg : faModes[arg];
    if (!mode) return send(chatId, isNoise
      ? '🎞 بافت نویز\n\nیکی رو بزن:\n/noise gray · خاکستری\n/noise color · رنگی\n/noise film · گرین فیلم'
      : '🎨 ساخت الگو\n\nیکی رو بزن:\n/pattern dots · خال‌خالی\n/pattern stripes · راه‌راه\n/pattern grid · شبکه‌ای\n/pattern checker · شطرنجی\n/pattern diagonal · مورب');
    const toolId = isNoise ? 'design.noise_texture' : 'design.pattern_image';
    const [row] = await db.insert(inputs).values({
      owner_telegram_id: message.from.id, chat_id: chatId, kind: 'text', text_value: mode,
    }).returning().run();
    const [job] = await db.insert(jobs).values({
      owner_telegram_id: message.from.id, chat_id: chatId, input_id: row.id,
      tool_id: toolId, params: JSON.stringify({ mode }), status: 'queued',
    }).returning().run();
    const sent = await sendCard(chatId, jobCard({ id: job.id, toolId, stage: 'queued', percent: 0 }));
    if (sent?.message_id) await db.update(jobs).set({ status_message_id: sent.message_id }).where(eq(jobs.id, job.id)).run().catch(() => {});
    return sent;
  }
  if (text.startsWith('/synth')) {
    const parts = text.slice('/synth'.length).trim().split(/\s+/).filter(Boolean);
    const kinds = { tone: 'tone', noise: 'noise', sweep: 'sweep', dtmf: 'dtmf',
      metronome: 'metronome', binaural: 'binaural',
      'تن': 'tone', 'نویز': 'noise', 'مترونوم': 'metronome', 'باینورال': 'binaural' };
    const kind = kinds[parts[0]];
    if (!kind) return send(chatId, '🎛 ساخت صدا\n\nیکی رو انتخاب کن:\n/synth tone · تن ۴۴۰ هرتز\n/synth noise · نویز صورتی\n/synth sweep · جاروی فرکانس\n/synth dtmf · صدای دکمه تلفن\n/synth metronome · مترونوم\n/synth binaural · باینورال\n\nمدت رو هم می‌تونی بنویسی: /synth tone ۱۰');
    const faDigits = (v) => String(v || '').replace(/[۰-۹]/g, (c) => '۰۱۲۳۴۵۶۷۸۹'.indexOf(c));
    const dur = Math.min(60, Math.max(1, parseInt(faDigits(parts[1])) || 5));
    const [row] = await db.insert(inputs).values({
      owner_telegram_id: message.from.id, chat_id: chatId, kind: 'text', text_value: kind,
    }).returning().run();
    const [job] = await db.insert(jobs).values({
      owner_telegram_id: message.from.id, chat_id: chatId, input_id: row.id,
      tool_id: 'audio.synth', params: JSON.stringify({ kind, duration_seconds: dur }),
      status: 'queued',
    }).returning().run();
    const sent = await sendCard(chatId,
      jobCard({ id: job.id, toolId: 'audio.synth', stage: 'queued', percent: 0 }),
      { inline_keyboard: [[{ text: '🚫 لغو کار', callback_data: `cancel:${job.id}` }]] });
    if (sent?.message_id) {
      await db.update(jobs).set({ status_message_id: sent.message_id })
        .where(eq(jobs.id, job.id)).run().catch(() => {});
    }
    return sent;
  }
  if (/^\/(invoice|receipt|quote|bill|expense|packing|purchase|proforma|credit)\b/.test(text)) {
    const kind = text.slice(1).split(/\s+/)[0];
    const payload = text.slice(kind.length + 1).trim();
    if (!payload) {
      const key = `await_text:${message.from.id}`;
      await db.delete(settings).where(eq(settings.key, key)).run().catch(() => {});
      await db.insert(settings).values({ key,
        value: JSON.stringify({ tool: 'business.documents', params: { kind } }) }).run().catch(() => {});
      return sendCard(chatId, '<b>سند کسب‌وکار</b> 🧾\n\nردیف‌ها رو این‌جوری بفرست:\n<code>فروشنده: فروشگاه من | خریدار: مشتری | شماره: ۱۲۳</code>\n<code>عنوان کالا | تعداد | قیمت تومان</code>\n<code>مالیات: ۱۰</code> (اختیاری)', replyKeyboard('await'));
    }
    const [row] = await db.insert(inputs).values({
      owner_telegram_id: message.from.id, chat_id: chatId, kind: 'text', text_value: payload,
    }).returning().run();
    const [job] = await db.insert(jobs).values({
      owner_telegram_id: message.from.id, chat_id: chatId, input_id: row.id,
      tool_id: 'business.documents', params: JSON.stringify({ kind, text: payload }), status: 'queued',
    }).returning().run();
    const sent = await sendCard(chatId,
      jobCard({ id: job.id, toolId: 'business.documents', stage: 'queued', percent: 0 }),
      { inline_keyboard: [[{ text: '🚫 لغو کار', callback_data: `cancel:${job.id}` }]] });
    if (sent?.message_id) {
      await db.update(jobs).set({ status_message_id: sent.message_id })
        .where(eq(jobs.id, job.id)).run().catch(() => {});
    }
    return sent;
  }
  if (text.startsWith('/barcode')) {
    const payload = text.slice('/barcode'.length).trim();
    if (!payload) {
      const key = `await_text:${message.from.id}`;
      await db.delete(settings).where(eq(settings.key, key)).run().catch(() => {});
      await db.insert(settings).values({ key,
        value: JSON.stringify({ tool: 'barcode.generate', params: { kind: 'code128' } }) }).run().catch(() => {});
      return send(chatId, 'متن یا عدد بارکد رو بفرست 🏷', replyKeyboard('await'));
    }
    const digits = payload.replace(/\D/g, '');
    const kind = digits.length === 12 || digits.length === 13 ? 'ean13'
      : digits.length === 11 ? 'upc' : 'code128';
    const [row] = await db.insert(inputs).values({
      owner_telegram_id: message.from.id, chat_id: chatId, kind: 'text', text_value: payload,
    }).returning().run();
    const [job] = await db.insert(jobs).values({
      owner_telegram_id: message.from.id, chat_id: chatId, input_id: row.id,
      tool_id: 'barcode.generate', params: JSON.stringify({ kind, text: payload }), status: 'queued',
    }).returning().run();
    const sent = await sendCard(chatId,
      jobCard({ id: job.id, toolId: 'barcode.generate', stage: 'queued', percent: 0 }),
      { inline_keyboard: [[{ text: '🚫 لغو کار', callback_data: `cancel:${job.id}` }]] });
    if (sent?.message_id) {
      await db.update(jobs).set({ status_message_id: sent.message_id })
        .where(eq(jobs.id, job.id)).run().catch(() => {});
    }
    return sent;
  }
  if (text.startsWith('/wifiqr') || text.startsWith('/vcard')) {
    const mode = text.startsWith('/vcard') ? 'vcard' : 'wifi';
    const payload = text.replace(/^\/(wifiqr|vcard)/, '').trim();
    if (!payload) {
      const key = `await_text:${message.from.id}`;
      await db.delete(settings).where(eq(settings.key, key)).run().catch(() => {});
      await db.insert(settings).values({ key,
        value: JSON.stringify({ tool: 'qr.wifi_vcard', params: { mode } }) }).run().catch(() => {});
      return send(chatId, mode === 'wifi'
        ? 'اسم شبکه و رمز رو بفرست:\nاسم شبکه | رمز\n⚠️ رمز وای‌فای رو فقط وقتی بفرست که QR رو برای خودت می‌خوای.'
        : 'نام و شماره رو بفرست:\nنام | شماره | ایمیل', replyKeyboard('await'));
    }
    const [row] = await db.insert(inputs).values({
      owner_telegram_id: message.from.id, chat_id: chatId, kind: 'text', text_value: payload,
    }).returning().run();
    const [job] = await db.insert(jobs).values({
      owner_telegram_id: message.from.id, chat_id: chatId, input_id: row.id,
      tool_id: 'qr.wifi_vcard', params: JSON.stringify({ mode, text: payload }), status: 'queued',
    }).returning().run();
    const sent = await sendCard(chatId,
      jobCard({ id: job.id, toolId: 'qr.wifi_vcard', stage: 'queued', percent: 0 }),
      { inline_keyboard: [[{ text: '🚫 لغو کار', callback_data: `cancel:${job.id}` }]] });
    if (sent?.message_id) {
      await db.update(jobs).set({ status_message_id: sent.message_id })
        .where(eq(jobs.id, job.id)).run().catch(() => {});
    }
    return sent;
  }
  if (text.startsWith('/calc')) {
    return sendCard(chatId, '<b>ابزارهای سریع</b> 🧮\n\nیه دسته انتخاب کن:', instantGroupsKeyboard());
  }
  if (text.startsWith('/text')) {
    return sendCard(chatId, '<b>ابزارهای متن</b> 📝\n\nیکی رو انتخاب کن، بعد متن رو بفرست:', instantKeyboard('text'));
  }
  if (text.startsWith('/dev')) {
    return sendCard(chatId, '<b>ابزارهای توسعه‌دهنده</b> 🧑‍💻\n\nیکی رو انتخاب کن:', instantKeyboard('dev'));
  }
  if (text.startsWith('/tools')) return sendCard(chatId, TOOLS_TEXT, categoriesKeyboard());
  if (text === '/tool' || text.startsWith('/tool ') || text.startsWith('/tool@')) {
    const rest = text.slice('/tool'.length).trim();
    const [toolId, ...argParts] = rest.split(/\s+/);
    const tool = INSTANT_BY_ID[toolId];
    if (!tool) {
      return send(chatId, 'اسم ابزار رو بنویس رفیق؛ مثلاً: /tool calc.percent ۲۵ ۲۰۰\nبا /search پیداش کن.');
    }
    if (!argParts.length && tool.needsArgs) return send(chatId, `${tool.title}\n${tool.usage}`);
    return instantResult(chatId, tool, '', argParts.join(' '), message.from.id);
  }
  if (text.startsWith('/app')) {
    const arg = text.slice('/app'.length).trim().replace(/^tool_/, '');
    const entry = CATALOG_BY_ID[arg];
    return sendCard(chatId, '<b>مینی‌اپ انجامینو</b> 🧰\n\nهمه ابزارها اینجان؛ پردازش تا جای ممکن روی گوشی خودت انجام می‌شه و فایلت بیرون نمی‌ره.', keyboard([[miniAppButton(entry ? '🧰 همین ابزار در مینی‌اپ' : '🧰 باز کردن مینی‌اپ', entry?.id || '')], [{ text: '🏠 منوی اصلی', callback_data: 'menu:home' }]]));
  }
  if (text.startsWith('/start')) {
    await ensureMenuButton(chatId);
    const payload = text.slice('/start'.length).trim().split(/\s+/)[0] || '';
    if (payload.startsWith('tool_')) {
      return openCatalogTool(chatId, message.from.id, decodeURIComponent(payload.slice(5)));
    }
    await sendCard(chatId, WELCOME, replyKeyboard('main'));
    return sendCard(chatId, 'از کجا شروع کنیم؟', await homeKeyboard(message.from.id));
  }
  if (text.startsWith('/help')) return sendCard(chatId, HELP, await homeKeyboard(message.from.id));
  if (text.startsWith('/search')) {
    const query = text.slice('/search'.length).trim();
    if (!query) {
      const key = `await_search:${message.from.id}`;
      await db.delete(settings).where(eq(settings.key, key)).run().catch(() => {});
      await db.insert(settings).values({ key, value: '1' }).run().catch(() => {});
      return sendCard(chatId, '<b>جستجوی ابزار</b> 🔍\n\nاسم ابزار رو همین‌جا بنویس؛\nمثلاً: فشرده، QR، فاکتور', replyKeyboard('await'));
    }
    const [html, kb] = searchCard(searchTools(query), query);
    return sendCard(chatId, html, kb);
  }
  if (/^\/uuid(@\w+)?$/.test(text)) return send(chatId, runTextTool('dev.uuid', ''));
  if (/^\/password(@\w+)?$/.test(text)) return send(chatId, runTextTool('dev.password', ''));
  if (text.startsWith('/favorites')) {
    const rows = await db.select().from(favorites)
      .where(eq(favorites.owner_telegram_id, message.from.id)).all().catch(() => []);
    if (!rows.length) {
      return sendCard(chatId, favoritesText([]), keyboard([
        [{ text: '🧰 ابزارها', callback_data: 'menu:tools' },
         { text: '🔍 جستجو', callback_data: 'menu:search' }],
        [{ text: '🏠 منوی اصلی', callback_data: 'menu:home' }],
      ]));
    }
    const btns = rows.slice(0, 10).map((r) => ({
      text: `⭐ ${toolLabel(r.tool_id)}`, callback_data: `recent:${r.tool_id}` }));
    const kb = [];
    for (let k = 0; k < btns.length; k += 2) kb.push(btns.slice(k, k + 2));
    kb.push([{ text: '🏠 منوی اصلی', callback_data: 'menu:home' }]);
    return sendCard(chatId,
      favoritesText(rows.map((r) => ({ ...r, tool_id: toolLabel(r.tool_id) }))), keyboard(kb));
  }
  if (text.startsWith('/history')) {
    const rows = await db.select().from(jobs)
      .where(eq(jobs.owner_telegram_id, message.from.id))
      .orderBy(desc(jobs.created_at)).limit(10).all().catch(() => []);
    if (!rows.length) {
      return sendCard(chatId, historyText([]), keyboard([
        [{ text: '🧰 ابزارها', callback_data: 'menu:tools' },
         { text: '🧮 ماشین‌حساب سریع', callback_data: 'menu:instant' }],
        [{ text: '🏠 منوی اصلی', callback_data: 'menu:home' }],
      ]));
    }
    const seen = new Set(); const btns = [];
    for (const r of rows) {
      if (seen.has(r.tool_id)) continue;
      seen.add(r.tool_id);
      btns.push({ text: `🕘 ${toolLabel(r.tool_id)}`, callback_data: `recent:${r.tool_id}` });
      if (btns.length >= 4) break;
    }
    const kb = [];
    for (let k = 0; k < btns.length; k += 2) kb.push(btns.slice(k, k + 2));
    kb.push([{ text: '🏠 منوی اصلی', callback_data: 'menu:home' }]);
    return sendCard(chatId, historyText(rows), keyboard(kb));
  }
  if (text.startsWith('/cancel')) {
    const recent = await db.select().from(jobs)
      .where(eq(jobs.owner_telegram_id, message.from.id))
      .orderBy(desc(jobs.created_at)).limit(10).all().catch(() => []);
    const active = recent.find((r) => ['queued', 'processing', 'uploading'].includes(r.status));
    let awaiting = false;
    for (const prefix of ['await_tool', 'await_text', 'await_meme', 'await_pdf', 'await_search', 'await_second', 'await_catalog']) {
      const key = `${prefix}:${message.from.id}`;
      const row = await db.select().from(settings).where(eq(settings.key, key)).get().catch(() => null);
      if (row) { awaiting = true; await db.delete(settings).where(eq(settings.key, key)).run().catch(() => {}); }
    }
    if (!active) return send(chatId, awaiting ? 'لغو شد 🚫' : 'کاری در حال انجام نیست رفیق.', replyKeyboard('main'));
    await db.update(jobs).set({ status: 'cancelled' }).where(eq(jobs.id, active.id)).run().catch(() => {});
    if (active.status_message_id) {
      await api.editMessageText({ chat_id: active.chat_id || chatId,
        message_id: active.status_message_id, parse_mode: 'HTML',
        text: jobCard({ id: active.id, toolId: active.tool_id, stage: 'cancelled', percent: 0 }),
      }).catch(() => {});
    }
    return send(chatId, 'لغو شد 🚫', replyKeyboard('main'));
  }

  const detected = detectFile(message);
  if (detected) {
    const [row] = await db.insert(inputs).values({
      owner_telegram_id: message.from.id,
      chat_id: chatId,
      kind: detected.kind,
      file_id: detected.file.file_id,
      file_name: detected.name,
      file_size: detected.file.file_size || null,
      mime_type: detected.file.mime_type || null,
      source_message_id: message.message_id || null,
    }).returning().run();
    const awaitKey = `await_second:${message.from.id}`;
    const waitingSecond = await db.select().from(settings).where(eq(settings.key, awaitKey)).get().catch(() => null);
    if (waitingSecond?.value) {
      let spec = null;
      try { spec = JSON.parse(waitingSecond.value); } catch { /* ignore */ }
      if (spec?.tool && spec.input) {
        await db.delete(settings).where(eq(settings.key, awaitKey)).run().catch(() => {});
        const [job] = await db.insert(jobs).values({
          owner_telegram_id: message.from.id, chat_id: chatId,
          input_id: Number(spec.input), input2_id: row.id, tool_id: spec.tool,
          params: JSON.stringify(spec.params || {}), status: 'queued',
        }).returning().run();
        const sent = await sendCard(chatId,
          jobCard({ id: job.id, toolId: spec.tool, fileName: detected.name, stage: 'queued', percent: 0 }),
          { inline_keyboard: [[{ text: '🚫 لغو کار', callback_data: `cancel:${job.id}` }]] });
        if (sent?.message_id) {
          await db.update(jobs).set({ status_message_id: sent.message_id })
            .where(eq(jobs.id, job.id)).run().catch(() => {});
        }
        return sent;
      }
    }
    let tools = FILE_TOOLS[detected.kind] || FILE_TOOLS.file;
    const catalogKey = `await_catalog:${message.from.id}`;
    const chosenId = await getSetting(catalogKey);
    const chosen = chosenId ? CATALOG_BY_ID[chosenId] : null;
    if (chosen?.botToolId) {
      await db.delete(settings).where(eq(settings.key, catalogKey)).run().catch(() => {});
      const chosenTitle = TOOL_TITLE[chosen.botToolId] || chosen.title;
      tools = [[chosen.botToolId, `▶️ ${chosenTitle}`],
        ...tools.filter(([id]) => id !== chosen.botToolId)];
    }
    const size = formatSize(detected.file.file_size);
    await sendCard(
      chatId,
      `<b>${esc(detected.name)}</b>\n${KIND_LABEL[detected.kind] || 'فایل'}${size ? ` · ${size}` : ''}\n\nچیکارش کنم؟`,
      toolKeyboard(tools, row.id),
    );
    return send(chatId, '⌨️ ابزار رو از بالا انتخاب کن، یا از دکمه‌های پایین ادامه بده.', replyKeyboard('file'));
  }

  if (text) {
    const kind = detectText(text);
    const [row] = await db.insert(inputs).values({
      owner_telegram_id: message.from.id,
      chat_id: chatId,
      kind,
      text_value: text,
      source_message_id: message.message_id || null,
    }).returning().run();
    const tools = kind === 'json'
      ? [['dev.json_format', '✨ مرتب‌سازی JSON'], ['dev.json_minify', '🗜 فشرده‌سازی JSON'],
         ['data.json_tools', '🗂 اسکیما و بررسی JSON'], ...TEXT_TOOLS.slice(0, 4)]
      : kind === 'url'
        ? [['dev.url_clean', '🧹 حذف پارامتر تبلیغاتی'], ...TEXT_TOOLS.slice(0, 4)]
        : [['qr.generate', '🔳 ساخت QR'], ['pdf.from_text', '📄 ساخت PDF از متن'], ...TEXT_TOOLS];
    await sendCard(chatId, `<b>${KIND_LABEL[kind] || 'متن'}</b> رو گرفتم.\n\nچیکارش کنم؟`, toolKeyboard(tools, row.id));
    return send(chatId, '⌨️ ابزار رو از بالا انتخاب کن، یا از دکمه‌های پایین ادامه بده.', replyKeyboard('file'));
  }

  await sendCard(chatId, WELCOME, replyKeyboard('main'));
  return sendCard(chatId, 'از کجا شروع کنیم؟', await homeKeyboard(message.from.id));
}
