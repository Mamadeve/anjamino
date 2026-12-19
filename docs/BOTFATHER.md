# BotFather profile — Anjamino

- Display name: `انجامینو | Anjamino`
- Username: `@AnjaminoToolsBot`
- Tagline: `بفرست، انجامش می‌دم.`

## About

```text
بفرست، انجامش می‌دم. جعبه‌ابزار هوشمند فایل، عکس، PDF، ویدیو و متن.
```

## Description

```text
🧰 انجامینو، جعبه‌ابزار هوشمند توئه.

فایل، عکس، PDF، ویدیو، صدا یا متن بفرست؛ خودش نوعش رو تشخیص می‌ده و ابزار مناسب رو پیشنهاد می‌کنه.

فشرده‌سازی، تبدیل فرمت، ویرایش، استخراج، ساخت QR و صدها کار دیگه، بدون نصب برنامه و بدون گشتن بین سایت‌ها.

بفرست، انجامش می‌دم.
```

## Commands

```text
start - شروع و راهنمای سریع
tools - مشاهده همه ابزارها
search - جستجوی ابزار
calc - ماشین‌حساب و ابزار سریع
text - ابزارهای متن
dev - ابزارهای توسعه‌دهنده
invoice - ساخت فاکتور فارسی
barcode - ساخت بارکد
qr - ساخت QR
favorites - ابزارهای محبوب
history - کارهای اخیر
cancel - لغو کار در حال انجام
help - راهنما و پشتیبانی
```

## Menu button (Mini App)

The gateway sets the per-chat menu button on every `/start`
(`setChatMenuButton`, rev28): text `Open` (short, so it does not overlap the input placeholder on phones), Web App
`https://anjamino.pages.dev/`. To also set it globally for new chats
before their first `/start`, in BotFather:

```text
/mybots → @AnjaminoToolsBot → Bot Settings → Menu Button
→ Configure menu button → URL: https://anjamino.pages.dev/
→ Title: Open
```

Also add `app - باز کردن مینی‌اپ` to the command list above if applying
commands manually.

## Privacy note

```text
فایل‌ها فقط برای انجام همان کار پردازش می‌شوند و بعد از تحویل نتیجه یا انقضای کار حذف می‌شوند.
```
