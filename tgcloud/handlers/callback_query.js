import { api, db } from 'sdk';
import { and, desc, eq } from 'sdk/db';
import { favorites, inputs, jobs, settings } from '../schema.js';
import { FILE_TOOLS, runTextTool, TEXT_TOOL_IDS, TEXT_TOOLS } from '../lib/tools.js';
import { CATEGORIES, categoriesKeyboard, categoryPage, esc, favoritesText, HELP, historyText, jobCard, keyboard, KIND_LABEL, miniAppButton, PARAM_OPTIONS, paramKeyboard, replyKeyboard, TOOL_TITLE, toolKeyboard, TOOLS_TEXT, WELCOME } from '../lib/ui.js';
import { getPref, getSetting, homeKeyboard, rememberTool, setPref, toolLabel } from '../lib/prefs.js';
import { isMember, joinNag, resetJoinNag, sendJoin } from '../lib/membership.js';
import { INSTANT_BY_ID, INSTANT_GROUPS, instantGroupsKeyboard, instantKeyboard, runInstant } from '../lib/instant.js';
import { CATALOG_BY_ID, catalogIdForBotTool } from '../lib/catalog.js';
import { createHandoff } from '../lib/handoff.js';
import { MAINTENANCE, MAINTENANCE_TEXT, sendMaintenance } from '../lib/maintenance.js';
import {
  catalogTitle, clearAwaitStates, faError, isPlaceholderResult,
  openCatalogTool, sendTextResult, TEXT_INPUT_TOOLS, toolsForInput,
} from '../lib/panel.js';

const backKeyboard = () => keyboard([[{ text: '‹ بازگشت', callback_data: 'menu:home' }]]);

export default async function (query) {
  const chatId = query.message?.chat?.id;
  if (MAINTENANCE) {
    await api.answerCallbackQuery({ callback_query_id: query.id,
      text: MAINTENANCE_TEXT, show_alert: true }).catch(() => {});
    return sendMaintenance(chatId);
  }
  const messageId = query.message?.message_id;
  let data = query.data || '';
  // Telegram accepts one answer per callback query. Guard it in one
  // place: check/fav/cancel defer theirs so they can answer with a
  // Persian toast/alert; everything else is answered up front so the
  // spinner stops even when the work below is slow or fails.
  let answered = false;
  const answerOnce = async (extra = {}) => {
    if (answered || !query.id) return;
    answered = true;
    await api.answerCallbackQuery({ callback_query_id: query.id, ...extra })
      .catch(() => {});
  };
  const deferred = data === 'check:member' || data.startsWith('fav:')
    || data.startsWith('cancel:');
  if (!deferred) await answerOnce();
  if (!chatId || !query.from?.id) { await answerOnce(); return; }
  try {
    return await handleCallback(query, data, { chatId, messageId, answerOnce });
  } catch {
    await answerOnce({ text: 'یه لحظه نشد رفیق؛ دوباره بزن', show_alert: true });
    return api.sendMessage({
      chat_id: chatId,
      text: '<b>نشد</b> 😅\n\nیه مشکلی پیش اومد رفیق؛ از منوی اصلی دوباره شروع کن.',
      parse_mode: 'HTML',
      reply_markup: keyboard([[miniAppButton('🧰 باز کردن مینی‌اپ')],
        [{ text: '🏠 منوی اصلی', callback_data: 'menu:home' }]]),
    }).catch(() => null);
  }
}

async function handleCallback(query, data, { chatId, messageId, answerOnce }) {

  // منو همیشه روی همان پیام ویرایش می‌شود؛ پیام جدیدی باز نمی‌شود.
  async function show(html, replyMarkup = backKeyboard()) {
    if (messageId) {
      const edited = await api.editMessageText({
        chat_id: chatId, message_id: messageId, text: html,
        parse_mode: 'HTML', reply_markup: replyMarkup,
      }).catch(() => null);
      if (edited) return edited;
    }
    return api.sendMessage({
      chat_id: chatId, text: html, parse_mode: 'HTML', reply_markup: replyMarkup,
    });
  }

  async function bar(state, text) {
    return api.sendMessage({ chat_id: chatId, text, reply_markup: replyKeyboard(state) }).catch(() => null);
  }
  const awaitBar = () => bar('await', '⌨️ منتظر ورودی‌ام؛ لغو یا بازگشت از دکمه‌های پایین.');

  if (data === 'check:member') {
   try {
    if (await isMember(query.from.id, { fresh: true })) {
      await answerOnce({ text: 'چک کردم رفیق، عضوی ✅' });
      await resetJoinNag(query.from.id);
      if (query.message?.photo) {
        await api.deleteMessage({ chat_id: chatId, message_id: messageId }).catch(() => {});
        await api.sendMessage({ chat_id: chatId, text: WELCOME,
          parse_mode: 'HTML', reply_markup: replyKeyboard('main') });
        return api.sendMessage({ chat_id: chatId, text: 'از کجا شروع کنیم؟',
          reply_markup: await homeKeyboard(query.from.id) });
      }
      await show(WELCOME, await homeKeyboard(query.from.id));
      return bar('main', '⌨️ دکمه‌های پایین فعالن رفیق.');
    }
    await answerOnce({ text: await joinNag(query.from.id), show_alert: true });
    return; // بنر عکس همان‌جا می‌ماند
   } catch {
     await answerOnce({ text: 'یه لحظه نشد رفیق؛ دوباره بزن', show_alert: true });
     return;
   }
  }
  if (!(await isMember(query.from.id))) {
    await answerOnce({ text: 'اول عضو کانال شو رفیق 📣', show_alert: true });
    if (!query.message?.photo) await sendJoin(chatId);
    return;
  }
  if (data === 'menu:home') {
    await show(WELCOME, await homeKeyboard(query.from.id));
    return bar('main', '⌨️ دکمه‌های پایین فعالن رفیق.');
  }
  if (data === 'menu:help') return show(HELP);
  if (data === 'menu:tools') return show(TOOLS_TEXT, categoriesKeyboard());
  if (data === 'menu:instant') return show('<b>ابزارهای سریع</b> 🧮\n\nیه دسته انتخاب کن:', instantGroupsKeyboard());
  if (data === 'menu:business') {
    const kinds = PARAM_OPTIONS['business.documents'][1];
    const rows = [];
    for (let k = 0; k < kinds.length; k += 2) {
      rows.push(kinds.slice(k, k + 2).map(([label, params]) => ({
        text: label, callback_data: `biz:${params.kind}` })));
    }
    rows.push([{ text: '‹ بازگشت', callback_data: 'menu:home' }]);
    return show('<b>فاکتور و سند کسب‌وکار</b> 🧾\n\nکدوم سند رو بسازم؟', keyboard(rows));
  }
  if (data.startsWith('biz:')) {
    const kinds = PARAM_OPTIONS['business.documents'][1].map(([, params]) => params.kind);
    if (!kinds.includes(data.slice(4))) return show('<b>فاکتور و سند کسب‌وکار</b> 🧾\n\nکدوم سند رو بسازم؟',
      keyboard([[{ text: '🧾 انتخاب سند', callback_data: 'menu:business' }],
        [{ text: '🏠 منوی اصلی', callback_data: 'menu:home' }]]));
    await clearAwaitStates(query.from.id, 'await_text');
    await clearAwaitStates(query.from.id, 'await_text');
    const key = `await_text:${query.from.id}`;
    await db.delete(settings).where(eq(settings.key, key)).run().catch(() => {});
    await db.insert(settings).values({ key, value: JSON.stringify({
      tool: 'business.documents', params: { kind: data.slice(4) } }) }).run().catch(() => {});
    await show('<b>سند کسب‌وکار</b> 🧾\n\nردیف‌ها رو این‌جوری بفرست:\n<code>فروشنده: فروشگاه من | خریدار: مشتری | شماره: ۱۲۳</code>\n<code>عنوان کالا | تعداد | قیمت تومان</code>\n<code>مالیات: ۱۰</code> (اختیاری)',
      keyboard([[{ text: '‹ بازگشت', callback_data: 'menu:business' }]]));
    return awaitBar();
  }
  if (data === 'menu:barcode') {
    return show('<b>بارکد و QR</b> 🏷\n\nیکی رو انتخاب کن:', keyboard([
      [{ text: '🏷 بارکد Code128', callback_data: 'bc:code128' },
       { text: '🏷 بارکد EAN-13', callback_data: 'bc:ean13' }],
      [{ text: '🏷 بارکد UPC', callback_data: 'bc:upc' },
       { text: '📶 QR وای‌فای', callback_data: 'bc:wifi' }],
      [{ text: '📇 QR کارت تماس', callback_data: 'bc:vcard' },
       { text: '‹ بازگشت', callback_data: 'menu:home' }],
    ]));
  }
  if (data.startsWith('bc:')) {
    const choice = data.slice(3);
    if (!['code128', 'ean13', 'upc', 'wifi', 'vcard'].includes(choice)) {
      return show('<b>بارکد و QR</b> 🏷\n\nیکی رو انتخاب کن:', keyboard([
        [{ text: '🏷 بارکد و QR', callback_data: 'menu:barcode' }],
        [{ text: '🏠 منوی اصلی', callback_data: 'menu:home' }]]));
    }
    await clearAwaitStates(query.from.id, 'await_text');
    const isQr = choice === 'wifi' || choice === 'vcard';
    await clearAwaitStates(query.from.id, 'await_text');
    const key = `await_text:${query.from.id}`;
    await db.delete(settings).where(eq(settings.key, key)).run().catch(() => {});
    await db.insert(settings).values({ key, value: JSON.stringify(isQr
      ? { tool: 'qr.wifi_vcard', params: { mode: choice } }
      : { tool: 'barcode.generate', params: { kind: choice } }) }).run().catch(() => {});
    const prompt = choice === 'wifi'
      ? 'اسم شبکه و رمز رو بفرست:\n<code>اسم شبکه | رمز</code>\n⚠️ هرکی QR رو اسکن کنه وصل می‌شه.'
      : choice === 'vcard' ? 'نام و شماره رو بفرست:\n<code>نام | شماره | ایمیل</code>'
      : 'متن یا عدد بارکد رو بفرست 🏷';
    await show(`<b>${isQr ? 'ساخت QR' : 'ساخت بارکد'}</b>\n\n${prompt}`,
      keyboard([[{ text: '‹ بازگشت', callback_data: 'menu:barcode' }]]));
    return awaitBar();
  }
  if (data.startsWith('catalog:')) {
    return openCatalogTool(chatId, query.from.id, data.slice(8));
  }
  if (data.startsWith('recent:')) {
    if (CATALOG_BY_ID[data.slice(7)]) {
      return openCatalogTool(chatId, query.from.id, data.slice(7));
    }
    const toolId = data.slice(7);
    if (INSTANT_BY_ID[toolId]) {
      data = `inst:${toolId}`;
    } else if (!TOOL_TITLE[toolId] && !catalogIdForBotTool(toolId)
        && !TEXT_TOOL_IDS.has(toolId)) {
      return show('<b>این ابزار رو پیدا نکردم</b> 🔍\n\nاز جستجو پیداش کن یا توی مینی‌اپ ببینش.',
        keyboard([[miniAppButton('🧰 باز کردن مینی‌اپ')],
          [{ text: '🔍 جستجو', callback_data: 'menu:search' },
           { text: '🏠 منوی اصلی', callback_data: 'menu:home' }]]));
    } else {
      const cat = { image: 'image', pdf: 'pdf', video: 'video', audio: 'audio',
        file: 'file', data: 'text', business: 'business', design: 'image',
        qr: 'text', barcode: 'text', code: 'text', social: 'image',
        security: 'text', gif: 'video' }[toolId.split('.')[0]] || 'file';
      const recentCatalog = catalogIdForBotTool(toolId);
      if (recentCatalog) {
        // Knot: the file the user sends next must open with this tool
        // first, not a generic panel (message handler reads await_catalog).
        await clearAwaitStates(query.from.id, 'await_catalog');
        await db.delete(settings).where(eq(settings.key, `await_catalog:${query.from.id}`)).run().catch(() => {});
        await db.insert(settings).values({
          key: `await_catalog:${query.from.id}`, value: recentCatalog }).run().catch(() => {});
      }
      return show(`<b>${esc(toolLabel(toolId))}</b>\n\nفایل رو بفرست رفیق، دکمه‌ش خودش میاد 🙂`,
        keyboard([
          ...(recentCatalog ? [[miniAppButton('🧰 همین ابزار در مینی‌اپ', recentCatalog)]] : []),
          [{ text: '🧰 دسته ابزارها', callback_data: `cat:${cat}` },
           { text: '🔍 جستجو', callback_data: 'menu:search' }],
          [{ text: '🏠 منوی اصلی', callback_data: 'menu:home' }],
        ]));
    }
  }
  if (data.startsWith('igroup:')) {
    const groupId = data.slice(7);
    const group = INSTANT_GROUPS.find(([id]) => id === groupId);
    if (!group) return show('<b>ابزارهای سریع</b> 🧮', instantGroupsKeyboard());
    return show(`<b>${esc(group[1])}</b>\n\nیکی رو انتخاب کن:`, instantKeyboard(groupId));
  }
  if (data.startsWith('inst:')) {
    const tool = INSTANT_BY_ID[data.slice(5)];
    if (!tool) return show(WELCOME, await homeKeyboard(query.from.id));
    if (!tool.needsArgs) {
      await rememberTool(query.from.id, tool.id);
      try {
        const instResult = runInstant(tool.id, '', '');
        if (isPlaceholderResult(instResult)) throw new Error('needs input');
        const instCatalog = catalogIdForBotTool(tool.id);
        return show(`<b>${esc(tool.title)}</b>\n\n<code>${esc(instResult)}</code>`,
          keyboard([
            ...(instCatalog ? [[miniAppButton('🧰 همین ابزار در مینی‌اپ', instCatalog)]] : []),
            [{ text: '⭐ محبوب کن', callback_data: `fav:${tool.id}` },
             { text: '🏠 منوی اصلی', callback_data: 'menu:home' }]]));
      } catch { /* fall through to prompt */ }
    }
    await rememberTool(query.from.id, tool.id);
    await clearAwaitStates(query.from.id, 'await_tool');
    const key = `await_tool:${query.from.id}`;
    await db.delete(settings).where(eq(settings.key, key)).run().catch(() => {});
    await db.insert(settings).values({ key, value: tool.id }).run().catch(() => {});
    const promptCatalog = catalogIdForBotTool(tool.id);
    await show(`<b>${esc(tool.title)}</b>\n\n${esc(tool.usage)}\n\nهمین‌جا بنویسش:`,
      keyboard([
        ...(promptCatalog ? [[miniAppButton('🧰 همین ابزار در مینی‌اپ', promptCatalog)]] : []),
        [{ text: '‹ دسته‌ها', callback_data: 'menu:instant' },
         { text: '🏠 منوی اصلی', callback_data: 'menu:home' }]]));
    return awaitBar();
  }
  if (data.startsWith('cat:')) {
    const [, id, page] = data.split(':');
    const [text, kb] = categoryPage(id, Number(page) || 0);
    return show(text, kb);
  }
  if (data === 'menu:search') {
    await clearAwaitStates(query.from.id, 'await_search');
    const key = `await_search:${query.from.id}`;
    await db.delete(settings).where(eq(settings.key, key)).run().catch(() => {});
    await db.insert(settings).values({ key, value: '1' }).run().catch(() => {});
    await show('<b>جستجوی ابزار</b> 🔍\n\nاسم ابزار رو همین‌جا بنویس؛\nمثلاً: فشرده، QR، تبدیل');
    return awaitBar();
  }
  if (data.startsWith('fav:')) {
    const rawId = data.slice(4);
    const entry = CATALOG_BY_ID[rawId]
      || CATALOG_BY_ID[catalogIdForBotTool(rawId)] || null;
    const storeId = entry?.id || rawId;
    const ids = [...new Set([storeId, rawId, entry?.botToolId].filter(Boolean))];
    let removed = false;
    for (const id of ids) {
      const existing = await db.select().from(favorites).where(and(
        eq(favorites.owner_telegram_id, query.from.id),
        eq(favorites.tool_id, id))).get().catch(() => null);
      if (existing) {
        removed = true;
        await db.delete(favorites).where(eq(favorites.id, existing.id)).run().catch(() => {});
      }
    }
    if (!removed) {
      await db.insert(favorites).values({
        owner_telegram_id: query.from.id, tool_id: storeId }).run().catch(() => {});
    }
    await answerOnce({
      text: removed ? 'از محبوب‌ها برداشته شد' : '⭐ به محبوب‌ها اضافه شد' });
    return;
  }
  if (data === 'awaitcancel') {
    await clearAwaitStates(query.from.id);
    await show(WELCOME, await homeKeyboard(query.from.id));
    return bar('main', '⌨️ دکمه‌های پایین فعالن رفیق.');
  }
  if (data.startsWith('cancel:')) {
    const jobId = Number(data.slice(7));
    const job = Number.isInteger(jobId)
      ? await db.select().from(jobs).where(eq(jobs.id, jobId)).get().catch(() => null)
      : null;
    if (job && job.owner_telegram_id === query.from.id
        && ['queued', 'processing', 'uploading'].includes(job.status)) {
      await db.update(jobs).set({ status: 'cancelled' }).where(eq(jobs.id, jobId)).run().catch(() => {});
      await answerOnce({ text: 'لغو شد 🚫' });
      return show(jobCard({ id: job.id, toolId: job.tool_id, stage: 'cancelled', percent: 0 }),
        keyboard([[{ text: '🏠 منوی اصلی', callback_data: 'menu:home' }]]));
    }
    // Already finished/cancelled (or not theirs): say so in a toast and
    // leave the result card untouched instead of a silent dead button.
    await answerOnce({
      text: job && job.owner_telegram_id === query.from.id
        ? 'این کار دیگه در حال انجام نیست رفیق.'
        : 'این کار رو پیدا نکردم رفیق.',
      show_alert: true });
    return;
  }
  if (data.startsWith('back:')) {
    const input = await db.select().from(inputs)
      .where(eq(inputs.id, Number(data.slice(5)))).get().catch(() => null);
    if (!input || input.owner_telegram_id !== query.from.id) return show(WELCOME, await homeKeyboard(query.from.id));
    const pdfCatalog = input.kind === 'pdf' ? 'pdf-studio' : '';
    const handoff = await createHandoff(query.from.id, input.id, {
      chat_id: chatId, panel_message_id: messageId,
      ...(pdfCatalog ? { catalog: pdfCatalog } : {}),
    });
    return show(`<b>${esc(input.file_name || 'ورودی‌ت')}</b>\n${KIND_LABEL[input.kind] || 'فایل'}\n\nچیکارش کنم؟`,
      toolKeyboard(toolsForInput(input), input.id, handoff, pdfCatalog));
  }
  if (data === 'menu:favorites') {
    const rows = await db.select().from(favorites)
      .where(eq(favorites.owner_telegram_id, query.from.id)).all().catch(() => []);
    if (!rows.length) {
      return show(favoritesText([]), keyboard([
        [{ text: '🧰 ابزارها', callback_data: 'menu:tools' },
         { text: '🔍 جستجو', callback_data: 'menu:search' }],
        [{ text: '🏠 منوی اصلی', callback_data: 'menu:home' }],
      ]));
    }
    const btns = rows.slice(0, 10).map((r) => {
      const entry = CATALOG_BY_ID[r.tool_id];
      return {
        text: `⭐ ${entry ? catalogTitle(entry) : toolLabel(r.tool_id)}`,
        callback_data: entry ? `catalog:${entry.id}` : `recent:${r.tool_id}`,
      };
    });
    const kb = [];
    for (let k = 0; k < btns.length; k += 2) kb.push(btns.slice(k, k + 2));
    kb.push([{ text: '🏠 منوی اصلی', callback_data: 'menu:home' }]);
    return show(favoritesText(rows.map((r) => ({ ...r, tool_id: CATALOG_BY_ID[r.tool_id] ? catalogTitle(CATALOG_BY_ID[r.tool_id]) : toolLabel(r.tool_id) }))),
      keyboard(kb));
  }
  if (data === 'menu:history') {
    const rows = await db.select().from(jobs)
      .where(eq(jobs.owner_telegram_id, query.from.id))
      .orderBy(desc(jobs.created_at)).limit(10).all().catch(() => []);
    if (!rows.length) {
      return show(historyText([]), keyboard([
        [{ text: '🧰 ابزارها', callback_data: 'menu:tools' },
         { text: '🧮 ماشین‌حساب سریع', callback_data: 'menu:instant' }],
        [{ text: '🏠 منوی اصلی', callback_data: 'menu:home' }],
      ]));
    }
    const seen = new Set();
    const btns = [];
    for (const r of rows) {
      if (seen.has(r.tool_id)) continue;
      seen.add(r.tool_id);
      btns.push({ text: `🕘 ${toolLabel(r.tool_id)}`, callback_data: `recent:${r.tool_id}` });
      if (btns.length >= 4) break;
    }
    const kb = [];
    for (let k = 0; k < btns.length; k += 2) kb.push(btns.slice(k, k + 2));
    kb.push([{ text: '🏠 منوی اصلی', callback_data: 'menu:home' }]);
    return show(historyText(rows), keyboard(kb));
  }

  if (data.startsWith('next:')) {
    const [, jobIdRaw, ...rest] = data.split(':');
    const nextTool = rest.join(':');
    const prevJob = await db.select().from(jobs)
      .where(eq(jobs.id, Number(jobIdRaw))).get().catch(() => null);
    let output = null;
    try { output = JSON.parse(await getSetting(`output:${jobIdRaw}`) || 'null'); } catch { output = null; }
    if (!prevJob || prevJob.owner_telegram_id !== query.from.id || !output?.file_id || !nextTool) {
      return show('<b>نشد</b>\n\nخروجی کار قبلی دیگه در دسترس نیست رفیق؛ فایل رو دوباره بفرست.',
        keyboard([[{ text: '🏠 منوی اصلی', callback_data: 'menu:home' }]]));
    }
    let row = null;
    if (output.input_id) {
      row = await db.select().from(inputs)
        .where(eq(inputs.id, Number(output.input_id))).get().catch(() => null);
      if (row && row.owner_telegram_id !== query.from.id) row = null;
    }
    if (!row) {
      [row] = await db.insert(inputs).values({
        owner_telegram_id: query.from.id, chat_id: chatId,
        kind: output.kind || 'file', file_id: output.file_id,
        file_name: output.file_name || null, file_size: output.file_size || null,
        mime_type: output.mime_type || null,
      }).returning().run();
    }
    data = `tool:${row.id}:${nextTool}`;
  }
  const match = data.match(/^(tool|run):(\d+):(.+?)(?::(\d+))?$/);
  if (!match) {
    return show('<b>این دکمه دیگه کار نمی‌کنه</b> 🧰\n\nاز منوی اصلی یا مینی‌اپ ادامه بده رفیق.',
      keyboard([[miniAppButton('🧰 باز کردن مینی‌اپ')],
        [{ text: '🔍 جستجو', callback_data: 'menu:search' },
         { text: '🏠 منوی اصلی', callback_data: 'menu:home' }]]));
  }
  const inputId = Number(match[2]);
  const toolId = match[3];
  const paramIndex = match[4] != null ? Number(match[4]) : null;
  const input = await db.select().from(inputs).where(eq(inputs.id, inputId)).get().catch(() => null);
  if (!input || input.owner_telegram_id !== query.from.id) {
    return show('<b>نشد</b>\n\nاین ورودی دیگه در دسترس نیست؛ دوباره بفرستش.',
      keyboard([[miniAppButton('🧰 باز کردن مینی‌اپ')],
        [{ text: '🏠 منوی اصلی', callback_data: 'menu:home' }]]));
  }
  const knownTool = !!INSTANT_BY_ID[toolId] || TEXT_TOOL_IDS.has(toolId)
    || TEXT_INPUT_TOOLS.has(toolId) || !!PARAM_OPTIONS[toolId]
    || !!TOOL_TITLE[toolId] || !!catalogIdForBotTool(toolId)
    || TEXT_TOOLS.some(([id]) => id === toolId)
    || Object.values(FILE_TOOLS).some((list) => list.some(([id]) => id === toolId));
  if (!knownTool) {
    return show('<b>این ابزار رو پیدا نکردم</b> 🔍\n\nاز جستجو پیداش کن یا توی مینی‌اپ ببینش.',
      keyboard([[miniAppButton('🧰 باز کردن مینی‌اپ')],
        [{ text: '🔍 جستجو', callback_data: 'menu:search' },
         { text: '‹ بازگشت', callback_data: `back:${input.id}` }]]));
  }
  // run: with a missing/stale option index used to crash (pdf.organize)
  // or silently queue defaults. Re-show the options instead.
  if (match[1] === 'run' && PARAM_OPTIONS[toolId]
      && !(paramIndex != null && PARAM_OPTIONS[toolId][1][paramIndex])) {
    const handoff = await createHandoff(query.from.id, input.id, {
      tool: toolId, catalog: catalogIdForBotTool(toolId) || null,
      chat_id: chatId, panel_message_id: messageId,
    });
    return show(`<b>${esc(TOOL_TITLE[toolId] || toolId)}</b>\n\n${PARAM_OPTIONS[toolId][0]}`,
      paramKeyboard(input.id, toolId, -1, handoff));
  }

  if (match[1] === 'run' && paramIndex != null && PARAM_OPTIONS[toolId]?.[1]?.[paramIndex]) {
    await setPref(query.from.id, toolId, PARAM_OPTIONS[toolId][1][paramIndex][1]);
  }
  await rememberTool(query.from.id, toolId);
  if (match[1] === 'tool' && toolId === 'image.meme_caption') {
    await clearAwaitStates(query.from.id, 'await_meme');
    const key = `await_meme:${query.from.id}`;
    await db.delete(settings).where(eq(settings.key, key)).run().catch(() => {});
    await db.insert(settings).values({ key, value: String(input.id) }).run().catch(() => {});
    await show('<b>میم و متن روی عکس</b> 😄\n\nمتن رو بفرست.\nبرای بالا و پایین، با | جداشون کن:\n<code>متن بالا | متن پایین</code>',
      keyboard([[{ text: '‹ بازگشت', callback_data: `back:${input.id}` }]]));
    return awaitBar();
  }
  const AWAIT_PDF = {
    'pdf.header_footer': 'سربرگ و پابرگ رو با | بفرست:\n<code>سربرگ | پابرگ صفحه {page}</code>',
    'pdf.redact': 'عبارتی که باید برای همیشه حذف بشه رو بفرست:',
    'pdf.watermark_text': 'متن واترمارک رو بفرست:',
    'pdf.bates': 'پیشوند شماره‌گذاری رو بفرست؛ مثلاً <code>DOC-</code>\nاگه پیشوند نمی‌خوای، «-» بفرست.',
    'pdf.encrypt': 'رمز جدید PDF رو بفرست.\n⚠️ رمز رو فقط همین‌جا می‌فرستی و ذخیره نمی‌شه؛ یادت نره.',
    'pdf.decrypt': 'رمز فعلی PDF رو بفرست.\n⚠️ رمز ذخیره نمی‌شه.',
    'pdf.change_password': 'رمز فعلی و رمز جدید رو با | بفرست:\n<code>رمز فعلی | رمز جدید</code>\n⚠️ رمزها ذخیره نمی‌شن.',
    'pdf.sign': 'اسم امضاکننده رو بفرست؛ روی صفحه آخر با تاریخ شمسی می‌نشینه:',
    'pdf.watermark_remove': 'متن دقیق واترمارک رو بفرست تا حذفش کنم.\nاگه نمی‌دونی، «-» بفرست تا واترمارک‌های خاکستری بزرگ رو خودم پیدا کنم:',
  };
  const TWO_FILE = {
    'image.combine': 'عکس دوم رو بفرست 📷', 'image.compare': 'عکس دوم رو بفرست 📷',
    'pdf.compare': 'PDF دوم رو بفرست 📄', 'pdf.interleave': 'PDF دوم (پشت صفحه‌ها) رو بفرست 📄',
    'pdf.merge': 'PDF دوم رو بفرست 📄', 'audio.join': 'صدای دوم رو بفرست 🎵',
    'file.compare': 'فایل دوم رو بفرست 📦',
  };
  if (TWO_FILE[toolId] && !(match[1] === 'tool' && PARAM_OPTIONS[toolId])) {
    await clearAwaitStates(query.from.id, 'await_second');
    const key = `await_second:${query.from.id}`;
    const params = paramIndex != null && PARAM_OPTIONS[toolId]
      ? PARAM_OPTIONS[toolId][1][paramIndex][1] : {};
    await db.delete(settings).where(eq(settings.key, key)).run().catch(() => {});
    await db.insert(settings).values({ key,
      value: JSON.stringify({ input: input.id, tool: toolId, params }) }).run().catch(() => {});
    await show(`<b>${esc(TOOL_TITLE[toolId] || toolId)}</b>\n\nفایل اول رو گرفتم ✅\n${TWO_FILE[toolId]}`,
      keyboard([[{ text: '🚫 بی‌خیال', callback_data: 'awaitcancel' }]]));
    return awaitBar();
  }
  if (match[1] === 'tool' && AWAIT_PDF[toolId]) {
    await clearAwaitStates(query.from.id, 'await_pdf');
    const key = `await_pdf:${query.from.id}`;
    await db.delete(settings).where(eq(settings.key, key)).run().catch(() => {});
    await db.insert(settings).values({ key, value: JSON.stringify({ input: input.id, tool: toolId, params: {} }) }).run().catch(() => {});
    await show(`<b>${esc(TOOL_TITLE[toolId] || toolId)}</b>\n\n${AWAIT_PDF[toolId]}`,
      keyboard([[{ text: '‹ بازگشت', callback_data: `back:${input.id}` }]]));
    return awaitBar();
  }
  if (match[1] === 'run' && toolId === 'pdf.organize') {
    const chosen = PARAM_OPTIONS[toolId][1][paramIndex][1];
    if (!['reverse', 'odd', 'even'].includes(chosen.mode)) {
      await clearAwaitStates(query.from.id, 'await_pdf');
    const key = `await_pdf:${query.from.id}`;
      await db.delete(settings).where(eq(settings.key, key)).run().catch(() => {});
      await db.insert(settings).values({ key, value: JSON.stringify({ input: input.id, tool: toolId, params: chosen }) }).run().catch(() => {});
      await show('<b>مرتب‌سازی صفحه‌های PDF</b>\n\nشماره صفحه‌ها رو بفرست؛ مثلاً:\n<code>۱-۳,۵</code>\nبرای ترتیب دلخواه: <code>۳,۱,۲</code>',
        keyboard([[{ text: '‹ بازگشت', callback_data: `back:${input.id}` }]]));
      return awaitBar();
    }
  }
  const AWAIT_TEXT = {
    'file.batch_rename_zip': ['الگوی اسم تازه رو بفرست؛ مثلاً:\n<code>عکس-{n}</code>', 'pattern'],
  };
  if (match[1] === 'tool' && AWAIT_TEXT[toolId]) {
    await clearAwaitStates(query.from.id, 'await_text');
    const key = `await_text:${query.from.id}`;
    await db.delete(settings).where(eq(settings.key, key)).run().catch(() => {});
    await db.insert(settings).values({ key, value: JSON.stringify({
      input: input.id, tool: toolId, params: {}, field: AWAIT_TEXT[toolId][1] }) }).run().catch(() => {});
    await show(`<b>${esc(TOOL_TITLE[toolId] || toolId)}</b>\n\n${AWAIT_TEXT[toolId][0]}`,
      keyboard([[{ text: '‹ بازگشت', callback_data: `back:${input.id}` }]]));
    return awaitBar();
  }
  if (match[1] === 'run' && toolId === 'data.transform') {
    const chosen = PARAM_OPTIONS[toolId][1][paramIndex][1];
    if (['filter', 'split_column'].includes(chosen.mode)) {
      await clearAwaitStates(query.from.id, 'await_text');
    const key = `await_text:${query.from.id}`;
      await db.delete(settings).where(eq(settings.key, key)).run().catch(() => {});
      await db.insert(settings).values({ key, value: JSON.stringify({
        input: input.id, tool: toolId, params: chosen, field: 'value' }) }).run().catch(() => {});
      await show(chosen.mode === 'filter'
        ? '<b>فیلتر داده</b>\n\nمقداری که توی ستون اول دنبالش بگردم رو بفرست:'
        : '<b>تقسیم ستون</b>\n\nجداکننده رو بفرست؛ مثلاً فاصله یا «-»:',
        keyboard([[{ text: '‹ بازگشت', callback_data: `back:${input.id}` }]]));
      return awaitBar();
    }
  }
  if (match[1] === 'tool' && PARAM_OPTIONS[toolId]) {
    const [prompt, options] = PARAM_OPTIONS[toolId];
    const pref = await getPref(query.from.id, toolId);
    const selected = pref
      ? options.findIndex(([, params]) => JSON.stringify(params) === JSON.stringify(pref))
      : -1;
    const note = selected >= 0 ? '\n\n✓ انتخاب قبلیت رو یادم مونده؛ همونو بزن یا عوضش کن.' : '';
    const handoff = await createHandoff(query.from.id, input.id, {
      tool: toolId, catalog: catalogIdForBotTool(toolId) || null,
      chat_id: chatId, panel_message_id: messageId,
    });
    return show(`<b>${esc(TOOL_TITLE[toolId] || toolId)}</b>\n\n${prompt}${note}`,
      paramKeyboard(input.id, toolId, selected, handoff));
  }

  if (input.text_value != null && (INSTANT_BY_ID[toolId] || TEXT_TOOL_IDS.has(toolId))) {
    try {
      const result = String(runTextTool(toolId, input.text_value));
      if (!result.trim()) {
        return show('<b>نتیجه خالیه</b>\n\nورودی رو یه جور دیگه بفرست رفیق.',
          keyboard([[{ text: '‹ بازگشت', callback_data: `back:${input.id}` },
            { text: '🏠 منوی اصلی', callback_data: 'menu:home' }]]));
      }
      return sendTextResult(chatId, query.from.id, {
        title: TOOL_TITLE[toolId] || INSTANT_BY_ID[toolId]?.title || 'نتیجه',
        text: result, catalogId: catalogIdForBotTool(toolId) || '',
      });
    } catch (err) {
      return show(`<b>نشد</b>\n\n${esc(faError(err))}`,
        keyboard([[{ text: '‹ بازگشت', callback_data: `back:${input.id}` },
          { text: '🏠 منوی اصلی', callback_data: 'menu:home' }]]));
    }
  }

  const jobParams = paramIndex != null && PARAM_OPTIONS[toolId]
    ? { ...PARAM_OPTIONS[toolId][1][paramIndex][1] } : {};
  if (input.text_value != null && jobParams.text == null) {
    jobParams.text = String(input.text_value).slice(0, 50000);
    if (toolId === 'image.placeholder') {
      jobParams.width = jobParams.width || 800;
      jobParams.height = jobParams.height || 600;
    }
    if (toolId === 'audio.synth') {
      jobParams.kind = jobParams.kind || 'tone';
      jobParams.duration_seconds = jobParams.duration_seconds || 5;
    }
  }
  // Double-tap / retry of the same button must not queue the job twice:
  // an identical active job from the last seconds is shown instead.
  const recentJob = await db.select().from(jobs).where(and(
    eq(jobs.owner_telegram_id, query.from.id),
    eq(jobs.input_id, input.id), eq(jobs.tool_id, toolId)))
    .orderBy(desc(jobs.id)).limit(1).all().catch(() => []);
  const dupe = recentJob[0];
  const paramsJson = Object.keys(jobParams).length ? JSON.stringify(jobParams) : null;
  if (dupe && ['queued', 'processing', 'uploading'].includes(dupe.status)
      && (dupe.params || null) === paramsJson
      && Math.floor(Date.now() / 1000) - Number(dupe.created_at || 0) < 20) {
    return show(jobCard({ id: dupe.id, toolId, fileName: input.file_name, stage: dupe.status === 'queued' ? 'queued' : 'processing', percent: dupe.progress || 0 }),
      keyboard([[{ text: '🚫 لغو کار', callback_data: `cancel:${dupe.id}` }]]));
  }
  const [job] = await db.insert(jobs).values({
    owner_telegram_id: query.from.id,
    chat_id: chatId,
    input_id: input.id,
    tool_id: toolId,
    params: paramsJson,
    status: 'queued',
  }).returning().run();
  // پنل ابزار همان‌جا تبدیل به پیام وضعیت کار می‌شود.
  await show(jobCard({ id: job.id, toolId, fileName: input.file_name, stage: 'queued', percent: 0 }),
    keyboard([[{ text: '🚫 لغو کار', callback_data: `cancel:${job.id}` }]]));
  if (messageId) {
    await db.update(jobs).set({ status_message_id: messageId })
      .where(eq(jobs.id, job.id)).run().catch(() => {});
  }
}
