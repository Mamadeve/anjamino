import { api } from 'sdk';
import { catalogIdForBotTool, CATALOG_CATEGORIES, catalogCategory, catalogToolsInCategory, CATALOG_COUNTS } from './catalog.js';

export const MINIAPP_URL = 'https://anjamino.pages.dev/';
export const miniAppButton = (text = '🧰 مینی‌اپ', toolId = '', handoff = '') => {
  const params = [];
  if (toolId) params.push(`tool=${encodeURIComponent(toolId)}`);
  if (handoff) params.push(`handoff=${encodeURIComponent(handoff)}`);
  return {
    text,
    web_app: { url: params.length ? `${MINIAPP_URL}?${params.join('&')}` : MINIAPP_URL },
  };
};

/* Persistent "Open" menu button next to the message input, opening the
   Mini App. Set per chat on /start (also configurable globally in
   BotFather — see docs/BOTFATHER.md). Best-effort: never block /start. */
export async function ensureMenuButton(chatId) {
  try {
    await api.setChatMenuButton({
      chat_id: chatId,
      menu_button: {
        type: 'web_app',
        text: 'Open',
        web_app: { url: MINIAPP_URL },
      },
    });
  } catch {}
}

export async function send(chatId, text, replyMarkup) {
  return api.sendMessage({
    chat_id: chatId,
    text,
    ...(replyMarkup ? { reply_markup: replyMarkup } : {}),
  });
}

export async function sendCard(chatId, html, replyMarkup) {
  return api.sendMessage({
    chat_id: chatId,
    text: html,
    parse_mode: 'HTML',
    ...(replyMarkup ? { reply_markup: replyMarkup } : {}),
  });
}

export const esc = (value) => String(value ?? '')
  .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');

export const faNum = (n) => Number(n || 0).toLocaleString('fa-IR');

export function formatSize(bytes) {
  if (!bytes) return '';
  const units = ['بایت', 'کیلوبایت', 'مگابایت', 'گیگابایت'];
  let value = Number(bytes), unit = 0;
  while (value >= 1024 && unit < units.length - 1) { value /= 1024; unit++; }
  const shown = value >= 100 ? Math.round(value) : Math.round(value * 10) / 10;
  return `${faNum(shown)} ${units[unit]}`;
}

export const KIND_LABEL = {
  image: 'عکس', pdf: 'PDF', video: 'ویدیو', audio: 'صدا',
  archive: 'فایل فشرده', data: 'داده', office: 'فایل آفیس', json: 'JSON', url: 'لینک', svg: 'SVG',
  text: 'متن', file: 'فایل', font: 'فونت',
};

export function keyboard(rows) {
  return { inline_keyboard: rows };
}

export function toolKeyboard(tools, inputId, handoff = '', selectedCatalog = '') {
  const firstCatalog = selectedCatalog || tools.map(([id]) => catalogIdForBotTool(id)).find(Boolean);
  // Continue-in-Mini-App first and full-width: buried at the bottom under
  // ~16 tool buttons it was effectively invisible (owner report).
  const rows = [[miniAppButton('🧰 ادامه در مینی‌اپ', firstCatalog || '', handoff)]];
  for (let i = 0; i < tools.length; i += 2) {
    rows.push(tools.slice(i, i + 2).map(([toolId, title]) => ({
      text: title,
      callback_data: `tool:${inputId}:${toolId}`,
    })));
  }
  rows.push([miniAppButton('🧰 همه ابزارها در مینی‌اپ', '', handoff)]);
  return keyboard(rows);
}

export function mainKeyboard(recent = []) {
  const rows = [
    [miniAppButton()],
    [{ text: '🧰 ابزارها', callback_data: 'menu:tools' },
     { text: '🔍 جستجو', callback_data: 'menu:search' }],
  ];
  const recentRow = (recent || []).slice(0, 2).map(([toolId, title]) => ({
    text: `🕘 ${String(title || toolId).slice(0, 28)}`,
    callback_data: `recent:${toolId}`,
  }));
  if (recentRow.length) rows.push(recentRow);
  rows.push(
    [{ text: '🧮 ماشین‌حساب سریع', callback_data: 'menu:instant' },
     { text: '🧾 فاکتور', callback_data: 'menu:business' }],
    [{ text: '🏷 بارکد و QR', callback_data: 'menu:barcode' },
     { text: '⭐ محبوب‌ها', callback_data: 'menu:favorites' }],
    [{ text: '🕘 کارهای اخیر', callback_data: 'menu:history' },
     { text: '❓ راهنما', callback_data: 'menu:help' }],
    [{ text: '📣 کانال', url: 'https://t.me/mamadeve' }],
  );
  return keyboard(rows);
}

export const WELCOME = `<b>انجامینو</b> 🧰
بفرست، انجامش می‌دم.

چی رو برات انجام بدم؟
عکس، PDF، ویدیو، صدا، فایل، لینک یا متن بفرست؛
ابزار مناسب رو همین‌جا جلوت می‌ذارم.

۵۵۲ ابزار هم توی مینی‌اپ روی گوشی خودت کار می‌کنن.`;

export const HELP = `<b>راهنما</b>

۱. فایل یا متن رو بفرست.
۲. از دکمه‌ها انتخاب کن.
۳. نتیجه همین‌جا برمی‌گرده و قدم بعدی رو هم پیشنهاد می‌دم.
۴. انتخاب‌های قبلیت، مثل کیفیت و فرمت، یادم می‌مونه.

/tools ابزارها · /app مینی‌اپ
/calc ماشین‌حساب و ابزارهای سریع
/text ابزارهای متن · /dev ابزارهای توسعه‌دهنده
/search جستجوی ابزار
/qr ساخت QR از متن یا لینک
/uuid ساخت UUID · /password رمز قوی
/favorites محبوب‌ها · /history کارهای اخیر
/synth ساخت صدا (تن، نویز، مترونوم…)
/invoice ساخت فاکتور و سند کسب‌وکار
/barcode ساخت بارکد · /wifiqr QR وای‌فای
/cancel لغو کار در حال انجام

نکته: اسم ابزار رو توی جستجو بنویس؛ نتیجه‌ها دسته‌بندی‌شده میان.
دکمه‌های پایین صفحه هم با وضعیتت عوض می‌شن؛ از اونجا سریع کنترل کن.
ابزارهای اخیرت هم بالای منوی اصلی میان تا سریع پیداشون کنی.`;

export const TOOLS_TEXT = `<b>ابزارها</b> 🧰

۵۵۲ ابزار در ۱۲ دسته.
دسته رو انتخاب کن، یا مستقیم فایل و متن رو بفرست
تا ابزارهای مناسب خودشون بیان.`;

export const TOOL_TITLE = {
  'image.compress': 'فشرده‌سازی عکس', 'image.convert': 'تبدیل عکس',
  'image.resize': 'تغییر اندازه عکس', 'image.strip_metadata': 'حذف متادیتای عکس',
  'image.inspect': 'بررسی عکس', 'image.transform': 'چرخش و ویرایش عکس',
  'image.watermark_text': 'واترمارک عکس',
  'pdf.compress': 'فشرده‌سازی PDF', 'pdf.split': 'جدا کردن صفحه‌های PDF',
  'pdf.merge': 'ادغام PDF', 'pdf.extract_text': 'استخراج متن PDF',
  'pdf.to_images': 'تبدیل PDF به عکس', 'pdf.inspect': 'بررسی PDF',
  'pdf.rotate': 'چرخش PDF', 'pdf.watermark_text': 'واترمارک PDF',
  'pdf.encrypt': 'رمزگذاری PDF', 'pdf.decrypt': 'رمزگشایی PDF',
  'pdf.remove_metadata': 'حذف متادیتای PDF',
  'video.compress': 'فشرده‌سازی ویدیو', 'video.convert': 'تبدیل ویدیو',
  'video.trim': 'برش ویدیو', 'video.extract_audio': 'استخراج صدای ویدیو',
  'video.gif': 'ساخت GIF',
  'audio.convert': 'تبدیل صدا', 'audio.trim': 'برش صدا',
  'audio.normalize': 'یکدست‌سازی صدا',
  'file.inspect': 'بررسی فایل', 'file.hash': 'هش فایل',
  'file.zip_create': 'ساخت ZIP', 'file.zip_list': 'مشاهده داخل ZIP',
  'file.zip_extract': 'استخراج ZIP', 'file.rename': 'تغییر نام فایل',
  'qr.generate': 'ساخت QR', 'qr.scan': 'اسکن QR',
  'data.clean': 'پاک‌سازی داده', 'data.convert': 'تبدیل داده',
  'data.chart': 'ساخت نمودار',
  'image.effects': 'افکت عکس', 'image.background_remove': 'حذف پس‌زمینه',
  'image.meme_caption': 'میم و متن روی عکس', 'image.palette': 'پالت رنگ عکس',
  'image.border_frame': 'قاب و برش دایره‌ای', 'social.resize': 'سایز شبکه اجتماعی',
  'image.favicon_icons': 'فاوآیکون و آیکون اپ', 'image.placeholder': 'عکس جای‌نگهدار',
  'image.mockup': 'موکاپ', 'image.split_grid': 'تقسیم عکس',
  'image.ascii': 'آسکی‌آرت', 'image.color_blindness': 'شبیه‌سازی دید رنگی',
  'image.combine': 'کنار هم گذاشتن عکس‌ها', 'image.compare': 'مقایسه دو عکس',
  'design.svg': 'ابزار SVG',
  'pdf.organize': 'مرتب‌سازی صفحه‌های PDF', 'pdf.page_numbers': 'شماره صفحه PDF',
  'pdf.header_footer': 'سربرگ و پابرگ PDF', 'pdf.add_date': 'تاریخ شمسی روی PDF',
  'pdf.bates': 'شماره‌گذاری Bates', 'pdf.n_up': 'چند صفحه در یک برگ',
  'pdf.booklet': 'جزوه‌سازی PDF', 'pdf.crop_margins': 'برش و حاشیه PDF',
  'pdf.flatten': 'تخت‌سازی PDF', 'pdf.redact': 'حذف امن عبارت از PDF',
  'pdf.compare': 'مقایسه دو PDF', 'pdf.inspect_plus': 'بررسی عمیق PDF',
  'pdf.from_images': 'ساخت PDF از عکس', 'pdf.from_text': 'ساخت PDF از متن',
  'pdf.office_to_pdf': 'تبدیل آفیس به PDF', 'pdf.to_html': 'تبدیل PDF به HTML',
  'pdf.interleave': 'یکی‌درمیان کردن PDF', 'pdf.restrict': 'محدودیت چاپ و کپی PDF',
  'pdf.change_password': 'تغییر رمز PDF',
  'video.crop': 'برش قاب ویدیو', 'video.resize': 'اندازه ویدیو', 'video.mute': 'حذف صدای ویدیو',
  'video.rotate': 'چرخش ویدیو', 'video.speed': 'سرعت ویدیو', 'video.frames': 'فریم‌های ویدیو',
  'video.inspect': 'بررسی ویدیو', 'audio.inspect': 'بررسی صدا', 'audio.waveform': 'موج صدا',
  'audio.spectrogram': 'اسپکتروگرام صدا', 'audio.volume_fade': 'حجم و محو صدا',
  'audio.speed': 'سرعت و زیروبمی صدا', 'audio.reverse': 'برعکس کردن صدا',
  'audio.remove_silence': 'حذف سکوت صدا', 'audio.mono': 'تک‌کاناله کردن صدا',
  'audio.join': 'چسباندن دو صدا', 'audio.synth': 'ساخت صدا', 'gif.frames': 'فریم‌های GIF',
  'file.compare': 'مقایسه دو فایل',
  'file.zip_browse': 'مشاهده داخل ZIP', 'file.duplicate_finder': 'فایل‌های تکراری',
  'file.hex_view': 'نمای هگز فایل', 'file.batch_rename_zip': 'تغییر نام دسته‌ای',
  'data.analyze': 'تحلیل داده', 'data.transform': 'تبدیل داده', 'data.json_tools': 'ابزار JSON',
  'business.documents': 'سند کسب‌وکار', 'security.text_redact': 'پنهان‌کردن اطلاعات حساس',
  'qr.wifi_vcard': 'QR وای‌فای و کارت تماس', 'barcode.generate': 'ساخت بارکد',
  'image.contact_sheet': 'برگه تماس عکس‌ها', 'code.to_image': 'عکس کد',
  'image.redact': 'پنهان‌کردن ناحیه عکس', 'image.watermark_remove': 'حذف واترمارک عکس',
  'image.sprite_sheet': 'برگه اسپرایت', 'pdf.sign': 'امضای PDF',
  'pdf.watermark_remove': 'حذف واترمارک PDF', 'pdf.extract_images': 'استخراج عکس‌های PDF',
  'pdf.presentation': 'ارائه PDF', 'design.font_inspect': 'بررسی فونت',
  'design.noise_texture': 'بافت نویز', 'design.pattern_image': 'ساخت الگو',
};


export function progressBar(percent) {
  const pct = Math.max(0, Math.min(100, Math.round(percent || 0)));
  const filled = Math.round(pct / 10);
  return `${'▰'.repeat(filled)}${'▱'.repeat(10 - filled)}  ${faNum(pct)}٪`;
}

const STAGE_LABEL = {
  queued: '⏳ در صف',
  downloading: '📥 در حال دریافت فایل',
  processing: '⚙️ در حال انجام',
  uploading: '📤 در حال ارسال نتیجه',
  done: '✅ انجام شد',
  failed: '❌ نشد',
  cancelled: '🚫 لغو شد',
};

export function historyText(rows) {
  if (!rows.length) {
    return '<b>کارهای اخیر</b> 🕘\n\nهنوز کاری با هم انجام ندادیم رفیق 🙂\nیه عکس، PDF، ویدیو یا متن بفرست تا شروع کنیم.';
  }
  const lines = rows.map((r) => {
    const title = TOOL_TITLE[r.tool_id] || 'انجام کار';
    const stage = STAGE_LABEL[r.status] || STAGE_LABEL.processing;
    return `${stage}\n<b>${esc(title)}</b> · <i>کار ${faNum(r.id)}</i>`;
  });
  return '<b>کارهای اخیر</b> 🕘\n\n' + lines.join('\n\n');
}

export function favoritesText(rows) {
  if (!rows.length) {
    return '<b>محبوب‌ها</b> ⭐\n\nهنوز ابزاری رو محبوب نکردی رفیق 🙂\nبعد از انجام هر کار، دکمه «⭐ محبوب کن» رو بزن تا اینجا نگهش دارم.';
  }
  return '<b>محبوب‌ها</b> ⭐\n\n'
    + rows.map((r) => `⭐ ${esc(TOOL_TITLE[r.tool_id] || r.tool_id)}`).join('\n');
}

export function jobCard({ id, toolId, fileName, stage, percent, note }) {
  const title = TOOL_TITLE[toolId] || 'انجام کار';
  const lines = [`<b>${esc(title)}</b>`, ''];
  if (fileName) lines.push(`<code>${esc(fileName)}</code>`, '');
  lines.push(STAGE_LABEL[stage] || STAGE_LABEL.processing);
  if (stage !== 'failed' && stage !== 'cancelled') lines.push(progressBar(percent));
  if (note) lines.push('', esc(note));
  lines.push('', `<i>کار ${faNum(id)}</i>`);
  return lines.join('\n');
}

export const CATEGORIES = [
  ['image', '📷 عکس', ['image.compress', 'image.convert', 'image.resize', 'image.effects', 'image.background_remove', 'image.meme_caption', 'image.palette', 'image.border_frame', 'social.resize', 'image.favicon_icons', 'image.mockup', 'image.split_grid', 'image.ascii', 'image.color_blindness', 'image.placeholder', 'design.svg', 'image.strip_metadata', 'qr.scan', 'image.redact', 'image.watermark_remove', 'image.sprite_sheet', 'design.font_inspect', 'design.noise_texture', 'design.pattern_image']],
  ['pdf', '📄 PDF', ['pdf.compress', 'pdf.organize', 'pdf.split', 'pdf.extract_text', 'pdf.to_images', 'pdf.page_numbers', 'pdf.watermark_text', 'pdf.header_footer', 'pdf.add_date', 'pdf.rotate', 'pdf.n_up', 'pdf.booklet', 'pdf.crop_margins', 'pdf.flatten', 'pdf.redact', 'pdf.inspect_plus', 'pdf.from_images', 'pdf.from_text', 'pdf.office_to_pdf', 'pdf.to_html', 'pdf.encrypt', 'pdf.change_password', 'pdf.restrict', 'pdf.compare', 'pdf.interleave', 'pdf.sign', 'pdf.watermark_remove', 'pdf.extract_images', 'pdf.presentation']],
  ['video', '🎬 ویدیو', ['video.compress', 'video.convert', 'video.trim', 'video.extract_audio', 'video.gif', 'video.crop', 'video.resize', 'video.mute', 'video.rotate', 'video.speed', 'video.frames', 'video.inspect']],
  ['audio', '🎵 صدا', ['audio.convert', 'audio.trim', 'audio.normalize', 'audio.volume_fade', 'audio.speed', 'audio.reverse', 'audio.remove_silence', 'audio.mono', 'audio.waveform', 'audio.spectrogram', 'audio.inspect', 'audio.join', 'audio.synth']],
  ['file', '📦 فایل', ['file.zip_create', 'file.zip_extract', 'file.zip_browse', 'file.duplicate_finder', 'file.batch_rename_zip', 'file.hex_view', 'file.inspect', 'file.hash', 'file.compare']],
  ['text', '📝 متن و داده', ['qr.generate', 'qr.wifi_vcard', 'barcode.generate', 'data.analyze', 'data.transform', 'data.json_tools', 'data.clean', 'data.convert', 'data.chart', 'code.to_image']],
  ['business', '🧾 کسب‌وکار', ['business.documents']],
];

export function categoriesKeyboard() {
  const rows = [];
  for (let i = 0; i < CATALOG_CATEGORIES.length; i += 2) {
    rows.push(CATALOG_CATEGORIES.slice(i, i + 2).map((c) => ({
      text: `${c.label} · ${faNum(c.count)}`, callback_data: `cat:${c.id}:0`,
    })));
  }
  rows.push([miniAppButton('🧰 همه ۵۵۲ ابزار در مینی‌اپ')]);
  rows.push([{ text: '🔍 جستجو', callback_data: 'menu:search' },
             { text: '🏠 منوی اصلی', callback_data: 'menu:home' }]);
  return keyboard(rows);
}

export function categoryPage(id, page = 0) {
  const cat = catalogCategory(id);
  if (!cat) return [TOOLS_TEXT, categoriesKeyboard()];
  const tools = catalogToolsInCategory(id);
  const per = 12, pages = Math.max(1, Math.ceil(tools.length / per));
  const p = Math.min(Math.max(0, page|0), pages - 1);
  const slice = tools.slice(p * per, p * per + per);
  const rows = [];
  for (let i = 0; i < slice.length; i += 2) {
    rows.push(slice.slice(i, i + 2).map((t) => ({
      text: String(t.titleFa || t.title || t.id).slice(0, 32),
      callback_data: `recent:${t.id}`,
    })));
  }
  const nav = [];
  if (p > 0) nav.push({ text: '‹ قبلی', callback_data: `cat:${id}:${p-1}` });
  if (p < pages - 1) nav.push({ text: 'بعدی ›', callback_data: `cat:${id}:${p+1}` });
  if (nav.length) rows.push(nav);
  rows.push([miniAppButton(`🧰 ${cat.titleFa} در مینی‌اپ`)]);
  rows.push([{ text: '‹ دسته‌ها', callback_data: 'menu:tools' },
             { text: '🏠 منوی اصلی', callback_data: 'menu:home' }]);
  const text = `<b>${cat.label}</b> · ${faNum(cat.count)} ابزار
`
    + (pages > 1 ? `صفحه ${faNum(p+1)} از ${faNum(pages)}
` : '')
    + `
ابزار رو انتخاب کن، یا فایل و متن رو مستقیم بفرست.`;
  return [text, keyboard(rows)];
}

export function categoryText(id) { return categoryPage(id, 0)[0]; }

// انتخاب‌های هر ابزار: [برچسب, پارامترها]
export const PARAM_OPTIONS = {
  'image.compress': ['چقدر فشرده بشه؟', [
    ['🪶 سبک', { quality: 88 }], ['⚖️ متعادل', { quality: 75 }], ['🗜 حداکثر', { quality: 55 }],
  ]],
  'image.convert': ['به چه فرمتی؟', [
    ['JPG', { format: 'jpeg' }], ['PNG', { format: 'png' }], ['WebP', { format: 'webp' }],
  ]],
  'image.resize': ['عرض خروجی چقدر باشه؟', [
    ['۷۲۰ پیکسل', { width: 720 }], ['۱۰۸۰ پیکسل', { width: 1080 }], ['۱۹۲۰ پیکسل', { width: 1920 }],
  ]],
  'video.compress': ['چقدر فشرده بشه؟', [
    ['🪶 سبک', { crf: 23 }], ['⚖️ متعادل', { crf: 28 }], ['🗜 حداکثر', { crf: 34 }],
  ]],
  'video.convert': ['به چه فرمتی؟', [
    ['MP4', { format: 'mp4' }], ['WebM', { format: 'webm' }], ['MKV', { format: 'mkv' }],
  ]],
  'video.extract_audio': ['صدا با چه فرمتی؟', [
    ['MP3', { format: 'mp3' }], ['M4A', { format: 'm4a' }], ['OGG', { format: 'ogg' }],
  ]],
  'audio.convert': ['به چه فرمتی؟', [
    ['MP3', { format: 'mp3' }], ['M4A', { format: 'm4a' }], ['OGG', { format: 'ogg' }], ['WAV', { format: 'wav' }],
  ]],
  'pdf.to_images': ['کیفیت عکس‌ها؟', [
    ['معمولی', { dpi: 150 }], ['بالا', { dpi: 300 }],
  ]],
  'image.effects': ['کدوم افکت؟', [
    ['⚫ سیاه‌وسفید', { effect: 'grayscale' }], ['🟤 سپیا', { effect: 'sepia' }],
    ['🔄 نگاتیو', { effect: 'invert' }], ['🎨 دوتون', { effect: 'duotone' }],
    ['🖼 پوسترایز', { effect: 'posterize' }], ['⬛ آستانه', { effect: 'threshold' }],
    ['🗿 برجسته', { effect: 'emboss' }], ['✏️ لبه‌یابی', { effect: 'edge' }],
    ['✍️ اسکچ مدادی', { effect: 'sketch' }], ['🔵 هافتون', { effect: 'halftone' }],
    ['🧱 پیکسلی', { effect: 'pixelate' }], ['🌈 رنگ‌آمیزی', { effect: 'colorize' }],
    ['🌑 وینیت', { effect: 'vignette' }], ['🎞 گرین فیلم', { effect: 'grain' }],
    ['🌫 بلور', { effect: 'blur' }], ['🔪 شارپ', { effect: 'sharpen' }],
    ['☀️ گاما', { effect: 'gamma' }], ['🎡 چرخش رنگ', { effect: 'hue' }],
    ['🌗 سولاریزه', { effect: 'solarize' }],
  ]],
  'image.background_remove': ['پس‌زمینه چطوره؟', [
    ['⬜ سفید', { mode: 'white' }], ['🎨 رنگ یکدست', { mode: 'solid' }],
    ['🟩 پرده سبز', { mode: 'green' }], ['✍️ امضا', { mode: 'signature' }],
  ]],
  'image.border_frame': ['چی بسازم؟', [
    ['🖼 قاب', { mode: 'border' }], ['◜ گوشه گرد', { mode: 'rounded' }],
    ['⭕ دایره‌ای', { mode: 'circle' }],
  ]],
  'social.resize': ['برای کجا؟', [
    ['📷 پست اینستا', { preset: 'instagram_post' }], ['📱 استوری', { preset: 'instagram_story' }],
    ['𝕏 پست ایکس', { preset: 'x_post' }], ['𝕏 هدر ایکس', { preset: 'x_header' }],
    ['in پست لینکدین', { preset: 'linkedin_post' }], ['▶️ تامبنیل یوتیوب', { preset: 'youtube_thumb' }],
    ['▶️ بنر یوتیوب', { preset: 'youtube_banner' }], ['🔗 عکس لینک', { preset: 'og' }],
    ['⭕ پروفایل دایره‌ای', { preset: 'profile' }],
  ]],
  'image.favicon_icons': ['کدوم؟', [
    ['🌐 فاوآیکون سایت', { mode: 'favicon' }], ['📱 آیکون‌های اپ', { mode: 'app' }],
  ]],
  'image.mockup': ['قاب چی باشه؟', [
    ['🌐 مرورگر', { kind: 'browser' }], ['📱 موبایل', { kind: 'phone' }],
  ]],
  'image.split_grid': ['چند تکه؟', [
    ['۲×۲', { cols: 2, rows: 2 }], ['۳×۳', { cols: 3, rows: 3 }],
    ['۳ ستون', { cols: 3, rows: 1 }], ['۳ ردیف', { cols: 1, rows: 3 }],
  ]],
  'image.color_blindness': ['کدوم نوع دید؟', [
    ['🔴 پروتانوپیا', { kind: 'protanopia' }], ['🟢 دوترانوپیا', { kind: 'deuteranopia' }],
    ['🔵 تریتانوپیا', { kind: 'tritanopia' }], ['⚫ بی‌رنگی کامل', { kind: 'achromatopsia' }],
  ]],
  'pdf.organize': ['با صفحه‌ها چیکار کنم؟', [
    ['✂️ استخراج صفحه‌ها', { mode: 'extract' }], ['🗑 حذف صفحه‌ها', { mode: 'delete' }],
    ['📄 تکثیر صفحه‌ها', { mode: 'duplicate' }], ['🔀 ترتیب دلخواه', { mode: 'reorder' }],
    ['↩️ برعکس کردن', { mode: 'reverse' }], ['1️⃣ فقط فردها', { mode: 'odd' }],
    ['2️⃣ فقط زوج‌ها', { mode: 'even' }],
  ]],
  'pdf.split': ['چطور جدا کنم؟', [
    ['📄 هر صفحه یک فایل', { mode: 'separate' }], ['📑 همه در یک فایل', { mode: 'single' }],
  ]],
  'pdf.rotate': ['چقدر بچرخونم؟', [
    ['↻ ۹۰ درجه', { degrees: 90 }], ['🔄 ۱۸۰ درجه', { degrees: 180 }], ['↺ ۲۷۰ درجه', { degrees: 270 }],
  ]],
  'pdf.page_numbers': ['شماره کجا باشه؟', [
    ['⬇️ پایین وسط', { position: 'bottom_center' }], ['↙️ پایین چپ', { position: 'bottom_left' }],
    ['↘️ پایین راست', { position: 'bottom_right' }], ['⬆️ بالا وسط', { position: 'top_center' }],
  ]],
  'pdf.add_date': ['تاریخ کجا باشه؟', [
    ['↖️ بالا چپ', { position: 'top_left' }], ['↗️ بالا راست', { position: 'top_right' }],
    ['↙️ پایین چپ', { position: 'bottom_left' }], ['↘️ پایین راست', { position: 'bottom_right' }],
  ]],
  'pdf.n_up': ['چند صفحه در هر برگ؟', [
    ['۲ صفحه', { per_sheet: 2 }], ['۴ صفحه', { per_sheet: 4 }],
    ['۶ صفحه', { per_sheet: 6 }], ['۹ صفحه', { per_sheet: 9 }],
  ]],
  'pdf.crop_margins': ['چی کار کنم؟', [
    ['✂️ برش حاشیه‌ها', { mode: 'crop', amount: 10 }],
    ['🖼 افزودن حاشیه', { mode: 'margins', amount: 36 }],
    ['📄 اندازه A4', { mode: 'resize_a4' }], ['📄 اندازه A5', { mode: 'resize_a5' }],
    ['📄 اندازه Letter', { mode: 'resize_letter' }],
  ]],
  'pdf.flatten': ['کیفیت تخت‌سازی؟', [
    ['معمولی', { dpi: 150 }], ['بالا', { dpi: 300 }],
  ]],
  'pdf.restrict': ['چه محدودیتی؟', [
    ['👁 فقط مشاهده', { preset: 'view_only' }], ['🖨 بدون چاپ', { preset: 'no_print' }],
    ['📋 بدون کپی متن', { preset: 'no_copy' }], ['✏️ بدون ویرایش', { preset: 'no_edit' }],
  ]],
  'video.crop': ['قاب چی بشه؟', [
    ['⬛ مربع', { mode: 'square' }], ['📱 عمودی ۹:۱۶', { mode: 'vertical' }],
    ['🖥 عریض ۱۶:۹', { mode: 'wide' }], ['🔍 وسط نصف', { mode: 'center_half' }],
  ]],
  'video.resize': ['اندازه خروجی؟', [
    ['۷۲۰', { preset: '720' }], ['۱۰۸۰', { preset: '1080' }], ['۴۸۰', { preset: '480' }],
    ['📱 عمودی ریلز', { preset: 'vertical' }], ['⬛ مربع', { preset: 'square' }],
  ]],
  'video.rotate': ['چقدر بچرخونم؟', [
    ['↻ ۹۰ درجه', { degrees: 90 }], ['🔄 ۱۸۰ درجه', { degrees: 180 }], ['↺ ۲۷۰ درجه', { degrees: 270 }],
  ]],
  'video.speed': ['سرعت چقدر بشه؟', [
    ['🐢 نصف', { factor: 0.5 }], ['⏩ یک‌ونیم برابر', { factor: 1.5 }],
    ['⏭ دو برابر', { factor: 2 }], ['🚀 چهار برابر', { factor: 4 }],
  ]],
  'audio.volume_fade': ['چی کار کنم؟', [
    ['🔊 بلندتر', { mode: 'louder' }], ['🔉 کم‌صداتر', { mode: 'quieter' }],
    ['🌅 محو شدن اول', { mode: 'fade_in' }], ['🌇 محو شدن آخر', { mode: 'fade_out' }],
    ['🎚 هر دو محو', { mode: 'fade_both' }],
  ]],
  'audio.speed': ['چی کار کنم؟', [
    ['⏩ تندتر', { mode: 'tempo', factor: 1.25 }], ['🐢 کندتر', { mode: 'tempo', factor: 0.8 }],
    ['🎤 زیرتر', { mode: 'pitch_up', factor: 1.25 }], ['🎙 بم‌تر', { mode: 'pitch_down', factor: 1.25 }],
  ]],
  'image.combine': ['عکس دوم چطور بچسبه؟', [
    ['↔️ کنار هم', { mode: 'side' }], ['↕️ روی هم', { mode: 'stack' }],
  ]],
  'data.transform': ['با داده چیکار کنم؟', [
    ['↕️ مرتب‌سازی ستون اول', { mode: 'sort' }], ['🔍 فیلتر ستون اول', { mode: 'filter' }],
    ['♻️ حذف ردیف تکراری', { mode: 'dedupe' }], ['✂️ تقسیم ستون اول', { mode: 'split_column' }],
    ['🧩 چسباندن دو ستون اول', { mode: 'merge_columns' }], ['⇥ تبدیل به TSV', { mode: 'to_tsv' }],
    ['؛ جداکننده نقطه‌ویرگول', { mode: 'delimiter', value: 'semicolon' }],
  ]],
  'data.json_tools': ['با JSON چیکار کنم؟', [
    ['🗂 ساخت اسکیما', { mode: 'schema' }], ['✅ اعتبارسنجی', { mode: 'validate' }],
    ['📊 آمار', { mode: 'stats' }],
  ]],
  'business.documents': ['کدوم سند؟', [
    ['🧾 فاکتور فروش', { kind: 'invoice' }], ['🧾 رسید پرداخت', { kind: 'receipt' }],
    ['📋 پیش‌فاکتور', { kind: 'quote' }], ['🧾 صورتحساب', { kind: 'bill' }],
    ['💸 گزارش هزینه', { kind: 'expense' }], ['📦 لیست بسته‌بندی', { kind: 'packing' }],
    ['🛒 سفارش خرید', { kind: 'purchase' }], ['📄 پروفرما', { kind: 'proforma' }],
    ['↩️ یادداشت بستانکاری', { kind: 'credit' }],
  ]],
  'barcode.generate': ['کدوم بارکد؟', [
    ['🏷 Code128', { kind: 'code128' }], ['🏷 EAN-13', { kind: 'ean13' }], ['🏷 UPC', { kind: 'upc' }],
  ]],
  'qr.wifi_vcard': ['کدوم QR؟', [
    ['📶 وای‌فای', { mode: 'wifi' }], ['📇 کارت تماس', { mode: 'vcard' }],
  ]],
  'image.contact_sheet': ['چند ستون؟', [
    ['۲ ستون', { cols: 2 }], ['۳ ستون', { cols: 3 }], ['۴ ستون', { cols: 4 }],
  ]],
  'design.svg': ['با SVG چیکار کنم؟', [
    ['🖼 تبدیل به PNG', { mode: 'png' }], ['🪶 بهینه‌سازی', { mode: 'optimize' }],
    ['🔍 بررسی', { mode: 'inspect' }],
  ]],
};

PARAM_OPTIONS['image.redact'] = ['چطور پنهان کنم؟', [
  ['🌫 بلور وسط عکس', { mode: 'blur' }], ['🧱 پیکسلی وسط عکس', { mode: 'pixelate' }],
  ['⬛ سیاه وسط عکس', { mode: 'black' }],
]];
PARAM_OPTIONS['design.noise_texture'] = ['کدوم بافت؟', [
  ['⚪ خاکستری', { mode: 'gray' }], ['🌈 رنگی', { mode: 'color' }], ['🎞 گرین فیلم', { mode: 'film' }],
]];
PARAM_OPTIONS['design.pattern_image'] = ['کدوم الگو؟', [
  ['🔵 خال‌خالی', { mode: 'dots' }], ['〰️ راه‌راه', { mode: 'stripes' }],
  ['▦ شبکه‌ای', { mode: 'grid' }], ['🏁 شطرنجی', { mode: 'checker' }], ['↗️ مورب', { mode: 'diagonal' }],
]];

export function paramKeyboard(inputId, toolId, selectedIndex = -1, handoff = '') {
  const [, options] = PARAM_OPTIONS[toolId];
  const rows = [];
  if (selectedIndex >= 0 && options[selectedIndex]) {
    rows.push([{
      text: `✓ انتخاب قبلی: ${options[selectedIndex][0]}`,
      callback_data: `run:${inputId}:${toolId}:${selectedIndex}`,
    }]);
  }
  for (let i = 0; i < options.length; i += 2) {
    rows.push(options.slice(i, i + 2).map(([label], j) => ({
      text: i + j === selectedIndex ? `✓ ${label}` : label,
      callback_data: `run:${inputId}:${toolId}:${i + j}`,
    })));
  }
  const catalogId = catalogIdForBotTool(toolId);
  if (catalogId) rows.unshift([miniAppButton('🧰 ادامه در مینی‌اپ', catalogId, handoff)]);
  rows.push([
    { text: '⭐ محبوب کن', callback_data: `fav:${toolId}` },
    { text: '‹ بازگشت', callback_data: `back:${inputId}` },
  ]);
  return keyboard(rows);
}


// پیشنهاد قدم بعدی بعد از انجام کار، بر اساس ابزار و نوع خروجی.
const NEXT_BY_KIND = {
  image: ['image.compress', 'image.convert', 'image.resize', 'image.effects', 'social.resize', 'image.strip_metadata'],
  pdf: ['pdf.compress', 'pdf.organize', 'pdf.page_numbers', 'pdf.extract_text', 'pdf.to_images', 'pdf.sign'],
  video: ['video.compress', 'video.convert', 'video.trim', 'video.extract_audio', 'video.gif', 'video.resize'],
  audio: ['audio.convert', 'audio.normalize', 'audio.trim', 'audio.remove_silence', 'audio.waveform'],
  archive: ['file.zip_browse', 'file.zip_extract', 'file.duplicate_finder', 'file.hash'],
  data: ['data.analyze', 'data.transform', 'data.chart', 'data.convert'],
  office: ['pdf.office_to_pdf', 'file.inspect', 'file.hash'],
  svg: ['design.svg', 'image.compress', 'image.convert'],
  file: ['file.inspect', 'file.hash', 'file.zip_create', 'file.hex_view'],
};
const NEXT_BY_TOOL = {
  'video.extract_audio': NEXT_BY_KIND.audio,
  'pdf.to_images': NEXT_BY_KIND.image,
  'pdf.extract_images': NEXT_BY_KIND.image,
  'pdf.office_to_pdf': NEXT_BY_KIND.pdf,
  'pdf.from_images': NEXT_BY_KIND.pdf,
  'pdf.from_text': NEXT_BY_KIND.pdf,
  'business.documents': NEXT_BY_KIND.pdf,
  'qr.generate': NEXT_BY_KIND.image,
  'qr.wifi_vcard': NEXT_BY_KIND.image,
  'barcode.generate': NEXT_BY_KIND.image,
  'image.palette': ['image.effects', 'social.resize', 'image.compress', 'image.convert'],
  'audio.waveform': NEXT_BY_KIND.image,
  'video.frames': NEXT_BY_KIND.image,
};
export function suggestedTools(toolId, outputKind, inputKind) {
  const list = NEXT_BY_TOOL[toolId] || NEXT_BY_KIND[outputKind] || NEXT_BY_KIND[inputKind] || [];
  return [...new Set(list)].filter((id) => id !== toolId).slice(0, 4);
}
export function doneKeyboard(job, input, output, handoff = '') {
  const rows = [];
  const suggestions = suggestedTools(job.tool_id, output?.kind, input?.kind);
  const buttons = suggestions.map((toolId) => ({
    text: TOOL_TITLE[toolId] || toolId,
    callback_data: output?.file_id
      ? `next:${job.id}:${toolId}`
      : input?.id ? `tool:${input.id}:${toolId}` : 'menu:tools',
  }));
  for (let i = 0; i < buttons.length; i += 2) rows.push(buttons.slice(i, i + 2));
  const doneCatalog = catalogIdForBotTool(job.tool_id);
  if (doneCatalog) rows.unshift([miniAppButton('🧰 ادامه در مینی‌اپ', doneCatalog, handoff)]);
  rows.push([
    { text: '⭐ محبوب کن', callback_data: `fav:${job.tool_id}` },
    { text: '🏠 منوی اصلی', callback_data: 'menu:home' },
  ]);
  return keyboard(rows);
}

// نتیجه جستجو: متن دسته‌بندی‌شده + دکمه‌ها به همان ترتیب.
export function searchCard(found, query = '') {
  if (!found.length) {
    return [
      `<b>جستجو</b> 🔍\n\nبرای «${esc(query)}» ابزاری پیدا نکردم رفیق 🙂\nیه اسم کوتاه‌تر امتحان کن؛ مثلاً: فشرده، QR، فاکتور، درصد.`,
      keyboard([
        [{ text: '🔍 جستجوی دوباره', callback_data: 'menu:search' },
         { text: '🧰 همه ابزارها', callback_data: 'menu:tools' }],
        [{ text: '🏠 منوی اصلی', callback_data: 'menu:home' }],
      ]),
    ];
  }
  const groups = new Map();
  for (const item of found) {
    const group = item[3] || '🧰 ابزارها';
    if (!groups.has(group)) groups.set(group, []);
    groups.get(group).push(item);
  }
  const lines = ['<b>ابزارهای پیدا‌شده</b> 🔍', ''];
  const rows = [];
  for (const [group, items] of groups) {
    lines.push(`<b>${esc(group)}</b>`);
    for (const [, title] of items) lines.push(`· ${esc(title)}`);
    lines.push('');
    for (let i = 0; i < items.length; i += 2) {
      rows.push(items.slice(i, i + 2).map(([id, title, , , isInstant]) => ({
        text: title,
        callback_data: isInstant ? `inst:${id}` : `recent:${id}`,
      })));
    }
  }
  lines.push('یکی رو انتخاب کن:');
  const deepLinks = found
    .map(([id, title]) => [catalogIdForBotTool(id) || id, title])
    .filter(([catalogId]) => catalogId).slice(0, 2);
  for (const [catalogId, title] of deepLinks) {
    rows.push([miniAppButton(`🧰 ${String(title).slice(0, 30)} در مینی‌اپ`, catalogId)]);
  }
  rows.push([miniAppButton('🧰 جستجو در مینی‌اپ')]);
  rows.push([{ text: '🏠 منوی اصلی', callback_data: 'menu:home' }]);
  return [lines.join('\n'), keyboard(rows)];
}


// کیبورد پاسخ پویا: دکمه‌های پایین صفحه، کنار دکمه‌های شیشه‌ای.
export const REPLY_ACTIONS = {
  '🧰 ابزارها': '/tools',
  '🔍 جستجو': '/search',
  '🧮 ابزار سریع': '/calc',
  '🧾 فاکتور': '/invoice',
  '⭐ محبوب‌ها': '/favorites',
  '🕘 کارهای اخیر': '/history',
  '🏠 منوی اصلی': '/start',
  '❓ راهنما': '/help',
  '🚫 لغو': '/cancel',
  '‹ بازگشت به منو': '/start',
};
const REPLY_ROWS = {
  main: [
    ['🧰 مینی‌اپ', '🔍 جستجو'],
    ['🧰 ابزارها', '🧾 فاکتور'],
    ['⭐ محبوب‌ها', '🕘 کارهای اخیر'],
    ['🏠 منوی اصلی', '❓ راهنما'],
  ],
  file: [
    ['🔍 جستجو', '🧰 ابزارها'],
    ['⭐ محبوب‌ها', '🕘 کارهای اخیر'],
    ['🏠 منوی اصلی', '❓ راهنما'],
  ],
  await: [
    ['🚫 لغو', '‹ بازگشت به منو'],
  ],
  done: [
    ['🧰 ابزارها', '🔍 جستجو'],
    ['⭐ محبوب‌ها', '🕘 کارهای اخیر'],
    ['🏠 منوی اصلی', '❓ راهنما'],
  ],
};
const REPLY_PLACEHOLDER = {
  main: 'فایل یا متن بفرست…',
  file: 'ابزار رو از بالا انتخاب کن…',
  await: 'منتظر ورودی‌ام…',
  done: 'قدم بعدی چیه؟',
};
export function replyKeyboard(state = 'main') {
  const rows = REPLY_ROWS[state] || REPLY_ROWS.main;
  return {
    keyboard: rows.map((row) => row.map((text) => (text === '🧰 مینی‌اپ' ? miniAppButton() : { text }))),
    resize_keyboard: true,
    is_persistent: true,
    input_field_placeholder: REPLY_PLACEHOLDER[state] || REPLY_PLACEHOLDER.main,
  };
}
