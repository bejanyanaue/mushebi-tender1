import { NextRequest, NextResponse } from 'next/server';
import { jwtVerify } from 'jose';
import { supabaseAdmin } from '@/lib/supabase';
import { translateFaqEntry, translateFaqAnswer, type FaqEntry } from '@/lib/ai';

const JWT_SECRET = new TextEncoder().encode(
  process.env.JWT_SECRET ?? 'tender-driver-secret-change-in-production'
);

// POST /api/tender/faq — мастер задаёт вопрос
// Body: { order_id, question, lang? }
export async function POST(req: NextRequest) {
  try {
    // Верифицируем JWT мастера
    const token = req.cookies.get('driver_token')?.value;
    if (!token) return NextResponse.json({ error: 'Не авторизован' }, { status: 401 });

    const { payload } = await jwtVerify(token, JWT_SECRET).catch(() => ({ payload: null }));
    if (!payload) return NextResponse.json({ error: 'Токен недействителен' }, { status: 401 });

    const { order_id, question, lang = 'ru' } = await req.json();
    if (!order_id || !question?.trim()) {
      return NextResponse.json({ error: 'order_id и question обязательны' }, { status: 400 });
    }

    // Получаем заказ для контекста
    const { data: order } = await supabaseAdmin
      .from('tender_orders')
      .select('id, cargo_description, localized_description, dynamic_faq, status')
      .eq('id', order_id)
      .single();

    if (!order) return NextResponse.json({ error: 'Заказ не найден' }, { status: 404 });
    if (order.status !== 'bidding') {
      return NextResponse.json({ error: 'Заказ уже закрыт для вопросов' }, { status: 400 });
    }

    const context = order.cargo_description
      ?? (order.localized_description as Record<string, string>)?.ru
      ?? 'услуга на маркетплейсе';

    // Переводим вопрос на все языки
    const translatedQuestion = await translateFaqEntry(question, lang as 'ru' | 'ka' | 'en', context);
    if (!translatedQuestion) {
      return NextResponse.json({ error: 'Ошибка перевода. Попробуйте ещё раз.' }, { status: 500 });
    }

    const newEntry: FaqEntry = {
      question: translatedQuestion,
      answer: null,
    };

    const currentFaq: FaqEntry[] = Array.isArray(order.dynamic_faq) ? order.dynamic_faq : [];
    const updatedFaq = [...currentFaq, newEntry];

    await supabaseAdmin
      .from('tender_orders')
      .update({ dynamic_faq: updatedFaq })
      .eq('id', order_id);

    return NextResponse.json({ ok: true, entry: newEntry, index: updatedFaq.length - 1 });
  } catch (err) {
    console.error('[faq POST]', err);
    return NextResponse.json({ error: 'Внутренняя ошибка' }, { status: 500 });
  }
}

// PATCH /api/tender/faq — клиент отвечает на вопрос
// Body: { order_id, index, answer, lang? }
export async function PATCH(req: NextRequest) {
  try {
    const { order_id, index, answer, lang = 'ru' } = await req.json();
    if (!order_id || index === undefined || !answer?.trim()) {
      return NextResponse.json({ error: 'order_id, index и answer обязательны' }, { status: 400 });
    }

    const { data: order } = await supabaseAdmin
      .from('tender_orders')
      .select('dynamic_faq')
      .eq('id', order_id)
      .single();

    if (!order) return NextResponse.json({ error: 'Заказ не найден' }, { status: 404 });

    const currentFaq: FaqEntry[] = Array.isArray(order.dynamic_faq) ? order.dynamic_faq : [];
    if (!currentFaq[index]) {
      return NextResponse.json({ error: 'Вопрос не найден' }, { status: 404 });
    }

    // Переводим ответ на все языки
    const translatedAnswer = await translateFaqAnswer(answer, lang as 'ru' | 'ka' | 'en');
    if (!translatedAnswer) {
      return NextResponse.json({ error: 'Ошибка перевода. Попробуйте ещё раз.' }, { status: 500 });
    }

    currentFaq[index] = { ...currentFaq[index], answer: translatedAnswer };

    await supabaseAdmin
      .from('tender_orders')
      .update({ dynamic_faq: currentFaq })
      .eq('id', order_id);

    return NextResponse.json({ ok: true, entry: currentFaq[index] });
  } catch (err) {
    console.error('[faq PATCH]', err);
    return NextResponse.json({ error: 'Внутренняя ошибка' }, { status: 500 });
  }
}
