/**
 * MUSHEBI.GE — Full System Simulation
 *
 * Создаёт реальные данные в Supabase + тестирует всех AI агентов через OpenRouter.
 * Запуск: npx ts-node --project tsconfig.json scripts/simulate.ts
 */

import { createClient } from '@supabase/supabase-js';
import OpenAI from 'openai';
import * as dotenv from 'dotenv';
import { fileURLToPath } from 'url';
import * as path from 'path';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

dotenv.config({ path: path.resolve(__dirname, '../.env.local') });

const supabase = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL!,
  process.env.SUPABASE_SERVICE_ROLE_KEY!
);

const ai = new OpenAI({
  baseURL: 'https://openrouter.ai/api/v1',
  apiKey: process.env.OPENROUTER_API_KEY!,
  defaultHeaders: { 'HTTP-Referer': 'https://mushebi.ge', 'X-Title': 'mushebi sim' },
});

// ─── Seed данные ──────────────────────────────────────────────────────────────

const DRIVER_PROFILES = [
  // Georgian drivers
  { name: 'გიორგი ბერიძე', phone: '+99599100001', lang: 'ka', spec: 'mover' },
  { name: 'ლაშა მახარობლიძე', phone: '+99599100002', lang: 'ka', spec: 'driver' },
  { name: 'ნინო კვარაცხელია', phone: '+99599100003', lang: 'ka', spec: 'handyman' },
  { name: 'დავით ჩიქოვანი', phone: '+99599100004', lang: 'ka', spec: 'mover' },
  { name: 'მარიამ გელაშვილი', phone: '+99599100005', lang: 'ka', spec: 'driver' },
  { name: 'ბექა ლომიძე', phone: '+99599100006', lang: 'ka', spec: 'mover' },
  { name: 'ანა სხირტლაძე', phone: '+99599100007', lang: 'ka', spec: 'handyman' },
  { name: 'თემო ჯაფარიძე', phone: '+99599100008', lang: 'ka', spec: 'driver' },
  // Russian drivers
  { name: 'Артём Белов', phone: '+79990200001', lang: 'ru', spec: 'mover' },
  { name: 'Дмитрий Соколов', phone: '+79990200002', lang: 'ru', spec: 'driver' },
  { name: 'Наталья Козлова', phone: '+79990200003', lang: 'ru', spec: 'handyman' },
  { name: 'Иван Петров', phone: '+79990200004', lang: 'ru', spec: 'mover' },
  { name: 'Светлана Новикова', phone: '+79990200005', lang: 'ru', spec: 'driver' },
  { name: 'Алексей Морозов', phone: '+79990200006', lang: 'ru', spec: 'mover' },
  { name: 'Ольга Волкова', phone: '+79990200007', lang: 'ru', spec: 'handyman' },
  { name: 'Сергей Лебедев', phone: '+79990200008', lang: 'ru', spec: 'driver' },
  { name: 'Анна Смирнова', phone: '+79990200009', lang: 'ru', spec: 'mover' },
  { name: 'Михаил Кузнецов', phone: '+79990200010', lang: 'ru', spec: 'driver' },
  // English drivers
  { name: 'James Wilson', phone: '+44700300001', lang: 'en', spec: 'mover' },
  { name: 'Emma Thompson', phone: '+44700300002', lang: 'en', spec: 'driver' },
  { name: 'Oliver Brown', phone: '+44700300003', lang: 'en', spec: 'handyman' },
  { name: 'Sophie Davis', phone: '+44700300004', lang: 'en', spec: 'mover' },
];

const ORDER_SCENARIOS = [
  {
    lang: 'ka',
    text: 'ბინის გადაზიდვა საბურთალოდან ვაკეში. 3 ოთახი, 5 სართული, ლიფტი არ არის. 15 ივნისი დილის 9 საათი.',
    category: 'moving',
    client_phone: '+99599800001',
    client_name: 'თამარ კვარაცხელია',
  },
  {
    lang: 'ru',
    text: 'Перевезти диван и 3 коробки с вещами из Дидубе в Глдани. Нужна Газель, грузчик в помощь. Срочно сегодня.',
    category: 'moving',
    client_phone: '+79990800001',
    client_name: 'Елена Стригунова',
  },
  {
    lang: 'en',
    text: 'Need help moving furniture from apartment on Rustaveli Ave to new place in Saburtalo. 2nd floor, elevator available. This weekend.',
    category: 'moving',
    client_phone: '+44700800001',
    client_name: 'Sarah Mitchell',
  },
  {
    lang: 'ru',
    text: 'Починить кран на кухне и заменить смеситель в ванной. Живу в Ваке, 4 этаж, лифт есть.',
    category: 'plumber',
    client_phone: '+79990800002',
    client_name: 'Андрей Громов',
  },
  {
    lang: 'ka',
    text: 'სახლის დასუფთავება გამოსვლის წინ. 80 კვ.მ, 2 სველი წერტილი. ვარჩილოვანი.',
    category: 'cleaning',
    client_phone: '+99599800002',
    client_name: 'ნინო ბეგიაშვილი',
  },
];

// Вопросы исполнителей по категориям
const DRIVER_QUESTIONS: Record<string, Record<string, string[]>> = {
  moving: {
    ka: ['ლიფტი არის?', 'რამდენი ყუთია სულ?', 'ავეჯი დემონტაჟს საჭიროებს?'],
    ru: ['Есть лифт на новом месте?', 'Сколько всего мест?', 'Мебель нужно разбирать?'],
    en: ['Is there an elevator at new location?', 'How many items total?', 'Any fragile items?'],
  },
  plumber: {
    ru: ['Какой тип крана нужно заменить?', 'Есть ли перекрытие воды в квартире?', 'Нужны материалы или только работа?'],
    ka: ['რა ტიპის ონკანი?', 'წყლის გამორთვა შეიძლება?'],
    en: ['What type of faucet?', 'Can water be shut off?'],
  },
  cleaning: {
    ka: ['გენერალური თუ მხოლოდ ზედაპირები?', 'საჭიროა ფანჯრები?', 'დასუფთავების საშუალებები გაქვთ?'],
    ru: ['Генеральная или поддерживающая?', 'Окна мыть?'],
    en: ['Deep clean or maintenance?', 'Include windows?'],
  },
};

// ─── Утилиты ──────────────────────────────────────────────────────────────────

function log(emoji: string, msg?: string) {
  console.log(msg !== undefined ? `${emoji} ${msg}` : emoji);
}

function sleep(ms: number) {
  return new Promise(r => setTimeout(r, ms));
}

async function callAI(systemPrompt: string, userMessage: string, maxTokens = 300): Promise<string> {
  const res = await ai.chat.completions.create({
    model: 'google/gemini-2.5-flash',
    temperature: 0.4,
    max_tokens: maxTokens,
    messages: [
      { role: 'system', content: systemPrompt },
      { role: 'user', content: userMessage },
    ],
  });
  return res.choices[0]?.message?.content?.trim() ?? '';
}

// ─── ШАГ 1: Создать исполнителей ─────────────────────────────────────────────

async function seedDrivers(): Promise<Record<string, string>> {
  log('👷', `Создаём ${DRIVER_PROFILES.length} исполнителей...`);

  const idMap: Record<string, string> = {};

  for (const d of DRIVER_PROFILES) {
    const { data, error } = await supabase
      .from('tender_drivers')
      .upsert({
        name: d.name,
        phone: d.phone,
        driver_language: d.lang,
        specialization: d.spec,
        telegram_id: Math.floor(Math.random() * 900000000) + 100000000,
        status: 'active',
        rating: 4.5 + Math.random() * 0.5,
        completed_orders: Math.floor(Math.random() * 30),
        total_earned: Math.floor(Math.random() * 5000) + 500,
      }, { onConflict: 'phone' })
      .select('id')
      .single();

    if (data) {
      idMap[d.phone] = data.id;
      log('  ✓', `${d.name} (${d.lang}, ${d.spec}) → ${data.id.slice(0, 8)}`);
    } else {
      log('  ✗', `${d.name}: ${error?.message}`);
    }
  }

  return idMap;
}

// ─── ШАГ 2: Создать заказы + AI-анализ ───────────────────────────────────────

async function seedOrders(): Promise<Array<{ id: string; token: string; scenario: typeof ORDER_SCENARIOS[0] }>> {
  log('\n📦', `Создаём ${ORDER_SCENARIOS.length} заказов с AI-анализом...`);

  const results = [];

  for (const scenario of ORDER_SCENARIOS) {
    // AI анализирует заказ
    const analysis = await callAI(
      `You are an order processing AI for Georgian services marketplace.
Analyze the order and return JSON:
{
  "live_brief_ai": "clear summary in Russian (2-3 sentences)",
  "category": "moving|cleaning|plumber|repair|handyman|other",
  "localized_description": {"ru": "...", "ka": "...", "en": "..."},
  "estimated_price_min": number,
  "estimated_price_max": number
}`,
      `Order in ${scenario.lang}: "${scenario.text}"`,
      400
    );

    let aiData: Record<string, unknown> = {};
    try {
      const clean = analysis.replace(/^```[\w]*\n?/m, '').replace(/```\s*$/m, '').trim();
      aiData = JSON.parse(clean);
    } catch { log('  ⚠', 'AI parse error, using defaults'); }

    const token = Math.random().toString(36).slice(2, 10) + Math.random().toString(36).slice(2, 10);

    const { data, error } = await supabase
      .from('tender_orders')
      .insert({
        token,
        cargo_description: scenario.text,
        live_brief_ai: aiData.live_brief_ai as string ?? scenario.text,
        localized_description: aiData.localized_description ?? {},
        category: scenario.category,
        ai_summary: aiData.live_brief_ai as string ?? null,
        client_phone: scenario.client_phone,
        client_name: scenario.client_name,
        address_from: '-',
        address_to: '-',
        workers_needed: 1,
        vehicles_needed: 1,
        status: 'bidding',
        bidding_started_at: new Date().toISOString(),
      })
      .select('id, token')
      .single();

    if (data) {
      log('  ✓', `Заказ [${scenario.lang}]: ${scenario.text.slice(0, 50)}...`);
      log('    🧠', `AI: ${(aiData.live_brief_ai as string ?? '').slice(0, 80)}...`);
      log('    💰', `Оценка цены: ${aiData.estimated_price_min ?? '?'}–${aiData.estimated_price_max ?? '?'} ₾`);
      results.push({ id: data.id, token: data.token, scenario });
    } else {
      log('  ✗', `Ошибка: ${error?.message}`);
    }

    await sleep(500);
  }

  return results;
}

// ─── ШАГ 3: Driver Agent советует + исполнители задают вопросы ───────────────

async function simulateDriverAgents(
  orders: Array<{ id: string; token: string; scenario: typeof ORDER_SCENARIOS[0] }>,
  driverIdMap: Record<string, string>
) {
  log('\n🤖', 'Driver Agent: исполнители анализируют заказы...\n');

  const driverIds = Object.values(driverIdMap);
  const questionsCreated: Array<{ orderId: string; driverId: string; question: string }> = [];

  for (const order of orders) {
    // Берём 3-5 случайных исполнителей для этого заказа
    const shuffled = [...driverIds].sort(() => Math.random() - 0.5).slice(0, 4);

    for (const driverId of shuffled) {
      const driverEntry = DRIVER_PROFILES.find(d => driverIdMap[d.phone] === driverId);
      if (!driverEntry) continue;

      const lang = driverEntry.lang;

      // Driver Agent анализирует заказ
      const agentAdvice = await callAI(
        `You are a personal AI advisor for service executor ${driverEntry.name} on mushebi.ge.
You help them decide: should they take this order, what price to bid, what to ask the client.
Respond in ${lang === 'ka' ? 'Georgian' : lang === 'en' ? 'English' : 'Russian'}.
Be very concise — 2-3 sentences max.`,
        `Order: "${order.scenario.text}"\nCategory: ${order.scenario.category}\nCurrent bids: 0\nAdvise me.`,
        200
      );

      log(`  🧠 [${driverEntry.name}→${order.scenario.lang} order]`, agentAdvice.replace(/\n/g, ' ').slice(0, 100));

      // Исполнитель решает задать вопрос (70% вероятность)
      if (Math.random() < 0.7) {
        const categoryQuestions = DRIVER_QUESTIONS[order.scenario.category] ?? DRIVER_QUESTIONS['moving'];
        const langQuestions = categoryQuestions[lang] ?? categoryQuestions['ru'] ?? [];
        if (langQuestions.length === 0) continue;

        const question = langQuestions[Math.floor(Math.random() * langQuestions.length)];

        const { data: qRow } = await supabase
          .from('order_questions')
          .insert({
            order_id: order.id,
            driver_id: driverId,
            question_original: question,
            question_lang: lang,
            status: 'pending',
            answered_by: 'pending',
          })
          .select('id')
          .single();

        if (qRow) {
          questionsCreated.push({ orderId: order.id, driverId, question });
          log(`  ❓ [${driverEntry.name}]`, `"${question}"`);
        }
      }

      // Исполнитель делает ставку (80% вероятность)
      if (Math.random() < 0.8) {
        const basePrice = order.scenario.category === 'moving' ? 120 :
                          order.scenario.category === 'plumber' ? 80 :
                          order.scenario.category === 'cleaning' ? 100 : 110;
        const amount = basePrice + Math.floor(Math.random() * 80) - 20;

        await supabase
          .from('tender_bids')
          .upsert({
            order_id: order.id,
            driver_id: driverId,
            amount,
            status: 'pending',
          }, { onConflict: 'order_id,driver_id' });

        log(`  💰 [${driverEntry.name}]`, `ставка ${amount} ₾`);
      }

      await sleep(300);
    }
  }

  return questionsCreated;
}

// ─── ШАГ 4: Client Agent отвечает на вопросы ─────────────────────────────────

async function simulateClientAgent(
  orders: Array<{ id: string; token: string; scenario: typeof ORDER_SCENARIOS[0] }>,
  questions: Array<{ orderId: string; driverId: string; question: string }>
) {
  log('\n👤', 'Client Agent: заказчики отвечают через AI-советника...\n');

  // Группируем вопросы по заказу
  const byOrder = questions.reduce((acc, q) => {
    if (!acc[q.orderId]) acc[q.orderId] = [];
    acc[q.orderId].push(q);
    return acc;
  }, {} as Record<string, typeof questions>);

  for (const order of orders) {
    const orderQuestions = byOrder[order.id] ?? [];
    if (orderQuestions.length === 0) continue;

    log(`  📋 Заказ [${order.scenario.lang}]:`, `${orderQuestions.length} вопросов`);

    // Client Agent агрегирует вопросы и формулирует ответы
    const qList = orderQuestions.map(q => `- ${q.question}`).join('\n');

    const clientAdvice = await callAI(
      `You are a personal AI advisor helping a client on mushebi.ge marketplace.
The client posted an order and executors are asking questions.
Help the client answer these questions naturally, as if they're the client themselves.
Respond in ${order.scenario.lang === 'ka' ? 'Georgian' : order.scenario.lang === 'en' ? 'English' : 'Russian'}.
Return JSON array: [{"question": "...", "answer": "..."}]`,
      `Client's order: "${order.scenario.text}"\n\nExecutors ask:\n${qList}`,
      500
    );

    let answers: Array<{ question: string; answer: string }> = [];
    try {
      const cleanAdvice = clientAdvice.replace(/^```[\w]*\n?/m, '').replace(/```\s*$/m, '').trim();
      const parsed = JSON.parse(cleanAdvice);
      answers = Array.isArray(parsed) ? parsed : [];
    } catch {
      // Если не JSON — генерируем простые ответы
      log('  ⚠', 'Не удалось распарсить ответы AI, генерируем...');
    }

    // Сохраняем ответы
    for (const q of orderQuestions) {
      const match = answers.find(a =>
        a.question.toLowerCase().includes(q.question.toLowerCase().slice(0, 10))
      ) ?? answers[0];

      const answer = match?.answer ?? 'Да, всё в порядке. Уточните при встрече.';

      await supabase
        .from('order_questions')
        .update({
          answer_original: answer,
          answer_lang: order.scenario.lang,
          answered_by: 'client',
          status: 'answered',
          answered_at: new Date().toISOString(),
        })
        .eq('order_id', order.id)
        .eq('driver_id', q.driverId)
        .eq('question_original', q.question);

      log(`  ✅`, `"${q.question}" → "${answer.slice(0, 60)}"`);
    }

    // Order Intelligence: обновляем live_brief_ai после Q&A
    const briefUpdate = await callAI(
      `Update the order brief after Q&A. Return ONLY updated brief in Russian (2-3 sentences).`,
      `Original: "${order.scenario.text}"\n\nQ&A:\n${orderQuestions.map(q => {
        const a = answers.find(a => a.question.includes(q.question.slice(0, 10)));
        return `Q: ${q.question}\nA: ${a?.answer ?? '-'}`;
      }).join('\n')}`
    );

    await supabase
      .from('tender_orders')
      .update({ live_brief_ai: briefUpdate })
      .eq('id', order.id);

    log(`  🧠 live_brief_ai:`, briefUpdate.slice(0, 100));
    await sleep(500);
  }
}

// ─── ШАГ 5: Клиент выбирает исполнителя через Client Advisor ─────────────────

async function simulateSelection(
  orders: Array<{ id: string; token: string; scenario: typeof ORDER_SCENARIOS[0] }>
): Promise<void> {
  log('\n🏆', 'Client Advisor: помогает выбрать исполнителя...\n');

  for (const order of orders) {
    const { data: bids } = await supabase
      .from('tender_bids')
      .select('id, driver_id, amount, tender_drivers(name, rating, completed_orders)')
      .eq('order_id', order.id)
      .gt('amount', 0)
      .order('amount', { ascending: true });

    if (!bids || bids.length === 0) {
      log('  ⚠', `Нет ставок для заказа ${order.id.slice(0, 8)}`);
      continue;
    }

    // Client Advisor анализирует предложения
    const bidsText = bids.map((b, i) => {
      const d = Array.isArray(b.tender_drivers) ? b.tender_drivers[0] : b.tender_drivers;
      return `${i + 1}. ${(d as Record<string, unknown>)?.name ?? 'Unknown'} — ${b.amount} ₾, рейтинг ${(d as Record<string, unknown>)?.rating ?? 5}, заказов ${(d as Record<string, unknown>)?.completed_orders ?? 0}`;
    }).join('\n');

    const recommendation = await callAI(
      `You are advising a client on mushebi.ge. They need to choose an executor.
Respond in ${order.scenario.lang === 'ka' ? 'Georgian' : order.scenario.lang === 'en' ? 'English' : 'Russian'}.
Give a 2-sentence recommendation — who to pick and why. Be specific.`,
      `Order: "${order.scenario.text.slice(0, 100)}"\n\nBids:\n${bidsText}`
    );

    log(`  🧠 [Client Advisor → ${order.scenario.client_name}]`, recommendation.replace(/\n/g, ' ').slice(0, 120));

    // Выбираем лучшую ставку (оптимальная цена/рейтинг)
    const winner = bids[Math.floor(bids.length * 0.3)]; // не самый дешёвый, но близко

    await supabase
      .from('tender_bids')
      .update({ status: 'winner' })
      .eq('id', winner.id);

    await supabase
      .from('tender_bids')
      .update({ status: 'rejected' })
      .eq('order_id', order.id)
      .neq('id', winner.id)
      .gt('amount', 0);

    await supabase
      .from('tender_orders')
      .update({ status: 'selected' })
      .eq('id', order.id);

    const winnerDriver = Array.isArray(winner.tender_drivers) ? winner.tender_drivers[0] : winner.tender_drivers;
    log(`  ✅`, `Выбран: ${(winnerDriver as Record<string, unknown>)?.name ?? 'Unknown'} за ${winner.amount} ₾`);

    await sleep(300);
  }
}

// ─── ШАГ 6: Завершение + Learning Agent ──────────────────────────────────────

async function simulateCompletion(
  orders: Array<{ id: string; token: string; scenario: typeof ORDER_SCENARIOS[0] }>
): Promise<void> {
  log('\n🎓', 'Learning Agent: завершаем заказы + накапливаем данные рынка...\n');

  for (const order of orders) {
    const { data: winnerBid } = await supabase
      .from('tender_bids')
      .select('id, driver_id, amount')
      .eq('order_id', order.id)
      .eq('status', 'winner')
      .single();

    if (!winnerBid) continue;

    const rating = Math.floor(Math.random() * 2) + 4; // 4 или 5

    // Завершаем заказ
    await supabase
      .from('tender_orders')
      .update({
        status: 'completed',
        completed_at: new Date().toISOString(),
        client_rating: rating,
      })
      .eq('id', order.id);

    // Обновляем рейтинг исполнителя
    const { data: driver } = await supabase
      .from('tender_drivers')
      .select('rating, completed_orders, total_earned')
      .eq('id', winnerBid.driver_id)
      .single();

    if (driver) {
      const completed = (driver.completed_orders ?? 0) + 1;
      const newRating = Math.round(((driver.rating ?? 5) * (completed - 1) + rating) / completed * 10) / 10;
      await supabase
        .from('tender_drivers')
        .update({
          rating: newRating,
          completed_orders: completed,
          total_earned: (driver.total_earned ?? 0) + winnerBid.amount,
        })
        .eq('id', winnerBid.driver_id);
    }

    log(`  ✅`, `Заказ ${order.id.slice(0, 8)} завершён. Цена: ${winnerBid.amount} ₾, оценка: ${'★'.repeat(rating)}`);
    await sleep(200);
  }
}

// ─── ШАГ 7: Тест Advisor диалогов ────────────────────────────────────────────

async function testAdvisorDialogs(
  orders: Array<{ id: string; token: string; scenario: typeof ORDER_SCENARIOS[0] }>,
  driverIdMap: Record<string, string>
): Promise<void> {
  log('\n💬', 'Тестируем диалоги с AI Advisor (симуляция реального разговора)...\n');

  const testOrder = orders[1]; // русский заказ на переезд
  const testDriverPhone = '+79990200001'; // Артём Белов
  const testDriverId = driverIdMap[testDriverPhone];

  if (!testDriverId) { log('  ⚠', 'Тестовый исполнитель не найден'); return; }

  // Получаем данные заказа
  const { data: orderData } = await supabase
    .from('tender_orders')
    .select('cargo_description, live_brief_ai, category')
    .eq('id', testOrder.id)
    .single();

  const { data: bidsData } = await supabase
    .from('tender_bids')
    .select('amount')
    .eq('order_id', testOrder.id)
    .gt('amount', 0);

  const amounts = (bidsData ?? []).map(b => b.amount);
  const avgBid = amounts.length ? Math.round(amounts.reduce((a, b) => a + b) / amounts.length) : 130;
  const minBid = amounts.length ? Math.min(...amounts) : 100;

  const context = `
=== Заказ ===
${orderData?.live_brief_ai ?? orderData?.cargo_description}

=== Рынок ===
Ставок: ${amounts.length}, мин: ${minBid} ₾, среднее: ${avgBid} ₾
`;

  const driverQuestions = [
    'Стоит ли мне брать этот заказ?',
    'Какую цену поставить чтобы выиграть но не продешевить?',
    'Что мне стоит уточнить у клиента перед тем как браться?',
  ];

  log('  👷 Driver Advisor (Артём Белов):\n');
  for (const q of driverQuestions) {
    const answer = await callAI(
      `Ты персональный AI-советник исполнителя Артём Белов на mushebi.ge.
Действуешь ТОЛЬКО в его интересах. Помогаешь зарабатывать больше.
Отвечай по-русски, кратко (2-3 предложения).
${context}`,
      q
    );
    log(`  ❓ Артём:`, q);
    log(`  🧠 AI:`, answer.replace(/\n/g, ' '));
    console.log('');
    await sleep(300);
  }

  // Client Advisor
  const clientQuestions = [
    'Пришло 4 предложения. Как выбрать лучшее?',
    'Самое дешёвое предложение 90₾ — это нормально?',
    'Исполнители спрашивают про лифт — что им ответить?',
  ];

  log('  👤 Client Advisor (Елена Стригунова):\n');
  for (const q of clientQuestions) {
    const answer = await callAI(
      `Ты персональный AI-советник заказчика на mushebi.ge.
Действуешь ТОЛЬКО в его интересах. Помогаешь выбрать лучшего исполнителя.
Отвечай по-русски, кратко (2-3 предложения).
${context}`,
      q
    );
    log(`  ❓ Елена:`, q);
    log(`  🧠 AI:`, answer.replace(/\n/g, ' '));
    log('');
    await sleep(300);
  }
}

// ─── ШАГ 8: Итоговый Market Report ───────────────────────────────────────────

async function printMarketReport(): Promise<void> {
  log('\n📊', 'Market Intelligence — итоговый отчёт:\n');

  const { data: completed } = await supabase
    .from('tender_orders')
    .select('category, client_rating')
    .eq('status', 'completed');

  const { data: drivers } = await supabase
    .from('tender_drivers')
    .select('name, rating, completed_orders, total_earned, driver_language')
    .eq('status', 'active')
    .order('completed_orders', { ascending: false })
    .limit(5);

  const { data: bids } = await supabase
    .from('tender_bids')
    .select('amount, order_id')
    .eq('status', 'winner')
    .gt('amount', 0);

  log('  📦 Заказов завершено:', String(completed?.length ?? 0));

  if (bids && bids.length > 0) {
    const amounts = bids.map(b => b.amount);
    const avg = Math.round(amounts.reduce((a, b) => a + b) / amounts.length);
    log('  💰 Средняя цена закрытых сделок:', `${avg} ₾`);
    log('  📉 Минимум:', `${Math.min(...amounts)} ₾`);
    log('  📈 Максимум:', `${Math.max(...amounts)} ₾`);
  }

  if (drivers && drivers.length > 0) {
    log('\n  🏆 Топ исполнителей:');
    drivers.forEach((d, i) => {
      log(`  ${i + 1}.`, `${d.name} (${d.driver_language}) — ${d.completed_orders} заказов, рейтинг ${d.rating}, заработок ${d.total_earned} ₾`);
    });
  }

  // Learning Agent: генерирует инсайт для платформы
  if (bids && bids.length > 0) {
    const amounts = bids.map(b => b.amount);
    const avg = Math.round(amounts.reduce((a, b) => a + b) / amounts.length);

    const insight = await callAI(
      `You are a market intelligence AI for mushebi.ge marketplace in Georgia.
Analyze the data and give 3 actionable insights for the platform.
Respond in Russian. Be specific and data-driven.`,
      `Completed orders: ${completed?.length}\nAvg deal price: ${avg} ₾\nActive drivers: ${drivers?.length}\nLanguages: ka, ru, en`
    );

    log('\n  🧠 Learning Agent инсайты:');
    log('  ', insight.replace(/\n/g, '\n   '));
  }
}

// ─── MAIN ─────────────────────────────────────────────────────────────────────

async function main() {
  console.log('\n' + '═'.repeat(60));
  console.log('  MUSHEBI.GE — FULL SYSTEM SIMULATION');
  console.log('  Multi-Agent Marketplace with OpenRouter AI');
  console.log('═'.repeat(60) + '\n');

  // Проверяем конфиг
  if (!process.env.OPENROUTER_API_KEY) {
    console.error('❌ OPENROUTER_API_KEY не найден в .env.local');
    process.exit(1);
  }
  if (!process.env.NEXT_PUBLIC_SUPABASE_URL) {
    console.error('❌ NEXT_PUBLIC_SUPABASE_URL не найден в .env.local');
    process.exit(1);
  }

  log('🔑', `OpenRouter: ${process.env.OPENROUTER_API_KEY!.slice(0, 20)}...`);
  log('🗄 ', `Supabase: ${process.env.NEXT_PUBLIC_SUPABASE_URL}`);
  console.log('');

  const driverIdMap = await seedDrivers();
  const orders = await seedOrders();
  const questions = await simulateDriverAgents(orders, driverIdMap);
  await simulateClientAgent(orders, questions);
  await simulateSelection(orders);
  await simulateCompletion(orders);
  await testAdvisorDialogs(orders, driverIdMap);
  await printMarketReport();

  console.log('\n' + '═'.repeat(60));
  console.log('  ✅ СИМУЛЯЦИЯ ЗАВЕРШЕНА');
  console.log('═'.repeat(60) + '\n');
}

main().catch(err => {
  console.error('❌ Fatal error:', err);
  process.exit(1);
});
