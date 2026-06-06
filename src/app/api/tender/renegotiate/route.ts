import { NextRequest, NextResponse } from 'next/server';
import { supabaseAdmin } from '@/lib/supabase';
import { bot } from '@/lib/telegram/bot';

export async function POST(req: NextRequest) {
  try {
    const { order_id, accepted }: { order_id: string; accepted: boolean } = await req.json();

    if (!order_id || typeof accepted !== 'boolean') {
      return NextResponse.json({ error: 'order_id и accepted обязательны' }, { status: 400 });
    }

    // ── 1. Загружаем заказ ────────────────────────────────────────────────────
    const { data: order, error: orderError } = await supabaseAdmin
      .from('tender_orders')
      .select('id, status, winning_bid_id, renegotiation_amount')
      .eq('id', order_id)
      .single();

    if (orderError || !order) {
      return NextResponse.json({ error: 'Заказ не найден' }, { status: 404 });
    }

    if (order.status !== 'renegotiation') {
      return NextResponse.json(
        { error: 'Заказ не находится в статусе пересмотра цены' },
        { status: 400 }
      );
    }

    if (!order.winning_bid_id || order.renegotiation_amount == null) {
      return NextResponse.json({ error: 'Некорректное состояние заказа' }, { status: 400 });
    }

    // ── 2. Подтягиваем telegram_id победителя ────────────────────────────────
    const { data: winnerBid } = await supabaseAdmin
      .from('tender_bids')
      .select('tender_drivers ( telegram_id )')
      .eq('id', order.winning_bid_id)
      .single();

    const winnerTelegramId = (winnerBid?.tender_drivers as unknown as { telegram_id: number } | null)
      ?.telegram_id;

    const newAmount: number = order.renegotiation_amount;

    if (accepted) {
      // ── Клиент согласился: обновляем сумму ставки и возвращаем в selected ──

      const { error: bidError } = await supabaseAdmin
        .from('tender_bids')
        .update({ amount: newAmount })
        .eq('id', order.winning_bid_id);

      if (bidError) {
        console.error('[renegotiate] bid update:', bidError);
        return NextResponse.json({ error: 'Ошибка базы данных' }, { status: 500 });
      }

      const { error: orderUpdateError } = await supabaseAdmin
        .from('tender_orders')
        .update({ status: 'selected', renegotiation_amount: null })
        .eq('id', order_id);

      if (orderUpdateError) {
        console.error('[renegotiate] order update:', orderUpdateError);
        return NextResponse.json({ error: 'Ошибка базы данных' }, { status: 500 });
      }

      if (winnerTelegramId) {
        await bot.api
          .sendMessage(
            winnerTelegramId,
            `✅ Клиент утвердил вашу новую стоимость (*${newAmount} ₾*).\nПродолжайте выполнение заказа.`,
            { parse_mode: 'Markdown' }
          )
          .catch((err) => console.error('[renegotiate] accepted notify:', err));
      }

      return NextResponse.json({ ok: true, status: 'selected' });
    } else {
      // ── Клиент отказался: переводим в SOS ────────────────────────────────

      const { error: orderUpdateError } = await supabaseAdmin
        .from('tender_orders')
        .update({ status: 'sos' })
        .eq('id', order_id);

      if (orderUpdateError) {
        console.error('[renegotiate] sos update:', orderUpdateError);
        return NextResponse.json({ error: 'Ошибка базы данных' }, { status: 500 });
      }

      if (winnerTelegramId) {
        await bot.api
          .sendMessage(
            winnerTelegramId,
            '❌ Клиент отклонил вашу новую цену.\nЗаказ передан менеджеру для ручного разбора.'
          )
          .catch((err) => console.error('[renegotiate] rejected notify:', err));
      }

      // Лог для будущего алерта менеджеру (Шаг 6: канбан-доска)
      console.warn(`[SOS] order ${order_id} — клиент отклонил renegotiation ${newAmount}₾`);

      return NextResponse.json({ ok: true, status: 'sos' });
    }
  } catch (err) {
    console.error('[renegotiate] unexpected:', err);
    return NextResponse.json({ error: 'Внутренняя ошибка сервера' }, { status: 500 });
  }
}
