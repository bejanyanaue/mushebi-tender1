import { NextRequest, NextResponse } from 'next/server';
import { supabaseAdmin } from '@/lib/supabase';

// GET /api/messages/list?order_id=
export async function GET(req: NextRequest) {
  const order_id = req.nextUrl.searchParams.get('order_id');
  if (!order_id) return NextResponse.json({ error: 'order_id обязателен' }, { status: 400 });

  const { data, error } = await supabaseAdmin
    .from('order_messages')
    .select('id, sender_role, sender_id, text, created_at')
    .eq('order_id', order_id)
    .order('created_at', { ascending: true });

  if (error) return NextResponse.json({ error: error.message }, { status: 500 });

  return NextResponse.json({ messages: data ?? [] });
}
