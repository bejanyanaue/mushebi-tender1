import { NextRequest, NextResponse } from 'next/server';
import { supabaseAdmin } from '@/lib/supabase';

interface Props {
  params: Promise<{ token: string }>;
}

export async function GET(_req: NextRequest, { params }: Props) {
  try {
    const { token } = await params;

    const { data: order, error } = await supabaseAdmin
      .from('tender_orders')
      .select(`
        id, token, status, created_at, scheduled_at,
        address_from, address_to, cargo_description,
        workers_needed, vehicles_needed, notes,
        client_name, client_phone,
        renegotiation_amount, media_urls, category, ai_summary,
        localized_description, dynamic_faq, ai_processing_done,
        executor_id,
        tender_bids!tender_bids_order_id_fkey (
          id, amount, status, comment, created_at,
          tender_drivers ( id, name, vehicle_info, rating )
        )
      `)
      .eq('token', token)
      .single();

    if (error || !order) {
      return NextResponse.json({ error: 'Заказ не найден' }, { status: 404 });
    }

    // Телефон клиента виден только после выбора исполнителя
    const safeOrder = {
      ...order,
      client_phone: order.status === 'selected' || order.status === 'completed'
        ? order.client_phone
        : null,
    };

    return NextResponse.json({ order: safeOrder });
  } catch {
    return NextResponse.json({ error: 'Внутренняя ошибка сервера' }, { status: 500 });
  }
}
