import { NextRequest, NextResponse } from 'next/server';
import { supabaseAdmin } from '@/lib/supabase';
import { sendTenderToDrivers } from '@/lib/telegram/bot';

interface CreateOrderBody {
  address_from: string;
  address_to: string;
  cargo_description?: string;
  workers_needed?: number;
  vehicles_needed?: number;
  scheduled_at?: string;
  client_name: string;
  client_phone: string;
  notes?: string;
  created_by?: string;
  media_urls?: string[];
}

export async function POST(req: NextRequest) {
  try {
    const body: CreateOrderBody = await req.json();

    const { address_from, address_to, client_name, client_phone } = body;
    if (!address_from || !address_to || !client_name || !client_phone) {
      return NextResponse.json(
        { error: 'address_from, address_to, client_name, client_phone — обязательные поля' },
        { status: 400 }
      );
    }

    const { data, error } = await supabaseAdmin
      .from('tender_orders')
      .insert({
        address_from: body.address_from,
        address_to: body.address_to,
        cargo_description: body.cargo_description ?? null,
        workers_needed: body.workers_needed ?? 0,
        vehicles_needed: body.vehicles_needed ?? 1,
        scheduled_at: body.scheduled_at ?? null,
        client_name: body.client_name,
        client_phone: body.client_phone,
        notes: body.notes ?? null,
        created_by: body.created_by ?? null,
        media_urls: body.media_urls ?? null,
        status: 'bidding',
        bidding_started_at: new Date().toISOString(),
      })
      .select('id, token, status, created_at')
      .single();

    if (error) {
      console.error('[tender/create] supabase error:', JSON.stringify(error));
      // Возвращаем детали ошибки чтобы диагностировать на проде
      return NextResponse.json(
        { error: 'Ошибка базы данных', detail: error.message, code: error.code },
        { status: 500 }
      );
    }

    sendTenderToDrivers(data.id).catch((err) =>
      console.error('[sendTenderToDrivers]', err)
    );

    const clientUrl = `https://mushebi.ge/tender/order/${data.token}`;

    return NextResponse.json({ order: data, client_url: clientUrl }, { status: 201 });
  } catch (err) {
    console.error('[tender/create] unexpected:', err);
    return NextResponse.json({ error: 'Неверный формат запроса' }, { status: 400 });
  }
}
