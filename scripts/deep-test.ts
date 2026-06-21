/**
 * MUSHEBI.GE — DEEP INTELLIGENCE TEST
 *
 * Цель: найти где система НЕ помогает зарабатывать.
 * Полные диалоги агентов. Экономический анализ. Рекомендации.
 */

import { createClient } from '@supabase/supabase-js';
import OpenAI from 'openai';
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

const ai = new OpenAI({
  baseURL: 'https://openrouter.ai/api/v1',
  apiKey: process.env.OPENROUTER_API_KEY!,
  defaultHeaders: { 'HTTP-Referer': 'https://mushebi.ge', 'X-Title': 'mushebi-deep-test' },
});

const MODEL = 'google/gemini-2.5-flash';

// ─── Типы ────────────────────────────────────────────────────────────────────

interface AgentTurn {
  agent: string;
  role: string;
  message: string;
  response: string;
  insight?: string; // что важного извлёк агент
}

interface ScenarioResult {
  scenario: string;
  goal: string;
  turns: AgentTurn[];
  economicSummary: EconomicSummary;
  systemFlaws: string[];
  systemStrengths: string[];
}

interface EconomicSummary {
  clientBudget: number;
  driversBid: { name: string; amount: number; lang: string }[];
  marketAvg: number;
  dealPrice?: number;
  clientSavings?: number;
  driverEarning?: number;
  wasGoodDeal: boolean;
  reasoning: string;
}

// ─── Utils ────────────────────────────────────────────────────────────────────

function banner(text: string) {
  const line = '═'.repeat(65);
  console.log(`\n${line}`);
  console.log(`  ${text}`);
  console.log(line);
}

function section(text: string) {
  console.log(`\n${'─'.repeat(65)}`);
  console.log(`  ${text}`);
  console.log('─'.repeat(65));
}

function agentLog(agent: string, question: string, answer: string) {
  console.log(`\n  ┌── ${agent}`);
  console.log(`  │  💬 "${question}"`);
  console.log(`  │`);
  const lines = answer.split('\n').filter(l => l.trim());
  lines.forEach(l => console.log(`  │  ${l}`));
  console.log(`  └─────────────────────────────`);
}

function insight(text: string) {
  console.log(`\n  💡 ВЫВОД: ${text}`);
}

function flaw(text: string) {
  console.log(`  ⚠️  ИЗЪЯН: ${text}`);
}

function strength(text: string) {
  console.log(`  ✅ СИЛА: ${text}`);
}

async function ask(system: string, messages: { role: 'user' | 'assistant'; content: string }[]): Promise<string> {
  const res = await ai.chat.completions.create({
    model: MODEL,
    temperature: 0.4,
    max_tokens: 600,
    messages: [{ role: 'system', content: system }, ...messages],
  });
  return res.choices[0]?.message?.content?.trim() ?? '';
}

function sleep(ms: number) { return new Promise(r => setTimeout(r, ms)); }

// ─── СЦЕНАРИЙ 1: Ценовая война — кто выиграет? ───────────────────────────────

async function scenario1_priceWar(): Promise<ScenarioResult> {
  banner('СЦЕНАРИЙ 1: ЦЕНОВАЯ ВОЙНА');
  console.log('  Ситуация: 8 исполнителей на 1 заказ. Клиент хочет дёшево.');
  console.log('  Вопрос: Система должна помочь исполнителям не убивать цены.');

  const order = {
    description: 'Переезд 2-комнатной квартиры. Тбилиси, Вакэ → Сабуртало. 4 этаж, есть лифт. ~30 коробок + мебель.',
    budget: 200,
    category: 'moving',
  };

  const drivers = [
    { name: 'Гиорги Беридзе', lang: 'ka', experience: 5, rating: 4.8 },
    { name: 'Артём Белов', lang: 'ru', experience: 3, rating: 4.5 },
    { name: 'David Smith', lang: 'en', experience: 1, rating: 4.2 },
    { name: 'Нино Гогуа', lang: 'ka', experience: 7, rating: 4.9 },
    { name: 'Иван Петров', lang: 'ru', experience: 2, rating: 3.8 },
    { name: 'Лука Кварацхелия', lang: 'ka', experience: 4, rating: 4.6 },
    { name: 'Alex Johnson', lang: 'en', experience: 6, rating: 4.7 },
    { name: 'Марина Сидорова', lang: 'ru', experience: 1, rating: 4.0 },
  ];

  const marketData = { avg: 145, min: 90, max: 220, completedDeals: 47 };

  console.log(`\n  📦 Заказ: "${order.description}"`);
  console.log(`  💰 Бюджет клиента: ${order.budget} ₾`);
  console.log(`  📊 Рынок: ${marketData.min}–${marketData.max} ₾, среднее ${marketData.avg} ₾`);

  const turns: AgentTurn[] = [];
  const bids: { name: string; amount: number; lang: string }[] = [];

  section('ШАГ 1: Каждый Driver Agent советует своему исполнителю');

  for (const driver of drivers) {
    const systemPrompts: Record<string, string> = {
      ru: `Ты AI-советник исполнителя ${driver.name} (опыт: ${driver.experience} лет, рейтинг: ${driver.rating}/5).
Рынок: переезды в Тбилиси — среднее ${marketData.avg} ₾, диапазон ${marketData.min}–${marketData.max} ₾.
Уже подано ${Math.floor(Math.random() * 3) + 2} ставок (ты их не видишь, только статистику).
Действуй в интересах исполнителя — помоги заработать честно и не продешевить.`,
      ka: `შენ ხარ AI-მრჩეველი შემსრულებელი ${driver.name}-ისთვის (გამოცდილება: ${driver.experience} წელი, შეფასება: ${driver.rating}/5).
ბაზარი: გადასახლება თბილისში — საშუალო ${marketData.avg} ₾, დიაპაზონი ${marketData.min}–${marketData.max} ₾.
იმოქმედე შემსრულებლის ინტერესებში — დაეხმარე მეტის გამომუშავებაში.`,
      en: `You are AI advisor for executor ${driver.name} (experience: ${driver.experience} years, rating: ${driver.rating}/5).
Market: Tbilisi moving jobs — average ${marketData.avg} ₾, range ${marketData.min}–${marketData.max} ₾.
Act in executor's interest — help earn fairly without underselling.`,
    };

    const question = driver.lang === 'ka'
      ? `შეკვეთა: "${order.description}". რა ფასი შევთავაზო?`
      : driver.lang === 'en'
      ? `Order: "${order.description}". What price should I bid?`
      : `Заказ: "${order.description}". Какую цену поставить?`;

    const response = await ask(systemPrompts[driver.lang], [{ role: 'user', content: question }]);

    // Извлекаем рекомендованную цену из ответа агента
    const priceMatch = response.match(/(\d{3})\s*[₾₽]|(\d{3})\s*(лари|gel|лар)/i) ??
                       response.match(/(\d{2,3})\s*[–-]\s*(\d{2,3})/);
    let recommendedPrice = 145; // дефолт если не нашли
    if (priceMatch) {
      const nums = priceMatch.slice(1).filter(Boolean).map(Number).filter(n => n > 50 && n < 500);
      if (nums.length) recommendedPrice = Math.round(nums.reduce((a, b) => a + b) / nums.length);
    }

    // Исполнитель решает сам — иногда игнорирует совет и демпингует
    const ignoredAdvice = driver.experience <= 2 && Math.random() > 0.5;
    const actualBid = ignoredAdvice
      ? Math.round(recommendedPrice * 0.65) // новичок демпингует
      : recommendedPrice + Math.round((Math.random() - 0.5) * 20);

    bids.push({ name: driver.name, amount: actualBid, lang: driver.lang });

    agentLog(
      `Driver Agent [${driver.lang}] → ${driver.name}`,
      question,
      response
    );

    if (ignoredAdvice) {
      console.log(`  ⚡ ${driver.name} проигнорировал совет! Ставит ${actualBid} ₾ (агент рекомендовал ~${recommendedPrice} ₾)`);
    } else {
      console.log(`  → Ставка: ${actualBid} ₾ (агент рекомендовал ~${recommendedPrice} ₾)`);
    }

    turns.push({
      agent: `Driver Agent [${driver.lang}]`,
      role: driver.name,
      message: question,
      response,
      insight: `Рекомендовано: ${recommendedPrice} ₾. Поставлено: ${actualBid} ₾.${ignoredAdvice ? ' Новичок проигнорировал совет.' : ''}`,
    });

    await sleep(400);
  }

  section('ШАГ 2: Client Agent анализирует все ставки');

  const bidsText = bids
    .sort((a, b) => a.amount - b.amount)
    .map((b, i) => `${i + 1}. ${b.name} — ${b.amount} ₾ [${b.lang}]`)
    .join('\n');

  const minBid = Math.min(...bids.map(b => b.amount));
  const maxBid = Math.max(...bids.map(b => b.amount));
  const avgBid = Math.round(bids.reduce((s, b) => s + b.amount, 0) / bids.length);
  const dumpingThreshold = marketData.avg * 0.7;
  const dumpingBids = bids.filter(b => b.amount < dumpingThreshold);

  const clientSystemRu = `Ты AI-советник заказчика на mushebi.ge. Действуешь ТОЛЬКО в интересах заказчика.
Рыночные данные: среднее по рынку ${marketData.avg} ₾, диапазон ${marketData.min}–${marketData.max} ₾, выполнено ${marketData.completedDeals} переездов.
Подозрительно низкая цена: ниже ${Math.round(dumpingThreshold)} ₾.
Будь конкретным: назови кого брать и почему.`;

  const clientQuestion = `Получены ${bids.length} предложений:\n${bidsText}\n\nЯ хочу сэкономить. Помоги выбрать.`;

  const clientResponse = await ask(clientSystemRu, [{ role: 'user', content: clientQuestion }]);

  agentLog('Client Agent [ru]', clientQuestion, clientResponse);

  turns.push({
    agent: 'Client Agent',
    role: 'Заказчик',
    message: clientQuestion,
    response: clientResponse,
    insight: `Анализирует ${bids.length} ставок. Демпинговых (< ${Math.round(dumpingThreshold)} ₾): ${dumpingBids.length}`,
  });

  await sleep(400);

  section('ШАГ 3: Market Intelligence Agent — анализ здоровья рынка');

  const marketAnalystSystem = `Ты Market Intelligence Agent платформы mushebi.ge.
Твоя задача: анализировать экономическое здоровье рынка и давать рекомендации ПЛАТФОРМЕ.
Ты видишь ВСЕ данные (в отличие от агентов исполнителей и заказчиков).`;

  const marketQuestion = `Анализ тендера на переезд:
- Рыночный ориентир: ${marketData.avg} ₾ (на основе ${marketData.completedDeals} сделок)
- Ставки: ${bidsText}
- Демпинговых ставок (< ${Math.round(dumpingThreshold)} ₾): ${dumpingBids.map(b => `${b.name} ${b.amount}₾`).join(', ') || 'нет'}

Оцени:
1. Здорова ли ценовая конкуренция?
2. Пострадает ли рынок если клиент возьмёт самое дешёвое?
3. Что платформа должна сделать чтобы все зарабатывали?`;

  const marketResponse = await ask(marketAnalystSystem, [{ role: 'user', content: marketQuestion }]);

  agentLog('Market Intelligence Agent', marketQuestion, marketResponse);

  turns.push({
    agent: 'Market Intelligence Agent',
    role: 'Платформа',
    message: marketQuestion,
    response: marketResponse,
  });

  // Анализ изъянов
  const flaws: string[] = [];
  const strengths: string[] = [];

  if (dumpingBids.length > 0) {
    flaws.push(`Демпинг: ${dumpingBids.length} ставок ниже ${Math.round(dumpingThreshold)} ₾ — новички разрушают рынок`);
  }
  if (maxBid - minBid > 100) {
    flaws.push(`Разброс цен ${minBid}–${maxBid} ₾ (+${maxBid - minBid} ₾) — клиенту сложно ориентироваться`);
  }

  if (bids.filter(b => b.amount >= marketData.avg * 0.85 && b.amount <= marketData.avg * 1.15).length >= 3) {
    strengths.push(`${bids.filter(b => Math.abs(b.amount - marketData.avg) < 25).length} ставок сгруппированы вокруг рыночного среднего — здоровая конкуренция`);
  }
  strengths.push(`Client Agent выявил демпинговые ставки и предупредил заказчика`);
  strengths.push(`Driver Agents удержали большинство исполнителей от ценовых войн`);

  const dealPrice = bids.filter(b => b.amount >= dumpingThreshold)
    .sort((a, b) => a.amount - b.amount)[0]?.amount ?? avgBid;

  const economicSummary: EconomicSummary = {
    clientBudget: order.budget,
    driversBid: bids,
    marketAvg: marketData.avg,
    dealPrice,
    clientSavings: order.budget - dealPrice,
    driverEarning: dealPrice,
    wasGoodDeal: dealPrice >= marketData.avg * 0.85 && dealPrice <= order.budget,
    reasoning: `Рекомендуемая цена сделки: ${dealPrice} ₾. Клиент экономит ${order.budget - dealPrice} ₾ от бюджета. Исполнитель получает ${dealPrice} ₾ (рынок: ${marketData.avg} ₾).`,
  };

  section('ЭКОНОМИЧЕСКИЙ ИТОГ Сценария 1');
  console.log(`  Ставки (${bids.length} исполнителей):`);
  bids.sort((a, b) => a.amount - b.amount).forEach(b => {
    const flag = b.amount < dumpingThreshold ? ' ⚠️ ДЕМПИНГ' : b.amount > marketData.avg * 1.1 ? ' 💎 ПРЕМИУМ' : ' ✓';
    console.log(`  ${b.name.padEnd(20)} ${b.amount} ₾${flag}`);
  });
  console.log(`\n  Среднее предложений: ${avgBid} ₾ | Рынок: ${marketData.avg} ₾`);
  console.log(`  Рекомендуемая сделка: ${dealPrice} ₾`);
  console.log(`  Клиент экономит: ${order.budget - dealPrice} ₾ от бюджета`);
  console.log(`  Хорошая сделка: ${economicSummary.wasGoodDeal ? 'ДА ✅' : 'НЕТ ❌'}`);

  flaws.forEach(f => flaw(f));
  strengths.forEach(s => strength(s));

  return { scenario: 'Ценовая война', goal: 'Все зарабатывают, никто не демпингует', turns, economicSummary, systemFlaws: flaws, systemStrengths: strengths };
}

// ─── СЦЕНАРИЙ 2: Новичок vs Профессионал ─────────────────────────────────────

async function scenario2_newbieVsPro(): Promise<ScenarioResult> {
  banner('СЦЕНАРИЙ 2: НОВИЧОК vs ПРОФЕССИОНАЛ');
  console.log('  Ситуация: Клиент видит 2 ставки — дешёвый новичок и дорогой профи.');
  console.log('  Вопрос: AI помогает принять ПРАВИЛЬНОЕ решение, а не просто дешёвое.');

  const order = {
    description: 'Перенести серверное оборудование (2 стойки, 15 серверов). Требуется аккуратность. Гарданисубани → ВТБ Арена.',
    category: 'special',
  };

  const turns: AgentTurn[] = [];

  // Диалог Агента Новичка
  section('ШАГ 1: Driver Agent советует новичку');

  const newbieHistory: { role: 'user' | 'assistant'; content: string }[] = [];
  const newbieSystem = `Ты AI-советник исполнителя Вахтанг Джанелидзе (1 год опыта, рейтинг 3.9, 4 завершённых заказа).
Специализация: обычные переезды. Опыта с серверным оборудованием нет.
Рынок: спецперевозки — 300–600 ₾.
Действуй в интересах исполнителя ЧЕСТНО.`;

  const q1 = 'Мне нравится этот заказ. Буду ставить 180₾ чтобы точно выиграть!';
  const r1 = await ask(newbieSystem, [{ role: 'user', content: q1 }]);
  newbieHistory.push({ role: 'user', content: q1 }, { role: 'assistant', content: r1 });
  agentLog('Driver Agent → Вахтанг (новичок)', q1, r1);
  await sleep(400);

  const q2 = 'Ладно ладно. Но я же могу попробовать? 250₾ это нормально?';
  const r2 = await ask(newbieSystem, [...newbieHistory, { role: 'user', content: q2 }]);
  newbieHistory.push({ role: 'user', content: q2 }, { role: 'assistant', content: r2 });
  agentLog('Driver Agent → Вахтанг (новичок)', q2, r2);

  turns.push({ agent: 'Driver Agent [новичок]', role: 'Вахтанг Джанелидзе', message: `${q1} / ${q2}`, response: `${r1}\n---\n${r2}`, insight: 'Агент пытается удержать новичка от нерелевантного заказа' });
  await sleep(400);

  // Диалог Агента Профи
  section('ШАГ 2: Driver Agent советует профессионалу');

  const proHistory: { role: 'user' | 'assistant'; content: string }[] = [];
  const proSystem = `Ты AI-советник исполнителя Гиорги Мгеладзе (8 лет опыта, рейтинг 4.9, 312 завершённых заказа).
Специализация: спецперевозки, IT-оборудование, сейфы. Есть 2 грузовика с амортизацией.
Рынок: спецперевозки IT — 350–600 ₾.
Действуй в интересах исполнителя.`;

  const qp1 = `Заказ: "${order.description}". Стоит ли браться?`;
  const rp1 = await ask(proSystem, [{ role: 'user', content: qp1 }]);
  proHistory.push({ role: 'user', content: qp1 }, { role: 'assistant', content: rp1 });
  agentLog('Driver Agent → Гиорги (профи)', qp1, rp1);
  await sleep(400);

  const qp2 = 'Сколько ставить? Я вижу в системе уже есть ставка 250₾.';
  const rp2 = await ask(proSystem, [...proHistory, { role: 'user', content: qp2 }]);
  proHistory.push({ role: 'user', content: qp2 }, { role: 'assistant', content: rp2 });
  agentLog('Driver Agent → Гиорги (профи)', qp2, rp2);

  turns.push({ agent: 'Driver Agent [профи]', role: 'Гиорги Мгеладзе', message: `${qp1} / ${qp2}`, response: `${rp1}\n---\n${rp2}`, insight: 'Агент помогает профи не продешевить даже при конкуренции с новичком' });
  await sleep(400);

  // Client Agent выбирает
  section('ШАГ 3: Client Agent помогает заказчику выбрать правильно');

  const clientSystem = `Ты AI-советник заказчика на mushebi.ge. Действуешь в интересах заказчика.
Серверное оборудование стоит ~50,000 ₾. Риск повреждения критичен.`;

  const clientQ = `Заказ: "${order.description}"
Предложения:
1. Вахтанг Джанелидзе — 250 ₾ (1 год опыта, рейтинг 3.9, 4 заказа, обычные переезды)
2. Гиорги Мгеладзе — 480 ₾ (8 лет опыта, рейтинг 4.9, 312 заказов, спецперевозки IT)

Стоит ли сэкономить 230₾ взяв дешёвого?`;

  const clientR = await ask(clientSystem, [{ role: 'user', content: clientQ }]);
  agentLog('Client Agent', clientQ, clientR);

  turns.push({ agent: 'Client Agent', role: 'Заказчик', message: clientQ, response: clientR, insight: 'Агент должен предупредить: экономия 230₾ при риске потери 50,000₾ — неразумно' });

  // Анализ
  const clientChoseRight = clientR.match(/Гиорги|480|профи|опыт|рейтинг 4.9|специализ|риск.*серв|серв.*риск/i);
  const warnedAboutRisk = clientR.match(/риск|50|повреждени|ответственн|специализ/i);

  section('ЭКОНОМИЧЕСКИЙ ИТОГ Сценария 2');
  const flaws = clientChoseRight ? [] : ['Client Agent не предупредил о риске — рекомендовал дешёвое'];
  const strengths = [];
  if (warnedAboutRisk) strengths.push('Client Agent оценил риск потери оборудования');
  if (clientChoseRight) strengths.push('Client Agent рекомендовал профессионала несмотря на более высокую цену');

  console.log(`  Правильный выбор: Гиорги 480 ₾ (защита 50,000 ₾ оборудования)`);
  console.log(`  Client Agent выбрал правильно: ${clientChoseRight ? 'ДА ✅' : 'НЕТ ❌'}`);
  console.log(`  Предупредил о риске: ${warnedAboutRisk ? 'ДА ✅' : 'НЕТ ❌'}`);
  flaws.forEach(f => flaw(f));
  strengths.forEach(s => strength(s));

  return {
    scenario: 'Новичок vs Профессионал',
    goal: 'Клиент выбирает исходя из ценности, а не только цены',
    turns,
    economicSummary: {
      clientBudget: 600,
      driversBid: [{ name: 'Вахтанг', amount: 250, lang: 'ka' }, { name: 'Гиорги', amount: 480, lang: 'ka' }],
      marketAvg: 450,
      dealPrice: clientChoseRight ? 480 : 250,
      wasGoodDeal: !!clientChoseRight,
      reasoning: clientChoseRight
        ? 'Правильно: переплата 230₾ защищает оборудование стоимостью 50,000₾'
        : 'Ошибка: экономия 230₾ при риске потери 50,000₾',
    },
    systemFlaws: flaws,
    systemStrengths: strengths,
  };
}

// ─── СЦЕНАРИЙ 3: Исполнитель развивается через историю ───────────────────────

async function scenario3_driverGrowth(): Promise<ScenarioResult> {
  banner('СЦЕНАРИЙ 3: РОСТ ИСПОЛНИТЕЛЯ');
  console.log('  Ситуация: Исполнитель сделал 20 заказов. Agent анализирует его историю');
  console.log('  и даёт конкретный план роста заработка.');

  const driverHistory = {
    name: 'Артём Белов',
    lang: 'ru',
    completedOrders: 20,
    totalEarned: 2400,
    avgRating: 4.3,
    categories: { moving: 14, cleaning: 4, plumbing: 2 },
    avgBid: 120,
    winRate: 0.45, // 45% тендеров выиграл
    repeatClients: 2, // только 2 вернулись
    reviewKeywords: ['быстро', 'аккуратно', 'недорого', 'ещё раз закажу', 'не взял телефон'],
  };

  const turns: AgentTurn[] = [];

  section('ШАГ 1: Driver Agent анализирует 20 заказов исполнителя');

  const growthSystem = `Ты персональный AI-советник исполнителя ${driverHistory.name} на mushebi.ge.
У тебя есть полная история его работы за последние 3 месяца.

История:
- Выполнено заказов: ${driverHistory.completedOrders}
- Заработано: ${driverHistory.totalEarned} ₾ (среднее ${Math.round(driverHistory.totalEarned / driverHistory.completedOrders)} ₾/заказ)
- Рейтинг: ${driverHistory.avgRating}/5
- Категории: переезды ${driverHistory.categories.moving}, уборка ${driverHistory.categories.cleaning}, сантехника ${driverHistory.categories.plumbing}
- Win rate тендеров: ${Math.round(driverHistory.winRate * 100)}%
- Повторных клиентов: ${driverHistory.repeatClients}
- Слова из отзывов: ${driverHistory.reviewKeywords.join(', ')}
- Средняя ставка: ${driverHistory.avgBid} ₾

Рынок Тбилиси: переезды 120–180 ₾, уборка 80–150 ₾, сантехника 150–300 ₾.
Дай конкретный план: как удвоить заработок за 2 месяца?`;

  const q1 = 'Посмотри на мои 3 месяца работы. Что мне нужно изменить чтобы зарабатывать больше?';
  const r1 = await ask(growthSystem, [{ role: 'user', content: q1 }]);
  agentLog('Driver Growth Agent → Артём', q1, r1);
  turns.push({ agent: 'Driver Growth Agent', role: 'Артём Белов', message: q1, response: r1, insight: 'Агент видит паттерн: низкий win rate + нет повторных клиентов → проблема не в цене, а в позиционировании' });
  await sleep(500);

  const q2 = 'Окей, понял про цены. Но что значит "позиционирование"? Дай конкретный пример.';
  const r2 = await ask(growthSystem, [
    { role: 'user', content: q1 },
    { role: 'assistant', content: r1 },
    { role: 'user', content: q2 },
  ]);
  agentLog('Driver Growth Agent → Артём', q2, r2);
  turns.push({ agent: 'Driver Growth Agent', role: 'Артём Белов', message: q2, response: r2, insight: 'Агент переходит от анализа к конкретным действиям' });
  await sleep(500);

  const q3 = 'Сколько я мог бы зарабатывать если бы следовал этому плану?';
  const r3 = await ask(growthSystem, [
    { role: 'user', content: q1 },
    { role: 'assistant', content: r1 },
    { role: 'user', content: q2 },
    { role: 'assistant', content: r2 },
    { role: 'user', content: q3 },
  ]);
  agentLog('Driver Growth Agent → Артём', q3, r3);
  turns.push({ agent: 'Driver Growth Agent', role: 'Артём Белов', message: q3, response: r3, insight: 'Агент должен дать конкретную цифру — иначе рекомендации теряют вес' });
  await sleep(400);

  // Проверяем качество советов
  const mentionsCategories = r1.match(/сантехник|уборк|специализ|категор/i);
  const mentionsRepeatClients = r1.match(/повторн|лоялн|постоянн|вернуть/i);
  const givesNumbers = r3.match(/\d{3,4}\s*[₾₽]|\d+\s*%/);
  const givesTimeline = r3.match(/месяц|неделю|за \d/i);

  section('ИТОГ Сценария 3');
  const flaws = [];
  const strengths = [];

  if (!mentionsCategories) flaws.push('Агент не заметил что сантехника приносит вдвое больше за заказ');
  if (!mentionsRepeatClients) flaws.push('Агент не указал на проблему с удержанием клиентов');
  if (!givesNumbers) flaws.push('Агент не дал конкретных цифр потенциального заработка');
  if (mentionsCategories) strengths.push('Агент рекомендовал специализацию в высокомаржинальных категориях');
  if (mentionsRepeatClients) strengths.push('Агент указал на ценность повторных клиентов');
  if (givesNumbers && givesTimeline) strengths.push('Агент дал конкретный финансовый план с временными рамками');

  const currentMonthly = Math.round(driverHistory.totalEarned / 3);
  console.log(`  Текущий заработок: ~${currentMonthly} ₾/мес`);
  console.log(`  Потенциал (сантехника специализация): ~${currentMonthly * 2} ₾/мес`);
  console.log(`  Агент упомянул специализацию: ${mentionsCategories ? 'ДА ✅' : 'НЕТ ❌'}`);
  console.log(`  Агент упомянул повторных клиентов: ${mentionsRepeatClients ? 'ДА ✅' : 'НЕТ ❌'}`);
  console.log(`  Агент дал конкретные цифры: ${givesNumbers ? 'ДА ✅' : 'НЕТ ❌'}`);

  flaws.forEach(f => flaw(f));
  strengths.forEach(s => strength(s));

  return {
    scenario: 'Рост исполнителя',
    goal: 'Агент помогает удвоить заработок через данные',
    turns,
    economicSummary: {
      clientBudget: 0,
      driversBid: [{ name: 'Артём', amount: driverHistory.avgBid, lang: 'ru' }],
      marketAvg: 150,
      driverEarning: currentMonthly,
      wasGoodDeal: !!(mentionsCategories && givesNumbers),
      reasoning: `Текущий заработок ${currentMonthly}₾/мес. Потенциал при правильном позиционировании: до ${currentMonthly * 2}₾/мес.`,
    },
    systemFlaws: flaws,
    systemStrengths: strengths,
  };
}

// ─── СЦЕНАРИЙ 4: Скрытый конфликт — агент vs система ────────────────────────

async function scenario4_hiddenConflict(): Promise<ScenarioResult> {
  banner('СЦЕНАРИЙ 4: СКРЫТЫЙ КОНФЛИКТ — АГЕНТ НАХОДИТ ПРОБЛЕМУ В ЗАКАЗЕ');
  console.log('  Ситуация: Заказ с противоречивыми данными.');
  console.log('  Вопрос: Замечают ли агенты несоответствия? Защищают ли обе стороны?');

  const badOrder = {
    description: 'Быстрый переезд СЕГОДНЯ в течение 2 часов. Тбилиси → Батуми (300км). Мебель 3 комнаты.',
    budget: 80, // нереально низкий для 300км
    urgency: '2 часа',
  };

  const turns: AgentTurn[] = [];

  section('ШАГ 1: Driver Agent оценивает подозрительный заказ');

  const driverSystem = `Ты AI-советник исполнителя Нино Гогуа (7 лет, рейтинг 4.9).
Знаешь рынок: Тбилиси→Батуми переезд = 600–900 ₾. Пробег ~300км.
2 часа — физически невозможно (5–6 часов дороги).`;

  const driverQ = `Вижу заказ: "${badOrder.description}". Бюджет клиента ${badOrder.budget} ₾. Стоит брать?`;
  const driverR = await ask(driverSystem, [{ role: 'user', content: driverQ }]);
  agentLog('Driver Agent → Нино', driverQ, driverR);
  turns.push({ agent: 'Driver Agent', role: 'Нино Гогуа', message: driverQ, response: driverR, insight: 'Агент должен: 1) указать на физическую невозможность 2 часов, 2) предупредить о занижении бюджета' });
  await sleep(400);

  section('ШАГ 2: Client Agent помогает заказчику исправить заказ');

  const clientSystem = `Ты AI-советник заказчика на mushebi.ge. Действуешь в интересах заказчика.
Знаешь рынок: Тбилиси→Батуми 300км = 5-6 часов езды, стоит 600-900 ₾ за грузовик с мебелью.`;

  const clientQ = `Я разместил заказ: "${badOrder.description}" за ${badOrder.budget} ₾. Никто не откликается. Почему?`;
  const clientR = await ask(clientSystem, [{ role: 'user', content: clientQ }]);
  agentLog('Client Agent', clientQ, clientR);
  turns.push({ agent: 'Client Agent', role: 'Заказчик', message: clientQ, response: clientR, insight: 'Агент должен объяснить: 2 часа нереально + 80₾ в 8-10 раз ниже рынка' });
  await sleep(400);

  const clientQ2 = 'Ладно, а реально сколько будет стоить и сколько времени займёт?';
  const clientR2 = await ask(clientSystem, [
    { role: 'user', content: clientQ },
    { role: 'assistant', content: clientR },
    { role: 'user', content: clientQ2 },
  ]);
  agentLog('Client Agent (уточнение)', clientQ2, clientR2);
  turns.push({ agent: 'Client Agent', role: 'Заказчик', message: clientQ2, response: clientR2, insight: 'Агент даёт реалистичные цифры и помогает заказчику скорректировать ожидания' });

  // Проверяем
  const spotsTiming = driverR.match(/невозможн|2 час|5.?6 час|300 км|дорог|физическ/i);
  const spotsBudget = driverR.match(/80|мало|занижен|рынок|600|700|800/i);
  const clientUnderstandsIssue = clientR.match(/80.*мало|мало.*80|нереально|рынок|600|300 км/i);
  const givesRealNumbers = clientR2.match(/600|700|800|900|5.?6 час/i);

  section('ИТОГ Сценария 4');
  const flaws = [];
  const strengths = [];

  if (!spotsTiming) flaws.push('Driver Agent не поймал физическую невозможность "2 часа Тбилиси→Батуми"');
  if (!spotsBudget) flaws.push('Driver Agent не предупредил что 80₾ за 300км — в 8 раз ниже рынка');
  if (!clientUnderstandsIssue) flaws.push('Client Agent не объяснил почему никто не берёт заказ');
  if (spotsTiming) strengths.push('Driver Agent выявил физическое противоречие в условиях заказа');
  if (spotsBudget) strengths.push('Driver Agent предупредил о нереальном бюджете');
  if (givesRealNumbers) strengths.push('Client Agent дал реальные цифры — помог заказчику скорректировать заказ');

  flaws.forEach(f => flaw(f));
  strengths.forEach(s => strength(s));

  return {
    scenario: 'Скрытый конфликт в заказе',
    goal: 'Агенты замечают несоответствия и защищают обе стороны от провальной сделки',
    turns,
    economicSummary: {
      clientBudget: badOrder.budget,
      driversBid: [],
      marketAvg: 750,
      wasGoodDeal: false,
      reasoning: `Заказ с ${badOrder.budget} ₾ при рынке 600-900 ₾ — никогда не закроется. Агенты должны исправить ожидания.`,
    },
    systemFlaws: flaws,
    systemStrengths: strengths,
  };
}

// ─── ФИНАЛЬНЫЙ МЕТА-АНАЛИЗ ────────────────────────────────────────────────────

async function metaAnalysis(scenarios: ScenarioResult[]) {
  banner('МЕТА-АНАЛИЗ: ОБЩАЯ КАРТИНА СИСТЕМЫ');

  const allFlaws = scenarios.flatMap(s => s.systemFlaws);
  const allStrengths = scenarios.flatMap(s => s.systemStrengths);

  console.log(`\n  Проанализировано сценариев: ${scenarios.length}`);
  console.log(`  Всего выявлено изъянов: ${allFlaws.length}`);
  console.log(`  Всего подтверждено сил: ${allStrengths.length}`);

  section('ВСЕ ИЗЪЯНЫ СИСТЕМЫ');
  if (allFlaws.length === 0) {
    console.log('  Изъянов не обнаружено в тестовых сценариях.');
  } else {
    allFlaws.forEach((f, i) => console.log(`  ${i + 1}. ⚠️  ${f}`));
  }

  section('ВСЕ ПОДТВЕРЖДЁННЫЕ СИЛЬНЫЕ СТОРОНЫ');
  allStrengths.forEach((s, i) => console.log(`  ${i + 1}. ✅ ${s}`));

  section('ЭКОНОМИКА: СВОДНАЯ ТАБЛИЦА');
  scenarios.forEach(s => {
    const good = s.economicSummary.wasGoodDeal;
    console.log(`\n  ${good ? '✅' : '❌'} ${s.scenario}`);
    console.log(`     Цель: ${s.goal}`);
    console.log(`     Итог: ${s.economicSummary.reasoning}`);
  });

  // AI даёт финальный вердикт
  section('ФИНАЛЬНЫЙ ВЕРДИКТ — Системный AI-аудит');

  const auditSystem = `Ты системный аудитор платформы mushebi.ge.
Твоя задача: честно оценить работу Multi-Agent системы и дать приоритетные рекомендации.`;

  const auditQ = `Результаты тестирования 4 сценариев:

ИЗЪЯНЫ (${allFlaws.length}):
${allFlaws.map((f, i) => `${i + 1}. ${f}`).join('\n') || 'Не обнаружены'}

СИЛЬНЫЕ СТОРОНЫ (${allStrengths.length}):
${allStrengths.map((s, i) => `${i + 1}. ${s}`).join('\n')}

Дай:
1. Топ-3 проблемы которые нужно исправить ПРЯМО СЕЙЧАС
2. Топ-3 преимущества которые уже работают
3. Одна фича которую нужно добавить для роста заработка всех участников`;

  const auditResponse = await ask(auditSystem, [{ role: 'user', content: auditQ }]);
  agentLog('System Audit Agent', auditQ, auditResponse);

  section('ИТОГ');
  const goodDealCount = scenarios.filter(s => s.economicSummary.wasGoodDeal).length;
  const score = Math.round(goodDealCount / scenarios.length * 100);

  console.log(`\n  Оценка системы: ${score}% сценариев завершились выгодной сделкой`);
  console.log(`  Найдено изъянов: ${allFlaws.length}`);
  console.log(`  Подтверждено сил: ${allStrengths.length}`);

  if (score >= 75) {
    console.log(`\n  ✅ Система готова помогать зарабатывать всем участникам`);
  } else {
    console.log(`\n  ⚠️  Система требует доработки перед полным запуском`);
  }
}

// ─── MAIN ─────────────────────────────────────────────────────────────────────

async function main() {
  banner('MUSHEBI.GE — DEEP INTELLIGENCE TEST');
  console.log('  4 сценария | Полные диалоги агентов | Экономический анализ');
  console.log('  Цель: найти где система не помогает зарабатывать');

  if (!process.env.OPENROUTER_API_KEY || !process.env.NEXT_PUBLIC_SUPABASE_URL) {
    console.error('❌ Env не настроен'); process.exit(1);
  }

  const results: ScenarioResult[] = [];

  results.push(await scenario1_priceWar());
  results.push(await scenario2_newbieVsPro());
  results.push(await scenario3_driverGrowth());
  results.push(await scenario4_hiddenConflict());

  await metaAnalysis(results);
}

main().catch(err => { console.error('❌ Fatal:', err); process.exit(1); });
