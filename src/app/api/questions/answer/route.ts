import { NextRequest, NextResponse } from 'next/server';
import { supabaseAdmin } from '@/lib/supabase';
import { translateFaqEntry } from '@/lib/ai';
import { rebuildOrderFaq } from '@/lib/ai-advisor';
import { bot } from '@/lib/telegram/bot';
import { InlineKeyboard } from 'grammy';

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
      .select('id, token, client_phone, cargo_description, live_brief_ai, localized_description, client_budget, media_urls, status')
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

    // Обновляем карточку у всех исполнителей кто получил этот заказ
    await notifyAllDrivers(order).catch(console.error);

    // Order Intelligence: пересобираем FAQ и live_brief_ai
    await rebuildOrderFaq(order.id).catch(console.error);

    return NextResponse.json({ ok: true });
  } catch (err) {
    console.error('[questions/answer]', err);
    return NextResponse.json({ error: 'Внутренняя ошибка' }, { status: 500 });
  }
}

type OrderData = {
  id: string;
  cargo_description: string | null;
  localized_description: unknown;
  client_budget: unknown;
  media_urls: unknown;
  status: string;
};

async function notifyAllDrivers(order: OrderData) {
  // Берём все ставки по заказу — у каждого своя карточка (telegram_message_id)
  const { data: bids } = await supabaseAdmin
    .from('tender_bids')
    .select('driver_id, amount, status, telegram_message_id')
    .eq('order_id', order.id);

  if (!bids || bids.length === 0) return;

  // Берём всех исполнителей одним запросом
  const driverIds = bids.map(b => b.driver_id);
  const { data: drivers } = await supabaseAdmin
    .from('tender_drivers')
    .select('id, telegram_id, telegram_chat_id, driver_language')
    .in('id', driverIds);

  if (!drivers || drivers.length === 0) return;

  // Обновляем карточку каждому параллельно
  await Promise.all(
    bids.map(async bid => {
      const driver = drivers.find(d => d.id === bid.driver_id);
      if (!driver?.telegram_id || !bid.telegram_message_id) return;

      const telegramId = Number(driver.telegram_id);
      const messageId = Number(bid.telegram_message_id);
      const lang = (driver.driver_language ?? 'ru') as string;
      const orderId = order.id;

      // Вопросы этого исполнителя по заказу
      const { data: questions } = await supabaseAdmin
        .from('order_questions')
        .select('question_original, answer_translated, status')
        .eq('order_id', orderId)
        .eq('driver_id', driver.id)
        .order('created_at', { ascending: true });

      const localized = order.localized_description as Record<string, string> | null;
      const description = localized?.[lang] ?? localized?.['ru'] ?? order.cargo_description ?? '';
      const budget = order.client_budget as number | null;
      const hasMedia = Array.isArray(order.media_urls) && order.media_urls.length > 0;

      const headers: Record<string, string> = {
        ru: '📦 ЗАКАЗ — mushebi.ge',
        ka: '📦 შეკვეთა — mushebi.ge',
        en: '📦 ORDER — mushebi.ge',
      };

      let text = `${headers[lang] ?? headers.ru}\n\n📋 ${description}\n`;
      if (budget) text += lang === 'ka' ? `💰 ბიუჯეტი: ${budget} ₾\n` : lang === 'en' ? `💰 Budget: up to ${budget} ₾\n` : `💰 Бюджет: до ${budget} ₾\n`;
      if (hasMedia) text += lang === 'ka' ? '📷 ფოტო არის\n' : lang === 'en' ? '📷 Has photos\n' : '📷 Есть фото\n';

      // Q&A только этого исполнителя
      if (questions && questions.length > 0) {
        text += '\n';
        for (const q of questions) {
          const ans = q.answer_translated as Record<string, string> | null;
          const ansText = ans?.[lang] ?? ans?.['ru'];
          if (q.status === 'answered' && ansText) {
            text += `❓ ${q.question_original}\n💬 ${ansText}\n`;
          } else {
            text += `❓ ${q.question_original}\n⏳ ${lang === 'ka' ? 'პასუხს ელოდება' : lang === 'en' ? 'Awaiting answer' : 'Ожидает ответа'}\n`;
          }
        }
      }

      const BID_AMOUNTS = [100, 130, 150, 180];
      const keyboard = new InlineKeyboard();
      if (bid.amount > 0 && bid.status === 'pending') {
        text += `\n✅ ${lang === 'ka' ? 'თქვენი შეთავაზება' : lang === 'en' ? 'Your bid' : 'Ваша ставка'}: ${bid.amount} ₾`;
        keyboard
          .text(lang === 'en' ? '✏️ Change price' : '✏️ Изменить цену', `offer:${orderId}`)
          .text(lang === 'en' ? '❌ Withdraw' : '❌ Отозвать', `withdraw:${orderId}`);
        keyboard.row().text(lang === 'en' ? '❓ Ask question' : lang === 'ka' ? '❓ კითხვა' : '❓ Задать вопрос', `ask_question:${orderId}`);
      } else {
        BID_AMOUNTS.forEach(a => keyboard.text(`${a} ₾`, `bid:${orderId}:${a}`));
        keyboard.row().text(lang === 'en' ? '✍️ Custom price' : lang === 'ka' ? '✍️ სხვა ფასი' : '✍️ Своя цена', `offer:${orderId}`);
        keyboard.row().text(lang === 'en' ? '❓ Ask question' : lang === 'ka' ? '❓ კითხვა' : '❓ Задать вопрос', `ask_question:${orderId}`);
      }

      await bot.api.editMessageText(telegramId, messageId, text, {
        reply_markup: keyboard,
      }).catch(() => {}); // молча — если сообщение не найдено или не изменилось
    })
  );
}
