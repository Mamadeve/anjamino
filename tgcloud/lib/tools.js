import { INSTANT_BY_ID, INSTANT_CATALOG, INSTANT_GROUPS, runInstant } from './instant.js';

const TRACKING = new Set(['fbclid', 'gclid', 'dclid', 'msclkid', 'igshid', 'mc_cid', 'mc_eid']);

export function detectText(text) {
  const value = String(text || '').trim();
  if (/^https?:\/\/\S+$/i.test(value)) return 'url';
  if (value.startsWith('{') || value.startsWith('[')) {
    try { JSON.parse(value); return 'json'; } catch { /* plain text */ }
  }
  return 'text';
}

export function detectFile(message) {
  if (message.photo?.length) return { kind: 'image', file: message.photo[message.photo.length - 1], name: 'photo.jpg' };
  if (message.video) return { kind: 'video', file: message.video, name: message.video.file_name || 'video.mp4' };
  if (message.audio) return { kind: 'audio', file: message.audio, name: message.audio.file_name || 'audio.mp3' };
  if (message.voice) return { kind: 'audio', file: message.voice, name: 'voice.ogg' };
  if (message.animation) return { kind: 'video', file: message.animation, name: message.animation.file_name || 'animation.mp4' };
  if (message.video_note) return { kind: 'video', file: message.video_note, name: 'video-note.mp4' };
  if (message.sticker && !message.sticker.is_animated && !message.sticker.is_video) {
    return { kind: 'image', file: message.sticker, name: 'sticker.webp' };
  }
  if (message.document) {
    const doc = message.document;
    const mime = doc.mime_type || '';
    const ext = (doc.file_name || '').split('.').pop().toLowerCase();
    let kind = 'file';
    if (mime === 'application/pdf' || ext === 'pdf') kind = 'pdf';
    else if (mime.startsWith('image/')) kind = 'image';
    else if (mime.startsWith('video/')) kind = 'video';
    else if (mime.startsWith('audio/')) kind = 'audio';
    else if (['zip', 'rar', '7z', 'tar', 'gz'].includes(ext)) kind = 'archive';
    else if (['csv', 'tsv'].includes(ext)) kind = 'data';
    else if (ext === 'json') kind = 'json';
    else if (ext === 'svg' || mime === 'image/svg+xml') kind = 'svg';
    else if (['ttf','otf','woff','woff2'].includes(ext)) kind = 'font';
    else if (['docx','pptx','xlsx','doc','ppt','odt','ods','odp','rtf','html','htm'].includes(ext)) kind = 'office';
    return { kind, file: doc, name: doc.file_name || 'file' };
  }
  return null;
}

const B64 = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/';
const B64REV = Object.fromEntries([...B64].map((c, i) => [c, i]));
function bytesToB64(bytes) {
  let out = '';
  for (let i = 0; i < bytes.length; i += 3) {
    const a = bytes[i], b = bytes[i + 1], c = bytes[i + 2];
    out += B64[a >> 2] + B64[((a & 3) << 4) | ((b ?? 0) >> 4)];
    out += b === undefined ? '=' : B64[((b & 15) << 2) | ((c ?? 0) >> 6)];
    out += c === undefined ? '=' : B64[c & 63];
  }
  return out;
}
function b64ToBytes(b64) {
  const clean = b64.replace(/\s/g, '').replace(/=+$/, '');
  const bytes = new Uint8Array((clean.length * 3) >> 2);
  let pos = 0, buf = 0, bits = 0;
  for (const ch of clean) {
    if (!(ch in B64REV)) throw new Error('متن Base64 معتبر نیست رفیق.');
    buf = (buf << 6) | B64REV[ch]; bits += 6;
    if (bits >= 8) { bits -= 8; bytes[pos++] = (buf >> bits) & 0xff; }
  }
  return bytes.subarray(0, pos);
}
const words = (text) => String(text).match(/[A-Za-z0-9]+/g) || [];


const caseWords = (value) => String(value ?? '')
  .replace(/([a-z0-9])([A-Z])/g, '$1 $2')
  .split(/[^A-Za-z0-9]+/).filter(Boolean);
const capWord = (w) => w.charAt(0).toUpperCase() + w.slice(1).toLowerCase();
const CASE_TRANSFORMS = {
  'text.case_upper': (t) => t.toUpperCase(),
  'text.case_lower': (t) => t.toLowerCase(),
  'text.case_title': (t) => t.toLowerCase().replace(/(^|\s)(\S)/g, (_, s, c) => s + c.toUpperCase()),
  'text.case_sentence': (t) => t.toLowerCase().replace(/(^\s*\S|[.!؟]\s+\S)/g, (c) => c.toUpperCase()),
  'text.case_pascal': (t) => caseWords(t).map(capWord).join(''),
  'text.case_kebab': (t) => caseWords(t).map((w) => w.toLowerCase()).join('-'),
  'text.case_constant': (t) => caseWords(t).map((w) => w.toUpperCase()).join('_'),
  'text.case_dot': (t) => caseWords(t).map((w) => w.toLowerCase()).join('.'),
  'text.case_path': (t) => caseWords(t).map((w) => w.toLowerCase()).join('/'),
};
function mapRange(text, upper, lower, digit) {
  return [...text].map((c) => {
    if (c >= 'A' && c <= 'Z' && upper) return String.fromCodePoint(upper + c.charCodeAt(0) - 65);
    if (c >= 'a' && c <= 'z' && lower) return String.fromCodePoint(lower + c.charCodeAt(0) - 97);
    if (c >= '0' && c <= '9' && digit) return String.fromCodePoint(digit + c.charCodeAt(0) - 48);
    return c;
  }).join('');
}
const SMALL_CAPS = { a: 'ᴀ', b: 'ʙ', c: 'ᴄ', d: 'ᴅ', e: 'ᴇ', f: 'ꜰ', g: 'ɢ', h: 'ʜ', i: 'ɪ', j: 'ᴊ', k: 'ᴋ', l: 'ʟ', m: 'ᴍ', n: 'ɴ', o: 'ᴏ', p: 'ᴘ', q: 'ǫ', r: 'ʀ', s: 'ꜱ', t: 'ᴛ', u: 'ᴜ', v: 'ᴠ', w: 'ᴡ', x: 'x', y: 'ʏ', z: 'ᴢ' };
const UPSIDE = { a: 'ɐ', b: 'q', c: 'ɔ', d: 'p', e: 'ǝ', f: 'ɟ', g: 'ƃ', h: 'ɥ', i: 'ı', j: 'ɾ', k: 'ʞ', l: 'l', m: 'ɯ', n: 'u', o: 'o', p: 'd', q: 'b', r: 'ɹ', s: 's', t: 'ʇ', u: 'n', v: 'ʌ', w: 'ʍ', x: 'x', y: 'ʎ', z: 'z', A: '∀', B: '𐐒', C: 'Ɔ', D: 'ᗡ', E: 'Ǝ', F: 'Ⅎ', G: 'פ', H: 'H', I: 'I', J: 'ſ', K: 'ʞ', L: '˥', M: 'W', N: 'N', O: 'O', P: 'Ԁ', Q: 'Ό', R: 'ᴚ', S: 'S', T: '⊥', U: '∩', V: 'Λ', W: 'M', X: 'X', Y: '⅄', Z: 'Z', '0': '0', '1': 'Ɩ', '2': 'ᄅ', '3': 'Ɛ', '4': 'h', '5': 'ϛ', '6': '9', '7': 'L', '8': '8', '9': '6', '.': '˙', ',': "'", '?': '¿', '!': '¡' };
const FANCY_TRANSFORMS = {
  'text.fancy_bold': (t) => mapRange(t, 0x1D400, 0x1D41A, 0x1D7CE),
  'text.fancy_italic': (t) => mapRange(t, 0x1D434, 0x1D44E, null),
  'text.fancy_bubble': (t) => [...t].map((c) => {
    if (/[A-Za-z]/.test(c)) return String.fromCodePoint(0x24B6 + c.toUpperCase().charCodeAt(0) - 65);
    if (c >= '1' && c <= '9') return String.fromCodePoint(0x2460 + c.charCodeAt(0) - 49);
    return c === '0' ? '⓪' : c;
  }).join(''),
  'text.fancy_smallcaps': (t) => [...t.toLowerCase()].map((c) => SMALL_CAPS[c] || c).join(''),
  'text.fancy_strike': (t) => [...t].map((c) => c + '\u0336').join(''),
  'text.fancy_upside': (t) => [...t].reverse().map((c) => UPSIDE[c] || c).join(''),
};

// Every tool runTextTool can finish in-process (instant tools delegate
// separately). Callback/bridge use this instead of hand-kept lists that
// drifted and sent text tools to the worker queue (or vice versa).
export const TEXT_TOOL_IDS = new Set([
  'text.word_count', 'text.clean', 'text.dedupe_lines', 'text.sort_lines',
  'text.extract_urls', 'text.extract_emails', 'text.extract_hashtags',
  'text.case_snake', 'text.case_camel', 'text.slug', 'text.upper',
  'text.lower', 'text.reverse', 'dev.json_format', 'dev.json_minify',
  'dev.url_clean', 'dev.base64_encode', 'dev.base64_decode', 'dev.uuid',
  'dev.password',
  ...Object.keys(CASE_TRANSFORMS), ...Object.keys(FANCY_TRANSFORMS),
]);

export function runTextTool(toolId, input) {
  if (INSTANT_BY_ID[toolId]) return runInstant(toolId, input, '');
  const text = String(input || '');
  const transform = CASE_TRANSFORMS[toolId] || FANCY_TRANSFORMS[toolId];
  if (transform) return transform(text);
  switch (toolId) {
    case 'text.word_count': {
      const count = (text.match(/\S+/g) || []).length;
      return `کلمه‌ها: ${count}\nنویسه‌ها: ${text.length}\nخط‌ها: ${text ? text.split(/\n/).length : 0}`;
    }
    case 'text.clean':
      return text.split(/\r?\n/).map((line) => line.replace(/[ \t]+/g, ' ').trim()).filter(Boolean).join('\n');
    case 'text.dedupe_lines':
      return [...new Set(text.split(/\r?\n/))].join('\n');
    case 'text.sort_lines':
      return text.split(/\r?\n/).sort((a, b) => a.localeCompare(b)).join('\n');
    case 'text.extract_urls':
      return [...new Set(text.match(/https?:\/\/[^\s<>()[\]{}]+/g) || [])].join('\n') || 'لینکی پیدا نشد.';
    case 'text.extract_emails':
      return [...new Set(text.match(/[\w.+-]+@[\w-]+\.[\w.-]+/g) || [])].join('\n') || 'ایمیلی پیدا نشد.';
    case 'text.extract_hashtags':
      return [...new Set(text.match(/#[\p{L}\p{N}_]+/gu) || [])].join('\n') || 'هشتگی پیدا نشد.';
    case 'text.case_snake':
      return words(text).map((w) => w.toLowerCase()).join('_');
    case 'text.case_camel': {
      const list = words(text);
      return list.length ? list[0].toLowerCase() + list.slice(1).map((w) => w[0].toUpperCase() + w.slice(1).toLowerCase()).join('') : '';
    }
    case 'text.slug':
      return text.normalize('NFKD').replace(/[\u0300-\u036f]/g, '').toLowerCase()
        .replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '');
    case 'dev.json_format':
    case 'dev.json_minify': {
      let parsed;
      try { parsed = JSON.parse(text); } catch {
        throw new Error('JSON معتبر نیست رفیق؛ کاماها و کوتیشن‌ها رو بررسی کن.');
      }
      return toolId === 'dev.json_format'
        ? JSON.stringify(parsed, null, 2) : JSON.stringify(parsed);
    }
    case 'dev.url_clean': {
      let url;
      try { url = new URL(text.trim()); } catch {
        throw new Error('لینک معتبر نیست رفیق؛ با https:// شروعش کن.');
      }
      for (const key of [...url.searchParams.keys()]) {
        if (key.toLowerCase().startsWith('utm_') || TRACKING.has(key.toLowerCase())) url.searchParams.delete(key);
      }
      return url.toString();
    }
    case 'dev.base64_encode': return bytesToB64(new TextEncoder().encode(text));
    case 'dev.base64_decode': return new TextDecoder().decode(b64ToBytes(text.trim()));
    case 'text.upper': return text.toUpperCase();
    case 'text.lower': return text.toLowerCase();
    case 'text.reverse': return [...text].reverse().join('');
    case 'dev.uuid': return crypto.randomUUID();
    case 'dev.password': {
      const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnpqrstuvwxyz23456789!@#$%';
      const buf = new Uint32Array(20); crypto.getRandomValues(buf);
      return [...buf].map((n) => chars[n % chars.length]).join('');
    }
    default:
      throw new Error('این ابزار روی متن اجرا نمی‌شه رفیق.');
  }
}

export const TEXT_TOOLS = [
  ['text.word_count', '🔢 شمارش کلمه'],
  ['text.clean', '🧹 پاک‌سازی متن'],
  ['text.dedupe_lines', '♻️ حذف خط تکراری'],
  ['text.sort_lines', '↕️ مرتب‌سازی خط‌ها'],
  ['text.extract_urls', '🔗 استخراج لینک'],
  ['text.extract_emails', '✉️ استخراج ایمیل'],
  ['text.extract_hashtags', '#️⃣ استخراج هشتگ'],
  ['text.case_snake', '🐍 snake_case'],
  ['text.case_camel', '🐪 camelCase'],
  ['text.slug', '🏷 ساخت اسلاگ'],
  ['dev.base64_encode', '🔐 Base64'],
  ['text.analyze', '📊 تحلیل متن'],
  ['text.extract_numbers', '🔢 استخراج عددها'],
  ['text.extract_phones', '📱 استخراج شماره'],
  ['text.extract_mentions', '＠ استخراج منشن'],
  ['text.case_title', '🔤 Title Case'],
  ['text.case_pascal', '🐫 PascalCase'],
  ['text.case_kebab', '🍢 kebab-case'],
  ['text.case_constant', '📌 CONSTANT_CASE'],
  ['text.reverse_lines', '↩️ برعکس خط‌ها'],
  ['text.remove_empty', '🧹 حذف خط خالی'],
  ['text.strip_html', '🏷 حذف تگ HTML'],
  ['text.fancy_bold', '𝗕 متن بولد'],
  ['dev.hash', '🔐 هش SHA-256'],
  ['dev.url_encode', '🔗 URL Encode'],
  ['social.caption', '✍️ مرتب‌سازی کپشن'],
  ['social.counter', '🔢 شمارش نویسه'],
  ['security.redact', '🛡 پنهان‌کردن اطلاعات حساس'],
  ['code.to_image', '🧑‍💻 عکس کد'],
  ['business.documents', '🧾 ساخت فاکتور از متن'],
];

export const FILE_TOOLS = {
  image: [['image.compress', '🗜 فشرده‌سازی'], ['image.convert', '🔄 تبدیل فرمت'],
    ['image.resize', '📐 تغییر اندازه'], ['image.effects', '✨ افکت‌ها'],
    ['image.background_remove', '✂️ حذف پس‌زمینه'], ['image.meme_caption', '😄 میم و متن'],
    ['image.palette', '🎨 پالت رنگ'], ['image.border_frame', '🖼 قاب و دایره'],
    ['social.resize', '📱 سایز شبکه اجتماعی'], ['image.favicon_icons', '🌐 فاوآیکون و آیکون'],
    ['image.mockup', '📲 موکاپ'], ['image.split_grid', '🧩 تقسیم به تکه‌ها'],
    ['image.ascii', '🔤 آسکی‌آرت'], ['image.color_blindness', '👁 دید رنگی'],
    ['image.strip_metadata', '🧼 حذف متادیتا'], ['pdf.from_images', '📄 ساخت PDF از عکس'], ['qr.scan', '🔳 اسکن QR'],
    ['image.combine', '🧩 کنار هم با عکس دوم'], ['image.compare', '⚖️ مقایسه با عکس دوم'], ['gif.frames', '🎞 فریم‌های GIF'], ['image.contact_sheet', '🖼 برگه تماس'],
    ['image.redact', '⬛ پنهان‌کردن ناحیه'], ['image.watermark_remove', '🧼 حذف واترمارک'], ['image.sprite_sheet', '🧩 برگه اسپرایت']],
  svg: [['design.svg', '🎨 تبدیل و بهینه‌سازی SVG']],
  font: [['design.font_inspect', '🔤 نمونه و بررسی فونت'], ['file.hash', '🔐 هش فایل']],
  pdf: [['pdf.compress', '🗜 فشرده‌سازی'], ['pdf.organize', '🗂 مرتب‌سازی صفحه‌ها'],
    ['pdf.split', '✂️ جدا کردن صفحه‌ها'], ['pdf.extract_text', '📝 استخراج متن'],
    ['pdf.to_images', '🖼 تبدیل به عکس'], ['pdf.page_numbers', '🔢 شماره صفحه'],
    ['pdf.watermark_text', '💧 واترمارک'], ['pdf.header_footer', '📌 سربرگ و پابرگ'],
    ['pdf.add_date', '📅 افزودن تاریخ شمسی'], ['pdf.rotate', '🔄 چرخش صفحه‌ها'],
    ['pdf.n_up', '🧩 چند صفحه در یک برگ'], ['pdf.booklet', '📖 جزوه‌سازی'],
    ['pdf.crop_margins', '✂️ برش و حاشیه'], ['pdf.flatten', '🧱 تخت‌سازی'],
    ['pdf.redact', '⬛ حذف امن عبارت'], ['pdf.inspect_plus', '🔍 بررسی عمیق'],
    ['pdf.to_html', '🌐 تبدیل به HTML'], ['pdf.bates', '🏷 شماره‌گذاری Bates'],
    ['pdf.encrypt', '🔒 رمزگذاری'], ['pdf.decrypt', '🔓 رمزگشایی'],
    ['pdf.change_password', '🔑 تغییر رمز'], ['pdf.restrict', '🚫 محدودیت چاپ/کپی'],
    ['pdf.remove_metadata', '🧼 حذف متادیتا'], ['pdf.merge', '🧩 ادغام با PDF دوم'], ['pdf.compare', '⚖️ مقایسه دو PDF'],
    ['pdf.interleave', '🔀 یکی‌درمیان کردن'], ['pdf.sign', '✍️ امضای PDF'],
    ['pdf.watermark_remove', '🧼 حذف واترمارک'], ['pdf.extract_images', '🖼 استخراج عکس‌ها'],
    ['pdf.presentation', '🎞 حالت ارائه']],
  office: [['pdf.office_to_pdf', '📄 تبدیل به PDF'], ['file.inspect', '🔍 بررسی فایل'], ['file.hash', '🔐 هش فایل']],
  video: [['video.compress', '🗜 فشرده‌سازی'], ['video.convert', '🔄 تبدیل فرمت'], ['video.trim', '✂️ برش'],
    ['video.extract_audio', '🎵 استخراج صدا'], ['video.gif', '🎞 ساخت GIF'], ['video.crop', '✂️ برش قاب'],
    ['video.resize', '📐 اندازه و قاب'], ['video.mute', '🔇 حذف صدا'], ['video.rotate', '🔄 چرخش'],
    ['video.speed', '⏩ سرعت'], ['video.frames', '🎞 فریم‌ها'], ['video.inspect', '🔍 بررسی ویدیو']],
  audio: [['audio.convert', '🔄 تبدیل فرمت'], ['audio.trim', '✂️ برش'], ['audio.normalize', '🔊 یکدست‌سازی صدا'],
    ['audio.volume_fade', '🔉 حجم و محو شدن'], ['audio.speed', '⏩ سرعت و زیروبمی'], ['audio.reverse', '↩️ برعکس کردن'],
    ['audio.remove_silence', '✂️ حذف سکوت'], ['audio.mono', '🎵 تک‌کاناله'], ['audio.waveform', '🌊 موج صدا'],
    ['audio.spectrogram', '📊 اسپکتروگرام'], ['audio.inspect', '🔍 بررسی صدا'], ['audio.join', '🧩 چسباندن با صدای دوم']],
  archive: [['file.zip_browse', '📂 مشاهده داخل ZIP'], ['file.zip_extract', '📦 استخراج'],
    ['file.duplicate_finder', '🔁 پیدا کردن تکراری‌ها'], ['file.batch_rename_zip', '✏️ تغییر نام دسته‌ای'],
    ['file.hex_view', '🔢 نمای هگز'], ['file.hash', '🔐 هش فایل'], ['image.sprite_sheet', '🧩 برگه اسپرایت از عکس‌ها']],
  data: [['data.analyze', '📊 تحلیل داده'], ['data.transform', '🧑‍💻 تبدیل و مرتب‌سازی'],
    ['data.clean', '🧹 پاک‌سازی داده'], ['data.convert', '🔄 تبدیل فرمت'], ['data.chart', '📊 ساخت نمودار']],
  file: [['file.inspect', '🔍 بررسی فایل'], ['file.hash', '🔐 هش فایل'], ['file.zip_create', '📦 ساخت ZIP'],
    ['file.hex_view', '🔢 نمای هگز'], ['file.compare', '⚖️ مقایسه با فایل دوم']],
};

export const SEARCH_CATALOG = [
  ...TEXT_TOOLS,
  ['dev.json_format', '✨ مرتب‌سازی JSON'], ['dev.url_clean', '🧹 حذف پارامتر تبلیغاتی'],
  ['dev.uuid', '🆔 ساخت UUID'], ['dev.password', '🔑 ساخت رمز قوی'],
  ...Object.values(FILE_TOOLS).flat(),
  ['image.effects', '✨ افکت عکس', 'سیاه سفید سپیا اینورت بلور شارپ وینیت گرین اسکچ'],
  ['image.background_remove', '✂️ حذف پس‌زمینه', 'شفاف پرده سبز امضا'],
  ['image.meme_caption', '😄 میم‌ساز', 'متن روی عکس کپشن'],
  ['image.palette', '🎨 پالت رنگ عکس', 'رنگ غالب css'],
  ['image.border_frame', '🖼 قاب عکس', 'گوشه گرد دایره‌ای آواتار'],
  ['social.resize', '📱 سایز اینستاگرام و شبکه اجتماعی', 'استوری پست تامبنیل یوتیوب پروفایل'],
  ['image.favicon_icons', '🌐 فاوآیکون و آیکون اپ', 'ico'],
  ['image.placeholder', '🖼 عکس جای‌نگهدار', 'placeholder'],
  ['image.mockup', '📲 موکاپ موبایل و مرورگر', 'قاب گوشی'],
  ['image.split_grid', '🧩 تقسیم عکس', 'برش شبکه‌ای'],
  ['image.ascii', '🔤 آسکی‌آرت', 'ascii'],
  ['image.color_blindness', '👁 شبیه‌سازی کوررنگی', 'دید رنگی'],
  ['design.svg', '🎨 ابزار SVG', 'تبدیل png بهینه‌سازی'], 
  ['pdf.organize', '🗂 مرتب‌سازی صفحه‌های PDF', 'حذف صفحه تکراری برعکس فرد زوج استخراج'],
  ['pdf.page_numbers', '🔢 شماره صفحه PDF', 'پا‌صفحه'],
  ['pdf.watermark_text', '💧 واترمارک PDF', 'مهر متن'],
  ['pdf.header_footer', '📌 سربرگ و پابرگ PDF', ''],
  ['pdf.add_date', '📅 تاریخ شمسی روی PDF', 'جلالی'],
  ['pdf.n_up', '🧩 چند صفحه PDF در یک برگ', 'n-up'],
  ['pdf.booklet', '📖 جزوه‌سازی PDF', 'کتابچه'],
  ['pdf.crop_margins', '✂️ برش و حاشیه PDF', 'تغییر اندازه صفحه'],
  ['pdf.flatten', '🧱 تخت‌سازی PDF', 'flatten فرم'],
  ['pdf.redact', '⬛ حذف امن از PDF', 'سانسور محرمانه'],
  ['pdf.inspect_plus', '🔍 بررسی عمیق PDF', 'فونت پیوست نسخه ابعاد'],
  ['pdf.from_images', '📄 ساخت PDF از عکس', 'عکس به پی‌دی‌اف'],
  ['pdf.from_text', '📄 ساخت PDF از متن', 'متن به پی‌دی‌اف مارک‌داون'],
  ['pdf.office_to_pdf', '📄 تبدیل ورد و اکسل به PDF', 'docx xlsx pptx html آفیس'],
  ['pdf.to_html', '🌐 تبدیل PDF به HTML', 'وب'],
  ['pdf.encrypt', '🔒 رمزگذاری PDF', 'پسورد'],
  ['pdf.change_password', '🔑 تغییر رمز PDF', 'پسورد'],
  ['pdf.restrict', '🚫 محدودیت چاپ و کپی PDF', 'مجوز'],
  ['pdf.compare', '⚖️ مقایسه دو PDF', 'تفاوت'],
  ['pdf.interleave', '🔀 یکی‌درمیان کردن PDF', 'پشت و رو اسکن'],
  ['video.crop', '✂️ برش قاب ویدیو', 'مربع عمودی ریلز'], ['video.resize', '📐 اندازه ویدیو', '720 1080 عمودی مربع'],
  ['video.mute', '🔇 حذف صدای ویدیو', 'بی‌صدا'], ['video.rotate', '🔄 چرخش ویدیو', ''],
  ['video.speed', '⏩ سرعت ویدیو', 'تند کند'], ['video.frames', '🎞 فریم‌های ویدیو', 'عکس از ویدیو تامبنیل'],
  ['video.inspect', '🔍 بررسی ویدیو', 'مشخصات'], ['audio.inspect', '🔍 بررسی صدا', 'مشخصات'],
  ['audio.waveform', '🌊 موج صدا', 'ویوفورم'], ['audio.spectrogram', '📊 اسپکتروگرام صدا', ''],
  ['audio.volume_fade', '🔉 حجم و محو صدا', 'فید بلند کم'], ['audio.speed', '⏩ سرعت و زیروبمی صدا', 'پیچ تمپو'],
  ['audio.reverse', '↩️ برعکس کردن صدا', ''], ['audio.remove_silence', '✂️ حذف سکوت صدا', ''],
  ['audio.mono', '🎵 تک‌کاناله کردن صدا', 'مونو استریو'], ['audio.join', '🧩 چسباندن دو صدا', 'ادغام آهنگ'],
  ['audio.synth', '🎛 ساخت صدا', 'تن نویز مترونوم باینورال dtmf /synth'],
  ['gif.frames', '🎞 فریم‌های GIF', 'جدا کردن فریم'], ['file.compare', '⚖️ مقایسه دو فایل', 'تفاوت هش'],
  ['image.combine', '🧩 کنار هم گذاشتن دو عکس', 'چسباندن عکس'], ['image.compare', '⚖️ مقایسه دو عکس', 'تفاوت'],
  ['pdf.merge', '🧩 ادغام دو PDF', 'چسباندن پی‌دی‌اف'],
  ['file.zip_browse', '📂 مشاهده داخل ZIP', 'محتوا درخت فایل فشرده'],
  ['file.duplicate_finder', '🔁 فایل‌های تکراری ZIP', 'تکراری duplicate'],
  ['file.batch_rename_zip', '✏️ تغییر نام دسته‌ای', 'rename دسته‌ای'],
  ['file.hex_view', '🔢 نمای هگز فایل', 'hex هگز'],
  ['data.analyze', '📊 تحلیل CSV و داده', 'آمار ستون خالی تکراری csv'],
  ['data.transform', '🧑‍💻 تبدیل داده', 'مرتب‌سازی فیلتر ستون tsv جداکننده'],
  ['data.json_tools', '🗂 ابزار JSON', 'اسکیما schema اعتبارسنجی مقایسه'],
  ['business.documents', '🧾 فاکتور و سند کسب‌وکار', 'فاکتور رسید پیش‌فاکتور صورتحساب invoice /invoice'],
  ['security.text_redact', '🛡 پنهان‌کردن اطلاعات حساس', 'سانسور ایمیل کارت شماره'],
  ['qr.wifi_vcard', '📶 QR وای‌فای و کارت تماس', 'wifi vcard وای فای تماس'],
  ['barcode.generate', '🏷 ساخت بارکد', 'barcode ean upc code128 /barcode'],
  ['image.contact_sheet', '🖼 برگه تماس عکس‌ها', 'contact sheet شبکه عکس'],
  ['code.to_image', '🧑‍💻 عکس کد', 'code screenshot کد به عکس'],
  ['image.redact', '⬛ پنهان‌کردن ناحیه عکس', 'بلور سانسور صورت پلاک redact'],
  ['image.watermark_remove', '🧼 حذف واترمارک عکس', 'پاک کردن لوگو'],
  ['image.sprite_sheet', '🧩 برگه اسپرایت', 'sprite آیکون css'],
  ['pdf.sign', '✍️ امضای PDF', 'امضا signature'],
  ['pdf.watermark_remove', '🧼 حذف واترمارک PDF', 'پاک کردن مهر'],
  ['pdf.extract_images', '🖼 استخراج عکس‌های PDF', 'عکس داخل پی‌دی‌اف'],
  ['pdf.presentation', '🎞 ارائه PDF', 'اسلاید presentation'],
  ['design.font_inspect', '🔤 بررسی فونت', 'فونت ttf otf نمونه'],
  ['design.noise_texture', '🎞 بافت نویز', 'noise تکسچر'],
  ['design.pattern_image', '🎨 ساخت الگو', 'pattern پترن خال راه‌راه'], 
  ...INSTANT_CATALOG,
];
const GROUP_LABEL = {
  image: '📷 عکس', pdf: '📄 PDF', video: '🎬 ویدیو', audio: '🎵 صدا',
  file: '📦 فایل', data: '🧑‍💻 داده', business: '🧾 کسب‌وکار',
  design: '🎨 طراحی', social: '📱 شبکه اجتماعی', security: '🛡 امنیت و حریم',
  qr: '🏷 بارکد و QR', barcode: '🏷 بارکد و QR', code: '🧑‍💻 توسعه‌دهنده',
  text: '📝 متن', dev: '🧑‍💻 توسعه‌دهنده', calc: '🧮 ماشین‌حساب',
  finance: '💰 مالی و کسب‌وکار', date: '📅 تاریخ و زمان', random: '🎲 شانسی',
  gif: '🎬 ویدیو',
};
export function searchGroup(toolId) {
  const instant = INSTANT_BY_ID[toolId];
  if (instant) {
    const group = INSTANT_GROUPS.find(([id]) => id === instant.group);
    if (group) return group[1];
  }
  return GROUP_LABEL[String(toolId).split('.')[0]] || '🧰 ابزارها';
}
export function searchTools(query) {
  const q = String(query || '').trim().toLowerCase()
    .replace(/ي/g, 'ی').replace(/ك/g, 'ک');
  if (!q) return [];
  const seen = new Set();
  return SEARCH_CATALOG.filter(([id, title, aliases]) => {
    if (seen.has(id)) return false;
    const hit = id.toLowerCase().includes(q) || title.toLowerCase().includes(q)
      || String(aliases || '').toLowerCase().includes(q);
    if (hit) seen.add(id);
    return hit;
  }).slice(0, 12)
    .map(([id, title, aliases]) => [id, title, aliases, searchGroup(id), Boolean(INSTANT_BY_ID[id])]);
}
