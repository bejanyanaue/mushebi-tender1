import { NextRequest, NextResponse } from 'next/server';
import { supabaseAdmin } from '@/lib/supabase';
import { bot } from '@/lib/telegram/bot';
import { InlineKeyboard } from 'grammy';

export async function POST(req: NextRequest) {
  try {
    const { order_id, bid_id } = await req.json();
    if (!order_id || !bid_id) {
      return NextResponse.json({ error: 'order_id и bid_id обязательны' }, { status: 400 });
    }

    const { data: order, error: orderError } = await supabaseAdmin
      .from('tender_orders')
      .select('id, token, status, client_name, client_phone, cargo_description, localized_description')
      .eq('id', order_id)
      .single();

    if (orderError || !order) {
      return NextResponse.json({ error: 'Заказ не найден' }, { status: 404 });
    }
    if (order.status !== 'bidding') {
      return NextResponse.json({ error: 'Исполнитель уже выбран или тендер закрыт' }, { status: 400 });
    }

    const { data: winBid } = await supabaseAdmin
      .from('tender_bids')
      .select('driver_id, amount')
      .eq('id', bid_id)
      .single();

    if (!winBid) {
      return NextResponse.json({ error: 'Ставка не найдена' }, { status: 404 });
    }

    // Атомарное закрытие
    await supabaseAdmin.from('tender_bids').update({ status: 'winner' }).eq('id', bid_id);
    await supabaseAdmin.from('tender_bids').update({ status: 'lost' })
      .eq('order_id', order_id).neq('id', bid_id).eq('status', 'pending');
    await supabaseAdmin.from('tender_orders').update({
      status: 'selected',
      winning_bid_id: bid_id,
      executor_id: winBid.driver_id,
    }).eq('id', order_id).eq('status', 'bidding');

    // Получаем все ставки для уведомлений
    const { data: allBids } = await supabaseAdmin
      .from('tender_bids')
      .select('id, status, telegram_message_id, tender_drivers(telegram_id, name, driver_language)')
      .eq('order_id', order_id);

    if (allBids) {
      const winner = allBids.find((b) => b.id === bid_id);
      const losers = allBids.filter((b) => b.id !== bid_id && b.status === 'lost');

      // ── Победителю: карточка управления заказом ──────────────────────────
      const winDriver = winner?.tender_drivers as unknown as {
        telegram_id: number; name: string; driver_language: string
      } | null;

      if (winDriver?.telegram_id) {
        const lang = winDriver.driver_language ?? 'ru';
        const ld = order.localized_description as Record<string, string> | null;
        const taskDesc = ld?.[lang] ?? ld?.ru ?? order.cargo_description ?? '';

        const msgs: Record<string, string> = {
          ru: `🎉 *Вас выбрали исполнителем!*\n\n📦 ${taskDesc}\n💰 Ваша цена: ${winBid.amount} ₾\n👤 Клиент: ${order.client_name}\n\nТеперь свяжитесь с клиентом и договоритесь о деталях.`,
          ka: `🎉 *თქვენ აირჩიეს შემსრულებლად!*\n\n📦 ${taskDesc}\n💰 თქვენი ფასი: ${winBid.amount} ₾\n👤 კლიენტი: ${order.client_name}\n\nახლა დაუკავშირდით კლიენტს და შეათანხმეთ დეტალები.`,
          en: `🎉 *You've been selected!*\n\n📦 ${taskDesc}\n💰 Your price: ${winBid.amount} ₾\n👤 Client: ${order.client_name}\n\nContact the client to confirm details.`,
        };

        const btnLabels: Record<string, Record<string, string>> = {
          ru: { chat: '💬 Написать клиенту', complete: '✅ Работа завершена', sos: '⚠️ Форс-мажор' },
          ka: { chat: '💬 კლიენტს დაწერა', complete: '✅ სამუშაო დასრულდა', sos: '⚠️ ფორს-მაჟორი' },
          en: { chat: '💬 Message client', complete: '✅ Work done', sos: '⚠️ Force majeure' },
        };
        const btn = btnLabels[lang] ?? btnLabels.ru;

        const keyboard = new InlineKeyboard()
          .text(btn.chat, `msg_client:${order_id}`)
          .row()
          .text(btn.complete, `complete_order:${order_id}`)
          .text(btn.sos, `sos_order:${order_id}`);

        await bot.api.sendMessage(winDriver.telegram_id, msgs[lang] ?? msgs.ru, {
          parse_mode: 'Markdown',
          reply_markup: keyboard,
        }).catch(console.error);

        // Запоминаем активный заказ
        await supabaseAdmin.from('tender_drivers')
          .update({ active_order_id: order_id })
          .eq('telegram_id', winDriver.telegram_id);
      }

      // ── Проигравшим: убираем кнопки ──────────────────────────────────────
      await Promise.allSettled(
        losers.map(async (bid) => {
          const tgId = (bid.tender_drivers as unknown as { telegram_id: number } | null)?.telegram_id;
          if (!tgId || !bid.telegram_message_id) return;
          await bot.api.editMessageText(
            tgId, bid.telegram_message_id,
            'Заказ закрыт. Клиент выбрал другого мастера. Спасибо за участие!',
            { reply_markup: { inline_keyboard: [] } }
          ).catch(console.error);
        })
      );
    }

    return NextResponse.json({ ok: true });
  } catch (err) {
    console.error('[accept-bid]', err);
    return NextResponse.json({ error: 'Внутренняя ошибка сервера' }, { status: 500 });
  }
}
