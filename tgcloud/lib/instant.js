// Anjamino Wave 1 — instant engines (pure JS, Serverless-safe: no npm, no btoa/atob).
// Every tool: { id, title (Persian), group, aliases, usage, needsArgs, run(input, args) }.
// input = stored text (panel buttons), args = command/awaited text. Result: plain string.

// ---------- Persian / number infrastructure ----------
export const faDigits = (v) => String(v).replace(/[0-9]/g, (d) => '۰۱۲۳۴۵۶۷۸۹'[d]);
export const toLatinDigits = (v) => String(v ?? '')
  .replace(/[۰-۹]/g, (d) => '۰۱۲۳۴۵۶۷۸۹'.indexOf(d))
  .replace(/[٠-٩]/g, (d) => '٠١٢٣٤٥٦٧٨٩'.indexOf(d));
export const normalizeFa = (v) => String(v ?? '')
  .replace(/ي/g, 'ی').replace(/ك/g, 'ک').replace(/ة/g, 'ه')
  .replace(/[ً-ٰٟ]/g, ''); // keep ZWNJ (U+200C) untouched
export function parseNum(v) {
  if (typeof v === 'number') return v;
  const s = toLatinDigits(v).replace(/[٬,\s_]/g, '').replace('٫', '.')
    .replace(/تومان|ریال|٪|%/g, '');
  const n = Number(s);
  if (!Number.isFinite(n)) throw new Error('عدد رو درست بنویس رفیق؛ مثلاً: ۱۲۵۰۰');
  return n;
}
export const nums = (args) => String(args || '').trim().split(/[\s,،;|]+/).filter(Boolean).map(parseNum);
export function fmtNum(n, digits = 6) {
  if (!Number.isFinite(n)) throw new Error('نتیجه عددی نشد رفیق.');
  const r = Math.abs(n) >= 1e15 || (Math.abs(n) < 1e-9 && n !== 0)
    ? n.toExponential(6)
    : String(Math.round(n * 10 ** digits) / 10 ** digits);
  const [int, frac] = r.split('.');
  const grouped = int.replace(/\B(?=(\d{3})+(?!\d))/g, '٬');
  return faDigits(frac ? `${grouped}٫${frac}` : grouped).replace('-', '−');
}
export const fmtMoney = (n, unit = 'تومان') => `${fmtNum(Math.round(n), 0)} ${unit}`;
export const rialToToman = (r) => r / 10;
export const tomanToRial = (t) => t * 10;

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
export function numberToWordsFa(value) {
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
export const gregorianToJalali = (gy, gm, gd) => d2j(g2d(gy, gm, gd));
export const jalaliToGregorian = (jy, jm, jd) => d2g(j2d(jy, jm, jd));
export const isLeapJalali = (jy) => jalCal(jy).leap === 0;
export const JALALI_MONTHS = ['فروردین', 'اردیبهشت', 'خرداد', 'تیر', 'مرداد', 'شهریور', 'مهر', 'آبان', 'آذر', 'دی', 'بهمن', 'اسفند'];
export function parseJalali(s) {
  const p = toLatinDigits(s).trim().split(/[/\-.\s]+/).map(Number);
  if (p.length !== 3 || p.some((x) => !Number.isInteger(x))) throw new Error('تاریخ شمسی رو این‌جوری بنویس: ۱۴۰۳/۰۱/۰۱');
  const [jy, jm, jd] = p;
  const maxDay = jm <= 6 ? 31 : jm <= 11 ? 30 : (isLeapJalali(jy) ? 30 : 29);
  if (jm < 1 || jm > 12 || jd < 1 || jd > maxDay) throw new Error('این تاریخ شمسی معتبر نیست رفیق.');
  return { jy, jm, jd };
}
export const fmtJalali = ({ jy, jm, jd }) => `${faDigits(jd)} ${JALALI_MONTHS[jm - 1]} ${faDigits(jy)}`;
export function todayJalali() {
  const now = new Date(Date.now() + 3.5 * 3600 * 1000); // Asia/Tehran
  return gregorianToJalali(now.getUTCFullYear(), now.getUTCMonth() + 1, now.getUTCDate());
}

// ---------- Text engines ----------
const lines = (t) => String(t ?? '').split(/\r?\n/);
const wordList = (t) => String(t ?? '').match(/[\p{L}\p{N}]+/gu) || [];
const uniqJoin = (arr, empty) => [...new Set(arr)].join('\n') || empty;

export function analyzeText(text) {
  const t = String(text ?? '');
  const words = (t.match(/\S+/g) || []).length;
  const chars = [...t].length;
  const noSpace = [...t.replace(/\s/g, '')].length;
  const sentences = (t.match(/[^.!؟?…]+[.!؟?…]+/g) || []).length || (t.trim() ? 1 : 0);
  const paragraphs = t.split(/\n\s*\n/).filter((p) => p.trim()).length;
  const lineCount = t ? lines(t).length : 0;
  const minutes = words / 180;
  const read = minutes < 1 ? `${fmtNum(Math.max(1, Math.round(minutes * 60)), 0)} ثانیه` : `${fmtNum(minutes, 1)} دقیقه`;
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
export const CASES = {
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
export const FANCY = {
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
export function fancyToPlain(text) {
  return String(text).normalize('NFKD')
    .replace(/[̶-̸]/g, '')
    .replace(/[ᴀʙᴄᴅᴇꜰɢʜɪᴊᴋʟᴍɴᴏᴘǫʀꜱᴛᴜᴠᴡʏᴢ]/g, (c) => Object.keys(SMALL_CAPS).find((k) => SMALL_CAPS[k] === c) || c);
}

const LOREM_FA = 'لورم ایپسوم متن ساختگی با تولید سادگی نامفهوم از صنعت چاپ است و با استفاده از طراحان گرافیک است. چاپگرها و متون بلکه روزنامه و مجله در ستون و سطرآنچنان که لازم است و برای شرایط فعلی تکنولوژی مورد نیاز و کاربردهای متنوع با هدف بهبود ابزارهای کاربردی می‌باشد.';
const LOREM_EN = 'Lorem ipsum dolor sit amet, consectetur adipiscing elit, sed do eiusmod tempor incididunt ut labore et dolore magna aliqua. Ut enim ad minim veniam, quis nostrud exercitation ullamco laboris nisi ut aliquip ex ea commodo consequat.';

export function diffLines(a, b) {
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
export function sha256Hex(text) {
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
export function base32Encode(text) {
  let bits = 0, val = 0, out = '';
  for (const b of utf8(text)) {
    val = (val << 8) | b; bits += 8;
    while (bits >= 5) { out += B32[(val >>> (bits - 5)) & 31]; bits -= 5; }
  }
  if (bits > 0) out += B32[(val << (5 - bits)) & 31];
  while (out.length % 8) out += '=';
  return out;
}
export function base32Decode(text) {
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
export const morseEncode = (t) => String(t).toUpperCase().split(/\s+/).filter(Boolean)
  .map((word) => [...word].map((c) => MORSE[c] || '').filter(Boolean).join(' ')).join(' / ');
export const morseDecode = (t) => String(t).trim().split(/\s*\/\s*/)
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

export function cronExplain(expr) {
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
export function subnetInfo(cidr) {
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

export function chmodInfo(input) {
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

export function semverInfo(input) {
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

export function regexTest(args) {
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

export function parseColor(input) {
  const s = String(input).trim().toLowerCase();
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
export function colorInfo(input) {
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
export function contrastInfo(args) {
  const parts = String(args).trim().split(/\s+/);
  if (parts.length < 2) throw new Error('دو رنگ بنویس؛ مثلاً: #0B4F5C #F7F0DF');
  const [l1, l2] = [luminance(parseColor(parts[0])), luminance(parseColor(parts[1]))];
  const ratio = (Math.max(l1, l2) + 0.05) / (Math.min(l1, l2) + 0.05);
  const verdict = ratio >= 7 ? 'عالیه (AAA)' : ratio >= 4.5 ? 'خوبه (AA)' : ratio >= 3 ? 'فقط برای متن بزرگ (AA Large)' : 'ضعیفه؛ خوانایی کمه';
  return `نسبت کنتراست: ${fmtNum(ratio, 2)} به ۱\n${verdict}`;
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

// ---------- Registry ----------
export const INSTANT_GROUPS = [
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

export const INSTANT_TOOLS = [
  // --- text (panel: run on stored input; command: args) ---
  T('text.analyze', '📊 تحلیل متن', 'text', 'تحلیل شمارش کلمه نویسه جمله خواندن', 'متن رو بفرست', (i, a) => analyzeText(need(arg(i, a), 'متن رو بفرست رفیق.')), false),
  T('text.reverse_lines', '↩️ برعکس خط‌ها', 'text', 'برعکس خط', 'متن رو بفرست', (i, a) => lines(arg(i, a)).reverse().join('\n'), false),
  T('text.remove_empty', '🧹 حذف خط خالی', 'text', 'خط خالی', 'متن رو بفرست', (i, a) => lines(arg(i, a)).filter((l) => l.trim()).join('\n'), false),
  T('text.trim', '✂️ حذف فاصله اضافه', 'text', 'فاصله trim', 'متن رو بفرست', (i, a) => lines(arg(i, a)).map((l) => l.trim().replace(/[ \t]{2,}/g, ' ')).join('\n').trim(), false),
  T('text.strip_html', '🏷 حذف تگ HTML', 'text', 'html تگ', 'متن رو بفرست', (i, a) => htmlEntitiesDecode(String(arg(i, a)).replace(/<[^>]*>/g, ' ')).replace(/[ \t]{2,}/g, ' ').trim(), false),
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
  T('text.lorem', '📄 متن نمونه', 'text', 'لورم lorem نمونه', 'تعداد پاراگراف رو بنویس؛ مثلاً: ۲', (i, a) => {
    const count = Math.min(10, Math.max(1, Math.trunc(parseNum(String(arg(i, a)).trim() || '1'))));
    const fa = !/en/i.test(String(arg(i, a)));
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
  T('dev.timestamp', '⏱ تبدیل Timestamp', 'dev', 'timestamp زمان یونیکس', 'عدد timestamp یا تاریخ رو بنویس', (i, a) => {
    const raw = String(arg(i, a)).trim();
    if (/^[0-9۰-۹]+$/.test(raw)) {
      let sec = parseNum(raw);
      if (sec > 1e12) sec = Math.floor(sec / 1000);
      const date = new Date(sec * 1000);
      const j = gregorianToJalali(date.getUTCFullYear(), date.getUTCMonth() + 1, date.getUTCDate());
      return `میلادی: ${date.toISOString()}\nشمسی: ${fmtJalali(j)}`;
    }
    const date = new Date(raw);
    if (Number.isNaN(date.getTime())) throw new Error('timestamp یا تاریخ معتبر بنویس رفیق.');
    return `Timestamp: ${Math.floor(date.getTime() / 1000)}`;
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
    if (days < 0) { months--; days += 30; }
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

export const INSTANT_BY_ID = Object.fromEntries(INSTANT_TOOLS.map((t) => [t.id, t]));
export const INSTANT_CATALOG = INSTANT_TOOLS.map((t) => [t.id, t.title, t.aliases]);
export function runInstant(toolId, input, args) {
  const tool = INSTANT_BY_ID[toolId];
  if (!tool) throw new Error(`unknown instant tool: ${toolId}`);
  const result = tool.run(input ?? '', args ?? '');
  return String(result ?? '').slice(0, 3900) || 'نتیجه خالیه.';
}
export function instantKeyboard(groupId) {
  const tools = INSTANT_TOOLS.filter((t) => t.group === groupId);
  const rows = [];
  for (let k = 0; k < tools.length; k += 2) {
    rows.push(tools.slice(k, k + 2).map((t) => ({ text: t.title, callback_data: `inst:${t.id}` })));
  }
  rows.push([{ text: '‹ دسته‌ها', callback_data: 'menu:instant' }, { text: '🏠 منوی اصلی', callback_data: 'menu:home' }]);
  return { inline_keyboard: rows };
}
export function instantGroupsKeyboard() {
  const rows = [];
  for (let k = 0; k < INSTANT_GROUPS.length; k += 2) {
    rows.push(INSTANT_GROUPS.slice(k, k + 2).map(([id, title]) => ({ text: title, callback_data: `igroup:${id}` })));
  }
  rows.push([{ text: '‹ بازگشت', callback_data: 'menu:home' }]);
  return { inline_keyboard: rows };
}
