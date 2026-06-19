import { NextResponse } from 'next/server';

export async function GET() {
  const botToken = process.env.TELEGRAM_BOT_TOKEN;
  const secretToken = process.env.TELEGRAM_SECRET_TOKEN;

  if (!botToken) return NextResponse.json({ error: 'TELEGRAM_BOT_TOKEN missing' });

  // Проверяем webhook статус
  const res = await fetch(`https://api.telegram.org/bot${botToken}/getWebhookInfo`);
  const data = await res.json();

  return NextResponse.json({
    secret_token_set: !!secretToken,
    webhook: data.result,
  });
}
