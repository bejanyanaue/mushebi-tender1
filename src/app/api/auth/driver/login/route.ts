import { NextRequest, NextResponse } from 'next/server';
import bcrypt from 'bcryptjs';
import { SignJWT } from 'jose';
import { supabaseAdmin } from '@/lib/supabase';

const JWT_SECRET = new TextEncoder().encode(
  process.env.JWT_SECRET ?? 'tender-driver-secret-change-in-production'
);

export async function POST(req: NextRequest) {
  try {
    const { phone, password } = await req.json();

    if (!phone || !password) {
      return NextResponse.json({ error: 'phone и password обязательны' }, { status: 400 });
    }

    const normalizedPhone = phone.startsWith('+') ? phone : `+${phone}`;

    const { data: driver } = await supabaseAdmin
      .from('tender_drivers')
      .select('id, name, phone, status, specialization, password_hash, driver_language')
      .eq('phone', normalizedPhone)
      .single();

    if (!driver) {
      return NextResponse.json({ error: 'Неверный номер или пароль' }, { status: 401 });
    }

    if (!driver.password_hash) {
      return NextResponse.json({ error: 'Пароль не установлен. Обратитесь к менеджеру.' }, { status: 403 });
    }

    const valid = await bcrypt.compare(password, driver.password_hash);
    if (!valid) {
      return NextResponse.json({ error: 'Неверный номер или пароль' }, { status: 401 });
    }

    if (driver.status === 'pending') {
      return NextResponse.json(
        { error: 'Ваш аккаунт ожидает активации. Обратитесь к менеджеру.' },
        { status: 403 }
      );
    }

    if (driver.status !== 'active') {
      return NextResponse.json({ error: 'Аккаунт заблокирован.' }, { status: 403 });
    }

    const token = await new SignJWT({
      sub: driver.id,
      name: driver.name,
      phone: driver.phone,
      specialization: driver.specialization,
      driver_language: driver.driver_language ?? 'ru',
    })
      .setProtectedHeader({ alg: 'HS256' })
      .setExpirationTime('30d')
      .sign(JWT_SECRET);

    const res = NextResponse.json({
      ok: true,
      driver: { id: driver.id, name: driver.name, specialization: driver.specialization },
    });

    res.cookies.set('driver_token', token, {
      httpOnly: true,
      secure: process.env.NODE_ENV === 'production',
      sameSite: 'lax',
      maxAge: 60 * 60 * 24 * 30, // 30 дней
      path: '/',
    });

    return res;
  } catch (err) {
    console.error('[login]', err);
    return NextResponse.json({ error: 'Внутренняя ошибка сервера' }, { status: 500 });
  }
}
