import { NextResponse } from 'next/server';
import { supabaseAdmin } from '@/lib/supabase';

export async function GET() {
  const { data, error } = await supabaseAdmin
    .from('tender_orders')
    .select('id, cargo_description, media_urls, created_at')
    .order('created_at', { ascending: false })
    .limit(1)
    .single();

  return NextResponse.json({ data, error });
}
