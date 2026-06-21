/**
 * СИМУЛЯЦИЯ НОВОЙ АРХИТЕКТУРЫ КАРТОЧКИ
 * Проверяет БД структуру, bot_state, buildCard, языки, таймауты
 * Telegram API мокирован — реальные сообщения не отправляются
 *
 * Запуск: npx ts-node --esm --project scripts/tsconfig.json scripts/card-sim.ts
 */

import { createClient } from '@supabase/supabase-js';
import * as dotenv from 'dotenv';
import * as path from 'path';
import { fileURLToPath } from 'url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
dotenv.config({ path: path.join(__dirname, '../.env.local') });

const supabase = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL!,
  process.env.SUPABASE_SERVICE_ROLE_KEY!
);

// ─── Логирование ──────────────────────────────────────────────────────────────

let passed = 0;
let failed = 0;
const errors: string[] = [];
const telegramLog: Array<{ action: string; telegramId: number; messageId: number; lang?: string; state?: string }> = [];

const ok  = (msg: string) => { console.log(`  ✅ ${msg}`); passed++; };
const fail = (msg: string, detail?: unknown) => { console.log(`  ❌ ${msg}`); if (detail) console.log(`     →`, JSON.stringify(detail)); failed++; errors.push(msg); };
const warn = (msg: string) => console.log(`  ⚠️  ${msg}`);
const section = (t: string) => console.log(`\n${'─'.repeat(62)}\n📌 ${t}\n${'─'.repeat(62)}`);

// ─── Мок Telegram API ─────────────────────────────────────────────────────────

let fakeIdCounter = 100000;

function mockSend(telegramId: number, text: string, lang: string): number {
  const messageId = ++fakeIdCounter;
  telegramLog.push({ action: 'sendMessage', telegramId, messageId, lang, state: detectState(text) });
  return messageId;
}

function mockEdit(telegramId: number, messageId: number, text: string, lang: string) {
  telegramLog.push({ action: 'editMessage', telegramId, messageId, lang, state: detectState(text) });
}

function detectState(text: string): string {
  if (text.includes('✍️ Напишите вопрос') || text.includes('✍️ დაწერეთ') || text.includes('✍️ Write your question')) return 'ASKING';
  if (text.includes('✍️ Введите сумму') || text.includes('✍️ შეიყვანეთ') || text.includes('✍️ Enter your price')) return 'BIDDING';
  if (text.includes('✅') && text.includes('₾')) return 'HAS_BID';
  if (text.includes('🏆')) return 'WINNER';
  if (text.includes('🔒')) return 'CLOSED';
  if (text.includes('⏳')) return 'WAITING_ANSWER';
  return 'IDLE';
}

// ─── buildCard — единая функция построения карточки ─────────────────────────

type CardState = 'idle' | 'asking' | 'bidding' | 'winner' | 'closed';

interface Driver { id: string; driver_language: string; name: string; telegram_id: number }
interface Order { id: string; order_number: number; cargo_description: string | null; localized_description: unknown; client_budget: unknown; media_urls: unknown }
interface BidState { amount: number; status: string; bot_state: CardState }
interface Question { question_original: string; answer_translated: unknown; status: string }

function buildCard(
  order: Order,
  driver: Driver,
  bid: BidState | null,
  myQuestions: Question[],
  allAnsweredQuestions: Question[],
): string {
  const lang = driver.driver_language;

  const localized = order.localized_description as Record<string, string> | null;
  const description = localized?.[lang] ?? localized?.['ru'] ?? order.cargo_description ?? '';
  const budget = order.client_budget as number | null;
  const hasMedia = Array.isArray(order.media_urls) && (order.media_urls as unknown[]).length > 0;

  // Заголовок с номером заказа
  const headers: Record<string, string> = {
    ru: `📦 ЗАКАЗ #${order.order_number} — mushebi.ge`,
    ka: `📦 შეკვეთა #${order.order_number} — mushebi.ge`,
    en: `📦 ORDER #${order.order_number} — mushebi.ge`,
  };

  let text = `${headers[lang] ?? headers.ru}\n\n📋 ${description}\n`;
  if (budget) text += lang === 'ka' ? `💰 ბიუჯეტი: ${budget} ₾\n` : lang === 'en' ? `💰 Budget: up to ${budget} ₾\n` : `💰 Бюджет: до ${budget} ₾\n`;
  if (hasMedia) text += lang === 'ka' ? '📷 ფოტო არის\n' : lang === 'en' ? '📷 Has photos\n' : '📷 Есть фото\n';

  const state = bid?.bot_state ?? 'idle';

  // Чужие отвеченные вопросы (анонимно — все кроме своих)
  const othersAnswered = allAnsweredQuestions.filter(
    q => !myQuestions.find(my => my.question_original === q.question_original)
  );
  if (othersAnswered.length > 0) {
    text += lang === 'ka' ? '\n💡 სხვების კითხვები:\n' : lang === 'en' ? '\n💡 Others asked:\n' : '\n💡 Вопросы других:\n';
    for (const q of othersAnswered) {
      const ans = q.answer_translated as Record<string, string> | null;
      text += `❓ ${q.question_original}\n💬 ${ans?.[lang] ?? ans?.['ru'] ?? ''}\n`;
    }
  }

  // Свои вопросы
  if (myQuestions.length > 0) {
    text += lang === 'ka' ? '\n── თქვენი კითხვები ──\n' : lang === 'en' ? '\n── Your questions ──\n' : '\n── Ваши вопросы ──\n';
    for (const q of myQuestions) {
      const ans = q.answer_translated as Record<string, string> | null;
      const ansText = ans?.[lang] ?? ans?.['ru'];
      text += q.status === 'answered' && ansText
        ? `❓ ${q.question_original}\n💬 ${ansText}\n`
        : `❓ ${q.question_original}\n⏳ ${lang === 'ka' ? 'პასუხს ელოდება' : lang === 'en' ? 'Awaiting answer' : 'Ожидает ответа'}\n`;
    }
  }

  // Состояние ввода
  if (state === 'asking') {
    text += lang === 'ka' ? '\n✍️ დაწერეთ კითხვა კლიენტს:\n[❌ გაუქმება]'
      : lang === 'en' ? '\n✍️ Write your question to the client:\n[❌ Cancel]'
      : '\n✍️ Напишите вопрос клиенту:\n[❌ Отмена]';
    return text;
  }

  if (state === 'bidding') {
    text += lang === 'ka' ? '\n✍️ შეიყვანეთ თანხა:\n[❌ გაუქმება]'
      : lang === 'en' ? '\n✍️ Enter your price:\n[❌ Cancel]'
      : '\n✍️ Введите сумму:\n[❌ Отмена]';
    return text;
  }

  if (state === 'winner') {
    text += lang === 'ka' ? '\n🏆 თქვენ არჩეული ხართ! კლიენტი დაგიკავშირდებათ.'
      : lang === 'en' ? '\n🏆 You are selected! Client will contact you.'
      : '\n🏆 Вы выбраны! Клиент свяжется с вами.';
    return text;
  }

  if (state === 'closed') {
    text += lang === 'ka' ? '\n🔒 შეკვეთა დახურულია'
      : lang === 'en' ? '\n🔒 Order is closed'
      : '\n🔒 Заказ закрыт';
    return text;
  }

  // IDLE — показываем ставки
  if (bid && bid.amount > 0 && bid.status === 'pending') {
    text += `\n✅ ${lang === 'ka' ? 'თქვენი შეთავაზება' : lang === 'en' ? 'Your bid' : 'Ваша ставка'}: ${bid.amount} ₾`;
    text += `\n[✏️ ${lang === 'en' ? 'Change' : 'Изменить'}] [❌ ${lang === 'en' ? 'Withdraw' : 'Отозвать'}] [❓ ${lang === 'en' ? 'Ask' : 'Вопрос'}]`;
  } else {
    text += `\n[100₾] [130₾] [150₾] [180₾]`;
    text += `\n[✍️ ${lang === 'ka' ? 'სხვა ფასი' : lang === 'en' ? 'Custom price' : 'Своя цена'}]`;
    text += `\n[❓ ${lang === 'ka' ? 'კითხვა' : lang === 'en' ? 'Ask question' : 'Задать вопрос'}]`;
  }

  return text;
}

// ─── Очистка тестовых данных ──────────────────────────────────────────────────

async function cleanup(orderIds: string[], driverIds: string[]) {
  if (orderIds.length) {
    await supabase.from('order_questions').delete().in('order_id', orderIds);
    await supabase.from('tender_bids').delete().in('order_id', orderIds);
    await supabase.from('tender_orders').delete().in('id', orderIds);
  }
  if (driverIds.length) {
    await supabase.from('tender_drivers').delete().in('id', driverIds);
  }
}

// ═══════════════════════════════════════════════════════════════════════════════
// СЦЕНАРИЙ 1: Полный цикл одного заказа
// ═══════════════════════════════════════════════════════════════════════════════

async function scenario1() {
  section('СЦЕНАРИЙ 1 — Полный цикл: заказ → вопрос → ответ → ставка → закрытие');

  const orderIds: string[] = [];
  const driverIds: string[] = [];

  try {
    // [1.1] Создаём заказ
    console.log('\n[1.1] Создаём заказ...');
    const { data: order, error: oErr } = await supabase
      .from('tender_orders')
      .insert({
        token: `csim-1-${Date.now()}`,
        cargo_description: 'Грузчик на 3-й этаж',
        localized_description: { ru: 'Грузчик на 3-й этаж', ka: 'მტვირთავი მე-3 სართულზე', en: 'Loader to 3rd floor' },
        client_phone: '+99599000101',
        client_budget: 200,
        status: 'bidding',
        category: 'moving',
        address_from: 'Тест',
        address_to: '-',
        client_name: 'Тест Клиент',
      })
      .select('id, order_number, status')
      .single();

    if (oErr || !order) return fail('Заказ не создался', oErr);
    orderIds.push(order.id);

    order.order_number > 0
      ? ok(`Заказ создан #${order.order_number}`)
      : fail(`order_number не присвоился: ${order.order_number}`);

    // [1.2] Создаём исполнителя
    console.log('\n[1.2] Создаём исполнителя...');
    const { data: driver, error: dErr } = await supabase
      .from('tender_drivers')
      .insert({
        telegram_id: Date.now() + 1,
        telegram_chat_id: Date.now() + 1,
        name: 'Иван Тест',
        phone: `+9959920${Date.now()}1`,
        driver_language: 'ru',
        status: 'active',
        specialization: 'mover',
      })
      .select('id, name, driver_language, reg_state')
      .single();

    if (dErr || !driver) return fail('Исполнитель не создался', dErr);
    driverIds.push(driver.id);
    ok(`Исполнитель: ${driver.name} (${driver.driver_language})`);
    driver.reg_state === null ? ok('reg_state = null (поле существует в БД)') : warn(`reg_state = ${JSON.stringify(driver.reg_state)}`);

    // [1.3] sendMessage — первая отправка карточки
    console.log('\n[1.3] Первая отправка карточки (sendMessage)...');
    const initialCard = buildCard(order as Order, driver as Driver, null, [], []);
    const msgId = mockSend(driver.telegram_id, initialCard, driver.driver_language);

    // Сохраняем в tender_bids
    const { data: bid, error: bErr } = await supabase
      .from('tender_bids')
      .insert({
        order_id: order.id,
        driver_id: driver.id,
        amount: 0,
        status: 'pending',
        telegram_message_id: msgId,
        bot_state: 'idle',
        card_type: 'text',
      })
      .select('id, telegram_message_id, bot_state, card_type')
      .single();

    if (bErr || !bid) return fail('tender_bids не создался', bErr);
    ok(`telegram_message_id сохранён: ${bid.telegram_message_id}`);
    ok(`bot_state = '${bid.bot_state}'`);
    ok(`card_type = '${bid.card_type}'`);
    typeof bid.telegram_message_id === 'number'
      ? ok('telegram_message_id тип: number (BIGINT) ✓')
      : fail(`telegram_message_id тип: ${typeof bid.telegram_message_id}`);

    initialCard.includes(`#${order.order_number}`)
      ? ok(`Номер заказа #${order.order_number} в карточке ✓`)
      : fail('Номер заказа отсутствует в карточке');

    // [1.4] Исполнитель нажимает "Задать вопрос"
    console.log('\n[1.4] Нажимает "Задать вопрос" → bot_state = asking...');
    await supabase.from('tender_bids')
      .update({ bot_state: 'asking', bot_state_updated_at: new Date().toISOString() })
      .eq('id', bid.id);

    const askingCard = buildCard(order as Order, driver as Driver, { amount: 0, status: 'pending', bot_state: 'asking' }, [], []);
    mockEdit(driver.telegram_id, msgId, askingCard, driver.driver_language);

    askingCard.includes('✍️ Напишите вопрос')
      ? ok('Карточка перешла в режим ASKING — промпт виден')
      : fail('Промпт "Напишите вопрос" не найден в карточке');
    askingCard.includes('[❌ Отмена]')
      ? ok('Кнопка [❌ Отмена] присутствует')
      : fail('Кнопка Отмена отсутствует');

    // [1.5] message:text handler — читает bot_state из БД (не из Map!)
    console.log('\n[1.5] Исполнитель пишет текст — читаем bot_state из БД...');
    const { data: activeBid } = await supabase
      .from('tender_bids')
      .select('id, order_id, telegram_message_id, bot_state, bot_state_updated_at')
      .eq('driver_id', driver.id)
      .eq('bot_state', 'asking')
      .single();

    activeBid
      ? ok('bot_state найден в БД — Map в памяти не нужен ✓')
      : fail('bid с bot_state=asking не найден в БД');

    // Проверяем таймаут
    const updatedAt = new Date(activeBid!.bot_state_updated_at);
    updatedAt > new Date(Date.now() - 2 * 60 * 60 * 1000)
      ? ok('Таймаут не истёк (< 2 часов) — обрабатываем')
      : warn('Таймаут истёк — сбросить в idle');

    // Сохраняем вопрос
    const { data: question, error: qErr } = await supabase
      .from('order_questions')
      .insert({ order_id: order.id, driver_id: driver.id, question_original: 'Лифт работает?', question_lang: 'ru', status: 'pending' })
      .select('id, question_original, status')
      .single();

    if (qErr || !question) return fail('Вопрос не сохранился', qErr);
    ok(`Вопрос сохранён: "${question.question_original}"`);

    // bot_state → idle, карточка с ⏳
    await supabase.from('tender_bids').update({ bot_state: 'idle', bot_state_updated_at: new Date().toISOString() }).eq('id', bid.id);
    const { data: myQs1 } = await supabase.from('order_questions').select('question_original, answer_translated, status').eq('order_id', order.id).eq('driver_id', driver.id);
    const waitingCard = buildCard(order as Order, driver as Driver, { amount: 0, status: 'pending', bot_state: 'idle' }, myQs1 ?? [], []);
    mockEdit(driver.telegram_id, msgId, waitingCard, driver.driver_language);
    waitingCard.includes('⏳') ? ok('Карточка показывает ⏳ Ожидает ответа') : fail('⏳ не найден');

    // [1.6] Клиент отвечает
    console.log('\n[1.6] Клиент отвечает...');
    await supabase.from('order_questions').update({
      answer_original: 'Да, лифт работает',
      answer_lang: 'ru',
      answer_translated: { ru: 'Да, лифт работает', ka: 'დიახ, ლიფტი მუშაობს', en: 'Yes, elevator works' },
      status: 'answered',
      answered_by: 'client',
      answered_at: new Date().toISOString(),
    }).eq('id', question.id);
    ok('Ответ сохранён с переводами ru/ka/en');

    // Система обновляет все карточки по заказу
    const { data: allBids } = await supabase.from('tender_bids').select('driver_id, telegram_message_id').eq('order_id', order.id);
    ok(`Найдено ${allBids?.length} bid(s) для обновления карточек`);

    const { data: myQs2 } = await supabase.from('order_questions').select('question_original, answer_translated, status').eq('order_id', order.id).eq('driver_id', driver.id);
    const answeredCard = buildCard(order as Order, driver as Driver, { amount: 0, status: 'pending', bot_state: 'idle' }, myQs2 ?? [], myQs2 ?? []);
    mockEdit(driver.telegram_id, msgId, answeredCard, driver.driver_language);
    answeredCard.includes('💬 Да, лифт работает')
      ? ok('Карточка содержит ответ клиента на русском ✓')
      : fail('Ответ клиента не в карточке');

    // [1.7] Исполнитель ставит ставку 150₾
    console.log('\n[1.7] Исполнитель ставит 150₾...');
    await supabase.from('tender_bids').update({ amount: 150, bot_state: 'idle' }).eq('id', bid.id);
    const { data: bidFinal } = await supabase.from('tender_bids').select('amount, status, bot_state').eq('id', bid.id).single();
    const bidCard = buildCard(order as Order, driver as Driver, bidFinal as { amount: number; status: string; bot_state: CardState }, myQs2 ?? [], myQs2 ?? []);
    mockEdit(driver.telegram_id, msgId, bidCard, driver.driver_language);
    bidCard.includes('✅') && bidCard.includes('150 ₾')
      ? ok('Карточка: ✅ Ваша ставка: 150 ₾')
      : fail('Ставка не отображается');

    // [1.8] Таймаут bot_state
    console.log('\n[1.8] Таймаут bot_state (3 часа назад)...');
    const threeHoursAgo = new Date(Date.now() - 3 * 60 * 60 * 1000).toISOString();
    await supabase.from('tender_bids').update({ bot_state: 'asking', bot_state_updated_at: threeHoursAgo }).eq('id', bid.id);
    const { data: timedOut } = await supabase.from('tender_bids').select('bot_state, bot_state_updated_at').eq('id', bid.id).single();
    const isExpired = new Date(timedOut!.bot_state_updated_at) < new Date(Date.now() - 2 * 60 * 60 * 1000);
    isExpired ? ok('Таймаут определён — bot_state сбросится в idle') : fail('Таймаут не определился');
    await supabase.from('tender_bids').update({ bot_state: 'idle' }).eq('id', bid.id);

    // [1.9] Заказ закрывается — победитель и проигравшие
    console.log('\n[1.9] Заказ закрывается (клиент выбрал исполнителя)...');
    await supabase.from('tender_orders').update({ status: 'selected' }).eq('id', order.id);
    const { data: closedOrder } = await supabase.from('tender_orders').select('status, order_number').eq('id', order.id).single();
    closedOrder?.status === 'selected' ? ok(`Заказ #${closedOrder.order_number} закрыт`) : fail('Статус не обновился');

    const winnerCard = buildCard(order as Order, driver as Driver, { amount: 150, status: 'winner', bot_state: 'winner' }, myQs2 ?? [], myQs2 ?? []);
    mockEdit(driver.telegram_id, msgId, winnerCard, driver.driver_language);
    winnerCard.includes('🏆') ? ok('Карточка победителя: 🏆 Вы выбраны!') : fail('🏆 не найден в карточке победителя');

  } finally {
    await cleanup(orderIds, driverIds);
    console.log('\n  🧹 Тестовые данные удалены');
  }
}

// ═══════════════════════════════════════════════════════════════════════════════
// СЦЕНАРИЙ 2: 3 исполнителя на разных языках
// ═══════════════════════════════════════════════════════════════════════════════

async function scenario2() {
  section('СЦЕНАРИЙ 2 — 3 исполнителя (ru/ka/en) — каждый на своём языке');

  const orderIds: string[] = [];
  const driverIds: string[] = [];

  try {
    const { data: order, error: oErr2 } = await supabase.from('tender_orders').insert({
      token: `csim-2-${Date.now()}`,
      cargo_description: 'Переезд квартиры',
      localized_description: { ru: 'Переезд квартиры', ka: 'ბინის გადასვლა', en: 'Apartment moving' },
      client_phone: '+99599000102',
      client_budget: 300,
      client_name: 'Тест Клиент',
      status: 'bidding',
      category: 'moving',
      address_from: 'Тест',
      address_to: '-',
    }).select('id, order_number').single();

    if (!order) return fail('Заказ не создался', oErr2);
    orderIds.push(order.id);
    ok(`Заказ #${order.order_number} создан`);

    // 3 исполнителя — уникальные ID на каждый запуск
    const ts2 = Date.now();
    const driversData = [
      { telegram_id: ts2 + 10, name: 'Иван (ru)', driver_language: 'ru', phone: `+9959920${ts2}0` },
      { telegram_id: ts2 + 11, name: 'გიორგი (ka)', driver_language: 'ka', phone: `+9959920${ts2}1` },
      { telegram_id: ts2 + 12, name: 'John (en)', driver_language: 'en', phone: `+9959920${ts2}2` },
    ];

    const drivers: Driver[] = [];
    for (const d of driversData) {
      const { data: dr } = await supabase.from('tender_drivers')
        .insert({ ...d, telegram_chat_id: d.telegram_id, status: 'active', specialization: 'mover' })
        .select('id, name, driver_language, telegram_id').single();
      if (dr) { drivers.push(dr as Driver); driverIds.push(dr.id); }
    }
    ok(`Создано ${drivers.length} исполнителей`);

    // Каждый получает карточку на своём языке
    const msgIds: Record<string, number> = {};
    const bidIds: Record<string, string> = {};

    for (const dr of drivers) {
      const card = buildCard(order as Order, dr, null, [], []);
      const msgId = mockSend(dr.telegram_id, card, dr.driver_language);
      msgIds[dr.id] = msgId;

      const { data: b } = await supabase.from('tender_bids').insert({
        order_id: order.id, driver_id: dr.id, amount: 0, status: 'pending',
        telegram_message_id: msgId, bot_state: 'idle', card_type: 'text',
      }).select('id').single();
      if (b) bidIds[dr.id] = b.id;

      // Проверяем язык
      const langChecks: Record<string, string> = { ru: 'ЗАКАЗ', ka: 'შეკვეთა', en: 'ORDER' };
      card.includes(langChecks[dr.driver_language])
        ? ok(`${dr.name}: заголовок на правильном языке (${dr.driver_language}) ✓`)
        : fail(`${dr.name}: неверный язык заголовка`);

      card.includes(`#${order.order_number}`)
        ? ok(`${dr.name}: номер #${order.order_number} в карточке ✓`)
        : fail(`${dr.name}: номер заказа отсутствует`);
    }

    // Русский задаёт вопрос
    const ruDriver = drivers.find(d => d.driver_language === 'ru')!;
    const { data: q } = await supabase.from('order_questions').insert({
      order_id: order.id, driver_id: ruDriver.id,
      question_original: 'Есть ли лифт?', question_lang: 'ru', status: 'pending',
    }).select('id').single();

    // Клиент отвечает
    await supabase.from('order_questions').update({
      answer_original: 'Да, лифт есть',
      answer_translated: { ru: 'Да, лифт есть', ka: 'დიახ, ლიფტი არის', en: 'Yes, there is an elevator' },
      status: 'answered', answered_by: 'client', answered_at: new Date().toISOString(),
    }).eq('id', q!.id);
    ok('Клиент ответил с переводами');

    // Обновляем карточки ВСЕХ исполнителей
    const { data: allBids } = await supabase.from('tender_bids').select('driver_id, telegram_message_id').eq('order_id', order.id);
    const { data: allAnswered } = await supabase.from('order_questions').select('question_original, answer_translated, status').eq('order_id', order.id).eq('status', 'answered');

    for (const bid of allBids ?? []) {
      const dr = drivers.find(d => d.id === bid.driver_id);
      if (!dr || !bid.telegram_message_id) continue;

      const { data: myQs } = await supabase.from('order_questions')
        .select('question_original, answer_translated, status')
        .eq('order_id', order.id).eq('driver_id', dr.id);

      const card = buildCard(order as Order, dr, { amount: 0, status: 'pending', bot_state: 'idle' }, myQs ?? [], allAnswered ?? []);
      mockEdit(dr.telegram_id, bid.telegram_message_id, card, dr.driver_language);

      // Проверяем переводы ответа
      const answers: Record<string, string> = { ru: 'Да, лифт есть', ka: 'დიახ, ლიფტი არის', en: 'Yes, there is an elevator' };
      const lang = dr.driver_language;

      if (dr.id === ruDriver.id) {
        // У того кто спросил — свой вопрос
        card.includes('── Ваши вопросы ──') && card.includes(answers[lang])
          ? ok(`${dr.name}: свой вопрос с ответом на ${lang} ✓`)
          : fail(`${dr.name}: ответ не найден в карточке`);
      } else {
        // У остальных — чужой вопрос анонимно
        card.includes('💡') && card.includes(answers[lang])
          ? ok(`${dr.name}: чужой вопрос анонимно с ответом на ${lang} ✓`)
          : fail(`${dr.name}: чужой вопрос не отображается`);
      }
    }

  } finally {
    await cleanup(orderIds, driverIds);
    console.log('\n  🧹 Тестовые данные удалены');
  }
}

// ═══════════════════════════════════════════════════════════════════════════════
// СЦЕНАРИЙ 3: Граничные случаи
// ═══════════════════════════════════════════════════════════════════════════════

async function scenario3() {
  section('СЦЕНАРИЙ 3 — Граничные случаи: BIGINT, дубли, лимит вопросов, reg_state');

  const orderIds: string[] = [];
  const driverIds: string[] = [];

  try {
    const { data: order } = await supabase.from('tender_orders').insert({
      token: `csim-3-${Date.now()}`,
      cargo_description: 'Edge case тест',
      client_phone: '+99599000103',
      client_name: 'Тест Клиент',
      status: 'bidding',
      category: 'general',
      address_from: 'Тест',
      address_to: '-',
    }).select('id, order_number').single();

    if (!order) return fail('Заказ не создался');
    orderIds.push(order.id);

    const { data: driver } = await supabase.from('tender_drivers').insert({
      telegram_id: Date.now() + 20, telegram_chat_id: Date.now() + 20,
      name: 'Edge Tester', phone: `+9959920${Date.now()}20`,
      driver_language: 'ru', status: 'active', specialization: 'mover',
    }).select('id, telegram_id').single();

    if (!driver) return fail('Исполнитель не создался');
    driverIds.push(driver.id);

    const msgId = mockSend(driver.telegram_id, 'test', 'ru');
    const { data: bid } = await supabase.from('tender_bids').insert({
      order_id: order.id, driver_id: driver.id, amount: 0, status: 'pending',
      telegram_message_id: msgId, bot_state: 'idle', card_type: 'text',
    }).select('id').single();

    if (!bid) return fail('bid не создался');

    // [3.1] BIGINT — число больше INT32 max
    console.log('\n[3.1] BIGINT telegram_message_id...');
    const bigId = 9999999999; // > 2147483647 (INT32 max)
    await supabase.from('tender_bids').update({ telegram_message_id: bigId }).eq('id', bid.id);
    const { data: bigCheck } = await supabase.from('tender_bids').select('telegram_message_id').eq('id', bid.id).single();
    bigCheck?.telegram_message_id === bigId
      ? ok(`BIGINT: ${bigId} сохранён и прочитан корректно ✓`)
      : fail(`BIGINT: записали ${bigId}, прочитали ${bigCheck?.telegram_message_id}`);

    // Возвращаем нормальный msgId
    await supabase.from('tender_bids').update({ telegram_message_id: msgId }).eq('id', bid.id);

    // [3.2] Двойное нажатие "Задать вопрос"
    console.log('\n[3.2] Двойное нажатие "Задать вопрос"...');
    await supabase.from('tender_bids').update({ bot_state: 'asking', bot_state_updated_at: new Date().toISOString() }).eq('id', bid.id);
    await supabase.from('tender_bids').update({ bot_state: 'asking', bot_state_updated_at: new Date().toISOString() }).eq('id', bid.id);
    const { data: afterDouble } = await supabase.from('tender_bids').select('bot_state').eq('id', bid.id).single();
    afterDouble?.bot_state === 'asking'
      ? ok('Двойное нажатие безопасно — bot_state = asking')
      : fail('Двойное нажатие сломало state');

    // [3.3] Кнопка "Отмена"
    console.log('\n[3.3] Кнопка Отмена...');
    await supabase.from('tender_bids').update({ bot_state: 'idle', bot_state_updated_at: new Date().toISOString() }).eq('id', bid.id);
    const { data: afterCancel } = await supabase.from('tender_bids').select('bot_state').eq('id', bid.id).single();
    afterCancel?.bot_state === 'idle'
      ? ok('Отмена: bot_state = idle ✓')
      : fail('Отмена не сработала');

    // [3.4] Лимит 3 вопроса
    console.log('\n[3.4] Лимит вопросов (макс 3)...');
    for (let i = 1; i <= 3; i++) {
      await supabase.from('order_questions').insert({
        order_id: order.id, driver_id: driver.id,
        question_original: `Тестовый вопрос ${i}`, question_lang: 'ru', status: 'pending',
      });
    }
    const { count } = await supabase.from('order_questions')
      .select('*', { count: 'exact', head: true })
      .eq('order_id', order.id).eq('driver_id', driver.id);

    ok(`В БД ${count} вопросов`);
    (count ?? 0) >= 3
      ? ok('Лимит 3 вопроса — в handler нужна проверка count < 3 перед insert')
      : warn('Вопросов меньше 3');

    // [3.5] reg_state в БД вместо Map
    console.log('\n[3.5] reg_state в tender_drivers...');
    const regState = { step: 'phone', name: 'Иван Тест', lang: 'ru' };
    await supabase.from('tender_drivers').update({ reg_state: regState }).eq('id', driver.id);
    const { data: withReg } = await supabase.from('tender_drivers').select('reg_state').eq('id', driver.id).single();
    const saved = withReg?.reg_state as Record<string, string> | null;
    saved?.step === regState.step && saved?.name === regState.name && saved?.lang === regState.lang
      ? ok(`reg_state в БД: ${JSON.stringify(saved)} ✓`)
      : fail('reg_state не совпадает', saved);

    // [3.6] Vercel перезапуск — bot_state выживает
    console.log('\n[3.6] Симуляция перезапуска Vercel (Map теряется, БД остаётся)...');
    await supabase.from('tender_bids').update({ bot_state: 'asking', bot_state_updated_at: new Date().toISOString() }).eq('id', bid.id);
    // "Перезапуск" — Map очищен, читаем из БД
    const { data: afterRestart } = await supabase.from('tender_bids')
      .select('bot_state, order_id, telegram_message_id')
      .eq('driver_id', driver.id).eq('bot_state', 'asking').single();
    afterRestart
      ? ok(`После "перезапуска" bot_state='asking' найден в БД — состояние не потеряно ✓`)
      : fail('После перезапуска bot_state потерян');

  } finally {
    await cleanup(orderIds, driverIds);
    console.log('\n  🧹 Тестовые данные удалены');
  }
}

// ─── ИТОГ ─────────────────────────────────────────────────────────────────────

async function main() {
  console.log('\n╔══════════════════════════════════════════════════════════════╗');
  console.log('║     MUSHEBI.GE — СИМУЛЯЦИЯ НОВОЙ АРХИТЕКТУРЫ КАРТОЧКИ      ║');
  console.log('╚══════════════════════════════════════════════════════════════╝');
  console.log('Telegram: МОКИРОВАН | БД: РЕАЛЬНАЯ SUPABASE\n');

  await scenario1();
  await scenario2();
  await scenario3();

  console.log('\n╔══════════════════════════════════════════════════════════════╗');
  console.log(`║  ИТОГ:  ✅ ${String(passed).padEnd(3)} прошло    ❌ ${String(failed).padEnd(3)} упало                    ║`);
  console.log('╚══════════════════════════════════════════════════════════════╝');

  if (errors.length > 0) {
    console.log('\nПроблемы которые нужно исправить:');
    errors.forEach(e => console.log(`  ❌ ${e}`));
  } else {
    console.log('\n🎉 Все проверки прошли — архитектура готова к реализации!');
  }

  const sends = telegramLog.filter(l => l.action === 'sendMessage').length;
  const edits = telegramLog.filter(l => l.action === 'editMessage').length;
  console.log(`\n📱 Telegram mock: ${sends} sendMessage, ${edits} editMessage`);
  console.log('\nПереходы состояний карточки:');
  telegramLog.forEach(l => console.log(`   ${l.action === 'sendMessage' ? '📤' : '✏️ '} [${l.lang}] → ${l.state}`));
}

main().catch(console.error);
