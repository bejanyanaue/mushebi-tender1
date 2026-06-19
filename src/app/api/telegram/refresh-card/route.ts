import { NextRequest, NextResponse } from 'next/server';
import { bot } from '@/lib/telegram/bot';
import { supabaseAdmin } from '@/lib/supabase';
import { InlineKeyboard } from 'grammy';

export async function POST(req: NextRequest) {
  try {
    const { telegram_id, message_id, order_id } = await req.json();
    if (!telegram_id || !message_id || !order_id) {
      return NextResponse.json({ error: 'missing params' }, { status: 400 });
    }

    const { data: order } = await supabaseAdmin
      .from('tender_orders')
      .select('id, token, cargo_description, localized_description, scheduled_at, notes, media_urls, status, category, client_budget')
      .eq('id', order_id)
      .single();
    if (!order) return NextResponse.json({ error: 'order not found' }, { status: 404 });

    const { data: driver } = await supabaseAdmin
      .from('tender_drivers')
      .select('id, driver_language')
      .eq('telegram_id', telegram_id)
      .single();
    if (!driver) return NextResponse.json({ error: 'driver not found' }, { status: 404 });

    const lang = driver.driver_language ?? 'ru';

    const { data: bid } = await supabaseAdmin
      .from('tender_bids')
      .select('amount, status')
      .eq('order_id', order_id)
      .eq('driver_id', driver.id)
      .single();

    const { data: questions } = await supabaseAdmin
      .from('order_questions')
      .select('question_original, answer_translated, status')
      .eq('order_id', order_id)
      .eq('driver_id', driver.id)
      .order('created_at', { ascending: true });

    const localized = order.localized_description as Record<string, string> | null;
    const description = localized?.[lang] ?? localized?.['ru'] ?? order.cargo_description ?? 'не указано';
    const budget = order.client_budget as number | null;
    const hasMedia = Array.isArray(order.media_urls) && order.media_urls.length > 0;

    const headers: Record<string, string> = {
      ru: '📦 ЗАКАЗ — mushebi.ge', ka: '📦 შეკვეთა — mushebi.ge', en: '📦 ORDER — mushebi.ge',
    };

    let text = `${headers[lang] ?? headers.ru}\n\n📋 ${description}\n`;
    if (budget) text += lang === 'ka' ? `💰 ბიუჯეტი: ${budget} ₾\n` : lang === 'en' ? `💰 Budget: up to ${budget} ₾\n` : `💰 Бюджет: до ${budget} ₾\n`;
    if (hasMedia) text += lang === 'ka' ? '📷 ფოტო არის\n' : lang === 'en' ? '📷 Has photos\n' : '📷 Есть фото\n';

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
    if (bid && bid.status === 'pending' && bid.amount > 0) {
      text += `\n✅ ${lang === 'ka' ? 'თქვენი შეთავაზება' : lang === 'en' ? 'Your bid' : 'Ваша ставка'}: ${bid.amount} ₾`;
      keyboard.text(lang === 'en' ? '✏️ Change price' : '✏️ Изменить цену', `offer:${order_id}`)
        .text(lang === 'en' ? '❌ Withdraw' : '❌ Отозвать', `withdraw:${order_id}`);
      keyboard.row().text(lang === 'en' ? '❓ Ask question' : '❓ Задать вопрос', `ask_question:${order_id}`);
    } else {
      BID_AMOUNTS.forEach(a => keyboard.text(`${a} ₾`, `bid:${order_id}:${a}`));
      keyboard.row().text(lang === 'en' ? '✍️ Custom price' : '✍️ Своя цена', `offer:${order_id}`);
      keyboard.row().text(lang === 'en' ? '❓ Ask question' : '❓ Задать вопрос', `ask_question:${order_id}`);
    }

    await bot.api.editMessageText(telegram_id, message_id, text, {
      parse_mode: 'Markdown',
      reply_markup: keyboard,
    });

    return NextResponse.json({ ok: true });
  } catch (err) {
    console.error('[refresh-card]', err);
    return NextResponse.json({ error: 'internal error' }, { status: 500 });
  }
}
