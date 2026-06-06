import { NextRequest, NextResponse } from 'next/server';
import { supabaseAdmin } from '@/lib/supabase';
import { bot } from '@/lib/telegram/bot';

export async function POST(req: NextRequest) {
  try {
    const { order_id, bid_id } = await req.json();
    if (!order_id || !bid_id) {
      return NextResponse.json({ error: 'order_id и bid_id обязательны' }, { status: 400 });
    }

    // Проверяем статус — защита от двойного нажатия
    const { data: order, error: orderError } = await supabaseAdmin
      .from('tender_orders')
      .select('id, status, client_name, client_phone')
      .eq('id', order_id)
      .single();

    if (orderError || !order) {
      return NextResponse.json({ error: 'Заказ не найден' }, { status: 404 });
    }
    if (order.status !== 'bidding') {
      return NextResponse.json({ error: 'Исполнитель уже выбран или тендер закрыт' }, { status: 400 });
    }

    // Получаем driver_id победителя
    const { data: winBid } = await supabaseAdmin
      .from('tender_bids')
      .select('driver_id')
      .eq('id', bid_id)
      .single();

    if (!winBid) {
      return NextResponse.json({ error: 'Ставка не найдена' }, { status: 404 });
    }

    // Атомарное закрытие
    await supabaseAdmin
      .from('tender_bids')
      .update({ status: 'winner' })
      .eq('id', bid_id);

    await supabaseAdmin
      .from('tender_bids')
      .update({ status: 'lost' })
      .eq('order_id', order_id)
      .neq('id', bid_id)
      .eq('status', 'pending');

    await supabaseAdmin
      .from('tender_orders')
      .update({
        status: 'selected',
        winning_bid_id: bid_id,
        executor_id: winBid.driver_id,
      })
      .eq('id', order_id)
      .eq('status', 'bidding'); // race condition guard

    // Telegram уведомления
    const { data: allBids } = await supabaseAdmin
      .from('tender_bids')
      .select('id, status, telegram_message_id, tender_drivers ( telegram_id, name )')
      .eq('order_id', order_id);

    if (allBids) {
      const winner = allBids.find((b) => b.id === bid_id);
      const losers = allBids.filter((b) => b.id !== bid_id && b.status === 'lost');

      const winnerTgId = (winner?.tender_drivers as unknown as { telegram_id: number } | null)?.telegram_id;
      if (winnerTgId) {
        await bot.api.sendMessage(
          winnerTgId,
          `🎉 *Вас выбрали!*\n\n👤 Клиент: ${order.client_name}\n📱 Телефон: ${order.client_phone}\n\nСвяжитесь с клиентом для подтверждения!`,
          {
            parse_mode: 'Markdown',
            reply_markup: {
              inline_keyboard: [[{ text: '📞 Позвонить клиенту', url: `tel:${order.client_phone}` }]],
            },
          }
        ).catch(console.error);
      }

      await Promise.allSettled(
        losers.map(async (bid) => {
          const tgId = (bid.tender_drivers as unknown as { telegram_id: number } | null)?.telegram_id;
          if (!tgId || !bid.telegram_message_id) return;
          await bot.api.editMessageText(
            tgId, bid.telegram_message_id,
            'Заказ закрыт. Клиент выбрал другого мастера. Спасибо за участие!',
            { reply_markup: { inline_keyboard: [] } }
          ).catch(console.error);
        })
      );
    }

    return NextResponse.json({ ok: true });
  } catch (err) {
    console.error('[accept-bid]', err);
    return NextResponse.json({ error: 'Внутренняя ошибка сервера' }, { status: 500 });
  }
}
