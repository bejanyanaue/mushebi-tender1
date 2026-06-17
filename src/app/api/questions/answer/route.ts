import { NextRequest, NextResponse } from 'next/server';
import { supabaseAdmin } from '@/lib/supabase';
import { translateFaqEntry } from '@/lib/ai';

// POST /api/questions/answer
// Body: { question_id, answer, lang, client_phone }
export async function POST(req: NextRequest) {
  try {
    const { question_id, answer, lang = 'ru', client_phone } = await req.json();

    if (!question_id || !answer?.trim()) {
      return NextResponse.json({ error: 'question_id и answer обязательны' }, { status: 400 });
    }

    const { data: question } = await supabaseAdmin
      .from('order_questions')
      .select('id, order_id, driver_id, question_original, question_lang, status')
      .eq('id', question_id)
      .single();

    if (!question) return NextResponse.json({ error: 'Вопрос не найден' }, { status: 404 });
    if (question.status === 'answered') return NextResponse.json({ error: 'Уже отвечено' }, { status: 409 });

    const { data: order } = await supabaseAdmin
      .from('tender_orders')
      .select('id, token, client_phone, cargo_description, live_brief_ai')
      .eq('id', question.order_id)
      .single();

    if (!order) return NextResponse.json({ error: 'Заказ не найден' }, { status: 404 });
    if (client_phone && order.client_phone !== client_phone) {
      return NextResponse.json({ error: 'Нет доступа' }, { status: 403 });
    }

    const context = order.live_brief_ai ?? order.cargo_description ?? '';
    const translated = await translateFaqEntry(answer.trim(), lang as 'ru' | 'ka' | 'en', context);

    await supabaseAdmin
      .from('order_questions')
      .update({
        answer_original: answer.trim(),
        answer_lang: lang,
        answer_translated: translated,
        answered_by: 'client',
        status: 'answered',
        answered_at: new Date().toISOString(),
      })
      .eq('id', question_id);

    // Уведомляем исполнителя в Telegram (фон)
    notifyDriverTelegram(question.driver_id, question.question_original, answer.trim(), order.token).catch(console.error);

    // Обновляем live_brief_ai (фон, шаг H)
    updateLiveBrief(order.id, context, question.question_original, answer.trim()).catch(console.error);

    return NextResponse.json({ ok: true });
  } catch (err) {
    console.error('[questions/answer]', err);
    return NextResponse.json({ error: 'Внутренняя ошибка' }, { status: 500 });
  }
}

async function notifyDriverTelegram(driverId: string, question: string, answer: string, orderToken: string) {
  const botToken = process.env.TELEGRAM_BOT_TOKEN;
  if (!botToken) return;

  const { data: driver } = await supabaseAdmin
    .from('tender_drivers')
    .select('telegram_chat_id, driver_language')
    .eq('id', driverId)
    .single();

  if (!driver?.telegram_chat_id) return;

  const url = `https://mushebi.ge/feed/${orderToken}`;
  const msgs: Record<string, string> = {
    ru: `✅ Клиент ответил на ваш вопрос!\n\n❓ ${question}\n💬 ${answer}\n\n${url}`,
    ka: `✅ კლიენტმა უპასუხა თქვენს კითხვას!\n\n❓ ${question}\n💬 ${answer}\n\n${url}`,
    en: `✅ Client answered your question!\n\n❓ ${question}\n💬 ${answer}\n\n${url}`,
  };

  const lang = driver.driver_language ?? 'ru';
  await fetch(`https://api.telegram.org/bot${botToken}/sendMessage`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ chat_id: driver.telegram_chat_id, text: msgs[lang] ?? msgs.ru }),
  });
}

async function updateLiveBrief(orderId: string, context: string, question: string, answer: string) {
  const apiKey = process.env.OPENROUTER_API_KEY;
  if (!apiKey) return;

  const prompt = `Ты помощник диспетчера. Обнови краткое описание заявки на основе нового вопроса и ответа.

Текущее описание:
${context}

Новый вопрос: ${question}
Ответ: ${answer}

Верни ТОЛЬКО обновлённое краткое описание (1-3 предложения). Без вводных слов.`;

  const res = await fetch('https://openrouter.ai/api/v1/chat/completions', {
    method: 'POST',
    headers: { Authorization: `Bearer ${apiKey}`, 'Content-Type': 'application/json' },
    body: JSON.stringify({
      model: 'google/gemini-flash-1.5',
      messages: [{ role: 'user', content: prompt }],
      max_tokens: 300,
    }),
  });

  const data = await res.json();
  const brief = data.choices?.[0]?.message?.content?.trim();
  if (brief) {
    await supabaseAdmin
      .from('tender_orders')
      .update({ live_brief_ai: brief })
      .eq('id', orderId);
  }
}
