import { NextRequest, NextResponse } from 'next/server';
import { jwtVerify, SignJWT } from 'jose';
import { supabaseAdmin } from '@/lib/supabase';

const JWT_SECRET = new TextEncoder().encode(
  process.env.JWT_SECRET ?? 'tender-driver-secret-change-in-production'
);

export async function POST(req: NextRequest) {
  try {
    const token = req.cookies.get('user_token')?.value;
    if (!token) return NextResponse.json({ error: 'Не авторизован' }, { status: 401 });

    const { payload } = await jwtVerify(token, JWT_SECRET);
    const { specialization, vehicle_info } = await req.json();

    if (!specialization) {
      return NextResponse.json({ error: 'specialization обязателен' }, { status: 400 });
    }

    await supabaseAdmin.from('users').update({
      specialization,
      vehicle_info: vehicle_info?.trim() || null,
    }).eq('id', payload.sub as string);

    // Re-issue JWT with specialization
    const newToken = await new SignJWT({
      ...payload,
      specialization,
    })
      .setProtectedHeader({ alg: 'HS256' })
      .setExpirationTime('30d')
      .sign(JWT_SECRET);

    const res = NextResponse.json({ ok: true });
    res.cookies.set('user_token', newToken, {
      httpOnly: true,
      secure: process.env.NODE_ENV === 'production',
      sameSite: 'lax',
      maxAge: 60 * 60 * 24 * 30,
      path: '/',
    });

    return res;
  } catch (err) {
    console.error('[wa/onboarding]', err);
    return NextResponse.json({ error: 'Внутренняя ошибка' }, { status: 500 });
  }
}
