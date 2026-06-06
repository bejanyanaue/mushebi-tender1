import { Bot, Context, InlineKeyboard } from 'grammy';
import { supabaseAdmin } from '@/lib/supabase';

export const bot = new Bot(process.env.TELEGRAM_BOT_TOKEN!);

// ─── /start: регистрация водителя ────────────────────────────────────────────

bot.command('start', async (ctx) => {
  await ctx.reply(
    'Привет! 👋 Это бот для получения заказов mushebi.ge.\n\nНажмите кнопку ниже, чтобы отправить свой контакт и зарегистрироваться как исполнитель.',
    {
      reply_markup: {
        keyboard: [[{ text: '📱 Отправить мой контакт', request_contact: true }]],
        resize_keyboard: true,
        one_time_keyboard: true,
      },
    }
  );
});

// ─── Получение контакта: привязка telegram_id к профилю водителя ─────────────

bot.on('message:contact', async (ctx) => {
  const contact = ctx.message.contact;

  // Telegram отдаёт номер в формате +995... или 995... — нормализуем
  const rawPhone = contact.phone_number.replace(/\s+/g, '');
  const phone = rawPhone.startsWith('+') ? rawPhone : `+${rawPhone}`;

  const { data: driver, error } = await supabaseAdmin
    .from('tender_drivers')
    .update({ telegram_id: ctx.from!.id })
    .eq('phone', phone)
    .eq('status', 'active')
    .select('id, name')
    .single();

  if (error || !driver) {
    await ctx.reply(
      '❌ Ваш номер не найден в системе. Обратитесь к менеджеру mushebi.ge для регистрации.',
      { reply_markup: { remove_keyboard: true } }
    );
    return;
  }

  await ctx.reply(
    `✅ ${driver.name}, вы успешно подключены! Теперь вы будете получать новые заказы.`,
    { reply_markup: { remove_keyboard: true } }
  );
});

// ─── Обработка ставок: callback_query bid:[order_id]:[amount] ─────────────────

bot.on('callback_query:data', async (ctx) => {
  const data = ctx.callbackQuery.data;

  if (data.startsWith('bid:')) {
    await handleBid(ctx);
    return;
  }

  if (data.startsWith('withdraw:')) {
    await handleWithdraw(ctx);
    return;
  }

  if (data.startsWith('renegotiate:')) {
    await handleRenegotiate(ctx);
    return;
  }

  if (data.startsWith('offer:')) {
    await handleOfferPrompt(ctx);
    return;
  }

  await ctx.answerCallbackQuery();
});

async function handleBid(ctx: Context) {
  const parts = ctx.callbackQuery!.data!.split(':');
  // формат: bid:[order_id]:[amount]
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

  // Ищем водителя по telegram_id
  const { data: driver } = await supabaseAdmin
    .from('tender_drivers')
    .select('id')
    .eq('telegram_id', ctx.from!.id)
    .single();

  if (!driver) {
    await ctx.answerCallbackQuery({ text: 'Вы не зарегистрированы. Введите /start' });
    return;
  }

  // Проверяем, что аукцион ещё идёт
  const { data: order } = await supabaseAdmin
    .from('tender_orders')
    .select('status')
    .eq('id', orderId)
    .single();

  if (!order || order.status !== 'bidding') {
    await ctx.answerCallbackQuery({
      text: 'Тендер уже закрыт или исполнитель выбран',
      show_alert: true,
    });
    // Убираем кнопки у этого водителя
    await ctx.editMessageReplyMarkup({ reply_markup: { inline_keyboard: [] } });
    return;
  }

  // UPSERT ставки — один водитель, одна ставка на заказ
  const { error: upsertError } = await supabaseAdmin
    .from('tender_bids')
    .upsert(
      {
        order_id: orderId,
        driver_id: driver.id,
        amount,
        status: 'pending',
        telegram_message_id: ctx.callbackQuery!.message?.message_id ?? null,
      },
      { onConflict: 'order_id,driver_id' }
    );

  if (upsertError) {
    await ctx.answerCallbackQuery({ text: 'Ошибка сохранения ставки. Попробуйте ещё раз.' });
    return;
  }

  await ctx.answerCallbackQuery({ text: `Ставка ${amount} ₾ принята!` });

  // Перерисовываем сообщение: убираем кнопки ставок, оставляем управление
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

  if (!driver) {
    await ctx.answerCallbackQuery();
    return;
  }

  await supabaseAdmin
    .from('tender_bids')
    .update({ status: 'withdrawn' })
    .eq('order_id', orderId)
    .eq('driver_id', driver.id);

  await ctx.answerCallbackQuery({ text: 'Ставка отозвана.' });
  await ctx.editMessageReplyMarkup({ reply_markup: { inline_keyboard: [] } });
  await ctx.editMessageText(
    (ctx.callbackQuery!.message?.text ?? '').split('\n\n✅')[0] +
      '\n\n❌ Вы отозвали свою ставку по этому заказу.'
  );
}

async function handleRenegotiate(ctx: Context) {
  const orderId = ctx.callbackQuery!.data!.split(':')[1];
  await ctx.answerCallbackQuery();
  // Просим ввести новую цену — сохраняем состояние через текст сообщения
  await ctx.reply(
    `Введите новую цену для заказа (только число, например: 180).\n\nФормат ответа: /newprice ${orderId} 180`
  );
}

// /newprice [order_id] [amount] — изменение цены на месте (форс-мажор)
bot.command('newprice', async (ctx) => {
  const args = ctx.match.trim().split(' ');
  if (args.length !== 2) {
    await ctx.reply('Неверный формат. Пример: /newprice abc123 180');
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

  if (!driver) {
    await ctx.reply('Вы не зарегистрированы. Введите /start');
    return;
  }

  // Проверяем, что водитель является победителем этого заказа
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

  // Переводим заказ в renegotiation и сохраняем запрошенную сумму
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
    `⚠️ Запрос на пересмотр цены до *${amount} ₾* отправлен клиенту. Ожидайте подтверждения.`,
    { parse_mode: 'Markdown' }
  );
});

// ─── offer: кнопка «Предложить свою цену» ────────────────────────────────────

async function handleOfferPrompt(ctx: Context) {
  const orderId = ctx.callbackQuery!.data!.split(':')[1];
  await ctx.answerCallbackQuery();
  await ctx.reply(
    `Введите вашу цену и комментарий одним сообщением.\n\nФормат: /offer ${orderId} 200 Сделаю быстро и аккуратно`
  );
}

// /offer [order_id] [amount] [comment...]
bot.command('offer', async (ctx) => {
  const parts = ctx.match.trim().split(' ');
  if (parts.length < 2) {
    await ctx.reply('Формат: /offer <order_id> <цена> [комментарий]\nПример: /offer abc123 200 Работаю быстро');
    return;
  }

  const [orderId, amountStr, ...commentParts] = parts;
  const amount = parseFloat(amountStr);
  const comment = commentParts.join(' ').trim() || null;

  if (isNaN(amount) || amount <= 0) {
    await ctx.reply('Некорректная сумма. Пример: /offer abc123 200');
    return;
  }

  const { data: driver } = await supabaseAdmin
    .from('tender_drivers')
    .select('id')
    .eq('telegram_id', ctx.from!.id)
    .single();

  if (!driver) {
    await ctx.reply('Вы не зарегистрированы. Введите /start');
    return;
  }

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

  if (error) {
    await ctx.reply('Ошибка отправки. Попробуйте ещё раз.');
    return;
  }

  const actionKeyboard = new InlineKeyboard()
    .text('✏️ Изменить цену', `renegotiate:${orderId}`)
    .text('❌ Отозвать', `withdraw:${orderId}`);

  await ctx.api.editMessageText(
    ctx.from!.id, sent.message_id,
    `✅ Ставка *${amount} ₾* отправлена клиенту.` + (comment ? `\n💬 "${comment}"` : '') + '\n\nОжидайте решения.',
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
  BID_AMOUNTS.forEach((amount) => {
    keyboard.text(`${amount} ₾`, `bid:${orderId}:${amount}`);
  });
  keyboard.row().text('✍️ Своя цена', `offer:${orderId}`);
  if (hasMedia) {
    keyboard.row().url('📷 Посмотреть фото/видео', orderUrl);
  }

  for (const driver of drivers) {
    if (!driver.telegram_id) continue;

    try {
      const sent = await bot.api.sendMessage(driver.telegram_id, text, {
        parse_mode: 'Markdown',
        reply_markup: keyboard,
      });

      // Сохраняем telegram_message_id в bid-записи как pending-заглушку,
      // чтобы потом редактировать/удалять кнопки у проигравших
      await supabaseAdmin.from('tender_bids').upsert(
        {
          order_id: orderId,
          driver_id: driver.id,
          amount: 0,              // placeholder — заменится реальной ставкой
          status: 'pending',
          telegram_message_id: sent.message_id,
        },
        { onConflict: 'order_id,driver_id' }
      );
    } catch (err) {
      // Не останавливаем рассылку если один водитель недоступен
      console.error(`[sendTenderToDrivers] driver ${driver.id} telegram_id ${driver.telegram_id}:`, err);
    }
  }
}
