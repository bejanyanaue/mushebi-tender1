import { NextResponse } from 'next/server';

export async function GET() {
  return NextResponse.json({
    OPENROUTER_API_KEY: !!process.env.OPENROUTER_API_KEY,
    TELEGRAM_BOT_TOKEN: !!process.env.TELEGRAM_BOT_TOKEN,
    TELEGRAM_ADMIN_ID: !!process.env.TELEGRAM_ADMIN_ID,
    SUPABASE_URL: !!process.env.NEXT_PUBLIC_SUPABASE_URL,
    SUPABASE_KEY: !!process.env.SUPABASE_SERVICE_ROLE_KEY,
    WAPPI_TOKEN: !!process.env.WAPPI_TOKEN,
  });
}
