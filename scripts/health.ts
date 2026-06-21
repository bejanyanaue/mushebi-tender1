/**
 * MUSHEBI.GE — HEALTH CHECK
 * Запусти в любой момент чтобы узнать состояние системы.
 * npx ts-node --esm --project scripts/tsconfig.json scripts/health.ts
 */

import { createClient } from '@supabase/supabase-js';
import * as dotenv from 'dotenv';
import { fileURLToPath } from 'url';
import * as path from 'path';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
dotenv.config({ path: path.resolve(__dirname, '../.env.local') });

const sb = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL!,
  process.env.SUPABASE_SERVICE_ROLE_KEY!
);

const LINE = '═'.repeat(62);
const SEP  = '─'.repeat(62);

function row(label: string, value: string, flag?: string) {
  const f = flag ?? '';
  console.log(`  ${label.padEnd(28)} ${value.padEnd(18)} ${f}`);
}

function sec(title: string) {
  console.log(`\n${SEP}\n  ${title}\n${SEP}`);
}

async function main() {
  console.log(`\n${LINE}`);
  console.log(`  MUSHEBI.GE — SYSTEM HEALTH`);
  console.log(`  ${new Date().toLocaleString('ru-RU', { timeZone: 'Asia/Tbilisi' })} (Tbilisi)`);
  console.log(LINE);

  // ── ЗАКАЗЫ ───────────────────────────────────────────────────────
  sec('ЗАКАЗЫ');

  const { data: orders } = await sb
    .from('tender_orders')
    .select('id, status, created_at, category, client_phone');

  const total     = orders?.length ?? 0;
  const bidding   = orders?.filter(o => o.status === 'bidding').length ?? 0;
  const selected  = orders?.filter(o => o.status === 'selected').length ?? 0;
  const completed = orders?.filter(o => o.status === 'completed').length ?? 0;
  const convRate  = total > 0 ? Math.round(completed / total * 100) : 0;

  row('Всего заказов:', `${total}`);
  row('Активных (bidding):', `${bidding}`, bidding > 10 ? '🔥 высокая активность' : '');
  row('Выбран исполнитель:', `${selected}`);
  row('Завершено:', `${completed}`);
  row('Конверсия (→ сделка):', `${convRate}%`, convRate < 40 ? '⚠️ ниже нормы' : convRate >= 60 ? '✅ отлично' : '✓ норма');

  // Заказы без ставок > 15 мин
  const fifteenAgo = new Date(Date.now() - 15 * 60 * 1000).toISOString();
  const { data: stuckOrders } = await sb
    .from('tender_orders')
    .select('id, token, cargo_description, created_at')
    .eq('status', 'bidding')
    .lt('created_at', fifteenAgo);

  if (stuckOrders && stuckOrders.length > 0) {
    // Проверяем у каких из них нет ставок
    const stuckIds = stuckOrders.map(o => o.id);
    const { data: bidsForStuck } = await sb
      .from('tender_bids')
      .select('order_id')
      .in('order_id', stuckIds);

    const ordersWithBids = new Set((bidsForStuck ?? []).map(b => b.order_id));
    const trulyStuck = stuckOrders.filter(o => !ordersWithBids.has(o.id));

    if (trulyStuck.length > 0) {
      console.log(`\n  ⚠️  БЕЗ СТАВОК > 15 МИН (${trulyStuck.length} заказов):`);
      trulyStuck.slice(0, 3).forEach(o => {
        const mins = Math.round((Date.now() - new Date(o.created_at).getTime()) / 60000);
        console.log(`     • ${o.cargo_description?.slice(0, 45) ?? o.token} — ${mins} мин`);
      });
    }
  }

  // ── ИСПОЛНИТЕЛИ ──────────────────────────────────────────────────
  sec('ИСПОЛНИТЕЛИ');

  const { data: drivers } = await sb
    .from('tender_drivers')
    .select('id, status, driver_language, rating, completed_orders, total_earned, created_at');

  const activeDrivers   = drivers?.filter(d => d.status === 'active') ?? [];
  const pendingDrivers  = drivers?.filter(d => d.status === 'pending') ?? [];
  const totalDrivers    = drivers?.length ?? 0;
  const avgRating       = activeDrivers.length
    ? (activeDrivers.reduce((s, d) => s + (d.rating ?? 5), 0) / activeDrivers.length).toFixed(1)
    : 'n/a';
  const totalEarned     = activeDrivers.reduce((s, d) => s + (d.total_earned ?? 0), 0);
  const avgEarned       = activeDrivers.length ? Math.round(totalEarned / activeDrivers.length) : 0;

  const byLang = { ka: 0, ru: 0, en: 0 };
  activeDrivers.forEach(d => {
    const l = d.driver_language as keyof typeof byLang;
    if (l in byLang) byLang[l]++;
  });

  row('Всего исполнителей:', `${totalDrivers}`);
  row('Активных:', `${activeDrivers.length}`, activeDrivers.length < 5 ? '⚠️ мало' : '✅');
  row('На одобрении:', `${pendingDrivers.length}`, pendingDrivers.length > 0 ? '⏳ нужно одобрить' : '');
  row('Средний рейтинг:', `${avgRating}/5`, Number(avgRating) < 4.2 ? '⚠️ низкий' : '✅');
  row('Языки (ka/ru/en):', `${byLang.ka}/${byLang.ru}/${byLang.en}`);
  row('Ср. заработок:', `${avgEarned} ₾`);
  row('Всего выплачено:', `${totalEarned} ₾`);

  // Исполнители с низким рейтингом
  const lowRating = activeDrivers.filter(d => (d.rating ?? 5) < 4.0 && (d.completed_orders ?? 0) >= 3);
  if (lowRating.length > 0) {
    console.log(`\n  ⚠️  НИЗКИЙ РЕЙТИНГ (< 4.0, минимум 3 заказа): ${lowRating.length} чел.`);
  }

  // ── СТАВКИ И РЫНОК ───────────────────────────────────────────────
  sec('РЫНОК И СТАВКИ');

  const { data: bids } = await sb
    .from('tender_bids')
    .select('amount, status, created_at')
    .gt('amount', 0);

  const allAmounts = (bids ?? []).map(b => b.amount).filter(a => a > 0);
  const marketAvg  = allAmounts.length ? Math.round(allAmounts.reduce((a, b) => a + b) / allAmounts.length) : 0;
  const marketMin  = allAmounts.length ? Math.min(...allAmounts) : 0;
  const marketMax  = allAmounts.length ? Math.max(...allAmounts) : 0;
  const dumpingLine = Math.round(marketAvg * 0.78);
  const dumpingBids = allAmounts.filter(a => a < dumpingLine).length;
  const dumpingPct  = allAmounts.length ? Math.round(dumpingBids / allAmounts.length * 100) : 0;

  const { data: snapshots } = await sb
    .from('market_snapshots')
    .select('final_price, category, created_at')
    .order('created_at', { ascending: false })
    .limit(50);

  const snapPrices = (snapshots ?? []).map(s => s.final_price).filter(Boolean);
  const avgDealPrice = snapPrices.length ? Math.round(snapPrices.reduce((a, b) => a + b) / snapPrices.length) : 0;

  row('Всего ставок:', `${allAmounts.length}`);
  row('Диапазон рынка:', `${marketMin}–${marketMax} ₾`);
  row('Среднее ставок:', `${marketAvg} ₾`);
  row('Демпинг (< ' + dumpingLine + '₾):', `${dumpingBids} ставок (${dumpingPct}%)`, dumpingPct > 20 ? '⚠️ много' : '✅');
  row('Ср. цена сделки:', `${avgDealPrice} ₾`, avgDealPrice > 0 ? '✅' : '');
  row('Сделок в истории:', `${snapPrices.length}`);

  // Категории
  if (snapshots && snapshots.length > 0) {
    const byCategory: Record<string, number[]> = {};
    snapshots.forEach(s => {
      if (!s.category) return;
      if (!byCategory[s.category]) byCategory[s.category] = [];
      byCategory[s.category].push(s.final_price);
    });
    console.log(`\n  По категориям (средняя цена сделки):`);
    Object.entries(byCategory).forEach(([cat, prices]) => {
      const avg = Math.round(prices.reduce((a, b) => a + b) / prices.length);
      console.log(`     ${cat.padEnd(15)} ${avg} ₾  (${prices.length} сделок)`);
    });
  }

  // ── АГЕНТ-СЕССИИ ─────────────────────────────────────────────────
  sec('АГЕНТ-СЕССИИ');

  const { data: sessions } = await sb
    .from('agent_sessions')
    .select('role, user_id, updated_at, messages');

  const driverSessions = sessions?.filter(s => s.role === 'driver') ?? [];
  const clientSessions = sessions?.filter(s => s.role === 'client') ?? [];
  const totalMessages  = sessions?.reduce((s, sess) => {
    const msgs = Array.isArray(sess.messages) ? sess.messages.length : 0;
    return s + msgs;
  }, 0) ?? 0;

  // Активность за последние 24ч
  const dayAgo = new Date(Date.now() - 24 * 60 * 60 * 1000).toISOString();
  const recentSessions = sessions?.filter(s => s.updated_at > dayAgo) ?? [];

  row('Driver Advisor сессий:', `${driverSessions.length}`);
  row('Client Advisor сессий:', `${clientSessions.length}`);
  row('Всего сообщений:', `${totalMessages}`);
  row('Активных за 24ч:', `${recentSessions.length}`, recentSessions.length > 0 ? '✅ живая активность' : '');

  // ── ВОПРОСЫ / Q&A ────────────────────────────────────────────────
  sec('Q&A АКТИВНОСТЬ');

  const { data: questions } = await sb
    .from('order_questions')
    .select('status, answered_by, created_at');

  const totalQ    = questions?.length ?? 0;
  const answeredQ = questions?.filter(q => q.status === 'answered').length ?? 0;
  const pendingQ  = questions?.filter(q => q.status === 'pending').length ?? 0;
  const aiAnsweredQ = questions?.filter(q => q.answered_by === 'ai').length ?? 0;
  const answerRate  = totalQ > 0 ? Math.round(answeredQ / totalQ * 100) : 0;
  const aiRate      = answeredQ > 0 ? Math.round(aiAnsweredQ / answeredQ * 100) : 0;

  row('Всего вопросов:', `${totalQ}`);
  row('Отвечено:', `${answeredQ} (${answerRate}%)`, answerRate < 60 ? '⚠️' : '✅');
  row('Ожидают ответа:', `${pendingQ}`, pendingQ > 5 ? '⚠️ много ждут' : '');
  row('Авто-ответил AI:', `${aiAnsweredQ} (${aiRate}%)`, '🤖');

  // ── ИТОГОВЫЙ ДИАГНОЗ ─────────────────────────────────────────────
  console.log(`\n${LINE}`);
  console.log('  ДИАГНОЗ СИСТЕМЫ');
  console.log(LINE);

  const issues: string[] = [];
  const goods:  string[] = [];

  if (convRate >= 50) goods.push(`Конверсия ${convRate}% — хорошо`);
  else issues.push(`Конверсия ${convRate}% — ниже нормы (цель 50%+)`);

  if (activeDrivers.length >= 10) goods.push(`${activeDrivers.length} активных исполнителей`);
  else issues.push(`Мало исполнителей (${activeDrivers.length}) — нужно набирать`);

  if (pendingDrivers.length > 0) issues.push(`${pendingDrivers.length} исполнителей ждут одобрения`);

  if (dumpingPct <= 15) goods.push(`Демпинг под контролем (${dumpingPct}%)`);
  else issues.push(`Демпинг ${dumpingPct}% — выше нормы (15%)`);

  if (answerRate >= 70) goods.push(`Q&A отвечаемость ${answerRate}%`);
  else issues.push(`Низкая отвечаемость Q&A (${answerRate}%)`);

  if (avgDealPrice > 0) goods.push(`Средняя сделка ${avgDealPrice} ₾`);

  if (goods.length > 0) {
    console.log('\n  ✅ ЧТО РАБОТАЕТ:');
    goods.forEach(g => console.log(`     • ${g}`));
  }

  if (issues.length > 0) {
    console.log('\n  ⚠️  ТРЕБУЕТ ВНИМАНИЯ:');
    issues.forEach(i => console.log(`     • ${i}`));
  } else {
    console.log('\n  ✅ Система в норме — критических проблем нет');
  }

  // Следующие шаги из CLAUDE.md
  console.log('\n  📋 НАПОМИНАНИЕ (из CLAUDE.md):');
  console.log('     • Двухуровневый dedup (Jaccard + AI) — в планах');
  console.log('     • "Рекомендуемый диапазон" при размещении ставки — в планах');
  console.log('     • /admin пульс-дашборд — в планах');
  console.log('     • Platform Agent (ежедневный анализ) — в планах');

  console.log(`\n${LINE}\n`);
}

main().catch(err => { console.error('❌', err.message); process.exit(1); });
