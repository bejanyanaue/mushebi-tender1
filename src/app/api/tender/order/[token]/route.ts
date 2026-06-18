import { NextRequest, NextResponse } from 'next/server';
import { supabaseAdmin } from '@/lib/supabase';

interface Props {
  params: Promise<{ token: string }>;
}

export async function GET(_req: NextRequest, { params }: Props) {
  try {
    const { token } = await params;

    const { data: order, error: orderError } = await supabaseAdmin
      .from('tender_orders')
      .select(`
        id, token, status, created_at, scheduled_at,
        address_from, address_to, cargo_description,
        workers_needed, vehicles_needed, notes,
        client_name, client_phone,
        renegotiation_amount, media_urls, category, ai_summary,
        localized_description, dynamic_faq, ai_processing_done,
        executor_id
      `)
      .eq('token', token)
      .single();

    if (orderError || !order) {
      return NextResponse.json({ error: 'Заказ не найден' }, { status: 404 });
    }

    // Ставки запрашиваем отдельно — избегаем ambiguous FK проблему
    const { data: bids } = await supabaseAdmin
      .from('tender_bids')
      .select('id, amount, status, comment, created_at, driver_id, tender_drivers(id, name, vehicle_info, rating)')
      .eq('order_id', order.id);

    // Телефон клиента виден только после выбора исполнителя
    const safeOrder = {
      ...order,
      client_phone: order.status === 'selected' || order.status === 'completed'
        ? order.client_phone
        : null,
      tender_bids: bids ?? [],
    };

    return NextResponse.json({ order: safeOrder });
  } catch {
    return NextResponse.json({ error: 'Внутренняя ошибка сервера' }, { status: 500 });
  }
}
