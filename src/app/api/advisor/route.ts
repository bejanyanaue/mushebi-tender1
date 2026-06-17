import { NextRequest, NextResponse } from 'next/server';
import { chatWithAdvisor } from '@/lib/ai-advisor';
import { supabaseAdmin } from '@/lib/supabase';

// POST /api/advisor
// Body: { role: 'client'|'driver', order_id, message, user_id, lang? }
export async function POST(req: NextRequest) {
  try {
    const { role, order_id, message, user_id, lang = 'ru' } = await req.json();

    if (!role || !order_id || !message?.trim() || !user_id) {
      return NextResponse.json({ error: 'role, order_id, message, user_id обязательны' }, { status: 400 });
    }

    // Для клиента проверяем что он владелец заказа
    if (role === 'client') {
      const { data: order } = await supabaseAdmin
        .from('tender_orders')
        .select('client_phone')
        .eq('id', order_id)
        .single();

      if (!order || order.client_phone !== user_id) {
        return NextResponse.json({ error: 'Нет доступа' }, { status: 403 });
      }
    }

    // Для исполнителя получаем имя
    let userName = '';
    if (role === 'driver') {
      const { data: driver } = await supabaseAdmin
        .from('tender_drivers')
        .select('name')
        .eq('id', user_id)
        .single();
      userName = driver?.name ?? '';
    }

    const reply = await chatWithAdvisor({
      role,
      userId: user_id,
      orderId: order_id,
      userMessage: message.trim(),
      userName,
      lang,
    });

    return NextResponse.json({ reply });
  } catch (err) {
    console.error('[advisor]', err);
    return NextResponse.json({ error: 'Внутренняя ошибка' }, { status: 500 });
  }
}
