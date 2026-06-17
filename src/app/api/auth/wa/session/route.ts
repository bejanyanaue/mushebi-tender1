import { NextRequest, NextResponse } from 'next/server';
import { supabaseAdmin } from '@/lib/supabase';

// GET /api/auth/wa/session?session_id=<id>
// Returns phone from wa_sessions after WhatsApp auth
export async function GET(req: NextRequest) {
  const sessionId = req.nextUrl.searchParams.get('session_id');
  if (!sessionId) return NextResponse.json({ error: 'session_id required' }, { status: 400 });

  const { data } = await supabaseAdmin
    .from('wa_sessions')
    .select('phone, wa_name')
    .eq('id', sessionId)
    .single();

  if (!data?.phone) return NextResponse.json({ linked: false });

  return NextResponse.json({ phone: data.phone, wa_name: data.wa_name, linked: true });
}
