/* Anjamino datadesign-studio: bespoke jellykit-style tool pages for ALL
   Data tools (25) + Design tools (33) from catalog.json.
   Anatomy per tool: top bar (category / title / favourite / Related /
   Copy / Download / Local pill), dismissible tip, workspace + right
   inspector panel, bottom status bar. fa (RTL) / en, all engines run
   on-device: CSV/TSV table+chart+clean+profile, JSON tree/schema/diff,
   XML/YAML/SQL/Markdown/HTML converters, statistics; color, palette,
   gradient, contrast, shadow, radius, typography, CSS generators,
   SVG viewer/optimizer/inspector/PNG, icons, patterns, wallpapers.
   Export: window.DataDesignStudio = { ids, render(tool, body, lang, ctx) }.
   Integration (parent): load before app.js and route ids.has(tool.id)
   to render() in the editor-host branch, like CopyStudio/BespokeStudio. */
(function () {
'use strict';
let L = 'fa', CTX = null;
const fa = (a, b) => (L === 'fa' ? a : b);
const esc = (s) => String(s == null ? '' : s).replace(/[&<>\"']/g,
  (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const $ = (r, s) => r.querySelector(s), $$ = (r, s) => [...r.querySelectorAll(s)];
const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
const latin = (s) => String(s == null ? '' : s)
  .replace(/[۰-۹]/g, (d) => '۰۱۲۳۴۵۶۷۸۹'.indexOf(d))
  .replace(/[٠-٩]/g, (d) => '٠١٢٣٤٥٦٧٨٩'.indexOf(d)).replace(/[٬,]/g, '').replace('٫', '.');
const num = (v, d) => { const n = parseFloat(latin(v)); return isFinite(n) ? n : (d || 0); };
const fmt = (n, d) => {
  if (!isFinite(n)) return '—';
  const x = +(+n).toFixed(d == null ? 2 : d);
  return x.toLocaleString(L === 'fa' ? 'fa-IR' : 'en-US',
    { maximumFractionDigits: d == null ? 2 : d });
};
const r2 = (n) => Math.round(n * 100) / 100;
const bytes = (n) => n < 1024 ? n + ' B' : n < 1048576
  ? (n / 1024).toFixed(1) + ' KB' : (n / 1048576).toFixed(2) + ' MB';
function dl(blob, name) {
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob); a.download = name; document.body.appendChild(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(a.href), 4000);
}
const dlText = (txt, name, type) =>
  dl(new Blob([txt], { type: type || 'text/plain;charset=utf-8' }), name);
async function copy(txt) {
  let ok = false;
  try { await navigator.clipboard.writeText(txt); ok = true; } catch (e) { /* fall through */ }
  if (!ok && CTX && CTX.copyText) { try { ok = await CTX.copyText(txt); } catch (e) { /* noop */ } }
  if (CTX && CTX.toast) CTX.toast(ok ? fa('کپی شد', 'Copied') : fa('کپی نشد', 'Copy failed'));
  return ok;
}

/* ---------- one-time scoped styles (dd- prefix, jk tokens) ---------- */
function injectCss() {
  if (document.getElementById('dd-css')) return;
  const st = document.createElement('style'); st.id = 'dd-css';
  st.textContent = `
.dd-stage{border:1px solid var(--edge,#2a272321);border-radius:var(--r-lg,14px);
 background:var(--surface,#fdfcf9);min-height:300px;display:flex;align-items:center;
 justify-content:center;padding:22px;overflow:hidden;position:relative}
.dd-stage.checker{background-image:linear-gradient(45deg,#00000014 25%,transparent 25%),
 linear-gradient(-45deg,#00000014 25%,transparent 25%),
 linear-gradient(45deg,transparent 75%,#00000014 75%),
 linear-gradient(-45deg,transparent 75%,#00000014 75%);
 background-size:20px 20px;background-position:0 0,0 10px,10px -10px,-10px 0}
.dd-stage.dots{background-image:radial-gradient(var(--edge-strong,#2a27233d) 1px,transparent 1px);
 background-size:18px 18px}
.dd-code{border:1px solid var(--edge,#2a272321);border-radius:var(--r,10px);
 background:var(--surface-2,#efebe3);color:var(--ink,#2a2723);padding:10px 12px;
 font:12px/1.55 ui-monospace,SFMono-Regular,Menlo,Consolas,monospace;white-space:pre-wrap;
 word-break:break-word;max-height:300px;overflow:auto;margin:6px 0}
.dd-row{display:flex;gap:8px;align-items:center;flex-wrap:wrap;margin:8px 0}
.dd-row>.jk-btn{flex:1}
.dd-grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(150px,1fr));gap:10px}
.dd-stats{display:grid;grid-template-columns:repeat(auto-fill,minmax(min(118px,100%),1fr));gap:10px;margin:10px 0}
.dd-stat{border:1px solid var(--edge,#2a272321);border-radius:var(--r,10px);
 background:var(--surface,#fdfcf9);padding:10px 12px;min-width:0;overflow-wrap:anywhere}
.dd-stat b{display:block;font-size:19px;font-weight:850;letter-spacing:-.02em;overflow-wrap:anywhere}
.jk-check{display:flex;flex-direction:row;gap:8px;align-items:center;justify-content:flex-start;
 font-weight:650;margin:8px 0;cursor:pointer;text-align:start}
.jk-check>input[type=checkbox]{flex:none;width:18px;height:18px;margin:0;
 accent-color:var(--accent,#3554f5);cursor:pointer}
.dd-stat span{color:var(--ink-3,#6e6a62);font-size:12px;font-weight:700}
.dd-sw{display:grid;grid-template-columns:repeat(auto-fill,minmax(104px,1fr));gap:10px}
.dd-swatch{border:1px solid var(--edge,#2a272321);border-radius:var(--r,10px);overflow:hidden;
 background:var(--surface,#fdfcf9);cursor:pointer;padding:0;text-align:start;color:var(--ink,#2a2723)}
.dd-swatch i{display:block;height:64px}
.dd-swatch b,.dd-swatch span{display:block;padding:2px 9px;font-size:12px}
.dd-swatch span{color:var(--ink-3,#6e6a62);padding-bottom:7px}
.dd-bar{height:8px;border-radius:99px;background:var(--surface-2,#efebe3);overflow:hidden;min-width:70px}
.dd-bar i{display:block;height:100%;background:var(--accent,#3554f5)}
.dd-scroll{overflow:auto;max-height:520px}
.dd-chart{margin-inline:auto}
.dd-chart svg{width:100%;height:auto;display:block}
.dd-tablewrap{margin-top:12px}
.dd-tablewrap .jk-table th,.dd-tablewrap .jk-table td{padding:9px 12px;line-height:1.45}
.dd-tablewrap .jk-table th:first-child,.dd-tablewrap .jk-table td:first-child{text-align:center}
.dd-miss{background:#d4291b26!important}.dd-dup{background:#f6dc8455!important}
.dd-ok{color:var(--success,#12804a);font-weight:800}
.dd-bad{color:var(--danger,#d4291b);font-weight:800}
.dd-big{font-size:44px;font-weight:900;letter-spacing:-.03em;line-height:1.05}
.dd-chip{display:inline-block;border:1px solid var(--edge-strong,#2a27233d);border-radius:99px;
 padding:3px 10px;font-size:12px;font-weight:750;margin:2px}
.dd-icons{display:grid;grid-template-columns:repeat(auto-fill,minmax(74px,1fr));gap:8px}
.dd-icon{border:1px solid var(--edge,#2a272321);border-radius:var(--r,10px);
 background:var(--surface,#fdfcf9);color:var(--ink,#2a2723);padding:10px 4px;cursor:pointer;
 display:flex;flex-direction:column;align-items:center;gap:5px;font-size:11px;font-weight:700}
.dd-icon:hover{box-shadow:var(--sh,0 4px 14px #2a27230f);transform:translateY(-1px)}
.dd-icon svg{width:26px;height:26px}
.dd-tree details{margin-inline-start:14px}
.dd-k{color:var(--accent,#3554f5);font-weight:750}
.dd-s{color:var(--success,#12804a)}.dd-n{color:#b25e09}.dd-b{color:#8b5cf6}
.dd-add{background:#12804a1f}.dd-del{background:#d4291b1a;text-decoration:line-through}
.dd-canvas{max-width:100%;height:auto;border-radius:var(--r,10px);
 border:1px solid var(--edge,#2a272321)}
.dd-pair{display:flex;gap:8px;align-items:center}
.dd-pair input[type=color]{width:52px;height:40px;flex:0 0 52px;padding:0;
 border:1px solid var(--edge,#2a272321);border-radius:var(--r,10px);background:none;cursor:pointer}
.dd-pair .jk-input{flex:1;min-width:0}
.dd-spec{border:1px solid var(--edge,#2a272321);border-radius:var(--r,10px);
 background:var(--surface,#fdfcf9);padding:16px;margin:10px 0;overflow:auto}
@media(max-width:820px){.dd-stage{min-height:220px;padding:14px}.dd-big{font-size:34px}}`;
  document.head.appendChild(st);
}

/* ---------- jellykit anatomy shell ---------- */
function shell(body, tool, cat, tip, rail, right, center) {
  injectCss();
  body.innerHTML = `<div class="jk">
  <div class="jk-top"><span class="jk-cat">${esc(cat)}</span><h1>${esc(tool.title || tool.id)}</h1>
   <button class="jk-ico" data-act="fav" title="★">${CTX && CTX.isFav && CTX.isFav() ? '⭐' : '☆'}</button>
   <a class="jk-link" href="#related">↗ ${fa('مرتبط', 'Related')}</a><span class="jk-spacer"></span>
   <button class="jk-btn ghost" data-act="copy">⧉ ${fa('کپی', 'Copy')}</button>
   <button class="jk-btn primary" data-act="export">⬇ ${fa('دانلود', 'Download')}</button>
   <span class="jk-local">● ${fa('محلی', 'Local')}</span></div>
  <div class="jk-tip">💡 ${esc(tip)}<button class="jk-x" data-act="tipx">✕</button></div>
  <div class="jk-main">${rail ? `<nav class="jk-rail">${rail}</nav>` : ''}
   <section class="jk-center">${center}</section>
   <aside class="jk-right">${right}</aside></div>
  <div class="jk-status"><span data-status>● ${fa('آماده', 'Ready')}</span>
   <span class="jk-end">${fa('روی همین دستگاه اجرا می‌شه · چیزی آپلود نمی‌شه',
     'Runs in this browser · nothing uploaded')}</span></div></div>`;
  const fav = $(body, '[data-act=fav]');
  if (fav) fav.onclick = () => {
    if (CTX && CTX.toggleFav) CTX.toggleFav();
    fav.textContent = CTX && CTX.isFav && CTX.isFav() ? '⭐' : '☆';
  };
  const tx = $(body, '[data-act=tipx]');
  if (tx) tx.onclick = () => { const e = $(body, '.jk-tip'); if (e) e.remove(); };
  return {
    status: (s) => { const e = $(body, '[data-status]'); if (e) e.textContent = '● ' + s; },
    onCopy: (fn) => { $(body, '[data-act=copy]').onclick = fn; },
    onExport: (fn) => { $(body, '[data-act=export]').onclick = fn; },
  };
}
const railBtns = (items, active) => items.map(([id, ico, label]) =>
  `<button class="jk-railbtn ${id === active ? 'on' : ''}" data-rail="${id}" title="${esc(label)}">${ico}<small>${esc(label)}</small></button>`).join('');
function bindRail(body, fn) {
  $$(body, '[data-rail]').forEach((b) => {
    b.onclick = () => {
      $$(body, '[data-rail]').forEach((x) => x.classList.toggle('on', x === b));
      fn(b.dataset.rail);
    };
  });
}
const seg = (k, items, val) => `<div class="jk-seg" data-segbox="${k}">${items.map(([v, l]) =>
  `<button data-segk="${k}" data-segv="${esc(v)}" class="${String(v) === String(val) ? 'on' : ''}">${esc(l)}</button>`).join('')}</div>`;
const fld = (label, inner) =>
  `<label class="jk-field"><span>${esc(label)}</span>${inner}</label>`;
const range = (k, label, min, max, val, step, unit) =>
  `<label class="jk-field"><span>${esc(label)} <b data-valfor="${k}"><bdi dir="ltr">${val}${unit || ''}</bdi></b></span>
   <input type="range" class="${min < 0 && max > 0 ? 'range-bipolar' : ''}" data-k="${k}" data-unit="${unit || ''}" min="${min}" max="${max}" step="${step || 1}" value="${val}"></label>`;
const numIn = (k, label, val, step) => fld(label,
  `<input class="jk-input" type="number" data-k="${k}" value="${val}" step="${step || 'any'}">`);
const textIn = (k, label, val, ph) => fld(label,
  `<input class="jk-input" type="text" data-k="${k}" value="${esc(val || '')}" placeholder="${esc(ph || '')}">`);
const selIn = (k, label, items, val) => fld(label,
  `<select class="jk-input" data-k="${k}">${items.map(([v, l]) =>
    `<option value="${esc(v)}" ${String(v) === String(val) ? 'selected' : ''}>${esc(l)}</option>`).join('')}</select>`);
const checkIn = (k, label, val) =>
  `<label class="jk-check"><input type="checkbox" data-k="${k}" ${val ? 'checked' : ''}> <bdi>${esc(label)}</bdi></label>`;
const colorIn = (k, label, val) => fld(label,
  `<span class="dd-pair"><input type="color" data-k="${k}" value="${val}">
   <input class="jk-input mono" type="text" data-khex="${k}" value="${val}" dir="ltr" spellcheck="false"
    autocomplete="off" placeholder="#RRGGBB" aria-label="HEX"></span>`);
const outBlock = (label) => `<h3>${esc(label || fa('خروجی', 'Output'))}</h3>
  <pre class="dd-code" data-code dir="ltr"></pre>
  <div class="dd-row"><button class="jk-btn" data-outcopy>⧉ ${fa('کپی', 'Copy')}</button>
  <button class="jk-btn" data-outdl>⬇ ${fa('دانلود', 'Download')}</button></div>`;
/* Bind every [data-k] / seg / hex-pair control into state, then update(). */
function bindControls(root, st, update) {
  $$(root, '[data-k]').forEach((el) => {
    const k = el.dataset.k;
    let lastVal;
    const apply = () => {
      const curVal = el.type === 'checkbox' ? el.checked : el.value;
      if (el.type === 'range' && curVal === lastVal) return; /* slider input+change pair */
      lastVal = curVal;
      if (el.type === 'checkbox') st[k] = el.checked;
      else if (el.type === 'range' || el.type === 'number') st[k] = num(el.value, st[k]);
      else st[k] = el.value;
      const badge = $(root, `[data-valfor="${k}"]`);
      if (badge) (badge.querySelector('bdi') || badge).textContent =
        el.value + (el.dataset.unit || '');
      if (el.type === 'color') {
        const hx = $(root, `[data-khex="${k}"]`); if (hx) hx.value = el.value;
      }
      update(k);
    };
    el.addEventListener('input', apply);
    el.addEventListener('change', apply);
  });
  $$(root, '[data-khex]').forEach((el) => {
    const applyHex = (normalize) => {
      const v = normHex(el.value);
      el.setAttribute('aria-invalid', v ? 'false' : 'true');
      el.style.borderColor = v ? '' : 'var(--danger,#d4291b)';
      if (!v) return;
      if (normalize) el.value = v;
      st[el.dataset.khex] = v;
      const c = $(root, `[data-k="${el.dataset.khex}"]`); if (c) c.value = v;
      update(el.dataset.khex);
    };
    el.addEventListener('input', () => applyHex(false));
    el.addEventListener('change', () => applyHex(true));
  });
  $$(root, '[data-segk]').forEach((b) => {
    b.onclick = () => {
      const k = b.dataset.segk;
      $$(root, `[data-segk="${k}"]`).forEach((x) => x.classList.toggle('on', x === b));
      const v = b.dataset.segv;
      st[k] = /^-?\d+(\.\d+)?$/.test(v) && typeof st[k] === 'number' ? +v : v;
      update(k);
    };
  });
}
/* Wire top-bar + right-panel copy/download to a getOut() -> {text|blob,name,type} */
function bindOut(body, ui, getOut) {
  const doCopy = async () => {
    const o = getOut() || {};
    if (o.text != null) await copy(o.text);
    else if (o.blob && navigator.clipboard && window.ClipboardItem) {
      try {
        await navigator.clipboard.write([new ClipboardItem({ [o.blob.type]: o.blob })]);
        if (CTX && CTX.toast) CTX.toast(fa('کپی شد', 'Copied'));
      } catch (e) { if (CTX && CTX.toast) CTX.toast(fa('کپی نشد', 'Copy failed')); }
    }
  };
  const doDl = () => {
    const o = getOut() || {};
    if (o.blob) dl(o.blob, o.name || 'anjamino-output');
    else dlText(o.text || '', o.name || 'anjamino.txt', o.type);
    ui.status(fa('دانلود شد', 'Downloaded') + ' ✓');
  };
  ui.onCopy(doCopy); ui.onExport(doDl);
  const c = $(body, '[data-outcopy]'); if (c) c.onclick = doCopy;
  const d = $(body, '[data-outdl]'); if (d) d.onclick = doDl;
  return { doCopy, doDl };
}
function setCode(body, text) {
  const e = $(body, '[data-code]'); if (e) e.textContent = text;
}
function dropHtml(accept, label) {
  return `<div class="jk-drop" data-drop style="min-height:150px"><div class="jk-drop-ico">📂</div>
   <p>${esc(label || fa('فایل رو اینجا بنداز یا انتخاب کن', 'Drop a file here or choose one'))}</p>
   <button class="jk-btn primary" data-pick>${fa('انتخاب فایل', 'Choose file')}</button>
   <p class="jk-hint">${fa('یا بچسبون', 'or paste')} Ctrl+V</p>
   <input type="file" hidden accept="${accept}"></div>`;
}
function bindDrop(root, onFiles, multi) {
  const d = $(root, '[data-drop]'); if (!d) return;
  const inp = $(d, 'input[type=file]'); if (multi) inp.multiple = true;
  const open = (e) => { if (e) e.stopPropagation(); inp.value = ''; inp.click(); };
  $(d, '[data-pick]').onclick = open; d.onclick = open;
  inp.onchange = () => { if (inp.files.length) onFiles([...inp.files]); };
  ['dragover', 'dragleave', 'drop'].forEach((ev) => d.addEventListener(ev, (e) => {
    e.preventDefault();
    d.classList.toggle('over', ev === 'dragover');
    if (ev === 'drop' && e.dataTransfer.files.length) onFiles([...e.dataTransfer.files]);
  }));
}
const statCards = (items) => `<div class="dd-stats">${items.map(([v, l]) =>
  `<div class="dd-stat"><b>${esc(v)}</b><span>${esc(l)}</span></div>`).join('')}</div>`;

/* ================= color engine ================= */
function normHex(v) {
  let s = latin(v).trim().toLowerCase();
  if (!s.startsWith('#')) s = '#' + s;
  if (/^#[0-9a-f]{3}$/.test(s)) s = '#' + [...s.slice(1)].map((c) => c + c).join('');
  return /^#[0-9a-f]{6}$/.test(s) ? s : null;
}
function hexRgb(hex) {
  const h = normHex(hex) || '#000000';
  return { r: parseInt(h.slice(1, 3), 16), g: parseInt(h.slice(3, 5), 16),
    b: parseInt(h.slice(5, 7), 16) };
}
const rgbHex = (r, g, b) => '#' + [r, g, b]
  .map((v) => clamp(Math.round(v), 0, 255).toString(16).padStart(2, '0')).join('');
function rgbHsl(r, g, b) {
  r /= 255; g /= 255; b /= 255;
  const mx = Math.max(r, g, b), mn = Math.min(r, g, b), l = (mx + mn) / 2;
  if (mx === mn) return { h: 0, s: 0, l: l * 100 };
  const d = mx - mn, s = l > .5 ? d / (2 - mx - mn) : d / (mx + mn);
  let h = mx === r ? (g - b) / d + (g < b ? 6 : 0)
    : mx === g ? (b - r) / d + 2 : (r - g) / d + 4;
  return { h: h * 60, s: s * 100, l: l * 100 };
}
function hslHex(h, s, l) {
  h = ((h % 360) + 360) % 360 / 360; s = clamp(s, 0, 100) / 100; l = clamp(l, 0, 100) / 100;
  if (!s) { const v = l * 255; return rgbHex(v, v, v); }
  const q = l < .5 ? l * (1 + s) : l + s - l * s, p = 2 * l - q;
  const f = (t) => {
    t = ((t % 1) + 1) % 1;
    return (t < 1 / 6 ? p + (q - p) * 6 * t : t < 1 / 2 ? q
      : t < 2 / 3 ? p + (q - p) * (2 / 3 - t) * 6 : p) * 255;
  };
  return rgbHex(f(h + 1 / 3), f(h), f(h - 1 / 3));
}
function rgbHsv(r, g, b) {
  r /= 255; g /= 255; b /= 255;
  const mx = Math.max(r, g, b), mn = Math.min(r, g, b), d = mx - mn;
  let h = 0;
  if (d) h = mx === r ? 60 * (((g - b) / d) % 6) : mx === g
    ? 60 * ((b - r) / d + 2) : 60 * ((r - g) / d + 4);
  return { h: (h + 360) % 360, s: mx ? d / mx * 100 : 0, v: mx * 100 };
}
function luminance(hex) {
  const { r, g, b } = hexRgb(hex);
  const f = (v) => { v /= 255; return v <= .03928 ? v / 12.92 : Math.pow((v + .055) / 1.055, 2.4); };
  return .2126 * f(r) + .7152 * f(g) + .0722 * f(b);
}
function contrastRatio(a, b) {
  const x = luminance(a), y = luminance(b);
  return (Math.max(x, y) + .05) / (Math.min(x, y) + .05);
}
const mixHex = (a, b, t) => {
  const x = hexRgb(a), y = hexRgb(b);
  return rgbHex(x.r + (y.r - x.r) * t, x.g + (y.g - x.g) * t, x.b + (y.b - x.b) * t);
};
const shiftHsl = (hex, dh, ds, dl) => {
  const { r, g, b } = hexRgb(hex), c = rgbHsl(r, g, b);
  return hslHex(c.h + (dh || 0), clamp(c.s + (ds || 0), 0, 100), clamp(c.l + (dl || 0), 0, 100));
};
const onColor = (hex) => contrastRatio(hex, '#ffffff') >= contrastRatio(hex, '#111111')
  ? '#ffffff' : '#111111';
const CVD = { /* Machado-style simulation matrices */
  protanopia: [.567, .433, 0, .558, .442, 0, 0, .242, .758],
  deuteranopia: [.625, .375, 0, .7, .3, 0, 0, .3, .7],
  tritanopia: [.95, .05, 0, 0, .433, .567, 0, .475, .525],
  achromatopsia: [.299, .587, .114, .299, .587, .114, .299, .587, .114],
  protanomaly: [.817, .183, 0, .333, .667, 0, 0, .125, .875],
  deuteranomaly: [.8, .2, 0, .258, .742, 0, 0, .142, .858],
  tritanomaly: [.967, .033, 0, 0, .733, .267, 0, .183, .817],
  achromatomaly: [.618, .320, .062, .163, .775, .062, .163, .320, .516],
};
function cvdHex(hex, type) {
  const m = CVD[type]; if (!m) return normHex(hex);
  const { r, g, b } = hexRgb(hex);
  return rgbHex(m[0] * r + m[1] * g + m[2] * b, m[3] * r + m[4] * g + m[5] * b,
    m[6] * r + m[7] * g + m[8] * b);
}

/* ================= data engines ================= */
function parseDelimited(text, delim) {
  const rows = []; let row = [], cur = '', q = false;
  const s = String(text || '').replace(/^\ufeff/, '');
  for (let i = 0; i < s.length; i++) {
    const c = s[i];
    if (q) {
      if (c === '"') { if (s[i + 1] === '"') { cur += '"'; i++; } else q = false; }
      else cur += c;
    } else if (c === '"' && cur === '') q = true;
    else if (c === delim) { row.push(cur); cur = ''; }
    else if (c === '\n') { row.push(cur); rows.push(row); row = []; cur = ''; }
    else if (c !== '\r') cur += c;
  }
  if (cur !== '' || row.length) { row.push(cur); rows.push(row); }
  return rows;
}
function detectDelim(text) {
  const first = String(text || '').split('\n').slice(0, 5).join('\n');
  return [',', '\t', ';', '|']
    .sort((a, b) => first.split(b).length - first.split(a).length)[0];
}
const delimName = (d) => d === '\t' ? 'Tab' : d === ',' ? 'Comma'
  : d === ';' ? 'Semicolon' : 'Pipe';
function toDelimited(rows, delim) {
  return rows.map((r) => r.map((c) => {
    const s = String(c == null ? '' : c);
    return s.includes(delim) || /["\n\r]/.test(s)
      ? '"' + s.replace(/"/g, '""') + '"' : s;
  }).join(delim)).join('\n');
}
const isNumCell = (v) => v !== '' && v != null && isFinite(Number(latin(v)));
function cellType(v) {
  if (v === '' || v == null) return 'empty';
  if (isNumCell(v)) return 'number';
  if (/^(true|false)$/i.test(v)) return 'boolean';
  if (/^\d{4}-\d{2}-\d{2}([ t]\d{2}:\d{2})?/.test(v)) return 'date';
  return 'text';
}
function profileCols(head, rows) {
  return head.map((h, i) => {
    const vals = rows.map((r) => r[i] == null ? '' : String(r[i]));
    const present = vals.filter((v) => v.trim() !== '');
    const nums = present.filter(isNumCell).map((v) => Number(latin(v)));
    const types = {};
    present.forEach((v) => { types[cellType(v)] = (types[cellType(v)] || 0) + 1; });
    const type = Object.entries(types).sort((a, b) => b[1] - a[1])[0];
    const freq = {};
    present.forEach((v) => { freq[v] = (freq[v] || 0) + 1; });
    const top = Object.entries(freq).sort((a, b) => b[1] - a[1]).slice(0, 3);
    const st = nums.length ? statsOf(nums) : null;
    return { name: h, i, type: type ? type[0] : 'empty', count: present.length,
      missing: vals.length - present.length, unique: new Set(present).size,
      nums: st, top };
  });
}
function statsOf(nums) {
  const a = [...nums].sort((x, y) => x - y), n = a.length;
  if (!n) return null;
  const sum = a.reduce((x, y) => x + y, 0), mean = sum / n;
  const q = (p) => {
    const idx = (n - 1) * p, lo = Math.floor(idx), hi = Math.ceil(idx);
    return a[lo] + (a[hi] - a[lo]) * (idx - lo);
  };
  const varP = a.reduce((s, v) => s + (v - mean) ** 2, 0) / n;
  const varS = n > 1 ? a.reduce((s, v) => s + (v - mean) ** 2, 0) / (n - 1) : 0;
  const freq = {}; a.forEach((v) => { freq[v] = (freq[v] || 0) + 1; });
  const maxF = Math.max(...Object.values(freq));
  const modes = Object.keys(freq).filter((k) => freq[k] === maxF).map(Number);
  const q1 = q(.25), q3 = q(.75), iqr = q3 - q1;
  return { n, sum, mean, median: q(.5), modes, modeFreq: maxF,
    min: a[0], max: a[n - 1], range: a[n - 1] - a[0], q1, q3, iqr,
    p10: q(.1), p90: q(.9), p95: q(.95), p99: q(.99),
    varP, varS, sdP: Math.sqrt(varP), sdS: Math.sqrt(varS),
    outliers: a.filter((v) => v < q1 - 1.5 * iqr || v > q3 + 1.5 * iqr), sorted: a };
}
const parseNums = (text) => String(text || '').split(/[\s,;|]+/)
  .map((s) => latin(s)).filter((s) => s !== '' && isFinite(Number(s))).map(Number);
function tableHtml(head, rows, opts) {
  const o = opts || {}, limit = o.limit || 300;
  const cellCls = o.cellCls || (() => '');
  return `<div class="jk-tablewrap dd-scroll dd-tablewrap"><table class="jk-table" dir="auto">
   <thead><tr>${o.index ? '<th>#</th>' : ''}${head.map((h, i) =>
     `<th data-col="${i}">${esc(h)}${o.sortCol === i ? (o.sortDir > 0 ? ' ▲' : ' ▼') : ''}</th>`).join('')}</tr></thead>
   <tbody>${rows.slice(0, limit).map((r, ri) =>
     `<tr class="${o.rowCls ? o.rowCls(r, ri) : ''}">${o.index ? `<td>${ri + 1}</td>` : ''}${
       head.map((_, i) => `<td class="${cellCls(r, ri, i)}">${esc(r[i] == null ? '' : r[i])}</td>`).join('')}</tr>`).join('')}
   </tbody></table></div>
   ${rows.length > limit ? `<p class="jk-hint">${fa('نمایش', 'Showing')} ${fmt(limit, 0)} / ${fmt(rows.length, 0)}</p>` : ''}`;
}
/* --- structured converters: JSON / YAML / XML / SQL / Markdown / HTML --- */
function sortKeysDeep(v) {
  if (Array.isArray(v)) return v.map(sortKeysDeep);
  if (v && typeof v === 'object')
    return Object.fromEntries(Object.keys(v).sort().map((k) => [k, sortKeysDeep(v[k])]));
  return v;
}
function flattenObj(v, prefix, out) {
  out = out || {};
  if (v && typeof v === 'object' && !Array.isArray(v)) {
    const keys = Object.keys(v);
    if (!keys.length && prefix) out[prefix] = '';
    keys.forEach((k) => flattenObj(v[k], prefix ? prefix + '.' + k : k, out));
  } else if (Array.isArray(v) && v.length && v.every((x) => x && typeof x === 'object')) {
    out[prefix] = JSON.stringify(v);
  } else out[prefix] = v == null ? '' : v;
  return out;
}
function rowsFromJson(v, flatten) {
  const arr = Array.isArray(v) ? v : [v];
  const objs = arr.map((x) => x && typeof x === 'object' && !Array.isArray(x)
    ? (flatten ? flattenObj(x) : Object.fromEntries(Object.entries(x)
        .map(([k, val]) => [k, val && typeof val === 'object' ? JSON.stringify(val) : val])))
    : { value: x && typeof x === 'object' ? JSON.stringify(x) : x });
  const head = [...new Set(objs.flatMap((o) => Object.keys(o)))];
  return { head, rows: objs.map((o) => head.map((h) => o[h] == null ? '' : String(o[h]))) };
}
const objsFromRows = (head, rows, typed) => rows.map((r) => Object.fromEntries(
  head.map((h, i) => {
    const v = r[i] == null ? '' : String(r[i]);
    if (!typed) return [h, v];
    if (v === '') return [h, null];
    if (isNumCell(v)) return [h, Number(latin(v))];
    if (/^(true|false)$/i.test(v)) return [h, /^true$/i.test(v)];
    return [h, v];
  })));
function toYaml(v, indent) {
  indent = indent || 0;
  const pad = '  '.repeat(indent);
  if (v === null || v === undefined) return 'null';
  if (typeof v === 'number' || typeof v === 'boolean') return String(v);
  if (typeof v === 'string')
    return v === '' || /[:#\-\[\]{},&*!|>'"%@`]/.test(v) || /^\s|\s$/.test(v)
      ? JSON.stringify(v) : v;
  if (Array.isArray(v)) {
    if (!v.length) return '[]';
    return v.map((x) => x && typeof x === 'object'
      ? pad + '-\n' + toYaml(x, indent + 1)
      : pad + '- ' + toYaml(x, 0)).join('\n');
  }
  const keys = Object.keys(v);
  if (!keys.length) return '{}';
  return keys.map((k) => {
    const x = v[k];
    return x && typeof x === 'object' && Object.keys(x).length
      ? pad + k + ':\n' + toYaml(x, indent + 1)
      : pad + k + ': ' + toYaml(x, 0);
  }).join('\n');
}
function parseYaml(text) { /* practical subset: maps, lists, scalars, flow JSON */
  const lines = String(text).split('\n')
    .filter((l) => l.trim() && !l.trim().startsWith('#'))
    .map((l) => ({ indent: l.length - l.trimStart().length, s: l.trim() }));
  let pos = 0;
  const scalar = (s) => {
    if (s === 'null' || s === '~') return null;
    if (s === 'true') return true; if (s === 'false') return false;
    if (/^-?\d+(\.\d+)?([eE][+-]?\d+)?$/.test(s)) return Number(s);
    if ((s.startsWith('"') && s.endsWith('"')) || s.startsWith('[') || s.startsWith('{')) {
      try { return JSON.parse(s); } catch (e) { /* keep string */ }
    }
    if (s.startsWith("'") && s.endsWith("'")) return s.slice(1, -1).replace(/''/g, "'");
    return s;
  };
  function block(indent) {
    if (pos >= lines.length) return null;
    if (lines[pos].s.startsWith('- ') || lines[pos].s === '-') {
      const arr = [];
      while (pos < lines.length && lines[pos].indent === indent
          && (lines[pos].s.startsWith('- ') || lines[pos].s === '-')) {
        const rest = lines[pos].s.slice(1).trim(); pos++;
        if (!rest) arr.push(block(lines[pos] ? lines[pos].indent : indent + 2));
        else if (/^[^:]+:(\s|$)/.test(rest) && !rest.startsWith('"')) {
          const obj = {}; const [k, ...vp] = rest.split(':');
          const v = vp.join(':').trim();
          obj[k.trim()] = v ? scalar(v)
            : (pos < lines.length && lines[pos].indent > indent
              ? block(lines[pos].indent) : null);
          while (pos < lines.length && lines[pos].indent > indent) {
            const sub = block(lines[pos].indent);
            if (sub && typeof sub === 'object' && !Array.isArray(sub)) Object.assign(obj, sub);
            else break;
          }
          arr.push(obj);
        } else arr.push(scalar(rest));
      }
      return arr;
    }
    const obj = {};
    while (pos < lines.length && lines[pos].indent === indent
        && !lines[pos].s.startsWith('- ')) {
      const m = lines[pos].s.match(/^([^:]+):(\s+(.*))?$/);
      if (!m) throw new Error('YAML: ' + lines[pos].s);
      pos++;
      obj[m[1].trim()] = m[3] != null && m[3] !== '' ? scalar(m[3].trim())
        : (pos < lines.length && lines[pos].indent > indent
          ? block(lines[pos].indent) : null);
    }
    return obj;
  }
  if (!lines.length) return null;
  return block(lines[0].indent);
}
const xmlEsc = (s) => String(s).replace(/[<>&"']/g,
  (c) => ({ '<': '&lt;', '>': '&gt;', '&': '&amp;', '"': '&quot;', "'": '&apos;' }[c]));
const xmlName = (s) => String(s).trim().replace(/[^A-Za-z0-9_.-]/g, '_')
  .replace(/^([^A-Za-z_])/, '_$1') || 'item';
function toXml(v, name, indent) {
  indent = indent || 0;
  const pad = '  '.repeat(indent), tag = xmlName(name || 'root');
  if (v === null || v === undefined) return pad + '<' + tag + ' />';
  if (typeof v !== 'object')
    return pad + '<' + tag + '>' + xmlEsc(v) + '</' + tag + '>';
  if (Array.isArray(v))
    return v.map((x) => toXml(x, name || 'item', indent)).join('\n');
  const keys = Object.keys(v);
  if (!keys.length) return pad + '<' + tag + ' />';
  return pad + '<' + tag + '>\n'
    + keys.map((k) => toXml(v[k], k, indent + 1)).join('\n')
    + '\n' + pad + '</' + tag + '>';
}
function parseXml(text) { /* small safe XML -> JS (no DOMParser dependency) */
  const s = String(text).replace(/<\?[\s\S]*?\?>/g, '').replace(/<!--[\s\S]*?-->/g, '')
    .replace(/<!DOCTYPE[^>]*>/gi, '');
  let i = 0;
  const unesc = (t) => t.replace(/&(#x?[0-9a-fA-F]+|lt|gt|amp|quot|apos);/g, (m, e) => {
    if (e[0] === '#') return String.fromCodePoint(parseInt(e.slice(e[1] === 'x' ? 2 : 1),
      e[1] === 'x' ? 16 : 10));
    return { lt: '<', gt: '>', amp: '&', quot: '"', apos: "'" }[e];
  }).trim();
  function parseNode() {
    while (i < s.length && /\s/.test(s[i])) i++;
    if (s[i] !== '<') throw new Error('XML: expected < at ' + i);
    const m = s.slice(i).match(/^<([A-Za-z_][\w:.-]*)((?:\s+[\w:.-]+\s*=\s*(?:"[^"]*"|'[^']*'))*)\s*(\/?)>/);
    if (!m) throw new Error('XML: bad tag at ' + i);
    i += m[0].length;
    const node = {}, attrs = {};
    const attrRe = /([\w:.-]+)\s*=\s*(?:"([^"]*)"|'([^']*)')/g; let am;
    while ((am = attrRe.exec(m[2]))) attrs[am[1]] = unesc(am[2] != null ? am[2] : am[3]);
    if (Object.keys(attrs).length) node['@attrs'] = attrs;
    if (m[3] === '/') return [m[1], Object.keys(node).length ? node : ''];
    let textBuf = '';
    while (i < s.length) {
      if (s.startsWith('</', i)) {
        const cm = s.slice(i).match(/^<\/([\w:.-]+)\s*>/);
        if (!cm) throw new Error('XML: bad closing tag');
        i += cm[0].length;
        const t = unesc(textBuf);
        if (!Object.keys(node).length) return [m[1], t];
        if (t) node['#text'] = t;
        return [m[1], node];
      }
      if (s.startsWith('<![CDATA[', i)) {
        const end = s.indexOf(']]>', i);
        textBuf += s.slice(i + 9, end < 0 ? s.length : end);
        i = end < 0 ? s.length : end + 3;
      } else if (s[i] === '<') {
        const [k, v] = parseNode();
        if (k in node) node[k] = Array.isArray(node[k]) ? [...node[k], v] : [node[k], v];
        else node[k] = v;
      } else { textBuf += s[i]; i++; }
    }
    throw new Error('XML: unclosed <' + m[1] + '>');
  }
  const [root, val] = parseNode();
  return { [root]: val };
}
const sqlVal = (v) => v === '' || v == null ? 'NULL'
  : isNumCell(v) ? String(Number(latin(v)))
  : "'" + String(v).replace(/'/g, "''") + "'";
function toSql(head, rows, table, withCreate) {
  const t = xmlName(table || 'data');
  const cols = head.map((h) => '"' + String(h).replace(/"/g, '""') + '"');
  let out = '';
  if (withCreate) {
    const types = head.map((h, i) => rows.every((r) => r[i] === '' || isNumCell(r[i]))
      ? 'NUMERIC' : 'TEXT');
    out += 'CREATE TABLE ' + t + ' (\n'
      + head.map((h, i) => '  ' + cols[i] + ' ' + types[i]).join(',\n') + '\n);\n\n';
  }
  out += rows.map((r) => 'INSERT INTO ' + t + ' (' + cols.join(', ') + ') VALUES ('
    + head.map((_, i) => sqlVal(r[i])).join(', ') + ');').join('\n');
  return out;
}
const toMdTable = (head, rows) => [
  '| ' + head.map((h) => String(h).replace(/\|/g, '\\|')).join(' | ') + ' |',
  '| ' + head.map(() => '---').join(' | ') + ' |',
  ...rows.map((r) => '| ' + head.map((_, i) =>
    String(r[i] == null ? '' : r[i]).replace(/\|/g, '\\|')).join(' | ') + ' |'),
].join('\n');
const toHtmlTable = (head, rows) => '<table>\n  <thead><tr>'
  + head.map((h) => '<th>' + esc(h) + '</th>').join('') + '</tr></thead>\n  <tbody>\n'
  + rows.map((r) => '    <tr>' + head.map((_, i) =>
      '<td>' + esc(r[i] == null ? '' : r[i]) + '</td>').join('') + '</tr>').join('\n')
  + '\n  </tbody>\n</table>';
function jsonSchema(v) {
  if (Array.isArray(v)) {
    const merged = v.length ? v.map(jsonSchema).reduce((acc, s) => {
      if (!acc) return s;
      if (s.type === 'object' && acc.type === 'object') {
        Object.entries(s.properties || {}).forEach(([k, val]) => {
          if (!acc.properties[k]) acc.properties[k] = val;
        });
        acc.required = (acc.required || []).filter((k) => (s.required || []).includes(k));
        return acc;
      }
      return acc.type === s.type ? acc : { anyOf: [acc, s] };
    }, null) : {};
    return { type: 'array', items: merged || {} };
  }
  if (v && typeof v === 'object') return {
    type: 'object',
    properties: Object.fromEntries(Object.entries(v).map(([k, x]) => [k, jsonSchema(x)])),
    required: Object.keys(v),
  };
  if (typeof v === 'number') return { type: Number.isInteger(v) ? 'integer' : 'number' };
  return { type: v === null ? 'null' : typeof v };
}
function jsonDiff(a, b, path, out) {
  out = out || []; path = path || '$';
  if (JSON.stringify(a) === JSON.stringify(b)) return out;
  if (a && b && typeof a === 'object' && typeof b === 'object'
      && Array.isArray(a) === Array.isArray(b)) {
    const keys = [...new Set([...Object.keys(a), ...Object.keys(b)])];
    keys.forEach((k) => {
      const p = Array.isArray(a) ? path + '[' + k + ']' : path + '.' + k;
      if (!(k in a)) out.push({ path: p, kind: 'added', after: b[k] });
      else if (!(k in b)) out.push({ path: p, kind: 'removed', before: a[k] });
      else jsonDiff(a[k], b[k], p, out);
    });
    return out;
  }
  out.push({ path, kind: 'changed', before: a, after: b });
  return out;
}
/* --- SVG chart engine (bar/line/area/pie/histogram/scatter) --- */
const CHART_COLORS = ['#3554f5', '#e39a2d', '#12804a', '#d4291b', '#8b5cf6',
  '#0891b2', '#db2777', '#65a30d'];
function chartSvg(type, labels, values, opts) {
  const o = opts || {}, W = 880, H = 440, L0 = 64, R = 24, T = 34, B = 56;
  const iw = W - L0 - R, ih = H - T - B;
  const title = o.title ? `<text x="${W / 2}" y="22" text-anchor="middle" font-size="16" font-weight="700" fill="#2a2723">${esc(o.title)}</text>` : '';
  const frame = `<rect width="${W}" height="${H}" fill="#fdfcf9"/>${title}`;
  if (type === 'pie') {
    const total = values.reduce((s, v) => s + Math.abs(v), 0) || 1;
    let a = -Math.PI / 2, paths = '', legend = '';
    values.forEach((v, i) => {
      const sw = Math.abs(v) / total * Math.PI * 2;
      const x1 = 300 + 165 * Math.cos(a), y1 = 225 + 165 * Math.sin(a);
      a += sw;
      const x2 = 300 + 165 * Math.cos(a), y2 = 225 + 165 * Math.sin(a);
      paths += `<path d="M300 225 L${x1.toFixed(1)} ${y1.toFixed(1)} A165 165 0 ${sw > Math.PI ? 1 : 0} 1 ${x2.toFixed(1)} ${y2.toFixed(1)} Z" fill="${CHART_COLORS[i % 8]}"/>`;
      legend += `<g transform="translate(520 ${60 + i * 30})"><rect width="14" height="14" rx="3" fill="${CHART_COLORS[i % 8]}"/><text x="22" y="12" font-size="13" fill="#2a2723">${esc(String(labels[i]).slice(0, 22))} · ${(Math.abs(v) / total * 100).toFixed(1)}%</text></g>`;
    });
    return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}">${frame}${paths}${legend}</svg>`;
  }
  let vals = values, labs = labels;
  if (type === 'histogram') {
    const bins = o.bins || 10, mn = Math.min(...values), mx = Math.max(...values);
    const w = (mx - mn) / bins || 1;
    vals = Array(bins).fill(0);
    values.forEach((v) => { vals[clamp(Math.floor((v - mn) / w), 0, bins - 1)]++; });
    labs = vals.map((_, i) => r2(mn + i * w) + '');
  }
  const pts = o.points || null;
  const allY = pts ? pts.map((p) => p[1]) : vals;
  const allX = pts ? pts.map((p) => p[0]) : null;
  const yMax = Math.max(...allY, 0), yMin = Math.min(...allY, 0);
  const yPad = (yMax - yMin) * .08 || 1;
  const y0 = yMin - (yMin < 0 ? yPad : 0), y1 = yMax + yPad;
  const Y = (v) => T + ih - (v - y0) / (y1 - y0 || 1) * ih;
  let grid = '';
  for (let g = 0; g <= 4; g++) {
    const v = y0 + (y1 - y0) * g / 4, y = Y(v);
    grid += `<line x1="${L0}" y1="${y}" x2="${W - R}" y2="${y}" stroke="#2a27231f"/><text x="${L0 - 8}" y="${y + 4}" text-anchor="end" font-size="11" fill="#6e6a62">${esc(r2(v))}</text>`;
  }
  let body = '';
  if (type === 'scatter' && pts) {
    const x0 = Math.min(...allX), x1 = Math.max(...allX);
    const X = (v) => L0 + (v - x0) / (x1 - x0 || 1) * iw;
    body = pts.map((p) => `<circle cx="${X(p[0]).toFixed(1)}" cy="${Y(p[1]).toFixed(1)}" r="5" fill="${CHART_COLORS[0]}" fill-opacity=".75"/>`).join('')
      + `<text x="${L0}" y="${H - 14}" font-size="11" fill="#6e6a62">${esc(r2(x0))}</text><text x="${W - R}" y="${H - 14}" text-anchor="end" font-size="11" fill="#6e6a62">${esc(r2(x1))}</text>`;
  } else if (type === 'line' || type === 'area') {
    const X = (i) => L0 + (vals.length < 2 ? iw / 2 : i / (vals.length - 1) * iw);
    const line = vals.map((v, i) => X(i).toFixed(1) + ',' + Y(v).toFixed(1)).join(' ');
    body = (type === 'area'
      ? `<polygon points="${L0},${Y(Math.max(y0, 0))} ${line} ${W - R},${Y(Math.max(y0, 0))}" fill="${CHART_COLORS[0]}" fill-opacity=".18"/>` : '')
      + `<polyline points="${line}" fill="none" stroke="${CHART_COLORS[0]}" stroke-width="3" stroke-linejoin="round"/>`
      + vals.map((v, i) => `<circle cx="${X(i)}" cy="${Y(v)}" r="4" fill="${CHART_COLORS[0]}"/>`).join('')
      + labs.map((l, i) => i % Math.ceil(labs.length / 10 || 1) === 0
        ? `<text x="${X(i)}" y="${H - 30}" text-anchor="middle" font-size="11" fill="#6e6a62">${esc(String(l).slice(0, 12))}</text>` : '').join('');
  } else {
    const bw = iw / Math.max(1, vals.length);
    body = vals.map((v, i) => {
      const y = Y(Math.max(v, 0)), h = Math.abs(Y(v) - Y(0));
      return `<rect x="${(L0 + i * bw + bw * .14).toFixed(1)}" y="${(v < 0 ? Y(0) : y).toFixed(1)}" width="${(bw * .72).toFixed(1)}" height="${Math.max(h, 1).toFixed(1)}" rx="3" fill="${CHART_COLORS[i % 8]}"/>`
        + (vals.length <= 24 ? `<text x="${L0 + i * bw + bw / 2}" y="${H - 30}" text-anchor="middle" font-size="11" fill="#6e6a62">${esc(String(labs[i]).slice(0, 10))}</text>` : '');
    }).join('');
  }
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}">${frame}${grid}${body}</svg>`;
}
function svgToPng(svgText, w, h, bg, cb) {
  const img = new Image();
  const url = URL.createObjectURL(new Blob([svgText], { type: 'image/svg+xml;charset=utf-8' }));
  img.onload = () => {
    const cv = document.createElement('canvas'); cv.width = w; cv.height = h;
    const g = cv.getContext('2d');
    if (bg && bg !== 'transparent') { g.fillStyle = bg; g.fillRect(0, 0, w, h); }
    g.drawImage(img, 0, 0, w, h);
    URL.revokeObjectURL(url);
    cv.toBlob((b) => cb(b), 'image/png');
  };
  img.onerror = () => { URL.revokeObjectURL(url); cb(null); };
  img.src = url;
}

/* ================= CSV / tabular family (15 tools) ================= */
const SAMPLE_CSV = [
  'name,city,team,score,salary',
  'Sara,Tehran,Design,91,4200',
  'Ali,Shiraz,Engineering,84,5100',
  'Mina,Tehran,Design,97,4600',
  'Reza,Tabriz,Sales,78,3900',
  'Sara,Tehran,Design,91,4200',
  'Neda,Isfahan,Engineering,,5400',
  'Omid,Tehran,Sales,88,4100',
  'Laleh,Shiraz,Design,93,4700',
].join('\n');
const CSV_TIPS = {
  'csv-studio': ['جدول، ستون‌ها، نمودار، پاک‌سازی و تبدیل — همه روی همین دستگاه.',
    'Table, columns, chart, clean and convert — all on this device.'],
  'csv-analyzer': ['نوع، آمار، توزیع و مقادیر پرت هر ستون رو ببین.',
    'Column types, statistics, distributions and outliers.'],
  'csv-cleaner': ['فاصله‌ها رو حذف کن، تکراری‌ها رو بردار، خالی‌ها رو پر کن.',
    'Trim, dedupe, rename, fill missing and convert columns.'],
  'csv-chart': ['از داده‌ت نمودار میله‌ای، خطی، دایره‌ای و بیشتر بساز.',
    'Bar, line, area, histogram, scatter and pie charts from your data.'],
  'csv-duplicates': ['ردیف‌های کاملاً تکراری رو پیدا و حذف کن.',
    'Count and remove exact duplicate rows.'],
  'csv-missing': ['سلول‌های خالی هر ستون رو یکجا ببین.',
    'Find empty cells per column at a glance.'],
  'csv-split-column': ['یک ستون رو با جداکننده به چند ستون تقسیم کن.',
    'Split one column into several by a delimiter.'],
  'csv-merge-columns': ['چند ستون رو با جداکننده دلخواه یکی کن.',
    'Join columns into one with a separator.'],
  'csv-sort-filter': ['بر اساس هر ستون مرتب کن و ردیف‌ها رو فیلتر کن.',
    'Sort by any column and filter rows instantly.'],
  'csv-to-json': ['ردیف‌های CSV رو به آرایه JSON تبدیل کن.',
    'Turn CSV rows into a JSON array of objects.'],
  'tsv-to-csv': ['جداکننده تب رو به کاما تبدیل کن، با نقل‌قول درست.',
    'Tab-separated to comma-separated, with correct quoting.'],
  'csv-to-tsv': ['جداکننده کاما رو به تب تبدیل کن.',
    'Comma-separated to tab-separated.'],
  'csv-delimiter-converter': ['بین کاما، سمی‌کالن، تب و پایپ جابه‌جا شو.',
    'Switch between comma, semicolon, tab and pipe.'],
  'csv-validator': ['ردیف‌های ناهم‌اندازه، سرستون تکراری و خطای پارس رو پیدا کن.',
    'Find ragged rows, duplicate headers and parse errors.'],
  'csv-formatter': ['نقل‌قول، فاصله‌ها و پایان خط‌ها رو یکدست کن.',
    'Normalize quoting, trim cells and fix line endings.'],
};
function csvTool(body, tool, mode) {
  const st = { delim: 'auto', header: true, tab: 'table', query: '',
    col: 0, col2: 1, labelCol: 1, valueCol: 3, chartType: 'bar', agg: 'sum',
    bins: 8, chartH: 340, sep: ' - ', splitSep: ',', parts: 2, keepOrig: false,
    sortCol: 3, sortDir: 'desc', filterCol: 1, filterOp: 'contains', filterVal: '',
    trim: true, dedupe: true, dropEmptyRows: true, dropEmptyCols: false,
    fill: '', caseMode: 'none', caseCol: 0, renameFrom: '', renameTo: '',
    outDelim: mode === 'tsv-to-csv' ? ',' : mode === 'csv-to-tsv' ? '\t' : ';',
    typed: true, pretty: 2, quote: 'minimal', eol: 'lf', finalNl: true,
    convertTo: 'json', tableName: 'data', withCreate: false, keepFirst: true };
  const isStudio = mode === 'csv-studio';
  const rail = isStudio ? railBtns([
    ['table', '▦', fa('جدول', 'Table')], ['columns', '☰', fa('ستون‌ها', 'Columns')],
    ['chart', '📊', fa('نمودار', 'Chart')], ['clean', '🧹', fa('پاک‌سازی', 'Clean')],
    ['convert', '⇄', fa('تبدیل', 'Convert')]], 'table')
    : mode === 'csv-chart' ? railBtns([
      ['chart', '📊', fa('نمودار', 'Chart')], ['table', '▦', fa('جدول', 'Table')]], 'chart')
    : mode === 'csv-analyzer' ? railBtns([
      ['columns', '☰', fa('ستون‌ها', 'Columns')], ['table', '▦', fa('جدول', 'Table')]], 'columns')
    : '';
  if (mode === 'csv-chart') st.tab = 'chart';
  if (mode === 'csv-analyzer') st.tab = 'columns';
  const ui = shell(body, tool, fa('داده', 'Data'),
    fa(CSV_TIPS[mode][0], CSV_TIPS[mode][1]), rail,
    `<div data-controls></div>${outBlock()}`,
    `<div class="jk-toolbar">
       <button class="jk-btn" data-btn="sample">${fa('نمونه', 'Sample')}</button>
       <button class="jk-btn" data-btn="clear">${fa('پاک‌کردن', 'Clear')}</button>
       <input class="jk-input" data-q placeholder="${fa('جستجو در ردیف‌ها…', 'Search rows…')}">
       <span class="jk-hint" data-info></span></div>
     <div data-dropzone>${dropHtml('.csv,.tsv,.txt,text/csv,text/tab-separated-values',
       fa('فایل CSV یا TSV رو بنداز', 'Drop a CSV or TSV file'))}</div>
     <textarea class="jk-area mono" data-in rows="7" dir="ltr" spellcheck="false"
       placeholder="name,city,score&#10;Sara,Tehran,91"></textarea>
     <div data-view style="margin-top:12px"></div>`);
  const inp = $(body, '[data-in]'), view = $(body, '[data-view]');
  let out = { text: '', name: 'anjamino.csv', type: 'text/csv;charset=utf-8' };
  let head = [], rows = [], usedDelim = ',', ragged = [], headSig = '';

  function parseInput() {
    const text = inp.value;
    usedDelim = st.delim === 'auto' ? detectDelim(text)
      : st.delim === 'tab' ? '\t' : st.delim;
    const all = parseDelimited(text.trim(), usedDelim)
      .filter((r) => r.length > 1 || String(r[0] || '').trim() !== '');
    ragged = [];
    if (!all.length) { head = []; rows = []; return; }
    const width = Math.max(...all.map((r) => r.length));
    all.forEach((r, i) => { if (r.length !== width) ragged.push(i + 1); });
    const padded = all.map((r) => Array.from({ length: width }, (_, i) => r[i] == null ? '' : r[i]));
    if (st.header) { head = padded[0].map((h, i) => h.trim() || 'col' + (i + 1)); rows = padded.slice(1); }
    else { head = Array.from({ length: width }, (_, i) => 'col' + (i + 1)); rows = padded; }
    ['col', 'col2', 'labelCol', 'valueCol', 'sortCol', 'filterCol', 'caseCol']
      .forEach((k) => { st[k] = clamp(+st[k] || 0, 0, Math.max(0, head.length - 1)); });
  }
  const colOpts = () => head.map((h, i) => [i, h]);
  function controlsHtml() {
    const h3 = (s) => `<h3>${esc(s)}</h3>`;
    let h = h3(fa('ورودی', 'Input'))
      + fld(fa('جداکننده', 'Delimiter'), seg('delim',
        [['auto', fa('خودکار', 'Auto')], [',', ','], [';', ';'], ['tab', 'Tab'], ['|', '|']], st.delim))
      + checkIn('header', fa('ردیف اول سرستون است', 'First row is a header'), st.header);
    const chartCtl = () => h3(fa('نمودار', 'Chart'))
      + selIn('labelCol', fa('ستون برچسب', 'Label column'), colOpts(), st.labelCol)
      + selIn('valueCol', fa('ستون مقدار', 'Value column'), colOpts(), st.valueCol)
      + fld(fa('نوع نمودار', 'Chart type'), seg('chartType',
        [['bar', fa('میله‌ای', 'Bar')], ['line', fa('خطی', 'Line')],
         ['area', fa('سطحی', 'Area')], ['pie', fa('دایره‌ای', 'Pie')],
         ['histogram', fa('هیستوگرام', 'Histogram')], ['scatter', fa('پراکندگی', 'Scatter')]],
        st.chartType))
      + selIn('agg', fa('تجمیع', 'Aggregation'),
        [['sum', 'SUM'], ['avg', 'AVG'], ['count', 'COUNT'], ['min', 'MIN'], ['max', 'MAX'],
         ['none', fa('بدون تجمیع', 'None')]], st.agg)
      + range('bins', fa('بازه‌های هیستوگرام', 'Histogram bins'), 3, 30, st.bins)
      + range('chartH', fa('ارتفاع نمودار', 'Chart height'), 200, 520, st.chartH, 10, 'px')
      + `<button class="jk-btn block" data-btn="chartpng">⬇ PNG</button>`;
    const cleanCtl = () => h3(fa('پاک‌سازی', 'Clean'))
      + checkIn('trim', fa('حذف فاصله‌های اضافه', 'Trim spaces'), st.trim)
      + checkIn('dedupe', fa('حذف ردیف‌های تکراری', 'Remove duplicate rows'), st.dedupe)
      + checkIn('dropEmptyRows', fa('حذف ردیف‌های خالی', 'Remove empty rows'), st.dropEmptyRows)
      + checkIn('dropEmptyCols', fa('حذف ستون‌های خالی', 'Remove empty columns'), st.dropEmptyCols)
      + textIn('fill', fa('پرکردن خالی‌ها با', 'Fill missing with'), st.fill)
      + selIn('caseCol', fa('ستون تغییر حروف', 'Case column'), colOpts(), st.caseCol)
      + fld(fa('حروف', 'Case'), seg('caseMode',
        [['none', '—'], ['upper', 'ABC'], ['lower', 'abc'], ['title', 'Abc']], st.caseMode))
      + textIn('renameFrom', fa('تغییر نام ستون', 'Rename column'), st.renameFrom)
      + textIn('renameTo', fa('نام جدید', 'New name'), st.renameTo);
    const convertCtl = () => h3(fa('تبدیل به', 'Convert to'))
      + fld('', seg('convertTo',
        [['csv', 'CSV'], ['tsv', 'TSV'], ['json', 'JSON'], ['yaml', 'YAML'],
         ['xml', 'XML'], ['sql', 'SQL'], ['md', 'Markdown'], ['html', 'HTML']], st.convertTo))
      + textIn('tableName', fa('نام جدول (SQL/XML)', 'Table name (SQL/XML)'), st.tableName)
      + checkIn('withCreate', fa('همراه CREATE TABLE', 'Include CREATE TABLE'), st.withCreate)
      + checkIn('typed', fa('عدد و بولین واقعی در JSON', 'Typed numbers/booleans in JSON'), st.typed);
    if (isStudio) {
      if (st.tab === 'chart') h += chartCtl();
      else if (st.tab === 'clean') h += cleanCtl();
      else if (st.tab === 'convert') h += convertCtl();
      else h += h3(fa('خروجی سریع', 'Quick export')) + convertCtl();
    } else if (mode === 'csv-chart') h += chartCtl();
    else if (mode === 'csv-cleaner') h += cleanCtl();
    else if (mode === 'csv-duplicates')
      h += h3(fa('تکراری‌ها', 'Duplicates'))
        + checkIn('keepFirst', fa('نگه‌داشتن اولین نمونه', 'Keep first occurrence'), st.keepFirst);
    else if (mode === 'csv-missing')
      h += h3(fa('خالی‌ها', 'Missing'))
        + textIn('fill', fa('پرکردن خالی‌ها با', 'Fill missing with'), st.fill || '—');
    else if (mode === 'csv-split-column')
      h += h3(fa('تقسیم ستون', 'Split column'))
        + selIn('col', fa('ستون', 'Column'), colOpts(), st.col)
        + textIn('splitSep', fa('جداکننده', 'Separator'), st.splitSep)
        + range('parts', fa('حداکثر بخش', 'Max parts'), 2, 8, st.parts)
        + checkIn('keepOrig', fa('نگه‌داشتن ستون اصلی', 'Keep original column'), st.keepOrig);
    else if (mode === 'csv-merge-columns')
      h += h3(fa('ادغام ستون‌ها', 'Merge columns'))
        + selIn('col', fa('ستون اول', 'First column'), colOpts(), st.col)
        + selIn('col2', fa('ستون دوم', 'Second column'), colOpts(), st.col2)
        + textIn('sep', fa('جداکننده', 'Separator'), st.sep)
        + checkIn('keepOrig', fa('نگه‌داشتن ستون‌های اصلی', 'Keep original columns'), st.keepOrig);
    else if (mode === 'csv-sort-filter')
      h += h3(fa('مرتب‌سازی و فیلتر', 'Sort & filter'))
        + selIn('sortCol', fa('مرتب بر اساس', 'Sort by'), colOpts(), st.sortCol)
        + fld(fa('جهت', 'Direction'), seg('sortDir',
          [['asc', fa('صعودی', 'Ascending')], ['desc', fa('نزولی', 'Descending')]], st.sortDir))
        + selIn('filterCol', fa('ستون فیلتر', 'Filter column'), colOpts(), st.filterCol)
        + selIn('filterOp', fa('شرط', 'Condition'),
          [['contains', fa('شامل', 'contains')], ['eq', fa('برابر', 'equals')],
           ['gt', '>'], ['lt', '<'], ['empty', fa('خالی', 'is empty')],
           ['notempty', fa('پر', 'is not empty')]], st.filterOp)
        + textIn('filterVal', fa('مقدار فیلتر', 'Filter value'), st.filterVal);
    else if (mode === 'csv-to-json')
      h += h3('JSON')
        + checkIn('typed', fa('عدد و بولین واقعی', 'Typed numbers/booleans'), st.typed)
        + fld(fa('تورفتگی', 'Indent'), seg('pretty',
          [[2, '2'], [4, '4'], [0, fa('فشرده', 'Minify')]], st.pretty));
    else if (['tsv-to-csv', 'csv-to-tsv', 'csv-delimiter-converter'].includes(mode))
      h += h3(fa('جداکننده خروجی', 'Output delimiter'))
        + fld('', seg('outDelim',
          [[',', ','], [';', ';'], ['\t', 'Tab'], ['|', '|']], st.outDelim));
    else if (mode === 'csv-validator')
      h += h3(fa('اعتبارسنجی', 'Validation'))
        + `<button class="jk-btn block" data-btn="fixed">⬇ ${fa('دانلود نسخه اصلاح‌شده', 'Download fixed CSV')}</button>`;
    else if (mode === 'csv-formatter')
      h += h3(fa('قالب‌بندی', 'Formatting'))
        + checkIn('trim', fa('حذف فاصله‌های اضافه', 'Trim spaces'), st.trim)
        + selIn('quote', fa('نقل‌قول', 'Quoting'),
          [['minimal', fa('حداقل لازم', 'Minimal')], ['all', fa('همه سلول‌ها', 'All cells')],
           ['nonnumeric', fa('فقط متن‌ها', 'Non-numeric')]], st.quote)
        + fld(fa('پایان خط', 'Line endings'), seg('eol',
          [['lf', 'LF'], ['crlf', 'CRLF']], st.eol))
        + checkIn('finalNl', fa('خط جدید در پایان', 'Final newline'), st.finalNl);
    return h;
  }
  function rebuildControls() {
    const box = $(body, '[data-controls]');
    box.innerHTML = controlsHtml();
    bindControls(box, st, () => update());
    $$ (box, '[data-btn]').forEach((b) => { b.onclick = () => action(b.dataset.btn); });
  }
  function cleaned(hd, rw) {
    let h = [...hd], r = rw.map((x) => [...x]);
    if (st.trim) { h = h.map((x) => x.trim()); r = r.map((x) => x.map((c) => String(c).trim())); }
    if (st.dropEmptyRows) r = r.filter((x) => x.some((c) => String(c).trim() !== ''));
    if (st.dedupe) {
      const seen = new Set();
      r = r.filter((x) => { const k = x.join('\u0001');
        if (seen.has(k)) return false; seen.add(k); return true; });
    }
    if (st.fill !== '') r = r.map((x) => x.map((c) => String(c).trim() === '' ? st.fill : c));
    if (st.caseMode !== 'none') r.forEach((x) => {
      const v = String(x[st.caseCol] || '');
      x[st.caseCol] = st.caseMode === 'upper' ? v.toUpperCase()
        : st.caseMode === 'lower' ? v.toLowerCase()
        : v.replace(/\b\w/g, (c) => c.toUpperCase());
    });
    if (st.renameFrom && st.renameTo)
      h = h.map((x) => x === st.renameFrom ? st.renameTo : x);
    if (st.dropEmptyCols) {
      const keep = h.map((_, i) => r.some((x) => String(x[i]).trim() !== ''));
      h = h.filter((_, i) => keep[i]);
      r = r.map((x) => x.filter((_, i) => keep[i]));
    }
    return { head: h, rows: r };
  }
  function convertOut(hd, rw, to) {
    if (to === 'json') return { text: JSON.stringify(objsFromRows(hd, rw, st.typed), null, 2),
      name: 'anjamino.json', type: 'application/json' };
    if (to === 'yaml') return { text: toYaml(objsFromRows(hd, rw, st.typed)),
      name: 'anjamino.yaml', type: 'text/yaml;charset=utf-8' };
    if (to === 'xml') return { text: '<?xml version="1.0" encoding="UTF-8"?>\n<'
      + xmlName(st.tableName || 'data') + '>\n'
      + rw.map((r) => toXml(Object.fromEntries(hd.map((h, i) => [h, r[i]])), 'row', 1)).join('\n')
      + '\n</' + xmlName(st.tableName || 'data') + '>',
      name: 'anjamino.xml', type: 'application/xml' };
    if (to === 'sql') return { text: toSql(hd, rw, st.tableName, st.withCreate),
      name: 'anjamino.sql', type: 'text/plain;charset=utf-8' };
    if (to === 'md') return { text: toMdTable(hd, rw),
      name: 'anjamino.md', type: 'text/markdown;charset=utf-8' };
    if (to === 'html') return { text: toHtmlTable(hd, rw),
      name: 'anjamino.html', type: 'text/html;charset=utf-8' };
    const d = to === 'tsv' ? '\t' : ',';
    return { text: '\ufeff' + toDelimited([hd, ...rw], d),
      name: 'anjamino.' + to, type: 'text/csv;charset=utf-8' };
  }
  function chartData() {
    if (st.chartType === 'histogram')
      return { labels: [], values: rows.map((r) => num(r[st.valueCol], NaN))
        .filter(isFinite) };
    if (st.chartType === 'scatter')
      return { points: rows.map((r) => [num(r[st.labelCol], NaN), num(r[st.valueCol], NaN)])
        .filter((p) => isFinite(p[0]) && isFinite(p[1])) };
    if (st.agg === 'none')
      return { labels: rows.slice(0, 40).map((r) => r[st.labelCol]),
        values: rows.slice(0, 40).map((r) => num(r[st.valueCol])) };
    const groups = new Map();
    rows.forEach((r) => {
      const k = String(r[st.labelCol] == null ? '' : r[st.labelCol]);
      if (!groups.has(k)) groups.set(k, []);
      groups.get(k).push(num(r[st.valueCol], NaN));
    });
    const labels = [...groups.keys()].slice(0, 24);
    const values = labels.map((k) => {
      const vs = groups.get(k).filter(isFinite);
      if (st.agg === 'count') return groups.get(k).length;
      if (!vs.length) return 0;
      if (st.agg === 'avg') return vs.reduce((a, b) => a + b, 0) / vs.length;
      if (st.agg === 'min') return Math.min(...vs);
      if (st.agg === 'max') return Math.max(...vs);
      return vs.reduce((a, b) => a + b, 0);
    });
    return { labels, values };
  }
  let lastSvg = '';
  function action(kind) {
    if (kind === 'sample') { inp.value = SAMPLE_CSV; update(true); }
    else if (kind === 'clear') { inp.value = ''; update(true); }
    else if (kind === 'chartpng' && lastSvg)
      svgToPng(lastSvg, 1760, 880, '#fdfcf9', (b) => { if (b) dl(b, 'anjamino-chart.png'); });
    else if (kind === 'fixed') {
      const seen = new Map();
      const fixedHead = head.map((h) => {
        const n = (seen.get(h) || 0) + 1; seen.set(h, n);
        return n > 1 ? h + '_' + n : h;
      });
      dlText('\ufeff' + toDelimited([fixedHead, ...rows], usedDelim),
        'anjamino-fixed.csv', 'text/csv;charset=utf-8');
    }
  }
  function update(forceControls) {
    parseInput();
    const sig = head.join('\u0001') + '|' + st.tab + '|' + mode;
    if (forceControls || sig !== headSig) { headSig = sig; rebuildControls(); }
    const info = $(body, '[data-info]');
    if (!head.length) {
      view.innerHTML = `<p class="jk-hint">${fa('داده‌ای وارد کن یا نمونه رو بزن.',
        'Paste data, drop a file, or load the sample.')}</p>`;
      out = { text: '', name: 'anjamino.csv' }; setCode(body, '');
      ui.status(fa('منتظر داده', 'Waiting for data')); return;
    }
    let viewRows = rows;
    if (st.query) viewRows = rows.filter((r) =>
      r.join(' ').toLowerCase().includes(st.query.toLowerCase()));
    const profile = () => profileCols(head, rows);
    const profileHtml = () => `<div class="dd-grid">${profile().map((p) => `
      <div class="dd-stat"><b>${esc(p.name)}</b>
       <span>${esc(p.type)} · ${fmt(p.count, 0)} ${fa('مقدار', 'values')} · ${fmt(p.unique, 0)} ${fa('یکتا', 'unique')}
       · ${fmt(p.missing, 0)} ${fa('خالی', 'missing')}</span>
       <div class="dd-bar" style="margin:7px 0"><i style="width:${rows.length ? p.count / rows.length * 100 : 0}%"></i></div>
       ${p.nums ? `<span>min ${fmt(p.nums.min)} · max ${fmt(p.nums.max)} · avg ${fmt(p.nums.mean)} · median ${fmt(p.nums.median)}${p.nums.outliers.length ? ' · ' + fa('پرت', 'outliers') + ' ' + fmt(p.nums.outliers.length, 0) : ''}</span>` : ''}
       ${p.top.length ? `<div>${p.top.map(([v, c]) => `<span class="dd-chip">${esc(String(v).slice(0, 18))} ×${fmt(c, 0)}</span>`).join('')}</div>` : ''}
      </div>`).join('')}</div>`;
    const chartHtml = () => {
      const d = chartData();
      lastSvg = chartSvg(st.chartType, d.labels || [], d.values || [],
        { bins: st.bins, points: d.points,
          title: (head[st.valueCol] || '') + ' / ' + (head[st.labelCol] || '') });
      return `<div class="dd-chart" dir="ltr" style="max-width:${st.chartH * 2}px">${lastSvg}</div>`;
    };
    let status = `${fmt(rows.length, 0)} ${fa('ردیف', 'rows')} · ${fmt(head.length, 0)} ${fa('ستون', 'columns')} · ${delimName(usedDelim)}`;
    if (isStudio) {
      const c = cleaned(head, rows);
      if (st.tab === 'columns') view.innerHTML = profileHtml();
      else if (st.tab === 'chart') view.innerHTML = chartHtml();
      else if (st.tab === 'clean') view.innerHTML =
        statCards([[fmt(rows.length, 0), fa('ردیف قبل', 'rows before')],
          [fmt(c.rows.length, 0), fa('ردیف بعد', 'rows after')],
          [fmt(head.length, 0), fa('ستون قبل', 'columns before')],
          [fmt(c.head.length, 0), fa('ستون بعد', 'columns after')]])
        + tableHtml(c.head, c.rows, { index: true });
      else if (st.tab === 'convert') view.innerHTML = tableHtml(head, viewRows, { index: true });
      else view.innerHTML = tableHtml(head, viewRows, { index: true });
      out = st.tab === 'chart'
        ? { text: lastSvg, name: 'anjamino-chart.svg', type: 'image/svg+xml' }
        : convertOut(st.tab === 'clean' ? c.head : head,
            st.tab === 'clean' ? c.rows : rows, st.convertTo);
    } else if (mode === 'csv-analyzer') {
      view.innerHTML = st.tab === 'table'
        ? tableHtml(head, viewRows, { index: true })
        : statCards([[fmt(rows.length, 0), fa('ردیف', 'rows')],
            [fmt(head.length, 0), fa('ستون', 'columns')],
            [fmt(profile().reduce((s, p) => s + p.missing, 0), 0), fa('سلول خالی', 'missing cells')],
            [delimName(usedDelim), fa('جداکننده', 'delimiter')]]) + profileHtml();
      out = { text: JSON.stringify({ rows: rows.length, columns: profile()
        .map((p) => ({ name: p.name, type: p.type, count: p.count, missing: p.missing,
          unique: p.unique, min: p.nums && p.nums.min, max: p.nums && p.nums.max,
          mean: p.nums && r2(p.nums.mean), median: p.nums && p.nums.median,
          outliers: p.nums ? p.nums.outliers : [] })) }, null, 2),
        name: 'anjamino-profile.json', type: 'application/json' };
    } else if (mode === 'csv-cleaner') {
      const c = cleaned(head, rows);
      view.innerHTML = statCards([[fmt(rows.length, 0), fa('قبل', 'before')],
        [fmt(c.rows.length, 0), fa('بعد', 'after')],
        [fmt(rows.length - c.rows.length, 0), fa('حذف‌شده', 'removed')]])
        + tableHtml(c.head, c.rows, { index: true });
      out = convertOut(c.head, c.rows, 'csv');
      status += ' → ' + fmt(c.rows.length, 0);
    } else if (mode === 'csv-chart') {
      view.innerHTML = st.tab === 'table'
        ? tableHtml(head, viewRows, { index: true }) : chartHtml();
      out = { text: lastSvg, name: 'anjamino-chart.svg', type: 'image/svg+xml' };
    } else if (mode === 'csv-duplicates') {
      const seen = new Map(); const dupIdx = new Set();
      rows.forEach((r, i) => {
        const k = r.join('\u0001');
        if (seen.has(k)) { dupIdx.add(i); if (!st.keepFirst) dupIdx.add(seen.get(k)); }
        else seen.set(k, i);
      });
      const kept = rows.filter((_, i) => !dupIdx.has(i));
      view.innerHTML = statCards([[fmt(dupIdx.size, 0), fa('ردیف تکراری', 'duplicate rows')],
        [fmt(kept.length, 0), fa('ردیف یکتا', 'unique rows')],
        [fmt(rows.length ? dupIdx.size / rows.length * 100 : 0, 1) + '٪', fa('سهم تکراری', 'duplicate share')]])
        + tableHtml(head, rows, { index: true,
          rowCls: (r, i) => dupIdx.has(i) ? 'dd-dup' : '' });
      out = convertOut(head, kept, 'csv');
      status = fmt(dupIdx.size, 0) + ' ' + fa('تکراری پیدا شد', 'duplicates found');
    } else if (mode === 'csv-missing') {
      const prof = profile();
      const totalMiss = prof.reduce((s, p) => s + p.missing, 0);
      view.innerHTML = statCards([[fmt(totalMiss, 0), fa('سلول خالی', 'missing cells')],
        [fmt(rows.length * head.length, 0), fa('کل سلول‌ها', 'total cells')],
        [fmt(rows.length * head.length ? totalMiss / (rows.length * head.length) * 100 : 0, 1) + '٪',
          fa('سهم خالی', 'missing share')]])
        + `<div class="dd-grid">${prof.map((p) => `<div class="dd-stat"><b>${esc(p.name)}</b>
            <span>${fmt(p.missing, 0)} / ${fmt(rows.length, 0)} ${fa('خالی', 'missing')}</span>
            <div class="dd-bar" style="margin-top:7px"><i style="width:${rows.length ? p.missing / rows.length * 100 : 0}%;background:var(--danger,#d4291b)"></i></div></div>`).join('')}</div>`
        + tableHtml(head, rows, { index: true,
          cellCls: (r, ri, i) => String(r[i] || '').trim() === '' ? 'dd-miss' : '' });
      const filled = rows.map((r) => r.map((c) =>
        String(c).trim() === '' ? (st.fill || '—') : c));
      out = convertOut(head, filled, 'csv');
    } else if (mode === 'csv-split-column') {
      const names = Array.from({ length: st.parts }, (_, i) => head[st.col] + '_' + (i + 1));
      const newHead = [...head.slice(0, st.col), ...(st.keepOrig ? [head[st.col]] : []),
        ...names, ...head.slice(st.col + 1)];
      const newRows = rows.map((r) => {
        const parts = String(r[st.col] || '').split(st.splitSep || ',');
        const merged = parts.length > st.parts
          ? [...parts.slice(0, st.parts - 1), parts.slice(st.parts - 1).join(st.splitSep)]
          : parts;
        while (merged.length < st.parts) merged.push('');
        return [...r.slice(0, st.col), ...(st.keepOrig ? [r[st.col]] : []),
          ...merged.map((x) => x.trim()), ...r.slice(st.col + 1)];
      });
      view.innerHTML = tableHtml(newHead, newRows, { index: true });
      out = convertOut(newHead, newRows, 'csv');
    } else if (mode === 'csv-merge-columns') {
      const mergedName = head[st.col] + '+' + head[st.col2];
      const rest = head.map((h, i) => i).filter((i) => i !== st.col && i !== st.col2);
      const newHead = st.keepOrig ? [...head, mergedName]
        : [mergedName, ...rest.map((i) => head[i])];
      const newRows = rows.map((r) => {
        const m = [r[st.col], r[st.col2]]
          .filter((v) => String(v || '').trim() !== '').join(st.sep);
        return st.keepOrig ? [...r, m] : [m, ...rest.map((i) => r[i])];
      });
      view.innerHTML = tableHtml(newHead, newRows, { index: true });
      out = convertOut(newHead, newRows, 'csv');
    } else if (mode === 'csv-sort-filter') {
      let r = rows.filter((row) => {
        const v = String(row[st.filterCol] || ''), f = st.filterVal;
        if (st.filterOp === 'empty') return v.trim() === '';
        if (st.filterOp === 'notempty') return v.trim() !== '';
        if (!f) return true;
        if (st.filterOp === 'eq') return v.toLowerCase() === f.toLowerCase();
        if (st.filterOp === 'gt') return num(v, NaN) > num(f, NaN);
        if (st.filterOp === 'lt') return num(v, NaN) < num(f, NaN);
        return v.toLowerCase().includes(f.toLowerCase());
      });
      const dir = st.sortDir === 'desc' ? -1 : 1;
      r = [...r].sort((a, b) => {
        const x = a[st.sortCol] || '', y = b[st.sortCol] || '';
        return (isNumCell(x) && isNumCell(y)
          ? Number(latin(x)) - Number(latin(y))
          : String(x).localeCompare(String(y))) * dir;
      });
      view.innerHTML = tableHtml(head, r, { index: true,
        sortCol: st.sortCol, sortDir: dir });
      out = convertOut(head, r, 'csv');
      status = fmt(r.length, 0) + ' / ' + fmt(rows.length, 0) + ' ' + fa('ردیف', 'rows');
    } else if (mode === 'csv-to-json') {
      const objs = objsFromRows(head, rows, st.typed);
      view.innerHTML = tableHtml(head, viewRows, { index: true });
      out = { text: JSON.stringify(objs, null, st.pretty || undefined),
        name: 'anjamino.json', type: 'application/json' };
    } else if (['tsv-to-csv', 'csv-to-tsv', 'csv-delimiter-converter'].includes(mode)) {
      view.innerHTML = tableHtml(head, viewRows, { index: true });
      out = { text: '\ufeff' + toDelimited([head, ...rows], st.outDelim),
        name: 'anjamino.' + (st.outDelim === '\t' ? 'tsv' : 'csv'),
        type: 'text/csv;charset=utf-8' };
      status = delimName(usedDelim) + ' → ' + delimName(st.outDelim);
    } else if (mode === 'csv-validator') {
      const issues = [];
      const seenH = new Map();
      head.forEach((h, i) => {
        if (seenH.has(h)) issues.push(fa('سرستون تکراری', 'Duplicate header') + ': ' + h
          + ' (' + fa('ستون', 'column') + ' ' + (i + 1) + ')');
        seenH.set(h, i);
        if (!h.trim()) issues.push(fa('سرستون خالی در ستون', 'Empty header at column') + ' ' + (i + 1));
      });
      ragged.forEach((n) => issues.push(fa('ردیف ناهم‌اندازه', 'Ragged row') + ': ' + n));
      const emptyRows = rows.filter((r) => r.every((c) => String(c).trim() === '')).length;
      if (emptyRows) issues.push(fmt(emptyRows, 0) + ' ' + fa('ردیف کاملاً خالی', 'fully empty rows'));
      const quoteCount = (inp.value.match(/"/g) || []).length;
      if (quoteCount % 2) issues.push(fa('نقل‌قول بسته‌نشده', 'Unbalanced quotes'));
      view.innerHTML = statCards([
        [issues.length ? fmt(issues.length, 0) : '✓', fa('مشکل', 'issues')],
        [fmt(rows.length, 0), fa('ردیف', 'rows')],
        [fmt(head.length, 0), fa('ستون', 'columns')],
        [delimName(usedDelim), fa('جداکننده', 'delimiter')]])
        + (issues.length
          ? issues.map((x) => `<div class="jk-card"><span class="dd-bad">✕</span> ${esc(x)}</div>`).join('')
          : `<div class="jk-card"><span class="dd-ok">✓</span> ${fa('فایل معتبر است.', 'The file is valid.')}</div>`)
        + tableHtml(head, rows, { index: true });
      out = { text: (issues.length ? issues.join('\n')
        : fa('معتبر', 'Valid')) + '\n' + rows.length + ' rows · ' + head.length + ' columns',
        name: 'anjamino-validation.txt' };
      status = issues.length ? fmt(issues.length, 0) + ' ' + fa('مشکل', 'issues')
        : '✓ ' + fa('معتبر', 'Valid');
    } else if (mode === 'csv-formatter') {
      let r = rows.map((x) => [...x]), hd = [...head];
      if (st.trim) { hd = hd.map((x) => x.trim()); r = r.map((x) => x.map((c) => String(c).trim())); }
      const q = (c) => {
        const s = String(c == null ? '' : c);
        const need = st.quote === 'all' || (st.quote === 'nonnumeric' && !isNumCell(s))
          || s.includes(usedDelim) || /["\n\r]/.test(s);
        return need ? '"' + s.replace(/"/g, '""') + '"' : s;
      };
      const eol = st.eol === 'crlf' ? '\r\n' : '\n';
      let text = [hd, ...r].map((row) => row.map(q).join(usedDelim)).join(eol);
      if (st.finalNl) text += eol;
      view.innerHTML = tableHtml(hd, r, { index: true });
      out = { text: '\ufeff' + text, name: 'anjamino.csv', type: 'text/csv;charset=utf-8' };
    }
    if (info) info.textContent = fmt(viewRows.length, 0) + ' / ' + fmt(rows.length, 0);
    const chartOut = (isStudio && st.tab === 'chart') || mode === 'csv-chart';
    const dupOut = isStudio && ['table', 'columns'].includes(st.tab);
    setCode(body, chartOut
      ? fa('نمودار آماده است؛ کپی/دانلود، فایل SVG می‌دهد.',
          'Chart ready — Copy/Download gives the SVG file.')
      : dupOut
        ? fmt(rows.length, 0) + ' × ' + fmt(head.length, 0) + ' · '
          + fa('خروجی کامل در زبانه تبدیل است؛ کپی/دانلود همین حالا هم کار می‌کند.',
              'Full output is in the Convert tab; Copy/Download already work.')
        : out.text.length > 6000 ? out.text.slice(0, 6000) + '\n…' : out.text);
    ui.status(status);
  }
  inp.value = mode === 'tsv-to-csv' ? SAMPLE_CSV.replace(/,/g, '\t') : SAMPLE_CSV;
  inp.addEventListener('input', () => update());
  const q = $(body, '[data-q]');
  q.addEventListener('input', () => { st.query = q.value; update(); });
  $$ (body, '[data-btn]').forEach((b) => { b.onclick = () => action(b.dataset.btn); });
  bindDrop(body, (fs) => fs[0].text().then((tx) => { inp.value = tx; update(true); }));
  if (rail) bindRail(body, (tab) => { st.tab = tab; update(true); });
  bindOut(body, ui, () => out);
  update(true);
}

/* ================= JSON family (8 tools) + statistics (3) ================= */
const SAMPLE_JSON = JSON.stringify({
  name: 'Anjamino', tools: 552, local: true,
  categories: ['images', 'pdf', 'data', 'design'],
  owner: { name: 'Mohammad', city: 'Tehran' },
  stats: { users: 1280, rating: 4.8 },
}, null, 2);
const SAMPLE_JSON_ROWS = JSON.stringify([
  { name: 'Sara', city: 'Tehran', score: 91, address: { zip: '11369' } },
  { name: 'Ali', city: 'Shiraz', score: 84, address: { zip: '71348' } },
  { name: 'Mina', city: 'Tehran', score: 97, address: { zip: '11456' } },
], null, 2);
function jsonErrorInfo(text, err) {
  const m = String(err && err.message || err).match(/position (\d+)/i);
  let pos = m ? +m[1] : -1;
  if (pos < 0) { /* rough scan for first structural problem */
    pos = text.length;
  }
  const upto = text.slice(0, pos);
  const line = upto.split('\n').length;
  const col = pos - upto.lastIndexOf('\n');
  const lines = text.split('\n');
  return { message: String(err && err.message || err), line, col,
    context: lines.slice(Math.max(0, line - 2), line + 1)
      .map((l, i) => (Math.max(0, line - 2) + i + 1) + ' | ' + l).join('\n') };
}
function treeHtml(v, query) {
  const q = (query || '').toLowerCase();
  const hit = (s) => q && String(s).toLowerCase().includes(q);
  function node(val, key) {
    const label = key == null ? '' : `<span class="dd-k">${esc(key)}</span>: `;
    if (val === null || typeof val !== 'object') {
      const cls = typeof val === 'string' ? 'dd-s' : typeof val === 'number'
        ? 'dd-n' : 'dd-b';
      const txt = JSON.stringify(val);
      return `<div>${label}<span class="${cls}">${hit(txt) || hit(key)
        ? '<mark>' + esc(txt) + '</mark>' : esc(txt)}</span></div>`;
    }
    const entries = Array.isArray(val)
      ? val.map((x, i) => [i, x]) : Object.entries(val);
    return `<details open><summary>${label}${Array.isArray(val)
      ? '[' + val.length + ']' : '{' + entries.length + '}'}</summary>
      <div class="jk-tree">${entries.map(([k, x]) => node(x, k)).join('')}</div></details>`;
  }
  return `<div class="dd-tree mono" dir="ltr" style="font-size:13px">${node(v, null)}</div>`;
}
function jsonDepth(v) {
  if (!v || typeof v !== 'object') return 0;
  const vals = Array.isArray(v) ? v : Object.values(v);
  return 1 + (vals.length ? Math.max(...vals.map(jsonDepth)) : 0);
}
function countKeys(v) {
  if (!v || typeof v !== 'object') return 0;
  if (Array.isArray(v)) return v.reduce((s, x) => s + countKeys(x), 0);
  return Object.keys(v).length
    + Object.values(v).reduce((s, x) => s + countKeys(x), 0);
}
const JSON_TIPS = {
  'json-studio': ['JSON، YAML و XML رو قالب‌بندی، کاوش و تبدیل کن.',
    'Format, validate, explore and convert JSON, YAML and XML.'],
  'json-to-csv': ['آرایه JSON رو به جدول و CSV تبدیل کن.',
    'Flatten JSON arrays into a spreadsheet.'],
  'json-formatter': ['JSON رو با تورفتگی دلخواه زیبا یا فشرده کن.',
    'Beautify or minify JSON with your indentation.'],
  'json-validator': ['خطای نحوی رو با خط و ستون دقیق پیدا کن.',
    'Find syntax errors with exact line and column.'],
  'json-viewer': ['نمای درختی جمع‌شونده برای سندهای بزرگ.',
    'Collapsible tree view for large documents.'],
  'json-schema': ['از داده نمونه، JSON Schema بساز.',
    'Infer a JSON Schema from sample data.'],
  'json-diff': ['دو سند JSON رو مقایسه کن؛ ترتیب کلیدها مهم نیست.',
    'Compare two JSON documents, key order ignored.'],
};
function jsonTool(body, tool, mode) {
  const st = { tab: 'raw', indent: 2, sort: false, flatten: true, delim: ',',
    header: true, tableName: 'data', withCreate: false, search: '',
    draft: '2020-12', required: true, additional: false, mode2: 'beautify',
    escapeUnicode: false };
  const isStudio = mode === 'json-studio';
  const rail = isStudio ? railBtns([
    ['raw', '{}', 'Raw'], ['tree', '🌲', fa('درخت', 'Tree')],
    ['table', '▦', fa('جدول', 'Table')], ['schema', '🧩', fa('اسکیما', 'Schema')],
    ['yaml', 'Y', 'YAML'], ['csv', 'C', 'CSV'], ['xml', 'X', 'XML'],
    ['sql', 'S', 'SQL']], 'raw') : '';
  const right = `<div data-controls></div>${outBlock()}`;
  const center = mode === 'json-diff'
    ? `<div class="jk-split">
        <div><p class="jk-hint">A</p><textarea class="jk-area mono" data-in rows="14" dir="ltr" spellcheck="false"></textarea></div>
        <div><p class="jk-hint">B</p><textarea class="jk-area mono" data-in2 rows="14" dir="ltr" spellcheck="false"></textarea></div>
       </div><div data-view style="margin-top:12px"></div>`
    : `<div class="jk-toolbar">
        <button class="jk-btn" data-btn="sample">${fa('نمونه', 'Sample')}</button>
        <button class="jk-btn" data-btn="clear">${fa('پاک‌کردن', 'Clear')}</button>
        <span class="jk-hint" data-info></span></div>
       <div data-dropzone>${dropHtml('.json,.yaml,.yml,.xml,.txt,application/json',
         fa('فایل JSON / YAML / XML رو بنداز', 'Drop a JSON / YAML / XML file'))}</div>
       <textarea class="jk-area mono" data-in rows="11" dir="ltr" spellcheck="false"
         placeholder='{"hello": "world"}'></textarea>
       <div data-view style="margin-top:12px"></div>`;
  const ui = shell(body, tool, fa('داده', 'Data'),
    fa(JSON_TIPS[mode][0], JSON_TIPS[mode][1]), rail, right, center);
  const inp = $(body, '[data-in]'), inp2 = $(body, '[data-in2]');
  const view = $(body, '[data-view]');
  let out = { text: '', name: 'anjamino.json', type: 'application/json' };

  function controlsHtml() {
    const h3 = (s) => `<h3>${esc(s)}</h3>`;
    let h = '';
    if (mode === 'json-formatter' || isStudio)
      h += h3(fa('قالب‌بندی', 'Formatting'))
        + fld(fa('تورفتگی', 'Indent'), seg('indent',
          [[2, '2'], [4, '4'], ['tab', 'Tab']], st.indent))
        + checkIn('sort', fa('مرتب‌سازی کلیدها', 'Sort keys alphabetically'), st.sort);
    if (mode === 'json-formatter')
      h += fld(fa('حالت', 'Mode'), seg('mode2',
          [['beautify', fa('زیبا', 'Beautify')], ['minify', fa('فشرده', 'Minify')]], st.mode2))
        + checkIn('escapeUnicode', fa('گریز یونیکد (\\uXXXX)', 'Escape unicode (\\uXXXX)'),
          st.escapeUnicode)
        + `<button class="jk-btn block" data-btn="apply">${fa('اعمال روی ورودی', 'Apply to input')}</button>`;
    if (mode === 'json-to-csv' || (isStudio && ['table', 'csv', 'sql'].includes(st.tab)))
      h += h3(fa('جدول', 'Table'))
        + checkIn('flatten', fa('تخت‌کردن آبجکت‌های تودرتو', 'Flatten nested objects'), st.flatten)
        + checkIn('header', fa('ردیف سرستون', 'Header row'), st.header)
        + fld(fa('جداکننده', 'Delimiter'), seg('delim',
          [[',', ','], [';', ';'], ['\t', 'Tab'], ['|', '|']], st.delim))
        + textIn('tableName', fa('نام جدول (SQL/XML)', 'Table name (SQL/XML)'), st.tableName)
        + checkIn('withCreate', fa('همراه CREATE TABLE', 'Include CREATE TABLE'), st.withCreate);
    if (mode === 'json-viewer' || (isStudio && st.tab === 'tree'))
      h += h3(fa('درخت', 'Tree'))
        + textIn('search', fa('جستجو در کلید و مقدار', 'Search keys & values'), st.search)
        + `<div class="dd-row"><button class="jk-btn" data-btn="expand">${fa('بازکردن همه', 'Expand all')}</button>
           <button class="jk-btn" data-btn="collapse">${fa('بستن همه', 'Collapse all')}</button></div>`;
    if (mode === 'json-schema' || (isStudio && st.tab === 'schema'))
      h += h3('JSON Schema')
        + selIn('draft', 'Draft', [['2020-12', '2020-12'], ['draft-07', 'draft-07'],
          ['none', fa('بدون $schema', 'No $schema')]], st.draft)
        + checkIn('required', fa('فیلدهای required', 'Required fields'), st.required)
        + checkIn('additional', fa('additionalProperties: false',
          'additionalProperties: false'), st.additional);
    if (mode === 'json-validator')
      h += h3(fa('اعتبارسنجی', 'Validation'))
        + `<p class="jk-hint">${fa('خطا با شماره خط و ستون نشون داده می‌شه.',
          'Errors are reported with line and column.')}</p>`;
    if (mode === 'json-diff')
      h += h3(fa('مقایسه', 'Compare'))
        + `<p class="jk-hint">${fa('ترتیب کلیدها نادیده گرفته می‌شه.',
          'Key order is ignored.')}</p>`;
    return h;
  }
  function rebuildControls() {
    const box = $(body, '[data-controls]');
    box.innerHTML = controlsHtml();
    bindControls(box, st, () => update());
    $$ (box, '[data-btn]').forEach((b) => { b.onclick = () => action(b.dataset.btn); });
  }
  function parseAny(text) {
    const s = text.trim();
    if (!s) throw new Error(fa('ورودی خالی است', 'Input is empty'));
    if (s.startsWith('<')) return { value: parseXml(s), kind: 'XML' };
    try { return { value: JSON.parse(s), kind: 'JSON' }; }
    catch (e) {
      if (/^[\w"'-]+:\s/m.test(s) || s.startsWith('- '))
        return { value: parseYaml(s), kind: 'YAML' };
      throw e;
    }
  }
  function schemaOut(v) {
    let s = jsonSchema(v);
    const strip = (x) => {
      if (!x || typeof x !== 'object') return x;
      if (!st.required) delete x.required;
      if (st.additional && x.type === 'object') x.additionalProperties = false;
      Object.values(x.properties || {}).forEach(strip);
      if (x.items) strip(x.items);
      return x;
    };
    s = strip(s);
    if (st.draft !== 'none')
      s = { $schema: st.draft === '2020-12'
        ? 'https://json-schema.org/draft/2020-12/schema'
        : 'http://json-schema.org/draft-07/schema#', ...s };
    return JSON.stringify(s, null, 2);
  }
  function action(kind) {
    if (kind === 'sample') {
      inp.value = mode === 'json-to-csv' ? SAMPLE_JSON_ROWS : SAMPLE_JSON;
      if (inp2) inp2.value = SAMPLE_JSON.replace('552', '560')
        .replace('"rating": 4.8', '"rating": 4.9, "beta": true');
      update();
    } else if (kind === 'clear') { inp.value = ''; if (inp2) inp2.value = ''; update(); }
    else if (kind === 'expand' || kind === 'collapse')
      $$ (view, 'details').forEach((d) => { d.open = kind === 'expand'; });
    else if (kind === 'apply' && out.text) { inp.value = out.text; update(); }
  }
  function update() {
    rebuildControls();
    const info = $(body, '[data-info]');
    try {
      if (mode === 'json-diff') {
        const a = parseAny(inp.value).value, b = parseAny(inp2.value).value;
        const diffs = jsonDiff(a, b);
        const label = { added: fa('اضافه', 'added'), removed: fa('حذف', 'removed'),
          changed: fa('تغییر', 'changed') };
        view.innerHTML = statCards([
          [fmt(diffs.filter((d) => d.kind === 'added').length, 0), label.added],
          [fmt(diffs.filter((d) => d.kind === 'removed').length, 0), label.removed],
          [fmt(diffs.filter((d) => d.kind === 'changed').length, 0), label.changed]])
          + (diffs.length ? diffs.map((d) => `<div class="jk-card ${d.kind === 'added'
              ? 'dd-add' : d.kind === 'removed' ? 'dd-del' : ''}">
              <b class="mono" dir="ltr">${esc(d.path)}</b><span>${esc(label[d.kind])}</span>
              <span class="mono" dir="ltr">${d.before !== undefined
                ? esc(JSON.stringify(d.before)) + ' → ' : ''}${d.after !== undefined
                ? esc(JSON.stringify(d.after)) : ''}</span></div>`).join('')
            : `<div class="jk-card"><span class="dd-ok">✓</span> ${fa('دو سند یکسان‌اند.', 'Documents are identical.')}</div>`);
        out = { text: JSON.stringify(diffs, null, 2),
          name: 'anjamino-diff.json', type: 'application/json' };
        setCode(body, out.text);
        ui.status(diffs.length
          ? fmt(diffs.length, 0) + ' ' + fa('تفاوت', 'differences')
          : '✓ ' + fa('یکسان', 'Identical'));
        return;
      }
      const { value, kind } = parseAny(inp.value);
      const v = st.sort ? sortKeysDeep(value) : value;
      const indent = st.indent === 'tab' ? '\t' : +st.indent;
      const pretty = JSON.stringify(v, null, indent);
      if (info) info.textContent = kind + ' · ' + bytes(new Blob([inp.value]).size);
      const meta = statCards([
        [Array.isArray(v) ? '[' + fmt(v.length, 0) + ']'
          : v && typeof v === 'object' ? '{' + fmt(Object.keys(v).length, 0) + '}'
          : typeof v, fa('ریشه', 'root')],
        [fmt(countKeys(v), 0), fa('کلید', 'keys')],
        [fmt(jsonDepth(v), 0), fa('عمق', 'depth')],
        [bytes(new Blob([inp.value]).size), fa('اندازه', 'size')]]);
      if (mode === 'json-validator') {
        view.innerHTML = `<div class="jk-card"><span class="dd-ok">✓</span>
          ${fa('سند معتبر است.', 'The document is valid.')} (${kind})</div>` + meta
          + treeHtml(v);
        out = { text: pretty, name: 'anjamino.json', type: 'application/json' };
        ui.status('✓ ' + fa('معتبر', 'Valid') + ' · ' + kind);
      } else if (mode === 'json-viewer') {
        view.innerHTML = meta + treeHtml(v, st.search);
        out = { text: pretty, name: 'anjamino.json', type: 'application/json' };
        ui.status(fmt(countKeys(v), 0) + ' ' + fa('کلید', 'keys'));
      } else if (mode === 'json-schema') {
        view.innerHTML = meta + treeHtml(v);
        out = { text: schemaOut(v), name: 'anjamino-schema.json', type: 'application/json' };
        ui.status('JSON Schema · ' + st.draft);
      } else if (mode === 'json-to-csv') {
        const t = rowsFromJson(v, st.flatten);
        view.innerHTML = tableHtml(t.head, t.rows, { index: true });
        out = { text: '\ufeff' + toDelimited(
            st.header ? [t.head, ...t.rows] : t.rows, st.delim),
          name: 'anjamino.' + (st.delim === '\t' ? 'tsv' : 'csv'),
          type: 'text/csv;charset=utf-8' };
        ui.status(fmt(t.rows.length, 0) + ' ' + fa('ردیف', 'rows') + ' · '
          + fmt(t.head.length, 0) + ' ' + fa('ستون', 'columns'));
      } else if (mode === 'json-formatter') {
        let text = st.mode2 === 'minify' ? JSON.stringify(v) : pretty;
        if (st.escapeUnicode)
          text = text.replace(/[\u0080-\uffff]/g,
            (c) => '\\u' + c.charCodeAt(0).toString(16).padStart(4, '0'));
        view.innerHTML = meta;
        out = { text, name: 'anjamino.json', type: 'application/json' };
        ui.status(bytes(new Blob([inp.value]).size) + ' → '
          + bytes(new Blob([text]).size));
      } else { /* json-studio tabs */
        const t = rowsFromJson(v, st.flatten);
        if (st.tab === 'tree') view.innerHTML = meta + treeHtml(v, st.search);
        else if (st.tab === 'table') view.innerHTML = tableHtml(t.head, t.rows, { index: true });
        else view.innerHTML = meta;
        out = st.tab === 'yaml' ? { text: toYaml(v), name: 'anjamino.yaml', type: 'text/yaml;charset=utf-8' }
          : st.tab === 'xml' ? { text: '<?xml version="1.0" encoding="UTF-8"?>\n' + toXml(v, 'root'),
              name: 'anjamino.xml', type: 'application/xml' }
          : st.tab === 'csv' ? { text: '\ufeff' + toDelimited([t.head, ...t.rows], st.delim),
              name: 'anjamino.csv', type: 'text/csv;charset=utf-8' }
          : st.tab === 'sql' ? { text: toSql(t.head, t.rows, st.tableName, st.withCreate),
              name: 'anjamino.sql' }
          : st.tab === 'schema' ? { text: schemaOut(v), name: 'anjamino-schema.json', type: 'application/json' }
          : { text: pretty, name: 'anjamino.json', type: 'application/json' };
        ui.status('✓ ' + kind + ' · ' + fmt(countKeys(v), 0) + ' ' + fa('کلید', 'keys')
          + ' · ' + fa('عمق', 'depth') + ' ' + fmt(jsonDepth(v), 0));
      }
      setCode(body, out.text.length > 6000 ? out.text.slice(0, 6000) + '\n…' : out.text);
    } catch (e) {
      const infoErr = jsonErrorInfo(inp.value, e);
      if (info) info.textContent = '';
      view.innerHTML = `<div class="jk-card"><span class="dd-bad">✕</span>
        <span>${esc(infoErr.message)} (${fa('خط', 'line')} ${fmt(infoErr.line, 0)}، ${fa('ستون', 'column')} ${fmt(infoErr.col, 0)})</span></div>`
        + `<pre class="dd-code" dir="ltr">${esc(infoErr.context)}</pre>`;
      out = { text: '', name: 'anjamino-error.txt' };
      setCode(body, '');
      ui.status('✕ ' + fa('خطا در خط', 'Error at line') + ' ' + fmt(infoErr.line, 0)
        + ' · ' + fa('ستون', 'column') + ' ' + fmt(infoErr.col, 0));
    }
  }
  inp.value = mode === 'json-to-csv' ? SAMPLE_JSON_ROWS : SAMPLE_JSON;
  if (inp2) {
    inp2.value = SAMPLE_JSON.replace('552', '560')
      .replace('"rating": 4.8', '"rating": 4.9, "beta": true');
  }
  inp.addEventListener('input', update);
  if (inp2) inp2.addEventListener('input', update);
  $$ (body, '[data-btn]').forEach((b) => { b.onclick = () => action(b.dataset.btn); });
  bindDrop(body, (fs) => fs[0].text().then((tx) => { inp.value = tx; update(); }));
  if (rail) bindRail(body, (tab) => { st.tab = tab; update(); });
  bindOut(body, ui, () => out);
  update();
}

function statsTool(body, tool, mode) {
  const st = { p: 90, bins: 10, kind: 'sample' };
  const tips = {
    'statistics-calculator': ['میانگین، میانه، نما، انحراف معیار، صدک و مقادیر پرت.',
      'Mean, median, mode, standard deviation, percentiles and outliers.'],
    'standard-deviation': ['انحراف معیار و واریانس نمونه و جامعه.',
      'Sample and population standard deviation and variance.'],
    'percentile-calculator': ['چارک‌ها، IQR و صدک‌های P10 تا P99.',
      'Quartiles, IQR and P10–P99.'],
  };
  const right = `<h3>${fa('تنظیمات', 'Settings')}</h3>
    ${mode === 'percentile-calculator'
      ? range('p', fa('صدک', 'Percentile'), 1, 99, st.p) : ''}
    ${mode === 'standard-deviation'
      ? fld(fa('نوع', 'Type'), seg('kind',
          [['sample', fa('نمونه (n−1)', 'Sample (n−1)')],
           ['population', fa('جامعه (n)', 'Population (n)')]], st.kind)) : ''}
    ${range('bins', fa('بازه‌های هیستوگرام', 'Histogram bins'), 3, 30, st.bins)}
    <button class="jk-btn block" data-btn="sample">${fa('نمونه', 'Sample')}</button>
    ${outBlock(fa('گزارش', 'Report'))}`;
  const ui = shell(body, tool, fa('داده', 'Data'),
    fa(tips[mode][0], tips[mode][1]), '', right,
    `<textarea class="jk-area mono" data-in rows="5" dir="ltr" spellcheck="false"
       placeholder="12, 15, 15, 18, 22, 30"></textarea>
     <div data-view style="margin-top:12px"></div>`);
  const inp = $(body, '[data-in]'), view = $(body, '[data-view]');
  let out = { text: '', name: 'anjamino-stats.txt' };
  function update() {
    const nums = parseNums(inp.value), s = statsOf(nums);
    if (!s) {
      view.innerHTML = `<p class="jk-hint">${fa('چند عدد وارد کن (با کاما یا فاصله).',
        'Enter some numbers (comma or space separated).')}</p>`;
      out = { text: '', name: 'anjamino-stats.txt' }; setCode(body, '');
      ui.status(fa('منتظر عدد', 'Waiting for numbers')); return;
    }
    const pctVal = (() => {
      const idx = (s.n - 1) * st.p / 100, lo = Math.floor(idx), hi = Math.ceil(idx);
      return s.sorted[lo] + (s.sorted[hi] - s.sorted[lo]) * (idx - lo);
    })();
    let cards;
    if (mode === 'standard-deviation') {
      const sd = st.kind === 'sample' ? s.sdS : s.sdP;
      const va = st.kind === 'sample' ? s.varS : s.varP;
      cards = [[fmt(sd, 4), fa('انحراف معیار', 'std. deviation')],
        [fmt(va, 4), fa('واریانس', 'variance')],
        [fmt(s.mean, 4), fa('میانگین', 'mean')], [fmt(s.n, 0), 'n'],
        [fmt(s.sdS, 4), fa('نمونه σ', 'sample σ')],
        [fmt(s.sdP, 4), fa('جامعه σ', 'population σ')]];
    } else if (mode === 'percentile-calculator') {
      cards = [['P' + st.p + ' = ' + fmt(pctVal, 3), fa('صدک انتخابی', 'selected percentile')],
        [fmt(s.q1, 3), 'Q1 (P25)'], [fmt(s.median, 3), 'Q2 (P50)'],
        [fmt(s.q3, 3), 'Q3 (P75)'], [fmt(s.iqr, 3), 'IQR'],
        [fmt(s.p10, 3), 'P10'], [fmt(s.p90, 3), 'P90'],
        [fmt(s.p95, 3), 'P95'], [fmt(s.p99, 3), 'P99']];
    } else {
      cards = [[fmt(s.mean, 4), fa('میانگین', 'mean')],
        [fmt(s.median, 4), fa('میانه', 'median')],
        [s.modes.slice(0, 3).map((m) => fmt(m)).join(', ')
          + (s.modeFreq > 1 ? ' ×' + fmt(s.modeFreq, 0) : ''), fa('نما', 'mode')],
        [fmt(s.sdS, 4), fa('انحراف معیار نمونه', 'sample σ')],
        [fmt(s.sdP, 4), fa('انحراف معیار جامعه', 'population σ')],
        [fmt(s.min), 'min'], [fmt(s.max), 'max'], [fmt(s.range), fa('دامنه', 'range')],
        [fmt(s.sum), fa('مجموع', 'sum')], [fmt(s.n, 0), 'n'],
        [fmt(s.q1, 3), 'Q1'], [fmt(s.q3, 3), 'Q3']];
    }
    const pctRows = [1, 5, 10, 25, 50, 75, 90, 95, 99].map((p) => {
      const idx = (s.n - 1) * p / 100, lo = Math.floor(idx), hi = Math.ceil(idx);
      return ['P' + p, r2(s.sorted[lo] + (s.sorted[hi] - s.sorted[lo]) * (idx - lo))];
    });
    view.innerHTML = statCards(cards)
      + `<div class="dd-chart" dir="ltr" style="max-width:680px">${chartSvg('histogram', [], nums, { bins: st.bins,
          title: fa('توزیع', 'Distribution') })}</div>`
      + `<h3 style="margin:14px 0 6px">${fa('صدک‌ها', 'Percentiles')}</h3>`
      + tableHtml([fa('صدک', 'Percentile'), fa('مقدار', 'Value')],
          pctRows.map(([a, b]) => [a, String(b)]))
      + (s.outliers.length
        ? `<p class="jk-hint">${fa('مقادیر پرت', 'Outliers')}: <span class="dd-bad" dir="ltr">${
            esc(s.outliers.slice(0, 20).join(', '))}</span></p>`
        : `<p class="jk-hint">${fa('مقدار پرتی نیست.', 'No outliers.')}</p>`)
      + `<p class="jk-hint" dir="ltr">${esc(s.sorted.slice(0, 80).join(', '))}${
          s.n > 80 ? ' …' : ''}</p>`;
    const report = [
      'n = ' + s.n, 'sum = ' + r2(s.sum), 'mean = ' + r2(s.mean),
      'median = ' + r2(s.median), 'mode = ' + s.modes.join(', '),
      'min = ' + s.min, 'max = ' + s.max, 'range = ' + r2(s.range),
      'Q1 = ' + r2(s.q1), 'Q3 = ' + r2(s.q3), 'IQR = ' + r2(s.iqr),
      'sample sd = ' + r2(s.sdS), 'population sd = ' + r2(s.sdP),
      'sample variance = ' + r2(s.varS), 'population variance = ' + r2(s.varP),
      ...pctRows.map(([a, b]) => a + ' = ' + b),
      'outliers = ' + (s.outliers.join(', ') || 'none'),
    ].join('\n');
    out = { text: report, name: 'anjamino-stats.txt' };
    setCode(body, report);
    ui.status(fmt(s.n, 0) + ' ' + fa('عدد', 'numbers') + ' · '
      + fa('میانگین', 'mean') + ' ' + fmt(s.mean));
  }
  inp.value = '12, 15, 15, 18, 22, 24, 24, 27, 30, 31, 35, 42, 58';
  inp.addEventListener('input', update);
  bindControls(body, st, update);
  const sb = $(body, '[data-btn=sample]');
  if (sb) sb.onclick = () => {
    inp.value = Array.from({ length: 40 },
      () => Math.round(50 + (Math.random() + Math.random() - 1) * 30)).join(', ');
    update();
  };
  bindOut(body, ui, () => out);
  update();
}

/* ================= Design scaffold ================= */
function bindCopyChips(root) {
  $$ (root, '[data-copy]').forEach((el) => {
    el.onclick = () => copy(el.dataset.copy);
  });
}
const swatchHtml = (hex, label) =>
  `<button class="dd-swatch" data-copy="${hex}" title="${fa('کپی', 'Copy')} ${hex}">
    <i style="background:${hex}"></i><b dir="ltr">${hex}</b>
    ${label ? `<span dir="auto"><bdi>${esc(label)}</bdi></span>` : ''}</button>`;
/* Generic generator page: controls (right) -> live preview (center) -> code. */
function genTool(body, tool, opts) {
  const ui = shell(body, tool, fa('طراحی', 'Design'), opts.tip, opts.rail || '',
    opts.controls + outBlock(opts.outLabel),
    opts.center || `<div class="dd-stage ${opts.stageClass || 'dots'}" data-prev></div>
      <div data-view style="margin-top:12px"></div>`);
  const refs = { body, prev: $(body, '[data-prev]'), view: $(body, '[data-view]'), ui };
  let out = { text: '', name: 'anjamino.css', type: 'text/css;charset=utf-8' };
  function run(k) {
    const r = opts.update(opts.state, refs, k) || {};
    out = { text: r.code != null ? r.code : out.text,
      blob: r.blob, name: r.name || out.name, type: r.type || out.type };
    setCode(body, out.blob ? (r.code || '') : out.text);
    if (r.status) ui.status(r.status);
    bindCopyChips(body);
  }
  bindControls(body, opts.state, run);
  $$ (body, '[data-btn]').forEach((b) => {
    b.onclick = () => { if (opts.onBtn) opts.onBtn(b.dataset.btn, refs, run); };
  });
  bindOut(body, ui, () => out);
  run();
  return { run, refs, ui };
}
const cssRule = (selector, props) => selector + ' {\n'
  + Object.entries(props).filter(([, v]) => v != null && v !== '')
    .map(([k, v]) => '  ' + k + ': ' + v + ';').join('\n') + '\n}';

/* ================= color / palette / gradient / contrast ================= */
function colorTools(body, tool) {
  const st = { color: '#3554f5', alpha: 100 };
  genTool(body, tool, {
    tip: fa('رنگ رو انتخاب کن؛ HEX، RGB، HSL، HSV و سایه‌هاش رو بگیر.',
      'Pick a color; get HEX, RGB, HSL, HSV, shades and harmonies.'),
    state: st,
    controls: `<h3>${fa('رنگ', 'Color')}</h3>${colorIn('color', fa('رنگ اصلی', 'Base color'), st.color)}
      ${range('alpha', fa('شفافیت', 'Alpha'), 0, 100, st.alpha, 1, '%')}`,
    center: `<div class="dd-stage" data-prev style="min-height:190px"></div>
      <div data-view style="margin-top:12px"></div>`,
    update(s, refs) {
      const hex = normHex(s.color) || '#3554f5';
      const { r, g, b } = hexRgb(hex), hsl = rgbHsl(r, g, b), hsv = rgbHsv(r, g, b);
      const a = s.alpha / 100;
      refs.prev.style.background = hex;
      refs.prev.innerHTML = `<div style="text-align:center;color:${onColor(hex)}">
        <div class="dd-big" dir="ltr">${hex}</div>
        <div dir="ltr">rgb(${r} ${g} ${b}${a < 1 ? ' / ' + a : ''})</div></div>`;
      const shades = [92, 80, 68, 56, 44, 32, 20].map((l) =>
        hslHex(hsl.h, hsl.s, l));
      const tints = [.15, .3, .45, .6, .75, .9].map((t) => mixHex(hex, '#ffffff', t));
      const harm = [[0, fa('اصلی', 'base')], [30, '+30°'], [150, '+150°'],
        [180, fa('مکمل', 'complement')], [210, '+210°'], [330, '−30°']]
        .map(([d, l]) => [shiftHsl(hex, d), l]);
      refs.view.innerHTML =
        `<div class="dd-grid">${[
          ['HEX', hex], ['RGB', `rgb(${r}, ${g}, ${b})`],
          ['RGBA', `rgba(${r}, ${g}, ${b}, ${a})`],
          ['HSL', `hsl(${Math.round(hsl.h)}, ${Math.round(hsl.s)}%, ${Math.round(hsl.l)}%)`],
          ['HSV', `hsv(${Math.round(hsv.h)}, ${Math.round(hsv.s)}%, ${Math.round(hsv.v)}%)`],
          [fa('روشنایی نسبی', 'Luminance'), luminance(hex).toFixed(4)],
        ].map(([k, v]) => `<button class="dd-stat" data-copy="${esc(v)}" style="cursor:pointer;text-align:start">
          <b dir="ltr" style="font-size:15px">${esc(v)}</b><span>${esc(k)}</span></button>`).join('')}</div>
        <h3>${fa('مقیاس روشنایی', 'Lightness scale')}</h3>
        <div class="dd-sw">${shades.map((h) => swatchHtml(h)).join('')}</div>
        <h3>${fa('ته‌رنگ‌ها', 'Tints')}</h3>
        <div class="dd-sw">${tints.map((h) => swatchHtml(h)).join('')}</div>
        <h3>${fa('هارمونی', 'Harmonies')}</h3>
        <div class="dd-sw">${harm.map(([h, l]) => swatchHtml(h, l)).join('')}</div>`;
      const code = cssRule(':root', {
        '--color': hex,
        '--color-rgb': `${r} ${g} ${b}`,
        '--color-hsl': `${Math.round(hsl.h)} ${Math.round(hsl.s)}% ${Math.round(hsl.l)}%`,
        '--color-alpha': a < 1 ? `rgb(${r} ${g} ${b} / ${a})` : null,
        ...Object.fromEntries(shades.map((h, i) =>
          ['--color-' + [50, 100, 200, 400, 600, 800, 950][i], h])),
      });
      return { code, name: 'anjamino-color.css',
        status: hex + ' · hsl(' + Math.round(hsl.h) + ' ' + Math.round(hsl.s)
          + '% ' + Math.round(hsl.l) + '%)' };
    },
  });
}
function paletteGen(body, tool) {
  const st = { color: '#0b7285', harmony: 'analogous', count: 5, format: 'css' };
  const harmonies = {
    complementary: [0, 180], analogous: [-40, -20, 0, 20, 40],
    triadic: [0, 120, 240], tetradic: [0, 90, 180, 270],
    split: [0, 150, 210], monochromatic: [0],
  };
  genTool(body, tool, {
    tip: fa('از یک رنگ پایه، پالت هماهنگ و مقیاس کامل بساز.',
      'Harmonies, shades, tints and full scales from one base color.'),
    state: st,
    controls: `<h3>${fa('پالت', 'Palette')}</h3>${colorIn('color', fa('رنگ پایه', 'Base color'), st.color)}
      ${fld(fa('هارمونی', 'Harmony'), seg('harmony',
        [['analogous', fa('مشابه', 'Analogous')], ['complementary', fa('مکمل', 'Complementary')],
         ['triadic', fa('سه‌گانه', 'Triadic')], ['tetradic', fa('چهارگانه', 'Tetradic')],
         ['split', fa('مکمل جدا', 'Split')], ['monochromatic', fa('تک‌رنگ', 'Mono')]],
        st.harmony))}
      ${range('count', fa('تعداد رنگ', 'Colors'), 3, 8, st.count)}
      ${fld(fa('قالب خروجی', 'Export format'), seg('format',
        [['css', 'CSS'], ['json', 'JSON'], ['hex', 'HEX']], st.format))}
      <button class="jk-btn block" data-btn="random">🎲 ${fa('رنگ تصادفی', 'Random base')}</button>`,
    center: `<div data-view></div>`,
    onBtn(kind, refs, run) {
      if (kind === 'random') {
        st.color = hslHex(Math.random() * 360, 55 + Math.random() * 35,
          38 + Math.random() * 24);
        const c = $(body, '[data-k=color]'); if (c) c.value = st.color;
        const hx = $(body, '[data-khex=color]'); if (hx) hx.value = st.color;
        run();
      }
    },
    update(s, refs) {
      const base = normHex(s.color) || '#0b7285';
      const { r, g, b } = hexRgb(base), hsl = rgbHsl(r, g, b);
      let colors;
      if (s.harmony === 'monochromatic') {
        colors = Array.from({ length: s.count }, (_, i) =>
          hslHex(hsl.h, clamp(hsl.s - i * 4, 12, 100),
            18 + i * (64 / Math.max(1, s.count - 1))));
      } else {
        const offs = harmonies[s.harmony];
        colors = Array.from({ length: s.count }, (_, i) => {
          const off = offs[i % offs.length];
          const lap = Math.floor(i / offs.length);
          return hslHex(hsl.h + off, clamp(hsl.s - lap * 12, 20, 100),
            clamp(hsl.l + (lap ? (lap % 2 ? 16 : -14) : 0), 16, 84));
        });
      }
      const scale = [97, 92, 85, 75, 63, 52, 42, 33, 25, 17, 11]
        .map((l, i) => [[50, 100, 200, 300, 400, 500, 600, 700, 800, 900, 950][i],
          hslHex(hsl.h, hsl.s, l)]);
      refs.view.innerHTML = `<div class="dd-sw">${colors.map((h, i) =>
          swatchHtml(h, fa('رنگ', 'color') + ' ' + (i + 1))).join('')}</div>
        <h3>${fa('مقیاس کامل رنگ پایه', 'Full base scale')}</h3>
        <div class="dd-sw">${scale.map(([n, h]) => swatchHtml(h, String(n))).join('')}</div>
        <div class="dd-stage" style="min-height:150px;margin-top:14px;background:${colors[0]}">
          <div style="background:${colors[colors.length - 1]};color:${onColor(colors[colors.length - 1])};
            border-radius:14px;padding:18px 22px;max-width:420px">
            <b style="font-size:20px">${fa('پیش‌نمایش پالت', 'Palette preview')}</b>
            <p style="margin:6px 0 0">${fa('متن نمونه روی رنگ آخر پالت.',
              'Sample text on the last palette color.')}</p></div></div>`;
      const code = s.format === 'json'
        ? JSON.stringify({ palette: colors,
            scale: Object.fromEntries(scale) }, null, 2)
        : s.format === 'hex' ? colors.join('\n')
        : cssRule(':root', {
            ...Object.fromEntries(colors.map((h, i) => ['--palette-' + (i + 1), h])),
            ...Object.fromEntries(scale.map(([n, h]) => ['--base-' + n, h])),
          });
      return { code, name: 'anjamino-palette.' + (s.format === 'json' ? 'json' : 'css'),
        type: s.format === 'json' ? 'application/json' : 'text/css;charset=utf-8',
        status: fmt(colors.length, 0) + ' ' + fa('رنگ', 'colors') + ' · ' + s.harmony };
    },
  });
}
function gradientGen(body, tool) {
  const st = { type: 'linear', angle: 135, c1: '#3554f5', c2: '#8b5cf6',
    c3: '#ec4899', p1: 0, p2: 52, p3: 100, use3: true,
    sizePreset: '1920x1080', w: 1920, h: 1080 };
  const presets = [['#3554f5', '#8b5cf6', '#ec4899'], ['#f59e0b', '#ef4444', '#7c2d12'],
    ['#0b7285', '#12b886', '#a9e34b'], ['#111827', '#374151', '#9ca3af'],
    ['#f6dc84', '#f3b1a8', '#e2b1ec']];
  genTool(body, tool, {
    tip: fa('گرادیان خطی، شعاعی و مخروطی با کد CSS آماده.',
      'Linear, radial and conic CSS gradients.'),
    state: st,
    controls: `<h3>${fa('گرادیان', 'Gradient')}</h3>
      ${fld(fa('نوع', 'Type'), seg('type',
        [['linear', fa('خطی', 'Linear')], ['radial', fa('شعاعی', 'Radial')],
         ['conic', fa('مخروطی', 'Conic')]], st.type))}
      ${range('angle', fa('زاویه', 'Angle'), 0, 360, st.angle, 1, '°')}
      ${colorIn('c1', fa('رنگ ۱', 'Color 1'), st.c1)}${range('p1', fa('موقعیت ۱', 'Stop 1'), 0, 100, st.p1, 1, '%')}
      ${colorIn('c2', fa('رنگ ۲', 'Color 2'), st.c2)}${range('p2', fa('موقعیت ۲', 'Stop 2'), 0, 100, st.p2, 1, '%')}
      ${checkIn('use3', fa('رنگ سوم', 'Third color'), st.use3)}
      ${colorIn('c3', fa('رنگ ۳', 'Color 3'), st.c3)}${range('p3', fa('موقعیت ۳', 'Stop 3'), 0, 100, st.p3, 1, '%')}
      <h3>${fa('پیش‌فرض‌ها', 'Presets')}</h3>
      <div class="jk-presets">${presets.map((p, i) =>
        `<button data-btn="preset${i}" style="background:linear-gradient(135deg,${p.join(',')})" title="${p.join(' ')}"></button>`).join('')}</div>
      <h3>${fa('اندازه PNG', 'PNG size')}</h3>
      ${fld(fa('پیش‌فرض', 'Preset'), seg('sizePreset',
        [['1920x1080', '1920×1080'], ['1080x1080', '1080×1080'],
         ['1080x1920', '1080×1920'], ['1280x720', '1280×720'],
         ['custom', fa('دلخواه', 'Custom')]], st.sizePreset))}
      ${numIn('w', fa('عرض (px)', 'Width (px)'), st.w, 1)}
      ${numIn('h', fa('ارتفاع (px)', 'Height (px)'), st.h, 1)}
      <button class="jk-btn block" data-btn="png">⬇ PNG 1920×1080</button>`,
    center: `<div class="jk-grad" data-prev style="height:380px"></div>
      <div data-view style="margin-top:12px"></div>`,
    onBtn(kind, refs, run) {
      if (kind.startsWith('preset')) {
        const p = presets[+kind.slice(6)];
        [st.c1, st.c2, st.c3] = p; st.use3 = true;
        ['c1', 'c2', 'c3'].forEach((k) => {
          const c = $(body, `[data-k="${k}"]`); if (c) c.value = st[k];
          const hx = $(body, `[data-khex="${k}"]`); if (hx) hx.value = st[k];
        });
        run();
      } else if (kind === 'png') {
        const w = Math.round(clamp(st.w || 1920, 16, 8192));
        const h = Math.round(clamp(st.h || 1080, 16, 8192));
        const cv = document.createElement('canvas');
        cv.width = w; cv.height = h;
        const g = cv.getContext('2d');
        const diag = Math.hypot(w, h) / 2;
        let gr;
        if (st.type === 'radial')
          gr = g.createRadialGradient(w / 2, h / 2, 0, w / 2, h / 2, diag);
        else if (st.type === 'conic' && g.createConicGradient)
          gr = g.createConicGradient(st.angle * Math.PI / 180, w / 2, h / 2);
        else {
          const rad = (st.angle - 90) * Math.PI / 180;
          const x = Math.cos(rad) * diag, y = Math.sin(rad) * diag;
          gr = g.createLinearGradient(w / 2 - x, h / 2 - y, w / 2 + x, h / 2 + y);
        }
        gr.addColorStop(clamp(st.p1, 0, 100) / 100, st.c1);
        gr.addColorStop(clamp(st.p2, 0, 100) / 100, st.c2);
        if (st.use3) gr.addColorStop(clamp(st.p3, 0, 100) / 100, st.c3);
        g.fillStyle = gr; g.fillRect(0, 0, w, h);
        cv.toBlob((b) => { if (b) dl(b, 'anjamino-gradient.png'); }, 'image/png');
      }
    },
    update(s, refs, k) {
      if (k === 'sizePreset' && s.sizePreset !== 'custom') {
        [s.w, s.h] = s.sizePreset.split('x').map(Number);
        ['w', 'h'].forEach((key) => {
          const el = $(body, `[data-k="${key}"]`); if (el) el.value = s[key];
        });
      } else if ((k === 'w' || k === 'h') && s.sizePreset !== 'custom') {
        s.sizePreset = 'custom';
        $$(body, '[data-segk="sizePreset"]').forEach((b) =>
          b.classList.toggle('on', b.dataset.segv === 'custom'));
      }
      s.w = Math.round(clamp(s.w || 1920, 16, 8192));
      s.h = Math.round(clamp(s.h || 1080, 16, 8192));
      const stops = [[s.c1, s.p1], [s.c2, s.p2], ...(s.use3 ? [[s.c3, s.p3]] : [])]
        .sort((a, b) => a[1] - b[1])
        .map(([c, p]) => normHex(c) + ' ' + p + '%').join(', ');
      const grad = s.type === 'linear' ? `linear-gradient(${s.angle}deg, ${stops})`
        : s.type === 'radial' ? `radial-gradient(circle at center, ${stops})`
        : `conic-gradient(from ${s.angle}deg at center, ${stops})`;
      refs.prev.style.background = grad;
      refs.prev.style.height = Math.round(clamp(560 * s.h / s.w, 180, 480)) + 'px';
      const pngBtn = $(body, '[data-btn="png"]');
      if (pngBtn) pngBtn.textContent = '⬇ PNG ' + s.w + '×' + s.h;
      refs.view.innerHTML = `<div class="dd-row">${[s.c1, s.c2, ...(s.use3 ? [s.c3] : [])]
        .map((c) => `<span class="dd-chip" data-copy="${normHex(c)}" dir="ltr"
          style="cursor:pointer"><i style="display:inline-block;width:12px;height:12px;border-radius:3px;background:${normHex(c)};vertical-align:-2px"></i> ${normHex(c)}</span>`).join('')}</div>`;
      return { code: cssRule('.gradient', { background: grad }),
        name: 'anjamino-gradient.css',
        status: s.type + ' · ' + s.w + '×' + s.h + ' · ' + stops };
    },
  });
}
function contrastChecker(body, tool) {
  const st = { fg: '#1c2450', bg: '#f6dc84', size: 18 };
  genTool(body, tool, {
    tip: fa('نسبت کنتراست WCAG برای متن و رابط کاربری.',
      'WCAG 2 contrast ratio for text and UI.'),
    state: st,
    controls: `<h3>${fa('رنگ‌ها', 'Colors')}</h3>
      ${colorIn('fg', fa('متن', 'Text'), st.fg)}
      ${colorIn('bg', fa('پس‌زمینه', 'Background'), st.bg)}
      ${range('size', fa('اندازه متن نمونه', 'Sample size'), 12, 40, st.size, 1, 'px')}
      <button class="jk-btn block" data-btn="swap">⇄ ${fa('جابه‌جایی', 'Swap')}</button>
      <button class="jk-btn block" data-btn="fix">${fa('اصلاح خودکار تا AA', 'Auto-fix to AA')}</button>`,
    center: `<div class="dd-stage" data-prev style="min-height:260px"></div>
      <div data-view style="margin-top:12px"></div>`,
    onBtn(kind, refs, run) {
      if (kind === 'swap') [st.fg, st.bg] = [st.bg, st.fg];
      else if (kind === 'fix') {
        let c = st.fg, guard = 0;
        const dir = luminance(st.bg) > .18 ? -1 : 1;
        while (contrastRatio(c, st.bg) < 4.5 && guard++ < 60)
          c = shiftHsl(c, 0, 0, dir * 2);
        st.fg = c;
      } else return;
      ['fg', 'bg'].forEach((k) => {
        const c = $(body, `[data-k="${k}"]`); if (c) c.value = st[k];
        const hx = $(body, `[data-khex="${k}"]`); if (hx) hx.value = st[k];
      });
      run();
    },
    update(s, refs) {
      const fg = normHex(s.fg), bg = normHex(s.bg);
      const ratio = contrastRatio(fg, bg);
      refs.prev.style.background = bg;
      refs.prev.innerHTML = `<div style="color:${fg};text-align:center;max-width:520px">
        <div style="font-size:${s.size * 1.7}px;font-weight:850;line-height:1.2">
          ${fa('متن درشت نمونه', 'Large sample text')}</div>
        <p style="font-size:${s.size}px;margin:10px 0 0">
          ${fa('این یک متن نمونه برای سنجش خوانایی و کنتراست است.',
            'This is sample text for checking readability and contrast.')}</p>
        <p style="font-size:12px;margin:8px 0 0">${fa('متن کوچک ۱۲ پیکسل', 'Small 12px text')}</p></div>`;
      const row = (label, need) => `<div class="jk-card"><b><bdi>${esc(label)}</bdi></b>
        <span><bdi dir="ltr">≥ ${need}:1</bdi></span><span class="${ratio >= need ? 'dd-ok' : 'dd-bad'}"
        style="margin-inline-start:auto">${ratio >= need ? '✓ ' + fa('قبول', 'Pass')
          : '✕ ' + fa('رد', 'Fail')}</span></div>`;
      const large = fa('متن درشت (۱۸pt+ یا ۱۴pt بولد)', 'large text (18pt+, or 14pt bold)');
      refs.view.innerHTML = statCards([
          [L === 'fa' ? fmt(ratio, 2) + ' به ۱' : ratio.toFixed(2) + ':1',
            fa('نسبت کنتراست', 'contrast ratio')],
          [fg, fa('متن', 'text')], [bg, fa('پس‌زمینه', 'background')]])
        + row('AA · ' + fa('متن معمولی', 'normal text'), 4.5)
        + row('AA · ' + large + ' / ' + fa('رابط کاربری', 'UI'), 3)
        + row('AAA · ' + fa('متن معمولی', 'normal text'), 7)
        + row('AAA · ' + large, 4.5);
      return { code: cssRule('.contrast-pair', { color: fg, background: bg })
          + '\n/* contrast: ' + ratio.toFixed(2) + ':1 */',
        name: 'anjamino-contrast.css',
        status: ratio.toFixed(2) + ':1 · AA ' + (ratio >= 4.5 ? '✓' : '✕') };
    },
  });
}
function blindnessSim(body, tool) {
  const st = { type: 'deuteranopia', c1: '#d4291b', c2: '#12804a',
    c3: '#3554f5', c4: '#f59e0b', c5: '#8b5cf6' };
  const types = [['protanopia', 'Protanopia'], ['deuteranopia', 'Deuteranopia'],
    ['tritanopia', 'Tritanopia'], ['achromatopsia', 'Achromatopsia'],
    ['protanomaly', 'Protanomaly'], ['deuteranomaly', 'Deuteranomaly'],
    ['tritanomaly', 'Tritanomaly'], ['achromatomaly', 'Achromatomaly']];
  genTool(body, tool, {
    tip: fa('پالت و صحنه رو مثل افراد با نقص دید رنگ ببین.',
      'See palettes and scenes as people with color vision deficiencies do.'),
    state: st,
    controls: `<h3>${fa('شبیه‌سازی', 'Simulation')}</h3>
      ${selIn('type', fa('نوع نقص', 'Deficiency'), types, st.type)}
      ${['c1', 'c2', 'c3', 'c4', 'c5'].map((k, i) =>
        colorIn(k, fa('رنگ', 'Color') + ' ' + (i + 1), st[k])).join('')}
      <label class="jk-field"><span>${fa('یا عکس خودت', 'Or your image')}</span>
        <input class="jk-input" type="file" accept="image/*" data-imgfile></label>`,
    center: `<div data-view></div>`,
    update(s, refs) {
      const colors = [s.c1, s.c2, s.c3, s.c4, s.c5].map(normHex);
      const sim = colors.map((c) => cvdHex(c, s.type));
      const scene = (cols, title) => `<div class="dd-spec" style="margin:0">
        <b>${esc(title)}</b>
        <svg viewBox="0 0 520 190" style="width:100%;height:auto;display:block;margin-top:8px" dir="ltr">
          <rect width="520" height="190" fill="${cols[2]}" opacity=".18"/>
          <circle cx="90" cy="70" r="46" fill="${cols[3]}"/>
          <rect x="170" y="95" width="150" height="70" rx="10" fill="${cols[0]}"/>
          <path d="M330 165 L410 55 L490 165 Z" fill="${cols[1]}"/>
          <rect x="30" y="150" width="460" height="14" rx="7" fill="${cols[4]}"/>
          <circle cx="250" cy="60" r="26" fill="${cols[1]}"/>
          <rect x="420" y="25" width="64" height="40" rx="8" fill="${cols[0]}"/>
        </svg></div>`;
      refs.view.innerHTML = `<div class="jk-split">
          ${scene(colors, fa('اصلی', 'Original'))}
          ${scene(sim, s.type)}</div>
        <h3>${fa('اصلی', 'Original')}</h3>
        <div class="dd-sw">${colors.map((h) => swatchHtml(h)).join('')}</div>
        <h3>${fa('شبیه‌سازی‌شده', 'Simulated')} · ${esc(s.type)}</h3>
        <div class="dd-sw">${sim.map((h) => swatchHtml(h)).join('')}</div>
        <div data-imgout style="margin-top:14px"></div>`;
      const fileIn = $(body, '[data-imgfile]');
      if (fileIn && !fileIn.dataset.bound) {
        fileIn.dataset.bound = '1';
        fileIn.addEventListener('change', () => {
          const f = fileIn.files[0]; if (!f) return;
          const img = new Image();
          img.onload = () => {
            const scale = Math.min(1, 880 / img.width);
            const cv = document.createElement('canvas');
            cv.width = Math.round(img.width * scale);
            cv.height = Math.round(img.height * scale);
            const g = cv.getContext('2d');
            g.drawImage(img, 0, 0, cv.width, cv.height);
            const data = g.getImageData(0, 0, cv.width, cv.height);
            const m = CVD[st.type], px = data.data;
            for (let i = 0; i < px.length; i += 4) {
              const r = px[i], gg = px[i + 1], b = px[i + 2];
              px[i] = m[0] * r + m[1] * gg + m[2] * b;
              px[i + 1] = m[3] * r + m[4] * gg + m[5] * b;
              px[i + 2] = m[6] * r + m[7] * gg + m[8] * b;
            }
            g.putImageData(data, 0, 0);
            const host = $(body, '[data-imgout]');
            if (host) {
              host.innerHTML = `<h3>${esc(f.name)} · ${esc(st.type)}</h3>`;
              cv.className = 'dd-canvas'; host.appendChild(cv);
              const btn = document.createElement('button');
              btn.className = 'jk-btn block'; btn.textContent = '⬇ PNG';
              btn.onclick = () => cv.toBlob((b) => b && dl(b, 'anjamino-cvd.png'), 'image/png');
              host.appendChild(btn);
            }
            URL.revokeObjectURL(img.src);
          };
          img.src = URL.createObjectURL(f);
        });
      }
      return { code: cssRule(':root', Object.fromEntries(
          sim.map((h, i) => ['--sim-' + (i + 1), h])))
          + '\n/* ' + s.type + ' simulation of ' + colors.join(' ') + ' */',
        name: 'anjamino-cvd.css', status: s.type };
    },
  });
}

/* ================= CSS generators ================= */
function shadowGen(body, tool) {
  const st = { x: 0, y: 18, blur: 38, spread: -8, color: '#2a2723', alpha: 28,
    layers: 2, inset: false, radius: 18, bg: '#fdfcf9' };
  genTool(body, tool, {
    tip: fa('سایه‌های لایه‌ای CSS با پیش‌نمایش زنده.',
      'Layered CSS box-shadows with live preview.'),
    state: st,
    controls: `<h3>${fa('سایه', 'Shadow')}</h3>
      ${range('x', 'X', -60, 60, st.x, 1, 'px')}${range('y', 'Y', -80, 80, st.y, 1, 'px')}
      ${range('blur', fa('محو', 'Blur'), 0, 120, st.blur, 1, 'px')}
      ${range('spread', fa('گسترش', 'Spread'), -40, 40, st.spread, 1, 'px')}
      ${colorIn('color', fa('رنگ سایه', 'Shadow color'), st.color)}
      ${range('alpha', fa('شفافیت', 'Alpha'), 0, 100, st.alpha, 1, '%')}
      ${range('layers', fa('لایه‌ها', 'Layers'), 1, 4, st.layers)}
      ${checkIn('inset', 'inset', st.inset)}
      ${range('radius', fa('شعاع گوشه کارت', 'Card radius'), 0, 48, st.radius, 1, 'px')}
      ${colorIn('bg', fa('رنگ کارت', 'Card color'), st.bg)}`,
    update(s, refs) {
      const { r, g, b } = hexRgb(s.color);
      const parts = [];
      for (let i = 0; i < s.layers; i++) {
        const f = 1 / (i + 1), a = (s.alpha / 100 * f).toFixed(3);
        parts.push(`${s.inset ? 'inset ' : ''}${Math.round(s.x * f)}px ${Math.round(s.y * f)}px `
          + `${Math.round(s.blur * f)}px ${Math.round(s.spread * f)}px rgba(${r}, ${g}, ${b}, ${a})`);
      }
      const shadow = parts.join(', ');
      refs.prev.innerHTML = `<div style="width:min(340px,85%);height:190px;background:${s.bg};
        border-radius:${s.radius}px;box-shadow:${shadow};display:flex;align-items:center;
        justify-content:center;font-weight:800;color:${onColor(s.bg)}">
        ${fa('کارت نمونه', 'Sample card')}</div>`;
      return { code: cssRule('.card', { 'border-radius': s.radius + 'px',
          'box-shadow': shadow }),
        name: 'anjamino-shadow.css', status: shadow };
    },
  });
}
function radiusGen(body, tool) {
  const st = { tl: 28, tr: 28, br: 28, bl: 28, link: true, w: 300, h: 210,
    color: '#a9b5ef' };
  genTool(body, tool, {
    tip: fa('شعاع هر گوشه رو جدا تنظیم کن و CSS رو بگیر.',
      'Per-corner border-radius CSS.'),
    state: st,
    controls: `<h3>${fa('گوشه‌ها', 'Corners')}</h3>
      ${checkIn('link', fa('همه گوشه‌ها با هم', 'Link all corners'), st.link)}
      ${range('tl', fa('بالا-چپ', 'Top-left'), 0, 140, st.tl, 1, 'px')}
      ${range('tr', fa('بالا-راست', 'Top-right'), 0, 140, st.tr, 1, 'px')}
      ${range('br', fa('پایین-راست', 'Bottom-right'), 0, 140, st.br, 1, 'px')}
      ${range('bl', fa('پایین-چپ', 'Bottom-left'), 0, 140, st.bl, 1, 'px')}
      ${range('w', fa('عرض', 'Width'), 140, 420, st.w, 2, 'px')}
      ${range('h', fa('ارتفاع', 'Height'), 100, 340, st.h, 2, 'px')}
      ${colorIn('color', fa('رنگ', 'Color'), st.color)}`,
    update(s, refs) {
      const vals = s.link ? [s.tl, s.tl, s.tl, s.tl] : [s.tl, s.tr, s.br, s.bl];
      const radius = vals.map((v) => v + 'px').join(' ');
      refs.prev.innerHTML = `<div style="width:${s.w}px;max-width:92%;height:${s.h}px;
        background:${s.color};border-radius:${radius};display:flex;align-items:center;
        justify-content:center;font-weight:850;color:${onColor(s.color)}" dir="ltr">${radius}</div>`;
      return { code: cssRule('.box', { width: s.w + 'px', height: s.h + 'px',
          background: s.color, 'border-radius': radius }),
        name: 'anjamino-radius.css', status: 'border-radius: ' + radius };
    },
  });
}
function textShadowGen(body, tool) {
  const st = { text: 'Anjamino', size: 64, color: '#2a2723', shadow: '#f6dc84',
    x: 4, y: 4, blur: 0, layers: 3, preset: 'layered' };
  genTool(body, tool, {
    tip: fa('سایه متن لایه‌ای، سه‌بعدی و نئو-بروتال.',
      'Layered, 3D and neo-brutal text shadows.'),
    state: st,
    controls: `<h3>${fa('متن', 'Text')}</h3>
      ${textIn('text', fa('متن نمونه', 'Sample text'), st.text)}
      ${range('size', fa('اندازه', 'Size'), 24, 110, st.size, 1, 'px')}
      ${colorIn('color', fa('رنگ متن', 'Text color'), st.color)}
      ${colorIn('shadow', fa('رنگ سایه', 'Shadow color'), st.shadow)}
      ${fld(fa('سبک', 'Style'), seg('preset',
        [['layered', fa('لایه‌ای', 'Layered')], ['3d', '3D'],
         ['brutal', fa('نئو-بروتال', 'Neo-brutal')], ['glow', fa('درخشش', 'Glow')],
         ['long', fa('سایه بلند', 'Long')]], st.preset))}
      ${range('x', 'X', -24, 24, st.x, 1, 'px')}${range('y', 'Y', -24, 24, st.y, 1, 'px')}
      ${range('blur', fa('محو', 'Blur'), 0, 40, st.blur, 1, 'px')}
      ${range('layers', fa('لایه‌ها', 'Layers'), 1, 10, st.layers)}`,
    update(s, refs) {
      const c = normHex(s.shadow);
      let shadow;
      if (s.preset === 'glow')
        shadow = Array.from({ length: s.layers }, (_, i) =>
          `0 0 ${8 + i * 12}px ${c}`).join(', ');
      else if (s.preset === '3d' || s.preset === 'long') {
        const n = s.preset === 'long' ? Math.max(s.layers, 8) : s.layers;
        shadow = Array.from({ length: n }, (_, i) =>
          `${Math.round(s.x * (i + 1) / 2)}px ${Math.round(s.y * (i + 1) / 2)}px 0 ${shiftHsl(c, 0, 0, -i * 4)}`).join(', ');
      } else if (s.preset === 'brutal')
        shadow = `${s.x}px ${s.y}px 0 ${c}`;
      else
        shadow = Array.from({ length: s.layers }, (_, i) =>
          `${s.x * (i + 1)}px ${s.y * (i + 1)}px ${s.blur}px ${mixHex(c, '#ffffff', i * .18)}`).join(', ');
      refs.prev.innerHTML = `<div style="font-size:${s.size}px;font-weight:900;
        letter-spacing:-.02em;color:${s.color};text-shadow:${shadow};text-align:center">
        ${esc(s.text || 'Anjamino')}</div>`;
      return { code: cssRule('.headline', { 'font-size': s.size + 'px',
          color: s.color, 'text-shadow': shadow }),
        name: 'anjamino-text-shadow.css', status: s.preset };
    },
  });
}
function glassGen(body, tool) {
  const st = { blur: 14, alpha: 22, radius: 20, border: 35, saturate: 160,
    tint: '#ffffff', c1: '#3554f5', c2: '#ec4899' };
  genTool(body, tool, {
    tip: fa('کارت شیشه‌ای مات با backdrop blur.',
      'Frosted-glass cards with backdrop blur.'),
    state: st,
    controls: `<h3>${fa('شیشه', 'Glass')}</h3>
      ${range('blur', 'Blur', 0, 40, st.blur, 1, 'px')}
      ${range('alpha', fa('شفافیت پس‌زمینه', 'Background alpha'), 0, 80, st.alpha, 1, '%')}
      ${range('radius', fa('شعاع گوشه', 'Radius'), 0, 48, st.radius, 1, 'px')}
      ${range('border', fa('شفافیت حاشیه', 'Border alpha'), 0, 100, st.border, 1, '%')}
      ${range('saturate', fa('اشباع', 'Saturate'), 50, 250, st.saturate, 5, '%')}
      ${colorIn('tint', fa('ته‌رنگ', 'Tint'), st.tint)}
      ${colorIn('c1', fa('پس‌زمینه ۱', 'Backdrop 1'), st.c1)}
      ${colorIn('c2', fa('پس‌زمینه ۲', 'Backdrop 2'), st.c2)}`,
    center: `<div class="dd-stage" data-prev style="min-height:340px"></div>
      <div data-view style="margin-top:12px"></div>`,
    update(s, refs) {
      const { r, g, b } = hexRgb(s.tint);
      const bg = `rgba(${r}, ${g}, ${b}, ${(s.alpha / 100).toFixed(2)})`;
      const bd = `1px solid rgba(${r}, ${g}, ${b}, ${(s.border / 100).toFixed(2)})`;
      const filter = `blur(${s.blur}px) saturate(${s.saturate}%)`;
      refs.prev.style.background =
        `linear-gradient(135deg, ${s.c1}, ${s.c2})`;
      refs.prev.innerHTML = `<div style="background:${bg};border:${bd};
        border-radius:${s.radius}px;backdrop-filter:${filter};
        -webkit-backdrop-filter:${filter};padding:26px 30px;max-width:400px;
        color:#fff;box-shadow:0 18px 44px rgba(0,0,0,.28)">
        <b style="font-size:22px">${fa('کارت شیشه‌ای', 'Glass card')}</b>
        <p style="margin:8px 0 0;opacity:.92">${fa('پس‌زمینه از پشت شیشه مات دیده می‌شه.',
          'The backdrop shows through frosted glass.')}</p></div>`;
      return { code: cssRule('.glass', { background: bg, border: bd,
          'border-radius': s.radius + 'px', 'backdrop-filter': filter,
          '-webkit-backdrop-filter': filter,
          'box-shadow': '0 18px 44px rgba(0, 0, 0, .28)' }),
        name: 'anjamino-glass.css', status: filter };
    },
  });
}
function neuGen(body, tool) {
  const st = { color: '#e8e4da', distance: 10, blur: 22, radius: 22,
    intensity: 14, shape: 'flat' };
  genTool(body, tool, {
    tip: fa('سطوح نرم: تخت، مقعر، محدب و فشرده.',
      'Soft UI surfaces: flat, concave, convex, pressed.'),
    state: st,
    controls: `<h3>${fa('نئومورفیسم', 'Neumorphism')}</h3>
      ${colorIn('color', fa('رنگ سطح', 'Surface color'), st.color)}
      ${fld(fa('شکل', 'Shape'), seg('shape',
        [['flat', fa('تخت', 'Flat')], ['concave', fa('مقعر', 'Concave')],
         ['convex', fa('محدب', 'Convex')], ['pressed', fa('فشرده', 'Pressed')]], st.shape))}
      ${range('distance', fa('فاصله سایه', 'Distance'), 2, 30, st.distance, 1, 'px')}
      ${range('blur', fa('محو', 'Blur'), 4, 60, st.blur, 1, 'px')}
      ${range('radius', fa('شعاع گوشه', 'Radius'), 0, 60, st.radius, 1, 'px')}
      ${range('intensity', fa('شدت', 'Intensity'), 4, 30, st.intensity, 1, '%')}`,
    update(s, refs) {
      const dark = shiftHsl(s.color, 0, 0, -s.intensity);
      const light = shiftHsl(s.color, 0, 0, s.intensity);
      const d = s.distance, bl = s.blur;
      const outer = `${d}px ${d}px ${bl}px ${dark}, -${d}px -${d}px ${bl}px ${light}`;
      const shadow = s.shape === 'pressed'
        ? `inset ${d}px ${d}px ${bl}px ${dark}, inset -${d}px -${d}px ${bl}px ${light}`
        : outer;
      const bg = s.shape === 'concave'
        ? `linear-gradient(145deg, ${shiftHsl(s.color, 0, 0, -6)}, ${shiftHsl(s.color, 0, 0, 6)})`
        : s.shape === 'convex'
        ? `linear-gradient(145deg, ${shiftHsl(s.color, 0, 0, 6)}, ${shiftHsl(s.color, 0, 0, -6)})`
        : s.color;
      refs.prev.style.background = s.color;
      refs.prev.innerHTML = `<div style="width:min(320px,85%);height:200px;background:${bg};
        border-radius:${s.radius}px;box-shadow:${shadow};display:flex;align-items:center;
        justify-content:center;font-weight:850;color:${onColor(s.color)}">
        ${fa('سطح نرم', 'Soft surface')}</div>`;
      return { code: cssRule('.neu', { background: bg,
          'border-radius': s.radius + 'px', 'box-shadow': shadow }),
        name: 'anjamino-neumorphism.css', status: s.shape + ' · ' + s.color };
    },
  });
}
function brutalGen(body, tool) {
  const st = { bg: '#f6dc84', fg: '#111111', border: 3, shadow: 7, radius: 0,
    pad: 18, rotate: -1 };
  genTool(body, tool, {
    tip: fa('حاشیه ضخیم، سایه سخت و حالت‌های لمسی.',
      'Thick borders, hard shadows and tactile states.'),
    state: st,
    controls: `<h3>${fa('نئو-بروتالیسم', 'Neo-brutalism')}</h3>
      ${colorIn('bg', fa('رنگ کارت', 'Card color'), st.bg)}
      ${colorIn('fg', fa('رنگ حاشیه و سایه', 'Border & shadow'), st.fg)}
      ${range('border', fa('ضخامت حاشیه', 'Border width'), 1, 8, st.border, 1, 'px')}
      ${range('shadow', fa('سایه سخت', 'Hard shadow'), 0, 20, st.shadow, 1, 'px')}
      ${range('radius', fa('شعاع گوشه', 'Radius'), 0, 28, st.radius, 1, 'px')}
      ${range('pad', fa('فاصله داخلی', 'Padding'), 8, 40, st.pad, 1, 'px')}
      ${range('rotate', fa('چرخش', 'Rotate'), -4, 4, st.rotate, .5, '°')}`,
    update(s, refs) {
      const shadow = `${s.shadow}px ${s.shadow}px 0 ${s.fg}`;
      refs.prev.innerHTML = `<div style="background:${s.bg};color:${onColor(s.bg)};
        border:${s.border}px solid ${s.fg};border-radius:${s.radius}px;
        box-shadow:${shadow};padding:${s.pad}px ${s.pad + 8}px;max-width:400px;
        transform:rotate(${s.rotate}deg)">
        <b style="font-size:24px">${fa('کارت بروتال', 'Brutal card')}</b>
        <p style="margin:8px 0 14px">${fa('حاشیه ضخیم، سایه سخت، بدون تعارف.',
          'Thick borders, hard shadows, no apologies.')}</p>
        <span style="display:inline-block;background:${s.fg};color:${s.bg};
          border:${s.border}px solid ${s.fg};padding:8px 16px;font-weight:850;
          border-radius:${s.radius}px">${fa('بزن بریم', "Let's go")}</span></div>`;
      const code = cssRule('.brutal', { background: s.bg,
          border: `${s.border}px solid ${s.fg}`,
          'border-radius': s.radius + 'px', 'box-shadow': shadow,
          padding: s.pad + 'px ' + (s.pad + 8) + 'px' })
        + '\n' + cssRule('.brutal:hover', {
          transform: 'translate(-2px, -2px)',
          'box-shadow': `${s.shadow + 2}px ${s.shadow + 2}px 0 ${s.fg}` })
        + '\n' + cssRule('.brutal:active', {
          transform: `translate(${Math.min(s.shadow, 4)}px, ${Math.min(s.shadow, 4)}px)`,
          'box-shadow': '0 0 0 ' + s.fg });
      return { code, name: 'anjamino-brutal.css', status: shadow };
    },
  });
}
function buttonGen(body, tool) {
  const st = { label: fa('شروع کن', 'Get started'), style: 'solid',
    bg: '#3554f5', fg: '#ffffff', radius: 12, padY: 12, padX: 24,
    size: 16, weight: 750, shadow: 18 };
  genTool(body, tool, {
    tip: fa('دکمه‌های توپر، خطی، نرم و نئو-بروتال با حالت هاور.',
      'Solid, outline, soft and neo-brutal buttons with hover states.'),
    state: st,
    controls: `<h3>${fa('دکمه', 'Button')}</h3>
      ${textIn('label', fa('برچسب', 'Label'), st.label)}
      ${fld(fa('سبک', 'Style'), seg('style',
        [['solid', fa('توپر', 'Solid')], ['outline', fa('خطی', 'Outline')],
         ['soft', fa('نرم', 'Soft')], ['brutal', fa('بروتال', 'Brutal')],
         ['pill', fa('کپسولی', 'Pill')]], st.style))}
      ${colorIn('bg', fa('رنگ اصلی', 'Main color'), st.bg)}
      ${colorIn('fg', fa('رنگ متن', 'Text color'), st.fg)}
      ${range('radius', fa('شعاع گوشه', 'Radius'), 0, 40, st.radius, 1, 'px')}
      ${range('padY', fa('فاصله عمودی', 'Padding Y'), 6, 24, st.padY, 1, 'px')}
      ${range('padX', fa('فاصله افقی', 'Padding X'), 12, 48, st.padX, 1, 'px')}
      ${range('size', fa('اندازه متن', 'Font size'), 12, 24, st.size, 1, 'px')}
      ${range('weight', fa('وزن متن', 'Font weight'), 400, 900, st.weight, 50)}
      ${range('shadow', fa('سایه', 'Shadow'), 0, 40, st.shadow, 1, 'px')}`,
    update(s, refs) {
      const radius = s.style === 'pill' ? 999 : s.radius;
      const base = {
        display: 'inline-flex', 'align-items': 'center', gap: '8px',
        padding: s.padY + 'px ' + s.padX + 'px',
        'font-size': s.size + 'px', 'font-weight': s.weight,
        'border-radius': radius + 'px', cursor: 'pointer',
        transition: 'all .18s cubic-bezier(.2,.8,.2,1)',
      };
      if (s.style === 'outline') Object.assign(base, {
        background: 'transparent', color: s.bg, border: '2px solid ' + s.bg });
      else if (s.style === 'soft') Object.assign(base, {
        background: mixHex(s.bg, '#ffffff', .86), color: shiftHsl(s.bg, 0, 0, -18),
        border: '1px solid ' + mixHex(s.bg, '#ffffff', .6) });
      else if (s.style === 'brutal') Object.assign(base, {
        background: s.bg, color: s.fg, border: '3px solid #111111',
        'box-shadow': '5px 5px 0 #111111' });
      else Object.assign(base, {
        background: s.bg, color: s.fg, border: '1px solid ' + s.bg,
        'box-shadow': s.shadow ? `0 ${Math.round(s.shadow / 2)}px ${s.shadow}px ${mixHex(s.bg, '#ffffff', .35)}` : 'none' });
      const hover = s.style === 'brutal'
        ? { transform: 'translate(-2px,-2px)', 'box-shadow': '7px 7px 0 #111111' }
        : s.style === 'outline'
        ? { background: s.bg, color: s.fg }
        : { transform: 'translateY(-2px)',
            background: s.style === 'soft' ? mixHex(s.bg, '#ffffff', .74)
              : shiftHsl(s.bg, 0, 0, 6) };
      const styleAttr = Object.entries(base).map(([k, v]) => k + ':' + v).join(';');
      refs.prev.innerHTML = `<div style="text-align:center">
        <button style="${styleAttr};font-family:inherit">${esc(s.label)}</button>
        <div style="margin-top:18px;opacity:.75">
          <button style="${styleAttr};font-family:inherit;transform:scale(.86)">${esc(s.label)}</button>
          <button style="${styleAttr};font-family:inherit;opacity:.45" disabled>${esc(s.label)}</button>
        </div></div>`;
      const code = cssRule('.btn', base) + '\n' + cssRule('.btn:hover', hover)
        + '\n' + cssRule('.btn:active', { transform: 'translateY(1px)' })
        + '\n' + cssRule('.btn:disabled', { opacity: '.45', cursor: 'not-allowed' });
      return { code, name: 'anjamino-button.css', status: s.style };
    },
  });
}
function blobGen(body, tool) {
  const st = { c1: '#8b5cf6', c2: '#ec4899', size: 280, seed: 7, animate: true };
  genTool(body, tool, {
    tip: fa('شکل‌های ارگانیک فقط با border-radius.',
      'Organic blob shapes with pure border-radius.'),
    state: st,
    controls: `<h3>${fa('حباب', 'Blob')}</h3>
      ${colorIn('c1', fa('رنگ ۱', 'Color 1'), st.c1)}
      ${colorIn('c2', fa('رنگ ۲', 'Color 2'), st.c2)}
      ${range('size', fa('اندازه', 'Size'), 140, 380, st.size, 4, 'px')}
      ${checkIn('animate', fa('مورف متحرک', 'Animated morph'), st.animate)}
      <button class="jk-btn block" data-btn="random">🎲 ${fa('شکل تازه', 'New shape')}</button>`,
    onBtn(kind, refs, run) {
      if (kind === 'random') { st.seed = Math.floor(Math.random() * 1e9); run(); }
    },
    update(s, refs) {
      let seed = s.seed;
      const rnd = () => { seed = (seed * 1103515245 + 12345) % 2147483648;
        return seed / 2147483648; };
      const pct = () => Math.round(28 + rnd() * 44);
      const shape = () => `${pct()}% ${100 - pct()}% ${pct()}% ${100 - pct()}% / `
        + `${pct()}% ${pct()}% ${100 - pct()}% ${100 - pct()}%`;
      const a = shape(), b = shape(), c = shape();
      const bg = `linear-gradient(135deg, ${s.c1}, ${s.c2})`;
      refs.prev.innerHTML = `<style>@keyframes dd-morph{
          0%,100%{border-radius:${a}}33%{border-radius:${b}}66%{border-radius:${c}}}</style>
        <div style="width:${s.size}px;max-width:88%;height:${s.size}px;background:${bg};
          border-radius:${a};${s.animate ? 'animation:dd-morph 9s ease-in-out infinite;' : ''}
          box-shadow:0 24px 54px ${mixHex(s.c1, '#ffffff', .45)}"></div>`;
      let code = cssRule('.blob', { width: s.size + 'px', height: s.size + 'px',
        background: bg, 'border-radius': a });
      if (s.animate) code += '\n.blob { animation: blob-morph 9s ease-in-out infinite; }'
        + '\n@keyframes blob-morph {\n  0%, 100% { border-radius: ' + a + '; }'
        + '\n  33% { border-radius: ' + b + '; }'
        + '\n  66% { border-radius: ' + c + '; }\n}';
      return { code, name: 'anjamino-blob.css', status: a };
    },
  });
}
const noiseSvgUri = (freq, octaves, opacity) => {
  const svg = `<svg xmlns='http://www.w3.org/2000/svg' width='240' height='240'>`
    + `<filter id='n'><feTurbulence type='fractalNoise' baseFrequency='${freq}' `
    + `numOctaves='${octaves}' stitchTiles='stitch'/></filter>`
    + `<rect width='100%' height='100%' filter='url(#n)' opacity='${opacity}'/></svg>`;
  return 'url("data:image/svg+xml,' + encodeURIComponent(svg).replace(/'/g, '%27') + '")';
};
function noiseCssGen(body, tool) {
  const st = { freq: 80, octaves: 3, opacity: 55, bg: '#2a2723', fg: '#f7f5f0' };
  genTool(body, tool, {
    tip: fa('بافت دانه‌ای به صورت SVG کوچک درون‌خطی.',
      'Grain texture as a tiny inline SVG.'),
    state: st,
    controls: `<h3>${fa('نویز', 'Noise')}</h3>
      ${range('freq', fa('فرکانس پایه ×۱۰۰', 'Base frequency ×100'), 20, 200, st.freq)}
      ${range('octaves', fa('اکتاوها', 'Octaves'), 1, 6, st.octaves)}
      ${range('opacity', fa('شفافیت دانه', 'Grain opacity'), 5, 100, st.opacity, 1, '%')}
      ${colorIn('bg', fa('رنگ پس‌زمینه', 'Background'), st.bg)}
      ${colorIn('fg', fa('رنگ متن', 'Text color'), st.fg)}`,
    update(s, refs) {
      const uri = noiseSvgUri(s.freq / 100, s.octaves, s.opacity / 100);
      refs.prev.style.background = s.bg;
      refs.prev.innerHTML = `<div style="position:absolute;inset:0;background-image:${uri};
          mix-blend-mode:overlay;pointer-events:none"></div>
        <div style="position:relative;color:${s.fg};text-align:center">
          <div class="dd-big">${fa('بافت دانه‌ای', 'Grain texture')}</div>
          <p>${fa('بدون هیچ فایل تصویری.', 'No image file needed.')}</p></div>`;
      const code = cssRule('.grain', { position: 'relative', background: s.bg })
        + '\n' + cssRule('.grain::after', { content: '""', position: 'absolute',
          inset: '0', 'background-image': uri, 'mix-blend-mode': 'overlay',
          'pointer-events': 'none' });
      return { code, name: 'anjamino-noise.css',
        status: bytes(new Blob([code]).size) + ' CSS' };
    },
  });
}

/* ================= typography + design calculators ================= */
function typeScale(body, tool) {
  const st = { base: 16, ratio: 1.25, unit: 'rem', steps: 6 };
  genTool(body, tool, {
    tip: fa('مقیاس تایپوگرافی مدولار به صورت CSS.',
      'Modular typographic scale as CSS.'),
    state: st,
    controls: `<h3>${fa('مقیاس', 'Scale')}</h3>
      ${range('base', fa('اندازه پایه', 'Base size'), 12, 24, st.base, 1, 'px')}
      ${selIn('ratio', fa('نسبت', 'Ratio'),
        [[1.125, '1.125 · Major second'], [1.2, '1.2 · Minor third'],
         [1.25, '1.25 · Major third'], [1.333, '1.333 · Perfect fourth'],
         [1.414, '1.414 · Augmented fourth'], [1.5, '1.5 · Perfect fifth'],
         [1.618, '1.618 · Golden']], st.ratio)}
      ${range('steps', fa('پله‌ها', 'Steps'), 3, 9, st.steps)}
      ${fld(fa('واحد', 'Unit'), seg('unit',
        [['rem', 'rem'], ['px', 'px'], ['em', 'em']], st.unit))}`,
    center: `<div data-view></div>`,
    update(s, refs) {
      const names = ['xs', 'sm', 'base', 'lg', 'xl', '2xl', '3xl', '4xl', '5xl', '6xl'];
      const rows = [];
      for (let i = -2; i < s.steps; i++) {
        const px = s.base * Math.pow(+s.ratio, i);
        const val = s.unit === 'px' ? r2(px) + 'px' : r2(px / 16) + s.unit;
        rows.push({ name: names[i + 2], px, val });
      }
      refs.view.innerHTML = rows.slice().reverse().map((r) =>
        `<div class="dd-spec" style="margin:6px 0;padding:10px 16px">
          <span class="jk-hint" dir="ltr">--text-${r.name} · ${r.val} · ${r2(r.px)}px</span>
          <div style="font-size:${clamp(r.px, 10, 72)}px;line-height:1.15;font-weight:750">
            ${fa('انجامینو، ابزار تو', 'Anjamino tools')}</div></div>`).join('');
      return { code: cssRule(':root', Object.fromEntries(
          rows.map((r) => ['--text-' + r.name, r.val]))),
        name: 'anjamino-type-scale.css',
        status: s.base + 'px × ' + s.ratio };
    },
  });
}
const FONT_STACKS = [
  ['Inter / Vazirmatn', "'Inter','Vazirmatn',system-ui,sans-serif"],
  ['Georgia serif', "Georgia,'Times New Roman',serif"],
  ['System sans', "system-ui,-apple-system,'Segoe UI',sans-serif"],
  ['Rounded', "'Comic Sans MS','Chalkboard SE',system-ui,sans-serif"],
  ['Mono', "ui-monospace,'SF Mono',Menlo,Consolas,monospace"],
  ['Display slab', "'Rockwell','Courier New',serif"],
  ['Humanist', "'Segoe UI','Helvetica Neue',Arial,sans-serif"],
  ['Classical', "'Palatino Linotype',Palatino,Georgia,serif"],
];
function fontPairing(body, tool) {
  const st = { head: 1, bodyF: 0, size: 44, bodySize: 17, weight: 800,
    spacing: -2, text: fa('طراحی خوب، دیده می‌شه', 'Good design gets noticed') };
  genTool(body, tool, {
    tip: fa('ترکیب فونت تیتر و متن رو زنده امتحان کن.',
      'Try heading and body font combinations.'),
    state: st,
    controls: `<h3>${fa('فونت‌ها', 'Fonts')}</h3>
      ${selIn('head', fa('فونت تیتر', 'Heading font'),
        FONT_STACKS.map(([n], i) => [i, n]), st.head)}
      ${selIn('bodyF', fa('فونت متن', 'Body font'),
        FONT_STACKS.map(([n], i) => [i, n]), st.bodyF)}
      ${textIn('text', fa('متن تیتر', 'Heading text'), st.text)}
      ${range('size', fa('اندازه تیتر', 'Heading size'), 24, 84, st.size, 1, 'px')}
      ${range('bodySize', fa('اندازه متن', 'Body size'), 13, 24, st.bodySize, 1, 'px')}
      ${range('weight', fa('وزن تیتر', 'Heading weight'), 400, 900, st.weight, 50)}
      ${range('spacing', fa('فاصله حروف ×۱۰۰', 'Letter spacing ×100'), -6, 12, st.spacing)}`,
    center: `<div data-view></div>`,
    update(s, refs) {
      const hf = FONT_STACKS[+s.head][1], bf = FONT_STACKS[+s.bodyF][1];
      refs.view.innerHTML = `<div class="dd-spec" style="padding:28px">
        <div style="font-family:${hf};font-size:${s.size}px;font-weight:${s.weight};
          letter-spacing:${s.spacing / 100}em;line-height:1.12">${esc(s.text)}</div>
        <p style="font-family:${bf};font-size:${s.bodySize}px;line-height:1.65;margin:16px 0 0">
          ${fa('این متن نمونه است تا ترکیب فونت تیتر و متن رو کنار هم ببینی. خوانایی، ریتم و حس کلی صفحه از همین انتخاب شروع می‌شه.',
            'This is sample body copy so you can judge the heading and body pairing together. Readability, rhythm and the overall feel start with this choice.')}</p>
        <p style="font-family:${bf};font-size:${s.bodySize - 2}px;opacity:.7;margin:10px 0 0">
          ABCDEFG abcdefg 0123456789 · ${fa('ابجد هوز حطی کلمن', 'The quick brown fox')}</p></div>
        <div class="dd-grid">${FONT_STACKS.map(([n, f], i) =>
          `<button class="dd-stat" data-btn="pair${i}" style="cursor:pointer;text-align:start">
            <b style="font-family:${f};font-size:17px">Ag ${fa('انجامینو', 'Anjamino')}</b>
            <span>${esc(n)}</span></button>`).join('')}</div>`;
      $$ (refs.view, '[data-btn]').forEach((b) => {
        b.onclick = () => {
          st.head = +b.dataset.btn.slice(4);
          const sel = $(body, '[data-k=head]'); if (sel) sel.value = st.head;
          refs.ui && update0();
        };
      });
      function update0() { /* re-run via a synthetic control event */
        const sel = $(body, '[data-k=head]');
        if (sel) sel.dispatchEvent(new Event('input'));
      }
      return { code: cssRule(':root', { '--font-heading': hf, '--font-body': bf })
          + '\n' + cssRule('h1, h2, h3', { 'font-family': 'var(--font-heading)',
            'font-weight': s.weight, 'letter-spacing': (s.spacing / 100) + 'em' })
          + '\n' + cssRule('body', { 'font-family': 'var(--font-body)',
            'font-size': s.bodySize + 'px', 'line-height': '1.65' }),
        name: 'anjamino-font-pairing.css',
        status: FONT_STACKS[+s.head][0] + ' + ' + FONT_STACKS[+s.bodyF][0] };
    },
  });
}
function fontInspector(body, tool) {
  const st = { size: 42, weight: 400, text: 'Anjamino انجامینو 123' };
  let family = null, fileName = '';
  genTool(body, tool, {
    tip: fa('فایل فونت محلی رو پیش‌نمایش کن و نمونه حروف رو ببین.',
      'Preview local font files and type specimens.'),
    state: st,
    controls: `<h3>${fa('فونت', 'Font')}</h3>
      <label class="jk-field"><span>${fa('فایل فونت (woff2/woff/ttf/otf)', 'Font file (woff2/woff/ttf/otf)')}</span>
        <input class="jk-input" type="file" accept=".woff2,.woff,.ttf,.otf,font/*" data-fontfile></label>
      ${textIn('text', fa('متن نمونه', 'Sample text'), st.text)}
      ${range('size', fa('اندازه', 'Size'), 18, 96, st.size, 1, 'px')}
      ${range('weight', fa('وزن', 'Weight'), 100, 900, st.weight, 50)}`,
    center: `<div data-view></div>`,
    update(s, refs) {
      const fam = family || "'Inter','Vazirmatn',system-ui,sans-serif";
      const weights = [100, 300, 400, 500, 700, 900];
      refs.view.innerHTML = `
        <div class="dd-spec"><div style="font-family:${fam};font-size:${s.size}px;
          font-weight:${s.weight};line-height:1.25">${esc(s.text)}</div></div>
        ${weights.map((w) => `<div class="dd-spec" style="margin:6px 0;padding:10px 16px">
          <span class="jk-hint" dir="ltr">${w}</span>
          <div style="font-family:${fam};font-size:26px;font-weight:${w}">
            ${esc(s.text)}</div></div>`).join('')}
        <div class="dd-spec"><b>${fa('حروف', 'Glyphs')}</b>
          <div style="font-family:${fam};font-size:24px;line-height:1.7;word-break:break-all" dir="ltr">
          ABCDEFGHIJKLMNOPQRSTUVWXYZ abcdefghijklmnopqrstuvwxyz 0123456789
          !@#$%^&amp;*()_+-=[]{};:'",.&lt;&gt;/?</div>
          <div style="font-family:${fam};font-size:24px;line-height:1.9">
          ابپتثجچحخدذرزژسشصضطظعغفقکگلمنوهی ۰۱۲۳۴۵۶۷۸۹</div></div>
        ${fileName ? `<p class="jk-hint">${esc(fileName)}</p>`
          : `<p class="jk-hint">${fa('فونت پیش‌فرض برنامه؛ فایل خودت رو انتخاب کن.',
              'App default font; choose your own file.')}</p>`}`;
      const fileIn = $(body, '[data-fontfile]');
      if (fileIn && !fileIn.dataset.bound) {
        fileIn.dataset.bound = '1';
        fileIn.addEventListener('change', async () => {
          const f = fileIn.files[0]; if (!f) return;
          try {
            const buf = await f.arrayBuffer();
            const name = 'AnjaminoPreview' + Date.now();
            const face = new FontFace(name, buf);
            await face.load();
            document.fonts.add(face);
            family = "'" + name + "'";
            fileName = f.name + ' · ' + bytes(f.size);
          } catch (e) {
            fileName = fa('فونت خوانده نشد: ', 'Could not load font: ') + f.name;
          }
          const sizeIn = $(body, '[data-k=size]');
          if (sizeIn) sizeIn.dispatchEvent(new Event('input'));
        });
      }
      return { code: cssRule('@font-face', {
          'font-family': "'MyFont'",
          src: "url('myfont.woff2') format('woff2')",
          'font-weight': '100 900', 'font-display': 'swap' })
          + '\n' + cssRule('body', { 'font-family': "'MyFont', system-ui, sans-serif" }),
        name: 'anjamino-font.css',
        status: fileName || fa('فونت پیش‌فرض', 'Default font') };
    },
  });
}
function spacingCalc(body, tool) {
  const st = { base: 4, steps: 10, root: 16, px: 24 };
  genTool(body, tool, {
    tip: fa('تبدیل px و rem و مقیاس فاصله به صورت توکن CSS.',
      'px ⇄ rem and spacing scales as CSS tokens.'),
    state: st,
    controls: `<h3>${fa('فاصله‌گذاری', 'Spacing')}</h3>
      ${range('base', fa('واحد پایه', 'Base unit'), 2, 12, st.base, 1, 'px')}
      ${range('steps', fa('پله‌ها', 'Steps'), 4, 14, st.steps)}
      ${range('root', fa('اندازه ریشه', 'Root size'), 10, 24, st.root, 1, 'px')}
      ${numIn('px', fa('تبدیل سریع: px', 'Quick convert: px'), st.px)}`,
    center: `<div data-view></div>`,
    update(s, refs) {
      const rows = Array.from({ length: s.steps }, (_, i) => {
        const px = s.base * (i + 1);
        return { n: i + 1, px, rem: r2(px / s.root) };
      });
      refs.view.innerHTML = statCards([
          [fmt(s.px, 0) + 'px', fa('ورودی', 'input')],
          [r2(s.px / s.root) + 'rem', 'rem'],
          [r2(s.px / s.root) + 'em', 'em (root)']])
        + rows.map((r) => `<div class="jk-card"><b dir="ltr">--space-${r.n}</b>
            <span dir="ltr">${r.px}px · ${r.rem}rem</span>
            <span style="height:14px;border-radius:4px;background:var(--accent,#3554f5);
              width:${Math.min(r.px * 2.2, 320)}px;margin-inline-start:auto"></span></div>`).join('');
      return { code: cssRule(':root', Object.fromEntries(
          rows.map((r) => ['--space-' + r.n, r.rem + 'rem']))),
        name: 'anjamino-spacing.css',
        status: s.px + 'px = ' + r2(s.px / s.root) + 'rem' };
    },
  });
}
function clampGen(body, tool, responsive) {
  const st = { min: 16, max: 40, minVw: 360, maxVw: 1280, root: 16, vw: 768 };
  genTool(body, tool, {
    tip: responsive
      ? fa('اندازه فونت متناسب با عرض صفحه، به صورت clamp().',
          'Font size that scales with the viewport, as clamp().')
      : fa('اندازه سیال بین دو عرض صفحه با clamp().',
          'Fluid sizes between two viewport widths with clamp().'),
    state: st,
    controls: `<h3>clamp()</h3>
      ${range('min', fa('حداقل اندازه', 'Min size'), 10, 64, st.min, 1, 'px')}
      ${range('max', fa('حداکثر اندازه', 'Max size'), 14, 120, st.max, 1, 'px')}
      ${range('minVw', fa('عرض صفحه حداقل', 'Min viewport'), 280, 900, st.minVw, 10, 'px')}
      ${range('maxVw', fa('عرض صفحه حداکثر', 'Max viewport'), 700, 2200, st.maxVw, 10, 'px')}
      ${range('root', fa('اندازه ریشه', 'Root size'), 10, 24, st.root, 1, 'px')}
      ${range('vw', fa('پیش‌نمایش در عرض', 'Preview viewport'), 280, 1920, st.vw, 10, 'px')}`,
    center: `<div data-view></div>`,
    update(s, refs) {
      const slope = (s.max - s.min) / Math.max(1, s.maxVw - s.minVw);
      const intercept = s.min - slope * s.minVw;
      const clampCss = `clamp(${r2(s.min / s.root)}rem, `
        + `${r2(intercept / s.root)}rem + ${r2(slope * 100)}vw, `
        + `${r2(s.max / s.root)}rem)`;
      const at = (vw) => clamp(s.min + slope * (vw - s.minVw),
        Math.min(s.min, s.max), Math.max(s.min, s.max));
      const pts = [320, 480, 768, 1024, 1440, 1920]
        .map((vw) => [vw + 'px', r2(at(vw)) + 'px']);
      refs.view.innerHTML = `<div class="dd-spec" style="text-align:center;padding:30px">
          <div style="font-size:${at(s.vw)}px;font-weight:850;line-height:1.15">
            ${fa('متن سیال', 'Fluid text')}</div>
          <p class="jk-hint">${fa('در عرض', 'At')} ${fmt(s.vw, 0)}px → ${fmt(at(s.vw), 1)}px</p></div>`
        + statCards([[fmt(at(s.minVw), 1) + 'px', fmt(s.minVw, 0) + 'px'],
            [fmt(at(s.vw), 1) + 'px', fmt(s.vw, 0) + 'px'],
            [fmt(at(s.maxVw), 1) + 'px', fmt(s.maxVw, 0) + 'px']])
        + tableHtml([fa('عرض صفحه', 'Viewport'), fa('اندازه', 'Size')], pts);
      return { code: cssRule(responsive ? 'h1' : '.fluid', {
          'font-size': clampCss }),
        name: 'anjamino-clamp.css', status: clampCss };
    },
  });
}
function pxRem(body, tool) {
  const st = { px: 24, root: 16, parent: 18 };
  genTool(body, tool, {
    tip: fa('پیکسل به rem و em و برعکس، برای هر اندازه ریشه.',
      'Pixels to rem and em (and back) for any root size.'),
    state: st,
    controls: `<h3>px ⇄ rem / em</h3>
      ${numIn('px', 'px', st.px)}
      ${range('root', fa('اندازه ریشه', 'Root size'), 8, 32, st.root, 1, 'px')}
      ${range('parent', fa('اندازه والد (em)', 'Parent size (em)'), 8, 40, st.parent, 1, 'px')}`,
    center: `<div data-view></div>`,
    update(s, refs) {
      const table = [8, 10, 12, 14, 16, 18, 20, 24, 28, 32, 40, 48, 64]
        .map((px) => [px + 'px', r2(px / s.root) + 'rem', r2(px / s.parent) + 'em']);
      refs.view.innerHTML = statCards([
          [fmt(s.px, 1) + 'px', 'px'],
          [r2(s.px / s.root) + 'rem', 'rem'],
          [r2(s.px / s.parent) + 'em', 'em'],
          [fmt(s.px * .75, 1) + 'pt', 'pt']])
        + `<div class="dd-spec"><div style="font-size:${clamp(s.px, 10, 72)}px;font-weight:800">
            ${fa('متن نمونه', 'Sample text')} ${fmt(s.px, 0)}px</div></div>`
        + tableHtml(['px', 'rem', 'em'], table);
      return { code: `/* ${s.px}px = ${r2(s.px / s.root)}rem = ${r2(s.px / s.parent)}em (root ${s.root}px) */\n`
          + cssRule('.text', { 'font-size': r2(s.px / s.root) + 'rem' }),
        name: 'anjamino-px-rem.css',
        status: s.px + 'px = ' + r2(s.px / s.root) + 'rem' };
    },
  });
}
function viewportCalc(body, tool) {
  const st = { w: 390, h: 844, val: 50, unit: 'vw' };
  genTool(body, tool, {
    tip: fa('واحدهای vw، vh، vmin و vmax به پیکسل.',
      'vw, vh, vmin and vmax to pixels.'),
    state: st,
    controls: `<h3>${fa('صفحه', 'Viewport')}</h3>
      ${numIn('w', fa('عرض صفحه', 'Viewport width'), st.w)}
      ${numIn('h', fa('ارتفاع صفحه', 'Viewport height'), st.h)}
      ${range('val', fa('مقدار', 'Value'), 1, 100, st.val)}
      ${fld(fa('واحد', 'Unit'), seg('unit',
        [['vw', 'vw'], ['vh', 'vh'], ['vmin', 'vmin'], ['vmax', 'vmax']], st.unit))}
      <div class="dd-row">
        <button class="jk-btn" data-btn="phone">${fa('گوشی', 'Phone')} 390×844</button>
        <button class="jk-btn" data-btn="desktop">${fa('دسکتاپ', 'Desktop')} 1440×900</button>
      </div>`,
    center: `<div data-view></div>`,
    onBtn(kind, refs, run) {
      if (kind === 'phone') { st.w = 390; st.h = 844; }
      if (kind === 'desktop') { st.w = 1440; st.h = 900; }
      ['w', 'h'].forEach((k) => {
        const el = $(body, `[data-k="${k}"]`); if (el) el.value = st[k];
      });
      run();
    },
    update(s, refs) {
      const px = { vw: s.w * s.val / 100, vh: s.h * s.val / 100,
        vmin: Math.min(s.w, s.h) * s.val / 100,
        vmax: Math.max(s.w, s.h) * s.val / 100 };
      const rows = [10, 25, 33.333, 50, 66.666, 75, 100].map((v) => [
        r2(v) + s.unit,
        r2((s.unit === 'vw' ? s.w : s.unit === 'vh' ? s.h
          : s.unit === 'vmin' ? Math.min(s.w, s.h) : Math.max(s.w, s.h)) * v / 100) + 'px']);
      refs.view.innerHTML = statCards([
          [r2(px.vw) + 'px', s.val + 'vw'], [r2(px.vh) + 'px', s.val + 'vh'],
          [r2(px.vmin) + 'px', s.val + 'vmin'], [r2(px.vmax) + 'px', s.val + 'vmax']])
        + `<div class="dd-stage dots" style="min-height:220px">
            <div style="width:${s.unit === 'vh' || s.unit === 'vmax' ? 60 : s.val}%;
              height:${s.unit === 'vw' || s.unit === 'vmin' ? 90 : s.val * 1.6}px;
              max-height:190px;background:var(--accent,#3554f5);border-radius:12px;
              display:flex;align-items:center;justify-content:center;color:#fff;
              font-weight:850" dir="ltr">${s.val}${s.unit} = ${r2(px[s.unit])}px</div></div>`
        + tableHtml([s.unit, 'px'], rows);
      return { code: cssRule('.box', { width: s.val + s.unit })
          + '\n/* ' + s.val + s.unit + ' = ' + r2(px[s.unit]) + 'px at '
          + s.w + '×' + s.h + ' */',
        name: 'anjamino-viewport.css',
        status: s.val + s.unit + ' = ' + r2(px[s.unit]) + 'px' };
    },
  });
}
function gridCalc(body, tool) {
  const st = { grid: 8, val: 37, cols: 12, gutter: 24, width: 1200 };
  genTool(body, tool, {
    tip: fa('اندازه‌ها رو به شبکه ۸ نقطه‌ای (یا هر شبکه‌ای) بچسبون.',
      'Snap sizes to an 8-point (or any) grid.'),
    state: st,
    controls: `<h3>${fa('شبکه', 'Grid')}</h3>
      ${fld(fa('واحد شبکه', 'Grid unit'), seg('grid',
        [[4, '4px'], [8, '8px'], [10, '10px']], st.grid))}
      ${numIn('val', fa('اندازه برای چسباندن', 'Size to snap'), st.val)}
      ${range('cols', fa('ستون‌ها', 'Columns'), 2, 16, st.cols)}
      ${range('gutter', fa('فاصله ستون‌ها', 'Gutter'), 0, 48, st.gutter, 2, 'px')}
      ${numIn('width', fa('عرض کانتینر', 'Container width'), st.width)}`,
    center: `<div data-view></div>`,
    update(s, refs) {
      const snapped = Math.round(s.val / s.grid) * s.grid;
      const colW = (s.width - s.gutter * (s.cols - 1)) / s.cols;
      const scale = Array.from({ length: 12 }, (_, i) => (i + 1) * s.grid);
      refs.view.innerHTML = statCards([
          [fmt(s.val, 0) + 'px', fa('ورودی', 'input')],
          [fmt(snapped, 0) + 'px', fa('چسبیده به شبکه', 'snapped')],
          [fmt(colW, 1) + 'px', fa('عرض ستون', 'column width')],
          [fmt(s.cols, 0), fa('ستون', 'columns')]])
        + `<div style="display:grid;grid-template-columns:repeat(${s.cols},1fr);
            gap:${Math.max(2, s.gutter / 3)}px;margin:12px 0">
            ${Array.from({ length: s.cols }, (_, i) =>
              `<div style="height:74px;border-radius:8px;background:${i % 2
                ? 'var(--cyan,#a8dde3)' : 'var(--blue,#a9b5ef)'};display:flex;
                align-items:center;justify-content:center;font-weight:800">${i + 1}</div>`).join('')}
          </div>`
        + `<div class="dd-row">${scale.map((v) =>
            `<span class="dd-chip" dir="ltr">${v}px</span>`).join('')}</div>`;
      return { code: cssRule(':root', {
            '--grid-unit': s.grid + 'px',
            ...Object.fromEntries(scale.map((v, i) => ['--space-' + (i + 1), v + 'px'])) })
          + '\n' + cssRule('.grid', { display: 'grid',
            'grid-template-columns': 'repeat(' + s.cols + ', 1fr)',
            gap: s.gutter + 'px', 'max-width': s.width + 'px' }),
        name: 'anjamino-grid.css',
        status: s.val + 'px → ' + snapped + 'px' };
    },
  });
}
function goldenRatio(body, tool) {
  const st = { val: 640, base: 16 };
  const PHI = 1.6180339887;
  genTool(body, tool, {
    tip: fa('یک اندازه رو با φ تقسیم کن و مقیاس طلایی بساز.',
      'Split a size by φ and build a golden type scale.'),
    state: st,
    controls: `<h3>φ = 1.618</h3>
      ${numIn('val', fa('اندازه کل', 'Total size'), st.val)}
      ${range('base', fa('فونت پایه', 'Base font'), 12, 24, st.base, 1, 'px')}`,
    center: `<div data-view></div>`,
    update(s, refs) {
      const a = s.val / PHI, b = s.val - a;
      const scale = [-2, -1, 0, 1, 2, 3].map((i) => ({
        i, px: s.base * Math.pow(PHI, i) }));
      refs.view.innerHTML = statCards([
          [fmt(s.val, 1), fa('کل', 'total')], [fmt(a, 1), fa('بخش بزرگ', 'major')],
          [fmt(b, 1), fa('بخش کوچک', 'minor')], ['1.618', 'φ']])
        + `<div style="display:flex;height:120px;border-radius:14px;overflow:hidden;
            border:1px solid var(--edge,#2a272321);margin:12px 0" dir="ltr">
            <div style="width:${a / s.val * 100}%;background:var(--yellow,#f6dc84);
              display:flex;align-items:center;justify-content:center;font-weight:850">
              ${r2(a)}</div>
            <div style="flex:1;background:var(--blue,#a9b5ef);display:flex;
              align-items:center;justify-content:center;font-weight:850">${r2(b)}</div>
          </div>`
        + scale.slice().reverse().map((r) =>
          `<div class="dd-spec" style="margin:6px 0;padding:8px 16px">
            <span class="jk-hint" dir="ltr">φ^${r.i} · ${r2(r.px)}px</span>
            <div style="font-size:${clamp(r.px, 10, 76)}px;font-weight:800;line-height:1.15">
              ${fa('نسبت طلایی', 'Golden ratio')}</div></div>`).join('');
      return { code: cssRule(':root', {
            '--golden-major': r2(a) + 'px', '--golden-minor': r2(b) + 'px',
            ...Object.fromEntries(scale.map((r) =>
              ['--text-phi-' + (r.i + 2), r2(r.px / 16) + 'rem'])) }),
        name: 'anjamino-golden.css',
        status: r2(a) + ' + ' + r2(b) + ' = ' + s.val };
    },
  });
}

/* ================= SVG family + icons ================= */
const ICONS = {
  heart: '<path d="M12 21s-7.5-4.6-10-9C.4 8.9 2.3 5 5.7 5c2 0 3.4 1.1 4.3 2.4h4C15 6.1 16.4 5 18.3 5c3.4 0 5.3 3.9 3.7 7-2.5 4.4-10 9-10 9z" transform="scale(.92) translate(1 0)"/>',
  star: '<path d="m12 3 2.7 5.6 6.1.8-4.5 4.2 1.1 6-5.4-3-5.4 3 1.1-6L3.2 9.4l6.1-.8z"/>',
  home: '<path d="M3 11 12 3l9 8"/><path d="M5 10v10h14V10"/><path d="M10 20v-6h4v6"/>',
  search: '<circle cx="11" cy="11" r="7"/><path d="m21 21-4.3-4.3"/>',
  user: '<circle cx="12" cy="8" r="4"/><path d="M4 21c0-4 3.6-6 8-6s8 2 8 6"/>',
  bell: '<path d="M6 16v-5a6 6 0 1 1 12 0v5l1.5 3h-15z"/><path d="M10 21a2.2 2.2 0 0 0 4 0"/>',
  calendar: '<rect x="3" y="5" width="18" height="16" rx="2"/><path d="M3 10h18M8 3v4M16 3v4"/>',
  clock: '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>',
  mail: '<rect x="3" y="5" width="18" height="14" rx="2"/><path d="m3 7 9 6 9-6"/>',
  phone: '<path d="M5 4h4l2 5-2.5 1.5a12 12 0 0 0 5 5L15 13l5 2v4a2 2 0 0 1-2 2A16 16 0 0 1 3 6a2 2 0 0 1 2-2z"/>',
  camera: '<path d="M4 8h3l2-3h6l2 3h3v11H4z"/><circle cx="12" cy="13" r="3.5"/>',
  download: '<path d="M12 3v12m0 0 4.5-4.5M12 15 7.5 10.5"/><path d="M4 20h16"/>',
  upload: '<path d="M12 15V3m0 0L7.5 7.5M12 3l4.5 4.5"/><path d="M4 20h16"/>',
  trash: '<path d="M4 7h16M9 7V4h6v3m-8 0 1 13h8l1-13"/>',
  edit: '<path d="M4 20h4L19.5 8.5a2.1 2.1 0 0 0-3-3L5 17z"/><path d="m13.5 6.5 3 3"/>',
  check: '<path d="m4 12.5 5 5L20 6.5"/>',
  x: '<path d="M6 6l12 12M18 6 6 18"/>',
  plus: '<path d="M12 5v14M5 12h14"/>',
  'arrow-right': '<path d="M4 12h15m0 0-6-6m6 6-6 6"/>',
  'chevron-down': '<path d="m5 9 7 7 7-7"/>',
  menu: '<path d="M4 7h16M4 12h16M4 17h16"/>',
  grid: '<rect x="4" y="4" width="7" height="7" rx="1"/><rect x="13" y="4" width="7" height="7" rx="1"/><rect x="4" y="13" width="7" height="7" rx="1"/><rect x="13" y="13" width="7" height="7" rx="1"/>',
  lock: '<rect x="5" y="11" width="14" height="9" rx="2"/><path d="M8 11V8a4 4 0 0 1 8 0v3"/>',
  eye: '<path d="M2 12s3.5-6 10-6 10 6 10 6-3.5 6-10 6-10-6-10-6z"/><circle cx="12" cy="12" r="3"/>',
  share: '<circle cx="6" cy="12" r="2.5"/><circle cx="18" cy="6" r="2.5"/><circle cx="18" cy="18" r="2.5"/><path d="m8.2 10.8 7.6-3.6M8.2 13.2l7.6 3.6"/>',
  bookmark: '<path d="M7 4h10v16l-5-4-5 4z"/>',
  folder: '<path d="M3 7a2 2 0 0 1 2-2h4l2 2h8a2 2 0 0 1 2 2v9a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/>',
  file: '<path d="M6 3h8l4 4v14H6z"/><path d="M14 3v4h4"/>',
  image: '<rect x="3" y="5" width="18" height="14" rx="2"/><circle cx="9" cy="10" r="1.8"/><path d="m4 18 5.5-5.5 3 3L17 11l3 3"/>',
  music: '<path d="M9 18V6l10-2v11"/><circle cx="6.5" cy="18" r="2.5"/><circle cx="16.5" cy="15" r="2.5"/>',
  play: '<path d="M7 5l12 7-12 7z"/>',
  sun: '<circle cx="12" cy="12" r="4"/><path d="M12 2v2m0 16v2M2 12h2m16 0h2M4.9 4.9l1.4 1.4m11.4 11.4 1.4 1.4m0-14.2-1.4 1.4M6.3 17.7l-1.4 1.4"/>',
  moon: '<path d="M20 14.5A8.5 8.5 0 1 1 9.5 4a7 7 0 0 0 10.5 10.5z"/>',
  zap: '<path d="M13 2 4.5 13.5H11L9.5 22 19 10h-6.5z"/>',
  shield: '<path d="M12 3 5 5.5v6c0 4.5 3 7.7 7 9.5 4-1.8 7-5 7-9.5v-6z"/><path d="m9 12 2 2 4-4"/>',
  globe: '<circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3c2.5 2.6 3.8 5.7 3.8 9S14.5 18.4 12 21c-2.5-2.6-3.8-5.7-3.8-9S9.5 5.6 12 3z"/>',
  'map-pin': '<path d="M12 21s-6.5-5.4-6.5-10.5a6.5 6.5 0 0 1 13 0C18.5 15.6 12 21 12 21z"/><circle cx="12" cy="10.5" r="2.3"/>',
  cart: '<circle cx="9.5" cy="20" r="1.4"/><circle cx="17.5" cy="20" r="1.4"/><path d="M3 4h2.5l2.4 11h10.4l2-8H6"/>',
  settings: '<circle cx="12" cy="12" r="3.2"/><path d="M12 3v3m0 12v3M3 12h3m12 0h3M5.6 5.6l2.1 2.1m8.6 8.6 2.1 2.1m0-12.8-2.1 2.1M7.7 16.3l-2.1 2.1"/>',
};
const iconSvg = (name, size, color, width) =>
  `<svg xmlns="http://www.w3.org/2000/svg" width="${size || 24}" height="${size || 24}" viewBox="0 0 24 24" fill="none" stroke="${color || 'currentColor'}" stroke-width="${width || 2}" stroke-linecap="round" stroke-linejoin="round">${ICONS[name] || ''}</svg>`;
const SAMPLE_SVG = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 240 160" width="240" height="160">
  <!-- sample artwork -->
  <defs><linearGradient id="g" x1="0" y1="0" x2="1" y2="1">
    <stop offset="0" stop-color="#3554f5"/><stop offset="1" stop-color="#ec4899"/>
  </linearGradient></defs>
  <rect x="10" y="10" width="220" height="140" rx="24" fill="url(#g)"/>
  <circle cx="78" cy="66" r="30" fill="#f6dc84"/>
  <path d="M20 140 L90 84 L140 118 L180 88 L222 140 Z" fill="#ffffff" opacity="0.85"/>
  <text x="120" y="42" text-anchor="middle" font-family="sans-serif" font-size="19" font-weight="700" fill="#ffffff">Anjamino</text>
</svg>`;
function sanitizeSvg(svg) {
  return String(svg || '')
    .replace(/<script[\s\S]*?<\/script\s*>/gi, '')
    .replace(/<foreignObject[\s\S]*?<\/foreignObject\s*>/gi, '')
    .replace(/\son\w+\s*=\s*(?:"[^"]*"|'[^']*')/gi, '')
    .replace(/(href|xlink:href)\s*=\s*(["'])\s*javascript:[^"']*\2/gi, '$1="#"');
}
function svgInfo(svg) {
  const s = String(svg || '');
  const tags = {};
  let m; const re = /<([A-Za-z][\w:.-]*)\b/g;
  while ((m = re.exec(s))) tags[m[1]] = (tags[m[1]] || 0) + 1;
  const vb = s.match(/viewBox\s*=\s*"([^"]+)"/);
  const w = s.match(/<svg[^>]*\swidth\s*=\s*"([\d.]+)/);
  const h = s.match(/<svg[^>]*\sheight\s*=\s*"([\d.]+)/);
  const colors = [...new Set((s.match(/#[0-9a-fA-F]{3,8}\b/g) || [])
    .map((c) => c.toLowerCase()))];
  const issues = [];
  if (/<script/i.test(s)) issues.push(fa('تگ script دارد', 'Contains <script>'));
  if (/\son\w+\s*=/i.test(s)) issues.push(fa('هندلر رویداد دارد', 'Has event handlers'));
  if (/javascript:/i.test(s)) issues.push('javascript: URL');
  if (/<foreignObject/i.test(s)) issues.push('foreignObject');
  if (/(href|xlink:href)\s*=\s*["']https?:/i.test(s))
    issues.push(fa('ارجاع خارجی دارد', 'External references'));
  if (!vb) issues.push(fa('viewBox ندارد', 'No viewBox'));
  return { tags, viewBox: vb ? vb[1] : null,
    width: w ? +w[1] : null, height: h ? +h[1] : null, colors, issues,
    elements: Object.values(tags).reduce((a, b) => a + b, 0) };
}
function optimizeSvg(svg, precision) {
  let s = sanitizeSvg(svg);
  s = s.replace(/<!--[\s\S]*?-->/g, '')
    .replace(/<\?xml[\s\S]*?\?>/g, '')
    .replace(/<!DOCTYPE[^>]*>/gi, '')
    .replace(/<metadata[\s\S]*?<\/metadata\s*>/gi, '')
    .replace(/<(sodipodi|inkscape):[^>]*>/gi, '')
    .replace(/\s(inkscape|sodipodi|xmlns:(inkscape|sodipodi|dc|cc|rdf))(:[\w-]+)?\s*=\s*(?:"[^"]*"|'[^']*')/gi, '')
    .replace(/\s(id|class)\s*=\s*"(?:path|rect|circle|g|layer)[\w-]*"/gi, (m0, attr) =>
      attr === 'id' && s.includes('url(#') ? m0 : '');
  s = s.replace(/-?\d+\.\d+/g, (n) => {
    const v = (+n).toFixed(precision);
    return String(parseFloat(v));
  });
  s = s.replace(/#([0-9a-fA-F])\1([0-9a-fA-F])\2([0-9a-fA-F])\3\b/g, '#$1$2$3')
    .replace(/\s+/g, ' ').replace(/> </g, '><').trim();
  return s;
}
function svgTool(body, tool, mode) {
  const st = { zoom: 100, bg: 'checker', precision: 2, width: 960, height: 640,
    lock: true, pngBg: '#ffffff', transparent: false, icon: 'heart',
    iconSize: 96, iconColor: '#3554f5', iconWidth: 2 };
  const tips = {
    'svg-tools': ['SVG رو امن پیش‌نمایش کن؛ یا از کتابخانه آیکن بردار.',
      'Preview and inspect SVG safely, or pick from the icon library.'],
    'svg-optimizer': ['SVG رو فشرده کن و متادیتای ویرایشگر رو حذف کن.',
      'Minify SVG and strip editor metadata.'],
    'svg-to-png': ['SVG رو در هر اندازه‌ای به PNG تبدیل کن.',
      'Rasterize SVG at any size.'],
    'svg-inspector': ['viewBox، ابعاد، المان‌ها و گزارش امنیت.',
      'viewBox, dimensions, elements and safety report.'],
  };
  let controls = '';
  if (mode === 'svg-tools')
    controls = `<h3>${fa('پیش‌نمایش', 'Preview')}</h3>
      ${range('zoom', fa('بزرگ‌نمایی', 'Zoom'), 25, 300, st.zoom, 5, '%')}
      ${fld(fa('پس‌زمینه', 'Background'), seg('bg',
        [['checker', fa('شطرنجی', 'Checker')], ['white', fa('سفید', 'White')],
         ['dark', fa('تیره', 'Dark')]], st.bg))}
      ${range('iconSize', fa('اندازه آیکن', 'Icon size'), 24, 192, st.iconSize, 4, 'px')}
      ${colorIn('iconColor', fa('رنگ آیکن', 'Icon color'), st.iconColor)}
      ${range('iconWidth', fa('ضخامت خط آیکن', 'Icon stroke'), 1, 4, st.iconWidth, .25)}`;
  else if (mode === 'svg-optimizer')
    controls = `<h3>${fa('بهینه‌سازی', 'Optimize')}</h3>
      ${range('precision', fa('دقت اعشار', 'Number precision'), 0, 4, st.precision)}`;
  else if (mode === 'svg-to-png')
    controls = `<h3>PNG</h3>
      ${numIn('width', fa('عرض', 'Width'), st.width)}
      ${numIn('height', fa('ارتفاع', 'Height'), st.height)}
      ${checkIn('lock', fa('حفظ نسبت ابعاد', 'Lock aspect ratio'), st.lock)}
      ${checkIn('transparent', fa('پس‌زمینه شفاف', 'Transparent background'), st.transparent)}
      ${colorIn('pngBg', fa('رنگ پس‌زمینه', 'Background color'), st.pngBg)}
      <div class="dd-row">${[512, 1024, 2048].map((n) =>
        `<button class="jk-btn" data-btn="size${n}">${n}px</button>`).join('')}</div>
      <button class="jk-btn primary block" data-btn="png">⬇ ${fa('دانلود PNG', 'Download PNG')}</button>`;
  else controls = `<h3>${fa('بازرسی', 'Inspection')}</h3>
      <p class="jk-hint">${fa('ساختار، رنگ‌ها و خطرهای امنیتی SVG رو بررسی کن.',
        'Structure, colors and safety risks of the SVG.')}</p>`;
  const ui = shell(body, tool, fa('طراحی', 'Design'),
    fa(tips[mode][0], tips[mode][1]), '',
    controls + outBlock('SVG'),
    `<div class="jk-toolbar">
       <button class="jk-btn" data-btn="sample">${fa('نمونه', 'Sample')}</button>
       <span class="jk-hint" data-info></span></div>
     <div data-dropzone>${dropHtml('.svg,image/svg+xml',
       fa('فایل SVG رو بنداز', 'Drop an SVG file'))}</div>
     <textarea class="jk-area mono" data-in rows="8" dir="ltr" spellcheck="false"
       placeholder="<svg …>"></textarea>
     <div data-view style="margin-top:12px"></div>`);
  const inp = $(body, '[data-in]'), view = $(body, '[data-view]');
  let out = { text: '', name: 'anjamino.svg', type: 'image/svg+xml' };
  function currentSvg() {
    if (mode === 'svg-tools' && st.icon && inp.dataset.fromIcon === '1')
      return iconSvg(st.icon, st.iconSize, st.iconColor, st.iconWidth);
    return inp.value;
  }
  function update() {
    const raw = currentSvg();
    const clean = sanitizeSvg(raw);
    const info = svgInfo(raw);
    const infoEl = $(body, '[data-info]');
    if (infoEl) infoEl.textContent = bytes(new Blob([raw]).size) + ' · '
      + fmt(info.elements, 0) + ' ' + fa('المان', 'elements')
      + (info.viewBox ? ' · viewBox ' + info.viewBox : '');
    const stageBg = st.bg === 'white' ? 'background:#fff'
      : st.bg === 'dark' ? 'background:#1e1d1b' : '';
    const preview = `<div class="dd-stage ${st.bg === 'checker' ? 'checker' : ''}"
        style="min-height:300px;${stageBg}">
        <div style="width:${st.zoom}%;max-width:${st.zoom * 6}px;line-height:0"
          dir="ltr">${clean}</div></div>`;
    if (mode === 'svg-tools') {
      view.innerHTML = preview
        + `<h3>${fa('کتابخانه آیکن', 'Icon library')}</h3>
           <div class="dd-icons">${Object.keys(ICONS).map((n) =>
             `<button class="dd-icon" data-icon="${n}" style="color:${st.iconColor}">
               ${iconSvg(n, 26, st.iconColor, st.iconWidth)}<span dir="ltr">${n}</span></button>`).join('')}</div>`;
      $$ (view, '[data-icon]').forEach((b) => {
        b.onclick = () => {
          st.icon = b.dataset.icon;
          inp.dataset.fromIcon = '1';
          inp.value = iconSvg(st.icon, st.iconSize, st.iconColor, st.iconWidth);
          update();
        };
      });
      out = { text: clean, name: (st.icon || 'anjamino') + '.svg', type: 'image/svg+xml' };
      ui.status(info.viewBox ? 'viewBox ' + info.viewBox
        : fmt(info.elements, 0) + ' ' + fa('المان', 'elements'));
    } else if (mode === 'svg-optimizer') {
      const opt = optimizeSvg(raw, st.precision);
      const before = new Blob([raw]).size, after = new Blob([opt]).size;
      view.innerHTML = statCards([
          [bytes(before), fa('قبل', 'before')], [bytes(after), fa('بعد', 'after')],
          [fmt(before ? (1 - after / before) * 100 : 0, 1) + '٪', fa('کاهش', 'saved')]])
        + preview;
      out = { text: opt, name: 'anjamino-optimized.svg', type: 'image/svg+xml' };
      ui.status(bytes(before) + ' → ' + bytes(after));
    } else if (mode === 'svg-to-png') {
      view.innerHTML = preview + statCards([
        [fmt(st.width, 0) + '×' + fmt(st.height, 0), 'PNG'],
        [info.viewBox || '—', 'viewBox'],
        [st.transparent ? fa('شفاف', 'transparent') : st.pngBg, fa('پس‌زمینه', 'background')]]);
      out = { text: clean, name: 'anjamino.svg', type: 'image/svg+xml' };
      ui.status('PNG ' + st.width + '×' + st.height);
    } else {
      view.innerHTML = preview + statCards([
          [info.viewBox || '—', 'viewBox'],
          [(info.width || '—') + '×' + (info.height || '—'), fa('ابعاد', 'dimensions')],
          [fmt(info.elements, 0), fa('المان', 'elements')],
          [bytes(new Blob([raw]).size), fa('اندازه', 'size')]])
        + `<h3>${fa('المان‌ها', 'Elements')}</h3><div class="dd-row">${
            Object.entries(info.tags).sort((a, b) => b[1] - a[1])
              .map(([t, n]) => `<span class="dd-chip" dir="ltr">&lt;${esc(t)}&gt; ×${n}</span>`).join('')}</div>`
        + `<h3>${fa('رنگ‌ها', 'Colors')}</h3><div class="dd-sw">${
            info.colors.slice(0, 18).map((c) => swatchHtml(normHex(c) || c)).join('')
            || '<p class="jk-hint">—</p>'}</div>`
        + `<h3>${fa('امنیت', 'Safety')}</h3>`
        + (info.issues.length
          ? info.issues.map((x) => `<div class="jk-card"><span class="dd-bad">✕</span> ${esc(x)}</div>`).join('')
          : `<div class="jk-card"><span class="dd-ok">✓</span> ${fa('مورد خطرناکی پیدا نشد.',
              'No safety issues found.')}</div>`);
      bindCopyChips(view);
      out = { text: JSON.stringify({ viewBox: info.viewBox, width: info.width,
          height: info.height, elements: info.tags, colors: info.colors,
          issues: info.issues }, null, 2),
        name: 'anjamino-svg-report.json', type: 'application/json' };
      ui.status(info.issues.length
        ? fmt(info.issues.length, 0) + ' ' + fa('هشدار', 'warnings')
        : '✓ ' + fa('امن', 'Safe'));
    }
    setCode(body, out.text.length > 5000 ? out.text.slice(0, 5000) + '\n…' : out.text);
  }
  inp.value = SAMPLE_SVG;
  inp.addEventListener('input', () => { inp.dataset.fromIcon = ''; update(); });
  bindControls(body, st, (k) => {
    if (mode === 'svg-to-png' && st.lock && (k === 'width' || k === 'height')) {
      const info = svgInfo(inp.value);
      let ratio = 1.5;
      if (info.viewBox) {
        const p = info.viewBox.split(/[\s,]+/).map(Number);
        if (p[2] && p[3]) ratio = p[2] / p[3];
      } else if (info.width && info.height) ratio = info.width / info.height;
      if (k === 'width') st.height = Math.round(st.width / ratio);
      else st.width = Math.round(st.height * ratio);
      ['width', 'height'].forEach((key) => {
        const el = $(body, `[data-k="${key}"]`); if (el) el.value = st[key];
      });
    }
    if (inp.dataset.fromIcon === '1')
      inp.value = iconSvg(st.icon, st.iconSize, st.iconColor, st.iconWidth);
    update();
  });
  $$ (body, '[data-btn]').forEach((b) => {
    b.onclick = () => {
      const kind = b.dataset.btn;
      if (kind === 'sample') {
        inp.dataset.fromIcon = ''; inp.value = SAMPLE_SVG; update();
      } else if (kind.startsWith('size')) {
        const info = svgInfo(inp.value);
        let ratio = 1.5;
        if (info.viewBox) {
          const p = info.viewBox.split(/[\s,]+/).map(Number);
          if (p[2] && p[3]) ratio = p[2] / p[3];
        }
        st.width = +kind.slice(4);
        st.height = Math.round(st.width / ratio);
        ['width', 'height'].forEach((key) => {
          const el = $(body, `[data-k="${key}"]`); if (el) el.value = st[key];
        });
        update();
      } else if (kind === 'png') {
        svgToPng(sanitizeSvg(inp.value), st.width, st.height,
          st.transparent ? 'transparent' : st.pngBg,
          (blob) => { if (blob) dl(blob, 'anjamino.png'); });
      }
    };
  });
  bindDrop(body, (fs) => fs[0].text().then((tx) => {
    inp.dataset.fromIcon = ''; inp.value = tx; update();
  }));
  bindOut(body, ui, () => out);
  update();
}

/* ================= patterns / backgrounds / mesh / noise ================= */
function patternCss(type, fg, bg, size, thick) {
  const s = size, t = thick;
  switch (type) {
    case 'dots':
      return `radial-gradient(circle, ${fg} ${t}px, transparent ${t + .5}px)`;
    case 'grid':
      return `linear-gradient(${fg} ${t}px, transparent ${t}px), `
        + `linear-gradient(90deg, ${fg} ${t}px, transparent ${t}px)`;
    case 'stripes':
      return `repeating-linear-gradient(45deg, ${fg} 0 ${t}px, transparent ${t}px ${s}px)`;
    case 'checker':
      return `conic-gradient(${fg} 25%, transparent 0 50%, ${fg} 0 75%, transparent 0)`;
    case 'cross': {
      const svg = `<svg xmlns='http://www.w3.org/2000/svg' width='${s}' height='${s}'>`
        + `<path d='M${s / 2} 0v${s}M0 ${s / 2}h${s}' stroke='${fg}' stroke-width='${t}'/></svg>`;
      return `url("data:image/svg+xml,${encodeURIComponent(svg)}")`;
    }
    case 'waves': {
      const svg = `<svg xmlns='http://www.w3.org/2000/svg' width='${s}' height='${s / 2}'>`
        + `<path d='M0 ${s / 4} Q ${s / 4} 0 ${s / 2} ${s / 4} T ${s} ${s / 4}' `
        + `fill='none' stroke='${fg}' stroke-width='${t}'/></svg>`;
      return `url("data:image/svg+xml,${encodeURIComponent(svg)}")`;
    }
    case 'zigzag': {
      const svg = `<svg xmlns='http://www.w3.org/2000/svg' width='${s}' height='${s / 2}'>`
        + `<path d='M0 ${s / 2} L${s / 4} 0 L${s / 2} ${s / 2} L${3 * s / 4} 0 L${s} ${s / 2}' `
        + `fill='none' stroke='${fg}' stroke-width='${t}'/></svg>`;
      return `url("data:image/svg+xml,${encodeURIComponent(svg)}")`;
    }
    case 'triangles': {
      const svg = `<svg xmlns='http://www.w3.org/2000/svg' width='${s}' height='${s}'>`
        + `<path d='M${s / 2} 0 L${s} ${s} L0 ${s} Z' fill='${fg}' fill-opacity='.55'/></svg>`;
      return `url("data:image/svg+xml,${encodeURIComponent(svg)}")`;
    }
    default: return 'none';
  }
}
function patternGen(body, tool, cssOnly) {
  const st = { type: 'dots', fg: '#3554f5', bg: '#f7f5f0', size: 28, thick: 3 };
  genTool(body, tool, {
    tip: cssOnly
      ? fa('پترن‌هایی که به صورت CSS خالص کپی می‌شن.',
          'Patterns you can copy as pure CSS backgrounds.')
      : fa('نقطه، شبکه، راه‌راه، موج، شطرنجی و پترن هندسی.',
          'Dots, grids, stripes, waves, checks and geometric patterns.'),
    state: st,
    controls: `<h3>${fa('پترن', 'Pattern')}</h3>
      ${selIn('type', fa('نوع', 'Type'),
        [['dots', fa('نقطه‌ای', 'Dots')], ['grid', fa('شبکه', 'Grid')],
         ['stripes', fa('راه‌راه', 'Stripes')], ['checker', fa('شطرنجی', 'Checker')],
         ['waves', fa('موج', 'Waves')], ['zigzag', fa('زیگزاگ', 'Zigzag')],
         ['triangles', fa('مثلث', 'Triangles')], ['cross', fa('ضربدری', 'Cross')]], st.type)}
      ${colorIn('fg', fa('رنگ پترن', 'Pattern color'), st.fg)}
      ${colorIn('bg', fa('رنگ پس‌زمینه', 'Background'), st.bg)}
      ${range('size', fa('اندازه تکرار', 'Tile size'), 8, 90, st.size, 1, 'px')}
      ${range('thick', fa('ضخامت', 'Thickness'), 1, 14, st.thick, 1, 'px')}
      ${cssOnly ? '' : `<button class="jk-btn block" data-btn="png">⬇ PNG 1200×800</button>`}`,
    center: `<div class="dd-stage" data-prev style="min-height:380px"></div>
      <div data-view style="margin-top:12px"></div>`,
    onBtn(kind, refs) {
      if (kind !== 'png') return;
      const cv = document.createElement('canvas');
      cv.width = 1200; cv.height = 800;
      const g = cv.getContext('2d');
      g.fillStyle = st.bg; g.fillRect(0, 0, 1200, 800);
      const img = new Image();
      const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="1200" height="800">`
        + `<defs><pattern id="p" width="${st.size}" height="${st.size}" patternUnits="userSpaceOnUse">`
        + (st.type === 'dots'
          ? `<circle cx="${st.size / 2}" cy="${st.size / 2}" r="${st.thick}" fill="${st.fg}"/>`
          : st.type === 'checker'
          ? `<rect width="${st.size / 2}" height="${st.size / 2}" fill="${st.fg}"/><rect x="${st.size / 2}" y="${st.size / 2}" width="${st.size / 2}" height="${st.size / 2}" fill="${st.fg}"/>`
          : st.type === 'stripes'
          ? `<rect width="${st.thick}" height="${st.size}" fill="${st.fg}" transform="rotate(45 ${st.size / 2} ${st.size / 2})"/>`
          : `<path d="M${st.size} 0H0V${st.size}" fill="none" stroke="${st.fg}" stroke-width="${st.thick}"/>`)
        + `</pattern></defs><rect width="1200" height="800" fill="url(#p)"/></svg>`;
      img.onload = () => {
        g.drawImage(img, 0, 0);
        cv.toBlob((b) => b && dl(b, 'anjamino-pattern.png'), 'image/png');
      };
      img.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg);
    },
    update(s, refs) {
      const img = patternCss(s.type, s.fg, s.bg, s.size, s.thick);
      const bgSize = s.type === 'checker' ? `${s.size * 2}px ${s.size * 2}px`
        : s.type === 'waves' || s.type === 'zigzag'
        ? `${s.size}px ${s.size / 2}px` : `${s.size}px ${s.size}px`;
      refs.prev.style.backgroundColor = s.bg;
      refs.prev.style.backgroundImage = img;
      refs.prev.style.backgroundSize = bgSize;
      refs.prev.innerHTML = `<div style="background:var(--surface,#fdfcf9);
        border:1px solid var(--edge,#2a272321);border-radius:14px;padding:16px 22px;
        font-weight:850">${fa('پیش‌نمایش پترن', 'Pattern preview')}</div>`;
      return { code: cssRule('.pattern', { 'background-color': s.bg,
          'background-image': img, 'background-size': bgSize }),
        name: 'anjamino-pattern.css', status: s.type + ' · ' + s.size + 'px' };
    },
  });
}
function meshGradient(body, tool) {
  const st = { c1: '#3554f5', c2: '#ec4899', c3: '#f59e0b', c4: '#12b886',
    base: '#fdfcf9', spread: 62 };
  const meshCss = (s) => [
    `radial-gradient(at 18% 22%, ${s.c1} 0, transparent ${s.spread}%)`,
    `radial-gradient(at 82% 16%, ${s.c2} 0, transparent ${s.spread}%)`,
    `radial-gradient(at 78% 84%, ${s.c3} 0, transparent ${s.spread}%)`,
    `radial-gradient(at 16% 86%, ${s.c4} 0, transparent ${s.spread}%)`,
  ].join(', ');
  genTool(body, tool, {
    tip: fa('گرادیان نرم چندرنگ و درهم‌تنیده.',
      'Soft, blended multi-color gradients.'),
    state: st,
    controls: `<h3>${fa('رنگ‌ها', 'Colors')}</h3>
      ${['c1', 'c2', 'c3', 'c4'].map((k, i) =>
        colorIn(k, fa('رنگ', 'Color') + ' ' + (i + 1), st[k])).join('')}
      ${colorIn('base', fa('رنگ پایه', 'Base color'), st.base)}
      ${range('spread', fa('گسترش لکه‌ها', 'Blob spread'), 30, 95, st.spread, 1, '%')}
      <button class="jk-btn block" data-btn="random">🎲 ${fa('رنگ‌های تصادفی', 'Random colors')}</button>
      <button class="jk-btn block" data-btn="png">⬇ PNG 1920×1080</button>`,
    center: `<div class="jk-grad" data-prev style="height:400px"></div>
      <div data-view style="margin-top:12px"></div>`,
    onBtn(kind, refs, run) {
      if (kind === 'random') {
        const h0 = Math.random() * 360;
        ['c1', 'c2', 'c3', 'c4'].forEach((k, i) => {
          st[k] = hslHex(h0 + i * 70 + Math.random() * 40, 72, 58);
          const c = $(body, `[data-k="${k}"]`); if (c) c.value = st[k];
          const hx = $(body, `[data-khex="${k}"]`); if (hx) hx.value = st[k];
        });
        run();
      } else if (kind === 'png') {
        const cv = document.createElement('canvas');
        cv.width = 1920; cv.height = 1080;
        const g = cv.getContext('2d');
        g.fillStyle = st.base; g.fillRect(0, 0, 1920, 1080);
        [[.18, .22, st.c1], [.82, .16, st.c2], [.78, .84, st.c3], [.16, .86, st.c4]]
          .forEach(([x, y, c]) => {
            const { r, g: gg, b } = hexRgb(c);
            const rad = 1920 * st.spread / 100;
            const gr = g.createRadialGradient(x * 1920, y * 1080, 0, x * 1920, y * 1080, rad);
            gr.addColorStop(0, `rgba(${r},${gg},${b},1)`);
            gr.addColorStop(1, `rgba(${r},${gg},${b},0)`);
            g.fillStyle = gr; g.fillRect(0, 0, 1920, 1080);
          });
        cv.toBlob((b) => b && dl(b, 'anjamino-mesh.png'), 'image/png');
      }
    },
    update(s, refs) {
      const css = meshCss(s);
      refs.prev.style.backgroundColor = s.base;
      refs.prev.style.backgroundImage = css;
      return { code: cssRule('.mesh', { 'background-color': s.base,
          'background-image': css }),
        name: 'anjamino-mesh.css', status: 'mesh · ' + s.spread + '%' };
    },
  });
}
function backgroundGen(body, tool) {
  const st = { style: 'mesh', c1: '#3554f5', c2: '#ec4899', c3: '#f59e0b',
    size: '1920x1080', grain: 18 };
  genTool(body, tool, {
    tip: fa('والپیپر: مش، گرادیان، نویز و پترن در هر اندازه.',
      'Wallpapers: mesh, gradients, noise and patterns at any size.'),
    state: st,
    controls: `<h3>${fa('پس‌زمینه', 'Background')}</h3>
      ${fld(fa('سبک', 'Style'), seg('style',
        [['mesh', fa('مش', 'Mesh')], ['gradient', fa('گرادیان', 'Gradient')],
         ['pattern', fa('پترن', 'Pattern')], ['noise', fa('نویز', 'Noise')]], st.style))}
      ${['c1', 'c2', 'c3'].map((k, i) =>
        colorIn(k, fa('رنگ', 'Color') + ' ' + (i + 1), st[k])).join('')}
      ${selIn('size', fa('اندازه خروجی', 'Export size'),
        [['1920x1080', '1920×1080'], ['1080x1920', '1080×1920 ' + fa('موبایل', 'phone')],
         ['2560x1440', '2560×1440'], ['1200x630', '1200×630 OG'],
         ['1080x1080', '1080×1080']], st.size)}
      ${range('grain', fa('دانه نویز', 'Grain'), 0, 60, st.grain, 1, '%')}
      <button class="jk-btn primary block" data-btn="png">⬇ ${fa('دانلود PNG', 'Download PNG')}</button>`,
    center: `<canvas class="dd-canvas" data-cv width="960" height="540"
        style="width:100%"></canvas><div data-view style="margin-top:12px"></div>`,
    onBtn(kind) {
      if (kind !== 'png') return;
      const [w, h] = st.size.split('x').map(Number);
      const cv = document.createElement('canvas');
      cv.width = w; cv.height = h;
      drawBg(cv.getContext('2d'), w, h, st);
      cv.toBlob((b) => b && dl(b, 'anjamino-background-' + st.size + '.png'), 'image/png');
    },
    update(s, refs) {
      const cv = $(body, '[data-cv]');
      const [w, h] = s.size.split('x').map(Number);
      const scale = Math.min(1, 960 / w);
      cv.width = Math.round(w * scale); cv.height = Math.round(h * scale);
      drawBg(cv.getContext('2d'), cv.width, cv.height, s);
      refs.view.innerHTML = statCards([[s.size.replace('x', '×'), fa('اندازه', 'size')],
        [s.style, fa('سبک', 'style')], [fmt(s.grain, 0) + '٪', fa('دانه', 'grain')]]);
      const css = s.style === 'gradient'
        ? cssRule('.bg', { background: `linear-gradient(135deg, ${s.c1}, ${s.c2}, ${s.c3})` })
        : cssRule('.bg', { 'background-color': s.c3,
            'background-image': [
              `radial-gradient(at 18% 22%, ${s.c1} 0, transparent 62%)`,
              `radial-gradient(at 82% 16%, ${s.c2} 0, transparent 62%)`,
              `radial-gradient(at 78% 84%, ${s.c3} 0, transparent 62%)`].join(', ') });
      return { code: css, name: 'anjamino-background.css',
        status: s.style + ' · ' + s.size };
    },
  });
  function drawBg(g, w, h, s) {
    if (s.style === 'gradient') {
      const gr = g.createLinearGradient(0, 0, w, h);
      gr.addColorStop(0, s.c1); gr.addColorStop(.55, s.c2); gr.addColorStop(1, s.c3);
      g.fillStyle = gr; g.fillRect(0, 0, w, h);
    } else if (s.style === 'pattern') {
      g.fillStyle = s.c3; g.fillRect(0, 0, w, h);
      g.fillStyle = s.c1;
      const step = Math.max(18, w / 34);
      for (let y = step / 2; y < h; y += step)
        for (let x = step / 2; x < w; x += step) {
          g.beginPath(); g.arc(x, y, step / 7, 0, Math.PI * 2); g.fill();
        }
      g.fillStyle = s.c2;
      for (let y = step; y < h; y += step * 2)
        for (let x = step; x < w; x += step * 2) {
          g.beginPath(); g.arc(x, y, step / 10, 0, Math.PI * 2); g.fill();
        }
    } else {
      g.fillStyle = s.style === 'noise' ? s.c1 : '#fdfcf9';
      g.fillRect(0, 0, w, h);
      if (s.style === 'mesh')
        [[.18, .22, s.c1], [.82, .16, s.c2], [.78, .84, s.c3]]
          .forEach(([x, y, c]) => {
            const { r, g: gg, b } = hexRgb(c);
            const rad = Math.max(w, h) * .62;
            const gr = g.createRadialGradient(x * w, y * h, 0, x * w, y * h, rad);
            gr.addColorStop(0, `rgba(${r},${gg},${b},1)`);
            gr.addColorStop(1, `rgba(${r},${gg},${b},0)`);
            g.fillStyle = gr; g.fillRect(0, 0, w, h);
          });
    }
    if (s.grain > 0) {
      const img = g.getImageData(0, 0, w, h), px = img.data;
      const amt = s.grain * 1.4;
      for (let i = 0; i < px.length; i += 4) {
        const n = (Math.random() - .5) * amt;
        px[i] += n; px[i + 1] += n; px[i + 2] += n;
      }
      g.putImageData(img, 0, 0);
    }
  }
}
function noiseTexture(body, tool) {
  const st = { size: 512, intensity: 42, mono: true, base: '#2a2723', tile: true };
  genTool(body, tool, {
    tip: fa('بافت دانه‌ای به صورت PNG قابل تکرار.',
      'Grainy textures as PNG.'),
    state: st,
    controls: `<h3>${fa('بافت', 'Texture')}</h3>
      ${selIn('size', fa('اندازه', 'Size'),
        [[256, '256×256'], [512, '512×512'], [1024, '1024×1024']], st.size)}
      ${range('intensity', fa('شدت دانه', 'Grain intensity'), 4, 100, st.intensity, 1, '%')}
      ${checkIn('mono', fa('تک‌رنگ', 'Monochrome'), st.mono)}
      ${colorIn('base', fa('رنگ پایه', 'Base color'), st.base)}
      <button class="jk-btn primary block" data-btn="png">⬇ ${fa('دانلود PNG', 'Download PNG')}</button>`,
    center: `<div data-view></div>`,
    onBtn(kind) {
      if (kind !== 'png') return;
      const cv = makeNoise(st);
      cv.toBlob((b) => b && dl(b, 'anjamino-noise-' + st.size + '.png'), 'image/png');
    },
    update(s, refs) {
      const cv = makeNoise(s);
      cv.className = 'dd-canvas';
      cv.style.width = 'min(420px,100%)';
      refs.view.innerHTML = '';
      refs.view.appendChild(cv);
      const info = document.createElement('p');
      info.className = 'jk-hint';
      info.textContent = s.size + '×' + s.size + ' · '
        + (s.mono ? fa('تک‌رنگ', 'monochrome') : fa('رنگی', 'color'));
      refs.view.appendChild(info);
      return { code: cssRule('.texture', {
          'background-color': s.base,
          'background-image': noiseSvgUri(.8, 3, s.intensity / 100) }),
        name: 'anjamino-noise-texture.css',
        status: s.size + '×' + s.size + ' PNG' };
    },
  });
  function makeNoise(s) {
    const size = +s.size;
    const cv = document.createElement('canvas');
    cv.width = size; cv.height = size;
    const g = cv.getContext('2d');
    const { r, g: gg, b } = hexRgb(s.base);
    const img = g.createImageData(size, size), px = img.data;
    const amt = s.intensity * 2.4;
    for (let i = 0; i < px.length; i += 4) {
      if (s.mono) {
        const n = (Math.random() - .5) * amt;
        px[i] = r + n; px[i + 1] = gg + n; px[i + 2] = b + n;
      } else {
        px[i] = r + (Math.random() - .5) * amt;
        px[i + 1] = gg + (Math.random() - .5) * amt;
        px[i + 2] = b + (Math.random() - .5) * amt;
      }
      px[i + 3] = 255;
    }
    g.putImageData(img, 0, 0);
    return cv;
  }
}

/* ================= registry: Data 25 + Design 33 ================= */
const RENDER = {
  /* Data tools */
  'csv-studio': (b, t) => csvTool(b, t, 'csv-studio'),
  'json-studio': (b, t) => jsonTool(b, t, 'json-studio'),
  'csv-analyzer': (b, t) => csvTool(b, t, 'csv-analyzer'),
  'csv-cleaner': (b, t) => csvTool(b, t, 'csv-cleaner'),
  'csv-chart': (b, t) => csvTool(b, t, 'csv-chart'),
  'csv-duplicates': (b, t) => csvTool(b, t, 'csv-duplicates'),
  'csv-missing': (b, t) => csvTool(b, t, 'csv-missing'),
  'csv-split-column': (b, t) => csvTool(b, t, 'csv-split-column'),
  'csv-merge-columns': (b, t) => csvTool(b, t, 'csv-merge-columns'),
  'csv-sort-filter': (b, t) => csvTool(b, t, 'csv-sort-filter'),
  'csv-to-json': (b, t) => csvTool(b, t, 'csv-to-json'),
  'json-to-csv': (b, t) => jsonTool(b, t, 'json-to-csv'),
  'json-formatter': (b, t) => jsonTool(b, t, 'json-formatter'),
  'json-validator': (b, t) => jsonTool(b, t, 'json-validator'),
  'json-viewer': (b, t) => jsonTool(b, t, 'json-viewer'),
  'json-schema': (b, t) => jsonTool(b, t, 'json-schema'),
  'json-diff': (b, t) => jsonTool(b, t, 'json-diff'),
  'tsv-to-csv': (b, t) => csvTool(b, t, 'tsv-to-csv'),
  'csv-to-tsv': (b, t) => csvTool(b, t, 'csv-to-tsv'),
  'csv-delimiter-converter': (b, t) => csvTool(b, t, 'csv-delimiter-converter'),
  'csv-validator': (b, t) => csvTool(b, t, 'csv-validator'),
  'csv-formatter': (b, t) => csvTool(b, t, 'csv-formatter'),
  'statistics-calculator': (b, t) => statsTool(b, t, 'statistics-calculator'),
  'standard-deviation': (b, t) => statsTool(b, t, 'standard-deviation'),
  'percentile-calculator': (b, t) => statsTool(b, t, 'percentile-calculator'),
  /* Design tools */
  'color-tools': colorTools,
  'palette-generator': paletteGen,
  'gradient-generator': gradientGen,
  'css-shadow': shadowGen,
  'border-radius': radiusGen,
  'contrast-checker': contrastChecker,
  'type-scale': typeScale,
  'font-pairing': fontPairing,
  'font-inspector': fontInspector,
  'svg-tools': (b, t) => svgTool(b, t, 'svg-tools'),
  'svg-optimizer': (b, t) => svgTool(b, t, 'svg-optimizer'),
  'svg-to-png': (b, t) => svgTool(b, t, 'svg-to-png'),
  'svg-inspector': (b, t) => svgTool(b, t, 'svg-inspector'),
  'spacing-calculator': spacingCalc,
  'text-shadow-generator': textShadowGen,
  'glassmorphism-generator': glassGen,
  'neumorphism-generator': neuGen,
  'neo-brutalism-generator': brutalGen,
  'css-button-generator': buttonGen,
  'css-blob-generator': blobGen,
  'css-noise-generator': noiseCssGen,
  'clamp-generator': (b, t) => clampGen(b, t, false),
  'responsive-font-calculator': (b, t) => clampGen(b, t, true),
  'color-blindness-simulator': blindnessSim,
  'background-generator': backgroundGen,
  'mesh-gradient-generator': meshGradient,
  'pattern-generator': (b, t) => patternGen(b, t, false),
  'noise-texture-generator': noiseTexture,
  'css-pattern-generator': (b, t) => patternGen(b, t, true),
  'px-to-rem': pxRem,
  'viewport-calculator': viewportCalc,
  'grid-calculator': gridCalc,
  'golden-ratio': goldenRatio,
};
window.DataDesignStudio = {
  ids: new Set(Object.keys(RENDER)),
  render(tool, body, lang, ctx) {
    L = lang === 'en' ? 'en' : 'fa';
    CTX = ctx || null;
    const fn = tool && RENDER[tool.id];
    if (!fn) return false;
    try { fn(body, tool); } catch (e) {
      body.innerHTML = `<p class="jk-err">✕ ${fa('این ابزار روی این مرورگر باز نشد؛ صفحه رو تازه کن یا توی ربات انجامش بده.','This tool could not open in this browser; refresh, or run it in the bot.')}</p>`;
    }
    return true;
  },
};
})();
