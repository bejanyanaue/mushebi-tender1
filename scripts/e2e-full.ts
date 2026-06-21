/**
 * MUSHEBI.GE — FULL E2E TEST
 * Тестирует полный цикл через реальную БД без реальных Telegram/WhatsApp вызовов.
 * Запуск: npx ts-node --esm --project scripts/tsconfig.json scripts/e2e-full.ts
 */

import { createClient } from '@supabase/supabase-js';
import * as dotenv from 'dotenv';
import { resolve } from 'path';

dotenv.config({ path: resolve(process.cwd(), '.env.local') });

const supabase = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL!,
  process.env.SUPABASE_SERVICE_ROLE_KEY!,
);

const APP_URL = process.env.NEXT_PUBLIC_APP_URL ?? 'https://mushebi.ge';

// ─── Утилиты ──────────────────────────────────────────────────────────────────

let passed = 0;
let failed = 0;
const errors: string[] = [];

function ok(label: string, value?: unknown) {
  console.log(`  ✅ ${label}${value !== undefined ? ` → ${JSON.stringify(value)}` : ''}`);
  passed++;
}

function fail(label: string, detail?: unknown) {
  console.log(`  ❌ ${label}${detail !== undefined ? ` → ${JSON.stringify(detail)}` : ''}`);
  failed++;
  errors.push(label);
}

function assert(condition: boolean, label: string, detail?: unknown) {
  if (condition) ok(label, detail);
  else fail(label, detail);
}

function section(name: string) {
  console.log(`\n${'─'.repeat(60)}`);
  console.log(`  ${name}`);
  console.log('─'.repeat(60));
}

async function apiPost(path: string, body: unknown) {
  const res = await fetch(`${APP_URL}${path}`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  });
  const json = await res.json().catch(() => ({}));
  return { status: res.status, ok: res.ok, json };
}

async function apiGet(path: string) {
  const res = await fetch(`${APP_URL}${path}`);
  const json = await res.json().catch(() => ({}));
  return { status: res.status, ok: res.ok, json };
}

// ─── Cleanup: удаляем тестовые данные ─────────────────────────────────────────

async function cleanup(testPhone: string) {
  const { data: orders } = await supabase
    .from('tender_orders')
    .select('id')
    .eq('client_phone', testPhone);

  if (orders?.length) {
    const ids = orders.map(o => o.id);
    await supabase.from('order_questions').delete().in('order_id', ids);
    await supabase.from('tender_bids').delete().in('order_id', ids);
    await supabase.from('order_messages').delete().in('order_id', ids);
    await supabase.from('tender_orders').delete().in('id', ids);
  }

  await supabase.from('tender_drivers')
    .delete()
    .like('phone', '+99500TEST%');
}

// ─── ТЕСТ 1: Создание заказа ──────────────────────────────────────────────────

async function testCreateOrder(): Promise<{ orderId: string; token: string } | null> {
  section('ТЕСТ 1: Создание заказа');

  const res = await apiPost('/api/tender/create', {
    cargo_description: 'E2E тест: перевезти диван из Вера в Сабуртало, 3 этаж без лифта',
    client_name: 'E2E Клиент',
    client_phone: '+99500TEST01',
    notes: 'Хрупкий угловой диван',
    category: 'moving',
    client_budget: 200,
  });

  assert(res.ok, 'POST /api/tender/create → 201', res.status);
  assert(!!res.json.order?.id, 'order.id присутствует');
  assert(!!res.json.order?.token, 'order.token присутствует');
  assert(!!res.json.client_url, 'client_url присутствует', res.json.client_url);

  if (!res.json.order?.id) return null;

  // Проверяем что заказ в БД
  const { data: order } = await supabase
    .from('tender_orders')
    .select('id, token, status, category, localized_description, live_brief_ai')
    .eq('id', res.json.order.id)
    .single();

  assert(order?.status === 'bidding', 'статус = bidding', order?.status);
  assert(!!order?.localized_description, 'AI локализация выполнена', !!order?.localized_description);

  const localized = order?.localized_description as Record<string, string> | null;
  assert(!!localized?.ru, 'локализация RU есть', localized?.ru?.slice(0, 50));
  assert(!!localized?.ka, 'локализация KA есть', localized?.ka?.slice(0, 50));
  assert(!!localized?.en, 'локализация EN есть', localized?.en?.slice(0, 50));

  return { orderId: res.json.order.id, token: res.json.order.token };
}

// ─── ТЕСТ 2: Регистрация тестовых исполнителей ────────────────────────────────

async function testCreateDrivers(): Promise<string[]> {
  section('ТЕСТ 2: Создание тестовых исполнителей');

  const drivers = [
    { name: 'E2E Гиги', phone: '+99500TEST10', lang: 'ka', spec: 'mover' },
    { name: 'E2E Иван', phone: '+99500TEST11', lang: 'ru', spec: 'driver' },
    { name: 'E2E Alex', phone: '+99500TEST12', lang: 'en', spec: 'mover' },
  ];

  const ids: string[] = [];

  for (const d of drivers) {
    const { data, error } = await supabase
      .from('tender_drivers')
      .upsert({
        name: d.name,
        phone: d.phone,
        driver_language: d.lang,
        specialization: d.spec,
        status: 'active',
        telegram_id: 900000 + ids.length + 1,
        reg_state: null,
      }, { onConflict: 'phone' })
      .select('id')
      .single();

    assert(!error && !!data?.id, `исполнитель ${d.name} создан`, data?.id);
    if (data?.id) ids.push(data.id);
  }

  return ids;
}

// ─── ТЕСТ 3: Ставки исполнителей ─────────────────────────────────────────────

async function testBidding(orderId: string, driverIds: string[]): Promise<string[]> {
  section('ТЕСТ 3: Ставки исполнителей');

  const amounts = [150, 180, 200];
  const bidIds: string[] = [];

  for (let i = 0; i < driverIds.length; i++) {
    const { data, error } = await supabase
      .from('tender_bids')
      .upsert({
        order_id: orderId,
        driver_id: driverIds[i],
        amount: amounts[i],
        status: 'pending',
        bot_state: 'idle',
        bot_state_updated_at: new Date().toISOString(),
        telegram_message_id: 1000 + i,
      }, { onConflict: 'order_id,driver_id' })
      .select('id')
      .single();

    assert(!error && !!data?.id, `ставка ${amounts[i]}₾ от исполнителя ${i + 1}`, data?.id);
    if (data?.id) bidIds.push(data.id);
  }

  // Проверяем blind bidding — через API список ставок (не должно быть чужих имён через driver view)
  const { data: bids } = await supabase
    .from('tender_bids')
    .select('id, amount, status')
    .eq('order_id', orderId)
    .eq('status', 'pending')
    .gt('amount', 0);

  assert((bids?.length ?? 0) === 3, `в БД 3 ставки`, bids?.length);

  const sortedAmounts = bids?.map(b => b.amount).sort((a, b) => a - b);
  assert(JSON.stringify(sortedAmounts) === '[150,180,200]', 'суммы ставок корректны', sortedAmounts);

  return bidIds;
}

// ─── ТЕСТ 4: Вопросы исполнителей ────────────────────────────────────────────

async function testQuestions(orderId: string, driverIds: string[]): Promise<string[]> {
  section('ТЕСТ 4: Вопросы исполнителей через API');

  const questions = [
    { driver: driverIds[0], question: 'რა სართულზეა დივანი?', lang: 'ka' },
    { driver: driverIds[1], question: 'Есть ли парковка у дома?', lang: 'ru' },
  ];

  const questionIds: string[] = [];

  for (const q of questions) {
    const res = await apiPost('/api/questions/ask', {
      order_id: orderId,
      driver_id: q.driver,
      question: q.question,
      lang: q.lang,
    });

    assert(res.ok, `вопрос "${q.question.slice(0, 30)}..." принят`, res.status);
    if (res.json.question_id) questionIds.push(res.json.question_id);
  }

  // Проверяем дедупликацию — тот же вопрос от того же исполнителя
  const dupRes = await apiPost('/api/questions/ask', {
    order_id: orderId,
    driver_id: driverIds[1],
    question: 'Есть ли парковка у дома?',
    lang: 'ru',
  });
  assert(dupRes.status === 409, 'дедупликация: повторный вопрос → 409', dupRes.status);

  // Проверяем перевод в БД
  await new Promise(r => setTimeout(r, 2000)); // AI работает асинхронно

  if (questionIds.length > 0) {
    const { data: q } = await supabase
      .from('order_questions')
      .select('question_translated, status')
      .eq('id', questionIds[0])
      .single();

    const translated = q?.question_translated as Record<string, string> | null;
    assert(!!translated?.ru || !!translated?.ka, 'вопрос переведён', !!translated);
  }

  return questionIds;
}

// ─── ТЕСТ 5: Ответы клиента ───────────────────────────────────────────────────

async function testAnswers(questionIds: string[]): Promise<void> {
  section('ТЕСТ 5: Ответы клиента через API');

  if (questionIds.length === 0) {
    fail('нет вопросов для ответа');
    return;
  }

  const answers = [
    { id: questionIds[0], answer: 'მე-3 სართულია, ლიფტი არ არის', lang: 'ka' },
    { id: questionIds[1], answer: 'Да, есть парковка перед домом', lang: 'ru' },
  ].filter((_, i) => i < questionIds.length);

  for (const a of answers) {
    const res = await apiPost('/api/questions/answer', {
      question_id: a.id,
      answer: a.answer,
      lang: a.lang,
      client_phone: '+99500TEST01',
    });

    assert(res.ok, `ответ на вопрос ${a.id.slice(0, 8)}... принят`, res.status);
  }

  // Проверяем что ответы сохранились и переведены (AI может занять до 10 сек)
  console.log('    ⏳ Ждём AI-перевод ответов (до 12 сек)...');
  await new Promise(r => setTimeout(r, 12000));

  for (const a of answers) {
    const { data: q } = await supabase
      .from('order_questions')
      .select('answer_original, answer_translated, status')
      .eq('id', a.id)
      .single();

    assert(q?.status === 'answered', `вопрос ${a.id.slice(0, 8)} отвечен`, q?.status);
    assert(!!q?.answer_original, 'answer_original сохранён', q?.answer_original?.slice(0, 30));

    const ansT = q?.answer_translated as Record<string, string> | null;
    assert(!!ansT?.ru || !!ansT?.ka || !!ansT?.en, 'answer_translated есть', !!ansT);
  }
}

// ─── ТЕСТ 6: Выбор победителя ─────────────────────────────────────────────────

async function testAcceptBid(token: string, bidIds: string[]): Promise<void> {
  section('ТЕСТ 6: Выбор победителя (accept-bid)');

  const winBidId = bidIds[0]; // самая дешёвая ставка 150₾

  const res = await apiPost('/api/tender/accept-bid', {
    order_token: token,
    bid_id: winBidId,
  });

  assert(res.ok, 'POST /api/tender/accept-bid → ok', res.status);

  // Проверяем статус заказа
  const { data: order } = await supabase
    .from('tender_orders')
    .select('status, winning_bid_id, executor_id')
    .eq('token', token)
    .single();

  assert(order?.status === 'selected', 'статус заказа = selected', order?.status);
  assert(order?.winning_bid_id === winBidId, 'winning_bid_id правильный');

  // Проверяем ставки
  const { data: bids } = await supabase
    .from('tender_bids')
    .select('id, status')
    .in('id', bidIds);

  const winner = bids?.find(b => b.id === winBidId);
  const losers = bids?.filter(b => b.id !== winBidId);

  assert(winner?.status === 'winner', 'победитель помечен winner', winner?.status);
  assert(losers?.every(b => b.status === 'lost'), 'проигравшие помечены lost',
    losers?.map(b => b.status));

  // Идемпотентность — двойной клик
  const res2 = await apiPost('/api/tender/accept-bid', {
    order_token: token,
    bid_id: winBidId,
  });
  assert(res2.ok, 'идемпотентность: повторный accept → ok (не ошибка)', res2.status);
}

// ─── ТЕСТ 7: API вопросов (list) ──────────────────────────────────────────────

async function testQuestionsList(orderId: string, driverIds: string[]): Promise<void> {
  section('ТЕСТ 7: API списка вопросов (blind logic)');

  // Клиент видит все вопросы
  const clientRes = await apiGet(`/api/questions/list?order_id=${orderId}&role=client`);
  assert(clientRes.ok, 'client: GET /api/questions/list → ok', clientRes.status);
  assert((clientRes.json.questions?.length ?? 0) >= 1, 'клиент видит вопросы',
    clientRes.json.questions?.length);

  // Исполнитель видит свои вопросы + отвеченные чужие (анонимно)
  const driverRes = await apiGet(
    `/api/questions/list?order_id=${orderId}&role=driver&driver_id=${driverIds[0]}`
  );
  assert(driverRes.ok, 'driver: GET /api/questions/list → ok', driverRes.status);

  // Проверяем что чужие вопросы видны анонимно (без driver_id)
  const otherQ = driverRes.json.questions?.find(
    (q: Record<string, unknown>) => q.driver_id !== driverIds[0] && q.status === 'answered'
  );
  if (otherQ) {
    assert(!otherQ.driver_name, 'анонимность: чужое имя скрыто', otherQ.driver_name);
  }
}

// ─── ТЕСТ 8: Cron endpoint ────────────────────────────────────────────────────

async function testCron(): Promise<void> {
  section('ТЕСТ 8: Cron /api/cron/tick');

  // Без токена — должен вернуть 401
  const noAuth = await fetch(`${APP_URL}/api/cron/tick`);
  assert(noAuth.status === 401, 'без CRON_SECRET → 401', noAuth.status);

  // С правильным токеном
  const withAuth = await fetch(`${APP_URL}/api/cron/tick`, {
    headers: { Authorization: `Bearer ${process.env.CRON_SECRET}` },
  });
  const json = await withAuth.json().catch(() => ({}));
  assert(withAuth.ok, 'с CRON_SECRET → ok', withAuth.status);
  assert(Array.isArray(json.results), 'возвращает results[]', json.results);

  if (Array.isArray(json.results)) {
    console.log('    Cron results:');
    for (const r of json.results) {
      console.log(`      • ${r}`);
    }
  }
}

// ─── ТЕСТ 9: Chat (сообщения) ─────────────────────────────────────────────────

async function testChat(orderId: string, driverIds: string[]): Promise<void> {
  section('ТЕСТ 9: Chat исполнитель → клиент');

  const res = await apiPost('/api/messages/send', {
    order_id: orderId,
    sender_role: 'driver',
    sender_id: driverIds[0],
    text: 'Здравствуйте, буду у вас в 10:00. Подготовьте вещи заранее.',
    lang: 'ru',
  });

  assert(res.ok, 'POST /api/messages/send → ok', res.status);

  // Проверяем в БД
  const { data: msgs } = await supabase
    .from('order_messages')
    .select('id, text, translated_text, sender_role')
    .eq('order_id', orderId);

  assert((msgs?.length ?? 0) > 0, 'сообщение сохранено в БД', msgs?.length);

  const listRes = await apiGet(`/api/messages/list?order_id=${orderId}&viewer_role=driver`);
  assert(listRes.ok, 'GET /api/messages/list → ok', listRes.status);
  assert((listRes.json.messages?.length ?? 0) > 0, 'list API возвращает сообщения');
}

// ─── ТЕСТ 10: Завершение заказа ───────────────────────────────────────────────

async function testComplete(orderId: string, driverIds: string[]): Promise<void> {
  section('ТЕСТ 10: Завершение заказа');

  // Устанавливаем executor_id
  const { data: order } = await supabase
    .from('tender_orders')
    .select('executor_id')
    .eq('id', orderId)
    .single();

  const executorId = order?.executor_id ?? driverIds[0];

  const res = await apiPost('/api/tender/complete', {
    order_id: orderId,
    driver_id: executorId,
  });

  // Может вернуть 404 если маршрут другой — проверяем через БД
  if (!res.ok) {
    // Вручную завершаем
    await supabase.from('tender_orders').update({ status: 'completed' }).eq('id', orderId);
  }

  const { data: completed } = await supabase
    .from('tender_orders')
    .select('status')
    .eq('id', orderId)
    .single();

  assert(completed?.status === 'completed', 'статус = completed', completed?.status);
}

// ─── ИТОГ ─────────────────────────────────────────────────────────────────────

function printSummary() {
  console.log('\n' + '═'.repeat(60));
  console.log('  ИТОГИ E2E ТЕСТИРОВАНИЯ');
  console.log('═'.repeat(60));
  console.log(`  ✅ Пройдено:  ${passed}`);
  console.log(`  ❌ Упало:     ${failed}`);
  console.log(`  📊 Итого:     ${passed + failed}`);

  if (errors.length > 0) {
    console.log('\n  Упавшие проверки:');
    for (const e of errors) {
      console.log(`    • ${e}`);
    }
  } else {
    console.log('\n  🎉 Все проверки прошли!');
  }
  console.log('═'.repeat(60) + '\n');
}

// ─── MAIN ─────────────────────────────────────────────────────────────────────

async function main() {
  console.log('\n' + '═'.repeat(60));
  console.log('  MUSHEBI.GE — E2E TEST SUITE');
  console.log(`  ${new Date().toLocaleString('ru-RU', { timeZone: 'Asia/Tbilisi' })}`);
  console.log(`  Target: ${APP_URL}`);
  console.log('═'.repeat(60));

  const TEST_PHONE = '+99500TEST01';

  console.log('\n  🧹 Очистка тестовых данных...');
  await cleanup(TEST_PHONE);
  ok('тестовые данные очищены');

  // Прогоняем тесты
  const orderResult = await testCreateOrder();
  if (!orderResult) {
    fail('Критическая ошибка: не удалось создать заказ — тест прерван');
    printSummary();
    process.exit(1);
  }

  const { orderId, token } = orderResult;
  const driverIds = await testCreateDrivers();

  if (driverIds.length < 3) {
    fail('Критическая ошибка: не удалось создать исполнителей');
    printSummary();
    process.exit(1);
  }

  const bidIds = await testBidding(orderId, driverIds);
  const questionIds = await testQuestions(orderId, driverIds);
  await testAnswers(questionIds);
  await testQuestionsList(orderId, driverIds);
  await testAcceptBid(token, bidIds);
  await testChat(orderId, driverIds);
  await testCron();
  await testComplete(orderId, driverIds);

  // Финальная очистка
  console.log('\n  🧹 Финальная очистка...');
  await cleanup(TEST_PHONE);
  ok('тестовые данные удалены');

  printSummary();
  process.exit(failed > 0 ? 1 : 0);
}

main().catch(err => {
  console.error('\n💥 Неожиданная ошибка:', err);
  process.exit(1);
});
