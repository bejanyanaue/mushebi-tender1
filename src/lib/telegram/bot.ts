import { Bot, Context, InlineKeyboard } from 'grammy';
import { supabaseAdmin } from '@/lib/supabase';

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

  // Не в процессе регистрации
  if (!state) return;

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

  const actionKeyboard = new InlineKeyboard()
    .text('✏️ Изменить цену', `renegotiate:${orderId}`)
    .text('❌ Отозвать', `withdraw:${orderId}`);

  await ctx.editMessageText(
    (ctx.callbackQuery!.message?.text ?? '') +
      `\n\n✅ Ваша ставка: *${amount} ₾* отправлена клиенту. Ожидайте решения.`,
    { parse_mode: 'Markdown', reply_markup: actionKeyboard }
  );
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
  await ctx.editMessageText(
    (ctx.callbackQuery!.message?.text ?? '').split('\n\n✅')[0] +
      '\n\n❌ Вы отозвали свою ставку по этому заказу.'
  );
}

async function handleRenegotiate(ctx: Context) {
  const orderId = ctx.callbackQuery!.data!.split(':')[1];
  await ctx.answerCallbackQuery();
  await ctx.reply(
    `Введите новую цену командой:\n/newprice ${orderId} 180`
  );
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
  await ctx.answerCallbackQuery();
  await ctx.reply(`Введите вашу цену:\n/offer ${orderId} 200 Комментарий`);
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

// ─── Рассылка заказа всем активным водителям ─────────────────────────────────

const BID_AMOUNTS = [100, 130, 150, 180];

export async function sendTenderToDrivers(orderId: string): Promise<void> {
  const { data: order } = await supabaseAdmin
    .from('tender_orders')
    .select('*')
    .eq('id', orderId)
    .single();

  if (!order) return;

  const { data: drivers } = await supabaseAdmin
    .from('tender_drivers')
    .select('id, telegram_id, name')
    .eq('status', 'active')
    .not('telegram_id', 'is', null);

  if (!drivers || drivers.length === 0) return;

  const scheduledText = order.scheduled_at
    ? `📅 Когда: ${new Date(order.scheduled_at).toLocaleString('ru-RU', { timeZone: 'Asia/Tbilisi' })}`
    : '📅 Когда: как можно скорее';

  const orderUrl = `https://mushebi.ge/tender/order/${order.token}`;
  const hasMedia = order.media_urls && order.media_urls.length > 0;

  const text =
    `🚛 *НОВЫЙ ТЕНДЕР — mushebi.ge*\n\n` +
    `📍 Откуда: ${order.address_from}\n` +
    `📍 Куда: ${order.address_to}\n` +
    `📦 Груз: ${order.cargo_description ?? 'не указано'}\n` +
    `👷 Грузчиков: ${order.workers_needed}\n` +
    `🚐 Машин: ${order.vehicles_needed}\n` +
    `${scheduledText}\n` +
    (order.notes ? `📝 Примечания: ${order.notes}\n` : '') +
    (hasMedia ? `📷 Есть фото/видео груза\n` : '') +
    `\n💰 Выберите вашу ставку:`;

  const keyboard = new InlineKeyboard();
  BID_AMOUNTS.forEach((amount) => { keyboard.text(`${amount} ₾`, `bid:${orderId}:${amount}`); });
  keyboard.row().text('✍️ Своя цена', `offer:${orderId}`);
  if (hasMedia) { keyboard.row().url('📷 Посмотреть фото/видео', orderUrl); }

  for (const driver of drivers) {
    if (!driver.telegram_id) continue;
    try {
      const sent = await bot.api.sendMessage(driver.telegram_id, text, {
        parse_mode: 'Markdown',
        reply_markup: keyboard,
      });

      await supabaseAdmin.from('tender_bids').upsert(
        { order_id: orderId, driver_id: driver.id, amount: 0, status: 'pending',
          telegram_message_id: sent.message_id },
        { onConflict: 'order_id,driver_id' }
      );
    } catch (err) {
      console.error(`[sendTenderToDrivers] driver ${driver.id}:`, err);
    }
  }
}
