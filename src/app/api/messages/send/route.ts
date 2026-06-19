import { NextRequest, NextResponse } from 'next/server';
import { supabaseAdmin } from '@/lib/supabase';

// POST /api/messages/send
// Body: { order_id, sender_role: 'client'|'driver', sender_id, text }
export async function POST(req: NextRequest) {
  try {
    const { order_id, sender_role, sender_id, text } = await req.json();

    if (!order_id || !sender_role || !sender_id || !text?.trim()) {
      return NextResponse.json({ error: 'order_id, sender_role, sender_id, text обязательны' }, { status: 400 });
    }
    if (!['client', 'driver'].includes(sender_role)) {
      return NextResponse.json({ error: 'sender_role должен быть client или driver' }, { status: 400 });
    }

    const { data: order } = await supabaseAdmin
      .from('tender_orders')
      .select('id, token, status, executor_id, client_phone')
      .eq('id', order_id)
      .single();

    if (!order) return NextResponse.json({ error: 'Заказ не найден' }, { status: 404 });

    const { data: msg, error } = await supabaseAdmin
      .from('order_messages')
      .insert({ order_id, sender_role, sender_id, text: text.trim() })
      .select('id, created_at')
      .single();

    if (error) {
      console.error('[messages/send]', error);
      return NextResponse.json({ error: error.message }, { status: 500 });
    }

    // Уведомляем получателя
    if (sender_role === 'client') {
      // Клиент написал → уведомить исполнителя в Telegram
      await notifyDriver(order.executor_id, text.trim(), order.token).catch(console.error);
    } else {
      // Исполнитель написал → уведомить клиента в WhatsApp
      await notifyClient(order.client_phone, text.trim(), order.token).catch(console.error);
    }

    return NextResponse.json({ ok: true, message_id: msg.id });
  } catch (err) {
    console.error('[messages/send]', err);
    return NextResponse.json({ error: 'Внутренняя ошибка' }, { status: 500 });
  }
}

async function notifyDriver(executorId: string | null, text: string, orderToken: string) {
  if (!executorId) return;
  const botToken = process.env.TELEGRAM_BOT_TOKEN;
  if (!botToken) return;

  const { data: driver } = await supabaseAdmin
    .from('tender_drivers')
    .select('telegram_chat_id, driver_language')
    .eq('id', executorId)
    .single();

  if (!driver?.telegram_chat_id) return;

  const url = `https://mushebi.ge/feed/${orderToken}`;
  const lang = driver.driver_language ?? 'ru';
  const msgs: Record<string, string> = {
    ru: `💬 Клиент написал вам:\n\n"${text}"\n\nОткройте заказ: ${url}\n\nОтветьте прямо здесь в боте — напишите /reply_${orderToken.slice(0, 8)}`,
    ka: `💬 კლიენტი მოგწერათ:\n\n"${text}"\n\nგახსენით შეკვეთა: ${url}\n\nუპასუხეთ პირდაპირ აქ ბოტში — დაწერეთ /reply_${orderToken.slice(0, 8)}`,
    en: `💬 Client sent you a message:\n\n"${text}"\n\nOpen order: ${url}\n\nReply right here in the bot — type /reply_${orderToken.slice(0, 8)}`,
  };

  await fetch(`https://api.telegram.org/bot${botToken}/sendMessage`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ chat_id: driver.telegram_chat_id, text: msgs[lang] ?? msgs.ru }),
  });
}

async function notifyClient(clientPhone: string | null, text: string, orderToken: string) {
  if (!clientPhone) return;
  const wappiToken = process.env.WAPPI_TOKEN;
  const wappiProfile = process.env.WAPPI_PROFILE_ID;
  if (!wappiToken || !wappiProfile) return;

  const url = `https://mushebi.ge/tender/order/${orderToken}`;
  const msg = `💬 Исполнитель написал вам:\n\n"${text}"\n\nОткройте заказ: ${url}`;

  await fetch(`https://wappi.pro/api/sync/message/send?profile_id=${wappiProfile}`, {
    method: 'POST',
    headers: { Authorization: wappiToken, 'Content-Type': 'application/json' },
    body: JSON.stringify({ body: msg, recipient: clientPhone.replace('+', '') }),
  });
}
