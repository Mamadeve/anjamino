'use strict';
/* Anjamino Mini App — first slice. Catalog-driven: catalog.json is generated
   from docs/COVERAGE.md by build_catalog.py (single source of truth shared
   with the bot). Client engines run fully on-device; other tools explain
   the bot/worker route instead of pretending. */
const tg = window.Telegram && window.Telegram.WebApp;
if (tg) { tg.ready(); tg.expand(); }

const I18N = {
  fa: { dir: 'rtl', brand: 'انجامینو', tag: 'بفرست، انجامش می‌دم.',
    hero: 'همه ابزارها، یک‌جا',
    sub: 'پردازش روی گوشی خودت انجام می‌شه؛ فایلت از گوشی بیرون نمی‌ره.',
    search: 'جستجوی ابزار… مثلاً: فشرده، رنگ، درصد', all: 'همه',
    empty: 'ابزاری پیدا نشد رفیق.', back: '‹ بازگشت به ابزارها',
    phone: 'روی گوشی', worker: 'در ربات', miniapp: 'مینی‌اپ',
    excluded: 'در دسترس نیست', secure: 'فقط محلی',
    run: 'انجامش بده', copy: 'کپی', send: 'ارسال به چت', download: 'دانلود',
    input: 'متن رو اینجا بنویس…', result: 'نتیجه',
    soon: 'این ابزار فعلاً در ربات انجام می‌شه؛ فایل یا متن رو به ربات بفرست تا انجامش بده. نسخه روی گوشی در موج بعدی میاد.',
    excludedNote: 'این ابزار به سخت‌افزار یا اجرای کد نیاز داره و در انجامینو ارائه نمی‌شه.',
    secureNote: 'برای امنیت، این کار فقط روی دستگاه خودت انجام می‌شه و رازش از چت رد نمی‌شه.',
    foot: 'انجامینو 🧰 بفرست، انجامش می‌دم.',
    stats: (n, p) => `${n} ابزار · ${p} ابزار همین حالا روی گوشی` },
  en: { dir: 'ltr', brand: 'Anjamino', tag: 'Send it, I will do it.',
    hero: 'Every tool, in one place',
    sub: 'Processing happens on your phone; your file never leaves it.',
    search: 'Search tools… e.g. compress, color, percent', all: 'All',
    empty: 'No tool found.', back: '‹ Back to tools',
    phone: 'On phone', worker: 'In bot', miniapp: 'Mini App',
    excluded: 'Unavailable', secure: 'Local only',
    run: 'Do it', copy: 'Copy', send: 'Send to chat', download: 'Download',
    input: 'Type your text here…', result: 'Result',
    soon: 'This tool currently runs in the bot; send the file or text there. The on-phone version comes in the next wave.',
    excludedNote: 'This tool needs device hardware or code execution and is not offered in Anjamino.',
    secureNote: 'For safety this runs only on your own device; secrets never pass through chat.',
    foot: 'Anjamino 🧰 Send it, I will do it.',
    stats: (n, p) => `${n} tools · ${p} already on-phone` },
};
let lang = localStorage.getItem('anjamino-lang') || 'fa';
let catalog = { tools: [] };
let activeCat = 'all';
const $ = (id) => document.getElementById(id);
const t = () => I18N[lang];
const faNum = (n) => lang === 'fa'
  ? String(n).replace(/\d/g, (d) => '۰۱۲۳۴۵۶۷۸۹'[d]) : String(n);

const CAT_COLORS={'Image tools':'var(--yellow)','PDF tools':'var(--coral)','Data tools':'var(--cyan)','Developer tools':'var(--lavender)','Text tools':'var(--mint)','Design tools':'var(--pink)','File tools':'var(--tan)','Utilities':'var(--acid)','Business tools':'var(--orange)','Social media tools':'var(--magenta)','Privacy & security':'var(--blue)','Media tools':'var(--rose)'};
function badge(tool) {
  if (window.ImageStudio && ImageStudio.ids.has(tool.id)) return ['phone', t().phone];
  if (window.PdfStudio && PdfStudio.ids.has(tool.id) && !['pdf-unlock','pdf-protect','pdf-change-password','pdf-restrict','docx-to-pdf','pptx-to-pdf','xlsx-to-pdf','html-to-pdf'].includes(tool.id)) return ['phone', t().phone];
  if (tool.client) return ['phone', t().phone];
  if (tool.surface === 'excluded') return ['off', t().excluded];
  if (tool.surface === 'secure-local') return ['off', t().secure];
  if (tool.surface === 'miniapp') return ['', t().miniapp];
  return ['', t().worker];
}
function applyLang() {
  document.documentElement.lang = lang;
  document.documentElement.dir = t().dir;
  $('brandTitle').textContent = t().brand;
  $('brandTag').textContent = t().tag;
  $('heroTitle').textContent = t().hero;
  $('heroSub').textContent = t().sub;
  $('search').placeholder = t().search;
  $('empty').textContent = t().empty;
  $('backBtn').textContent = t().back;
  $('footNote').textContent = t().foot;
  $('langToggle').textContent = lang === 'fa' ? 'EN' : 'فا';
  localStorage.setItem('anjamino-lang', lang);
  renderChips(); renderGrid();
  const m = location.hash.match(/#\/tool\/(.+)/);
  if (m) openTool(m[1], false);
}
function renderChips() {
  const cats = [...new Map(catalog.tools.map((x) =>
    [x.category, lang === 'fa' ? x.categoryFa : x.category])).entries()];
  $('categories').innerHTML = '';
  const mk = (key, label) => {
    const b = document.createElement('button');
    b.className = 'chip' + (activeCat === key ? ' active' : '');
    b.textContent = label;
    b.onclick = () => { activeCat = key; renderChips(); renderGrid(); };
    $('categories').appendChild(b);
  };
  mk('all', t().all);
  cats.forEach(([key, label]) => mk(key, label));
  const phone = catalog.tools.filter((x) => x.client || (window.ImageStudio && ImageStudio.ids.has(x.id)) || (window.PdfStudio && PdfStudio.ids.has(x.id))).length;
  $('stats').textContent = t().stats(faNum(catalog.tools.length), faNum(phone));
}
function renderGrid() {
  const q = $('search').value.trim().toLowerCase();
  const list = catalog.tools.filter((x) =>
    (activeCat === 'all' || x.category === activeCat) &&
    (!q || x.title.toLowerCase().includes(q) || x.id.includes(q) ||
     x.categoryFa.includes(q)));
  $('grid').innerHTML = '';
  $('empty').hidden = list.length > 0;
  for (const tool of list) {
    const [cls, label] = badge(tool);
    const card = document.createElement('button');
    card.className = 'card';
    card.style.setProperty('--cat', CAT_COLORS[tool.category] || 'var(--yellow)');
    card.style.animationDelay = Math.min(300, $('grid').children.length * 18) + 'ms';
    card.innerHTML = `<span class="cat"></span><strong></strong>` +
      (tool.desc ? `<span class="desc"></span>` : '') +
      `<span class="badge ${cls}">${label}</span>`;
    if (tool.desc) card.querySelector('.desc').textContent = tool.desc;
    card.querySelector('.cat').textContent =
      lang === 'fa' ? tool.categoryFa : tool.category;
    card.querySelector('strong').textContent = tool.title;
    card.onclick = () => { location.hash = tool.route; };
    $('grid').appendChild(card);
  }
}

/* ---------- client engines (on-device) ---------- */
const words = (s) => s.trim().split(/\s+/).filter(Boolean);
const ENGINES = {
  'word-count': (s) => {
    const w = words(s).length;
    const lines = s ? s.split('\n').length : 0;
    const sentences = (s.match(/[.!؟?。]+/g) || []).length;
    const mins = Math.max(1, Math.round(w / 180));
    return lang === 'fa'
      ? `کلمه: ${faNum(w)}\nنویسه: ${faNum(s.length)}\nخط: ${faNum(lines)}\nجمله: ${faNum(sentences)}\nزمان خواندن: حدود ${faNum(mins)} دقیقه`
      : `Words: ${w}\nCharacters: ${s.length}\nLines: ${lines}\nSentences: ${sentences}\nReading time: ~${mins} min`;
  },
  case: (s) => {
    const w = words(s.toLowerCase().replace(/[^a-z0-9\u0600-\u06FF ]/gi, ' '));
    const cap = (x) => x.charAt(0).toUpperCase() + x.slice(1);
    return ['UPPER: ' + s.toUpperCase(), 'lower: ' + s.toLowerCase(),
      'Title: ' + words(s).map(cap).join(' '),
      'camelCase: ' + w.map((x, i) => i ? cap(x) : x).join(''),
      'PascalCase: ' + w.map(cap).join(''),
      'snake_case: ' + w.join('_'), 'kebab-case: ' + w.join('-'),
      'CONSTANT: ' + w.join('_').toUpperCase()].join('\n');
  },
  slug: (s) => s.trim().toLowerCase()
    .replace(/[\u200c\s]+/g, '-').replace(/[^\w\u0600-\u06FF-]/g, '')
    .replace(/-+/g, '-').replace(/^-|-$/g, ''),
  base64: (s) => {
    try { return btoa(String.fromCharCode(...new TextEncoder().encode(s))); }
    catch { return lang === 'fa' ? 'نشد رفیق.' : 'Failed.'; }
  },
  json: (s) => {
    try { return JSON.stringify(JSON.parse(s), null, 2); }
    catch (e) { return (lang === 'fa' ? 'JSON معتبر نیست: ' : 'Invalid JSON: ') + e.message; }
  },
  hash: async (s) => {
    const buf = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(s));
    return [...new Uint8Array(buf)].map((b) => b.toString(16).padStart(2, '0')).join('');
  },
};
function textTool(tool, body) {
  body.innerHTML = `<textarea id="in" placeholder="${t().input}"></textarea>
    <div class="row"><button class="primary" id="run">${t().run}</button>
    <button class="secondary" id="copy">${t().copy}</button>
    <button class="secondary" id="send">${t().send}</button></div>
    <label>${t().result}</label><div class="out" id="out"></div>`;
  const out = body.querySelector('#out');
  body.querySelector('#run').onclick = async () => {
    out.textContent = await ENGINES[tool.client](body.querySelector('#in').value);
    out.classList.toggle('fa', lang === 'fa' && tool.client === 'word-count');
  };
  body.querySelector('#copy').onclick = () =>
    navigator.clipboard && navigator.clipboard.writeText(out.textContent);
  body.querySelector('#send').onclick = () => sendToChat(tool, out.textContent);
}
function sendToChat(tool, text) {
  if (tg && tg.sendData) tg.sendData(JSON.stringify({ tool: tool.id, result: text }));
  else if (navigator.clipboard) navigator.clipboard.writeText(text);
}
function colorTool(tool, body) {
  body.innerHTML = `<div class="row">
    <div><label>HEX</label><input type="text" id="hex" value="#0B4F5C"></div>
    <div><label>${lang === 'fa' ? 'رنگ دوم (کنتراست)' : 'Second color (contrast)'}</label>
    <input type="text" id="hex2" value="#F7F0DF"></div></div>
    <button class="primary" id="run">${t().run}</button><div class="out" id="out"></div>`;
  const parse = (h) => {
    const m = h.trim().match(/^#?([0-9a-f]{6})$/i);
    if (!m) return null;
    const n = parseInt(m[1], 16);
    return [n >> 16 & 255, n >> 8 & 255, n & 255];
  };
  const lum = ([r, g, b]) => [r, g, b].map((v) => {
    v /= 255; return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4;
  }).reduce((a, v, i) => a + v * [0.2126, 0.7152, 0.0722][i], 0);
  body.querySelector('#run').onclick = () => {
    const a = parse(body.querySelector('#hex').value);
    const b = parse(body.querySelector('#hex2').value);
    const out = body.querySelector('#out');
    if (!a || !b) { out.textContent = 'HEX ?'; return; }
    const [r, g, bl] = a;
    const mx = Math.max(r, g, bl) / 255, mn = Math.min(r, g, bl) / 255;
    const ratio = (Math.max(lum(a), lum(b)) + 0.05) / (Math.min(lum(a), lum(b)) + 0.05);
    out.textContent = `RGB: ${r}, ${g}, ${bl}\n` +
      `HSL lightness: ${Math.round((mx + mn) / 2 * 100)}%\n` +
      `Contrast: ${ratio.toFixed(2)}:1 ${ratio >= 4.5 ? '✅ WCAG AA' : '⚠️ < AA'}`;
  };
}
function calcTool(tool, body) {
  const isPercent = tool.client === 'percent';
  body.innerHTML = isPercent
    ? `<div class="row"><div><label>%</label><input type="number" id="a" value="25"></div>
       <div><label>${lang === 'fa' ? 'از عدد' : 'of'}</label>
       <input type="number" id="b" value="200"></div></div>
       <button class="primary" id="run">${t().run}</button><div class="out" id="out"></div>`
    : `<div class="row"><div><label>${lang === 'fa' ? 'مقدار' : 'Value'}</label>
       <input type="number" id="a" value="1"></div>
       <div><label>${lang === 'fa' ? 'تبدیل' : 'Convert'}</label><select id="u">
       <option value="km-mi">km → mile</option><option value="mi-km">mile → km</option>
       <option value="kg-lb">kg → lb</option><option value="lb-kg">lb → kg</option>
       <option value="c-f">°C → °F</option><option value="f-c">°F → °C</option>
       <option value="mb-gb">MB → GB</option><option value="gb-mb">GB → MB</option>
       </select></div></div>
       <button class="primary" id="run">${t().run}</button><div class="out" id="out"></div>`;
  body.querySelector('#run').onclick = () => {
    const a = parseFloat(body.querySelector('#a').value) || 0;
    const out = body.querySelector('#out');
    if (isPercent) {
      const b = parseFloat(body.querySelector('#b').value) || 0;
      out.textContent = `${a}% × ${b} = ${(a * b / 100).toLocaleString()}`;
      return;
    }
    const conv = { 'km-mi': (x) => x * 0.621371, 'mi-km': (x) => x / 0.621371,
      'kg-lb': (x) => x * 2.20462, 'lb-kg': (x) => x / 2.20462,
      'c-f': (x) => x * 9 / 5 + 32, 'f-c': (x) => (x - 32) * 5 / 9,
      'mb-gb': (x) => x / 1024, 'gb-mb': (x) => x * 1024 };
    out.textContent = conv[body.querySelector('#u').value](a).toFixed(4);
  };
}
function imageTool(tool, body) {
  body.innerHTML = `<input type="file" id="file" accept="image/*">
    <div class="row">
      <div><label>${lang === 'fa' ? 'فرمت خروجی' : 'Format'}</label>
        <select id="fmt"><option value="image/jpeg">JPG</option>
        <option value="image/png">PNG</option><option value="image/webp">WebP</option></select></div>
      <div><label>${lang === 'fa' ? 'کیفیت' : 'Quality'} <span id="qv">80</span>%</label>
        <input type="range" id="q" min="10" max="100" value="80"></div>
      <div><label>${lang === 'fa' ? 'عرض (۰ = اصلی)' : 'Width (0 = original)'}</label>
        <input type="number" id="w" value="0"></div></div>
    <button class="primary" id="run">${t().run}</button>
    <div class="out" id="out"></div><img class="preview" id="prev" alt="">
    <a class="secondary" id="dl" hidden>${t().download}</a>`;
  const q = body.querySelector('#q');
  q.oninput = () => { body.querySelector('#qv').textContent = q.value; };
  body.querySelector('#run').onclick = () => {
    const file = body.querySelector('#file').files[0];
    const out = body.querySelector('#out');
    if (!file) { out.textContent = lang === 'fa' ? 'اول عکس رو انتخاب کن.' : 'Pick an image first.'; return; }
    const img = new Image();
    img.onload = () => {
      const targetW = parseInt(body.querySelector('#w').value, 10) || img.width;
      const scale = Math.min(1, targetW / img.width) || 1;
      const canvas = document.createElement('canvas');
      canvas.width = Math.round(img.width * (targetW ? targetW / img.width : 1));
      canvas.height = Math.round(img.height * (targetW ? targetW / img.width : 1));
      canvas.getContext('2d').drawImage(img, 0, 0, canvas.width, canvas.height);
      const fmt = body.querySelector('#fmt').value;
      canvas.toBlob((blob) => {
        const url = URL.createObjectURL(blob);
        body.querySelector('#prev').src = url;
        const dl = body.querySelector('#dl');
        dl.href = url; dl.hidden = false;
        dl.download = 'anjamino.' + fmt.split('/')[1].replace('jpeg', 'jpg');
        out.textContent = `${img.width}×${img.height} → ${canvas.width}×${canvas.height} · ` +
          `${(file.size / 1024).toFixed(0)}KB → ${(blob.size / 1024).toFixed(0)}KB`;
        URL.revokeObjectURL(img.src);
      }, fmt, q.value / 100);
    };
    img.src = URL.createObjectURL(file);
  };
}
function openTool(id, push = true) {
  const tool = catalog.tools.find((x) => x.id === id);
  if (!tool) return;
  $('homeView').hidden = true;
  $('toolView').hidden = false;
  $('toolTitle').textContent = tool.title;
  $('toolMeta').textContent =
    `${lang === 'fa' ? tool.categoryFa : tool.category} · ${badge(tool)[1]}`;
  const body = $('toolBody');
  body.innerHTML = '';
  if (window.PdfStudio && PdfStudio.render(tool, body, lang)) { /* wave B */ }
  else if (window.ImageStudio && ImageStudio.render(tool, body, lang)) { /* wave A */ }
  else if (tool.client === 'image') imageTool(tool, body);
  else if (tool.client === 'color') colorTool(tool, body);
  else if (tool.client === 'percent' || tool.client === 'unit') calcTool(tool, body);
  else if (tool.client) textTool(tool, body);
  else body.innerHTML = `<p>${tool.surface === 'excluded' ? t().excludedNote
    : tool.surface === 'secure-local' ? t().secureNote : t().soon}</p>`;
  if (tg && tg.BackButton) {
    tg.BackButton.show();
    tg.BackButton.onClick(() => { location.hash = ''; });
  }
  window.scrollTo(0, 0);
}
function route() {
  const m = location.hash.match(/#\/tool\/(.+)/);
  if (m) openTool(decodeURIComponent(m[1]));
  else {
    $('toolView').hidden = true;
    $('homeView').hidden = false;
    if (tg && tg.BackButton) tg.BackButton.hide();
  }
}
$('backBtn').onclick = () => { location.hash = ''; };
$('langToggle').onclick = () => { lang = lang === 'fa' ? 'en' : 'fa'; applyLang(); };
$('search').addEventListener('input', renderGrid);
window.addEventListener('hashchange', route);

$('grid').innerHTML = Array.from({length:12},()=>'<div class="skeleton"></div>').join('');
fetch('catalog.json').then((r) => r.json()).then((data) => {
  catalog = data;
  applyLang();
  route();
  const startTool = new URLSearchParams(location.search).get('tool');
  if (startTool) location.hash = '#/tool/' + startTool;
}).catch(() => { $('stats').textContent = 'catalog.json ?'; });
