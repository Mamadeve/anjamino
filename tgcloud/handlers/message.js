import { api, db } from 'sdk';
import { desc, eq } from 'sdk/db';
import { favorites, inputs, jobs, settings, users } from '../schema.js';
import { detectFile, detectText, FILE_TOOLS, runTextTool, searchTools, TEXT_TOOLS } from '../lib/tools.js';
import { esc, favoritesText, formatSize, HELP, historyText, jobCard, KIND_LABEL, mainKeyboard, send, sendCard, toolKeyboard, TOOLS_TEXT, WELCOME } from '../lib/ui.js';
import { isMember, sendJoin } from '../lib/membership.js';
import { INSTANT_BY_ID, INSTANT_GROUPS, instantGroupsKeyboard, instantKeyboard, runInstant } from '../lib/instant.js';

const instantResult = (chatId, tool, input, args) => {
  try {
    return send(chatId, runInstant(tool.id, input, args));
  } catch (err) {
    return send(chatId, `❌ نشد رفیق.\n${err?.message || tool.usage}`);
  }
};

async function ensureUser(from) {
  const existing = await db.select().from(users).where(eq(users.telegram_id, from.id)).get().catch(() => null);
  if (!existing) {
    await db.insert(users).values({
      telegram_id: from.id,
      username: from.username || null,
      first_name: from.first_name || null,
      language: from.language_code || 'fa',
    }).run().catch(() => {});
  }
}

export default async function (message) {
  if (!message?.chat || !message?.from) return;
  const chatId = message.chat.id;
  await ensureUser(message.from);
  const text = (message.text || '').trim();
  if (!(await isMember(message.from.id))) {
    return sendJoin(chatId);
  }

  if (text && !text.startsWith('/')) {
    const toolKey = `await_tool:${message.from.id}`;
    const waitingTool = await db.select().from(settings).where(eq(settings.key, toolKey)).get().catch(() => null);
    if (waitingTool?.value && INSTANT_BY_ID[waitingTool.value]) {
      await db.delete(settings).where(eq(settings.key, toolKey)).run().catch(() => {});
      return instantResult(chatId, INSTANT_BY_ID[waitingTool.value], '', text);
    }
    const textKey = `await_text:${message.from.id}`;
    const waitingText = await db.select().from(settings).where(eq(settings.key, textKey)).get().catch(() => null);
    if (waitingText?.value) {
      await db.delete(settings).where(eq(settings.key, textKey)).run().catch(() => {});
      let spec = null;
      try { spec = JSON.parse(waitingText.value); } catch { /* ignore */ }
      if (spec?.tool) {
        const params = { ...(spec.params || {}) };
        if (spec.field === 'pattern') params.pattern = text;
        else if (spec.field === 'value') params.value = text;
        else params.text = text;
        const [row] = await db.insert(inputs).values({
          owner_telegram_id: message.from.id, chat_id: chatId,
          kind: 'text', text_value: text,
        }).returning().run();
        const [job] = await db.insert(jobs).values({
          owner_telegram_id: message.from.id, chat_id: chatId,
          input_id: spec.input ? Number(spec.input) : row.id,
          tool_id: spec.tool, params: JSON.stringify(params), status: 'queued',
        }).returning().run();
        const sent = await sendCard(chatId,
          jobCard({ id: job.id, toolId: spec.tool, stage: 'queued', percent: 0 }),
          { inline_keyboard: [[{ text: '🚫 لغو کار', callback_data: `cancel:${job.id}` }]] });
        if (sent?.message_id) {
          await db.update(jobs).set({ status_message_id: sent.message_id })
            .where(eq(jobs.id, job.id)).run().catch(() => {});
        }
        return sent;
      }
    }
    const memeKey = `await_meme:${message.from.id}`;
    const waitingMeme = await db.select().from(settings).where(eq(settings.key, memeKey)).get().catch(() => null);
    if (waitingMeme?.value) {
      await db.delete(settings).where(eq(settings.key, memeKey)).run().catch(() => {});
      const [top, bottom] = text.split('|').map((v) => v.trim());
      const [job] = await db.insert(jobs).values({
        owner_telegram_id: message.from.id, chat_id: chatId,
        input_id: Number(waitingMeme.value), tool_id: 'image.meme_caption',
        params: JSON.stringify(bottom ? { mode: 'meme', top, bottom } : { mode: 'meme', top }),
        status: 'queued',
      }).returning().run();
      const sent = await sendCard(chatId,
        jobCard({ id: job.id, toolId: 'image.meme_caption', stage: 'queued', percent: 0 }),
        { inline_keyboard: [[{ text: '🚫 لغو کار', callback_data: `cancel:${job.id}` }]] });
      if (sent?.message_id) {
        await db.update(jobs).set({ status_message_id: sent.message_id })
          .where(eq(jobs.id, job.id)).run().catch(() => {});
      }
      return sent;
    }
    const pdfKey = `await_pdf:${message.from.id}`;
    const waitingPdf = await db.select().from(settings).where(eq(settings.key, pdfKey)).get().catch(() => null);
    if (waitingPdf?.value) {
      await db.delete(settings).where(eq(settings.key, pdfKey)).run().catch(() => {});
      let spec = null;
      try { spec = JSON.parse(waitingPdf.value); } catch { /* ignore */ }
      if (spec?.tool) {
        const params = { ...(spec.params || {}) };
        if (spec.tool === 'pdf.organize') params.pages = text;
        else if (spec.tool === 'pdf.header_footer') {
          const [header, footer] = text.split('|').map((v) => v.trim());
          params.header = header || ''; params.footer = footer || '';
        } else if (spec.tool === 'pdf.bates') params.prefix = text === '-' ? '' : text;
        else if (spec.tool === 'pdf.encrypt') params.user_password = text;
        else if (spec.tool === 'pdf.decrypt') params.password = text;
        else if (spec.tool === 'pdf.change_password') {
          const [oldPassword, newPassword] = text.split('|').map((v) => v.trim());
          if (!oldPassword || !newPassword) return send(chatId, 'رمز فعلی و جدید رو با | جدا کن رفیق.');
          params.old_password = oldPassword; params.new_password = newPassword;
        } else params.text = text;
        const [job] = await db.insert(jobs).values({
          owner_telegram_id: message.from.id, chat_id: chatId,
          input_id: Number(spec.input), tool_id: spec.tool,
          params: JSON.stringify(params), status: 'queued',
        }).returning().run();
        const sent = await sendCard(chatId,
          jobCard({ id: job.id, toolId: spec.tool, stage: 'queued', percent: 0 }),
          { inline_keyboard: [[{ text: '🚫 لغو کار', callback_data: `cancel:${job.id}` }]] });
        if (sent?.message_id) {
          await db.update(jobs).set({ status_message_id: sent.message_id })
            .where(eq(jobs.id, job.id)).run().catch(() => {});
        }
        return sent;
      }
    }
    const key = `await_search:${message.from.id}`;
    const waiting = await db.select().from(settings).where(eq(settings.key, key)).get().catch(() => null);
    if (waiting) {
      await db.delete(settings).where(eq(settings.key, key)).run().catch(() => {});
      const found = searchTools(text);
      if (!found.length) return sendCard(chatId, 'ابزاری با این اسم پیدا نشد رفیق.', mainKeyboard());
      const rows = [];
      for (let k = 0; k < found.length; k += 2) {
        rows.push(found.slice(k, k + 2).map(([id, t]) => INSTANT_BY_ID[id]
          ? { text: t, callback_data: `inst:${id}` }
          : { text: t, callback_data: 'menu:tools' }));
      }
      rows.push([{ text: '🏠 منوی اصلی', callback_data: 'menu:home' }]);
      return sendCard(chatId, '<b>ابزارهای پیدا‌شده</b> 🔍\n\nیکی رو انتخاب کن:', { inline_keyboard: rows });
    }
  }
  if (text.startsWith('/qr')) {
    const payload = text.slice(3).trim();
    if (!payload) return send(chatId, 'متن یا لینک QR رو بعد از دستور بنویس؛ مثلاً: /qr https://t.me/mamadeve');
    const [row] = await db.insert(inputs).values({
      owner_telegram_id: message.from.id, chat_id: chatId,
      kind: 'text', text_value: payload,
    }).returning().run();
    const [job] = await db.insert(jobs).values({
      owner_telegram_id: message.from.id, chat_id: chatId,
      input_id: row.id, tool_id: 'qr.generate', status: 'queued',
    }).returning().run();
    const sent = await sendCard(chatId,
      jobCard({ id: job.id, toolId: 'qr.generate', stage: 'queued', percent: 0 }));
    if (sent?.message_id) {
      await db.update(jobs).set({ status_message_id: sent.message_id })
        .where(eq(jobs.id, job.id)).run().catch(() => {});
    }
    return sent;
  }
  if (text.startsWith('/placeholder')) {
    const parts = text.slice('/placeholder'.length).trim().split(/\s+/).filter(Boolean);
    const w = Math.min(4000, Math.max(16, parseInt(parts[0]) || 800));
    const h = Math.min(4000, Math.max(16, parseInt(parts[1]) || 600));
    const label = parts.slice(2).join(' ') || `${w}×${h}`;
    const [row] = await db.insert(inputs).values({
      owner_telegram_id: message.from.id, chat_id: chatId, kind: 'text', text_value: label,
    }).returning().run();
    const [job] = await db.insert(jobs).values({
      owner_telegram_id: message.from.id, chat_id: chatId, input_id: row.id,
      tool_id: 'image.placeholder',
      params: JSON.stringify({ width: w, height: h, text: label }), status: 'queued',
    }).returning().run();
    const sent = await sendCard(chatId,
      jobCard({ id: job.id, toolId: 'image.placeholder', stage: 'queued', percent: 0 }));
    if (sent?.message_id) {
      await db.update(jobs).set({ status_message_id: sent.message_id })
        .where(eq(jobs.id, job.id)).run().catch(() => {});
    }
    return sent;
  }
  if (text.startsWith('/noise') || text.startsWith('/pattern')) {
    const isNoise = text.startsWith('/noise');
    const arg = text.slice(isNoise ? 6 : 8).trim().toLowerCase();
    const modes = isNoise ? ['gray','color','film'] : ['dots','stripes','grid','checker','diagonal'];
    const faModes = isNoise ? { 'خاکستری':'gray','رنگی':'color','فیلم':'film' }
      : { 'خال':'dots','راه':'stripes','شبکه':'grid','شطرنجی':'checker','مورب':'diagonal' };
    const mode = modes.includes(arg) ? arg : faModes[arg];
    if (!mode) return send(chatId, isNoise
      ? '🎞 بافت نویز\n\nیکی رو بزن:\n/noise gray · خاکستری\n/noise color · رنگی\n/noise film · گرین فیلم'
      : '🎨 ساخت الگو\n\nیکی رو بزن:\n/pattern dots · خال‌خالی\n/pattern stripes · راه‌راه\n/pattern grid · شبکه‌ای\n/pattern checker · شطرنجی\n/pattern diagonal · مورب');
    const toolId = isNoise ? 'design.noise_texture' : 'design.pattern_image';
    const [row] = await db.insert(inputs).values({
      owner_telegram_id: message.from.id, chat_id: chatId, kind: 'text', text_value: mode,
    }).returning().run();
    const [job] = await db.insert(jobs).values({
      owner_telegram_id: message.from.id, chat_id: chatId, input_id: row.id,
      tool_id: toolId, params: JSON.stringify({ mode }), status: 'queued',
    }).returning().run();
    const sent = await sendCard(chatId, jobCard({ id: job.id, toolId, stage: 'queued', percent: 0 }));
    if (sent?.message_id) await db.update(jobs).set({ status_message_id: sent.message_id }).where(eq(jobs.id, job.id)).run().catch(() => {});
    return sent;
  }
  if (text.startsWith('/synth')) {
    const parts = text.slice('/synth'.length).trim().split(/\s+/).filter(Boolean);
    const kinds = { tone: 'tone', noise: 'noise', sweep: 'sweep', dtmf: 'dtmf',
      metronome: 'metronome', binaural: 'binaural',
      'تن': 'tone', 'نویز': 'noise', 'مترونوم': 'metronome', 'باینورال': 'binaural' };
    const kind = kinds[parts[0]];
    if (!kind) return send(chatId, '🎛 ساخت صدا\n\nیکی رو انتخاب کن:\n/synth tone · تن ۴۴۰ هرتز\n/synth noise · نویز صورتی\n/synth sweep · جاروی فرکانس\n/synth dtmf · صدای دکمه تلفن\n/synth metronome · مترونوم\n/synth binaural · باینورال\n\nمدت رو هم می‌تونی بنویسی: /synth tone ۱۰');
    const faDigits = (v) => String(v || '').replace(/[۰-۹]/g, (c) => '۰۱۲۳۴۵۶۷۸۹'.indexOf(c));
    const dur = Math.min(60, Math.max(1, parseInt(faDigits(parts[1])) || 5));
    const [row] = await db.insert(inputs).values({
      owner_telegram_id: message.from.id, chat_id: chatId, kind: 'text', text_value: kind,
    }).returning().run();
    const [job] = await db.insert(jobs).values({
      owner_telegram_id: message.from.id, chat_id: chatId, input_id: row.id,
      tool_id: 'audio.synth', params: JSON.stringify({ kind, duration_seconds: dur }),
      status: 'queued',
    }).returning().run();
    const sent = await sendCard(chatId,
      jobCard({ id: job.id, toolId: 'audio.synth', stage: 'queued', percent: 0 }),
      { inline_keyboard: [[{ text: '🚫 لغو کار', callback_data: `cancel:${job.id}` }]] });
    if (sent?.message_id) {
      await db.update(jobs).set({ status_message_id: sent.message_id })
        .where(eq(jobs.id, job.id)).run().catch(() => {});
    }
    return sent;
  }
  if (/^\/(invoice|receipt|quote|bill|expense|packing|purchase|proforma|credit)\b/.test(text)) {
    const kind = text.slice(1).split(/\s+/)[0];
    const payload = text.slice(kind.length + 1).trim();
    if (!payload) {
      const key = `await_text:${message.from.id}`;
      await db.delete(settings).where(eq(settings.key, key)).run().catch(() => {});
      await db.insert(settings).values({ key,
        value: JSON.stringify({ tool: 'business.documents', params: { kind } }) }).run().catch(() => {});
      return sendCard(chatId, '<b>سند کسب‌وکار</b> 🧾\n\nردیف‌ها رو این‌جوری بفرست:\n<code>فروشنده: فروشگاه من | خریدار: مشتری | شماره: ۱۲۳</code>\n<code>عنوان کالا | تعداد | قیمت تومان</code>\n<code>مالیات: ۱۰</code> (اختیاری)');
    }
    const [row] = await db.insert(inputs).values({
      owner_telegram_id: message.from.id, chat_id: chatId, kind: 'text', text_value: payload,
    }).returning().run();
    const [job] = await db.insert(jobs).values({
      owner_telegram_id: message.from.id, chat_id: chatId, input_id: row.id,
      tool_id: 'business.documents', params: JSON.stringify({ kind, text: payload }), status: 'queued',
    }).returning().run();
    const sent = await sendCard(chatId,
      jobCard({ id: job.id, toolId: 'business.documents', stage: 'queued', percent: 0 }),
      { inline_keyboard: [[{ text: '🚫 لغو کار', callback_data: `cancel:${job.id}` }]] });
    if (sent?.message_id) {
      await db.update(jobs).set({ status_message_id: sent.message_id })
        .where(eq(jobs.id, job.id)).run().catch(() => {});
    }
    return sent;
  }
  if (text.startsWith('/barcode')) {
    const payload = text.slice('/barcode'.length).trim();
    if (!payload) {
      const key = `await_text:${message.from.id}`;
      await db.delete(settings).where(eq(settings.key, key)).run().catch(() => {});
      await db.insert(settings).values({ key,
        value: JSON.stringify({ tool: 'barcode.generate', params: { kind: 'code128' } }) }).run().catch(() => {});
      return send(chatId, 'متن یا عدد بارکد رو بفرست 🏷');
    }
    const digits = payload.replace(/\D/g, '');
    const kind = digits.length === 12 || digits.length === 13 ? 'ean13'
      : digits.length === 11 ? 'upc' : 'code128';
    const [row] = await db.insert(inputs).values({
      owner_telegram_id: message.from.id, chat_id: chatId, kind: 'text', text_value: payload,
    }).returning().run();
    const [job] = await db.insert(jobs).values({
      owner_telegram_id: message.from.id, chat_id: chatId, input_id: row.id,
      tool_id: 'barcode.generate', params: JSON.stringify({ kind, text: payload }), status: 'queued',
    }).returning().run();
    const sent = await sendCard(chatId,
      jobCard({ id: job.id, toolId: 'barcode.generate', stage: 'queued', percent: 0 }),
      { inline_keyboard: [[{ text: '🚫 لغو کار', callback_data: `cancel:${job.id}` }]] });
    if (sent?.message_id) {
      await db.update(jobs).set({ status_message_id: sent.message_id })
        .where(eq(jobs.id, job.id)).run().catch(() => {});
    }
    return sent;
  }
  if (text.startsWith('/wifiqr') || text.startsWith('/vcard')) {
    const mode = text.startsWith('/vcard') ? 'vcard' : 'wifi';
    const payload = text.replace(/^\/(wifiqr|vcard)/, '').trim();
    if (!payload) {
      const key = `await_text:${message.from.id}`;
      await db.delete(settings).where(eq(settings.key, key)).run().catch(() => {});
      await db.insert(settings).values({ key,
        value: JSON.stringify({ tool: 'qr.wifi_vcard', params: { mode } }) }).run().catch(() => {});
      return send(chatId, mode === 'wifi'
        ? 'اسم شبکه و رمز رو بفرست:\nاسم شبکه | رمز\n⚠️ رمز وای‌فای رو فقط وقتی بفرست که QR رو برای خودت می‌خوای.'
        : 'نام و شماره رو بفرست:\nنام | شماره | ایمیل');
    }
    const [row] = await db.insert(inputs).values({
      owner_telegram_id: message.from.id, chat_id: chatId, kind: 'text', text_value: payload,
    }).returning().run();
    const [job] = await db.insert(jobs).values({
      owner_telegram_id: message.from.id, chat_id: chatId, input_id: row.id,
      tool_id: 'qr.wifi_vcard', params: JSON.stringify({ mode, text: payload }), status: 'queued',
    }).returning().run();
    const sent = await sendCard(chatId,
      jobCard({ id: job.id, toolId: 'qr.wifi_vcard', stage: 'queued', percent: 0 }),
      { inline_keyboard: [[{ text: '🚫 لغو کار', callback_data: `cancel:${job.id}` }]] });
    if (sent?.message_id) {
      await db.update(jobs).set({ status_message_id: sent.message_id })
        .where(eq(jobs.id, job.id)).run().catch(() => {});
    }
    return sent;
  }
  if (text.startsWith('/calc')) {
    return sendCard(chatId, '<b>ابزارهای سریع</b> 🧮\n\nیه دسته انتخاب کن:', instantGroupsKeyboard());
  }
  if (text.startsWith('/text')) {
    return sendCard(chatId, '<b>ابزارهای متن</b> 📝\n\nیکی رو انتخاب کن، بعد متن رو بفرست:', instantKeyboard('text'));
  }
  if (text.startsWith('/dev')) {
    return sendCard(chatId, '<b>ابزارهای توسعه‌دهنده</b> 🧑‍💻\n\nیکی رو انتخاب کن:', instantKeyboard('dev'));
  }
  if (text.startsWith('/tool')) {
    const rest = text.slice('/tool'.length).trim();
    const [toolId, ...argParts] = rest.split(/\s+/);
    const tool = INSTANT_BY_ID[toolId];
    if (!tool) {
      return send(chatId, 'اسم ابزار رو بنویس رفیق؛ مثلاً: /tool calc.percent ۲۵ ۲۰۰\nبا /search پیداش کن.');
    }
    if (!argParts.length && tool.needsArgs) return send(chatId, `${tool.title}\n${tool.usage}`);
    return instantResult(chatId, tool, '', argParts.join(' '));
  }
  if (text.startsWith('/start')) return sendCard(chatId, WELCOME, mainKeyboard());
  if (text.startsWith('/help')) return sendCard(chatId, HELP, mainKeyboard());
  if (text.startsWith('/tools')) return sendCard(chatId, TOOLS_TEXT, mainKeyboard());
  if (text.startsWith('/search')) {
    const query = text.slice('/search'.length).trim();
    if (!query) return send(chatId, 'اسم ابزار رو بعد از دستور بنویس؛ مثلاً: /search فشرده');
    const found = searchTools(query);
    if (!found.length) return send(chatId, 'ابزاری با این اسم پیدا نشد رفیق.');
    const rows = [];
    for (let k = 0; k < found.length; k += 2) {
      rows.push(found.slice(k, k + 2).map(([id, t]) => INSTANT_BY_ID[id]
        ? { text: t, callback_data: `inst:${id}` }
        : { text: t, callback_data: 'menu:tools' }));
    }
    return sendCard(chatId, '<b>ابزارهای پیدا‌شده</b> 🔍\n\nیکی رو انتخاب کن:', { inline_keyboard: rows });
  }
  if (text === '/uuid') return send(chatId, runTextTool('dev.uuid', ''));
  if (text === '/password') return send(chatId, runTextTool('dev.password', ''));
  if (text.startsWith('/favorites')) {
    const rows = await db.select().from(favorites)
      .where(eq(favorites.owner_telegram_id, message.from.id)).all().catch(() => []);
    return sendCard(chatId, favoritesText(rows));
  }
  if (text.startsWith('/history')) {
    const rows = await db.select().from(jobs)
      .where(eq(jobs.owner_telegram_id, message.from.id))
      .orderBy(desc(jobs.created_at)).limit(10).all().catch(() => []);
    return sendCard(chatId, historyText(rows));
  }
  if (text.startsWith('/cancel')) {
    const recent = await db.select().from(jobs)
      .where(eq(jobs.owner_telegram_id, message.from.id))
      .orderBy(desc(jobs.created_at)).limit(10).all().catch(() => []);
    const active = recent.find((r) => ['queued', 'processing', 'uploading'].includes(r.status));
    const awaitKey = `await_second:${message.from.id}`;
    const awaiting = await db.select().from(settings).where(eq(settings.key, awaitKey)).get().catch(() => null);
    if (awaiting) await db.delete(settings).where(eq(settings.key, awaitKey)).run().catch(() => {});
    if (!active) return send(chatId, awaiting ? 'لغو شد 🚫' : 'کاری در حال انجام نیست رفیق.');
    await db.update(jobs).set({ status: 'cancelled' }).where(eq(jobs.id, active.id)).run().catch(() => {});
    if (active.status_message_id) {
      await api.editMessageText({ chat_id: active.chat_id || chatId,
        message_id: active.status_message_id, parse_mode: 'HTML',
        text: jobCard({ id: active.id, toolId: active.tool_id, stage: 'cancelled', percent: 0 }),
      }).catch(() => {});
    }
    return send(chatId, 'لغو شد 🚫');
  }

  const detected = detectFile(message);
  if (detected) {
    const [row] = await db.insert(inputs).values({
      owner_telegram_id: message.from.id,
      chat_id: chatId,
      kind: detected.kind,
      file_id: detected.file.file_id,
      file_name: detected.name,
      file_size: detected.file.file_size || null,
      mime_type: detected.file.mime_type || null,
      source_message_id: message.message_id || null,
    }).returning().run();
    const awaitKey = `await_second:${message.from.id}`;
    const waitingSecond = await db.select().from(settings).where(eq(settings.key, awaitKey)).get().catch(() => null);
    if (waitingSecond?.value) {
      let spec = null;
      try { spec = JSON.parse(waitingSecond.value); } catch { /* ignore */ }
      if (spec?.tool && spec.input) {
        await db.delete(settings).where(eq(settings.key, awaitKey)).run().catch(() => {});
        const [job] = await db.insert(jobs).values({
          owner_telegram_id: message.from.id, chat_id: chatId,
          input_id: Number(spec.input), input2_id: row.id, tool_id: spec.tool,
          params: JSON.stringify(spec.params || {}), status: 'queued',
        }).returning().run();
        const sent = await sendCard(chatId,
          jobCard({ id: job.id, toolId: spec.tool, fileName: detected.name, stage: 'queued', percent: 0 }),
          { inline_keyboard: [[{ text: '🚫 لغو کار', callback_data: `cancel:${job.id}` }]] });
        if (sent?.message_id) {
          await db.update(jobs).set({ status_message_id: sent.message_id })
            .where(eq(jobs.id, job.id)).run().catch(() => {});
        }
        return sent;
      }
    }
    const tools = FILE_TOOLS[detected.kind] || FILE_TOOLS.file;
    const size = formatSize(detected.file.file_size);
    return sendCard(
      chatId,
      `<b>${esc(detected.name)}</b>\n${KIND_LABEL[detected.kind] || 'فایل'}${size ? ` · ${size}` : ''}\n\nچیکارش کنم؟`,
      toolKeyboard(tools, row.id),
    );
  }

  if (text) {
    const kind = detectText(text);
    const [row] = await db.insert(inputs).values({
      owner_telegram_id: message.from.id,
      chat_id: chatId,
      kind,
      text_value: text,
      source_message_id: message.message_id || null,
    }).returning().run();
    const tools = kind === 'json'
      ? [['dev.json_format', '✨ مرتب‌سازی JSON'], ['dev.json_minify', '🗜 فشرده‌سازی JSON'],
         ['data.json_tools', '🗂 اسکیما و بررسی JSON'], ...TEXT_TOOLS.slice(0, 4)]
      : kind === 'url'
        ? [['dev.url_clean', '🧹 حذف پارامتر تبلیغاتی'], ...TEXT_TOOLS.slice(0, 4)]
        : [['qr.generate', '🔳 ساخت QR'], ['pdf.from_text', '📄 ساخت PDF از متن'], ...TEXT_TOOLS];
    return sendCard(chatId, `<b>${KIND_LABEL[kind] || 'متن'}</b> رو گرفتم.\n\nچیکارش کنم؟`, toolKeyboard(tools, row.id));
  }

  return sendCard(chatId, WELCOME, mainKeyboard());
}
