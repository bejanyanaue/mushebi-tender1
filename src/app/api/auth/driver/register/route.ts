import { NextRequest, NextResponse } from 'next/server';
import bcrypt from 'bcryptjs';
import { supabaseAdmin } from '@/lib/supabase';

export async function POST(req: NextRequest) {
  try {
    const { name, phone, password, specialization } = await req.json();

    if (!name || !phone || !password) {
      return NextResponse.json({ error: 'name, phone и password обязательны' }, { status: 400 });
    }
    if (password.length < 6) {
      return NextResponse.json({ error: 'Пароль минимум 6 символов' }, { status: 400 });
    }

    const normalizedPhone = phone.startsWith('+') ? phone : `+${phone}`;

    // Проверяем, не занят ли номер
    const { data: existing } = await supabaseAdmin
      .from('tender_drivers')
      .select('id')
      .eq('phone', normalizedPhone)
      .single();

    if (existing) {
      return NextResponse.json({ error: 'Этот номер уже зарегистрирован' }, { status: 409 });
    }

    const password_hash = await bcrypt.hash(password, 12);

    const { error } = await supabaseAdmin.from('tender_drivers').insert({
      name,
      phone: normalizedPhone,
      password_hash,
      specialization: specialization ?? 'general',
      status: 'pending',
    });

    if (error) {
      return NextResponse.json({ error: error.message }, { status: 500 });
    }

    return NextResponse.json({ ok: true, message: 'Заявка отправлена. Ожидайте активации.' });
  } catch (err) {
    console.error('[register]', err);
    return NextResponse.json({ error: 'Внутренняя ошибка сервера' }, { status: 500 });
  }
}
