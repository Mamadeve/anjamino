# Anjamino — Session Handoff

آخرین به‌روزرسانی: 2026-12-19 (Asia/Tehran)
هدف این فایل: سشن بعدی بدون شروع از اول، دقیقاً از همین نقطه ادامه بدهد.
اول این فایل، بعد `README.md`، بعد `docs/COVERAGE.md` و `docs/DESIGN.md` را بخوان.

## وضعیت فعلی (تأییدشده)

- ربات: `@AnjaminoToolsBot` — انجامینو، «بفرست، انجامش می‌دم.»
- گیت‌وی Telegram Serverless: **ریویژن ۴۴** زنده (rev40-42 تحویل گوشی/اطلاع ربات/دکمه سبز «پردازش روی گوشی خودت انجام می‌شه»؛ rev43 منوهای ۱۲ دسته با تعداد و صفحه‌بندی + جستجوی هر ۵۵۲ ابزار؛ rev44 «ادامه در مینی‌اپ» فقط بعد از انتخاب ابزار و ردیف اول، کامیت `66eda58`؛ عضویت اجباری در همه مسیرها ازجمله inline؛ اتصال دوطرفه مینی‌اپ: `/start tool_<id>`، `web_app_data`، دکمه‌های `?tool=<id>`؛ `/app [tool-id]`)، app id عمومی `app9169014267`. ورکر سالم است (کار ۳۴ ساعت ۰۸:۰۷ تهران)؛ خطاهای قدیمی `lib/catalog` در لاگ مربوط به قبل از rev29 است.
- موتور ورکر: **۱۱۳** ابزار (`worker-pack1/`)، ابزار فوری گیت‌وی: **۲۲۹** (`tgcloud/lib/instant.js`)
- پوشش کاتالوگ Jellykit ‏(۵۵۲ ابزار): **۵۱۳ پیاده‌شده**، ۱۵ مینی‌اپ (فاز ۲)،
  ۱۳ حذف‌شده با دلیل، ۱۱ محلیِ امن (فقط راهنما)، **۰ در انتظار**.
  جزئیات ردیف‌به‌ردیف: `docs/COVERAGE.md` (۵۵۲ ردیف، با اسکریپت تأیید شده)
- گیت محلی: تگ‌های `v1.0.0` تا `v1.4.0`؛ پوش گیت‌هاب هنوز انجام نشده
  (منتظر اسم اکانت/ریپو از محمد؛ پیشنهاد: `anjamino`)
- ورکر روی VM زنده است (`worker/runner.py`)، واچ‌داگ هر ۵ دقیقه
  (`anjamino-worker-watchdog`). کامپیوتر باید روشن بماند؛ همیشه‌آنلاین قول نده.
- عضویت اجباری کانال `@mamadeve` فعال است (ربات ادمین کانال است، بنر عضویت دارد،
  پیام‌های شوخی پلکانی برای «عضو شدم» الکی).
- ریویژن ۲۳: منوی اصلی تمیز، **کیبورد پاسخ پویا** پایین تلگرام (۴ وضعیت:
  اصلی/پنل فایل/منتظر ورودی/بعد از کار)، پیشنهاد قدم بعدی بعد از هر کار،
  پیش‌فرض هوشمند (آخرین کیفیت/فرمت هر کاربر)، ابزارهای اخیر، جستجوی دسته‌بندی‌شده.

## Arena / GPT Astra 6.3

- مدل: `gpt-6.3-astra-medium` (بالاترین نسخه موجود در Arena؛ high/max ندارد).
  این مدل در Arena **مرورگر، فایل و اجرای کد ندارد**؛ هرچه لازم دارد باید در چت
  پیست شود و خروجی‌اش را خودمان بیاوریم، تست و دیپلوی کنیم. پیوست فایل هم قبول نمی‌کند.
- اکانت ۱: `arab.com.hi@gmail.com` — فاز ۱ کامل انجام شد (بریف + هر ۵۵۲ شناسه
  کاتالوگ در ۷ تکه، نقشه پوشش و ترتیب ۸ موجی ساخت). **لیمیت روزانه خورد**:
  2026-12-19 ساعت ۰۲:۳۴ تهران، ریست حدود **2026-12-20 ساعت ۰۱:۳۴ تهران**.
  گفتگویش: `https://arena.ai/c/01a28b1a-00f5-7bd4-8087-5c65b17e9979`
  (متن مأموریت فاز ۲ به‌صورت پیش‌نویس ارسال‌نشده در همان چت مانده).
- اکانت ۲: `limoolife@gmail.com` — فعال، رمز در Secure Vault است (در چت نپرس).
  مأموریت فاز ۲ (مینی‌اپ) برایش ارسال شده و طراحی در حال انجام بود.
  نکته: `arab.mohammad.ut@gmail.com` را Arena مستقیم به ورود گوگل می‌فرستد،
  ثبت‌نام ایمیلی نمی‌دهد.
- ادامه کار با Astra: در همان چت اکانت ۲، اول خلاصه وضعیت ریویژن ۲۳ را بده،
  بعد خروجی طراحی فاز ۲ را بگیر و به موج‌های ساخت تبدیل کن. اگر لیمیت خورد،
  اکانت دیگری از محمد بگیر (ایمیل می‌دهد، لینک تأیید را خودش می‌فرستد).

## فاز ۲ — مینی‌اپ (تصمیم‌های محمد، 2026-12-19)

1. بازسازی وفادار `https://jellykit.site/tools/` داخل مینی‌اپ تلگرام:
   همان چیدمان، گرید، دسته‌بندی، جستجو و کارت‌ها؛ برند انجامینو.
   کپی بخش‌هایی از کد از نظر محمد اشکال ندارد.
2. منوها فارسی/انگلیسی با سوییچ زبان، RTL/LTR تمیز.
3. پردازش اصلی تا جای ممکن **روی گوشی کاربر** (JS/WASM)، مثل سایت اصلی؛
   فایل از گوشی بیرون نمی‌رود. فقط موتور سنگین (ویدیوی بزرگ، تبدیل آفیس)
   به ورکر ما می‌رود.
4. ارتباط منطقی همه دکمه‌های ربات و مینی‌اپ، با **دو نقشه جدا** که هر دو از
   **یک کاتالوگ مشترک** (manifest) ساخته می‌شوند: شناسه ابزار، عنوان فارسی/انگلیسی،
   دسته، محل اجرا (گوشی/ورکر/هر دو)، اکشن ربات، مسیر مینی‌اپ.
   تغییر یک ویژگی در ربات نباید آپدیت مینی‌اپ را سخت کند.
5. دو حالت فایل، بدون گوشزد کردن به کاربر:
   - فایل از گوشی: مستقیم در مینی‌اپ، پردازش روی گوشی.
   - ادامه از ربات: فایل روی سرور تلگرام است؛ پیش‌فرض پردازش روی ورکر ما،
     با گزینه آرام «دانلود و پردازش روی گوشی من».
   نتیجه هر دو حالت قابل ارسال به چت است.

## برش اول مینی‌اپ (v1.3.0، ساخته شد)

- `miniapp/` استاتیک وانیلا: `index.html` + `styles.css` + `app.js` +
  `catalog.json` (۵۵۲ ابزار؛ با `miniapp/build_catalog.py` از
  `docs/COVERAGE.md` تولید می‌شود — همان کاتالوگ مشترک ربات/مینی‌اپ).
- گرید و دسته و جستجو شبیه صفحه ابزارهای سایت اصلی، سوییچ فارسی/انگلیسی
  RTL/LTR، صفحه هر ابزار با مسیر `#/tool/<id>` و دیپ‌لینک `?tool=<id>`.
- **۵۱ ابزار همین حالا روی گوشی** کار می‌کنند: شمارش/تحلیل متن، حالت حروف،
  اسلاگ، Base64، JSON، هش SHA-256، رنگ و کنتراست، درصد، تبدیل واحد و
  فشرده/تبدیل/تغییر اندازه عکس با Canvas و انتخاب فایل محلی.
  بقیه صادقانه مسیر ربات/ورکر یا دلیل حذف/محلی‌بودن را نشان می‌دهند.
- Telegram WebApp SDK وصل است (`ready/expand/BackButton/sendData`) و
  دانلود/کپی جایگزین دارد. QR روی گوشی فعلاً نیست (کتابخانه نداشتیم).
- میزبانی زنده: **https://anjamino.pages.dev/** روی Cloudflare Pages
  (اکانت `arab.mohammad.ut@gmail.com`). دیپلوی مینی‌اپ: زیپ محتویات
  `miniapp/` ‏(`index.html`، `styles.css`، `app.js`، `catalog.json` در ریشه زیپ؛
  نمونه: `miniapp-dist.zip`، در گیت نیست) و آپلود در داشبورد Pages پروژه
  `anjamino`. بعد از هر تغییر مینی‌اپ، زیپ تازه بساز و دوباره آپلود کن.
- گیت‌وی ریویژن ۲۵: `MINIAPP_URL` و `miniAppButton(toolId?)` در
  `tgcloud/lib/ui.js`؛ دکمه WebApp در منوی اصلی، کیبورد پاسخ اصلی، پنل
  ابزار فایل و نتیجه جستجو؛ `/app` کارت مینی‌اپ. دیپ‌لینک `?tool=<id>`
  در مینی‌اپ پشتیبانی می‌شود، ولی نگاشت شناسه ابزار ربات به شناسه کاتالوگ
  هنوز نیست، پس دکمه‌های فعلی به صفحه اصلی مینی‌اپ می‌روند.

## قدم‌های بعدی، به ترتیب

1. خروجی طراحی فاز ۲ را از Astra (اکانت ۲) بگیر و با برش اول تطبیق بده.
2. نگاشت شناسه ابزار ربات به شناسه کاتالوگ مینی‌اپ برای دیپ‌لینک واقعی
   هر ابزار (`?tool=<id>`) از دکمه‌های ربات. میزبانی و دکمه WebApp انجام شد.
3. تست مینی‌اپ روی گوشی محمد (زبان، جستجو، عکس، ارسال به چت).
4. موتورهای روی گوشی به ترتیب: متن/توسعه‌دهنده/ماشین‌حساب، عکس (Canvas)،
   PDF ‏(pdf-lib/pdf.js)، داده/طراحی، ZIP/QR؛ سنگین‌ها به ورکر.
5. اتصال دوطرفه: هر دکمه ربات لینک ابزار مینی‌اپ، هر ابزار مینی‌اپ «ادامه در ربات»؛
   حالت ادامه از ربات با توکن تحویل (handoff) و گزینه دانلود روی گوشی.
6. تست روی گوشی محمد، بعد انتشار گیت‌هاب نسخه ۱ (اسم ریپو را از او بگیر).
7. بازهای قدیمی‌تر: فایل بزرگ MTProto ‏(الان ورودی ۲۰MB/خروجی ۵۰MB)،
   پردازش دسته‌ای، برآورد صادقانه مدیا، متن‌های BotFather و عکس پروفایل
   (`docs/BOTFATHER.md`، تأیید اعمالشان نشده).

## دیپلوی و تست

```bash
cd ~/workspace/anjamino
# تست ورکر
worker/.venv/bin/python -m pytest worker-pack1/tests -q
# تست هسته
PYTHONPATH=src python3 -m unittest discover -s tests -v
# سینتکس گیت‌وی
for f in tgcloud/schema.js tgcloud/lib/*.js tgcloud/handlers/*.js tgcloud/endpoints/*.js; do node --check "$f"; done
# ورکر زنده؟
ps aux | grep "[r]unner.py"; bash worker/ensure-worker.sh
```

- دیپلوی گیت‌وی: ساخت `tgcloud/manifest.json` (نام ماژول‌ها بدون `.js`،
  مثل `handlers/message`، `lib/ui`، `lib/instant`، `lib/prefs`، `schema`،
  `endpoints/worker`) و اجرای هلپر کانکتور اختصاصی
  `~/workspace/custom-connectors/custom.tgcloud-anjamino/bin/tgcloud.py`
  با `--app-id app9169014267` و `--expected-revision <فعلی>`.
  تغییر اسکیما: اول `migrate-apply`، بعد تأیید خالی بودن `migrate-status`.
  هرگز اعتبارنامه tgcloud ربات‌های دیگر (Leoacc/کمپرس) را بازنویسی نکن.
- بعد از تغییر پک ورکر: رانر را تمیز ری‌استارت کن و زنده بودنش را چک کن.
- قوانین سخت آموخته‌شده: هر callback دقیقاً **یک بار** پاسخ بگیرد؛ بعد از هر
  پچ گیت‌وی ایمپورت‌ها را ممیزی کن (باگ ریویژن ۱۵)؛ منوها روی همان پیام
  ویرایش شوند؛ کارت کار: عنوان فارسی، نوار پیشرفت، «کار N» کوچک فارسی،
  بدون کد عجیب؛ خطا یک جمله فارسی ساده، بدون traceback؛ عدد حدسی را
  به‌عنوان برآورد جا نزن؛ راز (رمز/توکن/کلید) هرگز از چت گرفته/تحویل داده نشود
  و در ریپو نیاید (`worker/.worker-secret` در `.gitignore` است).

## کار با محمد

- این چت (jellykit) فارسی است؛ لحن رفیقانه و کوتاه، نه رسمی.
- اختیار کامل داده: «هر کاری که میکنی بکن خپلو من به تو ایمان دارم» —
  تصمیم اجرا با ماست، فقط انتخاب‌های واقعی را از او بپرس.
- دکمه‌های انتخابی چت برایش خاموش بودند؛ سؤال را معمولی بپرس.
  منظورش از «دکمه داینامیک» کیبورد پایین تلگرام است.
- قبل از کار سنگین/مرورگری درصد مصرف توکن هفتگی را ثبت کن.


## موج A مینی‌اپ — استودیوی عکس (v2.0.0-alpha.1، 2026-12-19)

- محمد برش اول را رد کرد (۵٪ خواسته‌اش هم نبود) و اختیار کامل داد؛ UI باید
  وفادار به خود jellykit.site باشد، با انیمیشن‌ها و جزئیاتش.
- CSS زنده سایت مطالعه شد و توکن‌ها عیناً آمدند: paper ‎#f7f5f0، ink ‎#2a2723،
  پاستل‌های دسته، شعاع ۶/۱۰/۱۴، سایه‌های نرم + سایه سخت رنگی هنگام hover،
  ‎--dur .18s با cubic-bezier(.2,.8,.2,1)، کی‌فریم‌های pop-in/rise-in/fade-in/
  sheet-up/wiggle، اسکلتون shimmer، کارت با lift و دکمه با press.
- `miniapp/image-studio.js` (۵۰۷ خط): هر ۸۸ ابزار عکس + ۱۲ ابزار تصویری
  شبکه اجتماعی صفحه واقعی روی گوشی (Canvas) — ویرایشگر کامل، اسکرین‌شات
  استودیو/موکاپ‌ها، فشرده/تبدیل/ریسایز دسته‌ای با قبل/بعد و زیپ، EXIF،
  افکت‌ها، واترمارک، میم، پالت، حذف پس‌زمینه، آیکون/ICO، سایز اجتماعی،
  قاب/دایره، split/combine/stitch/contact/sprite/compare، ASCII،
  placeholder، کوررنگی، redact/pixelate/remover، Base64.
  GIF فعلاً برگه تماس است (انکودر GIF واقعی موج بعدی).
- کاتالوگ: توضیح هر ۵۵۲ ابزار روی کارت‌ها آمد؛ بج «روی گوشی» برای استودیو.
- تست: node --check هر سه JS، سرو HTTP ۲۰۰، پوشش ۸۸/۸۸ ابزار عکس با اسکریپت.
  مرورگر headless روی VM نبود؛ اسکرین‌شات گرفته نشد — تست زنده با محمد.
- `miniapp-dist.zip` آماده است (۵ فایل، ۵۵KB)؛ **دیپلوی کلادفلر انجام نشده**
  (قدم مرورگری جدا: آپلود زیپ روی پروژه anjamino در Pages).
- موج‌های بعدی به ترتیب: B ‏PDF روی گوشی (pdf-lib/pdf.js)، C متن/توسعه‌دهنده/
  ماشین‌حساب کامل، D داده/طراحی، E رسانه (ffmpeg.wasm با سقف صادقانه)،
  F کسب‌وکار/اجتماعی/امنیت + دیپ‌لینک هر ابزار ربات↔مینی‌اپ + GIF واقعی.

## موج B مینی‌اپ — استودیوی PDF (v2.0.0-alpha.2، 2026-12-19)

- `miniapp/pdf-studio.js`: هر ۶۳ ابزار PDF صفحه دارن؛ ۵۵ تا روی گوشی
  (pdf-lib 1.17.1 MIT + pdf.js 4.2.67 Apache-2.0 وندور در `miniapp/vendor/`،
  لود تنبل؛ worker pdf.js محلی). سازمان‌دهی با بندانگشتی pdf.js، انتخاب،
  drag reorder + دکمه‌های موبایل، محدوده فارسی/انگلیسی؛ ادغام/یکی‌درمیان؛
  نمایشگر/ارائه/اسکرین‌شات؛ فشرده/تخت با رندر JPEG و قبل/بعد حجم؛
  PDF→عکس (PNG/JPG/WebP، زیپ)، عکس→PDF؛ متن/کلمه/HTML/مقایسه؛
  مهرهای فارسی تصویری (واترمارک کاشی، شماره، سربرگ/پابرگ با {page}،
  تاریخ، Bates)؛ امضا (پد + کلیک روی صفحه)، annotate overlay،
  redact/watermark-remover با باکس + تخت‌سازی دائمی؛ inspect کامل +
  حذف متادیتا؛ متن/مارک‌داون→PDF با رندر بوم راست‌چین؛
  n-up/booklet/crop/margins/resize (رستری، چون embedPdf در این بیلد
  pdf-lib خطا می‌داد — تست Node تأیید کرد).
- صادقانه ورکری: unlock/protect/change-password/restrict (pdf-lib
  رمزنگاری ندارد؛ رمز فقط در ربات) و docx/pptx/xlsx/html→PDF.
- تست: node --check هر چهار JS، HTTP ۲۰۰ همه فایل‌ها و vendor،
  پوشش ۶۳/۶۳ شناسه PDF کاتالوگ، pdf-lib در Node (ساخت/ذخیره) سالم.
  مرورگر headless نبود؛ تست زنده با محمد.
- `miniapp-dist.zip` تازه با vendor؛ دیپلوی کلادفلر قدم مرورگری جدا.
- موج بعدی: C متن/توسعه‌دهنده/ماشین‌حساب کامل روی گوشی.

## Astra code retrieval note (2026-12-19)
- Astra wrote text-studio.js (~2500 lines, 61 text tools) in Arena chat limoolife account; retrieval in 400-line chunks started (chunk1 received in chat). Owner will send external LLM site-structure analysis; wait for it before continuing Wave C.

## Mini App shell rebuild (2026-12-19, per JELLYKIT-BLUEPRINT)
- Trunk implemented in miniapp/: sidebar 248px collapsible + mobile drawer,
  topbar 56px breadcrumb/lang/Local pill/theme, Ctrl+K palette (fuzzy fa/en,
  keyboard nav), home hero+universal dropzone (file-type tool suggestions,
  paste) + quick actions + recent/favorites/top20 + common tasks + numbered
  category cards, #/tools directory (jump chips, glance table, 12 category
  sections with expandable entries), category hubs #/cat/<slug> (color hero,
  featured, popular, filter, sort rec/pop/recent/A-Z, works-with chips),
  tool anatomy (star/related/Local header, workspace, status bar, how-to,
  FAQ, related/popular grids), settings (theme light/dark/system swatches,
  recent-files + sidebar toggles, clear history, local-data bytes, erase),
  favorites/recent in localStorage, dark tokens from blueprint.
- Image/PDF studios unchanged, render inside new shell; start_param/tool
  deep link kept. Tests: node --check all JS, HTTP 200 all assets,
  all referenced tool ids exist in catalog. No headless browser; live test
  by Mohammad. miniapp-dist.zip refreshed (757KB, 10 files incl vendor);
  Cloudflare deploy is a separate browser step.

## Urgent fix wave (2026-12-19, owner: shell=10%, compressor broken, no bot link)
- ROOT CAUSE compressor: dropzone button onclick input.click() + bubbling
  container onclick input.click() again = double file picker (breaks Telegram
  WebView). Fixed in image+pdf studios + home dropzone: one open(),
  stopPropagation, input.value reset, rejected onFiles -> visible fa status.
- Compressor end-to-end: status, per-file try/catch, HEIC fa/en message,
  toBlob null/type-mismatch rejects, before/after sizes+dims, debounced live
  re-encode w/ sequence guard, labeled download/ZIP, PNG quality note +
  switch-to-WebP, URL revoke. gif-maker now REAL GIF (LZW, <=30 frames,
  <=480px, fixed palette) not contact sheet. Audit: image 100 ids, pdf 63
  ids, every id has render branch, no dead data-* buttons (vm audit pass).
- Menus: sidebar category click expands/collapses (one open, chevron,
  aria-expanded), 'all' link inside submenu -> category hub; mobile drawer
  closes on nav/scrim, RTL logical props, collapsed labels clean.
- Bot connection (miniapp side): continue-in-bot button every tool page ->
  t.me/AnjaminoToolsBot?start=tool_<id>; send-result via tg.sendData
  {tool,result} else copy+toast; deep links ?tool=, ?start=tool_x,
  start_param tool_x; handoff ?handoff=<token>&tool= parsed to
  sessionStorage + banner + sendData {action:'handoff_download'} (honest:
  no fake download). GATEWAY TODO (rev26): handle /start tool_<id> and
  web_app_data {tool,result}/{action:handoff_download}; sendData only works
  from keyboard-button WebApp, not menu/inline button.
- Instant wave: miniapp/instant-studio.js ports all 229 tgcloud instant
  engines; CATALOG_TO_INSTANT maps 256 catalog ids (Text 53/61, Dev 70/91,
  Data 11/25, Design 26/33, Utilities 68/79, Business 14/23, Social 5/17,
  Security 9/20) with editor UI (live run, copy, send-to-chat, download,
  markdown/csv/json/regex/gradient specials). Phone total now 419/552 ids
  (image 88 + pdf 63 + instant 256 + social overlap; pdf worker-msg ids
  included). Still worker-only: Media 40, Files 12, rest.
- Tests: node --check all miniapp JS, HTTP 200 all assets, vm audits.
  No headless browser / live Telegram test yet — Mohammad smoke test next.
  miniapp-dist.zip rebuilt; Cloudflare deploy = parent browser step.

## Gateway rev26 — Mini App bridge (2026-12-19)
- New `tgcloud/lib/catalog.js`: generated bridge for all 552 catalog ids
  (categoryFa, input kind, bot tool id, title, status); 532 map to a bot
  engine (instant/text/worker), 20 unmapped = excluded/mini-app/secure-local
  (honest guidance + Mini App button). Reverse map BOT_TO_CATALOG.
- `/start tool_<catalogId>` opens the tool in-bot: instant tools prompt
  (await_tool) or run immediately when no args needed; text tools prompt;
  business/barcode/QR prompt via await_text; file tools set
  `await_catalog:<user>` so the next file panel puts that tool first (▶️);
  every card carries a `?tool=<id>` Mini App deep-link button.
- `web_app_data` handled after membership gate: `{tool,result}` replies
  with the result text + continue buttons; `{action:'handoff_download',
  token,tool}` resolves `handoff:<token>` setting or numeric input id,
  verifies ownership, and reopens the file panel with the chosen tool
  first; unknown/expired handoff asks to resend (no fake download).
- Deep-link buttons: file/text panel (first tool), param screen, done
  card, search results (first 2 mapped), recent/instant prompt+result,
  category page. `/app <catalogId>` deep-links too.
- Audits: node --check all gateway JS; named-import audit clean;
  callback-once guard unchanged (check:member/fav answered once);
  membership gate intact before /start payload and web_app_data.
- Deployed expected-revision 25 -> revision 26 (app9169014267);
  migrate-status db_changes [] ; webhook in_sync true, pending 0.
- Note: sendData only reaches bot from reply-keyboard WebApp button;
  inline/menu WebApp opens use ?tool= deep links + /start tool_<id>.

## Mini App access gate + per-account database (2026-12-19)
- Owner: close access from outside the Mini App to the bot; every Mini App
  user has their own database/account matching their Telegram account.
- Gate in miniapp/app.js: requires Telegram WebApp initData (non-empty) with
  initDataUnsafe.user.id > 0. Otherwise only fa/en locked screen
  («از داخل ربات بازش کن») + https://t.me/AnjaminoToolsBot button renders;
  sidebar/topbar/footer cleared, palette/route guarded, catalog.json NOT
  fetched. ?dev=1 honored ONLY on localhost/127.0.0.1/::1 (dev account);
  production ?dev=1 stays locked. Pre-paint in index.html resolves the user
  id from tgWebAppData hash and reads only that account's theme/language.
- Per-account local DB namespace anjamino:<telegramUserId>:* — account
  record, favorites, recent, history, settings, lang, recent-files, handoff
  (session). Legacy anjamino-* keys migrate ONCE into the first authorized
  account (missing keys only), then legacy keys are deleted so a second
  account on the same device cannot inherit them. Erase/local-bytes touch
  only the current account namespace. Settings account card: Telegram name,
  @username, ID, separate-data note.
- Gateway rev27: inline_query now checks mandatory @mamadeve membership like
  message/callback (was a bypass); /start tool_<id> + web_app_data already
  ran after the membership gate in message handler. Worker endpoint stays
  secret-authenticated; no public/external API added. Deployed expected
  revision 26 -> 27 (app9169014267), migrate-status db_changes [],
  webhook in_sync true, pending 0.
- Tests: VM gate/storage suite PASS (outside locked + no fetch, production
  ?dev=1 locked, forged empty-initData locked, localhost dev authorized,
  legacy migration, second-account isolation); node --check all miniapp +
  tgcloud JS PASS; local HTTP 200 all miniapp assets incl. vendor .mjs.
- HONEST LIMIT: client gate is NOT server authentication. Anyone can forge
  initData in a modified client; real auth needs a backend endpoint that
  validates initData HMAC with the bot token (and membership) before serving
  data/APIs. No such endpoint exists yet; bot-side web_app_data still only
  arrives via Telegram and is membership-gated.
- miniapp-dist.zip rebuilt; Cloudflare Pages deploy = parent browser step.
- Fonts (2026-12-19): self-hosted variable woff2 in miniapp/vendor/fonts/
  (Vazirmatn-Variable v33.003 111KB fa-first stack, InterVariable +
  InterVariable-Italic v4.1 en-first stack, @font-face font-display:swap,
  system-ui fallbacks, preload normal faces, OFL texts included).

## Mini App gate fix + menu button (2026-12-19, gateway rev28)
- BUG (Mohammad screenshot): locked screen INSIDE Telegram Desktop from
  the bot inline WebApp button. Cause: gate required non-empty
  tg.initData + initDataUnsafe.user; some Desktop/inline launches expose
  empty initData (and the SDK script can fail to load entirely).
- FIX miniapp/app.js: accept ANY Telegram launch signal — user from
  initDataUnsafe (even with empty initData), user parsed from tg.initData,
  user parsed from tgWebAppData hash/query param, tg.platform != unknown,
  or tgWebAppPlatform/tgWebAppData param. No user => opens under anonymous
  namespace anjamino:tg-anon-<platform>:* ; when a real account later
  appears on the device, anon data migrates in (missing keys only) and
  anon keys are removed. start_param also parsed from hash initData.
  tg.ready/expand wrapped in try/catch. index.html pre-paint mirrors the
  anon namespace for theme/lang.
- Still locked truly outside Telegram: SDK platform=unknown, no SDK,
  router hash only, production ?dev=1, forged empty WebApp object.
- Tests: 13-case VM gate suite PASS (outside x5 locked; Desktop platform-
  only, unsafe-user, initData user, hash user, hash platform, hash data
  no-user, query platform, localhost dev authorized with right ids);
  node --check app.js/ui.js/message.js PASS; import audit PASS.
- Menu button: ensureMenuButton() in tgcloud/lib/ui.js calls
  api.setChatMenuButton({chat_id, menu_button:{type:'web_app',
  text:'🧰 انجامینو', web_app:{url:MINIAPP_URL}}}) on every /start
  (best-effort, never blocks). BotFather global menu button documented
  in docs/BOTFATHER.md.
- Gateway deployed expected-revision 27 -> revision 28 (app9169014267);
  migrate-status db_changes []; webhook in_sync true, pending 0.
- miniapp-dist.zip rebuilt (17 files, 1.7MB). Cloudflare Pages deploy of
  the gate fix = parent browser step; until then production still locks
  Desktop inline launches.

## Image editor rebuild — jellykit Image Cropper anatomy (2026-12-19)
- Owner sent side-by-side screenshots: original Image Cropper vs ours
  (dropzone + quality only, no preview). Rebuilt photoEditor in
  miniapp/image-studio.js as a full editor shell matching the original:
  top bar (category icon, Images/tool title, star favorite wired to ctx,
  Related anchor, undo/redo, Save, Export, mint Local pill), blue tip
  banner (dismissible), left vertical tool rail (select, crop, adjust,
  effects, text, rect, circle, arrow, line, pen, eraser, grid, layers,
  bg; active = lavender), center dark canvas stage with image preview,
  white crop box + 8 handles (L corners, edge bars) + thirds grid +
  dimmed outside, zoom pill bottom-center (− 25/50/100/200% + fit + %),
  right panel for crop exactly like original (Aspect ratio chips
  Free/Original/1:1/4:3/3:2/16:9/4:5/9:16, Rotate & flip icon buttons,
  Straighten slider, Perspective Vertical/Horizontal sliders, Reset/Done,
  hint) + compact export format/quality row, status bar
  (dims → crop dims · size · zoom% | runs locally).
- Working: crop drag/move/aspect-lock, rotate/flip, straighten +
  perspective (skew approx) baked on Done/Export, adjust sliders,
  effects grid, text click-to-place, shapes/pen/eraser on annotation
  layer, grid guides + tiles ZIP, layers toggle/clear/flatten, bg
  padding, resize, undo/redo (Ctrl+Z/Y), space/select pan, ctrl-wheel
  zoom, Save = localStorage project + restore chip, Export PNG/JPG/WebP.
- Reused for photo-editor, image-crop, rotate, flip, transform,
  batch-rotate/crop, image-filters/effects, add-text-to-image and all
  FX preset ids (open in effects with preset applied). app.js viewTool
  renders editorIds bare (no generic toolhead/panel; related/popular +
  bot CTA below), ctx gained isFav/toggleFav. fa RTL / en LTR; mobile:
  rail becomes horizontal strip, panel below stage.
- Tests: node --check all miniapp JS; jsdom harness (canvas stubs):
  editor renders top/tip/rail(14)/chips/sliders/zoom/status, file load
  1085×1449 fit 38%, 1:1 aspect -> 1085×1085, all 10 panels render,
  rotate/Done/undo/redo/zoom100/star/export download OK; audit all 100
  image ids render non-empty fa, 0 fail; HTTP 200 all assets.
  No headless browser on VM: live visual check by Mohammad after deploy.
- miniapp-dist.zip rebuilt (17 files, 1.7MB). Cloudflare Pages deploy =
  parent browser step.

## Deploy confirmed (2026-12-19 ~04:17 Tehran)
- Gate fix + menu button build AND image-editor rebuild both deployed to Cloudflare Pages production https://anjamino.pages.dev/ (browser-verified: loads, locked screen outside Telegram). Mohammad was asked to test cropper inside bot vs original; his verdict pending — do not claim parity before it.

## Copy-exact wave (2026-12-19, owner: copy-paste feature by feature, all categories)
- Fetched live jellykit.site tool pages; new `miniapp/copy-studio.js` copies tool anatomy exactly (top bar category/title/star/Related/Save/Export/Local, blue tip banner, left tool rail, center workspace, right settings panel, status bar) with fa labels + Anjamino branding.
- Wave 1 tools with working on-device engines: pdf-editor, pdf-studio, screenshot-studio, csv-studio, json-studio, invoice-generator, qr-generator (vendored qrcode-generator), audio-trimmer, markdown-editor, regex-tester, gradient-generator. jsdom render audit 11/11 PASS.
- Next: continue category by category until 552 covered, commit per wave.
- Wave 2: copied jk anatomy (top bar/tip/workspace/right related panel/status bar) now wraps EVERY tool page (all 12 categories, 552 tools); image editor + copy-studio keep full editor layout. Engines: image 100, pdf 63, instant 256 mapped, copy-studio 11; remaining worker/excluded/secure-local show honest bot route inside copied UI.
- Wave 3 (2026-12-19): media-studio.js 40/40 Media on-device (WebAudio WAV, canvas waveform/spectrogram, video captureStream/MediaRecorder webm, GIF89a LZW encoder, recorders); files-studio.js 32/32 Files+Privacy&Security (zip writer/reader, magic/hex/duplicates, WebCrypto AES-GCM, TOTP, SSH/RSA keys local); bespoke-studio.js 53 Utilities/Business/Social bespoke (timers/stopwatch/pomodoro/world-clock/QR scan/barcodes, 8 document builders + 14 calculators, social canvas editor all platform sizes). Wired in index/app as editors, badge phone. Commits 9777b4e, bb24a5b, 07e7f3f. Deploy zip = parent browser step; live visual check by Mohammad pending.

## Gateway rev29 catalog fix (2026-12-19)
- Worker claim failed: lib/catalog in manifest list but source never uploaded, and runner load_sources() omitted it (lib/ui imports it).
- Fix: deployed lib/catalog source (expected rev28 -> rev29, migrate empty, webhook in sync) + runner modules now [schema, lib/catalog, lib/ui, endpoints/worker]; worker restarted, claim polls clean (empty queue).
- Lesson: new gateway module must be in changed_sources AND runner load_sources if ui/worker chain imports it.

## Copy-exact wave 4 — Text/Developer/Data/Design/Utilities bespoke (2026-12-19)
- textdev-studio.js: Text 61/61 + Developer 91/91 bespoke jellykit anatomy
  (top/tip/workspace+rail/right panel/status), fa/en, on-device engines
  (markdown/LaTeX preview, counters, line/extract/case/fancy, diff,
  formatters/converters, hash/JWT/UUID, regex/cron/subnet/chmod/semver,
  curl/mock/references, playgrounds sandboxed, HTTP client CORS-bound).
  Limits: LaTeX no TeX compile, YAML subset, SQL dialect cosmetic.
- datadesign-studio.js: Data 25/25 + Design 33/33 (CSV/JSON studios,
  chart SVG/PNG, statistics; color/palette/gradient/contrast/CSS
  generators/SVG/font inspector, live preview copy/download).
- utilities-studio.js: remaining Utilities 65 (14 already bespoke +
  qr-generator now bespoke here = 79/79 Utilities bespoke total):
  scientific calculators (safe parser), converters, finance/date/random,
  BMI/calorie/fuel/electricity/pace, QR 8 types.
- Wired index.html + app.js editor/badge routing before copy/instant.
  Tests: node --check all miniapp JS; child jsdom/DOM audits fa+en all
  275 ids render (152+58+65), interaction passes; HTTP 200 assets.
  miniapp-dist.zip rebuilt 25 files. Cloudflare deploy = parent browser
  step; Mohammad live visual verdict pending — do not claim parity yet.

## Menu button text fix (2026-12-19, gateway rev30)
- Phone screenshot: menu button text '🧰 انجامینو' overlapped input placeholder. Changed setChatMenuButton text to short 'Open' in tgcloud/lib/ui.js ensureMenuButton; deployed rev29->30, migrate empty, webhook in sync. Applies on next /start per chat; BotFather title also 'Open' in docs.

## Liquid Glass theme (2026-12-19)
- Default design style now iOS Liquid Glass (`data-theme-style="liquid"`):
  colourful wallpaper, frosted glass (backdrop blur+saturate), specular
  highlights, spring menu/card/button motion, iOS sliders/switches/
  segmented tabs, glass sidebar/topbar/palette/editors/toasts/scrollbars.
- Toggle to classic Jellykit (`jelly`) in sidebar, topbar 🫧, and Settings
  style cards; persisted per Telegram account (`settings.style`), dark/light
  still independent. Boot script applies before paint (no flash).
- miniapp-dist.zip rebuilt (25 files, 2.0MB); Cloudflare deploy = parent step.

## Mobile size repair after Liquid Glass (2026-12-19)
- Mohammad: all sizes messy on phone. Added mobile CSS layer in miniapp/styles.css (860/430/390/360px): no horizontal scroll, drawer min(86vw,320px), compact topbar (category crumb hidden <=430), 2-col cards, settings theme cards grid, 16px inputs (no iOS zoom), 40-48px tap targets, editor rail/panel/zoom/slider sizing, safe-area padding, hover transforms off on touch.
- Tests: node --check all miniapp JS, CSS brace balance, width arithmetic 360/390/430, HTTP 200. No headless browser; live phone check pending.
- miniapp-dist.zip rebuilt; Cloudflare deploy = parent browser step.
- 2026-12-19 card/RTL-menu repair: Liquid pill-button rule made button.card oval; cards now 23px iOS radius both themes mobile, drawer/submenu direction-aware smooth spring (no overshoot). miniapp-dist.zip rebuilt 25 files; Cloudflare deploy = parent step.

- Liquid Glass v2 + lazy studios + compact catalog (2026-12-19): deeper glass/springs/wallpaper, studios lazy-load via studio-map.js (upfront JS -1.23MB), catalog 206KB->89KB, _headers cache, build-dist.sh.

## Liquid Glass v3 — real refraction (2026-12-19)
- Owner: v2 too artificial, wants real glass. `miniapp/glass.js`: per-size lens displacement map (neutral centre, rim bend) + SVG feDisplacementMap backdrop-filter with chromatic channel split (R/G/B scales 1.09/1.0/0.91), pointer specular. Chromium only (incl. Telegram Android WebView); Safari/other keep blur fallback. Cards capped 18 + IntersectionObserver, half-res maps, filter cache bound 48.
- CSS: clearer fill (less milky), chromatic rim, calmer wallpaper.
- Deploy bundle rebuilt; Cloudflare upload is parent browser step. Live visual check on phone needed — if WebView ignores url() backdrop, it silently stays blur.

## Liquid Glass v4 — authentic iOS material on original UI (2026-12-19)
- Owner: combine authentic iPhone Liquid Glass (best project) with our
  original UI. Ported @vepando/liquid-glass-react model vanilla in
  miniapp/glass.js: squircle bezel h(t)=(1-(1-t)^4)^1/4*thickness,
  Snell n=1.5 ray trace (256 samples, scale=2*max), SDF normal map
  vector -normal*magnitude, specular rim map (1.2px Gaussian edge +
  inner line + exp glow, |normal.light|^1.6, plus-lighter), tint mask
  25% edge -> 100% plateau, dispersion 0.07 three-pass. Blink gets
  displacement; WebKit/Gecko frosted fallback (blur+tint+specular).
- CSS v4: wallpaper overload removed, original Jellykit paper + faint
  pastel wash, flush sidebar/topbar/footer layout restored, cards 20px,
  iOS26 switch 51x31 / slider / menu / tabbar. Theme toggle, mobile
  off-canvas, RTL switch/menu fixes preserved.
- Tests: node physics (bezel18 max offset 7.4px scale 14.8, plateau 0),
  node --check all JS, CSS braces balanced, HTTP 200, dist rebuilt
  26 files 2.03MB. Cloudflare deploy = parent browser step; live phone
  visual verdict pending.
- Default language Persian on first load (2026-12-19): app.js no longer derives 'en' from Telegram language_code; saved per-account choice still wins. Mobile drawer explicitly anchored right in fa/RTL, left in en/LTR.

## Unified UI — style toggle removed (2026-12-19)
- Owner: remove separate Liquid Glass entirely. No style switcher in sidebar/topbar/settings; `settings.style`/`data-theme-style` removed (legacy key deleted on load). Glass material integrated into the single UI; light/dark/system remains. miniapp-dist.zip rebuilt; Cloudflare deploy = parent step.

## Correction — Liquid Glass removed, classic kept (2026-12-19)
- Owner clarified: Liquid Glass itself was to be removed and the classic
  Jellykit UI kept (previous step kept glass, removed only its toggle).
- Removed miniapp/glass.js + script tag, all liquid material/styles;
  classic styles restored. No style toggle. Kept: fa default, drawer
  right in fa, mobile 360/390/430 fixes, RTL switch (direction:ltr),
  lazy studios + compact catalog. Cloudflare deploy = parent step.
- Follow-up same day: do NOT delete Liquid Glass from project. Parked in
  parked/liquid-glass/ (glass.js + liquid-glass.css + README), not loaded,
  not in dist zip; classic UI active. Owner will integrate differently later.

- Liquid Glass lite: authentic refraction only topbar/open drawer/palette/toast + CSS sheen primary/switch/slider; classic UI otherwise; parked original kept. Deploy = parent browser step.

## Public Mini App test (2026-12-19)
- Mini App temporarily PUBLIC: PUBLIC_ACCESS=true in miniapp/app.js, guest per-browser account outside Telegram, Telegram account inside. Flip to false to restore lock. Bot @mamadeve membership gate UNCHANGED.
- Gateway rev31: /tools shadow fix, instant empty-result prompt, /uuid@/password group form. Webhook in sync, migrate empty.
- Audit fixes: slider --fill sync + 28px hit area, dark contrast, drawer close animation/scrim, switch focus/labels, fa letter-spacing, color-scheme, tg colorScheme/disableVerticalSwipes/BackButton-once, #related scroll, TOTP QR lowercase qrcode + files dep, _headers studio-map/glass, router decode guard.
- Remaining audit backlog: dispose on route change (camera/timers), studio draft namespace/erase-all, vendor promise cache clear, await-state collisions, param index guards, search/favorites 4096 length, inline empty results, catalog kind misroutes (7), qr.generate search missing.

## Cloud-test bug wave (2026-12-19)
- Fixed: bidi punctuation (bdi isolate), faster fades, sidebar bottom clip, settings width/switch/account, slider fill/RTL/disabled, related merged grid, QR search relevance/icons, footer/EN-search wrap, scroll-top instant, compressor empty compare/broken imgs/aspect-lock pill, QR wifi icon/dropdown/hex/checkbox/caption, word-counter Flesch clamp/empty counts/stat width. Zip rebuilt 26 files; Cloudflare deploy = parent browser step; visual retest pending.

## Glass halo softening (2026-12-19)
- Owner screenshots: bright specular halo around topbar + drawer too strong, esp. dark. Softened: --lg-rim alphas ~halved (dark ~1/3), specular overlay opacity .45/.28 dark, pointer radial .12, specular map edge/inner/glow coefficients cut + wider falloff, tint-mask edge 25%->55% (rim less clear/bright), borders/inset highlights cut, backdrop brightness boost removed, saturate 165->140. Light glass kept. Zip rebuilt 26 files; deploy = parent browser step; phone visual check pending.

## Glass halo removed from topbar+drawer (2026-12-19)
- Owner: halo is extra entirely. glass.js no longer targets #topbar or
  #sidebar.open (no refraction/specular/tint layers there); CSS: subtle
  frost only (blur+saturate160, --lg-tint), plain var(--edge) border,
  no white rim/inset highlight; drawer inner active row/icons/search
  rims also removed. Palette/toast keep glass. Zip rebuilt; deploy =
  parent browser step; phone visual check pending.
- Topbar redesigned clean/simple same wave: 52px flat frost bar, hairline edge, borderless ghost buttons, SVG line icons (menu/sun/moon/gear) replacing emoji, softer local pill.

## Settings Telegram profile photo (2026-12-19)
- Settings account card now uses Telegram WebApp user photo_url (https-only validated, referrerpolicy=no-referrer) as round profile picture; initials avatar (first+last name letters) underneath as fallback when no photo or image fails to load. Guest/anon/dev keep initials. Zip rebuilt 26 files; Cloudflare deploy = parent browser step; phone visual check pending (photo_url only sent when Telegram exposes it).

## Full audit wave (2026-12-19, after mobile search 6f42e7e)
- audit/render-all.cjs + audit/deep.cjs (jsdom, NODE_PATH): 552/552 fa+en render, 0 crash/empty/dup-id/unnamed; route pass 552/552; clicks no app errors. Limits: stubs, no uploads, no visuals.
- Fixed cloud samples: AVIF honesty, editor empty/zoom/shapes, resizer ghost, PDF compress/split/viewer + wrapper-unhide bugs (draw stage, text copy/download), media empty/tone/metronome, calculator RTL, compound/loan fa money, pomodoro ring/settings, friendly studio crash messages, screenshot swatch labels.
- NOT committed here: tgcloud/endpoints/worker.js broadcast work by sibling agent — keep separate.
- Next: deploy zip, cloud retest sampled tools + phone visual, then continue category sampling.

## Broadcast cleanup (2026-12-19, owner request)
- One-time update broadcast reached 5 of 8 users (rev33); owner then asked to delete last 50 messages both sides in those 5 chats. New worker action `broadcast_delete_recent` (rev34): anchors on stored message ids, reaction-probes upward to real chat top (linear scan, sparse-gap safe), deletes downward, idempotent done-markers in settings (rerun skips; force only deliberate).
- Result: 75 messages deleted total. Chat A: exact last 50 (ids 181-230, all succeeded). Other 4 chats had <50 deletable messages: attempted every id from top (28/55/69/87) down to 1; deleted 8/2/10/5, rest already-deleted gaps or user messages Bot API cannot delete (old). No new messages sent; remaining 3 users got nothing.
- Owner then asked delete ALL messages both sides in those 5 chats. Extended `broadcast_delete_recent` with `all=true` (rev35, then rev36 anchorless-scan fix): every id from chat top down to 1 attempted, separate one-time `broadcast_delete_all:` markers, rerun skips (verified). This pass deleted 145 more (143/1/1/0/0; tops 231/232/233/69/87, lowest tried 1 in all). Cumulative with last-50 pass: 220 deleted. Remaining ids are already-deleted gaps or user messages Bot API cannot delete. No new messages sent.

## Asset channel + approved update broadcast (2026-12-19)
- Private asset channel (owner invite link in chat; bot admin): new
  `handlers/channel_post.js` captures sticker/GIF file_ids into settings
  (`asset_sticker_file_id`, `asset_gif_file_id`, `asset_media_library`),
  never replies in channel. Webhook allowed_updates now includes
  channel_post, in sync. Gateway rev37.
- Approved update text (owner, middle tone) is in `broadcast_update`
  caption; banner photo + buttons, then sticker (and GIF if stored) after,
  message_ids (incl. sticker/gif) stored in broadcast markers.
- DONE 2026-12-19: owner reposted sticker, asset_status has_sticker=true
  (library 1 sticker, no GIF). broadcast_update id `update-2026-12-19b`
  sent to all 8 users (sent 8, failed 0, skipped 0), sticker after banner;
  message_ids incl. sticker stored (broadcast_status marked 8, no-id 0).

## Bot ↔ Mini App bridge (2026-12-19, gateway rev38)

- `tgcloud/endpoints/bridge.js` + `lib/handoff.js` + `lib/panel.js`: verified initData user, @mamadeve gate, 24h user-bound handoff tokens.
- Bot file/text/output panels carry `?tool=<id>&handoff=<token>`; Mini App can download the file in 768KB chunks (20MB cap) and inject it into the tool, run it in the bot worker, or reopen the bot panel.
- Mini App result/file -> bot chat: `send_result` (50k chars) and chunked `upload_*` (20MB) create an input row + continue-tools panel in chat.
- Every tool deep-links both ways (`/start tool_<id>`, `?tool=<id>`, bridge `open_tool`); favorites/recent/latest files+jobs sync via bridge `state`.
- Cloudflare Pages `_worker.js` proxies `POST /api/bridge` to `https://app9169014267.tgcloud.ai/api/bridge` (initData Authorization forwarded, validated server-side).

- 2026-12-19 handoff UX: continue-in-Mini-App forces exact selected tool route (stale hash ignored), auto transfer popup «در حال انتقال فایل» asks phone vs cloud; phone >200MB warns data usage, smaller proceeds without warning, cloud runs bot worker. Gateway rev40; zip rebuilt, Cloudflare deploy = parent browser step; phone live test pending. Note bridge/Bot API file cap remains 20MB so >200MB warning is guard logic.

- 2026-12-19 phone-transfer fix: popup worked but phone transfer appeared to do nothing. Real endpoint test via tgcloud run: state+handoff_chunk OK (photo.jpg 89329B, mime null). Fixes in miniapp/app.js: 256KB chunks, unicode-safe initData btoa, 5xx bridge fallback to Serverless, mime-by-extension, inject waits for lazy studio input + DataTransfer/defineProperty/drop fallbacks, popup keeps error+retry (never silent). Zip rebuilt; Cloudflare deploy = parent browser step; phone retest pending.
- 2026-12-19 fresh-photo handoff error: token/input were valid (input 38, photo.jpg 89329B, 24h expiry; bridge handoff_info+handoff_chunk returned full file in live tgcloud run). Root cause was client response unwrapping: HTTP tgcloud wraps returns as {ok:true,result:{...}} (Serverless may nest result again), but unwrapBridge only unwrapped {data:{...}}, so info looked empty (anjamino-file/no size) and chunk data_b64 was invisible -> locally misreported expired. Fix miniapp/app.js recursive result/data unwrap + tgcloud error fields; empty/incomplete chunk is bad_response, not expired. Zip rebuilt; Cloudflare deploy = parent browser step; phone retest pending.
- 2026-12-19 Mini App takeover closes bot window: when phone processing actually starts (Mini App `handoff_miniapp` after successful inject/download, or final `handoff_chunk` EOF as fallback for cached Mini App), bridge cancels any active bot job for that input, deletes its progress card + the panel that carried the handoff button (panel_message_id now stored on token: panel/callback/done-card), and sends exactly one notice «🧰 کارت داره توی مینی‌اپ انجام می‌شه رفیق». Idempotent per token (`miniapp_notice:<token>` marker). Cloud choice keeps bot progress. Gateway rev41; zip rebuilt, Cloudflare deploy = parent browser step; phone live test pending.

- 2026-12-19 handoff notice reliability + panel: bot notice marker only done after Telegram accepts send (send-first, 3 tries, stale pending retry, Mini App awaits/retries handoff_miniapp); handoff phone button green «پردازش روی گوشی خودت انجام می‌شه»; studio loading skeleton windows removed (text only). Gateway rev42; zip rebuilt, Cloudflare deploy = parent browser step; phone live test pending.

## Bot overhaul rev43 (2026-12-19)
- Gateway rev43 live, migrate empty, webhook pending 0.
- Menus: 12 catalog categories with counts, paginated tool buttons (12/page, recent:<id>), cleaner welcome/tools.
- Search: searchCatalog over all 552 FA/EN aliases.
- Catalog mappings/kinds fixed; dead text tools implemented; callback-once; handoff token hardening; Persian errors.

## Continue button visibility rev44 (2026-12-19)
- Owner rule: hide «ادامه در مینی‌اپ» until a tool is selected. File/text tool panel and back panel no longer fall back to first tool; selected-tool, param, and done panels keep the button first/full-width. Recovery/continue copy also omits Mini App continuation when no tool is selected.
- Gateway rev44 live (expected-revision 43), migrate empty, webhook in sync pending 0. Syntax check all gateway JS passed.

## PDF continue exception rev45 (2026-12-19)
- Owner exception: PDF files show «ادامه در مینی‌اپ» before tool selection, routing to PDF Studio (`pdf-studio`) with the file handoff token; back panel same. Other kinds still hide it until a tool is selected.
- Gateway rev45 live (expected-revision 44), migrate empty, webhook in sync pending 0. Syntax check all gateway JS passed.

## Mini App-first downloads (2026-12-19)
- Owner rule: starting in the Mini App, work finishes in the Mini App; exports use Telegram native `WebApp.downloadFile` (blob parked 1h on Mini App `/api/file` edge-cache route in `_worker.js`, unguessable token, 50MB cap), never the bot chat — including bot-handoff files. Secure-local never uploads.
- A file/result goes to the bot ONLY on explicit send/continue-in-bot tap; then bot resumes from that stage (upload + continue panel / open_tool).
- Zip rebuilt; Cloudflare deploy = parent browser step; phone live test pending (native download prompt).

- 2026-12-19 PDF audit: detached-anchor downloads fixed in all studios (Telegram export/save), Persian watermark canvas-rasterized + live preview, stamp tools pick→preview→Apply, images-to-pdf fit clip, savePdf status, organizer odd/even non-destructive, native download gated inTelegram+8.0.

## MTProto large-file path (2026-12-19, gateway rev46)
- Owner approved connecting MTProto. Existing locked api_id/api_hash config
  found and reused (never echoed); Anjamino keeps separate session
  (`worker/.mtproto-session*`) and bot-token file (`worker/.bot-token`),
  both gitignored. Telethon 1.46 installed in worker venv.
- Runner: input >20MB (≤2GB) or file_id-less output re-entry downloads via
  MTProto chat/message id with progress; output >50MB (≤2GB) uploads via
  MTProto send_file + gateway `register_output` (continue-tools reuse via
  source_message_id). Small files keep chunked Bot API path.
- Gateway rev46 live: claim meta carries chat_id, register_output action,
  download_chunk USE_MTPROTO error. Migrate empty, webhook pending 0.
- BLOCKER: `worker/.bot-token` (Anjamino bot token) not present — api
  credentials alone cannot log in as @AnjaminoToolsBot. Job 35
  (video.compress, large file) claimed and failed with Persian guard
  message. Secure-capture the bot token into that locked file, restart
  worker, then Mohammad resends / job requeued for live >20MB test.

## MTProto live (2026-12-19 ~09:35 Tehran, gateway rev47)
- Owner explicitly supplied the Anjamino bot token in chat for the locked
  file (his choice, same pattern as compression bot; value never echoed/
  logged/memory). Written to `worker/.bot-token` chmod 600, gitignored;
  session file chmod 600.
- PySocks was missing in worker venv (proxy env set) — installed; without
  it MTProto connect fails ModuleNotFoundError socks.
- MTProto login verified as @AnjaminoToolsBot. Worker restarted clean.
- New secret-only gateway action `requeue_job` (failed -> queued only);
  gateway rev47 live, migrate empty, webhook pending 0.
- Job 35 (large video.compress) requeued: MTProto download OK, compressed,
  done 100% — output delivered in bot chat. Job 36 (same retry attempt)
  left failed to avoid duplicate output. Large-file path is LIVE.

## Maintenance mode — 2026-12-19 21:25 Tehran (Mohammad)
- Both bots OFF for update: Anjamino gateway rev48, compression rev21.
- `tgcloud/lib/maintenance.js` MAINTENANCE=true in both projects; message/callback (+inline Anjamino) short-circuit before membership/jobs; only reply = update photo (`assets/maintenance-update.jpg`, file_id in settings `maintenance_photo_file_id` per bot) + caption «🛠 ربات داره آپدیت می‌شه رفیق، یه کم دیگه برگرد», text fallback.
- VM workers stopped; watchdogs `anjamino-worker-watchdog` + `compress-bot-worker-watchdog` disabled.
- Turn back on: MAINTENANCE=false both, redeploy, restart workers, re-enable watchdogs.
