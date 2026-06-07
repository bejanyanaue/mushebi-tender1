import { NextRequest, NextResponse } from 'next/server';
import { SignJWT } from 'jose';
import { supabaseAdmin } from '@/lib/supabase';

const JWT_SECRET = new TextEncoder().encode(
  process.env.JWT_SECRET ?? 'tender-driver-secret-change-in-production'
);

// GET /api/auth/wa/status?session=<session_id>
// Frontend polls this every 2s after opening WhatsApp
// Returns: { linked: false } or { linked: true, user_type, lang, name, needs_onboarding }
// On first linked response: sets httpOnly cookie with JWT
export async function GET(req: NextRequest) {
  const sessionId = req.nextUrl.searchParams.get('session');

  if (!sessionId) {
    return NextResponse.json({ error: 'session обязателен' }, { status: 400 });
  }

  const { data: session } = await supabaseAdmin
    .from('wa_sessions')
    .select('id, phone, wa_name, user_type, lang, linked_at')
    .eq('id', sessionId)
    .single();

  if (!session || !session.linked_at || !session.phone) {
    return NextResponse.json({ linked: false });
  }

  // Fetch full user record
  const { data: user } = await supabaseAdmin
    .from('users')
    .select('id, phone, wa_name, lang, user_type, specialization, vehicle_info')
    .eq('phone', session.phone)
    .single();

  if (!user) {
    return NextResponse.json({ linked: false });
  }

  // Generate JWT
  const token = await new SignJWT({
    sub: user.id,
    phone: user.phone,
    name: user.wa_name ?? session.wa_name,
    user_type: user.user_type,
    lang: user.lang,
    specialization: user.specialization ?? null,
  })
    .setProtectedHeader({ alg: 'HS256' })
    .setExpirationTime('30d')
    .sign(JWT_SECRET);

  const needsOnboarding = user.user_type === 'worker' && !user.specialization;

  const res = NextResponse.json({
    linked: true,
    user_type: user.user_type,
    lang: user.lang,
    name: user.wa_name ?? session.wa_name,
    needs_onboarding: needsOnboarding,
    // Redirect hint for frontend
    redirect: needsOnboarding
      ? '/tender/onboarding'
      : user.user_type === 'worker'
        ? '/tender/dashboard'
        : '/tender/create-client',
  });

  // Set httpOnly JWT cookie
  res.cookies.set('user_token', token, {
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    sameSite: 'lax',
    maxAge: 60 * 60 * 24 * 30,
    path: '/',
  });

  return res;
}
