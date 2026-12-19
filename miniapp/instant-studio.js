'use strict';
/* Anjamino Instant Studio — the bot's 229 instant engines (tgcloud/lib/instant.js)
   ported to the Mini App: export keywords stripped, wrapped in an IIFE.
   Everything runs on-device; nothing leaves the phone unless the user taps
   send-to-chat. Regenerate by re-stripping tgcloud/lib/instant.js and
   re-appending the mapping/UI section below the instant engines.
   Exposes window.InstantStudio = { render(tool, body, lang, ctx),
   ids:Set(catalogIds), map:CATALOG_TO_INSTANT, instantIds:[...] }. */
(function () {
// Anjamino Wave 1 — instant engines (pure JS, Serverless-safe: no npm, no btoa/atob).
// Every tool: { id, title (Persian), group, aliases, usage, needsArgs, run(input, args) }.
// input = stored text (panel buttons), args = command/awaited text. Result: plain string.

// ---------- Persian / number infrastructure ----------
const faDigits = (v) => String(v).replace(/[0-9]/g, (d) => '۰۱۲۳۴۵۶۷۸۹'[d]);
const toLatinDigits = (v) => String(v ?? '')
  .replace(/[۰-۹]/g, (d) => '۰۱۲۳۴۵۶۷۸۹'.indexOf(d))
  .replace(/[٠-٩]/g, (d) => '٠١٢٣٤٥٦٧٨٩'.indexOf(d));
const normalizeFa = (v) => String(v ?? '')
  .replace(/ي/g, 'ی').replace(/ك/g, 'ک').replace(/ة/g, 'ه')
  .replace(/[ً-ٰٟ]/g, ''); // keep ZWNJ (U+200C) untouched
function parseNum(v) {
  if (typeof v === 'number') return v;
  const s = toLatinDigits(v).replace(/[٬,\s_]/g, '').replace('٫', '.')
    .replace(/تومان|ریال|٪|%/g, '');
  const n = Number(s);
  if (!Number.isFinite(n)) throw new Error('عدد رو درست بنویس رفیق؛ مثلاً: ۱۲۵۰۰');
  return n;
}
const nums = (args) => String(args || '').trim().split(/[\s,،;|]+/).filter(Boolean).map(parseNum);
function fmtNum(n, digits = 6) {
  if (!Number.isFinite(n)) throw new Error('نتیجه عددی نشد رفیق.');
  const r = Math.abs(n) >= 1e15 || (Math.abs(n) < 1e-9 && n !== 0)
    ? n.toExponential(6)
    : String(Math.round(n * 10 ** digits) / 10 ** digits);
  const [int, frac] = r.split('.');
  const grouped = int.replace(/\B(?=(\d{3})+(?!\d))/g, '٬');
  return faDigits(frac ? `${grouped}٫${frac}` : grouped).replace('-', '−');
}
const fmtMoney = (n, unit = 'تومان') => `${fmtNum(Math.round(n), 0)} ${unit}`;
const rialToToman = (r) => r / 10;
const tomanToRial = (t) => t * 10;

const ONES = ['', 'یک', 'دو', 'سه', 'چهار', 'پنج', 'شش', 'هفت', 'هشت', 'نه'];
const TEENS = ['ده', 'یازده', 'دوازده', 'سیزده', 'چهارده', 'پانزده', 'شانزده', 'هفده', 'هیجده', 'نوزده'];
const TENS = ['', '', 'بیست', 'سی', 'چهل', 'پنجاه', 'شصت', 'هفتاد', 'هشتاد', 'نود'];
const HUNDREDS = ['', 'یکصد', 'دویست', 'سیصد', 'چهارصد', 'پانصد', 'ششصد', 'هفتصد', 'هشتصد', 'نهصد'];
const SCALES = ['', 'هزار', 'میلیون', 'میلیارد', 'هزار میلیارد', 'میلیون میلیارد'];
function threeWords(n) {
  const parts = [];
  const h = Math.floor(n / 100), rest = n % 100;
  if (h) parts.push(HUNDREDS[h]);
  if (rest >= 10 && rest < 20) parts.push(TEENS[rest - 10]);
  else {
    if (Math.floor(rest / 10)) parts.push(TENS[Math.floor(rest / 10)]);
    if (rest % 10) parts.push(ONES[rest % 10]);
  }
  return parts.join(' و ');
}
function numberToWordsFa(value) {
  let n = Math.trunc(parseNum(value));
  if (n === 0) return 'صفر';
  const sign = n < 0 ? 'منفی ' : '';
  n = Math.abs(n);
  const groups = [];
  let scale = 0;
  while (n > 0) {
    const g = n % 1000;
    if (g) groups.unshift(threeWords(g) + (SCALES[scale] ? ` ${SCALES[scale]}` : ''));
    n = Math.floor(n / 1000); scale++;
    if (scale >= SCALES.length && n > 0) throw new Error('عدد خیلی بزرگه رفیق.');
  }
  return sign + groups.join(' و ');
}

// ---------- Jalali calendar (jalaali algorithm) ----------
const JBREAKS = [-61, 9, 38, 199, 426, 686, 756, 818, 1111, 1181, 1210, 1635, 2060, 2097, 2192, 2262, 2324, 2394, 2456, 3178];
const jdiv = (a, b) => Math.trunc(a / b);
const jmod = (a, b) => a - jdiv(a, b) * b;
function jalCal(jy) {
  const bl = JBREAKS.length, gy = jy + 621;
  let leapJ = -14, jp = JBREAKS[0], jump = 0;
  for (let i = 1; i < bl; i++) {
    const jm = JBREAKS[i]; jump = jm - jp;
    if (jy < jm) break;
    leapJ += jdiv(jump, 33) * 8 + jdiv(jmod(jump, 33), 4);
    jp = jm;
  }
  let n = jy - jp;
  leapJ += jdiv(n, 33) * 8 + jdiv(jmod(n, 33) + 3, 4);
  if (jmod(jump, 33) === 4 && jump - n === 4) leapJ += 1;
  const leapG = jdiv(gy, 4) - jdiv((jdiv(gy, 100) + 1) * 3, 4) - 150;
  const march = 20 + leapJ - leapG;
  if (jump - n < 6) n = n - jump + jdiv(jump + 4, 33) * 33;
  let leap = jmod(jmod(n + 1, 33) - 1, 4);
  if (leap === -1) leap = 4;
  return { leap, gy, march };
}
const g2d = (gy, gm, gd) => {
  let d = jdiv((gy + jdiv(gm - 8, 6) + 100100) * 1461, 4)
    + jdiv(153 * jmod(gm + 9, 12) + 2, 5) + gd - 34840408;
  d = d - jdiv(jdiv(gy + 100100 + jdiv(gm - 8, 6), 100) * 3, 4) + 752;
  return d;
};
const d2g = (jdn) => {
  let j = 4 * jdn + 139361631;
  j += jdiv(jdiv(4 * jdn + 183187720, 146097) * 3, 4) * 4 - 3908;
  const i = jdiv(jmod(j, 1461), 4) * 5 + 308;
  const gd = jdiv(jmod(i, 153), 5) + 1;
  const gm = jmod(jdiv(i, 153), 12) + 1;
  const gy = jdiv(j, 1461) - 100100 + jdiv(8 - gm, 6);
  return { gy, gm, gd };
};
const j2d = (jy, jm, jd) => {
  const r = jalCal(jy);
  return g2d(r.gy, 3, r.march) + (jm - 1) * 31 - jdiv(jm, 7) * (jm - 7) + jd - 1;
};
const d2j = (jdn) => {
  const gy = d2g(jdn).gy;
  let jy = gy - 621;
  const r = jalCal(jy);
  const jdn1f = g2d(gy, 3, r.march);
  let k = jdn - jdn1f;
  if (k >= 0) {
    if (k <= 185) return { jy, jm: 1 + jdiv(k, 31), jd: jmod(k, 31) + 1 };
    k -= 186;
  } else {
    jy -= 1; k += 179;
    if (r.leap === 1) k += 1;
  }
  return { jy, jm: 7 + jdiv(k, 30), jd: jmod(k, 30) + 1 };
};
const gregorianToJalali = (gy, gm, gd) => d2j(g2d(gy, gm, gd));
const jalaliToGregorian = (jy, jm, jd) => d2g(j2d(jy, jm, jd));
const isLeapJalali = (jy) => jalCal(jy).leap === 0;
const JALALI_MONTHS = ['فروردین', 'اردیبهشت', 'خرداد', 'تیر', 'مرداد', 'شهریور', 'مهر', 'آبان', 'آذر', 'دی', 'بهمن', 'اسفند'];
function parseJalali(s) {
  const p = toLatinDigits(s).trim().split(/[/\-.\s]+/).map(Number);
  if (p.length !== 3 || p.some((x) => !Number.isInteger(x))) throw new Error('تاریخ شمسی رو این‌جوری بنویس: ۱۴۰۳/۰۱/۰۱');
  const [jy, jm, jd] = p;
  const maxDay = jm <= 6 ? 31 : jm <= 11 ? 30 : (isLeapJalali(jy) ? 30 : 29);
  if (jm < 1 || jm > 12 || jd < 1 || jd > maxDay) throw new Error('این تاریخ شمسی معتبر نیست رفیق.');
  return { jy, jm, jd };
}
const fmtJalali = ({ jy, jm, jd }) => `${faDigits(jd)} ${JALALI_MONTHS[jm - 1]} ${faDigits(jy)}`;
function todayJalali() {
  const now = new Date(Date.now() + 3.5 * 3600 * 1000); // Asia/Tehran
  return gregorianToJalali(now.getUTCFullYear(), now.getUTCMonth() + 1, now.getUTCDate());
}

// ---------- Text engines ----------
const lines = (t) => String(t ?? '').split(/\r?\n/);
const wordList = (t) => String(t ?? '').match(/[\p{L}\p{N}]+/gu) || [];
const uniqJoin = (arr, empty) => [...new Set(arr)].join('\n') || empty;

function analyzeText(text) {
  const t = String(text ?? '');
  const words = (t.match(/\S+/g) || []).length;
  const chars = [...t].length;
  const noSpace = [...t.replace(/\s/g, '')].length;
  const sentences = (t.match(/[^.!؟?…]+[.!؟?…]+/g) || []).length || (t.trim() ? 1 : 0);
  const paragraphs = t.split(/\n\s*\n/).filter((p) => p.trim()).length;
  const lineCount = t ? lines(t).length : 0;
  const minutes = words / 180;
  const read = !words ? `${fmtNum(0, 0)} ثانیه` : minutes < 1 ? `${fmtNum(Math.max(1, Math.round(minutes * 60)), 0)} ثانیه` : `${fmtNum(minutes, 1)} دقیقه`;
  return [
    `کلمه‌ها: ${fmtNum(words, 0)}`,
    `نویسه‌ها: ${fmtNum(chars, 0)} (بدون فاصله: ${fmtNum(noSpace, 0)})`,
    `جمله‌ها: ${fmtNum(sentences, 0)}`,
    `پاراگراف‌ها: ${fmtNum(paragraphs, 0)}`,
    `خط‌ها: ${fmtNum(lineCount, 0)}`,
    `زمان خواندن: ${read}`,
  ].join('\n');
}

const caseWords = (t) => String(t ?? '')
  .replace(/([a-z0-9])([A-Z])/g, '$1 $2')
  .split(/[^A-Za-z0-9]+/).filter(Boolean);
const cap = (w) => w.charAt(0).toUpperCase() + w.slice(1).toLowerCase();
const CASES = {
  upper: (t) => String(t).toUpperCase(),
  lower: (t) => String(t).toLowerCase(),
  title: (t) => String(t).toLowerCase().replace(/(^|\s)(\S)/g, (_, s, c) => s + c.toUpperCase()),
  sentence: (t) => String(t).toLowerCase().replace(/(^\s*\S|[.!؟]\s+\S)/g, (c) => c.toUpperCase()),
  camel: (t) => { const w = caseWords(t); return w.length ? w[0].toLowerCase() + w.slice(1).map(cap).join('') : ''; },
  pascal: (t) => caseWords(t).map(cap).join(''),
  snake: (t) => caseWords(t).map((w) => w.toLowerCase()).join('_'),
  kebab: (t) => caseWords(t).map((w) => w.toLowerCase()).join('-'),
  constant: (t) => caseWords(t).map((w) => w.toUpperCase()).join('_'),
  dot: (t) => caseWords(t).map((w) => w.toLowerCase()).join('.'),
  path: (t) => caseWords(t).map((w) => w.toLowerCase()).join('/'),
};

// Fancy unicode styles (Latin letters/digits; other chars pass through)
function mapRange(text, upper, lower, digit) {
  return [...String(text)].map((c) => {
    if (c >= 'A' && c <= 'Z' && upper) return String.fromCodePoint(upper + c.charCodeAt(0) - 65);
    if (c >= 'a' && c <= 'z' && lower) return String.fromCodePoint(lower + c.charCodeAt(0) - 97);
    if (c >= '0' && c <= '9' && digit) return String.fromCodePoint(digit + c.charCodeAt(0) - 48);
    return c;
  }).join('');
}
const SMALL_CAPS = { a: 'ᴀ', b: 'ʙ', c: 'ᴄ', d: 'ᴅ', e: 'ᴇ', f: 'ꜰ', g: 'ɢ', h: 'ʜ', i: 'ɪ', j: 'ᴊ', k: 'ᴋ', l: 'ʟ', m: 'ᴍ', n: 'ɴ', o: 'ᴏ', p: 'ᴘ', q: 'ǫ', r: 'ʀ', s: 'ꜱ', t: 'ᴛ', u: 'ᴜ', v: 'ᴠ', w: 'ᴡ', x: 'x', y: 'ʏ', z: 'ᴢ' };
const UPSIDE = { a: 'ɐ', b: 'q', c: 'ɔ', d: 'p', e: 'ǝ', f: 'ɟ', g: 'ƃ', h: 'ɥ', i: 'ı', j: 'ɾ', k: 'ʞ', l: 'l', m: 'ɯ', n: 'u', o: 'o', p: 'd', q: 'b', r: 'ɹ', s: 's', t: 'ʇ', u: 'n', v: 'ʌ', w: 'ʍ', x: 'x', y: 'ʎ', z: 'z', A: '∀', B: '𐐒', C: 'Ɔ', D: 'ᗡ', E: 'Ǝ', F: 'Ⅎ', G: 'פ', H: 'H', I: 'I', J: 'ſ', K: 'ʞ', L: '˥', M: 'W', N: 'N', O: 'O', P: 'Ԁ', Q: 'Ό', R: 'ᴚ', S: 'S', T: '⊥', U: '∩', V: 'Λ', W: 'M', X: 'X', Y: '⅄', Z: 'Z', '0': '0', '1': 'Ɩ', '2': 'ᄅ', '3': 'Ɛ', '4': 'h', '5': 'ϛ', '6': '9', '7': 'L', '8': '8', '9': '6', '.': '˙', ',': "'", '?': '¿', '!': '¡' };
const FANCY = {
  bold: (t) => mapRange(t, 0x1D400, 0x1D41A, 0x1D7CE),
  italic: (t) => mapRange(t, 0x1D434, 0x1D44E, null).replace('ℎ', 'h'),
  bubble: (t) => [...String(t)].map((c) => {
    if (/[A-Za-z]/.test(c)) return String.fromCodePoint(0x24B6 + c.toUpperCase().charCodeAt(0) - 65);
    if (c >= '1' && c <= '9') return String.fromCodePoint(0x2460 + c.charCodeAt(0) - 49);
    if (c === '0') return '⓪';
    return c;
  }).join(''),
  smallcaps: (t) => [...String(t).toLowerCase()].map((c) => SMALL_CAPS[c] || c).join(''),
  strike: (t) => [...String(t)].map((c) => c + '̶').join(''),
  upside: (t) => [...String(t)].reverse().map((c) => UPSIDE[c] || c).join(''),
};
function fancyToPlain(text) {
  return String(text).normalize('NFKD')
    .replace(/[̶-̸]/g, '')
    .replace(/[ᴀʙᴄᴅᴇꜰɢʜɪᴊᴋʟᴍɴᴏᴘǫʀꜱᴛᴜᴠᴡʏᴢ]/g, (c) => Object.keys(SMALL_CAPS).find((k) => SMALL_CAPS[k] === c) || c);
}

const LOREM_FA = 'لورم ایپسوم متن ساختگی با تولید سادگی نامفهوم از صنعت چاپ است و با استفاده از طراحان گرافیک است. چاپگرها و متون بلکه روزنامه و مجله در ستون و سطرآنچنان که لازم است و برای شرایط فعلی تکنولوژی مورد نیاز و کاربردهای متنوع با هدف بهبود ابزارهای کاربردی می‌باشد.';
const LOREM_EN = 'Lorem ipsum dolor sit amet, consectetur adipiscing elit, sed do eiusmod tempor incididunt ut labore et dolore magna aliqua. Ut enim ad minim veniam, quis nostrud exercitation ullamco laboris nisi ut aliquip ex ea commodo consequat.';

function diffLines(a, b) {
  const A = lines(a), B = lines(b);
  const m = A.length, n = B.length;
  if (m * n > 400000) throw new Error('متن‌ها خیلی بزرگن رفیق؛ کوتاه‌ترشون کن.');
  const dp = Array.from({ length: m + 1 }, () => new Uint32Array(n + 1));
  for (let i = m - 1; i >= 0; i--) for (let j = n - 1; j >= 0; j--)
    dp[i][j] = A[i] === B[j] ? dp[i + 1][j + 1] + 1 : Math.max(dp[i + 1][j], dp[i][j + 1]);
  const out = [];
  let i = 0, j = 0;
  while (i < m && j < n) {
    if (A[i] === B[j]) { out.push(`  ${A[i]}`); i++; j++; }
    else if (dp[i + 1][j] >= dp[i][j + 1]) out.push(`− ${A[i++]}`);
    else out.push(`+ ${B[j++]}`);
  }
  while (i < m) out.push(`− ${A[i++]}`);
  while (j < n) out.push(`+ ${B[j++]}`);
  return out.join('\n');
}

// ---------- Developer engines ----------
const utf8 = (s) => new TextEncoder().encode(String(s));
const fromUtf8 = (b) => new TextDecoder().decode(new Uint8Array(b));

const SHA256_K = [0x428a2f98, 0x71374491, 0xb5c0fbcf, 0xe9b5dba5, 0x3956c25b, 0x59f111f1, 0x923f82a4, 0xab1c5ed5, 0xd807aa98, 0x12835b01, 0x243185be, 0x550c7dc3, 0x72be5d74, 0x80deb1fe, 0x9bdc06a7, 0xc19bf174, 0xe49b69c1, 0xefbe4786, 0x0fc19dc6, 0x240ca1cc, 0x2de92c6f, 0x4a7484aa, 0x5cb0a9dc, 0x76f988da, 0x983e5152, 0xa831c66d, 0xb00327c8, 0xbf597fc7, 0xc6e00bf3, 0xd5a79147, 0x06ca6351, 0x14292967, 0x27b70a85, 0x2e1b2138, 0x4d2c6dfc, 0x53380d13, 0x650a7354, 0x766a0abb, 0x81c2c92e, 0x92722c85, 0xa2bfe8a1, 0xa81a664b, 0xc24b8b70, 0xc76c51a3, 0xd192e819, 0xd6990624, 0xf40e3585, 0x106aa070, 0x19a4c116, 0x1e376c08, 0x2748774c, 0x34b0bcb5, 0x391c0cb3, 0x4ed8aa4a, 0x5b9cca4f, 0x682e6ff3, 0x748f82ee, 0x78a5636f, 0x84c87814, 0x8cc70208, 0x90befffa, 0xa4506ceb, 0xbef9a3f7, 0xc67178f2];
function sha256Hex(text) {
  const bytes = [...utf8(text)];
  const bitLen = bytes.length * 8;
  bytes.push(0x80);
  while (bytes.length % 64 !== 56) bytes.push(0);
  for (let i = 7; i >= 0; i--) bytes.push(Math.floor(bitLen / 2 ** (8 * i)) & 0xff);
  let h = [0x6a09e667, 0xbb67ae85, 0x3c6ef372, 0xa54ff53a, 0x510e527f, 0x9b05688c, 0x1f83d9ab, 0x5be0cd19];
  const rotr = (x, n) => (x >>> n) | (x << (32 - n));
  const w = new Array(64);
  for (let block = 0; block < bytes.length; block += 64) {
    for (let t = 0; t < 16; t++) {
      const o = block + t * 4;
      w[t] = (bytes[o] << 24) | (bytes[o + 1] << 16) | (bytes[o + 2] << 8) | bytes[o + 3];
    }
    for (let t = 16; t < 64; t++) {
      const s0 = rotr(w[t - 15], 7) ^ rotr(w[t - 15], 18) ^ (w[t - 15] >>> 3);
      const s1 = rotr(w[t - 2], 17) ^ rotr(w[t - 2], 19) ^ (w[t - 2] >>> 10);
      w[t] = (w[t - 16] + s0 + w[t - 7] + s1) | 0;
    }
    let [a, b, c, d, e, f, g, hh] = h;
    for (let t = 0; t < 64; t++) {
      const S1 = rotr(e, 6) ^ rotr(e, 11) ^ rotr(e, 25);
      const ch = (e & f) ^ (~e & g);
      const t1 = (hh + S1 + ch + SHA256_K[t] + w[t]) | 0;
      const S0 = rotr(a, 2) ^ rotr(a, 13) ^ rotr(a, 22);
      const maj = (a & b) ^ (a & c) ^ (b & c);
      const t2 = (S0 + maj) | 0;
      hh = g; g = f; f = e; e = (d + t1) | 0; d = c; c = b; b = a; a = (t1 + t2) | 0;
    }
    h = h.map((v, i) => (v + [a, b, c, d, e, f, g, hh][i]) | 0);
  }
  return h.map((v) => (v >>> 0).toString(16).padStart(8, '0')).join('');
}

const B32 = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ234567';
function base32Encode(text) {
  let bits = 0, val = 0, out = '';
  for (const b of utf8(text)) {
    val = (val << 8) | b; bits += 8;
    while (bits >= 5) { out += B32[(val >>> (bits - 5)) & 31]; bits -= 5; }
  }
  if (bits > 0) out += B32[(val << (5 - bits)) & 31];
  while (out.length % 8) out += '=';
  return out;
}
function base32Decode(text) {
  const clean = String(text).toUpperCase().replace(/[\s=]/g, '');
  let bits = 0, val = 0; const bytes = [];
  for (const c of clean) {
    const i = B32.indexOf(c);
    if (i < 0) throw new Error('Base32 معتبر نیست رفیق.');
    val = (val << 5) | i; bits += 5;
    if (bits >= 8) { bytes.push((val >>> (bits - 8)) & 0xff); bits -= 8; }
  }
  return fromUtf8(bytes);
}

const MORSE = { A: '.-', B: '-...', C: '-.-.', D: '-..', E: '.', F: '..-.', G: '--.', H: '....', I: '..', J: '.---', K: '-.-', L: '.-..', M: '--', N: '-.', O: '---', P: '.--.', Q: '--.-', R: '.-.', S: '...', T: '-', U: '..-', V: '...-', W: '.--', X: '-..-', Y: '-.--', Z: '--..', 0: '-----', 1: '.----', 2: '..---', 3: '...--', 4: '....-', 5: '.....', 6: '-....', 7: '--...', 8: '---..', 9: '----.', '.': '.-.-.-', ',': '--..--', '?': '..--..', '!': '-.-.--', '/': '-..-.', '-': '-....-' };
const MORSE_REV = Object.fromEntries(Object.entries(MORSE).map(([k, v]) => [v, k]));
const morseEncode = (t) => String(t).toUpperCase().split(/\s+/).filter(Boolean)
  .map((word) => [...word].map((c) => MORSE[c] || '').filter(Boolean).join(' ')).join(' / ');
const morseDecode = (t) => String(t).trim().split(/\s*\/\s*/)
  .map((word) => word.split(/\s+/).filter(Boolean).map((code) => MORSE_REV[code] || '�').join('')).join(' ');

const htmlEntitiesEncode = (t) => [...String(t)].map((c) => {
  const named = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' };
  return named[c] || (c.codePointAt(0) > 127 ? `&#${c.codePointAt(0)};` : c);
}).join('');
const htmlEntitiesDecode = (t) => String(t)
  .replace(/&#x([0-9a-fA-F]+);/g, (_, h) => String.fromCodePoint(parseInt(h, 16)))
  .replace(/&#(\d+);/g, (_, d) => String.fromCodePoint(Number(d)))
  .replace(/&quot;/g, '"').replace(/&#39;|&apos;/g, "'")
  .replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&amp;/g, '&');

function parseJsonSafe(text) {
  if (String(text).length > 200000) throw new Error('JSON خیلی بزرگه رفیق.');
  try { return JSON.parse(text); } catch { throw new Error('JSON معتبر نیست رفیق؛ کاماها و کوتیشن‌ها رو بررسی کن.'); }
}
function sortKeysDeep(v) {
  if (Array.isArray(v)) return v.map(sortKeysDeep);
  if (v && typeof v === 'object') {
    return Object.fromEntries(Object.keys(v).sort().map((k) => [k, sortKeysDeep(v[k])]));
  }
  return v;
}
function flattenJson(v, prefix = '', out = {}) {
  if (v && typeof v === 'object' && Object.keys(v).length) {
    for (const [k, val] of Object.entries(v)) flattenJson(val, prefix ? `${prefix}.${k}` : k, out);
  } else out[prefix] = v;
  return out;
}
function unflattenJson(flat) {
  const root = {};
  for (const [path, val] of Object.entries(flat)) {
    const parts = path.split('.');
    let cur = root;
    parts.forEach((p, i) => {
      if (i === parts.length - 1) cur[p] = val;
      else { cur[p] = cur[p] ?? (/^\d+$/.test(parts[i + 1]) ? [] : {}); cur = cur[p]; }
    });
  }
  return root;
}
function jsonPathGet(v, path) {
  const parts = String(path).replace(/^\$\.?/, '').replace(/\[(\d+)\]/g, '.$1').split('.').filter(Boolean);
  let cur = v;
  for (const p of parts) {
    if (cur == null || typeof cur !== 'object' || !(p in cur)) throw new Error('این مسیر توی JSON پیدا نشد رفیق.');
    cur = cur[p];
  }
  return cur;
}

function cronExplain(expr) {
  const p = String(expr).trim().split(/\s+/);
  if (p.length !== 5) throw new Error('کرون باید ۵ بخش داشته باشه: دقیقه ساعت روز ماه روزهفته');
  const [min, hour, dom, mon, dow] = p;
  const DOW = ['یکشنبه', 'دوشنبه', 'سه‌شنبه', 'چهارشنبه', 'پنجشنبه', 'جمعه', 'شنبه'];
  const part = (v, label, names) => {
    if (v === '*') return `هر ${label}`;
    if (v.startsWith('*/')) return `هر ${fmtNum(parseNum(v.slice(2)), 0)} ${label}`;
    return v.split(',').map((x) => names ? names[Number(x) % 7] : fmtNum(parseNum(x), 0)).join('، ');
  };
  const time = min !== '*' && hour !== '*' && !min.includes('/') && !hour.includes('/')
    ? `ساعت ${faDigits(String(parseNum(hour)).padStart(2, '0'))}:${faDigits(String(parseNum(min)).padStart(2, '0'))}`
    : `دقیقه: ${part(min, 'دقیقه')} · ساعت: ${part(hour, 'ساعت')}`;
  return [time,
    dom !== '*' ? `روز ماه: ${part(dom, 'روز')}` : null,
    mon !== '*' ? `ماه: ${part(mon, 'ماه')}` : null,
    dow !== '*' ? `روز هفته: ${part(dow, 'روز هفته', DOW)}` : 'هر روز',
  ].filter(Boolean).join('\n');
}

const ipToInt = (ip) => {
  const p = String(ip).trim().split('.').map(Number);
  if (p.length !== 4 || p.some((x) => !Number.isInteger(x) || x < 0 || x > 255)) throw new Error('IP معتبر نیست رفیق؛ مثلاً: 192.168.1.1');
  return ((p[0] << 24) | (p[1] << 16) | (p[2] << 8) | p[3]) >>> 0;
};
const intToIp = (n) => [24, 16, 8, 0].map((s) => (n >>> s) & 0xff).join('.');
function subnetInfo(cidr) {
  const [ip, prefixRaw] = String(cidr).trim().split('/');
  const prefix = Number(prefixRaw);
  if (!Number.isInteger(prefix) || prefix < 0 || prefix > 32) throw new Error('CIDR رو این‌جوری بنویس: 192.168.1.0/24');
  const addr = ipToInt(ip);
  const mask = prefix === 0 ? 0 : (0xffffffff << (32 - prefix)) >>> 0;
  const network = (addr & mask) >>> 0;
  const broadcast = (network | (~mask >>> 0)) >>> 0;
  const total = 2 ** (32 - prefix);
  const usable = prefix >= 31 ? total : total - 2;
  return [
    `شبکه: ${intToIp(network)}/${prefix}`,
    `ماسک: ${intToIp(mask)}`,
    `برادکست: ${intToIp(broadcast)}`,
    `بازه: ${intToIp(prefix >= 31 ? network : network + 1)} تا ${intToIp(prefix >= 31 ? broadcast : broadcast - 1)}`,
    `آدرس قابل استفاده: ${fmtNum(usable, 0)}`,
  ].join('\n');
}

function chmodInfo(input) {
  const s = String(input).trim();
  let mode;
  if (/^[0-7]{3,4}$/.test(s)) mode = parseInt(s.slice(-3), 8);
  else if (/^[rwx-]{9}$/.test(s)) {
    mode = 0;
    [...s].forEach((c, i) => { if (c !== '-') mode |= 1 << (8 - i); });
  } else throw new Error('مثلاً بنویس: 755 یا rwxr-xr-x');
  const sym = [0o400, 0o200, 0o100, 0o040, 0o020, 0o010, 0o004, 0o002, 0o001]
    .map((bit, i) => (mode & bit ? 'rwxrwxrwx'[i] : '-')).join('');
  const who = (bits, label) => `${label}: ${['خواندن', 'نوشتن', 'اجرا'].filter((_, i) => bits & (4 >> i)).join('، ') || 'هیچی'}`;
  return [`عددی: ${mode.toString(8).padStart(3, '0')}`, `نمادی: ${sym}`,
    who((mode >> 6) & 7, 'مالک'), who((mode >> 3) & 7, 'گروه'), who(mode & 7, 'بقیه')].join('\n');
}

function semverInfo(input) {
  const parts = String(input).trim().split(/\s+/).filter(Boolean);
  const parse = (v) => {
    const m = v.replace(/^v/, '').match(/^(\d+)\.(\d+)\.(\d+)(?:-([\w.-]+))?(?:\+([\w.-]+))?$/);
    if (!m) throw new Error('نسخه رو این‌جوری بنویس: 1.2.3');
    return { major: +m[1], minor: +m[2], patch: +m[3], pre: m[4] || null, build: m[5] || null, raw: v };
  };
  const cmp = (a, b) => {
    for (const k of ['major', 'minor', 'patch']) if (a[k] !== b[k]) return a[k] - b[k];
    if (!a.pre && b.pre) return 1;
    if (a.pre && !b.pre) return -1;
    return String(a.pre || '').localeCompare(String(b.pre || ''));
  };
  const list = parts.map(parse);
  const linesOut = list.map((v) => `${v.raw} ← اصلی ${fmtNum(v.major, 0)} · فرعی ${fmtNum(v.minor, 0)} · وصله ${fmtNum(v.patch, 0)}${v.pre ? ` · پیش‌نسخه ${v.pre}` : ''}`);
  if (list.length === 2) {
    const c = cmp(list[0], list[1]);
    linesOut.push(c === 0 ? 'برابرن.' : `${c > 0 ? list[0].raw : list[1].raw} بزرگ‌تره.`);
  }
  return linesOut.join('\n');
}

function regexTest(args) {
  const m = String(args).match(/^\/([\s\S]*)\/([gimsuy]*)\s+([\s\S]+)$/);
  if (!m) throw new Error('این‌جوری بنویس: /الگو/flags متن');
  const [, pattern, flags, text] = m;
  if (pattern.length > 500 || text.length > 20000) throw new Error('الگو یا متن خیلی بزرگه رفیق.');
  if (/\([^)]*[+*][^)]*\)[+*]/.test(pattern)) throw new Error('این الگو خطر کندی شدید داره رفیق؛ ساده‌ترش کن.');
  let re;
  try { re = new RegExp(pattern, flags.includes('g') ? flags : flags + 'g'); }
  catch { throw new Error('الگوی regex معتبر نیست رفیق.'); }
  const found = [...text.matchAll(re)].slice(0, 50);
  if (!found.length) return 'مطابقتی پیدا نشد.';
  return `${fmtNum(found.length, 0)} مطابقت:\n` + found.map((x) => `· ${x[0]}`).join('\n');
}

// ---------- Calculators / design ----------
const UNITS = {
  length: { label: 'طول', base: 'متر', units: { mm: ['میلی‌متر', 0.001], cm: ['سانتی‌متر', 0.01], m: ['متر', 1], km: ['کیلومتر', 1000], in: ['اینچ', 0.0254], ft: ['فوت', 0.3048], yd: ['یارد', 0.9144], mi: ['مایل', 1609.344] } },
  weight: { label: 'وزن', base: 'کیلوگرم', units: { mg: ['میلی‌گرم', 1e-6], g: ['گرم', 0.001], kg: ['کیلوگرم', 1], t: ['تن', 1000], oz: ['اونس', 0.028349523125], lb: ['پوند', 0.45359237] } },
  speed: { label: 'سرعت', base: 'متر بر ثانیه', units: { 'm/s': ['متر بر ثانیه', 1], 'km/h': ['کیلومتر بر ساعت', 1 / 3.6], mph: ['مایل بر ساعت', 0.44704], knot: ['گره دریایی', 0.514444] } },
  area: { label: 'مساحت', base: 'متر مربع', units: { 'cm2': ['سانتی‌متر مربع', 0.0001], 'm2': ['متر مربع', 1], ha: ['هکتار', 10000], 'km2': ['کیلومتر مربع', 1e6], 'ft2': ['فوت مربع', 0.09290304], acre: ['ایکر', 4046.8564224] } },
  volume: { label: 'حجم', base: 'لیتر', units: { ml: ['میلی‌لیتر', 0.001], l: ['لیتر', 1], 'm3': ['متر مکعب', 1000], gal: ['گالن', 3.785411784], cup: ['پیمانه', 0.2365882365] } },
  bytes: { label: 'حجم داده', base: 'بایت', units: { b: ['بایت', 1], kb: ['کیلوبایت', 1000], mb: ['مگابایت', 1e6], gb: ['گیگابایت', 1e9], tb: ['ترابایت', 1e12], kib: ['کیبی‌بایت', 1024], mib: ['میبی‌بایت', 1024 ** 2], gib: ['گیبی‌بایت', 1024 ** 3] } },
};
function convertUnit(kind, args) {
  const { units } = UNITS[kind];
  const parts = String(args).trim().split(/\s+/);
  const value = parseNum(parts[0]);
  const from = (parts[1] || '').toLowerCase();
  const to = (parts[3] || parts[2] || '').toLowerCase();
  if (!units[from] || !units[to]) {
    throw new Error(`واحدها: ${Object.keys(units).join('، ')}\nمثلاً: ${faDigits(10)} ${Object.keys(units)[2] || Object.keys(units)[0]} به ${Object.keys(units)[0]}`);
  }
  const result = value * units[from][1] / units[to][1];
  return `${fmtNum(value)} ${units[from][0]} = ${fmtNum(result)} ${units[to][0]}`;
}
function convertTemp(args) {
  const parts = String(args).trim().split(/\s+/);
  const value = parseNum(parts[0]);
  const from = (parts[1] || 'c').toLowerCase()[0];
  const to = (parts[3] || parts[2] || 'f').toLowerCase()[0];
  const names = { c: 'سانتی‌گراد', f: 'فارنهایت', k: 'کلوین' };
  if (!names[from] || !names[to]) throw new Error('مثلاً بنویس: ۱۰۰ c به f');
  const celsius = from === 'c' ? value : from === 'f' ? (value - 32) * 5 / 9 : value - 273.15;
  const result = to === 'c' ? celsius : to === 'f' ? celsius * 9 / 5 + 32 : celsius + 273.15;
  return `${fmtNum(value)} ${names[from]} = ${fmtNum(result)} ${names[to]}`;
}

function parseColor(input) {
  const s = toLatinDigits(input).trim().toLowerCase();
  let m = s.match(/^#?([0-9a-f]{3}|[0-9a-f]{6})$/);
  if (m) {
    let hex = m[1];
    if (hex.length === 3) hex = [...hex].map((c) => c + c).join('');
    return [0, 2, 4].map((i) => parseInt(hex.slice(i, i + 2), 16));
  }
  m = s.match(/^rgba?\(([^)]+)\)$/);
  if (m) {
    const p = m[1].split(/[\s,/]+/).filter(Boolean).slice(0, 3).map(Number);
    if (p.length === 3 && p.every((x) => x >= 0 && x <= 255)) return p;
  }
  m = s.match(/^hsla?\(([^)]+)\)$/);
  if (m) {
    const p = m[1].replace(/%/g, '').split(/[\s,/]+/).filter(Boolean).map(Number);
    if (p.length >= 3) {
      const [h, sat, lig] = [((p[0] % 360) + 360) % 360 / 360, p[1] / 100, p[2] / 100];
      const f = (n) => {
        const k = (n + h * 12) % 12;
        return Math.round(255 * (lig - sat * Math.min(lig, 1 - lig) * Math.max(-1, Math.min(k - 3, 9 - k, 1))));
      };
      return [f(0), f(8), f(4)];
    }
  }
  throw new Error('رنگ رو این‌جوری بنویس: #0B4F5C یا rgb(11,79,92)');
}
function colorInfo(input) {
  const [r, g, b] = parseColor(input);
  const hex = '#' + [r, g, b].map((x) => x.toString(16).padStart(2, '0')).join('').toUpperCase();
  const max = Math.max(r, g, b) / 255, min = Math.min(r, g, b) / 255;
  const l = (max + min) / 2;
  const d = max - min;
  const sat = d === 0 ? 0 : d / (1 - Math.abs(2 * l - 1));
  let h = 0;
  if (d !== 0) {
    const [rr, gg, bb] = [r / 255, g / 255, b / 255];
    if (max === rr) h = ((gg - bb) / d) % 6;
    else if (max === gg) h = (bb - rr) / d + 2;
    else h = (rr - gg) / d + 4;
    h = Math.round(h * 60 + 360) % 360;
  }
  return [`HEX: ${hex}`, `RGB: rgb(${r}, ${g}, ${b})`,
    `HSL: hsl(${h}, ${Math.round(sat * 100)}%, ${Math.round(l * 100)}%)`].join('\n');
}
const luminance = ([r, g, b]) => [r, g, b]
  .map((x) => { const c = x / 255; return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4; })
  .reduce((sum, c, i) => sum + c * [0.2126, 0.7152, 0.0722][i], 0);
function contrastInfo(args) {
  const parts = String(args).trim().split(/\s+/);
  if (parts.length < 2) throw new Error('دو رنگ بنویس؛ مثلاً: #0B4F5C #F7F0DF');
  const [l1, l2] = [luminance(parseColor(parts[0])), luminance(parseColor(parts[1]))];
  const ratio = (Math.max(l1, l2) + 0.05) / (Math.min(l1, l2) + 0.05);
  const verdict = ratio >= 7 ? 'عالیه (AAA)' : ratio >= 4.5 ? 'خوبه (AA)' : ratio >= 3 ? 'فقط برای متن بزرگ (AA Large)' : 'ضعیفه؛ خوانایی کمه';
  const row = (label, need) => `${ratio >= need ? '✓' : '✕'} ${label} (حداقل ${fmtNum(need, 1)} به ۱)`;
  return [`نسبت کنتراست: ${fmtNum(ratio, 2)} به ۱`, verdict,
    row('AA · متن معمولی', 4.5),
    row('AA · متن درشت (۱۸pt+ یا ۱۴pt بولد) / رابط کاربری', 3),
    row('AAA · متن معمولی', 7),
    row('AAA · متن درشت', 4.5)].join('\n');
}

const gcd = (a, b) => (b ? gcd(b, a % b) : Math.abs(a));
const isPrime = (n) => {
  if (n < 2) return false;
  for (let i = 2; i * i <= n; i++) if (n % i === 0) return false;
  return true;
};
function toRoman(n) {
  if (!Number.isInteger(n) || n < 1 || n > 3999) throw new Error('عدد رومی بین ۱ تا ۳۹۹۹ می‌شه رفیق.');
  const table = [[1000, 'M'], [900, 'CM'], [500, 'D'], [400, 'CD'], [100, 'C'], [90, 'XC'], [50, 'L'], [40, 'XL'], [10, 'X'], [9, 'IX'], [5, 'V'], [4, 'IV'], [1, 'I']];
  let out = '';
  for (const [v, s] of table) while (n >= v) { out += s; n -= v; }
  return out;
}
function fromRoman(s) {
  const vals = { I: 1, V: 5, X: 10, L: 50, C: 100, D: 500, M: 1000 };
  let total = 0;
  const up = String(s).trim().toUpperCase();
  if (!/^[IVXLCDM]+$/.test(up)) throw new Error('عدد رومی معتبر نیست رفیق.');
  for (let i = 0; i < up.length; i++) {
    const cur = vals[up[i]], next = vals[up[i + 1]] || 0;
    total += cur < next ? -cur : cur;
  }
  return total;
}
const randInt = (min, max) => {
  const buf = new Uint32Array(1);
  crypto.getRandomValues(buf);
  return min + (buf[0] % (max - min + 1));
};


// ---------- Waves 5-7 instant helpers ----------
const FA_FIRST = ['علی', 'سارا', 'محمد', 'زهرا', 'رضا', 'مریم', 'امیر', 'نگار', 'حسین', 'فاطمه'];
const FA_LAST = ['محمدی', 'رضایی', 'کریمی', 'حسینی', 'احمدی', 'موسوی', 'صادقی', 'نجفی'];
const FA_CITY = ['تهران', 'مشهد', 'اصفهان', 'شیراز', 'تبریز', 'کرج', 'قم', 'اهواز'];
function mockRows(count) {
  return Array.from({ length: count }, (_, k) => {
    const first = FA_FIRST[randInt(0, FA_FIRST.length - 1)];
    const last = FA_LAST[randInt(0, FA_LAST.length - 1)];
    return {
      id: k + 1, name: `${first} ${last}`, city: FA_CITY[randInt(0, FA_CITY.length - 1)],
      age: randInt(18, 65), phone: `09${String(randInt(100000000, 999999999))}`,
      email: `user${k + 1}@example.com`, amount_toman: randInt(10, 900) * 1000,
    };
  });
}
const GITIGNORE = {
  node: 'node_modules/\ndist/\n.env\n*.log\ncoverage/',
  python: '__pycache__/\n*.pyc\n.venv/\n.env\n.pytest_cache/\ndist/',
  react: 'node_modules/\nbuild/\ndist/\n.env*.local\ncoverage/',
  java: 'target/\n*.class\n.gradle/\nbuild/\n.idea/',
  go: 'bin/\n*.exe\nvendor/\n.env',
  rust: 'target/\nCargo.lock\n.env',
  vscode: '.vscode/\n*.code-workspace',
  macos: '.DS_Store\n._*',
  windows: 'Thumbs.db\ndesktop.ini',
};
const HTTP_STATUS = {
  200: 'OK — موفق', 201: 'Created — ساخته شد', 204: 'No Content — بدون محتوا',
  301: 'Moved Permanently — انتقال دائمی', 302: 'Found — انتقال موقت',
  304: 'Not Modified — تغییر نکرده', 400: 'Bad Request — درخواست اشتباه',
  401: 'Unauthorized — نیاز به ورود', 403: 'Forbidden — دسترسی ممنوع',
  404: 'Not Found — پیدا نشد', 405: 'Method Not Allowed — متد مجاز نیست',
  409: 'Conflict — تداخل', 410: 'Gone — حذف شده', 418: "I'm a teapot — قوری‌ام 🫖",
  422: 'Unprocessable Entity — داده نامعتبر', 429: 'Too Many Requests — درخواست زیاد',
  500: 'Internal Server Error — خطای سرور', 502: 'Bad Gateway — دروازه خراب',
  503: 'Service Unavailable — سرویس در دسترس نیست', 504: 'Gateway Timeout — تایم‌اوت دروازه',
};
const HTTP_HEADERS = {
  'content-type': 'نوع محتوا؛ مثلاً application/json',
  authorization: 'احراز هویت؛ مثلاً Bearer <token> (توکن رو توی چت نفرست)',
  'cache-control': 'سیاست کش مرورگر و CDN',
  'set-cookie': 'ساخت کوکی در مرورگر',
  'access-control-allow-origin': 'CORS؛ دامنه‌های مجاز',
  'x-frame-options': 'جلوگیری از نمایش در iframe',
  'content-security-policy': 'CSP؛ محدودیت منابع صفحه',
  'strict-transport-security': 'HSTS؛ اجبار HTTPS',
  etag: 'شناسه نسخه محتوا برای کش',
  location: 'آدرس مقصد در ریدایرکت',
  'user-agent': 'مشخصات مرورگر/کلاینت',
  accept: 'فرمت‌های قابل قبول برای کلاینت',
};
const MIME = {
  pdf: 'application/pdf', png: 'image/png', jpg: 'image/jpeg', jpeg: 'image/jpeg',
  gif: 'image/gif', webp: 'image/webp', svg: 'image/svg+xml', mp4: 'video/mp4',
  mp3: 'audio/mpeg', wav: 'audio/wav', ogg: 'audio/ogg', zip: 'application/zip',
  json: 'application/json', csv: 'text/csv', html: 'text/html', css: 'text/css',
  js: 'text/javascript', txt: 'text/plain', md: 'text/markdown', xml: 'application/xml',
  docx: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
  xlsx: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
  pptx: 'application/vnd.openxmlformats-officedocument.presentationml.presentation',
  wasm: 'application/wasm', ico: 'image/x-icon', avif: 'image/avif', heic: 'image/heic',
};
function parseCurl(cmd) {
  const tokens = String(cmd).match(/"([^"]*)"|'([^']*)'|(\S+)/g) || [];
  const clean = tokens.map((t) => t.replace(/^['"]|['"]$/g, ''));
  let method = 'GET', url = '', data = '';
  const headers = {};
  for (let k = 0; k < clean.length; k++) {
    const t = clean[k];
    if (t === 'curl') continue;
    if (t === '-X' || t === '--request') method = (clean[++k] || 'GET').toUpperCase();
    else if (t === '-H' || t === '--header') {
      const h = clean[++k] || '';
      const idx = h.indexOf(':');
      if (idx > 0) headers[h.slice(0, idx).trim()] = h.slice(idx + 1).trim();
    } else if (['-d', '--data', '--data-raw', '--data-binary'].includes(t)) {
      data = clean[++k] || '';
      if (method === 'GET') method = 'POST';
    } else if (/^https?:\/\//.test(t)) url = t;
  }
  if (!url) throw new Error('دستور curl معتبر نیست رفیق؛ لینک رو پیدا نکردم.');
  return { method, url, headers, data };
}
function sqlQuote(v) {
  const s = String(v).trim();
  if (/^-?\d+(\.\d+)?$/.test(toLatinDigits(s))) return toLatinDigits(s);
  if (/^(true|false|null)$/i.test(s)) return s.toUpperCase();
  return `'${s.replace(/'/g, "''")}'`;
}
function yamlToJson(text) {
  const root = {};
  const stack = [{ indent: -1, obj: root }];
  for (const rawLine of String(text).split(/\r?\n/)) {
    if (!rawLine.trim() || rawLine.trim().startsWith('#')) continue;
    const indent = rawLine.length - rawLine.trimStart().length;
    const line = rawLine.trim();
    while (stack.length > 1 && indent <= stack[stack.length - 1].indent) stack.pop();
    const parent = stack[stack.length - 1].obj;
    if (line.startsWith('- ')) {
      if (!Array.isArray(parent)) throw new Error('YAML ساده پشتیبانی می‌شه رفیق؛ لیست باید زیر یه کلید باشه.');
      parent.push(yamlScalar(line.slice(2)));
      continue;
    }
    const idx = line.indexOf(':');
    if (idx < 0) throw new Error('YAML معتبر نیست رفیق.');
    const key = line.slice(0, idx).trim();
    const rest = line.slice(idx + 1).trim();
    if (rest === '') {
      const child = {};
      parent[key] = child;
      stack.push({ indent, obj: child });
    } else if (rest === '[]') parent[key] = [];
    else parent[key] = yamlScalar(rest);
  }
  // turn {key:{}} list placeholders: arrays written as key:\n  - item handled by caller format
  return root;
}
function yamlScalar(s) {
  const v = String(s).trim().replace(/^['"]|['"]$/g, '');
  if (/^-?\d+$/.test(v)) return Number(v);
  if (/^-?\d+\.\d+$/.test(v)) return Number(v);
  if (v === 'true') return true;
  if (v === 'false') return false;
  if (v === 'null' || v === '~') return null;
  if (v.startsWith('[') && v.endsWith(']')) {
    return v.slice(1, -1).split(',').map((x) => yamlScalar(x)).filter((x) => x !== '');
  }
  return v;
}
function jsonToYaml(value, indent = 0) {
  const pad = '  '.repeat(indent);
  if (Array.isArray(value)) {
    if (!value.length) return '[]';
    return value.map((item) => (item && typeof item === 'object')
      ? `${pad}- ${jsonToYaml(item, indent + 1).trimStart()}`
      : `${pad}- ${yamlOut(item)}`).join('\n');
  }
  if (value && typeof value === 'object') {
    return Object.entries(value).map(([k, v]) => (v && typeof v === 'object')
      ? `${pad}${k}:\n${jsonToYaml(v, indent + 1)}`
      : `${pad}${k}: ${yamlOut(v)}`).join('\n');
  }
  return `${pad}${yamlOut(value)}`;
}
const yamlOut = (v) => (typeof v === 'string' && /[:#\[\]{}]/.test(v) ? JSON.stringify(v) : String(v));
function formatXml(text) {
  const src = String(text).trim();
  if (!src.startsWith('<')) throw new Error('XML معتبر نیست رفیق.');
  const tokens = src.replace(/>\s+</g, '><').split(/(<[^>]+>)/).filter(Boolean);
  let depth = 0;
  const out = [];
  for (const tok of tokens) {
    if (tok.startsWith('</')) depth = Math.max(0, depth - 1);
    out.push('  '.repeat(depth) + tok);
    if (tok.startsWith('<') && !tok.startsWith('</') && !tok.endsWith('/>')
        && !tok.startsWith('<?') && !tok.startsWith('<!')) depth++;
  }
  return out.join('\n');
}
function validateXml(text) {
  const src = String(text).trim();
  const tags = src.match(/<\/?([A-Za-z_][\w.-]*)((?:\s+[^<>]*?)?)(\/?)>/g) || [];
  if (!tags.length) throw new Error('تگی پیدا نشد رفیق.');
  const stack = [];
  for (const tag of tags) {
    const m = tag.match(/<(\/?)([A-Za-z_][\w.-]*)/);
    if (tag.endsWith('/>')) continue;
    if (m[1] === '/') {
      if (stack.pop() !== m[2]) return `XML معتبر نیست ❌\nتگ بسته‌شدن </${m[2]}> با بازشدن‌ها جور نیست.`;
    } else stack.push(m[2]);
  }
  return stack.length
    ? `XML معتبر نیست ❌\nاین تگ‌ها بسته نشدن: ${stack.join('، ')}`
    : `XML معتبره ✅\n${faDigits(tags.length)} تگ بررسی شد.`;
}
const PASSPHRASE_WORDS = ['کتاب', 'دریا', 'کوه', 'ماه', 'ستاره', 'باغ', 'رود', 'آسمان', 'زمین', 'نور',
  'باد', 'ابر', 'گل', 'درخت', 'سنگ', 'موج', 'برف', 'خورشید', 'جنگل', 'صحرا'];
const SECRET_WARN = '\n\n⚠️ این رو فقط برای نمونه ببین؛ رمز و کلید واقعی رو هیچ‌وقت توی چت نساز و نفرست.';

// ---------- Jellykit pending: developer helpers ----------
const REGEX_LIBRARY = [
  ['ایمیل', '^[\\w.+-]+@[\\w-]+\\.[\\w.-]+$', 'email'],
  ['موبایل ایران', '^(?:\\+98|0098|0)?9\\d{9}$', 'phone mobile iran'],
  ['تلفن ثابت ایران', '^0\\d{10}$', 'phone landline'],
  ['کد ملی', '^\\d{10}$', 'national id کد ملی'],
  ['کد پستی', '^\\d{10}$', 'postal zip'],
  ['لینک URL', 'https?:\\/\\/[^\\s]+', 'url link'],
  ['عدد صحیح', '^-?\\d+$', 'integer number'],
  ['عدد اعشاری', '^-?\\d+(\\.\\d+)?$', 'decimal float'],
  ['فقط حروف فارسی', '^[\\u0600-\\u06FF\\s\\u200c]+$', 'persian farsi'],
  ['فقط حروف انگلیسی', '^[A-Za-z]+$', 'english letters'],
  ['نام کاربری', '^[a-zA-Z0-9_]{3,20}$', 'username'],
  ['رمز قوی', '^(?=.*[a-z])(?=.*[A-Z])(?=.*\\d)(?=.*[^\\w\\s]).{8,}$', 'password strong'],
  ['تاریخ میلادی', '^\\d{4}-\\d{2}-\\d{2}$', 'date iso'],
  ['تاریخ شمسی', '^\\d{4}\\/(0[1-9]|1[0-2])\\/(0[1-9]|[12]\\d|3[01])$', 'date jalali شمسی'],
  ['ساعت HH:MM', '^([01]\\d|2[0-3]):[0-5]\\d$', 'time ساعت'],
  ['رنگ HEX', '^#(?:[0-9a-fA-F]{3}|[0-9a-fA-F]{6})$', 'hex color رنگ'],
  ['آدرس IP', '^(?:\\d{1,3}\\.){3}\\d{1,3}$', 'ip address'],
  ['UUID', '^[0-9a-fA-F]{8}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{12}$', 'uuid guid'],
  ['هشتگ', '#[\\p{L}\\p{N}_]+', 'hashtag هشتگ'],
  ['منشن', '@[\\w.]+', 'mention منشن'],
  ['فضای خالی اضافه', '\\s{2,}', 'whitespace space فاصله'],
  ['فقط عدد فارسی/انگلیسی', '^[0-9۰-۹]+$', 'digits عدد'],
  ['پلاک خودرو ایران', '^\\d{2}[\\u0600-\\u06FF]\\d{3}\\d{2}$', 'plate پلاک'],
  ['شبا IR', '^IR\\d{24}$', 'iban sheba شبا'],
  ['شماره کارت', '^\\d{16}$', 'card کارت بانکی'],
  ['Slug انگلیسی', '^[a-z0-9]+(?:-[a-z0-9]+)*$', 'slug'],
  ['پسوند فایل', '\\.([a-zA-Z0-9]+)$', 'extension file پسوند'],
  ['تگ HTML', '<[^>]+>', 'html tag تگ'],
];
function regexLibrary(keyword) {
  const kw = normalizeFa(String(keyword || '').trim().toLowerCase());
  const rows = REGEX_LIBRARY.filter(([name, , keys]) =>
    !kw || normalizeFa(name.toLowerCase()).includes(kw) || keys.toLowerCase().includes(kw));
  if (!rows.length) return 'الگویی با این کلیدواژه پیدا نشد رفیق.';
  return rows.map(([name, pattern]) => `${name}:\n${pattern}`).join('\n\n');
}

function b64UrlDecodeText(seg) {
  const B64 = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/';
  const clean = String(seg).replace(/-/g, '+').replace(/_/g, '/').replace(/=+$/, '');
  if (!clean || /[^A-Za-z0-9+/]/.test(clean)) throw new Error('بخش JWT معتبر نیست رفیق.');
  const bytes = [];
  let bits = 0, val = 0;
  for (const c of clean) {
    val = (val << 6) | B64.indexOf(c); bits += 6;
    if (bits >= 8) { bytes.push((val >>> (bits - 8)) & 0xff); bits -= 8; }
  }
  return fromUtf8(bytes);
}
function jwtParts(token) {
  const parts = String(token || '').trim().split('.');
  if (parts.length !== 3) throw new Error('JWT باید سه بخش با نقطه داشته باشه رفیق.');
  let header, payload;
  try {
    header = JSON.parse(b64UrlDecodeText(parts[0]));
    payload = JSON.parse(b64UrlDecodeText(parts[1]));
  } catch { throw new Error('JWT رو نتونستم بخونم رفیق؛ ساختارش معتبر نیست.'); }
  return { header, payload, signature: parts[2] };
}
function jwtDecodeInfo(token) {
  const { header, payload, signature } = jwtParts(token);
  const out = [
    '⚠️ این فقط خواندن بدون بررسی امضاست؛ به محتواش اعتماد نکن و توکن واقعی رو توی چت نفرست.',
    `\nHeader:\n${JSON.stringify(header, null, 2)}`,
    `\nPayload:\n${JSON.stringify(payload, null, 2)}`,
    `\nامضا: ${signature ? `${faDigits(signature.length)} نویسه (بررسی نشده)` : 'نداره ⚠️'}`,
  ];
  if (header.alg === 'none') out.push('🚨 الگوریتم none خطرناکه؛ سرور نباید قبولش کنه.');
  for (const [key, label] of [['exp', 'انقضا'], ['iat', 'صدور'], ['nbf', 'شروع اعتبار']]) {
    if (typeof payload[key] === 'number') {
      const d = new Date(payload[key] * 1000);
      const j = gregorianToJalali(d.getUTCFullYear(), d.getUTCMonth() + 1, d.getUTCDate());
      out.push(`${label} (${key}): ${fmtJalali(j)} · ${d.toISOString()}${key === 'exp' ? (payload[key] * 1000 < Date.now() ? ' — منقضی شده ⏰' : ' — هنوز معتبره') : ''}`);
    }
  }
  return out.join('\n');
}

const sqlMinify = (text) => {
  const sql = String(text || '')
    .replace(/--[^\n]*/g, ' ')
    .replace(/\/\*[\s\S]*?\*\//g, ' ')
    .replace(/\s+/g, ' ')
    .replace(/\s*([(),;=<>])\s*/g, '$1')
    .trim();
  if (!sql) throw new Error('کوئری SQL رو بفرست رفیق.');
  return sql;
};

function parseUserAgent(uaRaw) {
  const ua = String(uaRaw || '').trim();
  if (!ua) throw new Error('رشته User-Agent رو بفرست رفیق.');
  const pick = (re) => { const m = ua.match(re); return m ? m[1] : null; };
  let browser = 'ناشناخته', version = '';
  const browsers = [
    [/Edg(?:e|A|iOS)?\/([\d.]+)/, 'Microsoft Edge'],
    [/OPR\/([\d.]+)/, 'Opera'],
    [/SamsungBrowser\/([\d.]+)/, 'Samsung Internet'],
    [/Firefox\/([\d.]+)/, 'Firefox'],
    [/CriOS\/([\d.]+)/, 'Chrome (iOS)'],
    [/Chrome\/([\d.]+)/, 'Chrome'],
    [/Version\/([\d.]+).*Safari\//, 'Safari'],
    [/MSIE ([\d.]+)/, 'Internet Explorer'],
  ];
  for (const [re, name] of browsers) {
    const v = pick(re);
    if (v) { browser = name; version = v; break; }
  }
  let os = 'ناشناخته';
  const winVer = pick(/Windows NT ([\d.]+)/);
  if (winVer) os = `Windows (NT ${winVer})`;
  else if (/Android/.test(ua)) os = `Android ${pick(/Android ([\d.]+)/) || ''}`.trim();
  else if (/iPhone|iPad|iPod/.test(ua)) os = `iOS ${(pick(/OS ([\d_]+)/) || '').replace(/_/g, '.')}`.trim();
  else if (/Mac OS X/.test(ua)) os = `macOS ${(pick(/Mac OS X ([\d_]+)/) || '').replace(/_/g, '.')}`.trim();
  else if (/Linux/.test(ua)) os = 'Linux';
  const device = /iPad|Tablet/.test(ua) ? 'تبلت 📱'
    : /Mobi|Android|iPhone/.test(ua) ? 'موبایل 📱' : 'دسکتاپ 💻';
  const engine = /AppleWebKit/.test(ua) ? 'WebKit/Blink' : /Gecko\//.test(ua) ? 'Gecko' : 'ناشناخته';
  return [`مرورگر: ${browser}${version ? ` ${faDigits(version)}` : ''}`,
    `سیستم‌عامل: ${os}`, `دستگاه: ${device}`, `موتور: ${engine}`].join('\n');
}

function unicodeCategory(cp, ch) {
  if (cp === 0x200c) return 'نیم‌فاصله ZWNJ';
  if (cp === 0x200d) return 'ZWJ';
  if (/\s/.test(ch)) return 'فاصله/فضای خالی';
  if (cp >= 0x0600 && cp <= 0x06ff) return 'حرف/نشانه عربی-فارسی';
  if (cp >= 0x1f300 || (cp >= 0x2600 && cp <= 0x27bf)) return 'ایموجی/نماد تصویری';
  if (/\p{L}/u.test(ch)) return 'حرف';
  if (/\p{N}/u.test(ch)) return 'عدد';
  if (/\p{P}/u.test(ch)) return 'نشانه‌گذاری';
  if (/\p{M}/u.test(ch)) return 'نشانه ترکیبی';
  if (/\p{S}/u.test(ch)) return 'نماد';
  return 'سایر';
}
function unicodeInspect(text) {
  const chars = [...String(text || '')];
  if (!chars.length) throw new Error('متن رو بفرست رفیق.');
  if (chars.length > 200) throw new Error('متن رو کوتاه‌تر کن رفیق؛ حداکثر ۲۰۰ نویسه.');
  const rows = chars.map((ch) => {
    const cp = ch.codePointAt(0);
    const hex = cp.toString(16).toUpperCase().padStart(4, '0');
    const bytes = [...utf8(ch)].map((b) => b.toString(16).toUpperCase().padStart(2, '0')).join(' ');
    const shown = ch === ' ' ? '␣' : ch === '\t' ? '⇥' : ch === '\n' ? '⏎' : ch === '\u200c' ? '‌[ZWNJ]' : ch;
    return `${shown}  U+${hex}  (${fmtNum(cp, 0)})  ${unicodeCategory(cp, ch)}  UTF-8: ${bytes}`;
  });
  return `${fmtNum(chars.length, 0)} نویسه · ${fmtNum(utf8(String(text)).length, 0)} بایت\n` + rows.join('\n');
}

function tsTypeOf(value, name, interfaces) {
  if (value === null) return 'null';
  if (Array.isArray(value)) {
    if (!value.length) return 'unknown[]';
    const types = [...new Set(value.map((v) => tsTypeOf(v, name, interfaces)))];
    return types.length === 1 ? `${types[0]}[]` : `(${types.join(' | ')})[]`;
  }
  if (typeof value === 'object') {
    const ifaceName = name || 'Root';
    if (!interfaces.has(ifaceName)) {
      interfaces.set(ifaceName, null); // guard recursion-ish duplicates
      const fields = Object.entries(value).map(([k, v]) => {
        const childName = ifaceName + k.charAt(0).toUpperCase() + k.slice(1).replace(/[^A-Za-z0-9]/g, '');
        const key = /^[A-Za-z_$][\w$]*$/.test(k) ? k : JSON.stringify(k);
        return `  ${key}: ${tsTypeOf(v, childName, interfaces)};`;
      });
      interfaces.set(ifaceName, `interface ${ifaceName} {\n${fields.join('\n')}\n}`);
    }
    return ifaceName;
  }
  return typeof value;
}
function jsonToTypescript(text) {
  const data = parseJsonSafe(text);
  const interfaces = new Map();
  const rootName = Array.isArray(data) ? 'RootItem' : 'Root';
  const rootType = tsTypeOf(data, rootName, interfaces);
  const blocks = [...interfaces.values()].filter(Boolean).reverse();
  if (Array.isArray(data)) blocks.push(`type Root = ${rootType};`);
  else if (!blocks.length) blocks.push(`type Root = ${rootType};`);
  return blocks.join('\n\n');
}

function parseHttpInput(raw) {
  let text = String(raw || '').trim();
  if (!text) throw new Error('این‌جوری بنویس: GET https://api.site.ir/users');
  let body = '';
  const pipe = text.indexOf('|');
  if (pipe >= 0) { body = text.slice(pipe + 1).trim(); text = text.slice(0, pipe).trim(); }
  const parts = text.split(/\s+/);
  let method = 'GET', url = '';
  if (/^(GET|POST|PUT|PATCH|DELETE|HEAD|OPTIONS)$/i.test(parts[0]) && parts[1]) {
    method = parts[0].toUpperCase(); url = parts[1];
    if (!body && parts.length > 2) body = parts.slice(2).join(' ');
  } else url = parts[0];
  if (!/^https?:\/\//i.test(url)) throw new Error('لینک باید با http:// یا https:// شروع بشه رفیق.');
  if (body && method === 'GET') method = 'POST';
  return { method, url, body };
}
const httpBodyJson = (body) => {
  if (!body) return null;
  try { return JSON.parse(body); } catch { return null; }
};

const GIT_COMMANDS = [
  ['شروع مخزن', 'git init', 'init شروع ساخت'],
  ['کلون', 'git clone <url>', 'clone کپی دانلود'],
  ['وضعیت', 'git status', 'status وضعیت'],
  ['افزودن فایل', 'git add .', 'add stage افزودن'],
  ['کامیت', 'git commit -m "پیام"', 'commit کامیت ثبت'],
  ['پوش', 'git push origin main', 'push پوش ارسال'],
  ['پول', 'git pull', 'pull پول دریافت'],
  ['ساخت برنچ', 'git switch -c feature/name', 'branch برنچ ساخت'],
  ['تغییر برنچ', 'git switch main', 'switch checkout برنچ'],
  ['لیست برنچ‌ها', 'git branch -a', 'branch لیست'],
  ['ادغام', 'git merge feature/name', 'merge ادغام'],
  ['لاگ', 'git log --oneline -10', 'log تاریخچه لاگ'],
  ['تفاوت', 'git diff', 'diff تفاوت'],
  ['برگرداندن تغییر فایل', 'git restore <file>', 'restore undo برگرداندن'],
  ['لغو آخرین کامیت (نرم)', 'git reset --soft HEAD~1', 'reset undo لغو کامیت'],
  ['استش', 'git stash', 'stash استش موقت'],
  ['بازگردانی استش', 'git stash pop', 'stash pop'],
  ['تگ', 'git tag v1.0.0', 'tag تگ نسخه'],
  ['ریموت‌ها', 'git remote -v', 'remote ریموت'],
  ['چری‌پیک', 'git cherry-pick <hash>', 'cherry pick'],
  ['ریبیس', 'git rebase main', 'rebase ریبیس'],
  ['حذف برنچ', 'git branch -d feature/name', 'branch delete حذف'],
];
function gitCommands(keyword) {
  const kw = normalizeFa(String(keyword || '').trim().toLowerCase());
  const rows = GIT_COMMANDS.filter(([name, cmd, keys]) =>
    !kw || normalizeFa(name).includes(kw) || cmd.toLowerCase().includes(kw) || keys.toLowerCase().includes(kw));
  if (!rows.length) return 'دستوری با این کلیدواژه پیدا نشد رفیق.';
  return rows.map(([name, cmd]) => `${name}:\n${cmd}`).join('\n\n');
}

function githubUrlInfo(raw) {
  let text = String(raw || '').trim();
  if (!text) throw new Error('لینک گیت‌هاب رو بفرست رفیق.');
  const ssh = text.match(/^git@github\.com:([^/]+)\/(.+?)(?:\.git)?$/);
  let owner, repo, branch = '', path = '', kind = 'مخزن';
  if (ssh) { [, owner, repo] = ssh; }
  else {
    if (!/^https?:\/\//i.test(text)) text = `https://${text}`;
    let u;
    try { u = new URL(text); } catch { throw new Error('لینک معتبر نیست رفیق.'); }
    if (!/(^|\.)github\.com$/i.test(u.hostname)) throw new Error('این لینک گیت‌هاب نیست رفیق.');
    const seg = u.pathname.split('/').filter(Boolean).map(decodeURIComponent);
    if (seg.length < 2) throw new Error('لینک باید صاحب و اسم مخزن داشته باشه رفیق.');
    [owner, repo] = seg;
    repo = repo.replace(/\.git$/, '');
    if (seg[2] === 'tree' || seg[2] === 'blob') {
      kind = seg[2] === 'tree' ? 'پوشه' : 'فایل';
      branch = seg[3] || '';
      path = seg.slice(4).join('/');
    } else if (seg[2] === 'issues' || seg[2] === 'pull') {
      kind = seg[2] === 'issues' ? 'Issue' : 'Pull Request';
      path = seg[3] ? `#${seg[3]}` : '';
    } else if (seg[2]) { kind = seg[2]; path = seg.slice(3).join('/'); }
  }
  return [`صاحب: ${owner}`, `مخزن: ${repo}`, `نوع: ${kind}`,
    branch ? `برنچ: ${branch}` : null,
    path ? `مسیر: ${path}` : null,
    `کلون HTTPS: https://github.com/${owner}/${repo}.git`,
    `کلون SSH: git@github.com:${owner}/${repo}.git`].filter(Boolean).join('\n');
}

function parseCsv(text) {
  const rows = [];
  let row = [], cell = '', inQuotes = false;
  const src = String(text || '');
  for (let k = 0; k < src.length; k++) {
    const c = src[k];
    if (inQuotes) {
      if (c === '"' && src[k + 1] === '"') { cell += '"'; k++; }
      else if (c === '"') inQuotes = false;
      else cell += c;
    } else if (c === '"') inQuotes = true;
    else if (c === ',') { row.push(cell); cell = ''; }
    else if (c === '\n' || c === '\r') {
      if (c === '\r' && src[k + 1] === '\n') k++;
      row.push(cell); cell = '';
      if (row.some((x) => x.trim() !== '')) rows.push(row);
      row = [];
    } else cell += c;
  }
  row.push(cell);
  if (row.some((x) => x.trim() !== '')) rows.push(row);
  return rows;
}
function splitTablePrefix(raw, defaultTable = 'my_table') {
  const text = String(raw || '').trim();
  const m = text.match(/^table\s*=\s*([A-Za-z_][\w]*)\s*\n?/i);
  if (m) return { table: m[1], body: text.slice(m[0].length).trim() };
  const firstLine = text.split('\n')[0].trim();
  if (/^[A-Za-z_][\w]*$/.test(firstLine) && text.includes('\n')) {
    return { table: firstLine, body: text.slice(text.indexOf('\n') + 1).trim() };
  }
  return { table: defaultTable, body: text };
}
function csvToSql(raw) {
  const { table, body } = splitTablePrefix(raw);
  const rows = parseCsv(body);
  if (rows.length < 2) throw new Error('CSV باید سطر عنوان و حداقل یه ردیف داشته باشه رفیق.');
  const cols = rows[0].map((c) => c.trim());
  const values = rows.slice(1).map((r) =>
    `(${cols.map((_, idx) => sqlQuote(r[idx] ?? '')).join(', ')})`);
  return `INSERT INTO ${table} (${cols.join(', ')}) VALUES\n${values.join(',\n')};`;
}
function jsonToSql(raw) {
  const { table, body } = splitTablePrefix(raw);
  const data = parseJsonSafe(body);
  const arr = Array.isArray(data) ? data : [data];
  if (!arr.length || arr.some((x) => !x || typeof x !== 'object' || Array.isArray(x))) {
    throw new Error('JSON باید آرایه‌ای از آبجکت‌ها باشه رفیق؛ مثلاً: [{"name":"علی","age":30}]');
  }
  const cols = [...new Set(arr.flatMap((x) => Object.keys(x)))];
  const values = arr.map((x) => `(${cols.map((c) => (x[c] === undefined || x[c] === null ? 'NULL' : sqlQuote(x[c]))).join(', ')})`);
  return `INSERT INTO ${table} (${cols.join(', ')}) VALUES\n${values.join(',\n')};`;
}

const VOID_TAGS = new Set(['area', 'base', 'br', 'col', 'embed', 'hr', 'img', 'input', 'link', 'meta', 'source', 'track', 'wbr']);
function htmlFormat(text) {
  const src = String(text || '').trim();
  if (!src.includes('<')) throw new Error('HTML رو بفرست رفیق.');
  const tokens = src.replace(/>\s+</g, '><').split(/(<[^>]+>)/).filter((t) => t.trim() !== '');
  let depth = 0;
  const out = [];
  for (const tok of tokens) {
    const closing = /^<\//.test(tok);
    const tagName = (tok.match(/^<\/?([A-Za-z][\w-]*)/) || [])[1]?.toLowerCase();
    if (closing) depth = Math.max(0, depth - 1);
    out.push('  '.repeat(depth) + tok.trim());
    if (!closing && tagName && !VOID_TAGS.has(tagName) && !tok.endsWith('/>')
        && !tok.startsWith('<!') && !tok.startsWith('<?')) depth++;
  }
  return out.join('\n');
}
const htmlMinify = (text) => {
  const src = String(text || '').trim();
  if (!src.includes('<')) throw new Error('HTML رو بفرست رفیق.');
  return src.replace(/<!--[\s\S]*?-->/g, '')
    .replace(/>\s+</g, '><').replace(/\s{2,}/g, ' ').trim();
};
function cssFormat(text) {
  const src = String(text || '').trim();
  if (!src.includes('{')) throw new Error('CSS رو بفرست رفیق؛ مثلاً: .box{color:red}');
  return src.replace(/\s+/g, ' ')
    .replace(/\s*\{\s*/g, ' {\n  ')
    .replace(/;\s*/g, ';\n  ')
    .replace(/\s*\}\s*/g, '\n}\n')
    .replace(/,\s*/g, ', ')
    .replace(/\n {2}\n/g, '\n')
    .replace(/^( {2}[a-z-]+):\s*/gm, '$1: ')
    .trim();
}
const cssMinify = (text) => {
  const src = String(text || '').trim();
  if (!src.includes('{')) throw new Error('CSS رو بفرست رفیق؛ مثلاً: .box { color: red; }');
  return src.replace(/\/\*[\s\S]*?\*\//g, '')
    .replace(/\s+/g, ' ')
    .replace(/\s*([{}:;,>])\s*/g, '$1')
    .replace(/;}/g, '}')
    .trim();
};

const regexEscape = (text) => String(text || '').replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
function safeRegex(pattern, flags = 'g') {
  if (pattern.length > 500) throw new Error('الگو خیلی بزرگه رفیق.');
  if (/\([^)]*[+*][^)]*\)[+*]/.test(pattern)) throw new Error('این الگو خطر کندی شدید داره رفیق؛ ساده‌ترش کن.');
  try { return new RegExp(pattern, flags); }
  catch { throw new Error('الگوی regex معتبر نیست رفیق.'); }
}
function parsePatternText(raw) {
  const text = String(raw || '');
  const idx = text.search(/\s\|\s/);
  if (idx < 0) throw new Error('این‌جوری بنویس: الگو | متن');
  let pattern = text.slice(0, idx).trim();
  const body = text.slice(idx).replace(/^\s\|\s/, '');
  let flags = 'g';
  const wrapped = pattern.match(/^\/(.*)\/([gimsuy]*)$/s);
  if (wrapped) { pattern = wrapped[1]; flags = wrapped[2].includes('g') ? wrapped[2] : wrapped[2] + 'g'; }
  if (!pattern || !body) throw new Error('این‌جوری بنویس: الگو | متن');
  return { pattern, flags, body };
}

// ---------- Jellykit pending: markdown / text helpers ----------
const mdEscapeHtml = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
function mdInline(text) {
  return mdEscapeHtml(text)
    .replace(/`([^`]+)`/g, '<code>$1</code>')
    .replace(/!\[([^\]]*)\]\(([^)\s]+)\)/g, '<img alt="$1" src="$2">')
    .replace(/\[([^\]]+)\]\(([^)\s]+)\)/g, '<a href="$2">$1</a>')
    .replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>')
    .replace(/__([^_]+)__/g, '<strong>$1</strong>')
    .replace(/(^|[^*])\*([^*\n]+)\*/g, '$1<em>$2</em>')
    .replace(/~~([^~]+)~~/g, '<del>$1</del>');
}
function markdownToHtml(text) {
  const src = lines(need(text, 'متن مارک‌داون رو بفرست رفیق.'));
  const out = [];
  let inCode = false, codeBuf = [], listType = null;
  const closeList = () => { if (listType) { out.push(`</${listType}>`); listType = null; } };
  for (const line of src) {
    if (/^```/.test(line.trim())) {
      if (inCode) { out.push(`<pre><code>${mdEscapeHtml(codeBuf.join('\n'))}</code></pre>`); codeBuf = []; inCode = false; }
      else { closeList(); inCode = true; }
      continue;
    }
    if (inCode) { codeBuf.push(line); continue; }
    const heading = line.match(/^(#{1,6})\s+(.*)$/);
    const ul = line.match(/^\s*[-*+]\s+(.*)$/);
    const ol = line.match(/^\s*\d+[.)]\s+(.*)$/);
    if (heading) { closeList(); out.push(`<h${heading[1].length}>${mdInline(heading[2].trim())}</h${heading[1].length}>`); }
    else if (ul || ol) {
      const type = ul ? 'ul' : 'ol';
      if (listType !== type) { closeList(); out.push(`<${type}>`); listType = type; }
      out.push(`  <li>${mdInline((ul || ol)[1])}</li>`);
    } else if (/^\s*(-{3,}|\*{3,})\s*$/.test(line)) { closeList(); out.push('<hr>'); }
    else if (/^>\s?/.test(line)) { closeList(); out.push(`<blockquote>${mdInline(line.replace(/^>\s?/, ''))}</blockquote>`); }
    else if (!line.trim()) closeList();
    else { closeList(); out.push(`<p>${mdInline(line.trim())}</p>`); }
  }
  if (inCode) out.push(`<pre><code>${mdEscapeHtml(codeBuf.join('\n'))}</code></pre>`);
  closeList();
  return out.join('\n');
}
function htmlToMarkdown(text) {
  let src = String(need(text, 'HTML رو بفرست رفیق.'));
  src = src.replace(/<script[\s\S]*?<\/script>/gi, '').replace(/<style[\s\S]*?<\/style>/gi, '');
  for (let lvl = 6; lvl >= 1; lvl--) {
    src = src.replace(new RegExp(`<h${lvl}[^>]*>([\\s\\S]*?)</h${lvl}>`, 'gi'),
      (_, inner) => `\n\n${'#'.repeat(lvl)} ${inner.replace(/<[^>]+>/g, '').trim()}\n\n`);
  }
  src = src
    .replace(/<a[^>]*href="([^"]*)"[^>]*>([\s\S]*?)<\/a>/gi, (_, href, inner) => `[${inner.replace(/<[^>]+>/g, '').trim()}](${href})`)
    .replace(/<img[^>]*alt="([^"]*)"[^>]*src="([^"]*)"[^>]*>/gi, '![$1]($2)')
    .replace(/<img[^>]*src="([^"]*)"[^>]*>/gi, '![]($1)')
    .replace(/<(strong|b)[^>]*>([\s\S]*?)<\/\1>/gi, '**$2**')
    .replace(/<(em|i)[^>]*>([\s\S]*?)<\/\1>/gi, '*$2*')
    .replace(/<code[^>]*>([\s\S]*?)<\/code>/gi, '`$1`')
    .replace(/<li[^>]*>([\s\S]*?)<\/li>/gi, (_, inner) => `\n- ${inner.replace(/<[^>]+>/g, '').trim()}`)
    .replace(/<br\s*\/?>/gi, '\n')
    .replace(/<hr\s*\/?>/gi, '\n\n---\n\n')
    .replace(/<\/p>/gi, '\n\n')
    .replace(/<[^>]+>/g, '');
  return htmlEntitiesDecode(src).replace(/[ \t]+\n/g, '\n').replace(/\n{3,}/g, '\n\n').trim();
}
const mdSlug = (s) => String(s).trim().toLowerCase()
  .replace(/[^\p{L}\p{N}\s-]/gu, '').replace(/\s+/g, '-');
function markdownHeadings(text) {
  return lines(text)
    .map((line) => line.match(/^(#{1,6})\s+(.+)$/))
    .filter(Boolean)
    .map((m) => ({ level: m[1].length, title: m[2].trim() }));
}
function markdownToc(text) {
  const heads = markdownHeadings(need(text, 'متن مارک‌داون رو بفرست رفیق.'));
  if (!heads.length) return 'سرتیتری پیدا نشد رفیق؛ با # شروعش کن.';
  const min = Math.min(...heads.map((h) => h.level));
  return heads.map((h) => `${'  '.repeat(h.level - min)}- [${h.title}](#${mdSlug(h.title)})`).join('\n');
}
function markdownLinks(text) {
  const src = String(need(text, 'متن مارک‌داون رو بفرست رفیق.'));
  const found = [...src.matchAll(/(!?)\[([^\]]*)\]\(([^)\s]+)(?:\s+"[^"]*")?\)/g)];
  if (!found.length) return 'لینکی پیدا نشد رفیق.';
  return found.map((m) => `${m[1] ? '🖼' : '🔗'} ${m[2] || '(بدون عنوان)'} ← ${m[3]}`).join('\n');
}
function markdownPreview(text) {
  const src = String(need(text, 'متن مارک‌داون رو بفرست رفیق.'));
  const heads = markdownHeadings(src);
  const bold = [...src.matchAll(/\*\*([^*]+)\*\*/g)].map((m) => m[1]);
  const links = [...src.matchAll(/(?<!!)\[([^\]]+)\]\(([^)\s]+)\)/g)];
  const items = lines(src).filter((l) => /^\s*([-*+]|\d+[.)])\s+/.test(l)).length;
  const codeBlocks = (src.match(/```/g) || []).length / 2;
  const plain = src.replace(/^#{1,6}\s+/gm, '').replace(/[*_`>#-]/g, '').replace(/\n{2,}/g, '\n').trim();
  return [
    heads.length ? `📌 سرتیترها:\n${heads.map((h) => `${'  '.repeat(h.level - 1)}${'#'.repeat(h.level)} ${h.title}`).join('\n')}` : '📌 سرتیتری نداره.',
    bold.length ? `\n**پررنگ‌ها:** ${bold.join('، ')}` : null,
    links.length ? `\n🔗 لینک‌ها: ${links.map((m) => `${m[1]} (${m[2]})`).join('، ')}` : null,
    `\n📋 آیتم لیست: ${fmtNum(items, 0)} · بلوک کد: ${fmtNum(Math.floor(codeBlocks), 0)}`,
    `\nمتن ساده:\n${plain.slice(0, 800)}`,
  ].filter(Boolean).join('\n');
}
function markdownFormat(text) {
  const src = lines(need(text, 'متن مارک‌داون رو بفرست رفیق.'));
  const out = [];
  let inCode = false, olCount = 0;
  for (const raw of src) {
    const line = raw.replace(/[ \t]+$/, '');
    if (/^```/.test(line.trim())) { inCode = !inCode; out.push(line.trim()); continue; }
    if (inCode) { out.push(line); continue; }
    const heading = line.match(/^(#{1,6})\s*(.+)$/);
    const ul = line.match(/^\s*[-*+]\s+(.*)$/);
    const ol = line.match(/^\s*\d+[.)]\s+(.*)$/);
    if (heading) {
      if (out.length && out[out.length - 1] !== '') out.push('');
      out.push(`${heading[1]} ${heading[2].trim()}`, '');
      olCount = 0;
    } else if (ul) { out.push(`- ${ul[1].trim()}`); olCount = 0; }
    else if (ol) { olCount++; out.push(`${olCount}. ${ol[1].trim()}`); }
    else if (!line.trim()) { if (out[out.length - 1] !== '') out.push(''); olCount = 0; }
    else { out.push(line.trim().replace(/\s{2,}/g, ' ')); olCount = 0; }
  }
  return out.join('\n').replace(/\n{3,}/g, '\n\n').trim();
}
function whitespaceVisual(text) {
  const src = String(need(text, 'متن رو بفرست رفیق.'));
  const counts = {
    'فاصله': (src.match(/ /g) || []).length,
    'تب': (src.match(/\t/g) || []).length,
    'خط جدید': (src.match(/\n/g) || []).length,
    'نیم‌فاصله ZWNJ': (src.match(/\u200c/g) || []).length,
    'فاصله نشکن NBSP': (src.match(/\u00a0/g) || []).length,
  };
  const visual = src.replace(/ /g, '·').replace(/\t/g, '⇥').replace(/\u200c/g, '‹ZWNJ›').replace(/\u00a0/g, '␣').replace(/\n/g, '⏎\n');
  return Object.entries(counts).map(([k, v]) => `${k}: ${fmtNum(v, 0)}`).join('\n')
    + `\n\n${visual.slice(0, 1500)}`;
}
const normWord = (w) => normalizeFa(String(w).toLowerCase());
function duplicateWords(text) {
  const words = wordList(need(text, 'متن رو بفرست رفیق.')).map(normWord);
  if (!words.length) return 'کلمه‌ای پیدا نشد رفیق.';
  const counts = new Map();
  words.forEach((w) => counts.set(w, (counts.get(w) || 0) + 1));
  const dup = [...counts.entries()].filter(([, c]) => c > 1).sort((x, y) => y[1] - x[1]);
  const consecutive = [];
  for (let k = 1; k < words.length; k++) if (words[k] === words[k - 1]) consecutive.push(words[k]);
  return [
    `کل کلمه‌ها: ${fmtNum(words.length, 0)} · یکتا: ${fmtNum(counts.size, 0)}`,
    dup.length ? `\nتکراری‌ها:\n${dup.slice(0, 30).map(([w, c]) => `· ${w}: ${fmtNum(c, 0)} بار`).join('\n')}` : '\nکلمه تکراری نداره ✅',
    consecutive.length ? `\n⚠️ پشت سر هم تکرار شده: ${[...new Set(consecutive)].join('، ')}` : null,
  ].filter(Boolean).join('\n');
}
function repeatedPhrases(text) {
  const words = wordList(need(text, 'متن رو بفرست رفیق.')).map(normWord);
  if (words.length < 4) return 'متن کوتاهه رفیق؛ حداقل چند جمله بفرست.';
  const collect = (n) => {
    const counts = new Map();
    for (let k = 0; k + n <= words.length; k++) {
      const phrase = words.slice(k, k + n).join(' ');
      counts.set(phrase, (counts.get(phrase) || 0) + 1);
    }
    return [...counts.entries()].filter(([, c]) => c > 1).sort((x, y) => y[1] - x[1]).slice(0, 15);
  };
  const bi = collect(2), tri = collect(3);
  if (!bi.length && !tri.length) return 'عبارت تکراری پیدا نشد ✅';
  return [
    tri.length ? `عبارت‌های سه‌کلمه‌ای:\n${tri.map(([p, c]) => `· «${p}» ${fmtNum(c, 0)} بار`).join('\n')}` : null,
    bi.length ? `\nعبارت‌های دوکلمه‌ای:\n${bi.map(([p, c]) => `· «${p}» ${fmtNum(c, 0)} بار`).join('\n')}` : null,
  ].filter(Boolean).join('\n');
}
const CURSIVE_UPPER = '𝒜ℬ𝒞𝒟ℰℱ𝒢ℋℐ𝒥𝒦ℒℳ𝒩𝒪𝒫𝒬ℛ𝒮𝒯𝒰𝒱𝒲𝒳𝒴𝒵';
const CURSIVE_LOWER = '𝒶𝒷𝒸𝒹ℯ𝒻ℊ𝒽𝒾𝒿𝓀𝓁𝓂𝓃ℴ𝓅𝓆𝓇𝓈𝓉𝓊𝓋𝓌𝓍𝓎𝓏';
const fancyCursive = (text) => {
  const up = [...CURSIVE_UPPER], low = [...CURSIVE_LOWER];
  return [...String(text || '')].map((c) => {
    if (c >= 'A' && c <= 'Z') return up[c.charCodeAt(0) - 65];
    if (c >= 'a' && c <= 'z') return low[c.charCodeAt(0) - 97];
    return c;
  }).join('');
};

// ---------- Jellykit pending: design helpers ----------
const FONT_PAIRS = [
  ['وزیرمتن + وزیرمتن', 'Vazirmatn', 'Vazirmatn', 'فارسی تمیز و یکدست؛ انتخاب امن برای رابط کاربری', 'vazirmatn وزیرمتن فارسی'],
  ['وزیرمتن (بولد) + ساحل', 'Vazirmatn', 'Sahel', 'تیتر محکم، متن خوانا؛ هر دو فارسی', 'vazirmatn sahel ساحل فارسی'],
  ['شبنم + وزیرمتن', 'Shabnam', 'Vazirmatn', 'تیتر دوستانه، متن حرفه‌ای', 'shabnam شبنم فارسی'],
  ['صمیم + وزیرمتن', 'Samim', 'Vazirmatn', 'حس رسمی و مرتب', 'samim صمیم فارسی'],
  ['گندم + وزیرمتن', 'Gandom', 'Vazirmatn', 'تیتر نمایشی فارسی', 'gandom گندم فارسی'],
  ['Playfair Display + Inter', 'Playfair Display', 'Inter', 'لوکس و سردبیری', 'playfair inter serif'],
  ['Poppins + Inter', 'Poppins', 'Inter', 'مدرن و استارتاپی', 'poppins inter'],
  ['Montserrat + Open Sans', 'Montserrat', 'Open Sans', 'شرکتی و مطمئن', 'montserrat open sans'],
  ['Space Grotesk + Inter', 'Space Grotesk', 'Inter', 'تکنولوژی و آینده‌نگر', 'space grotesk inter'],
  ['Lora + Source Sans', 'Lora', 'Source Sans 3', 'کتابی و گرم', 'lora source'],
];
function fontPairing(keyword) {
  const kw = normalizeFa(String(keyword || '').trim().toLowerCase());
  const rows = FONT_PAIRS.filter(([name, , , desc, keys]) =>
    !kw || normalizeFa(name.toLowerCase()).includes(kw) || keys.toLowerCase().includes(kw) || desc.includes(kw));
  if (!rows.length) return 'جفتی با این کلیدواژه پیدا نشد رفیق.';
  return rows.map(([name, head, body, desc]) =>
    `${name}\n  تیتر: font-family: '${head}', sans-serif;\n  متن: font-family: '${body}', sans-serif;\n  ${desc}`).join('\n\n');
}
const hexOf = (rgb) => '#' + rgb.map((x) => Math.max(0, Math.min(255, Math.round(x))).toString(16).padStart(2, '0')).join('');
const shade = (rgb, amt) => rgb.map((x) => x + (amt > 0 ? (255 - x) * amt : x * amt));
function noiseDataUri(freq = 0.8, octaves = 4) {
  const svg = `<svg xmlns='http://www.w3.org/2000/svg' width='200' height='200'><filter id='n'><feTurbulence type='fractalNoise' baseFrequency='${freq}' numOctaves='${octaves}' stitchTiles='stitch'/></filter><rect width='100%' height='100%' filter='url(#n)'/></svg>`;
  return `url("data:image/svg+xml,${encodeURIComponent(svg)}")`;
}
const PATTERNS = {
  dots: (c) => `background-image: radial-gradient(${c} 1.5px, transparent 1.5px);\nbackground-size: 20px 20px;`,
  grid: (c) => `background-image: linear-gradient(${c} 1px, transparent 1px), linear-gradient(90deg, ${c} 1px, transparent 1px);\nbackground-size: 24px 24px;`,
  diagonal: (c) => `background: repeating-linear-gradient(45deg, ${c} 0 2px, transparent 2px 14px);`,
  checker: (c) => `background-image: conic-gradient(${c} 25%, transparent 0 50%, ${c} 0 75%, transparent 0);\nbackground-size: 32px 32px;`,
  lines: (c) => `background: repeating-linear-gradient(0deg, ${c} 0 1px, transparent 1px 24px);`,
};

// ---------- Jellykit pending: calculator / date helpers ----------
function scientificEval(raw) {
  const src = toLatinDigits(raw).replace(/٫/g, '.').replace(/[×x]/gi, '*')
    .replace(/÷/g, '/').replace(/−/g, '-').replace(/\s+/g, '').toLowerCase();
  if (!src) throw new Error('عبارت رو بنویس رفیق؛ مثلاً: ۲+۳*۴ یا sin(۹۰)');
  if (/[^0-9.+\-*/^%()a-z]/.test(src)) throw new Error('فقط عدد و + - * / ^ % و تابع‌ها مجازن رفیق.');
  let pos = 0;
  const peek = () => src[pos];
  const FUNCS = {
    sin: (x) => Math.sin(x * Math.PI / 180),
    cos: (x) => Math.cos(x * Math.PI / 180),
    tan: (x) => Math.tan(x * Math.PI / 180),
    asin: (x) => Math.asin(x) * 180 / Math.PI,
    acos: (x) => Math.acos(x) * 180 / Math.PI,
    atan: (x) => Math.atan(x) * 180 / Math.PI,
    log: (x) => Math.log10(x),
    ln: (x) => Math.log(x),
    sqrt: (x) => Math.sqrt(x),
    abs: (x) => Math.abs(x),
    exp: (x) => Math.exp(x),
  };
  function parseExpr() {
    let v = parseTerm();
    while (peek() === '+' || peek() === '-') { const op = src[pos++]; const r = parseTerm(); v = op === '+' ? v + r : v - r; }
    return v;
  }
  function parseTerm() {
    let v = parsePower();
    while (peek() === '*' || peek() === '/' || peek() === '%') {
      const op = src[pos++]; const r = parsePower();
      if ((op === '/' || op === '%') && r === 0) throw new Error('تقسیم بر صفر نمی‌شه رفیق.');
      v = op === '*' ? v * r : op === '/' ? v / r : v % r;
    }
    return v;
  }
  function parsePower() {
    const base = parseUnary();
    if (peek() === '^') { pos++; return base ** parsePower(); }
    return base;
  }
  function parseUnary() {
    if (peek() === '-') { pos++; return -parseUnary(); }
    if (peek() === '+') { pos++; return parseUnary(); }
    return parseAtom();
  }
  function parseAtom() {
    if (peek() === '(') {
      pos++;
      const v = parseExpr();
      if (peek() !== ')') throw new Error('پرانتز رو ببند رفیق.');
      pos++;
      return v;
    }
    const num = src.slice(pos).match(/^\d+(\.\d+)?|^\.\d+/);
    if (num) { pos += num[0].length; return Number(num[0]); }
    const word = src.slice(pos).match(/^[a-z]+/);
    if (word) {
      const name = word[0];
      pos += name.length;
      if (name === 'pi') return Math.PI;
      if (name === 'e') return Math.E;
      if (FUNCS[name]) {
        if (peek() !== '(') throw new Error(`تابع ${name} پرانتز می‌خواد رفیق؛ مثلاً ${name}(۹۰)`);
        pos++;
        const v = parseExpr();
        if (peek() !== ')') throw new Error('پرانتز رو ببند رفیق.');
        pos++;
        return FUNCS[name](v);
      }
      throw new Error(`«${name}» رو نمی‌شناسم رفیق؛ تابع‌ها: sin cos tan log ln sqrt`);
    }
    throw new Error('عبارت رو درست بنویس رفیق؛ مثلاً: ۲+۳*۴');
  }
  const result = parseExpr();
  if (pos !== src.length) throw new Error('عبارت رو درست بنویس رفیق؛ مثلاً: ۲+۳*۴');
  if (!Number.isFinite(result)) throw new Error('نتیجه معتبر نشد رفیق؛ ورودی‌ها رو بررسی کن.');
  return result;
}

const TZ_CITIES = {
  tehran: ['تهران', 'Asia/Tehran', 3.5], 'تهران': ['تهران', 'Asia/Tehran', 3.5],
  dubai: ['دبی', 'Asia/Dubai', 4], 'دبی': ['دبی', 'Asia/Dubai', 4],
  istanbul: ['استانبول', 'Europe/Istanbul', 3], 'استانبول': ['استانبول', 'Europe/Istanbul', 3],
  kabul: ['کابل', 'Asia/Kabul', 4.5], 'کابل': ['کابل', 'Asia/Kabul', 4.5],
  karachi: ['کراچی', 'Asia/Karachi', 5], delhi: ['دهلی', 'Asia/Kolkata', 5.5],
  beijing: ['پکن', 'Asia/Shanghai', 8], tokyo: ['توکیو', 'Asia/Tokyo', 9], 'توکیو': ['توکیو', 'Asia/Tokyo', 9],
  sydney: ['سیدنی', 'Australia/Sydney', 10],
  moscow: ['مسکو', 'Europe/Moscow', 3], 'مسکو': ['مسکو', 'Europe/Moscow', 3],
  berlin: ['برلین', 'Europe/Berlin', 1], 'برلین': ['برلین', 'Europe/Berlin', 1],
  paris: ['پاریس', 'Europe/Paris', 1], london: ['لندن', 'Europe/London', 0], 'لندن': ['لندن', 'Europe/London', 0],
  utc: ['UTC', 'UTC', 0],
  newyork: ['نیویورک', 'America/New_York', -5], 'نیویورک': ['نیویورک', 'America/New_York', -5],
  toronto: ['تورنتو', 'America/Toronto', -5],
  losangeles: ['لس‌آنجلس', 'America/Los_Angeles', -8], 'لس‌آنجلس': ['لس‌آنجلس', 'America/Los_Angeles', -8],
  vancouver: ['ونکوور', 'America/Vancouver', -8],
};
function resolveTz(name) {
  const key = String(name || '').trim().toLowerCase().replace(/[\s_-]+/g, '');
  if (TZ_CITIES[key]) return TZ_CITIES[key];
  const raw = String(name || '').trim();
  if (/^[A-Za-z]+\/[A-Za-z_]+$/.test(raw)) return [raw, raw, null];
  throw new Error('شهر رو نمی‌شناسم رفیق؛ مثلاً: tehran london dubai tokyo newyork یا Asia/Tehran');
}
function tzOffsetMinutes(tz, fallbackHours, date = new Date()) {
  try {
    const parts = new Intl.DateTimeFormat('en-US', {
      timeZone: tz, hourCycle: 'h23',
      year: 'numeric', month: '2-digit', day: '2-digit',
      hour: '2-digit', minute: '2-digit', second: '2-digit',
    }).formatToParts(date);
    const get = (t) => Number(parts.find((p) => p.type === t).value);
    const asUtc = Date.UTC(get('year'), get('month') - 1, get('day'), get('hour') % 24, get('minute'), get('second'));
    return Math.round((asUtc - date.getTime()) / 60000);
  } catch {
    if (fallbackHours == null) throw new Error('این منطقه زمانی رو نمی‌شناسم رفیق.');
    return Math.round(fallbackHours * 60);
  }
}
function timeInTz(tz, fallbackHours, date = new Date()) {
  try {
    return new Intl.DateTimeFormat('en-GB', {
      timeZone: tz, hour: '2-digit', minute: '2-digit', hourCycle: 'h23',
    }).format(date);
  } catch {
    const shifted = new Date(date.getTime() + tzOffsetMinutes(tz, fallbackHours, date) * 60000);
    return `${String(shifted.getUTCHours()).padStart(2, '0')}:${String(shifted.getUTCMinutes()).padStart(2, '0')}`;
  }
}
const parseClock = (raw) => {
  const m = toLatinDigits(raw).trim().match(/^(\d{1,3}):([0-5]\d)(?::([0-5]\d))?$/);
  if (!m) throw new Error('ساعت رو این‌جوری بنویس: ۱۴:۳۰');
  return Number(m[1]) * 60 + Number(m[2]) + Number(m[3] || 0) / 60;
};
const fmtClock = (minutes) => {
  const total = Math.round(minutes);
  const sign = total < 0 ? '−' : '';
  const abs = Math.abs(total);
  return `${sign}${faDigits(String(Math.floor(abs / 60)).padStart(2, '0'))}:${faDigits(String(abs % 60).padStart(2, '0'))}`;
};
function parseAnyDate(raw) {
  const text = toLatinDigits(raw).trim();
  const iso = text.match(/^(\d{4})-(\d{2})-(\d{2})(?:[T ](\d{2}):(\d{2})(?::(\d{2}))?)?/);
  if (iso && Number(iso[1]) > 1700) {
    return { date: new Date(Date.UTC(+iso[1], +iso[2] - 1, +iso[3], +(iso[4] || 0), +(iso[5] || 0), +(iso[6] || 0))), jalali: null };
  }
  const j = parseJalali(text.split(/\s+/)[0]);
  const g = jalaliToGregorian(j.jy, j.jm, j.jd);
  return { date: new Date(Date.UTC(g.gy, g.gm - 1, g.gd)), jalali: j };
}
function isoWeek(date) {
  const d = new Date(Date.UTC(date.getUTCFullYear(), date.getUTCMonth(), date.getUTCDate()));
  const day = d.getUTCDay() || 7;
  d.setUTCDate(d.getUTCDate() + 4 - day);
  const yearStart = new Date(Date.UTC(d.getUTCFullYear(), 0, 1));
  return { week: Math.ceil(((d - yearStart) / 86400000 + 1) / 7), year: d.getUTCFullYear(), weekday: day };
}
function relativeFa(targetMs, nowMs = Date.now()) {
  const diffSec = Math.round((targetMs - nowMs) / 1000);
  const abs = Math.abs(diffSec);
  const units = [[31536000, 'سال'], [2592000, 'ماه'], [604800, 'هفته'], [86400, 'روز'],
    [3600, 'ساعت'], [60, 'دقیقه'], [1, 'ثانیه']];
  if (abs < 45) return 'همین الان';
  for (const [sec, label] of units) {
    if (abs >= sec) {
      const value = Math.round(abs / sec);
      return diffSec > 0 ? `${fmtNum(value, 0)} ${label} دیگه` : `${fmtNum(value, 0)} ${label} پیش`;
    }
  }
  return 'همین الان';
}
const FA_FIRST_EXTRA = ['آرش', 'نیلوفر', 'کیان', 'ترانه', 'پارسا', 'شیما', 'بابک', 'دریا', 'رامین', 'الهام',
  'سهراب', 'مهسا', 'فرهاد', 'آناهیتا', 'کوروش', 'یاسمین', 'داریوش', 'پرستو', 'بهنام', 'رویا'];
const FA_LAST_EXTRA = ['قاسمی', 'کریمی', 'رحیمی', 'عزیزی', 'جلالی', 'نوری', 'حیدری', 'محمودی', 'زارعی', 'مرادی'];
const gcdBig = (a, b) => (b === 0 ? Math.abs(a) : gcdBig(b, a % b));

// ---------- Registry ----------
const INSTANT_GROUPS = [
  ['text', '📝 متن'],
  ['dev', '🧑‍💻 توسعه‌دهنده'],
  ['calc', '🧮 ماشین‌حساب'],
  ['finance', '💰 مالی و کسب‌وکار'],
  ['date', '📅 تاریخ و زمان'],
  ['design', '🎨 رنگ و طراحی'],
  ['random', '🎲 شانسی'],
  ['social', '📱 شبکه اجتماعی'],
  ['security', '🛡 امنیت و حریم'],
];
const T = (id, title, group, aliases, usage, run, needsArgs = true) =>
  ({ id, title, group, aliases, usage, run, needsArgs });
const arg = (input, args) => (String(args || '').trim() ? args : input);
const need = (v, usage) => { if (!String(v ?? '').trim()) throw new Error(usage); return v; };

const INSTANT_TOOLS = [
  // --- text (panel: run on stored input; command: args) ---
  T('text.analyze', '📊 تحلیل متن', 'text', 'تحلیل شمارش کلمه نویسه جمله خواندن', 'متن رو بفرست', (i, a) => analyzeText(need(arg(i, a), 'متن رو بفرست رفیق.')), false),
  T('text.reverse_lines', '↩️ برعکس خط‌ها', 'text', 'برعکس خط', 'متن رو بفرست', (i, a) => lines(arg(i, a)).reverse().join('\n'), false),
  T('text.remove_empty', '🧹 حذف خط خالی', 'text', 'خط خالی', 'متن رو بفرست', (i, a) => lines(arg(i, a)).filter((l) => l.trim()).join('\n'), false),
  T('text.trim', '✂️ حذف فاصله اضافه', 'text', 'فاصله trim', 'متن رو بفرست', (i, a) => lines(arg(i, a)).map((l) => l.trim().replace(/[ \t\u00a0]+/g, ' ')).join('\n').trim(), false),
  T('text.strip_html', '🏷 حذف تگ HTML', 'text', 'html تگ', 'متن رو بفرست', (i, a) => htmlEntitiesDecode(String(arg(i, a)).replace(/<[^>]*>/g, ' ')).replace(/[ \t\u00a0]+/g, ' ').trim(), false),
  T('text.smart_quotes', '❝ گیومه هوشمند', 'text', 'گیومه کوتیشن', 'متن رو بفرست', (i, a) => String(arg(i, a)).replace(/"([^"]*)"/g, '«$1»').replace(/'([^']*)'/g, '‹$1›'), false),
  T('text.extract_numbers', '🔢 استخراج عددها', 'text', 'عدد استخراج', 'متن رو بفرست', (i, a) => uniqJoin(String(arg(i, a)).match(/[0-9۰-۹٠-٩]+(?:[.,٫٬][0-9۰-۹٠-٩]+)*/g) || [], 'عددی پیدا نشد.'), false),
  T('text.extract_phones', '📱 استخراج شماره تماس', 'text', 'شماره تلفن موبایل استخراج', 'متن رو بفرست', (i, a) => uniqJoin(toLatinDigits(arg(i, a)).match(/(?:\+98|0098|0)?9\d{9}\b|\b0\d{10}\b/g) || [], 'شماره‌ای پیدا نشد.'), false),
  T('text.extract_mentions', '＠ استخراج منشن', 'text', 'منشن استخراج', 'متن رو بفرست', (i, a) => uniqJoin(String(arg(i, a)).match(/@[\w.]+/g) || [], 'منشنی پیدا نشد.'), false),
  T('text.shuffle_lines', '🔀 به‌هم‌ریختن خط‌ها', 'text', 'شانسی خط shuffle', 'متن رو بفرست', (i, a) => {
    const arr = lines(arg(i, a)).filter((l) => l.trim());
    for (let k = arr.length - 1; k > 0; k--) { const j = randInt(0, k); [arr[k], arr[j]] = [arr[j], arr[k]]; }
    return arr.join('\n');
  }, false),
  T('text.line_numbers', '🔢 شماره‌گذاری خط‌ها', 'text', 'شماره خط', 'متن رو بفرست', (i, a) => lines(arg(i, a)).map((l, k) => `${faDigits(k + 1)}. ${l}`).join('\n'), false),
  T('text.find_replace', '🔁 پیدا و جایگزین', 'text', 'جایگزین replace', 'این‌جوری بنویس: قدیمی => جدید\nبعد متن رو با | جدا کن: قدیمی => جدید | متن', (i, a) => {
    const src = String(arg(i, a));
    const m = src.match(/^([\s\S]*?)\s*=>\s*([\s\S]*?)(?:\s*\|\s*([\s\S]*))?$/);
    if (!m || !m[1]) throw new Error('این‌جوری بنویس: قدیمی => جدید | متن');
    const body = m[3] ?? i;
    if (!String(body).trim()) throw new Error('متن رو هم بعد از | بنویس رفیق.');
    return String(body).split(m[1]).join(m[2]);
  }),
  T('text.diff', '⚖️ مقایسه دو متن', 'text', 'مقایسه diff تفاوت', 'دو متن رو با خط --- جدا کن', (i, a) => {
    const parts = String(arg(i, a)).split(/\n---\n/);
    if (parts.length < 2) throw new Error('دو متن رو با یه خط --- از هم جدا کن رفیق.');
    return diffLines(parts[0], parts.slice(1).join('\n---\n'));
  }),
  T('text.lorem', '📄 متن نمونه', 'text', 'لورم lorem نمونه', 'تعداد پاراگراف رو بنویس؛ مثلاً: ۲ — برای انگلیسی: 2 en', (i, a) => {
    const raw = String(arg(i, a));
    const numM = toLatinDigits(raw).match(/\d+(?:\.\d+)?/);
    const count = Math.min(10, Math.max(1, Math.trunc(numM ? Number(numM[0]) : 1)));
    const fa = !/(\ben\b|english|انگلیسی)/i.test(raw);
    return Array.from({ length: count }, () => (fa ? LOREM_FA : LOREM_EN)).join('\n\n');
  }),
  ...Object.entries({ upper: '🔠 حروف بزرگ', lower: '🔡 حروف کوچک', title: '🔤 Title Case', sentence: '✍️ Sentence case', camel: '🐪 camelCase', pascal: '🐫 PascalCase', snake: '🐍 snake_case', kebab: '🍢 kebab-case', constant: '📌 CONSTANT_CASE', dot: '⚫ dot.case', path: '🛤 path/case' })
    .map(([key, title]) => T(`text.case_${key}`, title, 'text', `case ${key} حروف`, 'متن رو بفرست', (i, a) => CASES[key](arg(i, a)), false)),
  ...Object.entries({ bold: '𝗕 متن بولد', italic: '𝘐 متن ایتالیک', bubble: 'Ⓑ متن حبابی', smallcaps: 'ꜱᴍᴀʟʟ متن کوچک', strike: 'S̶ متن خط‌خورده', upside: '∀ متن وارونه' })
    .map(([key, title]) => T(`text.fancy_${key}`, title, 'text', `fancy ${key} فانتزی`, 'متن رو بفرست', (i, a) => FANCY[key](arg(i, a)), false)),
  T('text.fancy_plain', '🧹 فانتزی به ساده', 'text', 'fancy plain ساده', 'متن رو بفرست', (i, a) => fancyToPlain(arg(i, a)), false),
  T('text.words_fa', '🔤 عدد به حروف', 'text', 'عدد حروف تومان', 'عدد رو بنویس؛ مثلاً: ۱۲۵۰۰۰', (i, a) => {
    const raw = String(arg(i, a)).trim();
    const n = parseNum(raw);
    return `${numberToWordsFa(n)}${/تومان/.test(raw) ? ' تومان' : /ریال/.test(raw) ? ' ریال' : ''}`;
  }),

  // --- developer ---
  T('dev.hash', '🔐 هش SHA-256', 'dev', 'hash sha256 هش', 'متن رو بفرست', (i, a) => sha256Hex(need(arg(i, a), 'متن رو بفرست رفیق.')), false),
  T('dev.hex_encode', '🔡 متن به Hex', 'dev', 'hex هگز', 'متن رو بفرست', (i, a) => [...utf8(arg(i, a))].map((b) => b.toString(16).padStart(2, '0')).join(' '), false),
  T('dev.hex_decode', '🔡 Hex به متن', 'dev', 'hex هگز', 'کد Hex رو بفرست', (i, a) => {
    const clean = String(arg(i, a)).replace(/[^0-9a-fA-F]/g, '');
    if (!clean || clean.length % 2) throw new Error('Hex معتبر نیست رفیق.');
    return fromUtf8(clean.match(/../g).map((h) => parseInt(h, 16)));
  }, false),
  T('dev.binary_encode', '0️⃣ متن به باینری', 'dev', 'binary باینری', 'متن رو بفرست', (i, a) => [...utf8(arg(i, a))].map((b) => b.toString(2).padStart(8, '0')).join(' '), false),
  T('dev.binary_decode', '1️⃣ باینری به متن', 'dev', 'binary باینری', 'کد باینری رو بفرست', (i, a) => {
    const parts = String(arg(i, a)).trim().split(/\s+/).filter(Boolean);
    if (!parts.length || parts.some((p) => !/^[01]{1,8}$/.test(p))) throw new Error('باینری معتبر نیست رفیق.');
    return fromUtf8(parts.map((p) => parseInt(p, 2)));
  }, false),
  T('dev.octal', '🔢 تبدیل مبنا', 'dev', 'مبنا octal binary hex base', 'عدد و مبنا رو بنویس؛ مثلاً: ۲۵۵ ۱۶', (i, a) => {
    const [n, base] = nums(arg(i, a));
    if (!Number.isInteger(n) || ![2, 8, 10, 16].includes(base)) throw new Error('مثلاً بنویس: ۲۵۵ ۱۶');
    return `${fmtNum(n, 0)} در مبنای ${fmtNum(base, 0)}: ${n.toString(base).toUpperCase()}`;
  }),
  T('dev.ascii', '🔤 کد ASCII', 'dev', 'ascii اسکی unicode', 'متن رو بفرست', (i, a) => [...String(arg(i, a))].map((c) => `${c} = U+${c.codePointAt(0).toString(16).toUpperCase().padStart(4, '0')} (${fmtNum(c.codePointAt(0), 0)})`).join('\n'), false),
  T('dev.base32_encode', '🔐 Base32', 'dev', 'base32', 'متن رو بفرست', (i, a) => base32Encode(arg(i, a)), false),
  T('dev.base32_decode', '🔓 رمزگشایی Base32', 'dev', 'base32', 'کد رو بفرست', (i, a) => base32Decode(arg(i, a)), false),
  T('dev.rot13', '🔄 ROT13', 'dev', 'rot13 سزار', 'متن رو بفرست', (i, a) => String(arg(i, a)).replace(/[A-Za-z]/g, (c) => {
    const base = c <= 'Z' ? 65 : 97;
    return String.fromCharCode(base + (c.charCodeAt(0) - base + 13) % 26);
  }), false),
  T('dev.morse_encode', '📡 مورس', 'dev', 'morse مورس', 'متن انگلیسی رو بفرست', (i, a) => morseEncode(arg(i, a)) || 'چیزی برای مورس پیدا نشد.', false),
  T('dev.morse_decode', '📡 رمزگشایی مورس', 'dev', 'morse مورس', 'کد مورس رو بفرست', (i, a) => morseDecode(arg(i, a)), false),
  T('dev.html_entities', '🏷 HTML Entities', 'dev', 'html entities', 'متن رو بفرست', (i, a) => htmlEntitiesEncode(arg(i, a)), false),
  T('dev.html_decode', '🏷 رمزگشایی HTML', 'dev', 'html entities decode', 'متن رو بفرست', (i, a) => htmlEntitiesDecode(arg(i, a)), false),
  T('dev.url_encode', '🔗 URL Encode', 'dev', 'url encode لینک', 'متن رو بفرست', (i, a) => encodeURIComponent(arg(i, a)), false),
  T('dev.url_decode', '🔗 URL Decode', 'dev', 'url decode لینک', 'متن رو بفرست', (i, a) => { try { return decodeURIComponent(String(arg(i, a)).trim()); } catch { throw new Error('URL معتبر نیست رفیق.'); } }, false),
  T('dev.json_sort', '🗂 مرتب‌سازی کلید JSON', 'dev', 'json sort کلید', 'JSON رو بفرست', (i, a) => JSON.stringify(sortKeysDeep(parseJsonSafe(arg(i, a))), null, 2), false),
  T('dev.json_flatten', '🗂 تخت‌کردن JSON', 'dev', 'json flatten', 'JSON رو بفرست', (i, a) => JSON.stringify(flattenJson(parseJsonSafe(arg(i, a))), null, 2), false),
  T('dev.json_unflatten', '🗂 بازکردن JSON تخت', 'dev', 'json unflatten', 'JSON تخت رو بفرست', (i, a) => JSON.stringify(unflattenJson(parseJsonSafe(arg(i, a))), null, 2), false),
  T('dev.json_escape', '🗂 Escape JSON', 'dev', 'json escape', 'متن رو بفرست', (i, a) => JSON.stringify(String(arg(i, a))), false),
  T('dev.json_path', '🗂 مسیر JSON', 'dev', 'json path مسیر', 'مسیر و JSON رو با | جدا کن: user.name | {...}', (i, a) => {
    const [path, ...rest] = String(arg(i, a)).split('|');
    if (!rest.length) throw new Error('مسیر و JSON رو با | جدا کن رفیق.');
    const value = jsonPathGet(parseJsonSafe(rest.join('|').trim()), path.trim());
    return typeof value === 'string' ? value : JSON.stringify(value, null, 2);
  }),
  T('dev.url_parse', '🔗 تجزیه لینک', 'dev', 'url parse لینک query', 'لینک رو بفرست', (i, a) => {
    let url;
    try { url = new URL(String(arg(i, a)).trim()); } catch { throw new Error('لینک معتبر نیست رفیق.'); }
    const params = [...url.searchParams.entries()].map(([k, v]) => `· ${k} = ${v}`);
    return [`پروتکل: ${url.protocol}`, `دامنه: ${url.hostname}`, `مسیر: ${url.pathname}`,
      params.length ? `پارامترها:\n${params.join('\n')}` : 'پارامتری نداره.'].join('\n');
  }, false),
  T('dev.utm_build', '🔗 ساخت لینک UTM', 'dev', 'utm لینک تبلیغ', 'لینک و منبع و کمپین رو بنویس: https://site.ir instagram sale', (i, a) => {
    const [link, source, medium, campaign] = String(arg(i, a)).trim().split(/\s+/);
    if (!link || !source) throw new Error('لینک و منبع رو بنویس رفیق؛ مثلاً: https://site.ir instagram');
    let url;
    try { url = new URL(link); } catch { throw new Error('لینک معتبر نیست رفیق.'); }
    url.searchParams.set('utm_source', source);
    if (medium) url.searchParams.set('utm_medium', medium);
    if (campaign) url.searchParams.set('utm_campaign', campaign);
    return url.toString();
  }),
  T('dev.timestamp', '⏱ تبدیل Timestamp', 'dev', 'timestamp زمان یونیکس', 'عدد timestamp یا تاریخ (شمسی/میلادی) رو بنویس', (i, a) => {
    const raw = String(arg(i, a)).trim();
    if (/^[+-]?[0-9۰-۹٠-٩]+(?:\.[0-9۰-۹٠-٩]+)?$/.test(raw)) {
      let sec = parseNum(raw);
      if (Math.abs(sec) > 1e11) sec = Math.floor(sec / 1000); /* milliseconds */
      const date = new Date(sec * 1000);
      if (Number.isNaN(date.getTime())) throw new Error('timestamp معتبر بنویس رفیق.');
      const j = gregorianToJalali(date.getUTCFullYear(), date.getUTCMonth() + 1, date.getUTCDate());
      return `Timestamp (ثانیه): ${faDigits(Math.floor(sec))}\nمیلادی: ${date.toISOString()}\nشمسی: ${fmtJalali(j)}`;
    }
    let date;
    try { date = parseAnyDate(raw).date; }
    catch { date = new Date(toLatinDigits(raw)); }
    if (Number.isNaN(date.getTime())) throw new Error('timestamp یا تاریخ معتبر بنویس رفیق.');
    const j = gregorianToJalali(date.getUTCFullYear(), date.getUTCMonth() + 1, date.getUTCDate());
    return `Timestamp (ثانیه): ${faDigits(Math.floor(date.getTime() / 1000))}\nمیلادی: ${date.toISOString()}\nشمسی: ${fmtJalali(j)}`;
  }),
  T('dev.cron', '⏰ توضیح Cron', 'dev', 'cron کرون زمان‌بندی', 'عبارت کرون رو بنویس؛ مثلاً: 30 8 * * 6', (i, a) => cronExplain(arg(i, a))),
  T('dev.subnet', '🌐 محاسبه Subnet', 'dev', 'subnet cidr شبکه ip', 'CIDR رو بنویس؛ مثلاً: 192.168.1.0/24', (i, a) => subnetInfo(arg(i, a))),
  T('dev.ip_convert', '🌐 تبدیل IP', 'dev', 'ip تبدیل', 'IP یا عدد رو بنویس', (i, a) => {
    const raw = String(arg(i, a)).trim();
    return raw.includes('.') ? `عدد: ${ipToInt(raw)}\nHex: 0x${ipToInt(raw).toString(16).toUpperCase()}` : `IP: ${intToIp(parseNum(raw) >>> 0)}`;
  }),
  T('dev.chmod', '🔐 مجوز فایل chmod', 'dev', 'chmod مجوز', 'مثلاً بنویس: 755', (i, a) => chmodInfo(arg(i, a))),
  T('dev.semver', '🏷 نسخه SemVer', 'dev', 'semver نسخه', 'یک یا دو نسخه بنویس؛ مثلاً: 1.2.3 1.10.0', (i, a) => semverInfo(arg(i, a))),
  T('dev.nanoid', '🆔 ساخت NanoID', 'dev', 'nanoid آیدی', 'طول رو بنویس (اختیاری)', (i, a) => {
    const len = Math.min(64, Math.max(4, Math.trunc(parseNum(String(arg(i, a)).trim() || '21'))));
    const chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789_-';
    const buf = new Uint32Array(len); crypto.getRandomValues(buf);
    return [...buf].map((n) => chars[n % chars.length]).join('');
  }, false),
  T('dev.regex', '🧪 تست Regex', 'dev', 'regex رگکس الگو', 'این‌جوری بنویس: /الگو/flags متن', (i, a) => regexTest(arg(i, a))),
];

INSTANT_TOOLS.push(
  // --- calculators ---
  ...Object.entries(UNITS).map(([kind, { label }]) =>
    T(`calc.unit_${kind}`, `📐 تبدیل ${label}`, 'calc', `تبدیل واحد ${label} unit`, 'مثلاً بنویس: ۱۰ km به mi', (i, a) => convertUnit(kind, arg(i, a)))),
  T('calc.unit_temp', '🌡 تبدیل دما', 'calc', 'دما سانتی فارنهایت کلوین', 'مثلاً بنویس: ۱۰۰ c به f', (i, a) => convertTemp(arg(i, a))),
  T('calc.percent', '٪ درصد', 'calc', 'درصد percent', 'دو عدد بنویس: بخش کل؛ مثلاً: ۲۵ ۲۰۰', (i, a) => {
    const [part, whole] = nums(arg(i, a));
    if (!whole) throw new Error('دو عدد بنویس رفیق: بخش کل');
    return `${fmtNum(part)} از ${fmtNum(whole)} یعنی ${fmtNum(part / whole * 100, 2)}٪`;
  }),
  T('calc.percent_change', '٪ تغییر درصدی', 'calc', 'درصد تغییر رشد', 'عدد قدیم و جدید رو بنویس', (i, a) => {
    const [oldV, newV] = nums(arg(i, a));
    if (!oldV) throw new Error('عدد قدیم و جدید رو بنویس رفیق.');
    const change = (newV - oldV) / Math.abs(oldV) * 100;
    return `${change >= 0 ? '📈 افزایش' : '📉 کاهش'} ${fmtNum(Math.abs(change), 2)}٪`;
  }),
  T('calc.percent_of', '٪ درصدی از عدد', 'calc', 'درصد عدد', 'درصد و عدد رو بنویس؛ مثلاً: ۲۰ ۵۰۰', (i, a) => {
    const [pct, value] = nums(arg(i, a));
    return `${fmtNum(pct)}٪ از ${fmtNum(value)} = ${fmtNum(pct / 100 * value)}`;
  }),
  T('calc.ratio', '⚖️ نسبت و تناسب', 'calc', 'نسبت تناسب ratio', 'سه عدد بنویس: a b c تا x پیدا بشه (a:b = c:x)', (i, a) => {
    const [x, y, z] = nums(arg(i, a));
    if (!x) throw new Error('سه عدد بنویس رفیق.');
    return `${fmtNum(x)} : ${fmtNum(y)} = ${fmtNum(z)} : ${fmtNum(y * z / x)}`;
  }),
  T('calc.aspect', '🖼 نسبت ابعاد', 'calc', 'نسبت ابعاد aspect رزولوشن', 'عرض و ارتفاع رو بنویس؛ مثلاً: ۱۹۲۰ ۱۰۸۰', (i, a) => {
    const [w, h] = nums(arg(i, a));
    if (!w || !h) throw new Error('عرض و ارتفاع رو بنویس رفیق.');
    const g = gcd(Math.round(w), Math.round(h));
    return `نسبت: ${fmtNum(w / g, 0)}:${fmtNum(h / g, 0)}\nاعشاری: ${fmtNum(w / h, 3)}\nمگاپیکسل: ${fmtNum(w * h / 1e6, 2)}`;
  }),
  T('calc.dpi', '🖨 DPI چاپ', 'calc', 'dpi چاپ پیکسل', 'پیکسل و اینچ رو بنویس؛ مثلاً: ۳۰۰۰ ۱۰', (i, a) => {
    const [px, inch] = nums(arg(i, a));
    if (!inch) throw new Error('پیکسل و اندازه به اینچ رو بنویس رفیق.');
    return `DPI: ${fmtNum(px / inch, 0)}`;
  }),
  T('calc.bmi', '⚖️ شاخص BMI', 'calc', 'bmi وزن قد چاقی', 'وزن (کیلو) و قد (سانتی‌متر) رو بنویس', (i, a) => {
    const [kg, cm] = nums(arg(i, a));
    if (!kg || !cm) throw new Error('وزن و قد رو بنویس رفیق؛ مثلاً: ۷۰ ۱۷۵');
    const bmi = kg / (cm / 100) ** 2;
    const label = bmi < 18.5 ? 'کم‌وزن' : bmi < 25 ? 'طبیعی ✅' : bmi < 30 ? 'اضافه‌وزن' : 'چاقی';
    return `BMI: ${fmtNum(bmi, 1)}\nوضعیت: ${label}\n(فقط یه شاخص کلیه، تشخیص پزشکی نیست)`;
  }),
  T('calc.average', '📊 میانگین', 'calc', 'میانگین average آمار', 'عددها رو با فاصله بنویس', (i, a) => {
    const list = nums(arg(i, a));
    if (!list.length) throw new Error('عددها رو بنویس رفیق.');
    const sorted = [...list].sort((x, y) => x - y);
    const mid = sorted.length % 2 ? sorted[(sorted.length - 1) / 2] : (sorted[sorted.length / 2 - 1] + sorted[sorted.length / 2]) / 2;
    return [`تعداد: ${fmtNum(list.length, 0)}`, `مجموع: ${fmtNum(list.reduce((s, x) => s + x, 0))}`,
      `میانگین: ${fmtNum(list.reduce((s, x) => s + x, 0) / list.length)}`, `میانه: ${fmtNum(mid)}`,
      `کمترین: ${fmtNum(sorted[0])} · بیشترین: ${fmtNum(sorted[sorted.length - 1])}`].join('\n');
  }),
  T('calc.prime', '🔢 عدد اول', 'calc', 'اول prime', 'عدد رو بنویس', (i, a) => {
    const n = Math.trunc(parseNum(arg(i, a)));
    return isPrime(n) ? `${fmtNum(n, 0)} اوله ✅` : `${fmtNum(n, 0)} اول نیست.`;
  }),
  T('calc.gcd_lcm', '🔢 ب.م.م و ک.م.م', 'calc', 'gcd lcm مقسوم مضرب', 'دو عدد بنویس', (i, a) => {
    const [x, y] = nums(arg(i, a)).map(Math.trunc);
    if (!x || !y) throw new Error('دو عدد صحیح بنویس رفیق.');
    const g = gcd(x, y);
    return `ب.م.م: ${fmtNum(g, 0)}\nک.م.م: ${fmtNum(Math.abs(x * y) / g, 0)}`;
  }),
  T('calc.factorial', '🔢 فاکتوریل', 'calc', 'فاکتوریل factorial', 'عدد رو بنویس (تا ۱۷۰)', (i, a) => {
    const n = Math.trunc(parseNum(arg(i, a)));
    if (n < 0 || n > 170) throw new Error('بین ۰ تا ۱۷۰ بنویس رفیق.');
    let r = 1;
    for (let k = 2; k <= n; k++) r *= k;
    return `${fmtNum(n, 0)}! = ${fmtNum(r, 0)}`;
  }),
  T('calc.quadratic', '📐 معادله درجه دو', 'calc', 'معادله درجه دو quadratic', 'a b c رو بنویس', (i, a) => {
    const [x, y, z] = nums(arg(i, a));
    if (!x) throw new Error('سه ضریب a b c رو بنویس رفیق.');
    const d = y * y - 4 * x * z;
    if (d < 0) return 'ریشه حقیقی نداره.';
    if (d === 0) return `ریشه مضاعف: ${fmtNum(-y / (2 * x))}`;
    return `ریشه‌ها: ${fmtNum((-y + Math.sqrt(d)) / (2 * x))} و ${fmtNum((-y - Math.sqrt(d)) / (2 * x))}`;
  }),
  T('calc.roman', '🏛 عدد رومی', 'calc', 'رومی roman', 'عدد یا رومی رو بنویس؛ مثلاً: ۲۰۲۶ یا MMXXVI', (i, a) => {
    const raw = String(arg(i, a)).trim();
    return /^[0-9۰-۹]+$/.test(raw) ? toRoman(Math.trunc(parseNum(raw))) : fmtNum(fromRoman(raw), 0);
  }),
  T('calc.fuel', '⛽ هزینه سوخت', 'calc', 'سوخت بنزین مصرف', 'مسافت (کیلومتر)، مصرف (لیتر در ۱۰۰) و قیمت هر لیتر رو بنویس', (i, a) => {
    const [km, per100, price] = nums(arg(i, a));
    if (!km || !per100) throw new Error('مسافت و مصرف رو بنویس رفیق.');
    const liters = km * per100 / 100;
    return `سوخت لازم: ${fmtNum(liters, 1)} لیتر${price ? `\nهزینه: ${fmtMoney(liters * price)}` : ''}`;
  }),
  T('calc.pace', '🏃 سرعت دویدن', 'calc', 'دویدن pace سرعت', 'مسافت (کیلومتر) و زمان (دقیقه) رو بنویس', (i, a) => {
    const [km, min] = nums(arg(i, a));
    if (!km || !min) throw new Error('مسافت و زمان رو بنویس رفیق.');
    const pace = min / km;
    return `پیس: ${fmtNum(Math.floor(pace), 0)}:${faDigits(String(Math.round((pace % 1) * 60)).padStart(2, '0'))} دقیقه بر کیلومتر\nسرعت: ${fmtNum(km / (min / 60), 1)} کیلومتر بر ساعت`;
  }),

  // --- finance / business ---
  T('fin.compound', '📈 سود مرکب', 'finance', 'سود مرکب سرمایه compound', 'اصل، نرخ سالانه٪ و سال رو بنویس؛ مثلاً: ۱۰۰۰۰۰۰۰ ۲۰ ۵', (i, a) => {
    const [p, rate, years] = nums(arg(i, a));
    if (!p || rate == null || !years) throw new Error('اصل، نرخ و سال رو بنویس رفیق.');
    const total = p * (1 + rate / 100) ** years;
    return `مبلغ نهایی: ${fmtMoney(total)}\nسود: ${fmtMoney(total - p)}`;
  }),
  T('fin.simple', '📈 سود ساده', 'finance', 'سود ساده', 'اصل، نرخ سالانه٪ و سال رو بنویس', (i, a) => {
    const [p, rate, years] = nums(arg(i, a));
    if (!p || rate == null || !years) throw new Error('اصل، نرخ و سال رو بنویس رفیق.');
    const interest = p * rate / 100 * years;
    return `سود: ${fmtMoney(interest)}\nمبلغ نهایی: ${fmtMoney(p + interest)}`;
  }),
  T('fin.loan', '🏦 قسط وام', 'finance', 'وام قسط loan emi', 'مبلغ، نرخ سالانه٪ و تعداد قسط رو بنویس', (i, a) => {
    const [p, rate, months] = nums(arg(i, a));
    if (!p || rate == null || !months) throw new Error('مبلغ، نرخ و تعداد قسط رو بنویس رفیق.');
    const r = rate / 100 / 12;
    const emi = r === 0 ? p / months : p * r / (1 - (1 + r) ** -months);
    return `قسط ماهانه: ${fmtMoney(emi)}\nمجموع پرداختی: ${fmtMoney(emi * months)}\nسود کل: ${fmtMoney(emi * months - p)}`;
  }),
  T('fin.discount', '🏷 تخفیف', 'finance', 'تخفیف discount', 'قیمت و درصد تخفیف رو بنویس', (i, a) => {
    const [price, pct] = nums(arg(i, a));
    if (!price || pct == null) throw new Error('قیمت و درصد رو بنویس رفیق.');
    return `قیمت نهایی: ${fmtMoney(price * (1 - pct / 100))}\nمبلغ تخفیف: ${fmtMoney(price * pct / 100)}`;
  }),
  T('fin.vat', '🧾 مالیات بر ارزش افزوده', 'finance', 'مالیات vat ارزش افزوده', 'مبلغ و نرخ٪ رو بنویس (پیش‌فرض ۱۰٪)', (i, a) => {
    const [amount, rate = 10] = nums(arg(i, a));
    if (!amount) throw new Error('مبلغ رو بنویس رفیق.');
    return `مالیات: ${fmtMoney(amount * rate / 100)}\nمبلغ با مالیات: ${fmtMoney(amount * (1 + rate / 100))}`;
  }),
  T('fin.split_bill', '🍽 دنگی حساب', 'finance', 'دنگی تقسیم حساب split', 'مبلغ کل و تعداد نفر رو بنویس', (i, a) => {
    const [total, people] = nums(arg(i, a));
    if (!total || !people) throw new Error('مبلغ و تعداد نفر رو بنویس رفیق.');
    return `سهم هر نفر: ${fmtMoney(total / people)}`;
  }),
  T('fin.tip', '💸 انعام', 'finance', 'انعام tip', 'مبلغ و درصد انعام رو بنویس', (i, a) => {
    const [amount, pct = 10] = nums(arg(i, a));
    if (!amount) throw new Error('مبلغ رو بنویس رفیق.');
    return `انعام: ${fmtMoney(amount * pct / 100)}\nمجموع: ${fmtMoney(amount * (1 + pct / 100))}`;
  }),
  T('fin.margin', '📊 حاشیه سود', 'finance', 'حاشیه سود margin markup', 'قیمت خرید و فروش رو بنویس', (i, a) => {
    const [cost, price] = nums(arg(i, a));
    if (!cost || !price) throw new Error('قیمت خرید و فروش رو بنویس رفیق.');
    return `سود: ${fmtMoney(price - cost)}\nحاشیه سود: ${fmtNum((price - cost) / price * 100, 2)}٪\nمارک‌آپ: ${fmtNum((price - cost) / cost * 100, 2)}٪`;
  }),
  T('fin.break_even', '📊 نقطه سربه‌سر', 'finance', 'سربه سر break even', 'هزینه ثابت، قیمت فروش و هزینه متغیر هر واحد رو بنویس', (i, a) => {
    const [fixed, price, variable] = nums(arg(i, a));
    if (!fixed || price == null || variable == null || price <= variable) throw new Error('هزینه ثابت، قیمت و هزینه متغیر رو درست بنویس رفیق.');
    return `تعداد سربه‌سر: ${fmtNum(Math.ceil(fixed / (price - variable)), 0)} واحد`;
  }),
  T('fin.roi', '📊 بازده سرمایه ROI', 'finance', 'roi بازده سرمایه', 'سرمایه و سود رو بنویس', (i, a) => {
    const [invest, profit] = nums(arg(i, a));
    if (!invest) throw new Error('سرمایه و سود رو بنویس رفیق.');
    return `ROI: ${fmtNum(profit / invest * 100, 2)}٪`;
  }),
  T('fin.ads', '📣 تبلیغات CTR/CPC/CPM', 'finance', 'ctr cpc cpm تبلیغ کلیک', 'نمایش، کلیک و هزینه رو بنویس', (i, a) => {
    const [views, clicks, cost] = nums(arg(i, a));
    if (!views || clicks == null) throw new Error('نمایش و کلیک رو بنویس رفیق.');
    const out = [`CTR: ${fmtNum(clicks / views * 100, 2)}٪`];
    if (cost && clicks) out.push(`CPC: ${fmtMoney(cost / clicks)}`);
    if (cost) out.push(`CPM: ${fmtMoney(cost / views * 1000)}`);
    return out.join('\n');
  }),
  T('fin.money_convert', '💱 تومان و ریال', 'finance', 'تومان ریال تبدیل پول', 'مبلغ رو با واحد بنویس؛ مثلاً: ۵۰۰۰۰ تومان', (i, a) => {
    const raw = String(arg(i, a));
    const n = parseNum(raw);
    return /ریال/.test(raw)
      ? `${fmtMoney(n, 'ریال')} = ${fmtMoney(rialToToman(n))}\nبه حروف: ${numberToWordsFa(rialToToman(n))} تومان`
      : `${fmtMoney(n)} = ${fmtMoney(tomanToRial(n), 'ریال')}\nبه حروف: ${numberToWordsFa(n)} تومان`;
  }),

  // --- date ---
  T('date.today', '📅 امروز شمسی', 'date', 'امروز تاریخ شمسی', 'بدون ورودی', () => {
    const j = todayJalali();
    const g = jalaliToGregorian(j.jy, j.jm, j.jd);
    return `امروز: ${fmtJalali(j)}\nمیلادی: ${g.gy}-${String(g.gm).padStart(2, '0')}-${String(g.gd).padStart(2, '0')}`;
  }, false),
  T('date.jalali_to_gregorian', '📅 شمسی به میلادی', 'date', 'شمسی میلادی تبدیل تاریخ', 'تاریخ شمسی رو بنویس؛ مثلاً: ۱۴۰۳/۰۱/۰۱', (i, a) => {
    const j = parseJalali(arg(i, a));
    const g = jalaliToGregorian(j.jy, j.jm, j.jd);
    return `${fmtJalali(j)} = ${g.gy}-${String(g.gm).padStart(2, '0')}-${String(g.gd).padStart(2, '0')}`;
  }),
  T('date.gregorian_to_jalali', '📅 میلادی به شمسی', 'date', 'میلادی شمسی تبدیل تاریخ', 'تاریخ میلادی رو بنویس؛ مثلاً: 2026-03-21', (i, a) => {
    const p = toLatinDigits(arg(i, a)).trim().split(/[/\-.\s]+/).map(Number);
    if (p.length !== 3 || p.some((x) => !x)) throw new Error('تاریخ میلادی رو این‌جوری بنویس: 2026-03-21');
    return fmtJalali(gregorianToJalali(p[0], p[1], p[2]));
  }),
  T('date.age', '🎂 محاسبه سن', 'date', 'سن تولد age', 'تاریخ تولد شمسی رو بنویس؛ مثلاً: ۱۳۸۵/۰۵/۱۰', (i, a) => {
    const birth = parseJalali(arg(i, a));
    const today = todayJalali();
    let years = today.jy - birth.jy;
    let months = today.jm - birth.jm;
    let days = today.jd - birth.jd;
    if (days < 0) {
      months--;
      const pm = today.jm === 1 ? { jy: today.jy - 1, jm: 12 } : { jy: today.jy, jm: today.jm - 1 };
      days += pm.jm <= 6 ? 31 : pm.jm <= 11 ? 30 : (isLeapJalali(pm.jy) ? 30 : 29);
    }
    if (months < 0) { years--; months += 12; }
    if (years < 0) throw new Error('تاریخ تولد توی آینده‌ست رفیق.');
    const totalDays = j2d(today.jy, today.jm, today.jd) - j2d(birth.jy, birth.jm, birth.jd);
    return `سن: ${fmtNum(years, 0)} سال و ${fmtNum(months, 0)} ماه و ${fmtNum(days, 0)} روز\nمجموع روزها: ${fmtNum(totalDays, 0)} روز`;
  }),
  T('date.diff', '📅 اختلاف دو تاریخ', 'date', 'اختلاف تاریخ روز', 'دو تاریخ شمسی رو با فاصله بنویس', (i, a) => {
    const parts = String(arg(i, a)).trim().split(/\s+/);
    if (parts.length < 2) throw new Error('دو تاریخ شمسی بنویس رفیق.');
    const d1 = parseJalali(parts[0]), d2 = parseJalali(parts[1]);
    const days = Math.abs(j2d(d2.jy, d2.jm, d2.jd) - j2d(d1.jy, d1.jm, d1.jd));
    return `اختلاف: ${fmtNum(days, 0)} روز (حدود ${fmtNum(days / 30.44, 1)} ماه)`;
  }),
  T('date.add_days', '📅 افزودن روز', 'date', 'افزودن روز تاریخ', 'تاریخ شمسی و تعداد روز رو بنویس؛ مثلاً: ۱۴۰۳/۰۱/۰۱ ۳۰', (i, a) => {
    const parts = String(arg(i, a)).trim().split(/\s+/);
    if (parts.length < 2) throw new Error('تاریخ و تعداد روز رو بنویس رفیق.');
    const d = parseJalali(parts[0]);
    const result = d2j(j2d(d.jy, d.jm, d.jd) + Math.trunc(parseNum(parts[1])));
    return fmtJalali(result);
  }),
  T('date.working_days', '📅 روزهای کاری', 'date', 'روز کاری تعطیل', 'دو تاریخ شمسی رو بنویس (جمعه‌ها تعطیل حساب می‌شن)', (i, a) => {
    const parts = String(arg(i, a)).trim().split(/\s+/);
    if (parts.length < 2) throw new Error('دو تاریخ شمسی بنویس رفیق.');
    const d1 = parseJalali(parts[0]), d2 = parseJalali(parts[1]);
    let start = j2d(d1.jy, d1.jm, d1.jd), end = j2d(d2.jy, d2.jm, d2.jd);
    if (end < start) [start, end] = [end, start];
    if (end - start > 3660) throw new Error('بازه خیلی بزرگه رفیق.');
    let work = 0;
    for (let d = start; d <= end; d++) {
      const g = d2g(d);
      const dow = new Date(Date.UTC(g.gy, g.gm - 1, g.gd)).getUTCDay();
      if (dow !== 5) work++; // Friday off (Iran)
    }
    return `روزهای کاری (بدون جمعه): ${fmtNum(work, 0)} از ${fmtNum(end - start + 1, 0)} روز`;
  }),

  // --- design ---
  T('design.color', '🎨 تبدیل رنگ', 'design', 'رنگ hex rgb hsl color', 'رنگ رو بنویس؛ مثلاً: #0B4F5C', (i, a) => colorInfo(arg(i, a))),
  T('design.contrast', '🎨 کنتراست رنگ', 'design', 'کنتراست contrast wcag', 'دو رنگ بنویس؛ مثلاً: #0B4F5C #F7F0DF', (i, a) => contrastInfo(arg(i, a))),
  T('design.gradient', '🌈 گرادیان CSS', 'design', 'گرادیان gradient css', 'دو رنگ و زاویه رو بنویس؛ مثلاً: #0B4F5C #E39A2D 90', (i, a) => {
    const parts = String(arg(i, a)).trim().split(/\s+/);
    if (parts.length < 2) throw new Error('دو رنگ بنویس رفیق.');
    const angle = parts[2] ? parseNum(parts[2]) : 90;
    const hex = (c) => '#' + parseColor(c).map((x) => x.toString(16).padStart(2, '0')).join('');
    return `background: linear-gradient(${angle}deg, ${hex(parts[0])}, ${hex(parts[1])});`;
  }),
  T('design.px_rem', '📐 پیکسل و rem', 'design', 'px rem پیکسل', 'عدد و واحد رو بنویس؛ مثلاً: ۲۴ px', (i, a) => {
    const parts = String(arg(i, a)).trim().split(/\s+/);
    const value = parseNum(parts[0]);
    return /rem/i.test(parts[1] || '')
      ? `${fmtNum(value)}rem = ${fmtNum(value * 16)}px`
      : `${fmtNum(value)}px = ${fmtNum(value / 16)}rem`;
  }),
  T('design.shadow', '🌫 سایه CSS', 'design', 'سایه shadow css', 'بدون ورودی؛ یا شدت رو بنویس: ۱ تا ۳', (i, a) => {
    const level = Math.min(3, Math.max(1, Math.trunc(parseNum(String(arg(i, a)).trim() || '2'))));
    return [
      'box-shadow: 0 1px 3px rgba(0,0,0,0.12), 0 1px 2px rgba(0,0,0,0.24);',
      'box-shadow: 0 4px 14px rgba(0,0,0,0.15), 0 2px 6px rgba(0,0,0,0.10);',
      'box-shadow: 0 12px 32px rgba(0,0,0,0.22), 0 4px 12px rgba(0,0,0,0.14);',
    ][level - 1];
  }, false),
  T('design.radius', '⬜ شعاع گوشه CSS', 'design', 'border radius گوشه', 'شعاع رو بنویس؛ مثلاً: ۱۶', (i, a) => `border-radius: ${parseNum(arg(i, a))}px;`),

  // --- random ---
  T('random.number', '🎲 عدد شانسی', 'random', 'شانسی عدد random', 'بازه رو بنویس؛ مثلاً: ۱ ۱۰۰', (i, a) => {
    const [min = 1, max = 100] = nums(String(arg(i, a)).trim() || '1 100');
    return fmtNum(randInt(Math.trunc(min), Math.trunc(max)), 0);
  }, false),
  T('random.dice', '🎲 تاس', 'random', 'تاس dice شانسی', 'تعداد تاس رو بنویس (اختیاری)', (i, a) => {
    const count = Math.min(10, Math.max(1, Math.trunc(parseNum(String(arg(i, a)).trim() || '1'))));
    const rolls = Array.from({ length: count }, () => randInt(1, 6));
    return `${rolls.map((r) => faDigits(r)).join(' + ')}${count > 1 ? ` = ${fmtNum(rolls.reduce((s, x) => s + x, 0), 0)}` : ''}`;
  }, false),
  T('random.coin', '🪙 شیر یا خط', 'random', 'شیر خط سکه coin', 'بدون ورودی', () => (randInt(0, 1) ? 'شیر 🦁' : 'خط ✍️'), false),
  T('random.pick', '🎯 انتخاب شانسی', 'random', 'انتخاب شانسی قرعه pick', 'گزینه‌ها رو با | جدا کن', (i, a) => {
    const options = String(arg(i, a)).split(/[|\n]/).map((s) => s.trim()).filter(Boolean);
    if (options.length < 2) throw new Error('حداقل دو گزینه با | جدا کن رفیق.');
    return `🎯 ${options[randInt(0, options.length - 1)]}`;
  }),
  T('random.color', '🎨 رنگ شانسی', 'random', 'رنگ شانسی random', 'بدون ورودی', () => {
    const buf = new Uint8Array(3); crypto.getRandomValues(buf);
    return colorInfo('#' + [...buf].map((x) => x.toString(16).padStart(2, '0')).join(''));
  }, false),
  // --- waves 5-7: developer extras ---
  T('dev.mock_data', '🧪 داده نمونه', 'dev', 'mock داده نمونه تستی', 'تعداد ردیف رو بنویس؛ مثلاً: ۵', (i, a) => {
    const count = Math.min(50, Math.max(1, Math.trunc(parseNum(String(arg(i, a)).trim() || '5'))));
    return mockRows(count).map((r) => `${faDigits(r.id)}. ${r.name} · ${r.city} · ${faDigits(r.age)} ساله · ${r.phone}`).join('\n');
  }, false),
  T('dev.mock_json', '🧪 JSON نمونه', 'dev', 'mock json نمونه', 'تعداد رو بنویس؛ مثلاً: ۳', (i, a) => {
    const count = Math.min(20, Math.max(1, Math.trunc(parseNum(String(arg(i, a)).trim() || '3'))));
    return JSON.stringify(mockRows(count), null, 2);
  }, false),
  T('dev.mock_csv', '🧪 CSV نمونه', 'dev', 'mock csv نمونه', 'تعداد رو بنویس؛ مثلاً: ۵', (i, a) => {
    const count = Math.min(50, Math.max(1, Math.trunc(parseNum(String(arg(i, a)).trim() || '5'))));
    const rows = mockRows(count);
    return ['id,name,city,age,phone,email,amount_toman',
      ...rows.map((r) => [r.id, r.name, r.city, r.age, r.phone, r.email, r.amount_toman].join(','))].join('\n');
  }, false),
  T('dev.gitignore', '🙈 ساخت gitignore', 'dev', 'gitignore گیت', 'فناوری رو بنویس: node python react java go rust vscode macos windows', (i, a) => {
    const keys = String(arg(i, a)).toLowerCase().split(/[\s,]+/).filter(Boolean);
    const found = keys.filter((k) => GITIGNORE[k]);
    if (!found.length) throw new Error('یکی از اینا رو بنویس: node python react java go rust vscode macos windows');
    return found.map((k) => `# ${k}\n${GITIGNORE[k]}`).join('\n\n');
  }),
  T('dev.commit_msg', '📝 پیام کامیت', 'dev', 'commit کامیت گیت conventional', 'نوع و توضیح رو بنویس: feat افزودن ورود کاربر', (i, a) => {
    const raw = String(arg(i, a)).trim();
    const types = ['feat', 'fix', 'docs', 'style', 'refactor', 'test', 'chore', 'perf', 'ci', 'build'];
    const [first, ...rest] = raw.split(/\s+/);
    if (types.includes(first) && rest.length) return `${first}: ${rest.join(' ')}`;
    return `feat: ${raw}`;
  }),
  T('dev.branch_name', '🌿 اسم برنچ گیت', 'dev', 'branch برنچ گیت', 'توضیح رو بنویس؛ مثلاً: fix login bug', (i, a) => {
    const raw = String(arg(i, a)).trim().toLowerCase();
    const slug = raw.normalize('NFKD').replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '');
    if (!slug) throw new Error('اسم برنچ رو انگلیسی بنویس رفیق؛ مثلاً: fix login bug');
    return /^(feat|fix|hotfix|chore|docs|refactor)-/.test(slug) ? slug.replace('-', '/') : `feature/${slug}`;
  }),
  T('dev.http_status', '🌐 کد وضعیت HTTP', 'dev', 'http status کد وضعیت', 'کد رو بنویس؛ مثلاً: ۴۰۴', (i, a) => {
    const code = Math.trunc(parseNum(arg(i, a)));
    return HTTP_STATUS[code] ? `${faDigits(code)} — ${HTTP_STATUS[code]}`
      : `کد ${faDigits(code)} رو نمی‌شناسم رفیق؛ بازه‌ها: ۲xx موفق، ۳xx ریدایرکت، ۴xx خطای کاربر، ۵xx خطای سرور.`;
  }),
  T('dev.http_headers', '🌐 هدرهای HTTP', 'dev', 'http header هدر', 'اسم هدر رو بنویس؛ مثلاً: content-type', (i, a) => {
    const key = String(arg(i, a)).trim().toLowerCase();
    if (HTTP_HEADERS[key]) return `${key}\n${HTTP_HEADERS[key]}`;
    return Object.entries(HTTP_HEADERS).map(([k, v]) => `· ${k} — ${v}`).join('\n');
  }, false),
  T('dev.mime_lookup', '📎 نوع MIME فایل', 'dev', 'mime نوع فایل پسوند', 'پسوند رو بنویس؛ مثلاً: pdf', (i, a) => {
    const ext = String(arg(i, a)).trim().toLowerCase().replace(/^\./, '').split('.').pop();
    return MIME[ext] ? `.${ext} → ${MIME[ext]}` : `پسوند .${ext} رو نمی‌شناسم رفیق.`;
  }),
  T('dev.ascii_table', '🔤 جدول ASCII', 'dev', 'ascii جدول اسکی', 'بازه رو بنویس؛ مثلاً: ۶۵ ۹۰', (i, a) => {
    const [from = 32, to = 126] = nums(String(arg(i, a)).trim() || '32 126');
    const lo = Math.max(0, Math.trunc(from)), hi = Math.min(255, Math.trunc(to));
    if (hi < lo || hi - lo > 128) throw new Error('بازه رو کوچیک‌تر بنویس رفیق؛ مثلاً: ۶۵ ۹۰');
    const cells = [];
    for (let c = lo; c <= hi; c++) cells.push(`${faDigits(c)}=${c >= 32 && c < 127 ? String.fromCharCode(c) : '·'}`);
    return cells.join('  ');
  }, false),
  T('dev.curl_convert', '🔁 تبدیل curl', 'dev', 'curl fetch axios httpie تبدیل', 'مقصد و دستور رو بنویس:\nfetch | curl https://api.site.ir -H "Accept: application/json"', (i, a) => {
    const raw = String(arg(i, a));
    const [targetRaw, ...rest] = raw.split('|');
    const target = (rest.length ? targetRaw : 'fetch').trim().toLowerCase();
    const cmd = rest.length ? rest.join('|').trim() : raw;
    const { method, url, headers, data } = parseCurl(cmd);
    const headerJson = JSON.stringify(headers, null, 2);
    if (target === 'axios') {
      return `axios({ method: '${method.toLowerCase()}', url: '${url}', headers: ${headerJson}${data ? `, data: ${data}` : ''} })`;
    }
    if (target === 'httpie') {
      const hs = Object.entries(headers).map(([k, v]) => `${k}:'${v}'`).join(' ');
      return `http ${method} ${url} ${hs}${data ? ` --raw '${data}'` : ''}`.trim();
    }
    return `fetch('${url}', {\n  method: '${method}',\n  headers: ${headerJson}${data ? `,\n  body: ${JSON.stringify(data)}` : ''}\n})`;
  }),
  T('dev.sql_insert', '🗄 ساخت INSERT', 'dev', 'sql insert درج', 'جدول و ستون و مقدار:\nusers | name, age | علی, ۳۰', (i, a) => {
    const [table, cols, vals] = String(arg(i, a)).split('|').map((s) => s.trim());
    if (!table || !cols || !vals) throw new Error('این‌جوری بنویس: users | name, age | علی, ۳۰');
    const values = vals.split(',').map(sqlQuote).join(', ');
    return `INSERT INTO ${table} (${cols}) VALUES (${values});`;
  }),
  T('dev.sql_in', '🗄 ساخت IN', 'dev', 'sql in لیست', 'مقدارها رو با کاما جدا کن؛ مثلاً: ۱, ۲, ۳', (i, a) => {
    const vals = String(arg(i, a)).split(/[,\n]/).map((s) => s.trim()).filter(Boolean);
    if (!vals.length) throw new Error('مقدارها رو بنویس رفیق.');
    return `IN (${vals.map(sqlQuote).join(', ')})`;
  }),
  T('dev.sql_format', '🗄 مرتب‌سازی SQL', 'dev', 'sql format مرتب', 'کوئری SQL رو بفرست', (i, a) => {
    let sql = String(arg(i, a)).trim().replace(/\s+/g, ' ');
    if (!sql) throw new Error('کوئری رو بفرست رفیق.');
    for (const kw of ['SELECT', 'FROM', 'WHERE', 'GROUP BY', 'ORDER BY', 'HAVING', 'LIMIT',
                      'INSERT INTO', 'VALUES', 'UPDATE', 'SET', 'DELETE FROM', 'JOIN', 'LEFT JOIN', 'INNER JOIN']) {
      sql = sql.replace(new RegExp(`\\b${kw}\\b`, 'gi'), `\n${kw}`);
    }
    return sql.trim().replace(/\b(and|or)\b/gi, (m) => `\n  ${m.toUpperCase()}`);
  }, false),
  T('dev.yaml_json', '🔁 YAML به JSON', 'dev', 'yaml json تبدیل', 'YAML ساده رو بفرست', (i, a) =>
    JSON.stringify(yamlToJson(need(arg(i, a), 'YAML رو بفرست رفیق.')), null, 2), false),
  T('dev.json_yaml', '🔁 JSON به YAML', 'dev', 'json yaml تبدیل', 'JSON رو بفرست', (i, a) =>
    jsonToYaml(parseJsonSafe(arg(i, a))), false),
  T('dev.xml_format', '🏷 مرتب‌سازی XML', 'dev', 'xml format مرتب', 'XML رو بفرست', (i, a) =>
    formatXml(need(arg(i, a), 'XML رو بفرست رفیق.')), false),
  T('dev.xml_validate', '🏷 بررسی XML', 'dev', 'xml validate بررسی', 'XML رو بفرست', (i, a) =>
    validateXml(need(arg(i, a), 'XML رو بفرست رفیق.')), false),

  // --- social ---
  T('social.counter', '🔢 شمارش نویسه شبکه اجتماعی', 'social', 'شمارش نویسه توییت کپشن', 'متن رو بفرست', (i, a) => {
    const text = String(need(arg(i, a), 'متن رو بفرست رفیق.'));
    const chars = [...text].length;
    const line = (name, limit) => `${name}: ${faDigits(chars)} از ${faDigits(limit)} ${chars <= limit ? '✅' : '❌'}`;
    return [line('ایکس (توییت)', 280), line('کپشن اینستاگرام', 2200),
            line('لینکدین', 3000), line('تلگرام', 4096),
            `هشتگ‌ها: ${faDigits((text.match(/#[\p{L}\p{N}_]+/gu) || []).length)}`].join('\n');
  }, false),
  T('social.caption', '✍️ مرتب‌سازی کپشن', 'social', 'کپشن caption اینستا', 'کپشن رو بفرست', (i, a) => {
    let text = String(need(arg(i, a), 'کپشن رو بفرست رفیق.')).trim();
    text = text.replace(/[ \t]+\n/g, '\n').replace(/\n{3,}/g, '\n\n');
    const tags = [...new Set(text.match(/#[\p{L}\p{N}_]+/gu) || [])];
    const body = text.replace(/#[\p{L}\p{N}_]+/gu, '').replace(/[ \t]{2,}/g, ' ').trim();
    return tags.length ? `${body}\n.\n.\n.\n${tags.join(' ')}` : body;
  }, false),
  T('social.hashtags', '🏷 ساخت هشتگ', 'social', 'هشتگ hashtag', 'کلمه‌ها رو با فاصله یا کاما بنویس', (i, a) => {
    const words = String(need(arg(i, a), 'کلمه‌ها رو بنویس رفیق.'))
      .split(/[\s,،\n]+/).map((w) => w.replace(/^#/, '').trim()).filter(Boolean);
    if (!words.length) throw new Error('کلمه‌ای پیدا نشد رفیق.');
    return [...new Set(words)].map((w) => `#${w.replace(/\s+/g, '_')}`).join(' ');
  }),
  T('social.thread', '🧵 تقسیم به رشته‌پست', 'social', 'رشته thread توییت تقسیم', 'متن بلند رو بفرست (هر پست ۲۸۰ نویسه)', (i, a) => {
    const text = String(need(arg(i, a), 'متن رو بفرست رفیق.')).trim();
    const limit = 270;
    const chunks = [];
    let rest = text;
    while ([...rest].length > limit) {
      let cut = rest.slice(0, limit);
      const space = Math.max(cut.lastIndexOf(' '), cut.lastIndexOf('\n'));
      if (space > limit / 2) cut = cut.slice(0, space);
      chunks.push(cut.trim());
      rest = rest.slice(cut.length).trim();
    }
    if (rest) chunks.push(rest);
    return chunks.map((c, k) => `${faDigits(k + 1)}/${faDigits(chunks.length)}\n${c}`).join('\n\n---\n\n');
  }, false),

  // --- jellykit pending: developer / data ---
  T('dev.regex_library', '📚 کتابخانه Regex', 'dev', 'regex library الگو آماده ایمیل موبایل', 'بدون ورودی؛ یا کلیدواژه بنویس: ایمیل', (i, a) => regexLibrary(arg(i, a)), false),
  T('dev.jwt_decode', '🔐 خواندن JWT', 'dev', 'jwt decode توکن', 'توکن نمونه رو بفرست (واقعی نفرست!)', (i, a) => jwtDecodeInfo(need(arg(i, a), 'توکن رو بفرست رفیق؛ واقعی نفرست!'))),
  T('dev.sql_minify', '🗄 فشرده‌سازی SQL', 'dev', 'sql minify فشرده', 'کوئری SQL رو بفرست', (i, a) => sqlMinify(need(arg(i, a), 'کوئری رو بفرست رفیق.')), false),
  T('dev.user_agent', '🌐 تحلیل User-Agent', 'dev', 'user agent مرورگر دستگاه', 'رشته User-Agent رو بفرست', (i, a) => parseUserAgent(arg(i, a)), false),
  T('dev.unicode_inspect', '🔤 بررسی یونیکد', 'dev', 'unicode codepoint یونیکد نویسه', 'متن کوتاه رو بفرست', (i, a) => unicodeInspect(arg(i, a)), false),
  T('dev.json_typescript', '🗂 JSON به TypeScript', 'dev', 'json typescript interface تایپ', 'JSON رو بفرست', (i, a) => jsonToTypescript(need(arg(i, a), 'JSON رو بفرست رفیق.')), false),
  T('dev.curl_generate', '🌐 ساخت curl', 'dev', 'curl generate ساخت درخواست', 'این‌جوری بنویس: POST https://api.site.ir | {"name":"علی"}', (i, a) => {
    const { method, url, body } = parseHttpInput(arg(i, a));
    const linesOut = [`curl -X ${method} '${url}'`];
    if (body) linesOut.push(`  -H 'Content-Type: application/json'`, `  -d '${body.replace(/'/g, "'\\''")}'`);
    return linesOut.join(body ? ' \\\n' : '');
  }),
  T('dev.fetch_generate', '🌐 ساخت fetch', 'dev', 'fetch generate جاوااسکریپت درخواست', 'این‌جوری بنویس: GET https://api.site.ir/users', (i, a) => {
    const { method, url, body } = parseHttpInput(arg(i, a));
    const parsed = httpBodyJson(body);
    if (!body) return `const res = await fetch('${url}');\nconst data = await res.json();`;
    return `const res = await fetch('${url}', {\n  method: '${method}',\n  headers: { 'Content-Type': 'application/json' },\n  body: JSON.stringify(${parsed ? JSON.stringify(parsed, null, 2) : body})\n});\nconst data = await res.json();`;
  }),
  T('dev.axios_generate', '🌐 ساخت axios', 'dev', 'axios generate درخواست', 'این‌جوری بنویس: POST https://api.site.ir | {"a":1}', (i, a) => {
    const { method, url, body } = parseHttpInput(arg(i, a));
    const parsed = httpBodyJson(body);
    return body
      ? `const { data } = await axios.${method.toLowerCase()}('${url}', ${parsed ? JSON.stringify(parsed, null, 2) : body});`
      : `const { data } = await axios.${method.toLowerCase()}('${url}');`;
  }),
  T('dev.httpie_generate', '🌐 ساخت HTTPie', 'dev', 'httpie http generate درخواست', 'این‌جوری بنویس: GET https://api.site.ir', (i, a) => {
    const { method, url, body } = parseHttpInput(arg(i, a));
    const parsed = httpBodyJson(body);
    if (parsed && typeof parsed === 'object' && !Array.isArray(parsed)) {
      const fields = Object.entries(parsed).map(([k, v]) =>
        typeof v === 'number' || typeof v === 'boolean' ? `${k}:=${v}` : `${k}='${v}'`).join(' ');
      return `http ${method} ${url} ${fields}`;
    }
    return `http ${method} ${url}${body ? ` --raw '${body}'` : ''}`;
  }),
  T('dev.git_commands', '🌿 دستورهای Git', 'dev', 'git commands دستور گیت', 'بدون ورودی؛ یا کلیدواژه بنویس: branch', (i, a) => gitCommands(arg(i, a)), false),
  T('dev.github_url', '🐙 تحلیل لینک GitHub', 'dev', 'github url لینک گیت هاب مخزن', 'لینک گیت‌هاب رو بفرست', (i, a) => githubUrlInfo(arg(i, a))),
  T('data.csv_sql', '🗄 CSV به INSERT', 'dev', 'csv sql insert داده', 'سطر اول عنوان ستون‌ها باشه؛ اسم جدول اختیاری: table=users', (i, a) => csvToSql(need(arg(i, a), 'CSV رو بفرست رفیق.')), false),
  T('data.json_sql', '🗄 JSON به INSERT', 'dev', 'json sql insert داده', 'آرایه JSON رو بفرست؛ اسم جدول اختیاری: table=users', (i, a) => jsonToSql(need(arg(i, a), 'JSON رو بفرست رفیق.')), false),
  T('dev.html_format', '🏷 مرتب‌سازی HTML', 'dev', 'html format مرتب', 'HTML رو بفرست', (i, a) => htmlFormat(need(arg(i, a), 'HTML رو بفرست رفیق.')), false),
  T('dev.html_minify', '🏷 فشرده‌سازی HTML', 'dev', 'html minify فشرده', 'HTML رو بفرست', (i, a) => htmlMinify(need(arg(i, a), 'HTML رو بفرست رفیق.')), false),
  T('dev.css_format', '🎨 مرتب‌سازی CSS', 'dev', 'css format مرتب', 'CSS رو بفرست', (i, a) => cssFormat(need(arg(i, a), 'CSS رو بفرست رفیق.')), false),
  T('dev.css_minify', '🎨 فشرده‌سازی CSS', 'dev', 'css minify فشرده', 'CSS رو بفرست', (i, a) => cssMinify(need(arg(i, a), 'CSS رو بفرست رفیق.')), false),
  T('dev.regex_escape', '🧪 Escape برای Regex', 'dev', 'regex escape رگکس', 'متن رو بفرست', (i, a) => regexEscape(need(arg(i, a), 'متن رو بفرست رفیق.')), false),
  T('dev.regex_split', '🧪 تقسیم با Regex', 'dev', 'regex split تقسیم رگکس', 'این‌جوری بنویس: \\s+ | علی رضا محمد', (i, a) => {
    const { pattern, flags, body } = parsePatternText(arg(i, a));
    const parts = body.split(safeRegex(pattern, flags)).filter((x) => x !== '');
    return parts.length ? parts.map((p, k) => `${faDigits(k + 1)}. ${p}`).join('\n') : 'چیزی نموند رفیق.';
  }),
  T('dev.regex_extract', '🧪 استخراج با Regex', 'dev', 'regex extract استخراج گروه رگکس', 'این‌جوری بنویس: (\\d+) | قیمت ۲۵۰ و ۴۰۰', (i, a) => {
    const { pattern, flags, body } = parsePatternText(arg(i, a));
    const found = [...body.matchAll(safeRegex(pattern, flags))].slice(0, 50);
    if (!found.length) return 'مطابقتی پیدا نشد.';
    return `${fmtNum(found.length, 0)} مطابقت:\n` + found.map((m) =>
      `· ${m[0]}${m.length > 1 ? `  ← گروه‌ها: ${m.slice(1).map((g) => g ?? '∅').join('، ')}` : ''}`).join('\n');
  }),

  // --- jellykit pending: text / markdown ---
  T('text.markdown_preview', '👁 پیش‌نمایش مارک‌داون', 'text', 'markdown preview مارک داون پیش نمایش', 'متن مارک‌داون رو بفرست', (i, a) => markdownPreview(arg(i, a)), false),
  T('text.whitespace', '␣ نمایش فاصله‌ها', 'text', 'whitespace فاصله نیم فاصله تب', 'متن رو بفرست', (i, a) => whitespaceVisual(arg(i, a)), false),
  T('text.markdown_html', '🔁 مارک‌داون به HTML', 'text', 'markdown html تبدیل مارک داون', 'متن مارک‌داون رو بفرست', (i, a) => markdownToHtml(arg(i, a)), false),
  T('text.html_markdown', '🔁 HTML به مارک‌داون', 'text', 'html markdown تبدیل مارک داون', 'HTML رو بفرست', (i, a) => htmlToMarkdown(arg(i, a)), false),
  T('text.markdown_toc', '📑 فهرست مارک‌داون', 'text', 'markdown toc فهرست مارک داون', 'متن مارک‌داون رو بفرست', (i, a) => markdownToc(arg(i, a)), false),
  T('text.markdown_links', '🔗 لینک‌های مارک‌داون', 'text', 'markdown links لینک مارک داون', 'متن مارک‌داون رو بفرست', (i, a) => markdownLinks(arg(i, a)), false),
  T('text.markdown_format', '✨ مرتب‌سازی مارک‌داون', 'text', 'markdown format مرتب مارک داون', 'متن مارک‌داون رو بفرست', (i, a) => markdownFormat(arg(i, a)), false),
  T('text.duplicate_words', '🔁 کلمه‌های تکراری', 'text', 'duplicate words تکراری کلمه', 'متن رو بفرست', (i, a) => duplicateWords(arg(i, a)), false),
  T('text.repeated_phrases', '🔁 عبارت‌های تکراری', 'text', 'repeated phrases عبارت تکراری', 'متن رو بفرست', (i, a) => repeatedPhrases(arg(i, a)), false),
  T('text.markdown_diff', '⚖️ مقایسه مارک‌داون', 'text', 'markdown diff مقایسه مارک داون', 'دو متن رو با خط --- جدا کن', (i, a) => {
    const parts = String(arg(i, a)).split(/\n---\n/);
    if (parts.length < 2) throw new Error('دو متن مارک‌داون رو با یه خط --- جدا کن رفیق.');
    return diffLines(parts[0], parts.slice(1).join('\n---\n'));
  }),
  T('text.fancy_cursive', '𝒜 متن دست‌نویس فانتزی', 'text', 'fancy cursive script فانتزی دست نویس', 'متن انگلیسی رو بفرست', (i, a) => fancyCursive(arg(i, a)), false),
  // --- jellykit pending: design ---
  T('design.type_scale', '🔠 مقیاس تایپوگرافی', 'design', 'type scale تایپوگرافی فونت اندازه', 'اندازه پایه و نسبت رو بنویس؛ مثلاً: ۱۶ ۱.۲۵', (i, a) => {
    const [base = 16, ratio = 1.25] = nums(String(arg(i, a)).trim() || '16 1.25');
    if (!base || !ratio || ratio <= 1) throw new Error('اندازه پایه و نسبت بزرگ‌تر از ۱ رو بنویس رفیق.');
    const names = [['xs', -2], ['sm', -1], ['base', 0], ['lg', 1], ['xl', 2], ['2xl', 3], ['3xl', 4], ['4xl', 5]];
    return names.map(([name, step]) => {
      const px = base * ratio ** step;
      return `--text-${name}: ${px.toFixed(1)}px;  /* ${(px / 16).toFixed(3)}rem */`;
    }).join('\n');
  }, false),
  T('design.font_pairing', '🔠 جفت فونت', 'design', 'font pairing فونت وزیرمتن vazirmatn', 'بدون ورودی؛ یا کلیدواژه: فارسی', (i, a) => fontPairing(arg(i, a)), false),
  T('design.spacing', '📐 مقیاس فاصله‌گذاری', 'design', 'spacing فاصله گذاری مقیاس', 'واحد پایه رو بنویس؛ مثلاً: ۴', (i, a) => {
    const base = parseNum(String(arg(i, a)).trim() || '4');
    if (!base || base <= 0) throw new Error('واحد پایه رو بنویس رفیق؛ مثلاً: ۴');
    return [0, 1, 2, 3, 4, 6, 8, 12, 16, 24].map((step) =>
      `--space-${step}: ${base * step}px;  /* ${(base * step / 16).toFixed(3)}rem */`).join('\n');
  }, false),
  T('design.text_shadow', '🌫 سایه متن CSS', 'design', 'text shadow سایه متن css', 'رنگ یا شدت ۱ تا ۳ رو بنویس (اختیاری)', (i, a) => {
    const raw = String(arg(i, a)).trim();
    if (/^[123]$/.test(toLatinDigits(raw)) || !raw) {
      const level = Math.min(3, Math.max(1, Math.trunc(parseNum(raw || '2'))));
      return ['text-shadow: 0 1px 2px rgba(0,0,0,0.25);',
        'text-shadow: 0 2px 8px rgba(0,0,0,0.35), 0 1px 2px rgba(0,0,0,0.2);',
        'text-shadow: 0 4px 18px rgba(0,0,0,0.45), 0 2px 4px rgba(0,0,0,0.3);'][level - 1];
    }
    const [r, g, b] = parseColor(raw);
    return `text-shadow: 0 2px 10px rgba(${r}, ${g}, ${b}, 0.55), 0 1px 2px rgba(${r}, ${g}, ${b}, 0.35);`;
  }, false),
  T('design.glassmorphism', '🪟 شیشه‌ای Glassmorphism', 'design', 'glass glassmorphism شیشه ای blur', 'رنگ پایه رو بنویس (اختیاری)؛ مثلاً: #0B4F5C', (i, a) => {
    const raw = String(arg(i, a)).trim();
    const [r, g, b] = raw ? parseColor(raw) : [255, 255, 255];
    return ['background: rgba(' + `${r}, ${g}, ${b}, 0.18);`,
      'backdrop-filter: blur(14px) saturate(160%);',
      '-webkit-backdrop-filter: blur(14px) saturate(160%);',
      'border: 1px solid rgba(255, 255, 255, 0.35);',
      'border-radius: 20px;',
      'box-shadow: 0 8px 32px rgba(0, 0, 0, 0.18);'].join('\n');
  }, false),
  T('design.neumorphism', '🧊 نئومورفیسم', 'design', 'neumorphism نئومورفیسم سافت', 'رنگ پس‌زمینه رو بنویس؛ مثلاً: #E0E5EC', (i, a) => {
    const raw = String(arg(i, a)).trim() || '#E0E5EC';
    const rgb = parseColor(raw);
    return [`background: ${hexOf(rgb)};`,
      'border-radius: 24px;',
      `box-shadow: 9px 9px 18px ${hexOf(shade(rgb, -0.18))}, -9px -9px 18px ${hexOf(shade(rgb, 0.55))};`,
      '/* حالت فشرده: box-shadow inset با همون دو رنگ */'].join('\n');
  }, false),
  T('design.neo_brutalism', '🟨 نئو-بروتالیسم', 'design', 'neo brutalism بروتالیسم', 'رنگ اصلی رو بنویس (اختیاری)؛ مثلاً: #FFD23F', (i, a) => {
    const raw = String(arg(i, a)).trim();
    const bg = raw ? hexOf(parseColor(raw)) : '#FFD23F';
    return [`background: ${bg};`,
      'color: #111;',
      'border: 3px solid #111;',
      'border-radius: 0;',
      'box-shadow: 6px 6px 0 #111;',
      'font-weight: 800;'].join('\n');
  }, false),
  T('design.css_button', '🔘 دکمه CSS', 'design', 'button دکمه css', 'رنگ دکمه رو بنویس (اختیاری)؛ مثلاً: #0B4F5C', (i, a) => {
    const raw = String(arg(i, a)).trim();
    const rgb = raw ? parseColor(raw) : parseColor('#0B4F5C');
    return ['.btn {',
      `  background: ${hexOf(rgb)};`,
      '  color: #fff;',
      '  padding: 12px 28px;',
      '  border: none;',
      '  border-radius: 999px;',
      '  font: inherit;',
      '  font-weight: 700;',
      '  cursor: pointer;',
      '  transition: transform .15s ease, background .15s ease;',
      '}',
      `.btn:hover { background: ${hexOf(shade(rgb, -0.15))}; transform: translateY(-1px); }`,
      '.btn:active { transform: translateY(0); }'].join('\n');
  }, false),
  T('design.css_blob', '🫧 شکل Blob', 'design', 'blob شکل ارگانیک border radius', 'بدون ورودی؛ هر بار یه شکل شانسی', () => {
    const r = () => randInt(35, 70);
    return `border-radius: ${r()}% ${100 - r()}% ${r()}% ${100 - r()}% / ${r()}% ${r()}% ${100 - r()}% ${100 - r()}%;`;
  }, false),
  T('design.css_noise', '🌫 بافت نویز CSS', 'design', 'noise نویز بافت grain css', 'شدت رو بنویس ۱ تا ۳ (اختیاری)', (i, a) => {
    const level = Math.min(3, Math.max(1, Math.trunc(parseNum(String(arg(i, a)).trim() || '2'))));
    const opacity = [0.04, 0.08, 0.14][level - 1];
    return ['.noise::after {',
      '  content: "";',
      '  position: absolute; inset: 0;',
      '  pointer-events: none;',
      `  opacity: ${opacity};`,
      `  background-image: ${noiseDataUri(0.9, 4)};`,
      '}'].join('\n');
  }, false),
  T('design.noise_css', '🌫 نویز SVG', 'design', 'noise svg turbulence نویز بافت', 'فرکانس و اکتاو رو بنویس (اختیاری)؛ مثلاً: ۰.۸ ۴', (i, a) => {
    const [freq = 0.8, octaves = 4] = nums(String(arg(i, a)).trim() || '0.8 4');
    if (!freq || freq <= 0 || freq > 2) throw new Error('فرکانس بین ۰ تا ۲ باشه رفیق؛ مثلاً: ۰.۸');
    return `background-image: ${noiseDataUri(freq, Math.min(8, Math.max(1, Math.trunc(octaves))))};\n/* روی یه لایه با opacity کم بذارش تا بافت فیلم بده */`;
  }, false),
  T('design.clamp', '📐 clamp ریسپانسیو', 'design', 'clamp ریسپانسیو اندازه سیال', 'کمینه، بیشینه، عرض کمینه و بیشینه رو بنویس؛ مثلاً: ۱۶ ۲۴ ۳۶۰ ۱۲۸۰', (i, a) => {
    const [min, max, minVw = 360, maxVw = 1280] = nums(arg(i, a));
    if (!min || !max || max <= min || maxVw <= minVw) throw new Error('این‌جوری بنویس: ۱۶ ۲۴ ۳۶۰ ۱۲۸۰');
    const slope = (max - min) / (maxVw - minVw) * 100;
    const intercept = min - slope * minVw / 100;
    return `font-size: clamp(${min}px, ${intercept.toFixed(2)}px + ${slope.toFixed(3)}vw, ${max}px);`;
  }),
  T('design.responsive_font', '📐 فونت ریسپانسیو', 'design', 'responsive font فونت ریسپانسیو clamp', 'اندازه موبایل و دسکتاپ رو بنویس؛ مثلاً: ۱۶ ۲۰', (i, a) => {
    const [mobile, desktop] = nums(arg(i, a));
    if (!mobile || !desktop) throw new Error('دو اندازه بنویس رفیق؛ مثلاً: ۱۶ ۲۰');
    const slope = (desktop - mobile) / (1280 - 360) * 100;
    const intercept = mobile - slope * 360 / 100;
    return [`font-size: clamp(${mobile}px, ${intercept.toFixed(2)}px + ${slope.toFixed(3)}vw, ${desktop}px);`,
      `line-height: 1.7; /* برای فارسی معمولاً ۱.۷ تا ۱.۹ خوبه */`].join('\n');
  }),
  T('design.background_css', '🖼 پس‌زمینه CSS', 'design', 'background پس زمینه css گرادیان', 'یه یا دو رنگ بنویس؛ مثلاً: #0B4F5C #E39A2D', (i, a) => {
    const parts = String(arg(i, a)).trim().split(/\s+/).filter(Boolean);
    if (!parts.length) return 'background: linear-gradient(135deg, #0B4F5C, #E39A2D);\nbackground-size: cover;\nbackground-position: center;';
    if (parts.length === 1) return `background-color: ${hexOf(parseColor(parts[0]))};`;
    return `background: linear-gradient(135deg, ${hexOf(parseColor(parts[0]))}, ${hexOf(parseColor(parts[1]))});\nbackground-size: cover;\nbackground-position: center;`;
  }, false),
  T('design.pattern_css', '🔲 الگوی پس‌زمینه CSS', 'design', 'pattern الگو پس زمینه نقطه گرید', 'نوع و رنگ رو بنویس: dots #0B4F5C (dots/grid/diagonal/checker/lines)', (i, a) => {
    const parts = String(arg(i, a)).trim().split(/\s+/).filter(Boolean);
    const type = (parts[0] || 'dots').toLowerCase();
    if (!PATTERNS[type]) throw new Error('نوع الگو: dots یا grid یا diagonal یا checker یا lines');
    const color = parts[1] ? hexOf(parseColor(parts[1])) : 'rgba(0,0,0,0.12)';
    return PATTERNS[type](color);
  }, false),
  T('design.viewport', '📱 اندازه Viewport', 'design', 'viewport اندازه صفحه دستگاه موبایل', 'بدون ورودی؛ یا عرض و ارتفاع بنویس: ۳۹۰ ۸۴۴', (i, a) => {
    const raw = String(arg(i, a)).trim();
    if (!raw) {
      return ['آیفون SE: 375×667', 'آیفون ۱۴/۱۵: 390×844', 'آیفون Pro Max: 430×932',
        'گلکسی S: 360×780', 'پیکسل: 412×915', 'آیپد: 820×1180', 'لپ‌تاپ: 1366×768', 'دسکتاپ: 1920×1080',
        '', '<meta name="viewport" content="width=device-width, initial-scale=1">'].join('\n');
    }
    const [w, h] = nums(raw);
    if (!w || !h) throw new Error('عرض و ارتفاع رو بنویس رفیق.');
    const g = gcd(Math.round(w), Math.round(h));
    const kind = w < 600 ? 'موبایل 📱' : w < 1024 ? 'تبلت' : 'دسکتاپ 💻';
    return `ابعاد: ${fmtNum(w, 0)}×${fmtNum(h, 0)}\nنسبت: ${fmtNum(w / g, 0)}:${fmtNum(h / g, 0)}\nدسته: ${kind}`;
  }, false),
  T('design.grid_calc', '🔲 محاسبه گرید', 'design', 'grid گرید ستون layout', 'عرض کانتینر، ستون و فاصله رو بنویس؛ مثلاً: ۱۲۰۰ ۱۲ ۲۴', (i, a) => {
    const [container, cols, gutter = 24] = nums(arg(i, a));
    if (!container || !cols || gutter == null) throw new Error('این‌جوری بنویس: ۱۲۰۰ ۱۲ ۲۴');
    const colWidth = (container - gutter * (cols - 1)) / cols;
    if (colWidth <= 0) throw new Error('فاصله‌ها از کانتینر بزرگ‌ترن رفیق.');
    return [`عرض هر ستون: ${fmtNum(colWidth, 1)} پیکسل`,
      `مجموع فاصله‌ها: ${fmtNum(gutter * (cols - 1), 0)} پیکسل`,
      '', '.grid {',
      '  display: grid;',
      `  grid-template-columns: repeat(${Math.trunc(cols)}, 1fr);`,
      `  gap: ${gutter}px;`,
      `  max-width: ${container}px;`,
      '}'].join('\n');
  }),
  T('design.golden_ratio', '✨ نسبت طلایی', 'design', 'golden ratio نسبت طلایی فیبوناچی', 'عدد رو بنویس؛ مثلاً: ۱۰۰۰', (i, a) => {
    const n = parseNum(arg(i, a));
    if (!n) throw new Error('عدد رو بنویس رفیق.');
    const phi = (1 + Math.sqrt(5)) / 2;
    return [`φ = ${fmtNum(phi, 6)}`,
      `${fmtNum(n)} × φ = ${fmtNum(n * phi, 2)}`,
      `${fmtNum(n)} ÷ φ = ${fmtNum(n / phi, 2)}`,
      `تقسیم طلایی: ${fmtNum(n / phi, 2)} + ${fmtNum(n - n / phi, 2)}`].join('\n');
  }),
  // --- jellykit pending: calculators ---
  T('calc.scientific', '🧮 ماشین‌حساب علمی', 'calc', 'scientific علمی سینوس کسینوس لگاریتم', 'عبارت رو بنویس: ۲+۳*۴ یا sin(۹۰) (زاویه درجه‌ست)', (i, a) =>
    `${String(arg(i, a)).trim()} = ${fmtNum(scientificEval(arg(i, a)))}`),
  T('calc.cagr', '📈 رشد سالانه CAGR', 'calc', 'cagr رشد سالانه مرکب', 'مقدار شروع، پایان و سال رو بنویس', (i, a) => {
    const [start, end, years] = nums(arg(i, a));
    if (!start || !end || !years) throw new Error('شروع، پایان و سال رو بنویس رفیق.');
    return `CAGR: ${fmtNum(((end / start) ** (1 / years) - 1) * 100, 2)}٪ در سال`;
  }),
  T('calc.time_calc', '⏱ جمع و تفریق زمان', 'calc', 'زمان ساعت جمع تفریق مدت', 'این‌جوری بنویس: ۰۱:۳۰ + ۰۰:۴۵', (i, a) => {
    const expr = toLatinDigits(arg(i, a)).trim();
    const tokens = expr.match(/\d+:\d{2}(?::\d{2})?|[+-]/g) || [];
    if (tokens.length < 3 || tokens.length % 2 === 0) throw new Error('این‌جوری بنویس: ۰۱:۳۰ + ۰۰:۴۵');
    let total = parseClock(tokens[0]);
    for (let k = 1; k < tokens.length; k += 2) {
      if (!['+', '-'].includes(tokens[k])) throw new Error('فقط + و − بین ساعت‌ها بذار رفیق.');
      total += (tokens[k] === '+' ? 1 : -1) * parseClock(tokens[k + 1]);
    }
    return `نتیجه: ${fmtClock(total)}${Math.abs(total) >= 1440 ? ` (${fmtNum(Math.abs(total) / 1440, 2)} روز)` : ''}`;
  }),
  T('calc.timezone', '🌍 تبدیل منطقه زمانی', 'calc', 'timezone منطقه زمانی ساعت شهر', 'ساعت و شهرها رو بنویس: ۱۴:۰۰ tehran london', (i, a) => {
    const parts = String(arg(i, a)).trim().split(/\s+/);
    if (parts.length < 2) throw new Error('این‌جوری بنویس: ۱۴:۰۰ tehran london');
    const minutes = parseClock(parts[0]);
    const from = parts.length >= 3 ? resolveTz(parts[1]) : resolveTz('tehran');
    const to = resolveTz(parts[parts.length - 1]);
    const diff = tzOffsetMinutes(to[1], to[2]) - tzOffsetMinutes(from[1], from[2]);
    const result = minutes + diff;
    const dayNote = result >= 1440 ? ' (روز بعد)' : result < 0 ? ' (روز قبل)' : '';
    return `${fmtClock(minutes)} ${from[0]} = ${fmtClock(((result % 1440) + 1440) % 1440)} ${to[0]}${dayNote}\nاختلاف: ${fmtNum(diff / 60, 2)} ساعت`;
  }),
  T('calc.resolution', '🖥 رزولوشن و PPI', 'calc', 'resolution ppi رزولوشن پیکسل اینچ', 'عرض، ارتفاع و قطر اینچ رو بنویس؛ مثلاً: ۱۹۲۰ ۱۰۸۰ ۲۴', (i, a) => {
    const [w, h, diagonal] = nums(arg(i, a));
    if (!w || !h) throw new Error('عرض و ارتفاع رو بنویس رفیق.');
    const g = gcd(Math.round(w), Math.round(h));
    const out = [`نسبت ابعاد: ${fmtNum(w / g, 0)}:${fmtNum(h / g, 0)}`,
      `مگاپیکسل: ${fmtNum(w * h / 1e6, 2)}`];
    if (diagonal) out.push(`PPI: ${fmtNum(Math.hypot(w, h) / diagonal, 1)}`);
    return out.join('\n');
  }),
  T('calc.sip', '📈 سرمایه‌گذاری ماهانه SIP', 'calc', 'sip سرمایه گذاری ماهانه پس انداز', 'مبلغ ماهانه، نرخ سالانه٪ و سال رو بنویس', (i, a) => {
    const [monthly, rate, years] = nums(arg(i, a));
    if (!monthly || rate == null || !years) throw new Error('مبلغ ماهانه، نرخ و سال رو بنویس رفیق.');
    const months = Math.round(years * 12);
    const r = rate / 100 / 12;
    const fv = r === 0 ? monthly * months : monthly * (((1 + r) ** months - 1) / r) * (1 + r);
    return [`مجموع واریزی: ${fmtMoney(monthly * months)}`,
      `مبلغ نهایی: ${fmtMoney(fv)}`,
      `سود: ${fmtMoney(fv - monthly * months)}`].join('\n');
  }),
  T('calc.inflation', '📉 اثر تورم', 'calc', 'inflation تورم قدرت خرید', 'مبلغ، نرخ تورم٪ و سال رو بنویس', (i, a) => {
    const [amount, rate, years] = nums(arg(i, a));
    if (!amount || rate == null || !years) throw new Error('مبلغ، تورم و سال رو بنویس رفیق.');
    const future = amount * (1 + rate / 100) ** years;
    return [`برای همون قدرت خرید، ${fmtNum(years, 0)} سال دیگه لازم داری: ${fmtMoney(future)}`,
      `ارزش واقعی ${fmtMoney(amount)} بعد از این مدت: ${fmtMoney(amount / (1 + rate / 100) ** years)}`].join('\n');
  }),
  T('calc.savings_goal', '🎯 هدف پس‌انداز', 'calc', 'savings goal هدف پس انداز', 'هدف، پس‌انداز ماهانه و نرخ سالانه٪ رو بنویس', (i, a) => {
    const [goal, monthly, rate = 0] = nums(arg(i, a));
    if (!goal || !monthly) throw new Error('هدف و پس‌انداز ماهانه رو بنویس رفیق.');
    const r = rate / 100 / 12;
    let months;
    if (r === 0) months = goal / monthly;
    else {
      const ratio = goal * r / (monthly * (1 + r)) + 1;
      if (ratio <= 0) throw new Error('با این اعداد به هدف نمی‌رسی رفیق.');
      months = Math.log(ratio) / Math.log(1 + r);
    }
    return `زمان رسیدن به هدف: ${fmtNum(Math.ceil(months), 0)} ماه (حدود ${fmtNum(months / 12, 1)} سال)\nمجموع واریزی: ${fmtMoney(monthly * Math.ceil(months))}`;
  }),
  T('calc.rule72', '📈 قانون ۷۲', 'calc', 'rule 72 قانون دو برابر شدن', 'نرخ سود سالانه٪ رو بنویس', (i, a) => {
    const rate = parseNum(arg(i, a));
    if (!rate || rate <= 0) throw new Error('نرخ مثبت بنویس رفیق.');
    return `پولت حدود ${fmtNum(72 / rate, 1)} سال طول می‌کشه دو برابر بشه.\n(دقیق: ${fmtNum(Math.log(2) / Math.log(1 + rate / 100), 2)} سال)`;
  }),
  T('calc.unit_price', '🏷 مقایسه قیمت واحد', 'calc', 'unit price قیمت واحد مقایسه خرید', 'قیمت و مقدار هر دو رو بنویس: ۵۰۰۰۰ ۵۰۰ ۹۰۰۰۰ ۱۰۰۰', (i, a) => {
    const [p1, q1, p2, q2] = nums(arg(i, a));
    if (!p1 || !q1 || !p2 || !q2) throw new Error('چهار عدد بنویس رفیق: قیمت۱ مقدار۱ قیمت۲ مقدار۲');
    const u1 = p1 / q1, u2 = p2 / q2;
    const winner = Math.abs(u1 - u2) < 1e-9 ? 'برابرن ⚖️' : u1 < u2 ? 'اولی به‌صرفه‌تره ✅' : 'دومی به‌صرفه‌تره ✅';
    return [`قیمت واحد اول: ${fmtMoney(u1)}`, `قیمت واحد دوم: ${fmtMoney(u2)}`, winner].join('\n');
  }),
  T('calc.weighted_average', '📊 میانگین وزنی', 'calc', 'weighted average میانگین وزنی معدل', 'این‌جوری بنویس: ۱۸:۳ ۱۵:۲ ۲۰:۱', (i, a) => {
    const pairs = toLatinDigits(arg(i, a)).trim().split(/[\s,،]+/).filter(Boolean).map((p) => {
      const [v, w] = p.split(':').map(Number);
      if (!Number.isFinite(v) || !Number.isFinite(w) || w <= 0) throw new Error('این‌جوری بنویس: ۱۸:۳ ۱۵:۲');
      return [v, w];
    });
    if (!pairs.length) throw new Error('این‌جوری بنویس: ۱۸:۳ ۱۵:۲');
    const totalW = pairs.reduce((s, [, w]) => s + w, 0);
    const avg = pairs.reduce((s, [v, w]) => s + v * w, 0) / totalW;
    return `میانگین وزنی: ${fmtNum(avg, 2)}\nمجموع وزن‌ها: ${fmtNum(totalW, 0)}`;
  }),
  T('calc.exponent', '🔢 توان', 'calc', 'exponent توان power', 'پایه و توان رو بنویس؛ مثلاً: ۲ ۱۰', (i, a) => {
    const [base, exp] = nums(arg(i, a));
    if (base == null || exp == null) throw new Error('پایه و توان رو بنویس رفیق.');
    return `${fmtNum(base)} به توان ${fmtNum(exp)} = ${fmtNum(base ** exp)}`;
  }),
  T('calc.logarithm', '🔢 لگاریتم', 'calc', 'logarithm log لگاریتم', 'عدد و مبنا رو بنویس؛ مثلاً: ۱۰۰۰ ۱۰', (i, a) => {
    const [value, base = 10] = nums(arg(i, a));
    if (!value || value <= 0 || base <= 0 || base === 1) throw new Error('عدد مثبت و مبنای معتبر بنویس رفیق.');
    return `log${fmtNum(base, 0)}(${fmtNum(value)}) = ${fmtNum(Math.log(value) / Math.log(base))}\nln(${fmtNum(value)}) = ${fmtNum(Math.log(value))}`;
  }),
  T('calc.modulo', '🔢 باقیمانده تقسیم', 'calc', 'modulo mod باقیمانده تقسیم', 'دو عدد بنویس؛ مثلاً: ۱۷ ۵', (i, a) => {
    const [x, y] = nums(arg(i, a));
    if (x == null || !y) throw new Error('دو عدد بنویس رفیق؛ دومی صفر نباشه.');
    return `${fmtNum(x)} ÷ ${fmtNum(y)} = ${fmtNum(Math.trunc(x / y), 0)} و باقیمانده ${fmtNum(x % y)}`;
  }),
  T('calc.fraction', '➗ کسر', 'calc', 'fraction کسر ساده جمع ضرب', 'این‌جوری بنویس: ۱/۲ + ۱/۳ یا فقط ۶/۸', (i, a) => {
    const expr = toLatinDigits(arg(i, a)).trim().replace(/×/g, '*').replace(/÷/g, '/');
    const m = expr.match(/^(-?\d+)\s*\/\s*(-?\d+)(?:\s*([+\-*\/])\s*(-?\d+)\s*\/\s*(-?\d+))?$/);
    if (!m) throw new Error('این‌جوری بنویس: ۱/۲ + ۱/۳');
    let [n1, d1] = [Number(m[1]), Number(m[2])];
    if (!d1) throw new Error('مخرج صفر نمی‌شه رفیق.');
    if (m[3]) {
      const [n2, d2] = [Number(m[4]), Number(m[5])];
      if (!d2) throw new Error('مخرج صفر نمی‌شه رفیق.');
      if (m[3] === '+') { n1 = n1 * d2 + n2 * d1; d1 = d1 * d2; }
      else if (m[3] === '-') { n1 = n1 * d2 - n2 * d1; d1 = d1 * d2; }
      else if (m[3] === '*') { n1 = n1 * n2; d1 = d1 * d2; }
      else { if (!n2) throw new Error('تقسیم بر صفر نمی‌شه رفیق.'); n1 = n1 * d2; d1 = d1 * n2; }
    }
    if (d1 < 0) { n1 = -n1; d1 = -d1; }
    const g = gcdBig(n1, d1) || 1;
    const [sn, sd] = [n1 / g, d1 / g];
    return `نتیجه: ${fmtNum(sn, 0)}/${fmtNum(sd, 0)} = ${fmtNum(sn / sd, 4)}`;
  }),
  T('calc.mortgage', '🏠 وام مسکن', 'calc', 'mortgage مسکن وام خانه قسط', 'قیمت خانه، پیش‌پرداخت، نرخ٪ و سال رو بنویس', (i, a) => {
    const [price, down, rate, years] = nums(arg(i, a));
    if (!price || down == null || rate == null || !years) throw new Error('قیمت، پیش‌پرداخت، نرخ و سال رو بنویس رفیق.');
    const loan = price - down;
    if (loan <= 0) throw new Error('پیش‌پرداخت از قیمت بیشتره رفیق؛ وام لازم نیست 🎉');
    const months = Math.round(years * 12);
    const r = rate / 100 / 12;
    const emi = r === 0 ? loan / months : loan * r / (1 - (1 + r) ** -months);
    return [`مبلغ وام: ${fmtMoney(loan)}`,
      `قسط ماهانه: ${fmtMoney(emi)}`,
      `مجموع پرداختی: ${fmtMoney(emi * months + down)}`,
      `سود کل وام: ${fmtMoney(emi * months - loan)}`].join('\n');
  }),
  T('calc.calorie', '🔥 کالری و BMR', 'calc', 'calorie کالری bmr tdee متابولیسم', 'وزن، قد، سن، جنسیت و فعالیت ۱ تا ۵ رو بنویس: ۷۰ ۱۷۵ ۲۵ مرد ۳', (i, a) => {
    const raw = String(arg(i, a));
    const list = nums(raw.replace(/مرد|زن|male|female/gi, ' '));
    const [kg, cm, age, activity = 3] = list;
    if (!kg || !cm || !age) throw new Error('وزن، قد و سن رو بنویس رفیق؛ مثلاً: ۷۰ ۱۷۵ ۲۵ مرد ۳');
    const female = /زن|female|خانم/i.test(raw);
    const bmr = 10 * kg + 6.25 * cm - 5 * age + (female ? -161 : 5);
    const factors = [1.2, 1.375, 1.55, 1.725, 1.9];
    const factor = factors[Math.min(5, Math.max(1, Math.trunc(activity))) - 1];
    const tdee = bmr * factor;
    return [`BMR (متابولیسم پایه): ${fmtNum(Math.round(bmr), 0)} کالری`,
      `TDEE (مصرف روزانه): ${fmtNum(Math.round(tdee), 0)} کالری`,
      `برای کاهش وزن ملایم: ${fmtNum(Math.round(tdee - 400), 0)} کالری`,
      `برای افزایش وزن ملایم: ${fmtNum(Math.round(tdee + 300), 0)} کالری`,
      '(تخمینیه؛ برنامه دقیق رو با متخصص بچین)'].join('\n');
  }),
  T('calc.electricity', '💡 هزینه برق', 'calc', 'electricity برق مصرف وات کیلووات', 'توان وات، ساعت در روز، روز و قیمت هر کیلووات‌ساعت رو بنویس: ۱۰۰ ۵ ۳۰ ۵۰۰', (i, a) => {
    const [watts, hours, days = 30, price] = nums(arg(i, a));
    if (!watts || !hours) throw new Error('توان و ساعت رو بنویس رفیق؛ مثلاً: ۱۰۰ ۵');
    const kwh = watts * hours * days / 1000;
    return [`مصرف: ${fmtNum(kwh, 2)} کیلووات‌ساعت در ${fmtNum(days, 0)} روز`,
      price ? `هزینه: ${fmtMoney(kwh * price)}` : null].filter(Boolean).join('\n');
  }),

  // --- jellykit pending: date / random ---
  T('date.world_clock', '🌍 ساعت جهانی', 'date', 'world clock ساعت جهانی شهرها', 'بدون ورودی؛ یا شهر بنویس: london', (i, a) => {
    const raw = String(arg(i, a)).trim();
    const now = new Date();
    if (raw) {
      const [name, tz, fallback] = resolveTz(raw);
      return `${name}: ${faDigits(timeInTz(tz, fallback, now))}`;
    }
    const cities = ['tehran', 'dubai', 'istanbul', 'moscow', 'berlin', 'london', 'newyork', 'losangeles', 'tokyo', 'sydney'];
    return cities.map((key) => {
      const [name, tz, fallback] = TZ_CITIES[key];
      return `${name}: ${faDigits(timeInTz(tz, fallback, now))}`;
    }).join('\n');
  }, false),
  T('date.week_number', '📅 شماره هفته', 'date', 'week number شماره هفته', 'بدون ورودی؛ یا تاریخ شمسی بنویس: ۱۴۰۳/۰۱/۰۱', (i, a) => {
    const raw = String(arg(i, a)).trim();
    const j = raw ? parseJalali(raw) : todayJalali();
    const g = jalaliToGregorian(j.jy, j.jm, j.jd);
    const { week, year, weekday } = isoWeek(new Date(Date.UTC(g.gy, g.gm - 1, g.gd)));
    const dayOfYear = j2d(j.jy, j.jm, j.jd) - j2d(j.jy, 1, 1) + 1;
    const dowNames = ['دوشنبه', 'سه‌شنبه', 'چهارشنبه', 'پنجشنبه', 'جمعه', 'شنبه', 'یکشنبه'];
    return [`${fmtJalali(j)} (${dowNames[weekday - 1]})`,
      `هفته ISO: ${fmtNum(week, 0)} از سال ${fmtNum(year, 0)}`,
      `روز ${fmtNum(dayOfYear, 0)} از سال شمسی`].join('\n');
  }, false),
  T('date.iso8601', '📅 ISO 8601', 'date', 'iso8601 iso تاریخ فرمت', 'بدون ورودی؛ یا تاریخ شمسی/ISO بنویس', (i, a) => {
    const raw = String(arg(i, a)).trim();
    if (!raw) {
      const now = new Date();
      return `الان (UTC): ${now.toISOString()}\nتهران: ${faDigits(timeInTz('Asia/Tehran', 3.5, now))} · ${fmtJalali(todayJalali())}`;
    }
    if (/^\d{4}-\d{2}-\d{2}/.test(toLatinDigits(raw)) && Number(toLatinDigits(raw).slice(0, 4)) > 1700) {
      const { date } = parseAnyDate(raw);
      const j = gregorianToJalali(date.getUTCFullYear(), date.getUTCMonth() + 1, date.getUTCDate());
      return `ISO: ${date.toISOString()}\nشمسی: ${fmtJalali(j)}\nیونیکس: ${fmtNum(Math.floor(date.getTime() / 1000), 0)}`;
    }
    const j = parseJalali(raw);
    const g = jalaliToGregorian(j.jy, j.jm, j.jd);
    const iso = `${g.gy}-${String(g.gm).padStart(2, '0')}-${String(g.gd).padStart(2, '0')}`;
    return `${fmtJalali(j)} = ${iso}T00:00:00+03:30`;
  }, false),
  T('date.relative', '🕰 زمان نسبی', 'date', 'relative نسبی چند روز پیش دیگه', 'تاریخ شمسی یا ISO رو بنویس؛ مثلاً: ۱۴۰۳/۰۱/۰۱', (i, a) => {
    const { date, jalali } = parseAnyDate(need(arg(i, a), 'تاریخ رو بنویس رفیق.'));
    const label = jalali ? fmtJalali(jalali) : date.toISOString().slice(0, 10);
    return `${label} ← ${relativeFa(date.getTime())}`;
  }),
  T('date.duration', '⏳ مدت بین دو زمان', 'date', 'duration مدت اختلاف زمان', 'دو تاریخ شمسی یا دو ساعت بنویس: ۰۹:۰۰ ۱۷:۳۰', (i, a) => {
    const parts = String(arg(i, a)).trim().split(/\s+/);
    if (parts.length < 2) throw new Error('دو تاریخ یا دو ساعت بنویس رفیق.');
    if (parts.every((p) => /^\d{1,2}:\d{2}/.test(toLatinDigits(p)))) {
      let diff = parseClock(parts[1]) - parseClock(parts[0]);
      if (diff < 0) diff += 1440;
      return `مدت: ${fmtClock(diff)} (${fmtNum(diff / 60, 2)} ساعت)`;
    }
    const d1 = parseAnyDate(parts[0]).date;
    const d2 = parseAnyDate(parts[1]).date;
    const ms = Math.abs(d2 - d1);
    const days = ms / 86400000;
    return [`مدت: ${fmtNum(days, 0)} روز`,
      `حدود ${fmtNum(days / 30.44, 1)} ماه · ${fmtNum(days / 365.25, 2)} سال`,
      `ساعت: ${fmtNum(ms / 3600000, 0)}`].join('\n');
  }),
  T('random.name', '🎲 اسم شانسی فارسی', 'random', 'random name اسم شانسی نام', 'تعداد رو بنویس (اختیاری)؛ مثلاً: ۵', (i, a) => {
    const count = Math.min(20, Math.max(1, Math.trunc(parseNum(String(arg(i, a)).trim() || '1'))));
    const firsts = [...FA_FIRST, ...FA_FIRST_EXTRA];
    const lasts = [...FA_LAST, ...FA_LAST_EXTRA];
    return Array.from({ length: count }, () =>
      `${firsts[randInt(0, firsts.length - 1)]} ${lasts[randInt(0, lasts.length - 1)]}`).join('\n');
  }, false),

  // --- jellykit pending: finance ---
  T('finance.revenue', '💰 درآمد و سود فروش', 'finance', 'revenue درآمد فروش سود', 'قیمت فروش، تعداد و هزینه هر واحد رو بنویس', (i, a) => {
    const [price, qty, cost = 0] = nums(arg(i, a));
    if (!price || !qty) throw new Error('قیمت و تعداد رو بنویس رفیق.');
    const revenue = price * qty;
    const profit = (price - cost) * qty;
    return [`درآمد: ${fmtMoney(revenue)}`,
      cost ? `هزینه کل: ${fmtMoney(cost * qty)}` : null,
      cost ? `سود: ${fmtMoney(profit)} (حاشیه ${fmtNum(profit / revenue * 100, 1)}٪)` : null].filter(Boolean).join('\n');
  }),
  T('finance.commission', '💰 کمیسیون', 'finance', 'commission کمیسیون درصد فروش', 'مبلغ فروش و درصد کمیسیون رو بنویس', (i, a) => {
    const [amount, rate, fixed = 0] = nums(arg(i, a));
    if (!amount || rate == null) throw new Error('مبلغ و درصد رو بنویس رفیق.');
    const commission = amount * rate / 100 + fixed;
    return [`کمیسیون: ${fmtMoney(commission)}`,
      `دریافتی خالص فروشنده: ${fmtMoney(amount - commission)}`].join('\n');
  }),
  T('finance.salary', '💰 حقوق خالص', 'finance', 'salary حقوق خالص بیمه مالیات', 'حقوق ناخالص، بیمه٪ و مالیات٪ رو بنویس: ۲۰۰۰۰۰۰۰ ۷ ۱۰', (i, a) => {
    const [gross, insurance = 7, tax = 0] = nums(arg(i, a));
    if (!gross) throw new Error('حقوق ناخالص رو بنویس رفیق.');
    const net = gross * (1 - insurance / 100 - tax / 100);
    return [`ناخالص: ${fmtMoney(gross)}`,
      `بیمه (${fmtNum(insurance, 1)}٪): ${fmtMoney(gross * insurance / 100)}`,
      tax ? `مالیات (${fmtNum(tax, 1)}٪): ${fmtMoney(gross * tax / 100)}` : null,
      `خالص ماهانه: ${fmtMoney(net)}`,
      `خالص سالانه: ${fmtMoney(net * 12)}`,
      `ساعتی (فرض ۲۲۰ ساعت): ${fmtMoney(net / 220)}`].filter(Boolean).join('\n');
  }),
  T('finance.roas', '📣 بازده تبلیغ ROAS', 'finance', 'roas تبلیغ بازده', 'درآمد تبلیغ و هزینه تبلیغ رو بنویس', (i, a) => {
    const [revenue, spend] = nums(arg(i, a));
    if (!revenue || !spend) throw new Error('درآمد و هزینه تبلیغ رو بنویس رفیق.');
    return [`ROAS: ${fmtNum(revenue / spend, 2)} برابر`,
      `سود ناخالص تبلیغ: ${fmtMoney(revenue - spend)}`].join('\n');
  }),
  T('finance.conversion_rate', '📣 نرخ تبدیل', 'finance', 'conversion rate نرخ تبدیل', 'تعداد تبدیل و بازدید رو بنویس', (i, a) => {
    const [conversions, visitors] = nums(arg(i, a));
    if (conversions == null || !visitors) throw new Error('تبدیل و بازدید رو بنویس رفیق.');
    return `نرخ تبدیل: ${fmtNum(conversions / visitors * 100, 2)}٪\n(${fmtNum(conversions, 0)} از ${fmtNum(visitors, 0)})`;
  }),
  T('finance.invoice_hours', '🧾 فاکتور ساعتی', 'finance', 'invoice فاکتور ساعت نرخ مالیات', 'ساعت، نرخ ساعتی و مالیات٪ رو بنویس: ۲۰ ۵۰۰۰۰۰ ۱۰', (i, a) => {
    const [hours, rate, tax = 0] = nums(arg(i, a));
    if (!hours || !rate) throw new Error('ساعت و نرخ رو بنویس رفیق.');
    const subtotal = hours * rate;
    const total = subtotal * (1 + tax / 100);
    return ['🧾 خلاصه فاکتور',
      `کار: ${fmtNum(hours, 1)} ساعت × ${fmtMoney(rate)}`,
      `جمع جزء: ${fmtMoney(subtotal)}`,
      tax ? `مالیات (${fmtNum(tax, 1)}٪): ${fmtMoney(subtotal * tax / 100)}` : null,
      `مبلغ قابل پرداخت: ${fmtMoney(total)}`,
      `به حروف: ${numberToWordsFa(Math.round(total))} تومان`].filter(Boolean).join('\n');
  }),
  T('finance.freelance_rate', '💼 نرخ فریلنسری', 'finance', 'freelance فریلنس نرخ ساعتی', 'درآمد ماهانه هدف، ساعت قابل‌صورتحساب و درصد هزینه/مالیات رو بنویس: ۳۰۰۰۰۰۰۰ ۸۰ ۲۰', (i, a) => {
    const [target, billableHours, buffer = 20] = nums(arg(i, a));
    if (!target || !billableHours) throw new Error('درآمد هدف و ساعت ماهانه رو بنویس رفیق.');
    const hourly = target * (1 + buffer / 100) / billableHours;
    return [`نرخ ساعتی پیشنهادی: ${fmtMoney(hourly)}`,
      `نرخ روزانه (۸ ساعت): ${fmtMoney(hourly * 8)}`,
      `پروژه ۴۰ ساعته: ${fmtMoney(hourly * 40)}`,
      `(با ${fmtNum(buffer, 0)}٪ حاشیه هزینه و مالیات)`].join('\n');
  }),

  // --- jellykit pending: security guidance ---
  T('security.secret_guide', '🛡 راهنمای نگهداری رازها', 'security', 'secret راز کلید رمز نگهداری امنیت', 'بدون ورودی', () =>
    'رازها (رمز، توکن، کلید API) رو اینجا نساز و نفرست رفیق 🛡\n\n'
    + '· ساخت و نگهداری فقط روی دستگاه خودت؛ با مدیر رمز (مثل Bitwarden یا 1Password).\n'
    + '· کلید API رو توی متغیر محیطی (.env) بذار، نه توی کد و نه توی گیت.\n'
    + '· .env رو به .gitignore اضافه کن.\n'
    + '· برای هر سرویس یه راز جدا؛ اگه لو رفت، فوری عوضش کن (rotate).\n'
    + '· رمزها رو با احراز دومرحله‌ای (2FA) کامل کن.', false),
  T('security.jwt_guide', '🛡 راهنمای JWT', 'security', 'jwt guide راهنما توکن امنیت', 'بدون ورودی؛ یا توکن نمونه (ساختگی) بفرست', (i, a) => {
    const raw = String(arg(i, a)).trim();
    const guide = 'JWT سه بخشه: header.payload.signature 🛡\n\n'
      + '· payload فقط رمزگذاری Base64 شده، مخفی نیست؛ هرکی توکن رو داشته باشه می‌خوندش.\n'
      + '· اعتماد فقط بعد از بررسی امضا روی سرور با کلید درست.\n'
      + '· الگوریتم none رو هرگز قبول نکن.\n'
      + '· exp کوتاه بذار و اطلاعات حساس توی payload نذار.\n'
      + '· توکن واقعی رو توی چت نفرست؛ فقط نمونه ساختگی.';
    if (!raw) return guide;
    const { header, payload } = jwtParts(raw);
    return `${guide}\n\nنمونه‌ای که فرستادی:\nالگوریتم: ${header.alg || 'نامشخص'} · نوع: ${header.typ || 'نامشخص'}\nکلیدهای payload: ${Object.keys(payload).join('، ') || '(خالی)'}\n(مقدارها رو نشون نمی‌دم؛ امضا هم بررسی نشده)`;
  }, false),

  // --- security (non-secret samples + local-only guidance) ---
  T('security.passphrase', '🔑 عبارت عبور نمونه', 'security', 'passphrase عبارت عبور رمز', 'تعداد کلمه رو بنویس (اختیاری)', (i, a) => {
    const count = Math.min(10, Math.max(3, Math.trunc(parseNum(String(arg(i, a)).trim() || '5'))));
    const words = Array.from({ length: count },
      () => PASSPHRASE_WORDS[randInt(0, PASSPHRASE_WORDS.length - 1)]);
    return words.join('-') + SECRET_WARN;
  }, false),
  T('security.random_string', '🎲 رشته شانسی', 'security', 'random string رشته شانسی', 'طول رو بنویس؛ مثلاً: ۱۶', (i, a) => {
    const len = Math.min(128, Math.max(4, Math.trunc(parseNum(String(arg(i, a)).trim() || '16'))));
    const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnpqrstuvwxyz23456789';
    const buf = new Uint32Array(len); crypto.getRandomValues(buf);
    return [...buf].map((n) => chars[n % chars.length]).join('') + SECRET_WARN;
  }, false),
  T('security.random_hex', '🎲 Hex شانسی', 'security', 'random hex شانسی', 'تعداد بایت رو بنویس؛ مثلاً: ۱۶', (i, a) => {
    const len = Math.min(64, Math.max(4, Math.trunc(parseNum(String(arg(i, a)).trim() || '16'))));
    const buf = new Uint8Array(len); crypto.getRandomValues(buf);
    return [...buf].map((b) => b.toString(16).padStart(2, '0')).join('') + SECRET_WARN;
  }, false),
  T('security.random_base64', '🎲 Base64 شانسی', 'security', 'random base64 شانسی', 'تعداد بایت رو بنویس؛ مثلاً: ۲۴', (i, a) => {
    const len = Math.min(96, Math.max(6, Math.trunc(parseNum(String(arg(i, a)).trim() || '24'))));
    const buf = new Uint8Array(len); crypto.getRandomValues(buf);
    const B64 = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/';
    let out = '';
    for (let k = 0; k < buf.length; k += 3) {
      const [x, y, z] = [buf[k], buf[k + 1], buf[k + 2]];
      out += B64[x >> 2] + B64[((x & 3) << 4) | ((y ?? 0) >> 4)];
      out += y === undefined ? '=' : B64[((y & 15) << 2) | ((z ?? 0) >> 6)];
      out += z === undefined ? '=' : B64[z & 63];
    }
    return out + SECRET_WARN;
  }, false),
  T('security.pin', '🔢 PIN شانسی', 'security', 'pin پین رمز', 'تعداد رقم رو بنویس؛ مثلاً: ۶', (i, a) => {
    const len = Math.min(12, Math.max(4, Math.trunc(parseNum(String(arg(i, a)).trim() || '6'))));
    return Array.from({ length: len }, () => randInt(0, 9)).join('') + SECRET_WARN;
  }, false),
  T('security.redact', '🛡 پنهان‌کردن اطلاعات حساس', 'security', 'redact سانسور ایمیل شماره کارت', 'متن رو بفرست', (i, a) => {
    let text = String(need(arg(i, a), 'متن رو بفرست رفیق.'));
    text = text.replace(/[\w.+-]+@[\w-]+\.[\w.-]+/g, '[ایمیل حذف شد]')
      .replace(/(?:\+98|0098|0)?9\d{9}\b/g, '[شماره حذف شد]')
      .replace(/\b\d{4}[- ]?\d{4}[- ]?\d{4}[- ]?\d{4}\b/g, '[کارت حذف شد]')
      .replace(/\bIR\d{24}\b/gi, '[شبا حذف شد]');
    return text;
  }, false),
  T('security.totp_guide', '🔐 کد تأیید دومرحله‌ای', 'security', 'totp 2fa دومرحله‌ای احراز', 'بدون ورودی', () =>
    'کد تأیید دومرحله‌ای (TOTP) رو اینجا نمی‌سازم رفیق 🛡\n\n'
    + 'کلید مخفی TOTP اگه توی چت بیاد، هرکی ببینتش می‌تونه کدهای ورودت رو بسازه.\n'
    + 'روی گوشی خودت با اپ‌هایی مثل Google Authenticator یا Aegis بسازش؛ اونجا آفلاین و امنه.', false),
  T('security.keygen_guide', '🔐 ساخت کلید SSH/RSA', 'security', 'ssh rsa key کلید خصوصی', 'بدون ورودی', () =>
    'کلید خصوصی SSH/RSA رو توی چت نمی‌سازم رفیق 🛡\n\n'
    + 'کلید خصوصی باید فقط روی دستگاه خودت ساخته و نگه داشته بشه.\n'
    + 'روی کامپیوترت بزن:\nssh-keygen -t ed25519\n'
    + 'کلید عمومی (.pub) رو می‌تونی اشتراک بذاری؛ فایل بدون پسوند رو هرگز نفرست.', false),
);

const INSTANT_BY_ID = Object.fromEntries(INSTANT_TOOLS.map((t) => [t.id, t]));
const INSTANT_CATALOG = INSTANT_TOOLS.map((t) => [t.id, t.title, t.aliases]);
function runInstant(toolId, input, args) {
  const tool = INSTANT_BY_ID[toolId];
  if (!tool) throw new Error(`unknown instant tool: ${toolId}`);
  const result = tool.run(input ?? '', args ?? '');
  return String(result ?? '').slice(0, 3900) || 'نتیجه خالیه.';
}
function instantKeyboard(groupId) {
  const tools = INSTANT_TOOLS.filter((t) => t.group === groupId);
  const rows = [];
  for (let k = 0; k < tools.length; k += 2) {
    rows.push(tools.slice(k, k + 2).map((t) => ({ text: t.title, callback_data: `inst:${t.id}` })));
  }
  rows.push([{ text: '‹ دسته‌ها', callback_data: 'menu:instant' }, { text: '🏠 منوی اصلی', callback_data: 'menu:home' }]);
  return { inline_keyboard: rows };
}
function instantGroupsKeyboard() {
  const rows = [];
  for (let k = 0; k < INSTANT_GROUPS.length; k += 2) {
    rows.push(INSTANT_GROUPS.slice(k, k + 2).map(([id, title]) => ({ text: title, callback_data: `igroup:${id}` })));
  }
  rows.push([{ text: '‹ بازگشت', callback_data: 'menu:home' }]);
  return { inline_keyboard: rows };
}


/* ---------- Mini App mapping: catalog id -> instant engine id ----------
   Generous but honest: only where the instant engine (or a special editor
   below built on it) genuinely does the catalog tool's core job.
   Deliberately unmapped, e.g.: base64/base64-decode (no instant engine,
   app.js client engine covers it), uuid-generator, slug-generator
   (kebab-case drops Persian), smart-quotes (instant goes straight->«»,
   catalog is curly->straight), extract-urls/emails/hashtags,
   sort-lines/remove-duplicate-lines, yaml-formatter, json-unescape,
   url-cleaner/utm-cleaner, query-string-*, cidr-splitter/ipv6,
   svg-*, mesh-gradient, invoice/receipt generators, QR/barcode,
   exif/encrypt/decrypt/totp/key-pair (guide-only instant tools). */
const CATALOG_TO_INSTANT = {
  /* Text */
  'markdown-editor': 'text.markdown_preview', 'markdown-preview': 'text.markdown_preview',
  'text-cleaner': 'text.trim', 'text-analyzer': 'text.analyze', 'word-counter': 'text.analyze',
  'character-counter': 'text.analyze', 'reading-time': 'text.analyze',
  'sentence-counter': 'text.analyze', 'paragraph-counter': 'text.analyze',
  'line-counter': 'text.analyze', 'reverse-lines': 'text.reverse_lines',
  'remove-empty-lines': 'text.remove_empty', 'extract-mentions': 'text.extract_mentions',
  'case-converter': 'text.case_upper', 'camel-case': 'text.case_camel',
  'pascal-case': 'text.case_pascal', 'snake-case': 'text.case_snake',
  'kebab-case': 'text.case_kebab', 'constant-case': 'text.case_constant',
  'dot-case': 'text.case_dot', 'path-case': 'text.case_path',
  'lowercase': 'text.case_lower', 'uppercase': 'text.case_upper',
  'title-case': 'text.case_title', 'sentence-case': 'text.case_sentence',
  'lorem-ipsum': 'text.lorem', 'text-diff': 'text.diff', 'find-replace': 'text.find_replace',
  'line-numbers': 'text.line_numbers', 'whitespace-visualizer': 'text.whitespace',
  'markdown-to-html': 'text.markdown_html', 'html-to-markdown': 'text.html_markdown',
  'markdown-toc': 'text.markdown_toc', 'markdown-link-extractor': 'text.markdown_links',
  'markdown-formatter': 'text.markdown_format', 'duplicate-word-finder': 'text.duplicate_words',
  'repeated-phrase-finder': 'text.repeated_phrases', 'shuffle-lines': 'text.shuffle_lines',
  'trim-whitespace': 'text.trim', 'remove-extra-spaces': 'text.trim',
  'strip-html-tags': 'text.strip_html', 'extract-numbers': 'text.extract_numbers',
  'extract-phone-numbers': 'text.extract_phones', 'markdown-diff': 'text.markdown_diff',
  'fancy-text-generator': 'text.fancy_bold', 'bold-text-generator': 'text.fancy_bold',
  'italic-text-generator': 'text.fancy_italic', 'cursive-text-generator': 'text.fancy_cursive',
  'strikethrough-text': 'text.fancy_strike', 'upside-down-text': 'text.fancy_upside',
  'small-caps-text': 'text.fancy_smallcaps', 'bubble-text': 'text.fancy_bubble',
  'fancy-to-plain-text': 'text.fancy_plain',
  /* Developer */
  'regex-tester': 'dev.regex', 'regex-library': 'dev.regex_library', 'diff-checker': 'text.diff',
  'jwt-decoder': 'dev.jwt_decode', 'url-encoder': 'dev.url_encode', 'url-decoder': 'dev.url_decode',
  'html-entities': 'dev.html_entities', 'html-decode': 'dev.html_decode',
  'hash-generator': 'dev.hash', 'nanoid-generator': 'dev.nanoid',
  'timestamp-converter': 'dev.timestamp', 'sql-formatter': 'dev.sql_format',
  'sql-minifier': 'dev.sql_minify', 'yaml-json': 'dev.yaml_json',
  'xml-formatter': 'dev.xml_format', 'xml-validator': 'dev.xml_validate',
  'cron-helper': 'dev.cron', 'http-status': 'dev.http_status', 'mime-lookup': 'dev.mime_lookup',
  'user-agent': 'dev.user_agent', 'hex-encoder': 'dev.hex_encode', 'hex-decoder': 'dev.hex_decode',
  'binary-converter': 'dev.binary_encode', 'ascii-converter': 'dev.ascii',
  'octal-converter': 'dev.octal', 'code-point-converter': 'dev.unicode_inspect',
  'base32-encoder': 'dev.base32_encode', 'rot13': 'dev.rot13', 'morse-code': 'dev.morse_encode',
  'unicode-inspector': 'dev.unicode_inspect', 'json-sort-keys': 'dev.json_sort',
  'json-flatten': 'dev.json_flatten', 'json-unflatten': 'dev.json_unflatten',
  'json-escape': 'dev.json_escape', 'json-path': 'dev.json_path',
  'json-to-typescript': 'dev.json_typescript', 'url-parser': 'dev.url_parse',
  'utm-builder': 'dev.utm_build', 'curl-converter': 'dev.curl_convert',
  'curl-generator': 'dev.curl_generate', 'fetch-generator': 'dev.fetch_generate',
  'axios-generator': 'dev.axios_generate', 'httpie-generator': 'dev.httpie_generate',
  'http-headers-reference': 'dev.http_headers', 'git-commands': 'dev.git_commands',
  'ascii-table': 'dev.ascii_table', 'gitignore-generator': 'dev.gitignore',
  'conventional-commit': 'dev.commit_msg', 'git-branch-name': 'dev.branch_name',
  'semver-calculator': 'dev.semver', 'semver-parser': 'dev.semver',
  'github-url-parser': 'dev.github_url', 'csv-to-sql': 'data.csv_sql',
  'json-to-sql': 'data.json_sql', 'sql-insert-generator': 'dev.sql_insert',
  'sql-in-clause': 'dev.sql_in', 'mock-data-generator': 'dev.mock_data',
  'mock-json': 'dev.mock_json', 'mock-csv': 'dev.mock_csv',
  'html-formatter': 'dev.html_format', 'html-minifier': 'dev.html_minify',
  'css-formatter': 'dev.css_format', 'css-minifier': 'dev.css_minify',
  'regex-escape': 'dev.regex_escape', 'regex-splitter': 'dev.regex_split',
  'regex-match-extractor': 'dev.regex_extract', 'subnet-calculator': 'dev.subnet',
  'ip-converter': 'dev.ip_convert', 'chmod-calculator': 'dev.chmod',
  /* Data (studio/analyzer/viewer are special editors below; the instant
     engine named here is the closest backing/fallback engine) */
  'csv-studio': 'data.csv_sql', 'csv-analyzer': 'data.csv_sql', 'csv-to-json': 'data.csv_sql',
  'json-studio': 'dev.json_sort', 'json-formatter': 'dev.json_sort',
  'json-validator': 'dev.json_sort', 'json-viewer': 'dev.json_sort',
  'json-minifier': 'dev.json_sort', 'json-to-csv': 'data.json_sql',
  'statistics-calculator': 'calc.average', 'standard-deviation': 'calc.average',
  'percentile-calculator': 'calc.average',
  /* Design */
  'color-tools': 'design.color', 'palette-generator': 'design.color',
  'gradient-generator': 'design.gradient', 'css-shadow': 'design.shadow',
  'border-radius': 'design.radius', 'contrast-checker': 'design.contrast',
  'type-scale': 'design.type_scale', 'font-pairing': 'design.font_pairing',
  'spacing-calculator': 'design.spacing', 'text-shadow-generator': 'design.text_shadow',
  'glassmorphism-generator': 'design.glassmorphism',
  'neumorphism-generator': 'design.neumorphism',
  'neo-brutalism-generator': 'design.neo_brutalism',
  'css-button-generator': 'design.css_button', 'css-blob-generator': 'design.css_blob',
  'css-noise-generator': 'design.css_noise', 'clamp-generator': 'design.clamp',
  'responsive-font-calculator': 'design.responsive_font',
  'background-generator': 'design.background_css', 'pattern-generator': 'design.pattern_css',
  'css-pattern-generator': 'design.pattern_css', 'noise-texture-generator': 'design.noise_css',
  'px-to-rem': 'design.px_rem', 'viewport-calculator': 'design.viewport',
  'grid-calculator': 'design.grid_calc', 'golden-ratio': 'design.golden_ratio',
  /* Utilities */
  'unix-timestamp': 'dev.timestamp', 'aspect-ratio': 'calc.aspect',
  'scientific-calculator-pro': 'calc.scientific', 'scientific-calculator': 'calc.scientific',
  'unit-converter': 'calc.unit_length', 'length-converter': 'calc.unit_length',
  'weight-converter': 'calc.unit_weight', 'temperature-converter': 'calc.unit_temp',
  'speed-converter': 'calc.unit_speed', 'area-converter': 'calc.unit_area',
  'volume-converter': 'calc.unit_volume', 'bytes-converter': 'calc.unit_bytes',
  'percentage-calculator': 'calc.percent', 'percentage-change': 'calc.percent_change',
  'ratio-calculator': 'calc.ratio', 'proportion-calculator': 'calc.ratio',
  'compound-interest': 'fin.compound', 'cagr-calculator': 'calc.cagr',
  'loan-calculator': 'fin.loan', 'emi-calculator': 'fin.loan',
  'discount-calculator': 'fin.discount', 'tip-calculator': 'fin.tip',
  'time-calculator': 'calc.time_calc', 'date-difference': 'date.diff',
  'timezone-converter': 'calc.timezone', 'dpi-calculator': 'calc.dpi',
  'resolution-calculator': 'calc.resolution', 'simple-interest': 'fin.simple',
  'sip-calculator': 'calc.sip', 'inflation-calculator': 'calc.inflation',
  'savings-goal': 'calc.savings_goal', 'rule-of-72': 'calc.rule72',
  'unit-price': 'calc.unit_price', 'vat-calculator': 'fin.vat',
  'average-calculator': 'calc.average', 'weighted-average': 'calc.weighted_average',
  'prime-checker': 'calc.prime', 'gcd-lcm': 'calc.gcd_lcm',
  'factorial-calculator': 'calc.factorial', 'exponent-calculator': 'calc.exponent',
  'logarithm-calculator': 'calc.logarithm', 'modulo-calculator': 'calc.modulo',
  'quadratic-solver': 'calc.quadratic', 'fraction-calculator': 'calc.fraction',
  'split-bill': 'fin.split_bill', 'mortgage-calculator': 'calc.mortgage',
  'world-clock': 'date.world_clock', 'week-number': 'date.week_number',
  'iso-8601-formatter': 'date.iso8601', 'relative-time': 'date.relative',
  'duration-calculator': 'date.duration', 'working-days': 'date.working_days',
  'add-days': 'date.add_days', 'random-number': 'random.number',
  'random-color': 'random.color', 'random-name': 'random.name',
  'random-picker': 'random.pick', 'dice-roller': 'random.dice',
  'number-base-converter': 'dev.octal', 'roman-numerals': 'calc.roman',
  'number-to-words': 'text.words_fa', 'amount-in-words': 'text.words_fa',
  'bmi-calculator': 'calc.bmi', 'calorie-calculator': 'calc.calorie',
  'age-calculator': 'date.age', 'fuel-cost-calculator': 'calc.fuel',
  'electricity-cost-calculator': 'calc.electricity', 'pace-calculator': 'calc.pace',
  /* Business */
  'profit-margin': 'fin.margin', 'markup-calculator': 'fin.margin',
  'break-even-calculator': 'fin.break_even', 'revenue-calculator': 'finance.revenue',
  'commission-calculator': 'finance.commission', 'salary-calculator': 'finance.salary',
  'roi-calculator': 'fin.roi', 'roas-calculator': 'finance.roas',
  'conversion-rate': 'finance.conversion_rate', 'ctr-calculator': 'fin.ads',
  'cpm-calculator': 'fin.ads', 'cpc-calculator': 'fin.ads',
  'invoice-hours': 'finance.invoice_hours',
  'freelance-rate-calculator': 'finance.freelance_rate',
  /* Social */
  'social-character-counter': 'social.counter', 'caption-formatter': 'social.caption',
  'line-break-formatter': 'social.caption', 'hashtag-formatter': 'social.hashtags',
  'thread-splitter': 'social.thread',
  /* Privacy & security (all run locally in this file; nothing is sent
     anywhere unless the user taps send-to-chat themselves) */
  'password-generator': 'security.random_string',
  'passphrase-generator': 'security.passphrase', 'random-string': 'security.random_string',
  'secret-generator': 'security.random_hex', 'text-redactor': 'security.redact',
  'jwt-inspect': 'dev.jwt_decode', 'random-hex': 'security.random_hex',
  'random-base64': 'security.random_base64', 'pin-generator': 'security.pin',
};

/* Composite catalog tools: one editor, chips switch the instant engine. */
const IS_CHIPS = {
  'case-converter': [['UPPER', 'text.case_upper'], ['lower', 'text.case_lower'],
    ['Title', 'text.case_title'], ['Sentence', 'text.case_sentence'],
    ['camelCase', 'text.case_camel'], ['PascalCase', 'text.case_pascal'],
    ['snake_case', 'text.case_snake'], ['kebab-case', 'text.case_kebab'],
    ['CONSTANT', 'text.case_constant'], ['dot.case', 'text.case_dot'],
    ['path/case', 'text.case_path']],
  'fancy-text-generator': [['𝗕𝗼𝗹𝗱', 'text.fancy_bold'], ['𝘐𝘵𝘢𝘭𝘪𝘤', 'text.fancy_italic'],
    ['𝒞𝓊𝓇𝓈𝒾𝓋ℯ', 'text.fancy_cursive'], ['Ⓑⓤⓑⓑⓛⓔ', 'text.fancy_bubble'],
    ['ꜱᴍᴀʟʟ', 'text.fancy_smallcaps'], ['S̶t̶r̶i̶k̶e̶', 'text.fancy_strike'],
    ['∀pısdn', 'text.fancy_upside'], ['ساده', 'text.fancy_plain']],
  'binary-converter': [['متن ← باینری', 'dev.binary_encode'], ['باینری ← متن', 'dev.binary_decode']],
  'morse-code': [['متن ← مورس', 'dev.morse_encode'], ['مورس ← متن', 'dev.morse_decode']],
  'base32-encoder': [['Encode', 'dev.base32_encode'], ['Decode', 'dev.base32_decode']],
  'yaml-json': [['YAML ← JSON', 'dev.yaml_json'], ['JSON ← YAML', 'dev.json_yaml']],
  'unit-converter': [['طول', 'calc.unit_length'], ['وزن', 'calc.unit_weight'],
    ['سرعت', 'calc.unit_speed'], ['مساحت', 'calc.unit_area'],
    ['حجم', 'calc.unit_volume'], ['داده', 'calc.unit_bytes'], ['دما', 'calc.unit_temp']],
  'percentage-calculator': [['چند درصد؟', 'calc.percent'], ['درصدی از عدد', 'calc.percent_of'],
    ['تغییر درصدی', 'calc.percent_change']],
  'dice-roller': [['🎲 تاس', 'random.dice'], ['🪙 شیر یا خط', 'random.coin']],
};

/* Curated samples (prefilled + auto-run) where usage has no usable example,
   or its example is wrong/misleading for this catalog tool. Keyed by
   instant id, overridden by catalog id. */
const IS_SAMPLE = {
  'calc.unit_weight': '۱۰ kg به lb', 'calc.unit_speed': '۱۰۰ km/h به mph',
  'calc.unit_area': '۱۰ m2 به ft2', 'calc.unit_volume': '۲ l به ml',
  'calc.unit_bytes': '۱۰ mb به kb', 'calc.percent_change': '۱۰۰ ۱۲۵',
  'calc.bmi': '۷۰ ۱۷۵', 'calc.average': '۱۸ ۱۵ ۲۰ ۱۷', 'calc.prime': '۹۷',
  'calc.gcd_lcm': '۱۲ ۱۸', 'calc.factorial': '۵', 'calc.quadratic': '۱ -۳ ۲',
  'calc.fuel': '۵۰۰ ۷ ۳۰۰۰', 'calc.pace': '۱۰ ۵۰', 'calc.ratio': '۲ ۴ ۳',
  'calc.roman': '۲۰۲۶', 'calc.scientific': '۲+۳*۴', 'calc.fraction': '۱/۲ + ۱/۳',
  'calc.cagr': '۱۰۰ ۱۶۱ ۵', 'calc.sip': '۱۰۰۰۰۰۰ ۲۰ ۱۰',
  'calc.inflation': '۱۰۰۰۰۰۰۰ ۳۰ ۵', 'calc.savings_goal': '۱۰۰۰۰۰۰۰۰ ۵۰۰۰۰۰۰ ۲۰',
  'calc.rule72': '۱۸', 'calc.mortgage': '۲۰۰۰۰۰۰۰۰۰ ۵۰۰۰۰۰۰۰۰ ۱۸ ۲۰',
  'fin.simple': '۱۰۰۰۰۰۰۰ ۲۰ ۵', 'fin.loan': '۱۰۰۰۰۰۰۰۰ ۲۳ ۳۶',
  'fin.discount': '۵۰۰۰۰۰ ۲۰', 'fin.vat': '۱۰۰۰۰۰۰ ۱۰', 'fin.split_bill': '۹۰۰۰۰۰ ۳',
  'fin.tip': '۵۰۰۰۰۰ ۱۰', 'fin.margin': '۸۰۰۰۰ ۱۰۰۰۰۰',
  'fin.break_even': '۱۰۰۰۰۰۰۰ ۵۰۰۰۰ ۳۰۰۰۰', 'fin.roi': '۱۰۰۰۰۰۰۰ ۳۰۰۰۰۰۰',
  'fin.ads': '۱۰۰۰۰ ۲۵۰ ۵۰۰۰۰۰', 'date.diff': '۱۴۰۳/۰۱/۰۱ ۱۴۰۳/۱۲/۲۹',
  'date.working_days': '۱۴۰۳/۰۱/۰۱ ۱۴۰۳/۰۱/۳۱', 'random.pick': 'علی | رضا | سارا | مریم',
  'social.hashtags': 'انجامینو ابزار تلگرام', 'dev.timestamp': '1735689600',
  'text.lorem': '2 en',
  'dev.ip_convert': '192.168.1.1', 'dev.json_path': 'user.name | {"user":{"name":"علی"}}',
  'dev.sql_insert': 'users | name, age | علی, ۳۰', 'dev.gitignore': 'node python',
  'dev.curl_convert': 'fetch | curl https://api.site.ir -H "Accept: application/json"',
  'dev.jwt_decode': 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJuYW1lIjoiYWxpIiwiZXhwIjoxODkzNDU2MDAwfQ.sample',
  'dev.github_url': 'https://github.com/telegramdesktop/tdesktop',
  'text.diff': 'سلام دنیا\nخط دوم\n---\nسلام دنیا\nخط دوم عوض شده',
  'text.markdown_diff': '# عنوان\nمتن\n---\n# عنوان\nمتن جدید',
  'text.find_replace': 'قدیمی => جدید | این متن قدیمی است',
  'finance.revenue': '۱۰۰۰۰۰ ۵۰ ۶۰۰۰۰', 'finance.commission': '۱۰۰۰۰۰۰۰ ۵',
  'dev.regex_extract': '(\\d+) | قیمت 250 و 400 تومان',
  'finance.roas': '۵۰۰۰۰۰۰ ۱۰۰۰۰۰۰', 'finance.conversion_rate': '۲۵ ۱۰۰۰',
};
/* Generators: re-rolling on every keystroke would be noise; run button only. */
const IS_NO_LIVE = /^(random\.|security\.|dev\.mock_|dev\.nanoid|design\.css_blob|text\.shuffle_lines|text\.lorem)/;
const IS_EXT = { 'markdown-editor': 'md', 'markdown-preview': 'md',
  'markdown-to-html': 'html', 'html-to-markdown': 'md', 'mock-csv': 'csv',
  'csv-to-json': 'json', 'json-to-csv': 'csv', 'json-studio': 'json',
  'json-formatter': 'json', 'json-viewer': 'json', 'json-minifier': 'json' };

const IS_STR = {
  fa: { run: 'انجامش بده', copy: 'کپی', copied: 'کپی شد ✓', send: 'ارسال به چت',
    download: 'دانلود', result: 'نتیجه', input: 'اینجا بنویس…', empty: 'نتیجه خالیه.',
    preview: 'پیش‌نمایش', matches: 'تطابق', noMatch: 'تطابقی پیدا نشد.',
    rows: 'ردیف', cols: 'ستون', valid: 'معتبره ✓', invalid: 'معتبر نیست رفیق',
    angle: 'زاویه', color: 'رنگ', pattern: 'الگو', testText: 'متن آزمایشی' },
  en: { run: 'Do it', copy: 'Copy', copied: 'Copied ✓', send: 'Send to chat',
    download: 'Download', result: 'Result', input: 'Type here…', empty: 'Empty result.',
    preview: 'Preview', matches: 'matches', noMatch: 'No matches.',
    rows: 'rows', cols: 'columns', valid: 'Valid ✓', invalid: 'Invalid',
    angle: 'Angle', color: 'Color', pattern: 'Pattern', testText: 'Test text' },
};
let isLang = 'fa';
const isT = () => IS_STR[isLang];
const isEsc = (s) => String(s ?? '').replace(/[&<>"]/g,
  (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const isNum = (n) => isLang === 'fa' ? faDigits(n) : String(n);

/* Example embedded in the instant usage string, e.g. «مثلاً: ۲۵ ۲۰۰». */
function isUsageSample(inst) {
  if (IS_SAMPLE[inst.id]) return IS_SAMPLE[inst.id];
  const m = String(inst.usage || '').match(/مثلاً[:：]?\s*(.+)/s)
    || String(inst.usage || '').match(/بنویس[:：]\s*(.+)/s);
  if (!m) return '';
  let s = m[1].trim().replace(/^بنویس[:：]\s*/, '').split(' یا ')[0].trim();
  if (s.length > 70 || /[()（）]/.test(s)) return '';
  return s;
}

/* Shared editor shell: hint, optional controls, textarea, actions, result.
   opts: {hint, sample, ext, chips:[[label,value]], chipValue, onChip,
          controls(html), noTextarea, preview} — returns refs + helpers. */
function isShell(tool, body, ctx, opts) {
  const wrap = document.createElement('div');
  wrap.className = 'panel2';
  wrap.innerHTML = `
    ${opts.hint ? `<p class="meta" dir="auto" style="margin:0">${isEsc(opts.hint)}</p>` : ''}
    ${opts.chips ? `<div class="row wrap" data-chips>${opts.chips.map(([label, v]) =>
      `<button type="button" class="chipbtn${v === opts.chipValue ? ' active' : ''}"
        data-chip="${isEsc(v)}">${isEsc(label)}</button>`).join('')}</div>` : ''}
    <div data-controls>${opts.controls || ''}</div>
    ${opts.noTextarea ? '' : `<textarea data-in dir="auto"
      placeholder="${isEsc(opts.placeholder || isT().input)}"></textarea>`}
    ${opts.preview ? `<label>${isT().preview}</label><div data-preview></div>` : ''}
    <div class="row wrap">
      <button type="button" class="primary" data-run>${isT().run}</button>
      <button type="button" class="secondary" data-copy>${isT().copy}</button>
      <button type="button" class="secondary" data-download>${isT().download}</button>
      ${ctx && ctx.sendToChat
        ? `<button type="button" class="secondary" data-send>${isT().send}</button>` : ''}
    </div>
    <label>${isT().result}</label>
    <div class="out${isLang === 'fa' ? ' fa' : ''}" data-out dir="auto"></div>`;
  body.innerHTML = '';
  body.appendChild(wrap);
  const q = (s) => wrap.querySelector(s);
  const input = q('[data-in]');
  const out = q('[data-out]');
  let result = '';
  if (input && opts.sample) input.value = opts.sample;
  const setResult = (text, isError) => {
    result = isError ? '' : String(text ?? '');
    out.textContent = isError ? String(text ?? '') : (result || isT().empty);
    out.style.color = isError ? 'var(--danger, #c0392b)' : '';
  };
  q('[data-copy]').onclick = async (e) => {
    if (!result) return;
    try { await navigator.clipboard.writeText(result); }
    catch {
      const ta = document.createElement('textarea');
      ta.value = result; document.body.appendChild(ta);
      ta.select(); try { document.execCommand('copy'); } catch {}
      ta.remove();
    }
    const b = e.currentTarget, old = b.textContent;
    b.textContent = isT().copied; setTimeout(() => { b.textContent = old; }, 1400);
  };
  q('[data-download]').onclick = () => {
    if (!result) return;
    const ext = typeof opts.ext === 'function' ? opts.ext() : (opts.ext || 'txt');
    const a = document.createElement('a');
    a.href = URL.createObjectURL(new Blob([result],
      { type: 'text/plain;charset=utf-8' }));
    a.download = `${tool.id}.${ext}`; document.body.appendChild(a); a.click(); a.remove();
    setTimeout(() => URL.revokeObjectURL(a.href), 4000);
  };
  const sendBtn = q('[data-send]');
  if (sendBtn) sendBtn.onclick = () => { if (result) ctx.sendToChat(tool, result); };
  if (opts.chips && opts.onChip) {
    q('[data-chips]').addEventListener('click', (e) => {
      const b = e.target.closest('[data-chip]'); if (!b) return;
      wrap.querySelectorAll('[data-chip]').forEach((x) =>
        x.classList.toggle('active', x === b));
      opts.onChip(b.dataset.chip);
    });
  }
  return { wrap, input, out, preview: q('[data-preview]'),
    controls: q('[data-controls]'), runBtn: q('[data-run]'),
    setResult, getResult: () => result,
    setHint: (h) => { const p = wrap.querySelector('.meta'); if (p) p.textContent = h; } };
}

/* Live preview for design/CSS results: apply only allow-listed declarations
   from the result text to a sample box (never scripts/handlers). */
const IS_CSS_OK = /^(box-shadow|text-shadow|border-radius|background|background-image|background-size|color|padding|border|border-color|backdrop-filter|-webkit-backdrop-filter|filter|opacity|font-size|clip-path|transform|letter-spacing)$/;
function isCssPreview(previewEl, resultText) {
  if (!previewEl) return;
  const decls = [];
  for (const m of String(resultText).matchAll(/([a-z-]+)\s*:\s*([^;{}]+);/gi)) {
    const prop = m[1].toLowerCase(), val = m[2].trim();
    if (!IS_CSS_OK.test(prop)) continue;
    if (/url\s*\(/i.test(val) && !/url\(["']?data:image\//i.test(val)) continue;
    if (/expression|javascript:/i.test(val)) continue;
    decls.push(`${prop}:${val}`);
  }
  const hexes = [...String(resultText).matchAll(/#[0-9a-f]{6}\b/gi)].map((m) => m[0]);
  if (!decls.length && !hexes.length) { previewEl.innerHTML = ''; return; }
  const bg = decls.some((d) => d.startsWith('background'))
    ? '' : (hexes.length > 1
      ? `background:linear-gradient(90deg,${hexes.slice(0, 5).join(',')});`
      : hexes.length ? `background:${hexes[0]};` : '');
  previewEl.innerHTML = `<div style="min-height:84px;border:1px solid var(--edge);
    border-radius:var(--r);display:flex;align-items:center;justify-content:center;
    font-weight:900;padding:14px;text-align:center;${bg}${isEsc(decls.join(';'))}">
    انجامینو · Anjamino Aa</div>`;
}

/* Demo sample for input tools whose usage carries no example. */
function isDefaultSample(inst) {
  const s = isUsageSample(inst);
  if (s) return s;
  const id = inst.id;
  if (/^text\.(case_|fancy_)/.test(id)) return 'Hello Anjamino';
  if (id === 'text.extract_numbers') return 'قیمت 250 و 400 تومان، کد 12345';
  if (id === 'text.extract_phones') return 'تماس: 09123456789 یا 02112345678';
  if (id === 'text.extract_mentions') return 'سلام @anjamino و @mamadeve';
  if (id === 'text.strip_html') return '<p>سلام <b>دنیا</b></p>';
  if (id === 'text.repeated_phrases') return 'انجامینو ابزار خوبیه و انجامینو ابزار خوبیه';
  if (id === 'text.duplicate_words') return 'این این متن برای تست تست است';
  if (id === 'text.whitespace') return 'سلام\tدنیا  تست';
  if (id.startsWith('text.markdown_') || id === 'text.markdown_html')
    return '# سلام\n\nاین یه **متن نمونه**‌ست با [لینک](https://example.com).\n\n- مورد یک\n- مورد دو';
  if (id === 'text.html_markdown') return '<h1>سلام</h1><p>متن <b>مهم</b></p>';
  if (id.startsWith('text.')) return 'سلام انجامینو\nاین یه متن نمونه‌ست\nخط سوم';
  if (id === 'dev.hex_decode') return 'd8 b3 d9 84 d8 a7 d9 85';
  if (id === 'dev.binary_decode') return '01001000 01101001';
  if (id === 'dev.base32_decode') return 'NBSWY3DP';
  if (id === 'dev.morse_decode') return '... --- ...';
  if (id === 'dev.html_decode') return '&lt;سلام&gt; &amp; دنیا';
  if (id === 'dev.url_decode') return '%D8%B3%D9%84%D8%A7%D9%85';
  if (id.startsWith('dev.json_')) return '{"name":"علی","age":30,"city":"تهران"}';
  if (id === 'dev.url_parse') return 'https://example.com/path?utm_source=x&id=42';
  if (id.startsWith('dev.sql_')) return 'select id, name from users where age > 18 order by name';
  if (id === 'dev.yaml_json') return 'name: علی\nage: 30';
  if (id.startsWith('dev.xml_')) return '<root><name>علی</name><age>30</age></root>';
  if (id === 'dev.user_agent')
    return 'Mozilla/5.0 (Linux; Android 14; Pixel 8) AppleWebKit/537.36 Chrome/120.0 Mobile Safari/537.36';
  if (id === 'dev.html_format' || id === 'dev.html_minify')
    return '<div><h1>سلام</h1><p>متن</p></div>';
  if (id === 'dev.css_format' || id === 'dev.css_minify')
    return '.box{color:#0b4f5c;padding:12px}';
  if (id === 'data.csv_sql') return 'name,age\nعلی,30\nسارا,25';
  if (id === 'data.json_sql') return '[{"name":"علی","age":30},{"name":"سارا","age":25}]';
  if (id.startsWith('social.')) return 'سلام انجامینو!\n\n#ابزار #تلگرام';
  if (id === 'security.redact') return 'ایمیلم ali@example.com و موبایلم 09123456789';
  if (id === 'design.pattern_css') return 'dots #0B4F5C';
  if (id.startsWith('dev.')) return 'سلام Anjamino';
  return '';
}

/* Generic instant editor (also drives chip composites). */
function isGeneric(tool, body, ctx, instantId) {
  let current = instantId;
  const chips = IS_CHIPS[tool.id];
  const inst0 = INSTANT_BY_ID[current];
  const ui = isShell(tool, body, ctx, {
    hint: `${inst0.title} — ${inst0.usage}`,
    sample: IS_SAMPLE[tool.id] || isDefaultSample(inst0),
    ext: IS_EXT[tool.id] || 'txt',
    chips, chipValue: current, preview: true,
    onChip: (v) => {
      current = v;
      const inst = INSTANT_BY_ID[current];
      ui.setHint(`${inst.title} — ${inst.usage}`);
      const s = isDefaultSample(inst);
      if (s && !ui.input.value.trim()) ui.input.value = s;
      run();
    },
  });
  function run() {
    const inst = INSTANT_BY_ID[current];
    const v = ui.input.value;
    /* Empty input: only auto-run tools that work with no input
       (generators/design/date defaults); input tools stay blank
       instead of showing an error before the user types. */
    if (!v.trim() && (inst.needsArgs || /بفرست/.test(inst.usage))) {
      ui.setResult(''); ui.out.textContent = ''; ui.preview.innerHTML = ''; return;
    }
    try {
      /* Instant semantics: input = stored text, args = command text;
         arg(i,a) prefers args. One textarea serves as both. Direct
         tool.run (not runInstant) so long results are not cut at 3900. */
      const r = String(inst.run(v, v) ?? '');
      ui.setResult(r);
      if (tool.id === 'markdown-to-html') {
        ui.preview.innerHTML = `<div class="out fa" style="font-family:inherit">${
          r.replace(/<script[\s\S]*?<\/script>/gi, '')
           .replace(/\son\w+="[^"]*"/gi, '')}</div>`;
      } else isCssPreview(ui.preview, r);
    } catch (e) {
      ui.setResult(e && e.message ? e.message : 'نشد رفیق.', true);
      ui.preview.innerHTML = '';
    }
  }
  ui.runBtn.onclick = run;
  let timer = null;
  ui.input.addEventListener('input', () => {
    if (IS_NO_LIVE.test(current)) return;
    clearTimeout(timer); timer = setTimeout(run, 250);
  });
  run(); /* sample / no-input tools show a result immediately */
}

/* Text cleaner: chips over instant trim/remove-empty + dedupe/sort. */
function isTextCleaner(tool, body, ctx) {
  const ops = {
    trim: (v) => INSTANT_BY_ID['text.trim'].run(v, v),
    empty: (v) => INSTANT_BY_ID['text.remove_empty'].run(v, v),
    dedupe: (v) => [...new Set(v.split(/\r?\n/))].join('\n'),
    sort: (v) => v.split(/\r?\n/).filter((l) => l.trim())
      .sort((a, b) => a.localeCompare(b, 'fa')).join('\n'),
    all: (v) => [...new Set(INSTANT_BY_ID['text.trim'].run(v, v)
      .split(/\r?\n/).filter((l) => l.trim()))].join('\n'),
  };
  let op = 'all';
  const ui = isShell(tool, body, ctx, {
    hint: 'متن رو بفرست؛ نوع پاک‌سازی رو انتخاب کن',
    sample: '  سلام   دنیا  \n\nخط دوم\nخط دوم\n  خط سوم ',
    chips: [['همه با هم', 'all'], ['فاصله اضافه', 'trim'], ['خط خالی', 'empty'],
      ['تکراری‌ها', 'dedupe'], ['مرتب‌سازی', 'sort']],
    chipValue: op, onChip: (v) => { op = v; run(); },
  });
  function run() {
    try { ui.setResult(ops[op](ui.input.value)); }
    catch (e) { ui.setResult(e.message, true); }
  }
  ui.runBtn.onclick = run;
  let timer = null;
  ui.input.addEventListener('input', () => {
    clearTimeout(timer); timer = setTimeout(run, 250);
  });
  run();
}

/* Markdown editor/preview: live sanitized preview, result = source. */
function isMarkdown(tool, body, ctx) {
  const ui = isShell(tool, body, ctx, {
    hint: INSTANT_BY_ID['text.markdown_preview'].usage, ext: 'md', preview: true,
    sample: '# سلام انجامینو\n\nاین یه **متن نمونه**‌ست با [لینک](https://example.com).\n\n- مورد یک\n- مورد دو\n\n> نقل‌قول',
  });
  function run() {
    const src = ui.input.value;
    ui.setResult(src);
    try {
      ui.preview.innerHTML = `<div class="out fa" style="font-family:inherit;line-height:1.9">${
        String(markdownToHtml(src))
          .replace(/<script[\s\S]*?<\/script>/gi, '')
          .replace(/\son\w+="[^"]*"/gi, '')
          .replace(/href="javascript:[^"]*"/gi, 'href="#"')}</div>`;
    } catch { ui.preview.innerHTML = ''; }
  }
  ui.runBtn.onclick = run;
  let timer = null;
  ui.input.addEventListener('input', () => {
    clearTimeout(timer); timer = setTimeout(run, 200);
  });
  run();
}

/* CSV studio/analyzer/to-json: table preview + column stats + modes. */
function isCsv(tool, body, ctx) {
  let mode = tool.id === 'csv-to-json' ? 'json' : 'stats';
  const ui = isShell(tool, body, ctx, {
    hint: 'CSV رو بچسبون؛ سطر اول عنوان ستون‌هاست', preview: true,
    ext: () => (mode === 'json' ? 'json' : mode === 'sql' ? 'sql' : 'txt'),
    sample: 'name,age,city\nعلی,۳۰,تهران\nسارا,۲۵,مشهد\nرضا,۴۱,اصفهان',
    chips: [['آمار', 'stats'], ['JSON', 'json'], ['SQL', 'sql']],
    chipValue: mode, onChip: (v) => { mode = v; run(); },
  });
  function run() {
    const raw = ui.input.value;
    if (!raw.trim()) { ui.setResult(''); ui.out.textContent = ''; ui.preview.innerHTML = ''; return; }
    try {
      const rows = parseCsv(raw);
      if (!rows.length) throw new Error('CSV خالیه رفیق.');
      const head = rows[0], data = rows.slice(1);
      const shown = rows.slice(0, 51);
      ui.preview.innerHTML = `<p class="meta" style="margin:0 0 6px">${isNum(data.length)} ${isT().rows} · ${isNum(head.length)} ${isT().cols}</p>
        <div style="overflow:auto;max-height:320px"><table class="glance" dir="auto">
        ${shown.map((r, i) => `<tr>${head.map((_, c) =>
          i === 0 ? `<th>${isEsc(r[c] ?? '')}</th>` : `<td>${isEsc(r[c] ?? '')}</td>`).join('')}</tr>`).join('')}
        </table></div>${rows.length > 51 ? `<p class="meta">… ${isNum(rows.length - 51)} ${isT().rows}</p>` : ''}`;
      if (mode === 'json') {
        ui.setResult(JSON.stringify(data.map((r) =>
          Object.fromEntries(head.map((h, c) => [h, r[c] ?? '']))), null, 2));
      } else if (mode === 'sql') {
        ui.setResult(String(INSTANT_BY_ID['data.csv_sql'].run(raw, raw)));
      } else {
        const linesOut = [`${faDigits(data.length)} ردیف · ${faDigits(head.length)} ستون`];
        head.forEach((h, c) => {
          const vals = data.map((r) => r[c] ?? '');
          const empty = vals.filter((v) => !String(v).trim()).length;
          const numeric = vals.filter((v) => String(v).trim()
            && Number.isFinite(Number(toLatinDigits(v)))).length;
          let line = `${h}: ${faDigits(new Set(vals).size)} مقدار یکتا`
            + (empty ? ` · ${faDigits(empty)} خالی` : '');
          if (numeric && numeric >= Math.max(1, vals.length - empty)) {
            const ns = vals.filter((v) => String(v).trim())
              .map((v) => Number(toLatinDigits(v)));
            line += ` · میانگین ${fmtNum(ns.reduce((a, b) => a + b, 0) / ns.length, 2)}`
              + ` · کمینه ${fmtNum(Math.min(...ns))} · بیشینه ${fmtNum(Math.max(...ns))}`;
          }
          linesOut.push(line);
        });
        ui.setResult(linesOut.join('\n'));
      }
    } catch (e) { ui.setResult(e.message || 'نشد رفیق.', true); }
  }
  ui.runBtn.onclick = run;
  let timer = null;
  ui.input.addEventListener('input', () => {
    clearTimeout(timer); timer = setTimeout(run, 250);
  });
  run();
}

/* JSON studio/viewer/formatter/validator/minifier/to-csv. */
function isJson(tool, body, ctx) {
  let mode = tool.id === 'json-minifier' ? 'minify'
    : tool.id === 'json-validator' ? 'validate'
    : tool.id === 'json-to-csv' ? 'csv' : 'format';
  const ui = isShell(tool, body, ctx, {
    hint: 'JSON رو بچسبون', preview: true,
    ext: () => (mode === 'csv' ? 'csv' : 'json'),
    sample: '{"name":"انجامینو","tools":552,"tags":["متن","عکس","PDF"],"local":true}',
    chips: [['مرتب', 'format'], ['فشرده', 'minify'], ['درختی', 'tree'],
      ['مرتب‌سازی کلیدها', 'sort'], ['بررسی اعتبار', 'validate'], ['CSV', 'csv']],
    chipValue: mode, onChip: (v) => { mode = v; run(); },
  });
  const treeHtml = (v, depth) => {
    if (v === null || typeof v !== 'object')
      return `<span dir="ltr">${isEsc(JSON.stringify(v))}</span>`;
    const entries = Array.isArray(v) ? v.map((x, i) => [i, x]) : Object.entries(v);
    if (!entries.length) return Array.isArray(v) ? '[]' : '{}';
    if (depth > 8) return '…';
    return entries.map(([k, val]) => (val !== null && typeof val === 'object')
      ? `<details ${depth < 2 ? 'open' : ''} style="margin-inline-start:14px">
           <summary dir="ltr">${isEsc(k)} ${Array.isArray(val) ? `[${val.length}]` : `{${Object.keys(val).length}}`}</summary>
           ${treeHtml(val, depth + 1)}</details>`
      : `<div style="margin-inline-start:14px" dir="ltr">${isEsc(k)}: ${treeHtml(val, depth + 1)}</div>`).join('');
  };
  function run() {
    const raw = ui.input.value;
    if (!raw.trim()) { ui.setResult(''); ui.out.textContent = ''; ui.preview.innerHTML = ''; return; }
    let data;
    try { data = JSON.parse(raw); }
    catch (e) {
      ui.preview.innerHTML = '';
      ui.setResult(`${isT().invalid}: ${e.message}`, true);
      return;
    }
    try {
      if (mode === 'minify') ui.setResult(JSON.stringify(data));
      else if (mode === 'sort') ui.setResult(String(INSTANT_BY_ID['dev.json_sort'].run(raw, raw)));
      else if (mode === 'validate') {
        const kind = Array.isArray(data) ? `آرایه با ${faDigits(data.length)} عضو`
          : data && typeof data === 'object' ? `آبجکت با ${faDigits(Object.keys(data).length)} کلید`
          : typeof data;
        ui.setResult(`${isT().valid}\n${kind} · ${faDigits(raw.length)} نویسه`);
      } else if (mode === 'csv') {
        const arr = Array.isArray(data) ? data : [data];
        if (!arr.length || arr.some((x) => !x || typeof x !== 'object'))
          throw new Error('برای CSV یه آرایه از آبجکت‌ها بفرست رفیق.');
        const keys = [...new Set(arr.flatMap((x) => Object.keys(x)))];
        const cell = (v) => {
          const s = v === null || v === undefined ? ''
            : typeof v === 'object' ? JSON.stringify(v) : String(v);
          return /[",\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
        };
        ui.setResult([keys.join(','),
          ...arr.map((x) => keys.map((k) => cell(x[k])).join(','))].join('\n'));
      } else ui.setResult(JSON.stringify(data, null, 2));
      ui.preview.innerHTML = mode === 'tree' || tool.id === 'json-viewer'
        ? `<div class="out" style="font-family:inherit">${treeHtml(data, 0)}</div>` : '';
      if (mode === 'tree') ui.setResult(JSON.stringify(data, null, 2));
    } catch (e) { ui.setResult(e.message || 'نشد رفیق.', true); }
  }
  ui.runBtn.onclick = run;
  let timer = null;
  ui.input.addEventListener('input', () => {
    clearTimeout(timer); timer = setTimeout(run, 250);
  });
  run();
}

/* Regex tester: pattern + flags + live highlight/count/groups. */
function isRegex(tool, body, ctx) {
  const ui = isShell(tool, body, ctx, {
    hint: INSTANT_BY_ID['dev.regex'].usage, preview: true, noTextarea: true,
    controls: `
      <div class="row">
        <label class="ctl" style="flex:2">${isT().pattern}
          <input type="text" data-pattern dir="ltr" value="\\d+"></label>
        <label class="ctl">flags
          <input type="text" data-flags dir="ltr" value="g" maxlength="6"></label>
      </div>
      <label style="margin-top:10px">${isT().testText}
        <textarea data-text dir="auto">قیمت 250 و 400 تومان، کد 12345</textarea></label>`,
  });
  const pat = ui.controls.querySelector('[data-pattern]');
  const flags = ui.controls.querySelector('[data-flags]');
  const text = ui.controls.querySelector('[data-text]');
  function run() {
    const src = text.value;
    let re;
    try {
      const f = [...new Set((flags.value || '').replace(/[^gimsuy]/g, ''))].join('');
      re = new RegExp(pat.value, f.includes('g') ? f : f + 'g');
    } catch (e) {
      ui.preview.innerHTML = '';
      ui.setResult(`الگو درست نیست رفیق: ${e.message}`, true);
      return;
    }
    const matches = [];
    let html = '', last = 0, m, guard = 0;
    while ((m = re.exec(src)) && guard++ < 500) {
      matches.push(m);
      html += isEsc(src.slice(last, m.index))
        + `<mark style="background:var(--yellow,#ffe58a);border-radius:3px;padding:0 2px">${isEsc(m[0]) || '∅'}</mark>`;
      last = m.index + m[0].length;
      if (m[0] === '') re.lastIndex++;
      if (re.lastIndex > src.length) break;
    }
    html += isEsc(src.slice(last));
    ui.preview.innerHTML = `<p class="meta" style="margin:0 0 6px">${isNum(matches.length)} ${isT().matches}</p>
      <div class="out fa" style="font-family:inherit">${html || isEsc(src)}</div>`;
    if (!matches.length) { ui.setResult(isT().noMatch); return; }
    const linesOut = matches.slice(0, 50).map((mm, i) =>
      `${faDigits(i + 1)}. ${mm[0]}${mm.length > 1
        ? `  ←  ${mm.slice(1).map((g) => g ?? '∅').join(' | ')}` : ''}`);
    if (matches.length > 50) linesOut.push(`… و ${faDigits(matches.length - 50)} تای دیگه`);
    ui.setResult(linesOut.join('\n'));
  }
  ui.runBtn.onclick = run;
  let timer = null;
  [pat, flags, text].forEach((el) => el.addEventListener('input', () => {
    clearTimeout(timer); timer = setTimeout(run, 200);
  }));
  run();
}

/* Color helpers (palette harmonies) on top of instant parseColor. */
const isHex = ([r, g, b]) => '#' + [r, g, b]
  .map((x) => Math.round(Math.max(0, Math.min(255, x))).toString(16).padStart(2, '0'))
  .join('').toUpperCase();
function isRgbToHsl([r, g, b]) {
  r /= 255; g /= 255; b /= 255;
  const max = Math.max(r, g, b), min = Math.min(r, g, b), l = (max + min) / 2;
  if (max === min) return [0, 0, l];
  const d = max - min;
  const s = l > 0.5 ? d / (2 - max - min) : d / (max + min);
  let h = max === r ? (g - b) / d + (g < b ? 6 : 0)
    : max === g ? (b - r) / d + 2 : (r - g) / d + 4;
  return [h * 60, s, l];
}
function isHslToHex(h, s, l) {
  h = ((h % 360) + 360) % 360 / 360;
  const f = (n) => {
    const k = (n + h * 12) % 12;
    return Math.round(255 * (l - s * Math.min(l, 1 - l)
      * Math.max(-1, Math.min(k - 3, 9 - k, 1))));
  };
  return isHex([f(0), f(8), f(4)]);
}
const isSwatches = (hexes) => `<div class="swatches">${hexes.map((h) =>
  `<button type="button" class="swatch" data-hex="${h}" style="background:${h}">
     <span>${h}</span></button>`).join('')}</div>`;

/* Color tools / palette / gradient / contrast with live preview. */
function isColor(tool, body, ctx) {
  const id = tool.id;
  let harmony = 'analogous';
  const controls = id === 'gradient-generator' ? `
      <div class="row">
        <label class="ctl">${isT().color} ۱<input type="color" data-c1 value="#0b4f5c"></label>
        <label class="ctl">${isT().color} ۲<input type="color" data-c2 value="#e39a2d"></label>
        <label class="ctl" style="flex:2"><span>${isT().angle} <b data-angle-val>90°</b></span>
          <input type="range" data-angle min="0" max="360" value="90"></label>
      </div>`
    : id === 'contrast-checker' ? `
      <div class="row">
        <label class="ctl">${isT().color} ۱<input type="color" data-c1 value="#0b4f5c"></label>
        <label class="ctl" style="flex:2">HEX ۱
          <input type="text" data-hex1 dir="ltr" value="#0B4F5C" autocomplete="off" spellcheck="false"></label>
      </div>
      <div class="row">
        <label class="ctl">${isT().color} ۲<input type="color" data-c2 value="#f7f0df"></label>
        <label class="ctl" style="flex:2">HEX ۲
          <input type="text" data-hex2 dir="ltr" value="#F7F0DF" autocomplete="off" spellcheck="false"></label>
      </div>`
    : `<div class="row">
        <label class="ctl">${isT().color}<input type="color" data-c1 value="#0b4f5c"></label>
        <label class="ctl" style="flex:2">HEX
          <input type="text" data-hex dir="ltr" value="#0B4F5C"></label>
      </div>`;
  const ui = isShell(tool, body, ctx, {
    hint: INSTANT_BY_ID[CATALOG_TO_INSTANT[id]].usage,
    noTextarea: true, preview: true, controls,
    chips: id === 'palette-generator'
      ? [['مشابه', 'analogous'], ['مکمل', 'complementary'], ['سه‌تایی', 'triadic'],
         ['روشن‌ترها', 'tints'], ['تیره‌ترها', 'shades'], ['تک‌رنگ', 'mono']]
      : null,
    chipValue: harmony, onChip: (v) => { harmony = v; run(); },
  });
  const c1 = ui.controls.querySelector('[data-c1]');
  const c2 = ui.controls.querySelector('[data-c2]');
  const hexIn = ui.controls.querySelector('[data-hex]');
  const hex1 = ui.controls.querySelector('[data-hex1]');
  const hex2 = ui.controls.querySelector('[data-hex2]');
  const angle = ui.controls.querySelector('[data-angle]');
  function run() {
    try {
      if (id === 'gradient-generator') {
        const a = angle.value;
        const av = ui.controls.querySelector('[data-angle-val]'); if (av) av.textContent = `${a}°`;
        const css = `linear-gradient(${a}deg, ${c1.value.toUpperCase()}, ${c2.value.toUpperCase()})`;
        ui.preview.innerHTML = `<div style="height:110px;border:1px solid var(--edge);
          border-radius:var(--r);background:${css}"></div>`;
        ui.setResult(`background: ${css};`);
      } else if (id === 'contrast-checker') {
        const colOf = (hexEl, picker) => {
          try {
            const hex = isHex(parseColor(hexEl.value));
            hexEl.setAttribute('aria-invalid', 'false');
            hexEl.style.borderColor = '';
            return hex;
          } catch {
            hexEl.setAttribute('aria-invalid', 'true');
            hexEl.style.borderColor = 'var(--danger,#c0392b)';
            return picker.value.toUpperCase();
          }
        };
        const fg = colOf(hex1, c1), bg = colOf(hex2, c2);
        ui.preview.innerHTML = `<div style="border:1px solid var(--edge);border-radius:var(--r);
          padding:18px;background:${bg};color:${fg};font-weight:900;text-align:center">
          انجامینو · Anjamino Aa ۱۲۳</div>`;
        ui.setResult(String(INSTANT_BY_ID['design.contrast']
          .run(`${fg} ${bg}`, `${fg} ${bg}`)));
      } else if (id === 'palette-generator') {
        const [h, s, l] = isRgbToHsl(parseColor(hexIn.value || c1.value));
        const sets = {
          analogous: [-40, -20, 0, 20, 40].map((d) => isHslToHex(h + d, s, l)),
          complementary: [0, 180].flatMap((d) =>
            [0.3, 0.5, 0.7].map((ll) => isHslToHex(h + d, s, ll))),
          triadic: [0, 120, 240].flatMap((d) =>
            [0.4, 0.6].map((ll) => isHslToHex(h + d, s, ll))),
          tints: [0.15, 0.3, 0.45, 0.6, 0.75, 0.9].map((ll) => isHslToHex(h, s, ll)),
          shades: [0.1, 0.2, 0.3, 0.4, 0.5].map((ll) => isHslToHex(h, s, ll)),
          mono: [0.2, 0.35, 0.5, 0.65, 0.8].map((ll) => isHslToHex(h, Math.min(1, s), ll)),
        };
        const hexes = sets[harmony];
        ui.preview.innerHTML = isSwatches(hexes);
        ui.setResult(hexes.join('\n'));
      } else {
        const hex = (hexIn.value || c1.value).trim();
        ui.preview.innerHTML = isSwatches([isHex(parseColor(hex))]);
        ui.setResult(String(INSTANT_BY_ID['design.color'].run(hex, hex)));
      }
    } catch (e) { ui.setResult(e.message || 'نشد رفیق.', true); }
  }
  ui.runBtn.onclick = run;
  c1.addEventListener('input', () => {
    if (hexIn) hexIn.value = c1.value.toUpperCase();
    if (hex1) hex1.value = c1.value.toUpperCase();
    run();
  });
  if (c2) c2.addEventListener('input', () => {
    if (hex2) hex2.value = c2.value.toUpperCase();
    run();
  });
  [[hex1, c1], [hex2, c2]].forEach(([hexEl, picker]) => {
    if (!hexEl || !picker) return;
    hexEl.addEventListener('input', () => {
      try { picker.value = isHex(parseColor(hexEl.value)).toLowerCase(); } catch {}
      run();
    });
    hexEl.addEventListener('change', () => {
      try { hexEl.value = isHex(parseColor(hexEl.value)); } catch {}
      run();
    });
  });
  if (angle) angle.addEventListener('input', run);
  if (hexIn) hexIn.addEventListener('input', () => {
    try { c1.value = isHex(parseColor(hexIn.value)).toLowerCase(); } catch {}
    run();
  });
  ui.preview.addEventListener('click', async (e) => {
    const b = e.target.closest('[data-hex]'); if (!b) return;
    try { await navigator.clipboard.writeText(b.dataset.hex); } catch {}
    if (hexIn && id === 'color-tools') { hexIn.value = b.dataset.hex; run(); }
  });
  run();
}

/* Statistics / std-dev / percentile (mean via instant calc.average). */
function isStats(tool, body, ctx) {
  const ui = isShell(tool, body, ctx, {
    hint: 'عددها رو با فاصله یا کاما بنویس؛ مثلاً: ۱۸ ۱۵ ۲۰ ۱۷',
    sample: '۱۸ ۱۵ ۲۰ ۱۷ ۱۹ ۱۴ ۲۰',
  });
  function run() {
    const raw = ui.input.value;
    if (!raw.trim()) { ui.setResult(''); ui.out.textContent = ''; return; }
    try {
      const ns = nums(raw);
      if (!ns.length) throw new Error('عددی پیدا نشد رفیق.');
      const sorted = [...ns].sort((a, b) => a - b);
      const mean = ns.reduce((a, b) => a + b, 0) / ns.length;
      const median = sorted.length % 2
        ? sorted[(sorted.length - 1) / 2]
        : (sorted[sorted.length / 2 - 1] + sorted[sorted.length / 2]) / 2;
      const freq = new Map();
      ns.forEach((n) => freq.set(n, (freq.get(n) || 0) + 1));
      const maxF = Math.max(...freq.values());
      const modes = [...freq].filter(([, c]) => c === maxF).map(([n]) => n);
      const variance = ns.reduce((a, b) => a + (b - mean) ** 2, 0) / ns.length;
      const sampleVar = ns.length > 1
        ? ns.reduce((a, b) => a + (b - mean) ** 2, 0) / (ns.length - 1) : 0;
      const pct = (p) => {
        const i = (sorted.length - 1) * p;
        const lo = Math.floor(i), hi = Math.ceil(i);
        return sorted[lo] + (sorted[hi] - sorted[lo]) * (i - lo);
      };
      ui.setResult([
        `تعداد: ${fmtNum(ns.length, 0)}`,
        `مجموع: ${fmtNum(ns.reduce((a, b) => a + b, 0))}`,
        `میانگین: ${fmtNum(mean)}`,
        `میانه: ${fmtNum(median)}`,
        `مد: ${modes.map((n) => fmtNum(n)).join('، ')}`,
        `کمینه: ${fmtNum(sorted[0])} · بیشینه: ${fmtNum(sorted[sorted.length - 1])}`,
        `دامنه: ${fmtNum(sorted[sorted.length - 1] - sorted[0])}`,
        `انحراف معیار (جامعه): ${fmtNum(Math.sqrt(variance))}`,
        `انحراف معیار (نمونه): ${fmtNum(Math.sqrt(sampleVar))}`,
        `واریانس: ${fmtNum(variance)}`,
        `چارک‌ها: Q1=${fmtNum(pct(0.25))} · Q3=${fmtNum(pct(0.75))} · IQR=${fmtNum(pct(0.75) - pct(0.25))}`,
        `صدک‌ها: P10=${fmtNum(pct(0.1))} · P90=${fmtNum(pct(0.9))} · P99=${fmtNum(pct(0.99))}`,
      ].join('\n'));
    } catch (e) { ui.setResult(e.message || 'نشد رفیق.', true); }
  }
  ui.runBtn.onclick = run;
  let timer = null;
  ui.input.addEventListener('input', () => {
    clearTimeout(timer); timer = setTimeout(run, 250);
  });
  run();
}

const IS_SPECIAL = {
  'markdown-editor': isMarkdown, 'markdown-preview': isMarkdown,
  'csv-studio': isCsv, 'csv-analyzer': isCsv, 'csv-to-json': isCsv,
  'json-studio': isJson, 'json-viewer': isJson, 'json-formatter': isJson,
  'json-validator': isJson, 'json-minifier': isJson, 'json-to-csv': isJson,
  'regex-tester': isRegex,
  'color-tools': isColor, 'palette-generator': isColor,
  'gradient-generator': isColor, 'contrast-checker': isColor,
  'statistics-calculator': isStats, 'standard-deviation': isStats,
  'percentile-calculator': isStats, 'text-cleaner': isTextCleaner,
};

/* render(tool, body, lang, ctx) -> true if handled.
   ctx.sendToChat(tool, result) optional; send button hidden without it. */
function isRender(tool, body, lang, ctx) {
  if (!tool || !body || !CATALOG_TO_INSTANT[tool.id]) return false;
  isLang = lang === 'en' ? 'en' : 'fa';
  const special = IS_SPECIAL[tool.id];
  if (special) special(tool, body, ctx || {});
  else isGeneric(tool, body, ctx || {}, CATALOG_TO_INSTANT[tool.id]);
  return true;
}

window.InstantStudio = {
  render: isRender,
  ids: new Set(Object.keys(CATALOG_TO_INSTANT)),
  map: CATALOG_TO_INSTANT,
  instantIds: INSTANT_TOOLS.map((t) => t.id),
  /* extra, for tests/debugging */
  instantTools: INSTANT_TOOLS,
  runInstant,
};

})();
