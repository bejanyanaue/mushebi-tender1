import { Bot, Context, InlineKeyboard } from 'grammy';
import { supabaseAdmin } from '@/lib/supabase';
import { chatWithAdvisor, } from '@/lib/ai-advisor';
import { translateChatMessage } from '@/lib/ai';

export const bot = new Bot(process.env.TELEGRAM_BOT_TOKEN!);

// ID администратора — получит уведомления о новых исполнителях
const ADMIN_TELEGRAM_ID = process.env.TELEGRAM_ADMIN_ID
  ? parseInt(process.env.TELEGRAM_ADMIN_ID)
  : 7182392547;

// ─── Состояние диалога регистрации (in-memory) ────────────────────────────────

type RegStep = 'name' | 'phone' | 'lang' | 'spec';
interface RegState {
  step: RegStep;
  name?: string;
  phone?: string;
  lang?: string;
}

const regSessions = new Map<number, RegState>();

// Ожидание ответа клиенту: telegramId → { orderId, orderToken }
const replyWaiting = new Map<number, { orderId: string; orderToken: string }>();

// Pending сообщение пока исполнитель выбирает заказ
const pendingMessages = new Map<number, string>();

// Ожидание вопроса клиенту: telegramId → { orderId, orderToken, messageId }
const questionWaiting = new Map<number, { orderId: string; orderToken: string; messageId?: number }>();

// Ожидание своей цены: telegramId → { orderId, messageId }
const offerWaiting = new Map<number, { orderId: string; messageId?: number }>();

// ─── /start ───────────────────────────────────────────────────────────────────

bot.command('start', async (ctx) => {
  const telegramId = ctx.from!.id;

  // Уже зарегистрирован?
  const { data: existing } = await supabaseAdmin
    .from('tender_drivers')
    .select('id, name, status')
    .eq('telegram_id', telegramId)
    .single();

  if (existing) {
    const statusText =
      existing.status === 'active'
        ? '✅ Вы активны и получаете заказы.'
        : '⏳ Ваш аккаунт ожидает подтверждения администратора.';
    await ctx.reply(`${existing.name}, вы уже зарегистрированы.\n\n${statusText}`);
    return;
  }

  regSessions.set(telegramId, { step: 'name' });
  await ctx.reply(
    '👋 Добро пожаловать в mushebi.ge!\n\nЭто бот для исполнителей — грузчиков, водителей и мастеров.\n\nДля начала введите ваше *имя и фамилию*:',
    { parse_mode: 'Markdown' }
  );
});

// ─── Обработка текстовых сообщений (шаги регистрации) ────────────────────────

bot.on('message:text', async (ctx) => {
  const telegramId = ctx.from!.id;
  const text = ctx.message.text.trim();
  const state = regSessions.get(telegramId);

  // Ожидаем свою цену через кнопку "Своя цена"
  const offerCtx = offerWaiting.get(telegramId);
  if (offerCtx) {
    const { orderId: offerOrderId, messageId: offerMsgId } = offerCtx;
    const amount = parseInt(text);
    if (isNaN(amount) || amount <= 0) {
      await ctx.reply('❌ Введите корректную сумму числом, например: 150');
      return;
    }
    offerWaiting.delete(telegramId);
    const { data: driver } = await supabaseAdmin
      .from('tender_drivers')
      .select('id')
      .eq('telegram_id', telegramId)
      .single();
    if (!driver) return;
    await supabaseAdmin.from('tender_bids').upsert(
      { order_id: offerOrderId, driver_id: driver.id, amount, status: 'pending',
        telegram_message_id: offerMsgId ?? null },
      { onConflict: 'order_id,driver_id' }
    );
    if (offerMsgId) {
      await refreshOrderCard(telegramId, offerMsgId, offerOrderId);
    }
    await ctx.reply(`✅ Ставка ${amount} ₾ отправлена!`);
    return;
  }

  // Ожидаем вопрос клиенту через кнопку "Задать вопрос"
  const qWait = questionWaiting.get(telegramId);
  if (qWait) {
    questionWaiting.delete(telegramId);

    const { data: driver } = await supabaseAdmin
      .from('tender_drivers')
      .select('id, name, driver_language')
      .eq('telegram_id', telegramId)
      .single();

    if (!driver) return;

    const lang = (driver.driver_language ?? 'ru') as 'ru' | 'ka' | 'en';

    // Сохраняем вопрос через API
    const res = await fetch(`${process.env.NEXT_PUBLIC_APP_URL ?? 'https://mushebi.ge'}/api/questions/ask`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        order_id: qWait.orderId,
        driver_id: driver.id,
        question: text,
        lang,
      }),
    });

    if (!res.ok) {
      const err = await res.json().catch(() => ({}));
      const errMsgs: Record<string, string> = {
        ru: `❌ Не удалось отправить вопрос: ${err.error ?? 'ошибка'}`,
        ka: `❌ კითხვის გაგზავნა ვერ მოხერხდა: ${err.error ?? 'შეცდომა'}`,
        en: `❌ Failed to send question: ${err.error ?? 'error'}`,
      };
      await ctx.reply(errMsgs[lang] ?? errMsgs.ru);
      return;
    }

    // Обновляем карточку заказа с новым вопросом
    if (qWait.messageId) {
      await refreshOrderCard(telegramId, qWait.messageId, qWait.orderId);
    }
    const confirms: Record<string, string> = {
      ru: '✅ Вопрос отправлен клиенту.',
      ka: '✅ კითხვა გაგზავნილია კლიენტთან.',
      en: '✅ Question sent to the client.',
    };
    await ctx.reply(confirms[lang] ?? confirms.ru);
    return;
  }

  // Ожидаем ответ или действие (msg_client / sos)
  const replyCtx = replyWaiting.get(telegramId);
  if (replyCtx) {
    replyWaiting.delete(telegramId);

    // SOS: форс-мажор — новая цена
    if (replyCtx.orderToken.startsWith('__sos__')) {
      const orderId = replyCtx.orderToken.replace('__sos__', '');
      const newPrice = parseFloat(text.replace(/[^\d.]/g, ''));
      if (isNaN(newPrice) || newPrice <= 0) {
        await ctx.reply('❌ Неверный формат. Введите только число, например: 250');
        replyWaiting.set(telegramId, replyCtx); // вернуть в ожидание
        return;
      }
      await supabaseAdmin.from('tender_orders')
        .update({ status: 'renegotiation', renegotiation_amount: newPrice })
        .eq('id', orderId);
      await ctx.reply(`⚠️ Запрос на пересмотр цены до *${newPrice} ₾* отправлен клиенту.`, { parse_mode: 'Markdown' });
      return;
    }

    // Обычное сообщение клиенту
    const { data: driverForReply } = await supabaseAdmin
      .from('tender_drivers')
      .select('id')
      .eq('telegram_id', telegramId)
      .single();
    if (driverForReply) {
      await saveAndNotify(replyCtx.orderId, replyCtx.orderToken, driverForReply.id, text);
      const { data: dr } = await supabaseAdmin.from('tender_drivers').select('driver_language').eq('id', driverForReply.id).single();
      const l = dr?.driver_language ?? 'ru';
      const confirms: Record<string, string> = {
        ru: '✅ Сообщение отправлено заказчику.',
        ka: '✅ შეტყობინება გაიგზავნა კლიენტთან.',
        en: '✅ Message sent to the client.',
      };
      // Показываем карточку снова с кнопкой "Написать ещё"
      const keyboard = new InlineKeyboard().text(
        l === 'ka' ? '💬 კვლავ დაწერა' : l === 'en' ? '💬 Write again' : '💬 Написать ещё',
        `msg_client:${replyCtx.orderId}`
      );
      await ctx.reply(confirms[l] ?? confirms.ru, { reply_markup: keyboard });
    }
    return;
  }

  // В процессе регистрации — обрабатываем шаги
  if (state) {
    if (state.step === 'name') {
      if (text.length < 2) {
        await ctx.reply('Введите настоящее имя (минимум 2 символа):');
        return;
      }
      regSessions.set(telegramId, { ...state, step: 'phone', name: text });
      await ctx.reply(
        'Введите номер телефона или нажмите кнопку ниже:',
        {
          reply_markup: {
            keyboard: [[{ text: '📱 Поделиться контактом', request_contact: true }]],
            resize_keyboard: true,
            one_time_keyboard: true,
          },
        }
      );
      return;
    }

    if (state.step === 'phone') {
      const normalized = normalizePhone(text);
      if (!normalized) {
        await ctx.reply('Неверный формат. Попробуйте ещё раз или нажмите кнопку ниже.', {
          reply_markup: {
            keyboard: [[{ text: '📱 Поделиться контактом', request_contact: true }]],
            resize_keyboard: true,
            one_time_keyboard: true,
          },
        });
        return;
      }
      await proceedWithPhone(ctx, telegramId, state, normalized);
      return;
    }
    return;
  }

  // ─── Не в регистрации — проверяем зарегистрирован ли исполнитель ─────────
  const { data: driver } = await supabaseAdmin
    .from('tender_drivers')
    .select('id, name, status, driver_language, active_order_id')
    .eq('telegram_id', telegramId)
    .single();

  if (!driver) return; // незарегистрированный — игнорируем
  if (driver.status !== 'active') {
    await ctx.reply('⏳ Ваш аккаунт ещё не подтверждён администратором.');
    return;
  }

  const lang = driver.driver_language ?? 'ru';

  // Получаем активные заказы исполнителя (где он сделал ставку или выбран)
  const { data: activeBids } = await supabaseAdmin
    .from('tender_bids')
    .select('order_id, tender_orders(id, token, cargo_description, localized_description, status)')
    .eq('driver_id', driver.id)
    .in('status', ['pending', 'winner'])
    .limit(5);

  const activeOrders = (activeBids ?? [])
    .map(b => Array.isArray(b.tender_orders) ? b.tender_orders[0] : b.tender_orders)
    .filter(o => o && ['bidding', 'selected', 'in_progress'].includes(o.status));

  // Если нет активных заказов
  if (activeOrders.length === 0) {
    const msgs: Record<string, string> = {
      ru: '📭 У вас нет активных заказов. Ожидайте новых заявок.',
      ka: '📭 თქვენ არ გაქვთ აქტიური შეკვეთები. დაელოდეთ ახალ განაცხადებს.',
      en: '📭 You have no active orders. Wait for new requests.',
    };
    await ctx.reply(msgs[lang] ?? msgs.ru);
    return;
  }

  // Если ровно один активный заказ — используем его без вопросов
  if (activeOrders.length === 1) {
    const order = activeOrders[0]!;
    await supabaseAdmin.from('tender_drivers').update({ active_order_id: order.id }).eq('id', driver.id);
    await handleDriverMessage(ctx, driver, order.id, text, lang);
    return;
  }

  // Несколько заказов — спрашиваем к какому относится сообщение
  // Сохраняем pending сообщение чтобы отправить после выбора
  pendingMessages.set(telegramId, text);

  const localized = (o: Record<string, unknown>) => {
    const ld = o.localized_description as Record<string, string> | null;
    return ld?.[lang] ?? ld?.ru ?? (o.cargo_description as string) ?? 'Заказ';
  };

  const keyboard = new InlineKeyboard();
  for (const order of activeOrders) {
    if (!order) continue;
    const label = localized(order as Record<string, unknown>).slice(0, 40);
    keyboard.row().text(`📦 ${label}`, `select_order:${order.id}`);
  }

  const prompts: Record<string, string> = {
    ru: '📋 К какому заказу относится ваше сообщение?',
    ka: '📋 რომელ შეკვეთას ეხება თქვენი შეტყობინება?',
    en: '📋 Which order does your message refer to?',
  };
  await ctx.reply(prompts[lang] ?? prompts.ru, { reply_markup: keyboard });
});

// ─── Получение контакта (кнопка "Поделиться контактом") ──────────────────────

bot.on('message:contact', async (ctx) => {
  const telegramId = ctx.from!.id;
  const state = regSessions.get(telegramId);
  if (!state || state.step !== 'phone') return;

  const raw = ctx.message.contact.phone_number.replace(/\s+/g, '');
  const normalized = normalizePhone(raw);
  if (!normalized) {
    await ctx.reply('Не удалось распознать номер. Введите вручную в формате +995XXXXXXXXX');
    return;
  }

  await proceedWithPhone(ctx, telegramId, state, normalized);
});

// ─── Helpers ──────────────────────────────────────────────────────────────────

function normalizePhone(raw: string): string | null {
  // Убираем всё кроме цифр и ведущего +
  const digits = raw.replace(/[^\d+]/g, '');
  const withPlus = digits.startsWith('+') ? digits : `+${digits}`;
  // Принимаем любой номер от 9 до 15 цифр после +
  return /^\+\d{9,15}$/.test(withPlus) ? withPlus : null;
}

async function proceedWithPhone(ctx: Context, telegramId: number, state: RegState, phone: string) {
  const { data: byPhone } = await supabaseAdmin
    .from('tender_drivers')
    .select('id')
    .eq('phone', phone)
    .single();

  if (byPhone) {
    await ctx.reply('Этот номер уже зарегистрирован. Обратитесь к администратору.', {
      reply_markup: { remove_keyboard: true },
    });
    regSessions.delete(telegramId);
    return;
  }

  regSessions.set(telegramId, { ...state, step: 'lang', phone });

  // Убираем reply-keyboard и сразу показываем inline
  await ctx.reply('✅ Номер принят!', { reply_markup: { remove_keyboard: true } });

  const langKeyboard = new InlineKeyboard()
    .text('🇬🇪 ქართული', 'reg_lang:ka')
    .text('🇷🇺 Русский', 'reg_lang:ru')
    .text('🇬🇧 English', 'reg_lang:en');

  await ctx.reply('Выберите язык / აირჩიეთ ენა / Choose language:', {
    reply_markup: langKeyboard,
  });
}

// ─── Callback: выбор языка → выбор специализации ─────────────────────────────

bot.callbackQuery(/^reg_lang:(.+)$/, async (ctx) => {
  const telegramId = ctx.from!.id;
  const lang = ctx.match[1];
  const state = regSessions.get(telegramId);

  if (!state || state.step !== 'lang') {
    await ctx.answerCallbackQuery();
    return;
  }

  regSessions.set(telegramId, { ...state, step: 'spec', lang });
  await ctx.answerCallbackQuery();

  const keyboard = new InlineKeyboard()
    .text('🚛 Грузчик', 'reg_spec:mover')
    .row()
    .text('🚐 Водитель', 'reg_spec:driver')
    .row()
    .text('🔧 Разнорабочий', 'reg_spec:handyman');

  await ctx.editMessageText('Выберите вашу специализацию:', { reply_markup: keyboard });
});

// ─── Callback: выбор специализации → запись в БД ─────────────────────────────

bot.callbackQuery(/^reg_spec:(.+)$/, async (ctx) => {
  const telegramId = ctx.from!.id;
  const spec = ctx.match[1];
  const state = regSessions.get(telegramId);

  if (!state || state.step !== 'spec' || !state.name || !state.phone || !state.lang) {
    await ctx.answerCallbackQuery({ text: 'Сессия истекла. Введите /start' });
    return;
  }

  await ctx.answerCallbackQuery();
  await ctx.editMessageText('⏳ Сохраняем данные...');

  const { error } = await supabaseAdmin.from('tender_drivers').insert({
    name: state.name,
    phone: state.phone,
    driver_language: state.lang,
    specialization: spec,
    telegram_id: telegramId,
    status: 'pending',
  });

  regSessions.delete(telegramId);

  if (error) {
    console.error('[BOT REGISTER ERROR]', JSON.stringify(error));
    await ctx.editMessageText(
      `❌ Ошибка при регистрации.\n\nКод: ${error.code}\n${error.message}`
    );
    return;
  }

  await ctx.editMessageText(
    `✅ *${state.name}*, вы зарегистрированы!\n\n` +
    `⏳ Ваша заявка отправлена администратору. После подтверждения вы начнёте получать заказы.\n\n` +
    `📞 Телефон: ${state.phone}`,
    { parse_mode: 'Markdown' }
  );

  // Уведомление администратору с кнопками
  if (ADMIN_TELEGRAM_ID) {
    const specLabels: Record<string, string> = {
      mover: '🚛 Грузчик',
      driver: '🚐 Водитель',
      handyman: '🔧 Разнорабочий',
    };
    const adminKeyboard = new InlineKeyboard()
      .text('✅ Подтвердить', `admin_approve:${state.phone}`)
      .text('❌ Отклонить', `admin_reject:${state.phone}`);

    await bot.api.sendMessage(
      ADMIN_TELEGRAM_ID,
      `🆕 *Новый исполнитель ожидает подтверждения*\n\n` +
      `👤 Имя: ${state.name}\n` +
      `📞 Телефон: ${state.phone}\n` +
      `💼 Специализация: ${specLabels[spec] ?? spec}\n` +
      `🌐 Язык: ${state.lang}`,
      { parse_mode: 'Markdown', reply_markup: adminKeyboard }
    );
  }
});

// ─── Кнопки админа: подтвердить / отклонить ──────────────────────────────────

bot.callbackQuery(/^admin_approve:(.+)$/, async (ctx) => {
  if (ADMIN_TELEGRAM_ID && ctx.from!.id !== ADMIN_TELEGRAM_ID) {
    await ctx.answerCallbackQuery({ text: '⛔ Нет прав' });
    return;
  }

  const phone = ctx.match[1];
  const { data: driver, error } = await supabaseAdmin
    .from('tender_drivers')
    .update({ status: 'active' })
    .eq('phone', phone)
    .eq('status', 'pending')
    .select('id, name, telegram_id')
    .single();

  if (error || !driver) {
    await ctx.answerCallbackQuery({ text: 'Не найден или уже активен', show_alert: true });
    return;
  }

  await ctx.answerCallbackQuery({ text: `✅ ${driver.name} подтверждён!` });
  await ctx.editMessageReplyMarkup({ reply_markup: { inline_keyboard: [] } });
  await ctx.editMessageText(
    ctx.callbackQuery.message?.text + `\n\n✅ *Подтверждён*`,
    { parse_mode: 'Markdown' }
  );

  if (driver.telegram_id) {
    await bot.api.sendMessage(
      driver.telegram_id,
      `✅ *Ваш аккаунт подтверждён!*\n\nТеперь вы будете получать новые заказы. Удачи! 🚀`,
      { parse_mode: 'Markdown' }
    );
  }
});

bot.callbackQuery(/^admin_reject:(.+)$/, async (ctx) => {
  if (ADMIN_TELEGRAM_ID && ctx.from!.id !== ADMIN_TELEGRAM_ID) {
    await ctx.answerCallbackQuery({ text: '⛔ Нет прав' });
    return;
  }

  const phone = ctx.match[1];
  const { data: driver } = await supabaseAdmin
    .from('tender_drivers')
    .update({ status: 'rejected' })
    .eq('phone', phone)
    .select('id, name, telegram_id')
    .single();

  await ctx.answerCallbackQuery({ text: 'Отклонено' });
  await ctx.editMessageText(
    ctx.callbackQuery.message?.text + `\n\n❌ *Отклонён*`,
    { parse_mode: 'Markdown' }
  );

  if (driver?.telegram_id) {
    await bot.api.sendMessage(
      driver.telegram_id,
      `❌ К сожалению, ваша заявка отклонена. Обратитесь к менеджеру для уточнения.`
    );
  }
});


async function saveAndNotify(orderId: string, orderToken: string, driverId: string, text: string) {
  // Определяем язык исполнителя
  const { data: driver } = await supabaseAdmin
    .from('tender_drivers')
    .select('driver_language')
    .eq('id', driverId)
    .single();
  const driverLang = (driver?.driver_language as 'ru' | 'ka' | 'en') ?? 'ru';

  // Переводим на русский для клиента
  const translatedText = await translateChatMessage(text, driverLang, 'ru').catch(() => text);

  // Сохраняем в order_messages
  const { error: insertError } = await supabaseAdmin.from('order_messages').insert({
    order_id: orderId,
    sender_role: 'driver',
    sender_id: driverId,
    text,
    translated_text: translatedText,
    sender_lang: driverLang,
  });
  if (insertError) {
    // fallback без новых колонок (если ещё не добавлены через SQL)
    await supabaseAdmin.from('order_messages').insert({
      order_id: orderId,
      sender_role: 'driver',
      sender_id: driverId,
      text,
    });
  }

  // Уведомляем клиента в WhatsApp
  const { data: order } = await supabaseAdmin
    .from('tender_orders')
    .select('client_phone')
    .eq('id', orderId)
    .single();

  if (!order?.client_phone) return;

  const wappiToken = process.env.WAPPI_TOKEN;
  const wappiProfile = process.env.WAPPI_PROFILE_ID;
  if (!wappiToken || !wappiProfile) return;

  const url = `https://mushebi.ge/tender/order/${orderToken}`;
  const showOriginal = translatedText !== text;
  const msg =
    `💬 Исполнитель написал вам:\n\n"${translatedText}"` +
    (showOriginal ? `\n(ориг: "${text}")` : '') +
    `\n\nОткройте заказ: ${url}`;

  await fetch(`https://wappi.pro/api/sync/message/send?profile_id=${wappiProfile}`, {
    method: 'POST',
    headers: { Authorization: wappiToken, 'Content-Type': 'application/json' },
    body: JSON.stringify({ body: msg, recipient: order.client_phone.replace('+', '') }),
  }).catch(console.error);
}

// ─── /approve <phone> — одобрение исполнителя (только для админа) ─────────────

bot.command('approve', async (ctx) => {
  if (ADMIN_TELEGRAM_ID && ctx.from!.id !== ADMIN_TELEGRAM_ID) {
    await ctx.reply('⛔ У вас нет прав для этой команды.');
    return;
  }

  const phone = ctx.match.trim();
  if (!phone) {
    await ctx.reply('Формат: /approve +995599123456');
    return;
  }

  const { data: driver, error } = await supabaseAdmin
    .from('tender_drivers')
    .update({ status: 'active' })
    .eq('phone', phone)
    .eq('status', 'pending')
    .select('id, name, telegram_id')
    .single();

  if (error || !driver) {
    await ctx.reply(`❌ Исполнитель с номером ${phone} не найден или уже активен.`);
    return;
  }

  await ctx.reply(`✅ ${driver.name} (${phone}) подтверждён и теперь получает заказы.`);

  // Уведомляем исполнителя
  if (driver.telegram_id) {
    await bot.api.sendMessage(
      driver.telegram_id,
      `✅ *Ваш аккаунт подтверждён!*\n\nТеперь вы будете получать новые заказы. Удачи! 🚀`,
      { parse_mode: 'Markdown' }
    );
  }
});

// ─── Обработка ставок: callback_query ─────────────────────────────────────────

bot.on('callback_query:data', async (ctx) => {
  const data = ctx.callbackQuery.data;

  if (data.startsWith('bid:')) { await handleBid(ctx); return; }
  if (data.startsWith('withdraw:')) { await handleWithdraw(ctx); return; }
  if (data.startsWith('renegotiate:')) { await handleRenegotiate(ctx); return; }
  if (data.startsWith('offer:')) { await handleOfferPrompt(ctx); return; }
  if (data.startsWith('select_order:')) return;
  if (data.startsWith('msg_client:')) return;
  if (data.startsWith('complete_order:')) return;
  if (data.startsWith('sos_order:')) return;
  if (data.startsWith('ask_question:')) {
    await handleAskQuestion(ctx, data.slice('ask_question:'.length));
    return;
  }

  await ctx.answerCallbackQuery();
});

async function handleBid(ctx: Context) {
  const parts = ctx.callbackQuery!.data!.split(':');
  if (parts.length !== 3) {
    await ctx.answerCallbackQuery({ text: 'Ошибка формата ставки' });
    return;
  }

  const [, orderId, amountStr] = parts;
  const amount = parseFloat(amountStr);

  if (isNaN(amount) || amount <= 0) {
    await ctx.answerCallbackQuery({ text: 'Некорректная сумма' });
    return;
  }

  const { data: driver } = await supabaseAdmin
    .from('tender_drivers')
    .select('id')
    .eq('telegram_id', ctx.from!.id)
    .single();

  if (!driver) {
    await ctx.answerCallbackQuery({ text: 'Вы не зарегистрированы. Введите /start' });
    return;
  }

  // Запоминаем с каким заказом работает исполнитель — для AI-советника
  await supabaseAdmin
    .from('tender_drivers')
    .update({ active_order_id: orderId })
    .eq('id', driver.id);

  const { data: order } = await supabaseAdmin
    .from('tender_orders')
    .select('status')
    .eq('id', orderId)
    .single();

  if (!order || order.status !== 'bidding') {
    await ctx.answerCallbackQuery({ text: 'Тендер уже закрыт', show_alert: true });
    await ctx.editMessageReplyMarkup({ reply_markup: { inline_keyboard: [] } });
    return;
  }

  const { error: upsertError } = await supabaseAdmin
    .from('tender_bids')
    .upsert(
      { order_id: orderId, driver_id: driver.id, amount, status: 'pending',
        telegram_message_id: ctx.callbackQuery!.message?.message_id ?? null },
      { onConflict: 'order_id,driver_id' }
    );

  if (upsertError) {
    await ctx.answerCallbackQuery({ text: 'Ошибка сохранения. Попробуйте ещё раз.' });
    return;
  }

  await ctx.answerCallbackQuery({ text: `Ставка ${amount} ₾ принята!` });
  const msgId = ctx.callbackQuery!.message?.message_id;
  if (msgId) await refreshOrderCard(ctx.from!.id, msgId, orderId);
}

async function handleWithdraw(ctx: Context) {
  const orderId = ctx.callbackQuery!.data!.split(':')[1];

  const { data: driver } = await supabaseAdmin
    .from('tender_drivers')
    .select('id')
    .eq('telegram_id', ctx.from!.id)
    .single();

  if (!driver) { await ctx.answerCallbackQuery(); return; }

  await supabaseAdmin
    .from('tender_bids')
    .update({ status: 'withdrawn' })
    .eq('order_id', orderId)
    .eq('driver_id', driver.id);

  await ctx.answerCallbackQuery({ text: 'Ставка отозвана.' });
  const msgId = ctx.callbackQuery!.message?.message_id;
  if (msgId) await refreshOrderCard(ctx.from!.id, msgId, orderId);
}

async function handleRenegotiate(ctx: Context) {
  const orderId = ctx.callbackQuery!.data!.split(':')[1];
  await ctx.answerCallbackQuery();
  const msgId = ctx.callbackQuery!.message?.message_id;
  offerWaiting.set(ctx.from!.id, { orderId, messageId: msgId });
  const lang = (await supabaseAdmin.from('tender_drivers').select('driver_language').eq('telegram_id', ctx.from!.id).single()).data?.driver_language ?? 'ru';
  const prompts: Record<string, string> = {
    ru: '✏️ Введите новую цену (число):',
    ka: '✏️ შეიყვანეთ ახალი ფასი (რიცხვი):',
    en: '✏️ Enter new price (number):',
  };
  await ctx.reply(prompts[lang] ?? prompts.ru);
}

// ─── /newprice [order_id] [amount] ───────────────────────────────────────────

bot.command('newprice', async (ctx) => {
  const args = ctx.match.trim().split(' ');
  if (args.length !== 2) {
    await ctx.reply('Формат: /newprice <order_id> <сумма>');
    return;
  }

  const [orderId, amountStr] = args;
  const amount = parseFloat(amountStr);

  if (isNaN(amount) || amount <= 0) {
    await ctx.reply('Некорректная сумма.');
    return;
  }

  const { data: driver } = await supabaseAdmin
    .from('tender_drivers')
    .select('id')
    .eq('telegram_id', ctx.from!.id)
    .single();

  if (!driver) { await ctx.reply('Вы не зарегистрированы. Введите /start'); return; }

  const { data: bid } = await supabaseAdmin
    .from('tender_bids')
    .select('id')
    .eq('order_id', orderId)
    .eq('driver_id', driver.id)
    .eq('status', 'winner')
    .single();

  if (!bid) {
    await ctx.reply('Вы не являетесь выбранным исполнителем этого заказа.');
    return;
  }

  const { error } = await supabaseAdmin
    .from('tender_orders')
    .update({ status: 'renegotiation', renegotiation_amount: amount })
    .eq('id', orderId)
    .eq('status', 'selected');

  if (error) {
    await ctx.reply('Не удалось отправить запрос. Обратитесь к менеджеру.');
    return;
  }

  await ctx.reply(
    `⚠️ Запрос на пересмотр цены до *${amount} ₾* отправлен клиенту.`,
    { parse_mode: 'Markdown' }
  );
});

// ─── /offer [order_id] [amount] [comment...] ─────────────────────────────────

async function handleOfferPrompt(ctx: Context) {
  const orderId = ctx.callbackQuery!.data!.split(':')[1];
  const messageId = ctx.callbackQuery!.message?.message_id;
  await ctx.answerCallbackQuery();
  offerWaiting.set(ctx.from!.id, { orderId, messageId });
  const lang = (await supabaseAdmin.from('tender_drivers').select('driver_language').eq('telegram_id', ctx.from!.id).single()).data?.driver_language ?? 'ru';
  const prompts: Record<string, string> = {
    ru: '✍️ Введите вашу цену (только число):',
    ka: '✍️ შეიყვანეთ თქვენი ფასი (რიცხვი):',
    en: '✍️ Enter your price (number only):',
  };
  await ctx.reply(prompts[lang] ?? prompts.ru);
}

bot.command('offer', async (ctx) => {
  const parts = ctx.match.trim().split(' ');
  if (parts.length < 2) {
    await ctx.reply('Формат: /offer <order_id> <цена> [комментарий]');
    return;
  }

  const [orderId, amountStr, ...commentParts] = parts;
  const amount = parseFloat(amountStr);
  const comment = commentParts.join(' ').trim() || null;

  if (isNaN(amount) || amount <= 0) {
    await ctx.reply('Некорректная сумма.');
    return;
  }

  const { data: driver } = await supabaseAdmin
    .from('tender_drivers')
    .select('id')
    .eq('telegram_id', ctx.from!.id)
    .single();

  if (!driver) { await ctx.reply('Вы не зарегистрированы. Введите /start'); return; }

  const { data: order } = await supabaseAdmin
    .from('tender_orders')
    .select('status')
    .eq('id', orderId)
    .single();

  if (!order || order.status !== 'bidding') {
    await ctx.reply('Тендер закрыт или не существует.');
    return;
  }

  const sent = await ctx.reply('Отправляем ставку…');

  const { error } = await supabaseAdmin
    .from('tender_bids')
    .upsert(
      { order_id: orderId, driver_id: driver.id, amount, comment, status: 'pending',
        telegram_message_id: sent.message_id },
      { onConflict: 'order_id,driver_id' }
    );

  if (error) { await ctx.reply('Ошибка отправки. Попробуйте ещё раз.'); return; }

  const actionKeyboard = new InlineKeyboard()
    .text('✏️ Изменить цену', `renegotiate:${orderId}`)
    .text('❌ Отозвать', `withdraw:${orderId}`);

  await ctx.api.editMessageText(
    ctx.from!.id, sent.message_id,
    `✅ Ставка *${amount} ₾* отправлена клиенту.` +
      (comment ? `\n💬 "${comment}"` : '') + '\n\nОжидайте решения.',
    { parse_mode: 'Markdown', reply_markup: actionKeyboard }
  );
});

// ─── ❓ Задать вопрос клиенту ────────────────────────────────────────────────

async function handleAskQuestion(ctx: Context, orderId: string) {
  await ctx.answerCallbackQuery();

  const { data: driver } = await supabaseAdmin
    .from('tender_drivers')
    .select('id, driver_language, status')
    .eq('telegram_id', ctx.from!.id)
    .single();

  if (!driver || driver.status !== 'active') return;

  const { data: order } = await supabaseAdmin
    .from('tender_orders')
    .select('token, status')
    .eq('id', orderId)
    .single();

  if (!order || !['bidding', 'selected'].includes(order.status)) {
    await ctx.reply('❌ Заказ закрыт для вопросов.');
    return;
  }

  const messageId = ctx.callbackQuery?.message?.message_id;
  questionWaiting.set(ctx.from!.id, { orderId, orderToken: order.token, messageId });

  const lang = driver.driver_language ?? 'ru';
  const prompts: Record<string, string> = {
    ru: '❓ Напишите ваш вопрос клиенту:',
    ka: '❓ დაწერეთ თქვენი კითხვა კლიენტს:',
    en: '❓ Type your question to the client:',
  };
  await ctx.reply(prompts[lang] ?? prompts.ru);
}

// ─── 💬 Написать клиенту ─────────────────────────────────────────────────────

bot.callbackQuery(/^msg_client:(.+)$/, async (ctx) => {
  const orderId = ctx.match[1];
  await ctx.answerCallbackQuery();

  const { data: driver } = await supabaseAdmin
    .from('tender_drivers')
    .select('id, driver_language')
    .eq('telegram_id', ctx.from!.id)
    .single();

  if (!driver) return;

  const { data: order } = await supabaseAdmin
    .from('tender_orders')
    .select('token')
    .eq('id', orderId)
    .single();

  if (!order) return;

  replyWaiting.set(ctx.from!.id, { orderId, orderToken: order.token });

  const lang = driver.driver_language ?? 'ru';
  const prompts: Record<string, string> = {
    ru: '✏️ Напишите сообщение клиенту:',
    ka: '✏️ დაწერეთ შეტყობინება კლიენტს:',
    en: '✏️ Type your message to the client:',
  };
  await ctx.reply(prompts[lang] ?? prompts.ru);
});

// ─── ✅ Завершить заказ ───────────────────────────────────────────────────────

bot.callbackQuery(/^complete_order:(.+)$/, async (ctx) => {
  const orderId = ctx.match[1];
  await ctx.answerCallbackQuery();

  const { data: driver } = await supabaseAdmin
    .from('tender_drivers')
    .select('id, name, driver_language, completed_orders, total_earned')
    .eq('telegram_id', ctx.from!.id)
    .single();

  if (!driver) return;

  const { data: order } = await supabaseAdmin
    .from('tender_orders')
    .select('id, status')
    .eq('id', orderId)
    .eq('executor_id', driver.id)
    .single();

  if (!order || order.status === 'completed') {
    await ctx.reply('Заказ уже завершён.');
    return;
  }

  await supabaseAdmin.from('tender_orders')
    .update({ status: 'completed' })
    .eq('id', orderId);

  // Обновляем статистику исполнителя
  const { data: bid } = await supabaseAdmin
    .from('tender_bids')
    .select('amount')
    .eq('order_id', orderId)
    .eq('driver_id', driver.id)
    .eq('status', 'winner')
    .single();

  await supabaseAdmin.from('tender_drivers').update({
    completed_orders: (driver.completed_orders ?? 0) + 1,
    total_earned: (driver.total_earned ?? 0) + (bid?.amount ?? 0),
    active_order_id: null,
  }).eq('id', driver.id);

  const lang = driver.driver_language ?? 'ru';
  const msgs: Record<string, string> = {
    ru: `✅ *Заказ завершён!*\n\nОтличная работа, ${driver.name}! 💪\nЗаработано: ${bid?.amount ?? 0} ₾`,
    ka: `✅ *შეკვეთა დასრულდა!*\n\nშესანიშნავი სამუშაო, ${driver.name}! 💪\nგამომუშავებული: ${bid?.amount ?? 0} ₾`,
    en: `✅ *Order completed!*\n\nGreat work, ${driver.name}! 💪\nEarned: ${bid?.amount ?? 0} ₾`,
  };

  await ctx.editMessageText(msgs[lang] ?? msgs.ru, {
    parse_mode: 'Markdown',
    reply_markup: { inline_keyboard: [] },
  });
});

// ─── ⚠️ Форс-мажор (пересмотр цены) ─────────────────────────────────────────

bot.callbackQuery(/^sos_order:(.+)$/, async (ctx) => {
  const orderId = ctx.match[1];
  await ctx.answerCallbackQuery();

  const { data: driver } = await supabaseAdmin
    .from('tender_drivers')
    .select('id, driver_language')
    .eq('telegram_id', ctx.from!.id)
    .single();

  if (!driver) return;

  replyWaiting.set(ctx.from!.id, { orderId, orderToken: `__sos__${orderId}` });

  const lang = driver.driver_language ?? 'ru';
  const prompts: Record<string, string> = {
    ru: '⚠️ Укажите новую цену (только число, например: 250):',
    ka: '⚠️ მიუთითეთ ახალი ფასი (მხოლოდ რიცხვი, მაგ: 250):',
    en: '⚠️ Enter the new price (number only, e.g.: 250):',
  };
  await ctx.reply(prompts[lang] ?? prompts.ru);
});

// ─── Выбор заказа из списка ───────────────────────────────────────────────────

bot.callbackQuery(/^select_order:(.+)$/, async (ctx) => {
  const orderId = ctx.match[1];
  const telegramId = ctx.from!.id;

  await ctx.answerCallbackQuery();

  const { data: driver } = await supabaseAdmin
    .from('tender_drivers')
    .select('id, name, status, driver_language')
    .eq('telegram_id', telegramId)
    .single();

  if (!driver || driver.status !== 'active') return;

  // Запоминаем выбранный заказ
  await supabaseAdmin.from('tender_drivers').update({ active_order_id: orderId }).eq('id', driver.id);

  const pending = pendingMessages.get(telegramId);
  pendingMessages.delete(telegramId);

  const lang = driver.driver_language ?? 'ru';

  if (pending) {
    await ctx.editMessageText('✅ Заказ выбран. Обрабатываю...');
    await handleDriverMessage(ctx, driver, orderId, pending, lang);
  } else {
    const confirms: Record<string, string> = {
      ru: '✅ Заказ выбран. Теперь пишите — отвечу в контексте этого заказа.',
      ka: '✅ შეკვეთა არჩეულია. ახლა დაწერეთ — ვუპასუხებ ამ შეკვეთის კონტექსტში.',
      en: '✅ Order selected. Write your message — I\'ll reply in the context of this order.',
    };
    await ctx.editMessageText(confirms[lang] ?? confirms.ru);
  }
});

async function handleDriverMessage(
  ctx: Context,
  driver: { id: string; name: string; driver_language: string | null },
  orderId: string,
  text: string,
  lang: string,
) {
  const thinking = await ctx.reply('🤔 ...');
  try {
    const reply = await chatWithAdvisor({
      role: 'driver',
      userId: driver.id,
      orderId,
      userMessage: text,
      userName: driver.name,
      lang,
    });
    await ctx.api.editMessageText(ctx.chat!.id, thinking.message_id, reply);
  } catch (err) {
    console.error('[driver advisor]', err);
    await ctx.api.editMessageText(ctx.chat!.id, thinking.message_id, '❌ Ошибка. Попробуйте ещё раз.');
  }
}

// ─── Живая карточка заказа ───────────────────────────────────────────────────

async function refreshOrderCard(telegramId: number, messageId: number, orderId: string) {
  const { data: order } = await supabaseAdmin
    .from('tender_orders')
    .select('id, token, cargo_description, localized_description, scheduled_at, notes, media_urls, status, category, client_budget')
    .eq('id', orderId)
    .single();
  if (!order) return;

  const { data: driver } = await supabaseAdmin
    .from('tender_drivers')
    .select('id, driver_language')
    .eq('telegram_id', telegramId)
    .single();
  if (!driver) return;

  const lang = driver.driver_language ?? 'ru';

  // Текущая ставка исполнителя
  const { data: bid } = await supabaseAdmin
    .from('tender_bids')
    .select('amount, status')
    .eq('order_id', orderId)
    .eq('driver_id', driver.id)
    .single();

  // Вопросы исполнителя по этому заказу
  const { data: questions } = await supabaseAdmin
    .from('order_questions')
    .select('question_original, answer_translated, status')
    .eq('order_id', orderId)
    .eq('driver_id', driver.id)
    .order('created_at', { ascending: true });

  const localized = order.localized_description as Record<string, string> | null;
  const description = localized?.[lang] ?? localized?.['ru'] ?? order.cargo_description ?? 'не указано';
  const budget = order.client_budget as number | null;
  const hasMedia = Array.isArray(order.media_urls) && order.media_urls.length > 0;

  const headers: Record<string, string> = {
    ru: '📦 ЗАКАЗ — mushebi.ge', ka: '📦 შეკვეთა — mushebi.ge', en: '📦 ORDER — mushebi.ge',
  };

  let text = `${headers[lang] ?? headers.ru}\n\n📋 ${description}\n`;
  if (budget) text += (lang === 'ka' ? `💰 ბიუჯეტი: ${budget} ₾\n` : lang === 'en' ? `💰 Budget: up to ${budget} ₾\n` : `💰 Бюджет: до ${budget} ₾\n`);
  if (hasMedia) text += (lang === 'ka' ? '📷 ფოტო არის\n' : lang === 'en' ? '📷 Has photos\n' : '📷 Есть фото\n');

  // Вопросы и ответы
  if (questions && questions.length > 0) {
    text += '\n';
    for (const q of questions) {
      const ans = q.answer_translated as Record<string, string> | null;
      const ansText = ans?.[lang] ?? ans?.['ru'];
      if (q.status === 'answered' && ansText) {
        text += `❓ ${q.question_original}\n💬 ${ansText}\n`;
      } else {
        text += `❓ ${q.question_original}\n⏳ ${lang === 'ka' ? 'პასუხს ელოდება' : lang === 'en' ? 'Awaiting answer' : 'Ожидает ответа'}\n`;
      }
    }
  }

  // Статус ставки
  const keyboard = new InlineKeyboard();
  if (bid && bid.status === 'pending' && bid.amount > 0) {
    text += `\n✅ ${lang === 'ka' ? 'თქვენი შეთავაზება' : lang === 'en' ? 'Your bid' : 'Ваша ставка'}: ${bid.amount} ₾`;
    keyboard.text(lang === 'ka' ? '✏️ შეცვლა' : lang === 'en' ? '✏️ Change price' : '✏️ Изменить цену', `offer:${orderId}`)
      .text(lang === 'ka' ? '❌ გაუქმება' : lang === 'en' ? '❌ Withdraw' : '❌ Отозвать', `withdraw:${orderId}`);
    keyboard.row().text(lang === 'ka' ? '❓ კითხვა' : lang === 'en' ? '❓ Ask question' : '❓ Задать вопрос', `ask_question:${orderId}`);
  } else if (!bid || bid.amount === 0) {
    BID_AMOUNTS.forEach(a => keyboard.text(`${a} ₾`, `bid:${orderId}:${a}`));
    keyboard.row().text(lang === 'ka' ? '✍️ სხვა ფასი' : lang === 'en' ? '✍️ Custom price' : '✍️ Своя цена', `offer:${orderId}`);
    keyboard.row().text(lang === 'ka' ? '❓ კითხვა' : lang === 'en' ? '❓ Ask question' : '❓ Задать вопрос', `ask_question:${orderId}`);
  }

  await bot.api.editMessageText(telegramId, messageId, text, {
    reply_markup: keyboard,
  }).catch(() => {});
}

// ─── Рассылка заказа всем активным водителям ─────────────────────────────────

const BID_AMOUNTS = [100, 130, 150, 180];

const SPEC_LABELS: Record<string, string> = {
  mover: '🚛 Грузчик',
  driver: '🚐 Водитель',
  handyman: '🔧 Разнорабочий',
};

function buildOrderText(
  order: Record<string, unknown>,
  lang: string,
  driverName: string
): string {
  // Используем локализованное описание если оно есть (после AI-обработки)
  const localized = order.localized_description as Record<string, string> | null;
  const description = localized?.[lang] ?? localized?.['ru'] ?? order.cargo_description ?? 'не указано';

  const scheduledAt = order.scheduled_at as string | null;
  const notes = order.notes as string | null;
  const hasMedia = Array.isArray(order.media_urls) && order.media_urls.length > 0;

  const when = scheduledAt
    ? new Date(scheduledAt).toLocaleString(lang === 'ka' ? 'ka-GE' : lang === 'en' ? 'en-US' : 'ru-RU', { timeZone: 'Asia/Tbilisi' })
    : (lang === 'ka' ? 'რაც შეიძლება მალე' : lang === 'en' ? 'As soon as possible' : 'как можно скорее');

  const headers: Record<string, string> = {
    ru: `📦 *НОВЫЙ ЗАКАЗ — mushebi.ge*`,
    ka: `📦 *ახალი შეკვეთა — mushebi.ge*`,
    en: `📦 *NEW ORDER — mushebi.ge*`,
  };

  const labels: Record<string, Record<string, string>> = {
    ru: { when: '📅 Когда', task: '📋 Задача', notes: '📝 Примечания', media: '📷 Есть фото', bid: '💰 Выберите ставку' },
    ka: { when: '📅 როდის', task: '📋 დავალება', notes: '📝 შენიშვნები', media: '📷 ფოტო არის', bid: '💰 აირჩიეთ შეთავაზება' },
    en: { when: '📅 When', task: '📋 Task', notes: '📝 Notes', media: '📷 Has photos', bid: '💰 Choose your bid' },
  };

  const l = labels[lang] ?? labels['ru'];
  const header = headers[lang] ?? headers['ru'];
  const budget = order.client_budget as number | null;

  const budgetLine = budget
    ? (lang === 'ka' ? `💰 ბიუჯეტი: მაქსიმუმ ${budget} ₾\n` : lang === 'en' ? `💰 Budget: up to ${budget} ₾\n` : `💰 Бюджет клиента: до ${budget} ₾\n`)
    : '';

  return (
    `${header}\n\n` +
    `${l.task}: ${description}\n` +
    `${l.when}: ${when}\n` +
    budgetLine +
    (notes ? `${l.notes}: ${notes}\n` : '') +
    (hasMedia ? `${l.media}\n` : '') +
    `\n${l.bid}:`
  );
}

// Какие специализации получают заказы какой категории
const CATEGORY_TO_SPECS: Record<string, string[]> = {
  moving:      ['mover', 'driver', 'moving', 'handyman'],
  transport:   ['driver', 'mover', 'moving'],
  cleaning:    ['handyman', 'cleaner', 'cleaning'],
  repair:      ['handyman', 'electrician', 'plumber', 'repair'],
  electricity: ['electrician', 'handyman', 'electrical'],
  plumbing:    ['plumber', 'handyman', 'plumbing'],
  general:     ['mover', 'driver', 'handyman', 'electrician', 'plumber', 'cleaner', 'moving', 'cleaning', 'electrical', 'plumbing', 'repair'],
};

export async function sendTenderToDrivers(orderId: string): Promise<void> {
  const { data: order } = await supabaseAdmin
    .from('tender_orders')
    .select('id, token, cargo_description, localized_description, scheduled_at, notes, media_urls, status, category, client_budget')
    .eq('id', orderId)
    .single();

  if (!order) return;

  const category = (order.category as string) ?? 'general';
  const allowedSpecs = CATEGORY_TO_SPECS[category] ?? CATEGORY_TO_SPECS['general'];

  const { data: drivers } = await supabaseAdmin
    .from('tender_drivers')
    .select('id, telegram_id, name, driver_language, telegram_chat_id, specialization')
    .eq('status', 'active')
    .not('telegram_id', 'is', null);

  // Фильтруем по специализации (если у исполнителя нет специализации — показываем всё)
  const filteredDrivers = (drivers ?? []).filter(
    (d) => !d.specialization || allowedSpecs.includes(d.specialization)
  );

  if (filteredDrivers.length === 0) return;

  const hasMedia = Array.isArray(order.media_urls) && order.media_urls.length > 0;

  for (const driver of filteredDrivers) {
    if (!driver.telegram_id) continue;
    try {
      const lang = driver.driver_language ?? 'ru';
      const text = buildOrderText(order as Record<string, unknown>, lang, driver.name);

      // Ссылка на заказ с driver_id — чтобы исполнитель мог задавать вопросы
      const orderUrl = `https://mushebi.ge/feed/${order.token}?driver_id=${driver.id}`;

      const keyboard = new InlineKeyboard();
      BID_AMOUNTS.forEach((amount) => { keyboard.text(`${amount} ₾`, `bid:${orderId}:${amount}`); });
      keyboard.row().text('✍️ Своя цена', `offer:${orderId}`);
      keyboard.row().text('❓ Задать вопрос клиенту', `ask_question:${orderId}`);

      const mediaUrls = order.media_urls as string[] | null;
      const images = mediaUrls ? mediaUrls.filter(u => !u.match(/\.(mp4|mov|webm)$/i)) : [];
      const videos = mediaUrls ? mediaUrls.filter(u => u.match(/\.(mp4|mov|webm)$/i)) : [];

      let sent: { message_id: number };

      if (images.length >= 1) {
        // Первое фото — caption без Markdown (пользовательский текст может ломать парсер)
        const plainCaption = text.replace(/\*/g, '').slice(0, 1024);
        sent = await bot.api.sendPhoto(driver.telegram_id, images[0], {
          caption: plainCaption,
          reply_markup: keyboard,
        });
        // Остальные фото — медиагруппой следом
        if (images.length > 1) {
          await bot.api.sendMediaGroup(
            driver.telegram_id,
            images.slice(1, 10).map(url => ({ type: 'photo' as const, media: url }))
          ).catch(() => {});
        }
      } else {
        // Нет фото — просто карточка с кнопками
        sent = await bot.api.sendMessage(driver.telegram_id, text, {
          parse_mode: 'Markdown',
          reply_markup: keyboard,
        });
      }

      // Видео — по одному после основного сообщения
      for (const url of videos.slice(0, 3)) {
        await bot.api.sendVideo(driver.telegram_id, url).catch(() => {});
      }

      // Сохраняем telegram_chat_id для уведомлений об ответах
      if (!driver.telegram_chat_id) {
        await supabaseAdmin
          .from('tender_drivers')
          .update({ telegram_chat_id: driver.telegram_id })
          .eq('id', driver.id);
      }

      await supabaseAdmin.from('tender_bids').upsert(
        { order_id: orderId, driver_id: driver.id, amount: 0, status: 'pending',
          telegram_message_id: sent.message_id },
        { onConflict: 'order_id,driver_id' }
      );
    } catch (err) {
      console.error(`[sendTenderToDrivers] driver ${driver.id}:`, err);
    }
  }

  // Anti-Churn: если через 10 мин нет ставок — напоминаем исполнителям
  setTimeout(() => checkAndNudgeDrivers(orderId), 10 * 60 * 1000);
}

// Если через 10 мин нет ни одной реальной ставки — шлём напоминание
async function checkAndNudgeDrivers(orderId: string): Promise<void> {
  const { data: bids } = await supabaseAdmin
    .from('tender_bids')
    .select('id')
    .eq('order_id', orderId)
    .gt('amount', 0);

  if (bids && bids.length > 0) return; // уже есть ставки

  const { data: order } = await supabaseAdmin
    .from('tender_orders')
    .select('token, cargo_description, status')
    .eq('id', orderId)
    .single();

  if (!order || order.status !== 'bidding') return;

  const { data: drivers } = await supabaseAdmin
    .from('tender_drivers')
    .select('telegram_id, driver_language')
    .eq('status', 'active')
    .not('telegram_id', 'is', null);

  if (!drivers) return;

  const msgs: Record<string, string> = {
    ru: `🔔 Напоминание: есть новый заказ без предложений!\n\n📋 ${order.cargo_description ?? ''}\n\nБудьте первым → https://mushebi.ge/feed/${order.token}`,
    ka: `🔔 შეხსენება: ახალი შეკვეთა შეთავაზებების გარეშე!\n\n📋 ${order.cargo_description ?? ''}\n\nიყავი პირველი → https://mushebi.ge/feed/${order.token}`,
    en: `🔔 Reminder: new order with no bids yet!\n\n📋 ${order.cargo_description ?? ''}\n\nBe first → https://mushebi.ge/feed/${order.token}`,
  };

  for (const driver of drivers) {
    if (!driver.telegram_id) continue;
    const lang = driver.driver_language ?? 'ru';
    try {
      await bot.api.sendMessage(driver.telegram_id, msgs[lang] ?? msgs['ru']);
    } catch {}
  }
}
