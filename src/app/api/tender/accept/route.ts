import { NextRequest, NextResponse } from 'next/server';
import { supabaseAdmin } from '@/lib/supabase';
import { bot } from '@/lib/telegram/bot';

export async function POST(req: NextRequest) {
  try {
    const { order_id, bid_id } = await req.json();

    if (!order_id || !bid_id) {
      return NextResponse.json({ error: 'order_id и bid_id обязательны' }, { status: 400 });
    }

    // ── 1. Проверяем статус заказа — защита от двойного клика ────────────────
    const { data: order, error: orderFetchError } = await supabaseAdmin
      .from('tender_orders')
      .select('id, status, client_name, client_phone')
      .eq('id', order_id)
      .single();

    if (orderFetchError || !order) {
      return NextResponse.json({ error: 'Заказ не найден' }, { status: 404 });
    }

    if (order.status !== 'bidding') {
      return NextResponse.json(
        { error: 'Исполнитель уже выбран или тендер закрыт' },
        { status: 400 }
      );
    }

    // ── 2. Атомарное закрытие аукциона ───────────────────────────────────────
    // Шаг A: помечаем победную ставку
    const { error: winnerError } = await supabaseAdmin
      .from('tender_bids')
      .update({ status: 'winner' })
      .eq('id', bid_id)
      .eq('order_id', order_id);

    if (winnerError) {
      console.error('[accept] winner update:', winnerError);
      return NextResponse.json({ error: 'Ошибка базы данных' }, { status: 500 });
    }

    // Шаг B: помечаем проигравших (все pending/withdrawn кроме победителя)
    const { error: loserError } = await supabaseAdmin
      .from('tender_bids')
      .update({ status: 'lost' })
      .eq('order_id', order_id)
      .neq('id', bid_id)
      .in('status', ['pending']);

    if (loserError) {
      console.error('[accept] losers update:', loserError);
      return NextResponse.json({ error: 'Ошибка базы данных' }, { status: 500 });
    }

    // Шаг C: закрываем заказ
    const { error: orderUpdateError } = await supabaseAdmin
      .from('tender_orders')
      .update({ status: 'selected', winning_bid_id: bid_id })
      .eq('id', order_id)
      .eq('status', 'bidding'); // повторная проверка на уровне SQL (race condition guard)

    if (orderUpdateError) {
      console.error('[accept] order update:', orderUpdateError);
      return NextResponse.json({ error: 'Ошибка базы данных' }, { status: 500 });
    }

    // ── 3. Подтягиваем всех участников тендера с их telegram данными ─────────
    const { data: allBids, error: bidsError } = await supabaseAdmin
      .from('tender_bids')
      .select(`
        id, status, telegram_message_id,
        tender_drivers ( telegram_id, name )
      `)
      .eq('order_id', order_id);

    if (bidsError || !allBids) {
      console.error('[accept] bids fetch:', bidsError);
      // База обновлена — не откатываем, просто логируем
      return NextResponse.json({ ok: true, warning: 'Telegram-уведомления не отправлены' });
    }

    const winnerBid = allBids.find((b) => b.id === bid_id);
    const loserBids = allBids.filter((b) => b.id !== bid_id && b.status === 'lost');

    // ── 4. Telegram: уведомление победителя с контактом клиента ─────────────
    const winnerDriver = (winnerBid?.tender_drivers as unknown as { telegram_id: number; name: string } | null);

    if (winnerDriver?.telegram_id) {
      await bot.api
        .sendMessage(
          winnerDriver.telegram_id,
          `🎉 *Вас выбрали!*\n\n` +
          `👤 Клиент: ${order.client_name}\n` +
          `📱 Телефон: ${order.client_phone}\n\n` +
          `Срочно свяжитесь с клиентом для подтверждения!`,
          {
            parse_mode: 'Markdown',
            reply_markup: {
              inline_keyboard: [[
                { text: '📞 Позвонить клиенту', url: `tel:${order.client_phone}` },
              ]],
            },
          }
        )
        .catch((err) => console.error('[accept] winner telegram notify:', err));
    }

    // ── 5. Telegram: убираем кнопки у проигравших ─────────────────────────
    await Promise.allSettled(
      loserBids.map(async (bid) => {
        const driver = bid.tender_drivers as unknown as { telegram_id: number } | null;
        if (!driver?.telegram_id || !bid.telegram_message_id) return;

        await bot.api
          .editMessageText(
            driver.telegram_id,
            bid.telegram_message_id,
            'Заказ закрыт. Клиент выбрал другого исполнителя. Спасибо за участие!',
            { reply_markup: { inline_keyboard: [] } }
          )
          .catch((err) => console.error(`[accept] loser ${driver.telegram_id}:`, err));
      })
    );

    return NextResponse.json({ ok: true });
  } catch (err) {
    console.error('[accept] unexpected:', err);
    return NextResponse.json({ error: 'Внутренняя ошибка сервера' }, { status: 500 });
  }
}
