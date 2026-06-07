import { NextRequest, NextResponse } from 'next/server';
import { supabaseAdmin } from '@/lib/supabase';

// POST /api/auth/wa/init
// Body: { session_id, user_type: 'client'|'worker', lang: 'ru'|'ka'|'en' }
// Returns: { wa_url } — deep link to WhatsApp with pre-filled message
export async function POST(req: NextRequest) {
  try {
    const { session_id, user_type = 'client', lang = 'ru' } = await req.json();

    if (!session_id || session_id.length < 6) {
      return NextResponse.json({ error: 'Неверный session_id' }, { status: 400 });
    }

    // Upsert session — idempotent if user refreshes
    await supabaseAdmin.from('wa_sessions').upsert({
      id: session_id,
      user_type,
      lang,
    }, { onConflict: 'id' });

    const phone = process.env.WAPPI_PHONE ?? '995599994854';
    const msg = `Я не робот. Код: ${session_id} lang:${lang}`;
    const wa_url = `https://wa.me/${phone}?text=${encodeURIComponent(msg)}`;

    return NextResponse.json({ wa_url });
  } catch (err) {
    console.error('[wa/init]', err);
    return NextResponse.json({ error: 'Внутренняя ошибка' }, { status: 500 });
  }
}
