import { db } from 'sdk';
import { desc, eq } from 'sdk/db';
import { inputs } from '../schema.js';
import { CATALOG_BY_ID, catalogIdForBotTool } from './catalog.js';
import { createHandoff, deleteSetting, setSetting, updateHandoff } from './handoff.js';
import { INSTANT_BY_ID, runInstant } from './instant.js';
import { rememberTool } from './prefs.js';
import { detectText, FILE_TOOLS, TEXT_TOOL_IDS, TEXT_TOOLS } from './tools.js';
import {
  esc, formatSize, keyboard, KIND_LABEL, miniAppButton, replyKeyboard,
  send, sendCard, TOOL_TITLE, toolKeyboard,
} from './ui.js';

// Shared bot panels for the message handler, callback handler and the
// Mini App bridge endpoint: one place decides which tools fit an input,
// sends the file/text panel (with a fresh handoff token on the Mini App
// buttons) and opens a catalog tool in the bot with its await state.

export const MAX_HANDOFF_BYTES = 20 * 1024 * 1024;

// Worker tools whose primary input is text the user types in the bot.
export const TEXT_INPUT_TOOLS = new Set([
  'business.documents', 'barcode.generate', 'qr.wifi_vcard', 'qr.generate',
  'pdf.from_text', 'code.to_image', 'image.placeholder', 'audio.synth',
  'design.noise_texture', 'design.pattern_image',
]);

export const catalogTitle = (entry) =>
  TOOL_TITLE[entry?.botToolId] || INSTANT_BY_ID[entry?.botToolId]?.title
  || entry?.title || 'ابزار';

export const botToolTitle = (toolId) =>
  TOOL_TITLE[toolId] || INSTANT_BY_ID[toolId]?.title || toolId;

// User-facing errors are Persian, always. Tool engines throw Persian
// messages; anything else (platform/DB/SyntaxError English) collapses to
// the fallback instead of leaking raw exception text into the chat or
// the Mini App toast.
export function faError(err, fallback = 'نشد رفیق؛ ورودی رو بررسی کن و دوباره بفرست.') {
  const message = String(err?.message || '').trim();
  if (message && /[\u0600-\u06FF]/.test(message)
      && !/unknown|invalid|Cannot|undefined|is not|failed/i.test(message)) {
    return message.slice(0, 300);
  }
  return fallback;
}

// Instant no-arg results that really mean "needs input" — shared by the
// catalog opener and the callback handler so neither shows them as a
// finished result card.
export const isPlaceholderResult = (value) =>
  !String(value ?? '').trim()
  || /^(نتیجه خالیه|پیدا نشد|موردی پیدا نشد)/.test(String(value).trim());

export function kindFromFile(name, mime) {
  const type = String(mime || '');
  const ext = String(name || '').split('.').pop().toLowerCase();
  if (type === 'application/pdf' || ext === 'pdf') return 'pdf';
  if (ext === 'svg' || type === 'image/svg+xml') return 'svg';
  if (type.startsWith('image/') || ['jpg', 'jpeg', 'png', 'webp', 'gif', 'bmp', 'avif', 'heic'].includes(ext)) return 'image';
  if (type.startsWith('video/') || ['mp4', 'webm', 'mkv', 'mov'].includes(ext)) return 'video';
  if (type.startsWith('audio/') || ['mp3', 'm4a', 'ogg', 'wav', 'flac'].includes(ext)) return 'audio';
  if (['zip', 'rar', '7z', 'tar', 'gz'].includes(ext)) return 'archive';
  if (['csv', 'tsv'].includes(ext)) return 'data';
  if (ext === 'json' || type === 'application/json') return 'json';
  if (['ttf', 'otf', 'woff', 'woff2'].includes(ext)) return 'font';
  if (['docx', 'pptx', 'xlsx', 'doc', 'ppt', 'odt', 'ods', 'odp', 'rtf', 'html', 'htm'].includes(ext)) return 'office';
  if (type.startsWith('text/') || ['txt', 'md'].includes(ext)) return 'text';
  return 'file';
}

const isTextInput = (input) =>
  input?.text_value != null || ['text', 'json', 'url'].includes(input?.kind);

// A preferred tool only earns the first panel slot when it can actually
// run on this input. Catalog rows occasionally carry a mismatched kind
// (e.g. an image tool filed under text) and await_catalog can meet the
// wrong file kind; prepending blindly created a dead first button.
const FILE_PREFIX_KINDS = {
  image: ['image'], pdf: ['pdf'], video: ['video'], audio: ['audio'],
  gif: ['video', 'image'], social: ['image'],
  file: ['file', 'archive', 'office', 'font', 'data', 'image', 'pdf', 'video', 'audio'],
  data: ['data', 'json', 'text'],
};
export function preferredFits(toolId, input) {
  if (!toolId || !input) return false;
  if (isTextInput(input)) {
    return !!INSTANT_BY_ID[toolId] || TEXT_TOOL_IDS.has(toolId)
      || TEXT_INPUT_TOOLS.has(toolId) || toolId === 'data.json_tools'
      || toolId.startsWith('data.')
      || TEXT_TOOLS.some(([id]) => id === toolId);
  }
  if ((FILE_TOOLS[input.kind] || []).some(([id]) => id === toolId)) return true;
  if (toolId === 'design.svg') return input.kind === 'svg';
  if (toolId === 'design.font_inspect') return input.kind === 'font';
  const kinds = FILE_PREFIX_KINDS[toolId.split('.')[0]];
  return !!kinds && kinds.includes(input.kind) && !!input.file_id;
}

export function toolsForInput(input, preferredBotTool = '') {
  let tools;
  if (isTextInput(input)) {
    tools = input.kind === 'json'
      ? [['dev.json_format', '✨ مرتب‌سازی JSON'], ['dev.json_minify', '🗜 فشرده‌سازی JSON'],
         ['data.json_tools', '🗂 اسکیما و بررسی JSON'], ...TEXT_TOOLS.slice(0, 4)]
      : input.kind === 'url'
        ? [['dev.url_clean', '🧹 حذف پارامتر تبلیغاتی'], ...TEXT_TOOLS.slice(0, 4)]
        : [['qr.generate', '🔳 ساخت QR'], ['pdf.from_text', '📄 ساخت PDF از متن'], ...TEXT_TOOLS];
  } else {
    tools = FILE_TOOLS[input?.kind] || FILE_TOOLS.file;
  }
  if (preferredBotTool && preferredFits(preferredBotTool, input)) {
    tools = [[preferredBotTool, `▶️ ${botToolTitle(preferredBotTool)}`],
      ...tools.filter(([id]) => id !== preferredBotTool)];
  }
  // Dedupe while keeping order (preferred first, then panel order).
  const seen = new Set();
  return tools.filter(([id]) => (seen.has(id) ? false : (seen.add(id), true)));
}

export function isCompatible(entry, input) {
  if (!entry || !input) return false;
  if (input.file_size && Number(input.file_size) > MAX_HANDOFF_BYTES) return false;
  const botTool = entry.botToolId || '';
  if (botTool && (FILE_TOOLS[input.kind] || []).some(([id]) => id === botTool)) return true;
  if (isTextInput(input)) {
    // entry.kind alone is not proof: some catalog rows file image/pdf
    // tools under kind 'text', and those cannot run on typed text.
    if (TEXT_INPUT_TOOLS.has(botTool) || INSTANT_BY_ID[botTool]
        || TEXT_TOOL_IDS.has(botTool) || botTool === 'data.json_tools'
        || botTool.startsWith('data.')
        || TEXT_TOOLS.some(([id]) => id === botTool)) return true;
    if (!botTool && entry.kind === 'text') return true;
    return false;
  }
  if (entry.kind === input.kind) return true;
  if (entry.kind === 'data' && ['data', 'json', 'text'].includes(input.kind)) return true;
  if (entry.kind === 'file' && input.file_id) return true;
  if (botTool === 'design.svg' && input.kind === 'svg') return true;
  return false;
}

export async function latestCompatibleInput(userId, entry) {
  const rows = await db.select().from(inputs)
    .where(eq(inputs.owner_telegram_id, Number(userId)))
    .orderBy(desc(inputs.id)).limit(30).all().catch(() => []);
  return rows.find((row) => isCompatible(entry, row)) || null;
}

export async function getOwnedInput(userId, inputId) {
  if (!Number(inputId)) return null;
  const row = await db.select().from(inputs)
    .where(eq(inputs.id, Number(inputId))).get().catch(() => null);
  return row && Number(row.owner_telegram_id) === Number(userId) ? row : null;
}

// File/text panel: tool buttons for this input, Mini App buttons carry a
// fresh 24h handoff token so the same input can continue on the phone.
export async function sendInputPanel(chatId, userId, input, opts = {}) {
  // PDF exception (owner): even before a tool is chosen, a PDF can
  // continue straight into PDF Studio in the Mini App with the file.
  const catalogId = opts.catalogId
    || (opts.preferredBotTool ? catalogIdForBotTool(opts.preferredBotTool) : '')
    || (input.kind === 'pdf' ? 'pdf-studio' : '');
  const handoff = await createHandoff(userId, input.id, {
    tool: opts.preferredBotTool || null, catalog: catalogId || null,
  });
  const tools = toolsForInput(input, opts.preferredBotTool || '');
  const name = input.file_name || (isTextInput(input) ? 'متنت' : 'فایلت');
  const size = formatSize(input.file_size);
  const heading = opts.heading
    || `<b>${esc(name)}</b>\n${KIND_LABEL[input.kind] || 'فایل'}${size ? ` · ${size}` : ''}\n\nچیکارش کنم؟`;
  let sent = await sendCard(chatId, heading, toolKeyboard(tools, input.id, handoff, catalogId))
    .catch(() => null);
  if (!sent?.message_id) {
    // Panel card failed (oversized heading, Telegram hiccup): leave a
    // recovery card with the same handoff instead of a reply bar that
    // points at a panel which never arrived.
    sent = await sendCard(chatId,
      catalogId
        ? '<b>پنل ابزار باز نشد</b> 🧰\n\nتوی مینی‌اپ ادامه بده یا از منوی اصلی شروع کن رفیق.'
        : '<b>پنل ابزار باز نشد</b> 🧰\n\nاز منوی اصلی دوباره شروع کن رفیق.',
      keyboard([
        ...(catalogId ? [[miniAppButton('🧰 ادامه در مینی‌اپ', catalogId, handoff)]] : []),
        [{ text: '🏠 منوی اصلی', callback_data: 'menu:home' }],
      ])).catch(() => null);
  }
  if (sent?.message_id && handoff) {
    await updateHandoff(handoff, {
      chat_id: Number(chatId), panel_message_id: sent.message_id,
    }).catch(() => {});
  }
  if (opts.bar !== false && sent?.message_id) {
    await send(chatId, '⌨️ ابزار رو از بالا انتخاب کن، یا از دکمه‌های پایین ادامه بده.',
      replyKeyboard('file')).catch(() => {});
  }
  return { message_id: sent?.message_id || null, handoff, input_id: input.id };
}

export const sendContinuePanel = (chatId, userId, input, opts = {}) =>
  sendInputPanel(chatId, userId, input, {
    heading: `<b>ادامه بدیم؟</b> 🧰\n\n${KIND_LABEL[input.kind] || 'نتیجه'} آماده‌ست؛ ابزار بعدی رو انتخاب کن${opts.catalogId || opts.preferredBotTool || input.kind === 'pdf' ? '، یا توی مینی‌اپ ادامه بده' : ''}:`,
    ...opts,
  });

// A text result (from the Mini App or an instant bot tool): deliver it to
// the chat in Telegram-sized chunks, store it as a new input row and show
// the continue-tools panel for it.
export async function sendTextResult(chatId, userId, { title = 'نتیجه', text, catalogId = '', preferredBotTool = '' } = {}) {
  const body = String(text || '').slice(0, 50000);
  const [row] = await db.insert(inputs).values({
    owner_telegram_id: Number(userId), chat_id: Number(chatId),
    kind: detectText(body), text_value: body,
  }).returning().run();
  const messageIds = [];
  const first = await send(chatId, `✅ ${title}\n\n${body.slice(0, 3500)}`);
  if (first?.message_id) messageIds.push(first.message_id);
  for (let at = 3500; at < body.length; at += 3500) {
    const part = await send(chatId, body.slice(at, at + 3500)).catch(() => null);
    if (part?.message_id) messageIds.push(part.message_id);
  }
  const panel = await sendContinuePanel(chatId, userId, row, {
    catalogId, preferredBotTool,
  });
  return { input: row, handoff: panel.handoff, message_ids: messageIds, panel_message_id: panel.message_id };
}

function textInputSpec(entry) {
  const botTool = entry.botToolId;
  const params = botTool === 'business.documents' ? { kind: 'invoice' }
    : botTool === 'barcode.generate' ? { kind: 'code128' }
    : botTool === 'qr.wifi_vcard' ? { mode: entry.id === 'vcard-qr' ? 'vcard' : 'wifi' }
    : botTool === 'image.placeholder' ? { width: 800, height: 600 }
    : botTool === 'audio.synth' ? {
        kind: { 'noise-generator': 'noise', 'frequency-sweep': 'sweep',
          'binaural-beats': 'binaural', 'dtmf-generator': 'dtmf',
          metronome: 'metronome' }[entry.id] || 'tone',
        duration_seconds: 5 }
    : botTool === 'design.noise_texture' ? { mode: 'gray' }
    : botTool === 'design.pattern_image' ? { mode: 'dots' }
    : {};
  const prompt = botTool === 'business.documents'
    ? 'ردیف‌ها رو این‌جوری بفرست:\n<code>فروشنده: فروشگاه من | خریدار: مشتری</code>\n<code>عنوان کالا | تعداد | قیمت تومان</code>'
    : botTool === 'qr.wifi_vcard'
      ? (params.mode === 'wifi' ? 'اسم شبکه و رمز رو بفرست:\n<code>اسم شبکه | رمز</code>' : 'نام و شماره رو بفرست:\n<code>نام | شماره | ایمیل</code>')
      : botTool === 'image.placeholder' ? 'متن روی عکس جای‌نگهدار رو بفرست:'
      : botTool === 'audio.synth' ? 'یه متن کوتاه بفرست تا صدا رو بسازم؛ مثلاً: شروع'
      : 'متن رو همین‌جا بفرست رفیق.';
  return { params, prompt };
}

// Open any catalog tool in the bot: latest compatible input gets its panel
// (chosen tool first), otherwise a prompt with the right await state, or
// an honest Mini-App-only card. Returns a descriptor for the bridge.
const AWAIT_KEYS = ['await_tool', 'await_text', 'await_meme', 'await_pdf',
  'await_search', 'await_second', 'await_catalog'];
export async function clearAwaitStates(userId, except = '') {
  await Promise.all(AWAIT_KEYS
    .filter((key) => key !== except)
    .map((key) => deleteSetting(`${key}:${userId}`).catch(() => {})));
}

export async function openCatalogTool(chatId, userId, catalogId, opts = {}) {
  const entry = CATALOG_BY_ID[catalogId];
  if (!entry) {
    await sendCard(chatId,
      '<b>این ابزار رو پیدا نکردم</b> 🔍\n\nاز جستجو پیداش کن یا توی مینی‌اپ ببینش.',
      keyboard([[miniAppButton('🧰 باز کردن مینی‌اپ')],
        [{ text: '🔍 جستجو', callback_data: 'menu:search' },
         { text: '🏠 منوی اصلی', callback_data: 'menu:home' }]]));
    return { mode: 'not_found', catalog_id: catalogId || null };
  }
  await rememberTool(userId, entry.botToolId || entry.id).catch(() => {});
  const title = catalogTitle(entry);
  const homeRow = [{ text: '🏠 منوی اصلی', callback_data: 'menu:home' }];

  const instant = entry.botToolId ? INSTANT_BY_ID[entry.botToolId] : null;
  if (instant && !instant.needsArgs) {
    try {
      const result = runInstant(instant.id, '', '');
      if (!isPlaceholderResult(result)) {
        await sendCard(chatId, `<b>${esc(instant.title)}</b>\n\n<code>${esc(String(result).slice(0, 3500))}</code>`,
          keyboard([[miniAppButton('🧰 همین ابزار در مینی‌اپ', entry.id)],
            [{ text: '⭐ محبوب کن', callback_data: `fav:${entry.id}` }, ...homeRow]]));
        return { mode: 'result', catalog_id: entry.id, bot_tool_id: entry.botToolId };
      }
    } catch { /* fall through to prompt/panel */ }
  }

  const input = opts.input && isCompatible(entry, opts.input)
    ? opts.input
    : await latestCompatibleInput(userId, entry);
  if (input) {
    const panel = await sendInputPanel(chatId, userId, input, {
      preferredBotTool: entry.botToolId || '',
      catalogId: entry.id,
      heading: `<b>${esc(title)}</b>\n\nبا ${input.file_name ? `<code>${esc(input.file_name)}</code>` : 'ورودی قبلیت'} ادامه می‌دیم؛ ابزار انتخاب‌شده اوله:`,
    });
    return { mode: 'panel', catalog_id: entry.id, bot_tool_id: entry.botToolId || null,
      input_id: input.id, handoff: panel.handoff, message_id: panel.message_id };
  }

  const appRow = [miniAppButton('🧰 همین ابزار در مینی‌اپ', entry.id)];
  if (!entry.botToolId) {
    const why = entry.status === 'excluded'
      ? 'این یکی فقط توی مرورگر/مینی‌اپ اجرا می‌شه رفیق.'
      : entry.status && entry.status.startsWith('secure')
        ? 'این ابزار حساسه و فقط روی گوشی خودت توی مینی‌اپ اجرا می‌شه؛ چیزی به ربات نمی‌فرسته. 🛡'
        : 'این ابزار توی مینی‌اپ روی گوشی خودت اجرا می‌شه رفیق.';
    await sendCard(chatId, `<b>${esc(title)}</b>\n\n${why}`, keyboard([appRow, homeRow]));
    return { mode: 'miniapp_only', catalog_id: entry.id, bot_tool_id: null };
  }
  if (instant) {
    await clearAwaitStates(userId, 'await_tool');
    await setSetting(`await_tool:${userId}`, instant.id);
    await sendCard(chatId,
      `<b>${esc(instant.title)}</b>\n\n${esc(instant.usage)}\n\nهمین‌جا بنویسش، یا توی مینی‌اپ انجامش بده:`,
      keyboard([appRow, homeRow]));
    await send(chatId, '⌨️ منتظر ورودی‌ام؛ لغو از دکمه‌های پایین.', replyKeyboard('await'));
    return { mode: 'prompt', await: 'await_tool', catalog_id: entry.id, bot_tool_id: entry.botToolId };
  }
  if (TEXT_INPUT_TOOLS.has(entry.botToolId)) {
    const { params, prompt } = textInputSpec(entry);
    await clearAwaitStates(userId, 'await_text');
    await setSetting(`await_text:${userId}`,
      JSON.stringify({ tool: entry.botToolId, params }));
    await sendCard(chatId, `<b>${esc(title)}</b>\n\n${prompt}`, keyboard([appRow, homeRow]));
    await send(chatId, '⌨️ منتظر ورودی‌ام؛ لغو از دکمه‌های پایین.', replyKeyboard('await'));
    return { mode: 'prompt', await: 'await_text', catalog_id: entry.id, bot_tool_id: entry.botToolId };
  }
  if (entry.kind === 'text') {
    await clearAwaitStates(userId, 'await_tool');
    await setSetting(`await_tool:${userId}`, entry.botToolId);
    await sendCard(chatId,
      `<b>${esc(title)}</b>\n\nمتن رو همین‌جا بفرست، یا توی مینی‌اپ انجامش بده:`,
      keyboard([appRow, homeRow]));
    await send(chatId, '⌨️ منتظر ورودی‌ام؛ لغو از دکمه‌های پایین.', replyKeyboard('await'));
    return { mode: 'prompt', await: 'await_tool', catalog_id: entry.id, bot_tool_id: entry.botToolId };
  }
  await clearAwaitStates(userId, 'await_catalog');
  await setSetting(`await_catalog:${userId}`, entry.id);
  await sendCard(chatId,
    `<b>${esc(title)}</b>\n\n${KIND_LABEL[entry.kind] || 'فایل'} رو بفرست رفیق؛ دکمه همین ابزار اول پنل میاد.\nاگه خواستی روی گوشی خودت انجام بشه، مینی‌اپ رو باز کن:`,
    keyboard([appRow, homeRow]));
  await send(chatId, '⌨️ فایل رو بفرست، یا از دکمه‌های پایین ادامه بده.', replyKeyboard('file'));
  return { mode: 'prompt', await: 'await_catalog', catalog_id: entry.id, bot_tool_id: entry.botToolId };
}
