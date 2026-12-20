/**
 * Wave 4 - File 77
 * Responsive styles and themes.
 * Responsive layout, Persian RTL, themes,
 * accessibility and print styles.
 */
export const STYLES_VERSION = "4.2.0";
export class PdfStyleError extends Error {
  constructor(code, message, details = {}) {
    super(message);
    this.name = "PdfStyleError";
    this.code = code;
    this.details = details;
  }
}
function fail(code, message, details) {
  throw new PdfStyleError(code, message, details);
}
export const PDF_CSS = [
  ":root, .pdf-app { --pdf-bg:#f6f7f9; --pdf-panel:#fff; --pdf-text:#17202a; --pdf-muted:#5d6d7e; --pdf-border:#d5dbdb; --pdf-accent:#1a5276; --pdf-accent-text:#fff; --pdf-danger:#b03a2e; --pdf-success:#1e8449; --pdf-radius:12px; --pdf-shadow:0 8px 28px rgba(23,32,42,.12); }",
  ".pdf-app[data-theme='dark'] { --pdf-bg:#11161c; --pdf-panel:#1b242f; --pdf-text:#eef3f7; --pdf-muted:#aeb9c4; --pdf-border:#33414f; --pdf-accent:#5dade2; --pdf-accent-text:#0b1620; --pdf-shadow:0 8px 28px rgba(0,0,0,.4); }",
  ".pdf-app { box-sizing:border-box; min-height:100%; background:var(--pdf-bg); color:var(--pdf-text); font-family:Inter,system-ui,-apple-system,'Segoe UI',Tahoma,Arial,sans-serif; line-height:1.5; }",
  ".pdf-app *, .pdf-app *::before, .pdf-app *::after { box-sizing:border-box; }",
  ".pdf-app[dir='rtl'] { font-family:Vazirmatn,Tahoma,Inter,system-ui,sans-serif; }",
  ".pdf-shell { display:grid; grid-template-columns:300px minmax(0,1fr) 340px; gap:16px; max-width:1600px; margin:0 auto; padding:16px; }",
  ".pdf-panel { background:var(--pdf-panel); border:1px solid var(--pdf-border); border-radius:var(--pdf-radius); box-shadow:var(--pdf-shadow); padding:16px; }",
  ".pdf-toolbar { display:flex; flex-wrap:wrap; gap:8px; align-items:center; justify-content:space-between; }",
  ".pdf-title { font-size:1.25rem; font-weight:700; margin:0; }",
  ".pdf-muted { color:var(--pdf-muted); }",
  ".pdf-tool-grid { display:grid; grid-template-columns:repeat(auto-fill,minmax(150px,1fr)); gap:10px; }",
  ".pdf-tool { border:1px solid var(--pdf-border); border-radius:10px; background:transparent; color:inherit; padding:12px; text-align:start; cursor:pointer; }",
  ".pdf-tool:hover, .pdf-tool:focus-visible { border-color:var(--pdf-accent); outline:2px solid transparent; }",
  ".pdf-tool[aria-selected='true'] { background:var(--pdf-accent); color:var(--pdf-accent-text); border-color:var(--pdf-accent); }",
  ".pdf-dropzone { border:2px dashed var(--pdf-border); border-radius:var(--pdf-radius); padding:28px; text-align:center; }",
  ".pdf-dropzone[data-dragging='true'] { border-color:var(--pdf-accent); }",
  ".pdf-button { appearance:none; border:1px solid var(--pdf-border); border-radius:9px; background:var(--pdf-panel); color:var(--pdf-text); padding:9px 14px; cursor:pointer; font:inherit; }",
  ".pdf-button-primary { background:var(--pdf-accent); border-color:var(--pdf-accent); color:var(--pdf-accent-text); }",
  ".pdf-button-danger { background:var(--pdf-danger); border-color:var(--pdf-danger); color:#fff; }",
  ".pdf-button:disabled { opacity:.55; cursor:not-allowed; }",
  ".pdf-field { display:grid; gap:6px; margin-block:12px; }",
  ".pdf-field input, .pdf-field select, .pdf-field textarea { width:100%; border:1px solid var(--pdf-border); border-radius:9px; background:var(--pdf-panel); color:var(--pdf-text); padding:9px 11px; font:inherit; }",
  ".pdf-preview { position:relative; overflow:auto; background:#525659; border-radius:var(--pdf-radius); min-height:480px; display:grid; place-items:start center; padding:20px; }",
  ".pdf-page { position:relative; background:#fff; box-shadow:0 4px 18px rgba(0,0,0,.35); max-width:100%; }",
  ".pdf-page canvas { display:block; max-width:100%; height:auto; }",
  ".pdf-watermark { position:absolute; inset:0; display:grid; place-items:center; pointer-events:none; overflow:hidden; }",
  ".pdf-watermark span { font-family:Vazirmatn,Tahoma,sans-serif; font-weight:700; white-space:nowrap; }",
  ".pdf-progress { height:10px; border-radius:999px; background:var(--pdf-border); overflow:hidden; }",
  ".pdf-progress > div { height:100%; background:var(--pdf-accent); transition:width .2s ease; }",
  ".pdf-status-success { color:var(--pdf-success); }",
  ".pdf-status-error { color:var(--pdf-danger); }",
  ".pdf-sr-only { position:absolute; width:1px; height:1px; padding:0; margin:-1px; overflow:hidden; clip:rect(0,0,0,0); white-space:nowrap; border:0; }",
  "@media (max-width:1100px) { .pdf-shell { grid-template-columns:260px minmax(0,1fr); } .pdf-inspector { grid-column:1/-1; } }",
  "@media (max-width:760px) { .pdf-shell { grid-template-columns:minmax(0,1fr); padding:10px; } .pdf-preview { min-height:320px; padding:10px; } .pdf-tool-grid { grid-template-columns:repeat(auto-fill,minmax(128px,1fr)); } }",
  "@media (prefers-reduced-motion:reduce) { .pdf-app * { transition:none !important; animation:none !important; scroll-behavior:auto !important; } }",
  "@media (forced-colors:active) { .pdf-tool, .pdf-button, .pdf-panel { border:1px solid ButtonText; } .pdf-tool[aria-selected='true'] { background:Highlight; color:HighlightText; } }",
  "@media print { .pdf-toolbar, .pdf-tools, .pdf-inspector, .pdf-dropzone { display:none !important; } .pdf-shell { display:block; padding:0; } .pdf-preview { background:#fff; overflow:visible; padding:0; } .pdf-page { box-shadow:none; } }"
].join("\n");
export function installPdfStyles(host) {
  const root = host?.ownerDocument || globalThis.document;
  if (!root || typeof root.createElement !== "function") {
    fail("PDF_STYLES_DOCUMENT_REQUIRED", "A document is required to install PDF styles.");
  }
  const target = host?.shadowRoot || root.head || root.documentElement;
  let style = target.querySelector?.("style[data-wave4-pdf-styles]");
  if (!style) {
    style = root.createElement("style");
    style.dataset.wave4PdfStyles = STYLES_VERSION;
    target.append(style);
  }
  style.textContent = PDF_CSS;
  return Object.freeze({
    version: STYLES_VERSION,
    element: style,
    remove() { style.remove(); }
  });
}
function resolveTheme(theme) {
  if (theme === "dark" || theme === "light") return theme;
  if (theme !== "system") {
    fail("PDF_THEME_INVALID", "PDF theme must be light, dark, or system.", { theme });
  }
  return typeof globalThis.matchMedia === "function" &&
    globalThis.matchMedia("(prefers-color-scheme: dark)").matches
    ? "dark"
    : "light";
}
export function bindPdfTheme(host, theme = "system") {
  if (!host || typeof host.setAttribute !== "function") {
    fail("PDF_THEME_HOST_REQUIRED", "A host element is required to bind the PDF theme.");
  }
  const apply = () => {
    const resolved = resolveTheme(theme);
    host.dataset.theme = resolved;
    host.setAttribute("data-theme", resolved);
    return resolved;
  };
  apply();
  let media = null;
  let listener = null;
  if (theme === "system" && typeof globalThis.matchMedia === "function") {
    media = globalThis.matchMedia("(prefers-color-scheme: dark)");
    listener = () => apply();
    if (typeof media.addEventListener === "function") {
      media.addEventListener("change", listener);
    } else if (typeof media.addListener === "function") {
      media.addListener(listener);
    }
  }
  let stopped = false;
  return function stopPdfTheme() {
    if (stopped) return;
    stopped = true;
    if (media && listener) {
      if (typeof media.removeEventListener === "function") {
        media.removeEventListener("change", listener);
      } else if (typeof media.removeListener === "function") {
        media.removeListener(listener);
      }
    }
  };
}
