import { NextRequest, NextResponse } from 'next/server';
import { supabaseAdmin } from '@/lib/supabase';
import { bot } from '@/lib/telegram/bot';

export async function POST(req: NextRequest) {
  try {
    const { order_id } = await req.json();
    if (!order_id) {
      return NextResponse.json({ error: 'order_id обязателен' }, { status: 400 });
    }

    const { data: order } = await supabaseAdmin
      .from('tender_orders')
      .select('status, executor_id')
      .eq('id', order_id)
      .single();

    if (!order) return NextResponse.json({ error: 'Заказ не найден' }, { status: 404 });
    if (order.status !== 'selected') {
      return NextResponse.json({ error: 'Завершить можно только заказ в статусе selected' }, { status: 400 });
    }

    await supabaseAdmin
      .from('tender_orders')
      .update({ status: 'completed', completed_at: new Date().toISOString() })
      .eq('id', order_id);

    // Уведомляем исполнителя
    if (order.executor_id) {
      const { data: driver } = await supabaseAdmin
        .from('tender_drivers')
        .select('telegram_id')
        .eq('id', order.executor_id)
        .single();

      if (driver?.telegram_id) {
        await bot.api.sendMessage(
          driver.telegram_id,
          '✅ Клиент подтвердил завершение работы. Спасибо!'
        ).catch(console.error);
      }
    }

    return NextResponse.json({ ok: true });
  } catch (err) {
    console.error('[complete]', err);
    return NextResponse.json({ error: 'Внутренняя ошибка сервера' }, { status: 500 });
  }
}
