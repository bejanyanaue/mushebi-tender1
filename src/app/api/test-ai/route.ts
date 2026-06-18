import { NextResponse } from 'next/server';
import { analyzeOrder } from '@/lib/ai';

export async function GET() {
  const key = process.env.OPENROUTER_API_KEY;
  if (!key) return NextResponse.json({ error: 'OPENROUTER_API_KEY not set' });

  try {
    const result = await analyzeOrder('Перевезти диван на 3 этаж без лифта');
    return NextResponse.json({ ok: true, result });
  } catch (err) {
    return NextResponse.json({ ok: false, error: String(err) });
  }
}
