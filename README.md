# Anjamino | انجامینو

**بفرست، انجامش می‌دم.**

جعبه‌ابزار هوشمند داخل تلگرام؛ الهام‌گرفته از پوشش ابزارهای
[jellykit.site](https://jellykit.site) با برند، تجربه کاربری و معماری مستقل.

- ربات: `@AnjaminoToolsBot`
- نسخه: **v1.0.0-beta.1** — آماده انتقال به گیت‌هاب؛ ربات در حالت تعمیر/آپدیت (گیت‌وی rev48)، مینی‌اپ زنده
- انتقال به ایجنت دیگر: اول `docs/HANDOFF-AGENT.md` را بخوان
- گیت‌وی تلگرام Serverless: ریویژن ۲۷ (عضویت اجباری در همه مسیرها ازجمله inline؛ اتصال دوطرفه مینی‌اپ: `/start tool_<id>` ابزار را در ربات باز می‌کند، `web_app_data` نتیجه و handoff را می‌گیرد، دکمه‌های مینی‌اپ در پنل/جستجو/پارامتر/پایان کار با `?tool=<id>` عمیق‌اند)
- ابزار فوری داخل گیت‌وی: ۲۲۹
- موتور ورکر: ۱۱۳
- پوشش کاتالوگ ۵۵۲ ابزاری: ۵۱۳ پیاده‌شده، ۱۵ مینی‌اپ، ۱۳ حذف‌شده،
  ۱۱ محلیِ امن، ۰ در انتظار — جزئیات در `docs/COVERAGE.md`
- ادامه کار در سشن بعدی: `docs/SESSION-HANDOFF.md` را اول بخوان

## چی کار می‌کنه؟

فایل، عکس، PDF، ویدیو، صدا، متن یا لینک بفرست؛ ربات نوعش رو تشخیص می‌ده و
ابزار مرتبط رو پیشنهاد می‌کنه. عضویت کانال `@mamadeve` برای استفاده لازمه.

- **عکس و طراحی:** فشرده‌سازی، تبدیل، ۱۹ افکت، حذف پس‌زمینه، میم فارسی،
  پالت رنگ، قاب، فاوآیکون، موکاپ، سایز شبکه اجتماعی، SVG
- **PDF:** ادغام، جدا کردن، مرتب‌سازی صفحه، شماره صفحه فارسی، تاریخ شمسی،
  جزوه‌سازی، حذف امن عبارت، تبدیل ورد/اکسل/پاورپوینت/عکس/متن به PDF
- **ویدیو و صدا:** فشرده‌سازی، تبدیل، برش، سرعت، فریم، استخراج صدا،
  موج صدا، حذف سکوت، ساخت تن و مترونوم
- **فایل و داده:** ZIP، هش، مقایسه، پیدا کردن تکراری، تحلیل و تبدیل CSV/JSON
- **متن و توسعه‌دهنده:** تحلیل متن، حالت‌های حروف، متن فانتزی، Base64، هش،
  JSON، Regex، Cron، Subnet، Mock data
- **ماشین‌حساب و کسب‌وکار:** واحد، درصد، وام، تاریخ شمسی، رنگ و کنتراست،
  فاکتور و رسید فارسی با مبلغ به حروف، بارکد و QR

دستورها: `/start` `/app` `/tools` `/search` `/calc` `/text` `/dev` `/invoice`
`/barcode` `/qr` `/favorites` `/history` `/cancel` `/help`

## مینی‌اپ — موج A: استودیوی عکس (v2.0.0-alpha.3)

ظاهر وفادار به jellykit.site (توکن‌های طراحی و انیمیشن‌های سایت اصلی:
paper/ink، رنگ‌های پاستلی دسته‌ها، سایه سخت، pop/rise/fade/sheet/wiggle)
با برند انجامینو و فارسی/انگلیسی. هر ۸۸ ابزار عکس صفحه واقعی روی گوشی دارن:
ویرایشگر عکس (برش با دسته کشیدنی و نسبت‌ها، چرخش/برعکس، اسلایدرهای زنده
روشنایی/کنتراست/اشباع/رنگ/محو، ۱۹ فیلتر، نقاشی و متن، undo، خروجی
PNG/JPG/WebP با کیفیت)، استودیوی اسکرین‌شات و موکاپ مرورگر/مک/ویندوز/
موبایل/لپ‌تاپ، فشرده‌ساز با پیش‌نمایش قبل/بعد و حجم زنده، تبدیل و
تغییر اندازه دسته‌ای با زیپ، متادیتا و EXIF و حذف آن، واترمارک، میم،
پالت رنگ، حذف پس‌زمینه/سفید/پرده سبز/امضا، فاوآیکون و آیکون اپ (ICO+زیپ)،
سایز شبکه اجتماعی، قاب/گوشه گرد/دایره، تقسیم شبکه‌ای، ترکیب و چسباندن،
برگه تماس و اسپرایت، ASCII، جایگزین، کوررنگی، پنهان‌کردن ناحیه.
موج B — استودیوی PDF (v2.0.0-alpha.3): هر ۶۳ ابزار PDF صفحه دارن؛
۵۵ ابزار روی گوشی با pdf-lib + pdf.js وندورشده در `miniapp/vendor/`:
سازمان‌دهی با بندانگشتی و کشیدن و رها کردن (ادغام، تقسیم، استخراج، حذف،
ترتیب، تکثیر، برعکس، فرد/زوج، چرخش، یکی‌درمیان)، نمایشگر و اسکرین‌شات،
فشرده و تخت‌سازی با رندر دوباره، PDF به عکس و عکس به PDF، استخراج متن و
شمارش کلمه و HTML و مقایسه، واترمارک/شماره صفحه/سربرگ‌پابرگ/تاریخ شمسی/
Bates (متن فارسی به‌صورت تصویر مهر می‌شه)، امضا با قلم و جای‌گذاری روی
صفحه، حاشیه‌نویسی و حذف امن با تخت‌سازی دائمی، بررسی متادیتا/فونت/نسخه/
ابعاد/رنگ/پیوست و حذف متادیتا، متن و مارک‌داون به PDF راست‌چین،
n-up و جزوه و برش و حاشیه و تغییر اندازه. محدودیت صادقانه: رمزگذاری/
رمزگشایی/تغییر رمز/محدودیت و تبدیل آفیس روی گوشی نمی‌شن (pdf-lib رمزنگاری
ندارد) و مسیر ورکر ربات رو نشون می‌دن؛ حذف واترمارک تقریبی با پوشش و
تخت‌سازی است؛ چیدمان‌ها (n-up/جزوه/حاشیه/ریسایز) رستری‌اند.
موج‌های بعدی: متن/توسعه‌دهنده کامل، داده، رسانه، کسب‌وکار.
بسته آماده دیپلوی: `miniapp-dist.zip` (دیپلوی کلادفلر جدا انجام می‌شود).

## معماری

- `tgcloud/` — گیت‌وی Telegram Serverless: منوها، عضویت، صف کار، ابزار فوری
- `worker/` — رانر روی VM: claim، دانلود/آپلود تکه‌ای، پیشرفت، لغو
- `worker-pack1/` — موتورهای پردازش سنگین (Pillow، PyMuPDF، ffmpeg)
- `src/anjamino/` — هسته مستقل از پلتفرم: رجیستری، تشخیص ورودی، pipeline
- `docs/` — نقشه پوشش، طراحی، نقشه راه، متن BotFather
- `miniapp/` — مینی‌اپ استاتیک با پوسته کامل طبق `docs/JELLYKIT-BLUEPRINT.md`:
  سایدبار ۲۴۸px جمع‌شونده (موبایل: کشویی)، تاپ‌بار ۵۶px با breadcrumb و
  زبان و پیل Local و تم، پالت فرمان Ctrl+K، خانه با hero و دراپ‌زون
  همگانی و دسترسی سریع و اخیر/محبوب/پرمصرف و کارت دسته‌ها، دایرکتوری
  `/tools` با بخش هر دسته، هاب دسته با ویژه/محبوب/فیلتر/مرتب‌سازی،
  صفحه ابزار با هدر ستاره/مرتبط/Local و نوار وضعیت و مرتبط/محبوب،
  تنظیمات تم روشن/تیره/سیستم و داده محلی؛ فارسی RTL/انگلیسی LTR،
  استودیو عکس و PDF داخل همین پوسته روی گوشی کار می‌کنن؛
  کاتالوگ با `python3 miniapp/build_catalog.py` از `docs/COVERAGE.md` ساخته می‌شه

پردازش سنگین در ورکر انجام می‌شه؛ فایل کاربر فقط برای همان کار نگه داشته و
بعد از تحویل حذف می‌شه. رازها هیچ‌وقت از چت گرفته یا تحویل داده نمی‌شن.

## اجرا و تست محلی

```bash
cd ~/workspace/anjamino
PYTHONPATH=src python3 -m anjamino.cli list
PYTHONPATH=src python3 -m unittest discover -s tests -v
worker/.venv/bin/python -m pytest worker-pack1/tests -q
for f in tgcloud/schema.js tgcloud/lib/*.js tgcloud/handlers/*.js tgcloud/endpoints/*.js; do node --check "$f"; done
```

---

## English

**Anjamino** is a Persian-first smart toolbox Telegram bot
(`@AnjaminoToolsBot`), inspired by the tool coverage of jellykit.site with an
independent brand and architecture. Send a file, photo, PDF, video, audio,
text, or link; the bot detects its type and offers the relevant tools.

v1.4 ships a Telegram Serverless gateway (revision 29, mandatory membership on every path incl. inline, two-way Mini App bridge (/start tool_<id>, web_app_data result/handoff, ?tool= deep-link buttons), dynamic reply keyboard, smart defaults, next-step suggestions) with 229 instant
tools, a VM worker with 113 processing engines (image, PDF, media, data,
business documents), Persian/Jalali infrastructure, mandatory channel
membership, job queue with progress and cancel, favorites, history, search,
and inline mode. Coverage of the 552-tool catalog: 513 implemented,
15 Mini App (Phase 2), 13 excluded, 11 secure local-only, 0 pending —
see `docs/COVERAGE.md`. Phase 2 Mini App is live at https://anjamino.pages.dev/ (Cloudflare Pages), built in `miniapp/` (static, catalog-driven from
COVERAGE.md, fa/en RTL, nearly all 552 tool ids on-phone (image 100, PDF 63, instant 256 mapped, media 40, files+security 32, bespoke utilities/business/social 53, copy-studio 11; overlaps deduped in routing); live on Cloudflare Pages, WebApp deep links + /start tool_<id> + web_app_data in bot rev28, persistent Open menu button (rev30, short text so it does not overlap the phone input placeholder) set per chat on /start via setChatMenuButton, continue-in-bot + handoff deep links in Mini App). Access is closed outside Telegram: the gate accepts any genuine Telegram launch signal (initDataUnsafe user, user parsed from initData or the tgWebAppData hash/query param, tg.platform other than unknown, or tgWebAppPlatform) because some Desktop/inline launches expose empty initData; a launch with no user opens under an anonymous per-platform namespace that migrates into the real account later. With no Telegram signal only a fa/en locked screen with a bot button renders (catalog not fetched; ?dev=1 works on localhost only). Each Telegram account gets its own local database namespace anjamino:<telegramUserId>:* (account, favorites, recent, history, settings, language, recent-files); legacy un-namespaced keys migrate once into the first authorized account and are removed. Settings shows the Telegram account card (profile photo from Telegram photo_url with initials-avatar fallback, name, username, ID). Fonts are self-hosted variable woff2 in miniapp/vendor/fonts/ (Vazirmatn v33.003 fa, Inter v4.1 en + italic, @font-face font-display:swap, system-ui fallbacks, OFL license texts included) so rendering is consistent cross-platform with no external font requests. Honest limit: this client gate is not server authentication until a backend validates initData HMAC with the bot token.
It rebuilds jellykit.site/tools faithfully as the bot's Mini App:
Persian/English, on-phone processing, one shared catalog manifest mapping
bot buttons and Mini App tools. Session continuation: docs/SESSION-HANDOFF.md.

Image editor (2026-12-19): photo-editor / image-crop and sibling image
tools now open a full jellykit-style editor — top bar with Save/Export/
Local, blue tip banner, left tool rail, dark canvas with crop handles +
thirds grid, zoom bar, right panel (aspect chips, rotate/flip,
straighten, perspective, Reset/Done) and status bar; crop/adjust/
effects/text/shapes/pen/eraser/grid/layers/background all work on-device,
fa RTL / en LTR.


## Copy-exact Mini App wave (2026-12-19)

`miniapp/copy-studio.js` copies jellykit.site tool UIs feature-by-feature (top bar, tip banner, tool rail, workspace, settings panel, status bar), Persian labels, Anjamino branding, on-device engines: PDF Editor/Studio, Screenshot Studio, CSV Studio, JSON Studio, Invoice Generator, QR Generator, Audio Trimmer, Markdown Editor, Regex Tester, Gradient Generator.

Copy-exact wave 4 (2026-12-19): bespoke jellykit-anatomy studios for Text 61 + Developer 91 (textdev-studio.js), Data 25 + Design 33 (datadesign-studio.js), remaining Utilities 65 (utilities-studio.js; Utilities 79/79 bespoke with earlier 14). All fa/en, on-device, wired before copy/instant routing; audits fa+en render all 275 ids. Deploy zip rebuilt; Cloudflare upload is a separate browser step.

## Classic UI (Liquid Glass removed, 2026-12-19)

مینی‌اپ فقط UI کلاسیک Jellykit را دارد؛ Liquid Glass پارک شده
(`parked/liquid-glass/`، غیرفعال و خارج از زیپ انتشار) و سوئیچر سبک ندارد. فقط تم روشن/تیره/سیستم قابل انتخاب است. پیش‌فرض
فارسی، منوی موبایل در فارسی از راست، اصلاح‌های موبایل و سوییچ RTL حفظ شدند.

## Full 552-tool audit + cloud sample wave (2026-12-19)
- Automated jsdom audit added in `audit/` (render-all + deep; needs jsdom via NODE_PATH, not shipped in dist): all 552 tools render fa AND en via primary studio, 552/552 handled, 0 crashes, 0 empty, 0 duplicate ids, 0 unnamed buttons; real app-shell route pass 552/552; 2,264 safe-button clicks with no app errors (remaining jsdom stub artifacts only). Button-effect pass: most "no DOM change" clicks are legit (file pick, copy/save/download, already-active tab, recalc of live sample) — not proof of dead buttons. Honest limit: canvas/audio/media stubbed, no file-upload flows, no visual layout — cloud-browser + phone checks still required.
- Cloud sample fixes: image converter honest AVIF (probe, disabled label, WebP fallback, never fake .avif), dims placeholder not 0, cropper/rotator empty controls disabled + zoom label once + distinct shape names, resizer no ghost fade; PDF compress slider fill/fa labels, split/extract dropzone-first + disabled empty + no black bar, viewer disabled/ghost empty, sign/annotate/redact stage + text copy/download buttons actually unhide (wrapper bug), text-to-PDF labelled; media inspector/waveform empty disabled + correct JSON/PNG export labels, tone units LTR-isolated, metronome LTR dots/BPM; calculator LTR keypad/labels, compound/loan Persian grouped money inputs + bidi-safe outputs; pomodoro ring around time, working rail/settings/presets.
- Studio render crashes now show a friendly fa/en message, never raw English errors; screenshot background swatches have aria-labels.
- Zip rebuilt; Cloudflare deploy = parent browser step.

## Bot ↔ Mini App bridge (2026-12-19, gateway rev38)

- `tgcloud/endpoints/bridge.js` + `lib/handoff.js` + `lib/panel.js`: verified initData user, @mamadeve gate, 24h user-bound handoff tokens.
- Bot file/text/output panels carry `?tool=<id>&handoff=<token>`; Mini App can download the file in 768KB chunks (20MB cap) and inject it into the tool, run it in the bot worker, or reopen the bot panel.
- Mini App result/file -> bot chat: `send_result` (50k chars) and chunked `upload_*` (20MB) create an input row + continue-tools panel in chat.
- Every tool deep-links both ways (`/start tool_<id>`, `?tool=<id>`, bridge `open_tool`); favorites/recent/latest files+jobs sync via bridge `state`.
- Cloudflare Pages `_worker.js` proxies `POST /api/bridge` to `https://app9169014267.tgcloud.ai/api/bridge` (initData Authorization forwarded, validated server-side).

- Mini App takeover (gateway rev41): once phone processing starts, the bot cancels its active job for that input, deletes the progress/panel window, and leaves one short notice that the job is being done in the Mini App.
- Continue-in-Mini-App visibility (gateway rev45): the continue button appears only after a tool is selected — except PDF files, which show it immediately and route to PDF Studio with the file handoff.

- 2026-12-19 PDF audit: detached-anchor downloads fixed in all studios (Telegram export/save), Persian watermark canvas-rasterized + live preview, stamp tools pick→preview→Apply, images-to-pdf fit clip, savePdf status, organizer odd/even non-destructive, native download gated inTelegram+8.0.

> **Maintenance (2026-12-19):** bot off for update, gateway rev48 replies only update photo+caption. See docs/SESSION-HANDOFF.md.
