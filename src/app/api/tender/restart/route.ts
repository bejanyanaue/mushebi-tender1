import { NextRequest, NextResponse } from 'next/server';
import { supabaseAdmin } from '@/lib/supabase';
import { sendTenderToDrivers } from '@/lib/telegram/bot';

export async function POST(req: NextRequest) {
  try {
    const { order_id } = await req.json();
    if (!order_id) {
      return NextResponse.json({ error: 'order_id обязателен' }, { status: 400 });
    }

    const { data: order, error: fetchError } = await supabaseAdmin
      .from('tender_orders')
      .select('status')
      .eq('id', order_id)
      .single();

    if (fetchError || !order) {
      return NextResponse.json({ error: 'Заказ не найден' }, { status: 404 });
    }

    if (order.status !== 'sos') {
      return NextResponse.json({ error: 'Перезапуск доступен только для статуса SOS' }, { status: 400 });
    }

    // Сбрасываем ставки обратно в pending, убираем победителя
    await supabaseAdmin
      .from('tender_bids')
      .update({ status: 'pending' })
      .eq('order_id', order_id)
      .in('status', ['winner', 'lost']);

    await supabaseAdmin
      .from('tender_orders')
      .update({
        status: 'bidding',
        winning_bid_id: null,
        renegotiation_amount: null,
        bidding_started_at: new Date().toISOString(),
      })
      .eq('id', order_id);

    sendTenderToDrivers(order_id).catch((err) =>
      console.error('[restart] sendTenderToDrivers:', err)
    );

    return NextResponse.json({ ok: true });
  } catch (err) {
    console.error('[restart] unexpected:', err);
    return NextResponse.json({ error: 'Внутренняя ошибка сервера' }, { status: 500 });
  }
}
