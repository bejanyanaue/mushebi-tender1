/**
 * MUSHEBI.GE — ГОДОВАЯ СИМУЛЯЦИЯ
 *
 * 12 месяцев работы платформы. Разные модели для разных ролей.
 * После каждого квартала — Platform Agent анализирует и улучшает систему.
 *
 * Модели:
 *   gemini-2.5-flash  — Driver/Client Advisor, переводы (дёшево, быстро)
 *   deepseek/deepseek-r1 — Platform Agent, Market Intelligence (думает глубже)
 *   meta-llama/llama-3.3-70b-instruct — Growth Agent (дёшево, достаточно)
 */

import { createClient } from '@supabase/supabase-js';
import OpenAI from 'openai';
import * as dotenv from 'dotenv';
import { fileURLToPath } from 'url';
import * as path from 'path';

const __filename = fileURLToPath(import.meta.url);
const __dirname  = path.dirname(__filename);
dotenv.config({ path: path.resolve(__dirname, '../.env.local') });

const sb = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL!,
  process.env.SUPABASE_SERVICE_ROLE_KEY!
);

// ─── Клиенты для разных моделей ───────────────────────────────────────────────

function client() {
  return new OpenAI({
    baseURL: 'https://openrouter.ai/api/v1',
    apiKey:  process.env.OPENROUTER_API_KEY!,
    defaultHeaders: { 'HTTP-Referer': 'https://mushebi.ge', 'X-Title': 'mushebi-year-sim' },
  });
}

const MODELS = {
  fast:      'google/gemini-2.5-flash',              // советники, переводы
  reasoning: 'deepseek/deepseek-r1',                 // Platform Agent, Market Intelligence
  cheap:     'meta-llama/llama-3.3-70b-instruct',    // Growth Agent (много вызовов)
};

async function ask(model: string, system: string, user: string, maxTokens = 500): Promise<string> {
  try {
    const res = await client().chat.completions.create({
      model,
      temperature: 0.35,
      max_tokens: maxTokens,
      messages: [
        { role: 'system', content: system },
        { role: 'user',   content: user },
      ],
    });
    return res.choices[0]?.message?.content?.trim() ?? '';
  } catch (e: unknown) {
    const msg = e instanceof Error ? e.message : String(e);
    // fallback на gemini если модель недоступна
    if (model !== MODELS.fast) {
      console.log(`    ⚠️  ${model} недоступна, fallback → gemini-2.5-flash`);
      return ask(MODELS.fast, system, user, maxTokens);
    }
    return `[ошибка: ${msg.slice(0, 80)}]`;
  }
}

function sleep(ms: number) { return new Promise(r => setTimeout(r, ms)); }

// ─── Типы ─────────────────────────────────────────────────────────────────────

interface Driver {
  id: string;
  name: string;
  lang: 'ka' | 'ru' | 'en';
  exp: number;
  rating: number;
  orders: number;
  earned: number;
  joinedMonth: number;
  speciality: string;
}

interface Order {
  id: string;
  month: number;
  category: string;
  description: string;
  clientLang: 'ka' | 'ru' | 'en';
  budget: number;
}

interface MonthStats {
  month: number;
  label: string;
  orders: number;
  deals: number;
  avgPrice: number;
  activeDrivers: number;
  newDrivers: number;
  dumpingPct: number;
  avgRating: number;
  qaTotal: number;
  convRate: number;
  topIssue: string;
}

interface PlatformImprovement {
  quarter: number;
  issue: string;
  fix: string;
  model: string;
  appliedTo: string;
}

// ─── Данные ───────────────────────────────────────────────────────────────────

const MONTH_LABELS = [
  '', 'Январь', 'Февраль', 'Март', 'Апрель', 'Май', 'Июнь',
  'Июль', 'Август', 'Сентябрь', 'Октябрь', 'Ноябрь', 'Декабрь',
];

const CATEGORIES = ['moving', 'plumbing', 'cleaning', 'electrical', 'assembly'];

const ORDER_TEMPLATES: Record<string, { ru: string; ka: string; en: string; basePrice: number }> = {
  moving:     { ru: 'Переезд квартиры', ka: 'ბინის გადასახლება', en: 'Apartment move',    basePrice: 150 },
  plumbing:   { ru: 'Сантехника',       ka: 'სანტექნიკა',       en: 'Plumbing repair',   basePrice: 120 },
  cleaning:   { ru: 'Уборка квартиры',  ka: 'ბინის დალაგება',   en: 'Apartment cleaning', basePrice: 80  },
  electrical: { ru: 'Электрика',        ka: 'ელექტრიკა',        en: 'Electrical work',   basePrice: 140 },
  assembly:   { ru: 'Сборка мебели',    ka: 'ავეჯის აწყობა',    en: 'Furniture assembly', basePrice: 90  },
};

// Рост платформы по месяцам
const GROWTH_CURVE = [
  0,    // 0
  3,    // янв — старт, мало всего
  5,    // фев
  8,    // мар
  12,   // апр — первый рост
  18,   // май
  25,   // июн
  35,   // июл
  45,   // авг
  55,   // сен
  65,   // окт
  72,   // ноя
  80,   // дек
];

// ─── Генерация исполнителей ───────────────────────────────────────────────────

function generateDrivers(): Driver[] {
  const names = {
    ka: ['გიორგი ბერიძე', 'ნინო კვარაცხელია', 'ლუკა ჯანელიძე', 'მარიამ გოგუა', 'დავით მეგრელიძე',
         'ანა ჩიქოვანი', 'გიგა ხარაიშვილი', 'სოფო ბაქრაძე', 'ნიკა კაპანაძე', 'თამარ ლომიძე'],
    ru: ['Артём Белов', 'Иван Кузнецов', 'Марина Сидорова', 'Сергей Попов', 'Елена Новикова',
         'Дмитрий Волков', 'Ольга Соколова', 'Андрей Морозов', 'Татьяна Лебедева', 'Павел Козлов'],
    en: ['David Smith', 'Sarah Johnson', 'Michael Brown', 'Emma Wilson', 'James Davis',
         'Olivia Miller', 'William Taylor', 'Sophia Anderson', 'Benjamin Thomas', 'Isabella Jackson'],
  };
  const specs = ['moving', 'moving', 'plumbing', 'cleaning', 'electrical', 'assembly', 'general'];

  const drivers: Driver[] = [];
  let id = 1;

  for (const lang of ['ka', 'ru', 'en'] as const) {
    for (let i = 0; i < 10; i++) {
      drivers.push({
        id: `d${id++}`,
        name: names[lang][i],
        lang,
        exp: Math.floor(Math.random() * 8) + 1,
        rating: 3.5 + Math.random() * 1.5,
        orders: 0,
        earned: 0,
        joinedMonth: Math.ceil(Math.random() * 6), // первые 6 мес
        speciality: specs[Math.floor(Math.random() * specs.length)],
      });
    }
  }
  return drivers;
}

// ─── Симуляция одного месяца ──────────────────────────────────────────────────

async function simulateMonth(
  month: number,
  drivers: Driver[],
  improvements: PlatformImprovement[],
): Promise<MonthStats> {
  const label = MONTH_LABELS[month];
  const orderCount = GROWTH_CURVE[month];
  const activeDrivers = drivers.filter(d => d.joinedMonth <= month);

  console.log(`\n  📅 ${label} | ${orderCount} заказов | ${activeDrivers.length} исполнителей`);

  // Берём последнее улучшение промпта (если есть)
  const lastImprovement = improvements.length > 0 ? improvements[improvements.length - 1] : null;
  const improvedContext = lastImprovement
    ? `\n[Улучшение системы от Q${lastImprovement.quarter}]: ${lastImprovement.fix}`
    : '';

  const stats: MonthStats = {
    month, label,
    orders: orderCount,
    deals: 0,
    avgPrice: 0,
    activeDrivers: activeDrivers.length,
    newDrivers: drivers.filter(d => d.joinedMonth === month).length,
    dumpingPct: 0,
    avgRating: 0,
    qaTotal: 0,
    convRate: 0,
    topIssue: '',
  };

  const dealPrices: number[] = [];
  const allBids: number[] = [];

  // Симулируем каждый заказ
  for (let o = 0; o < Math.min(orderCount, 5); o++) { // максимум 5 детальных заказов
    const cat = CATEGORIES[Math.floor(Math.random() * CATEGORIES.length)];
    const tmpl = ORDER_TEMPLATES[cat];
    const clientLang = ['ka', 'ru', 'en'][Math.floor(Math.random() * 3)] as 'ka' | 'ru' | 'en';
    const desc = tmpl[clientLang];
    const budget = tmpl.basePrice + Math.round((Math.random() - 0.3) * 60);

    // Берём 3-5 случайных исполнителей
    const candidates = activeDrivers
      .sort(() => Math.random() - 0.5)
      .slice(0, Math.min(5, activeDrivers.length));

    if (candidates.length === 0) continue;

    // Driver Agent советует каждому (gemini-flash — дёшево)
    const bids: { driver: Driver; bid: number }[] = [];

    for (const driver of candidates.slice(0, 3)) { // максимум 3 для скорости
      const driverPrompt = {
        ka: `შენ ხარ AI-მრჩეველი ${driver.name}-ისთვის mushebi.ge-ზე.${improvedContext}
გამოცდილება: ${driver.exp}წ, შეფასება: ${driver.rating.toFixed(1)}/5.
ბაზრის საშუალო: ${tmpl.basePrice}₾. რა ფასი შევთავაზო "${desc}"-ზე? მხოლოდ ფასი.`,
        ru: `Ты советник ${driver.name} на mushebi.ge.${improvedContext}
Опыт: ${driver.exp}л, рейтинг: ${driver.rating.toFixed(1)}/5.
Рынок: ${tmpl.basePrice}₾. Какую цену поставить на "${desc}"? Только цифру.`,
        en: `You advise ${driver.name} on mushebi.ge.${improvedContext}
Experience: ${driver.exp}y, rating: ${driver.rating.toFixed(1)}/5.
Market avg: ${tmpl.basePrice}₾. What price to bid for "${desc}"? Just the number.`,
      };

      const advice = await ask(MODELS.fast, driverPrompt[driver.lang], 'Назови цену:', 80);
      const nums = advice.match(/\d{2,3}/g)?.map(Number).filter(n => n > 30 && n < 500) ?? [];
      let bid = nums.length ? nums[0] : tmpl.basePrice;

      // Новички с низким рейтингом иногда демпингуют
      if (driver.orders < 5 && Math.random() > 0.6) {
        bid = Math.round(bid * 0.72);
      }
      // Профи с высоким рейтингом держат цену
      if (driver.rating > 4.7 && driver.orders > 50) {
        bid = Math.round(bid * 1.08);
      }

      bids.push({ driver, bid });
      allBids.push(bid);
      await sleep(150);
    }

    if (bids.length === 0) continue;

    // Client Agent выбирает (gemini-flash)
    const dumpLine = Math.round(tmpl.basePrice * 0.78);
    const validBids = bids.filter(b => b.bid >= dumpLine);
    const winner = validBids.length > 0
      ? validBids.sort((a, b) => b.driver.rating - a.driver.rating)[0]
      : bids.sort((a, b) => b.driver.rating - a.driver.rating)[0];

    const dealPrice = winner.bid;
    dealPrices.push(dealPrice);
    stats.deals++;

    // Обновляем данные исполнителя
    winner.driver.orders++;
    winner.driver.earned += dealPrice;
    winner.driver.rating = Math.min(5, winner.driver.rating + (Math.random() * 0.1 - 0.02));

    process.stdout.write('.');
  }

  // Считаем статистику за месяц
  // Экстраполируем на все заказы месяца
  const sampleDeals = stats.deals;
  const sampleOrders = Math.min(orderCount, 5);
  stats.deals = sampleDeals > 0 ? Math.round(sampleDeals / sampleOrders * orderCount) : 0;
  stats.avgPrice = dealPrices.length ? Math.round(dealPrices.reduce((a, b) => a + b) / dealPrices.length) : 0;
  stats.convRate = orderCount > 0 ? Math.round(stats.deals / orderCount * 100) : 0;
  stats.dumpingPct = allBids.length > 0
    ? Math.round(allBids.filter(b => b < GROWTH_CURVE[month] > 5 ? 110 : 90).length / allBids.length * 100)
    : 0;
  stats.avgRating = activeDrivers.length > 0
    ? Math.round(activeDrivers.reduce((s, d) => s + d.rating, 0) / activeDrivers.length * 10) / 10
    : 0;
  stats.qaTotal = Math.round(orderCount * 2.5); // ~2.5 вопроса на заказ

  // Определяем главную проблему месяца
  if (stats.convRate < 50) stats.topIssue = 'Низкая конверсия';
  else if (stats.dumpingPct > 25) stats.topIssue = 'Много демпинга';
  else if (stats.avgRating < 4.2) stats.topIssue = 'Низкий рейтинг';
  else if (activeDrivers.length < 10) stats.topIssue = 'Мало исполнителей';
  else stats.topIssue = 'Норма';

  console.log(` → сделок: ${stats.deals}/${orderCount} (${stats.convRate}%), цена: ${stats.avgPrice}₾, рейтинг: ${stats.avgRating}`);

  return stats;
}

// ─── PLATFORM AGENT — квартальный анализ (DeepSeek R1) ───────────────────────

async function platformAgentAnalysis(
  quarter: number,
  monthStats: MonthStats[],
  allStats: MonthStats[],
): Promise<PlatformImprovement> {
  const qLabel = `Q${quarter} 2026`;
  const months = monthStats.map(m => m.label).join(', ');

  console.log(`\n  🧠 Platform Agent [DeepSeek R1] анализирует ${qLabel}...`);

  // Агрегируем данные квартала
  const avgConv   = Math.round(monthStats.reduce((s, m) => s + m.convRate, 0) / monthStats.length);
  const avgPrice  = Math.round(monthStats.reduce((s, m) => s + m.avgPrice, 0) / monthStats.length);
  const avgDump   = Math.round(monthStats.reduce((s, m) => s + m.dumpingPct, 0) / monthStats.length);
  const avgRating = (monthStats.reduce((s, m) => s + m.avgRating, 0) / monthStats.length).toFixed(1);
  const totalDeals = monthStats.reduce((s, m) => s + m.deals, 0);
  const totalOrders = monthStats.reduce((s, m) => s + m.orders, 0);
  const issues = monthStats.map(m => m.topIssue).filter(i => i !== 'Норма');

  // Сравниваем с предыдущим кварталом
  const prevMonths = allStats.filter(m => m.month <= (quarter - 1) * 3 && m.month > (quarter - 2) * 3);
  const prevConv = prevMonths.length
    ? Math.round(prevMonths.reduce((s, m) => s + m.convRate, 0) / prevMonths.length)
    : null;

  const trend = prevConv !== null
    ? `Конверсия: ${prevConv}% → ${avgConv}% (${avgConv >= prevConv ? '+' : ''}${avgConv - prevConv}%)`
    : 'Первый квартал — база';

  const systemPrompt = `Ты Platform Agent — AI-директор платформы mushebi.ge.
Ты видишь данные всей платформы и принимаешь решения об улучшении системы.
Твоя задача: найти главную проблему квартала и предложить КОНКРЕТНОЕ изменение промпта агента.
Будь конкретным — не общими словами, а точным текстом улучшения.`;

  const userMsg = `Квартал: ${qLabel} (${months})

ДАННЫЕ:
- Заказов: ${totalOrders}, сделок: ${totalDeals}
- Конверсия: ${avgConv}% | Тренд: ${trend}
- Средняя цена сделки: ${avgPrice}₾
- Демпинг: ${avgDump}% ставок ниже нормы
- Средний рейтинг исполнителей: ${avgRating}/5
- Проблемы месяцев: ${issues.length > 0 ? issues.join(', ') : 'нет критических'}

ВОПРОСЫ:
1. Что главная проблема этого квартала?
2. Какой агент (Driver/Client/Market/Growth) нужно улучшить?
3. Напиши КОНКРЕТНОЕ дополнение к промпту этого агента (1-2 предложения).
4. Что ожидаем в следующем квартале?`;

  const analysis = await ask(MODELS.reasoning, systemPrompt, userMsg, 600);

  console.log(`\n  ┌─ 🧠 Platform Agent [${MODELS.reasoning}]`);
  analysis.split('\n').filter(l => l.trim()).slice(0, 10).forEach(l =>
    console.log(`  │  ${l.slice(0, 85)}`)
  );
  console.log(`  └${'─'.repeat(60)}`);

  // Извлекаем улучшение
  const fixMatch = analysis.match(/промпт[у]?[:\s]+(.+?)(?:\n|$)/i) ??
                   analysis.match(/добав[ьи][:\s]+(.+?)(?:\n|$)/i) ??
                   analysis.match(/3\.[:\s]+(.+?)(?:\n|$)/i);
  const fix = fixMatch ? fixMatch[1].trim() : analysis.slice(0, 150);

  const issueMatch = analysis.match(/проблем[а]?[:\s]+(.+?)(?:\n|$)/i) ??
                     analysis.match(/1\.[:\s]+(.+?)(?:\n|$)/i);
  const issue = issueMatch ? issueMatch[1].trim() : issues[0] ?? 'Нет критических';

  return { quarter, issue, fix, model: MODELS.reasoning, appliedTo: 'Driver Agent' };
}

// ─── MARKET INTELLIGENCE — полугодовой анализ (DeepSeek R1) ──────────────────

async function marketIntelligence(halfYear: number, stats: MonthStats[], drivers: Driver[]) {
  const label = halfYear === 1 ? 'Первое полугодие' : 'Второе полугодие';
  console.log(`\n${'═'.repeat(62)}`);
  console.log(`  📊 MARKET INTELLIGENCE [DeepSeek R1] — ${label}`);
  console.log('═'.repeat(62));

  const totalDeals  = stats.reduce((s, m) => s + m.deals, 0);
  const totalOrders = stats.reduce((s, m) => s + m.orders, 0);
  const avgPrice    = Math.round(stats.reduce((s, m) => s + (m.avgPrice || 0), 0) / stats.filter(m => m.avgPrice > 0).length);
  const avgConv     = Math.round(stats.reduce((s, m) => s + m.convRate, 0) / stats.length);

  // Топ исполнителей
  const topDrivers = [...drivers]
    .filter(d => d.orders > 0)
    .sort((a, b) => b.earned - a.earned)
    .slice(0, 5);

  const systemPrompt = `Ты Market Intelligence Agent mushebi.ge.
Анализируй данные и давай инсайты которые помогут ВСЕМ участникам зарабатывать больше.
Используй данные для конкретных рекомендаций — не общих слов.`;

  const userMsg = `${label} платформы mushebi.ge:

ЭКОНОМИКА:
- Всего заказов: ${totalOrders}
- Закрытых сделок: ${totalDeals} (конверсия ${avgConv}%)
- Средняя цена сделки: ${avgPrice}₾
- Активных исполнителей: ${drivers.filter(d => d.joinedMonth <= (halfYear * 6)).length}

ТОП-5 ИСПОЛНИТЕЛЕЙ ПО ЗАРАБОТКУ:
${topDrivers.map((d, i) => `${i + 1}. ${d.name} [${d.lang}] — ${d.earned}₾ за ${d.orders} заказов, рейтинг ${d.rating.toFixed(1)}`).join('\n')}

Динамика по месяцам:
${stats.map(m => `${m.label}: ${m.orders} заказов, ${m.convRate}% конверсия, ${m.avgPrice}₾ ср.цена`).join('\n')}

Дай:
1. Главный инсайт периода
2. Почему топ-5 зарабатывают больше остальных?
3. Что нужно изменить чтобы средний исполнитель зарабатывал +30%?
4. Прогноз на следующие 6 месяцев`;

  const analysis = await ask(MODELS.reasoning, systemPrompt, userMsg, 700);

  console.log(`\n  ${analysis.split('\n').filter(l => l.trim()).slice(0, 15).join('\n  ')}`);
}

// ─── GROWTH AGENT — годовой анализ каждого исполнителя (Llama 70B) ───────────

async function growthAgentYearlyReview(drivers: Driver[]) {
  console.log(`\n${'═'.repeat(62)}`);
  console.log(`  🌱 GROWTH AGENT [Llama 3.3 70B] — Годовой обзор исполнителей`);
  console.log('═'.repeat(62));

  // Берём топ-3 и аутсайдеров для детального разбора
  const sorted = [...drivers].filter(d => d.orders > 0).sort((a, b) => b.earned - a.earned);
  const toReview = [...sorted.slice(0, 3), ...sorted.slice(-2)];

  for (const driver of toReview) {
    const isTop = sorted.indexOf(driver) < 3;
    const monthlyAvg = Math.round(driver.earned / 12);

    const prompts: Record<string, string> = {
      ka: `შენ ხარ Growth Agent mushebi.ge-ზე. ${driver.name}-ის წლიური მიმოხილვა.
${driver.exp} წ. გამოცდ., ${driver.rating.toFixed(1)}/5, ${driver.orders} შეკვეთა, ${driver.earned}₾ წელიწადში.
${isTop ? 'ტოპ შემსრულებელი.' : 'საჭიროებს გაუმჯობესებას.'}
3-4 წინ., ქართულად.`,
      ru: `Ты Growth Agent mushebi.ge. Годовой обзор ${driver.name}.
${driver.exp}л опыта, рейтинг ${driver.rating.toFixed(1)}/5, ${driver.orders} заказов, заработал ${driver.earned}₾.
Среднемесячно: ${monthlyAvg}₾. ${isTop ? 'Топ исполнитель.' : 'Нужен рост.'}
3-4 предложения на русском.`,
      en: `You are Growth Agent on mushebi.ge. Yearly review for ${driver.name}.
${driver.exp}y experience, rating ${driver.rating.toFixed(1)}/5, ${driver.orders} orders, earned ${driver.earned}₾.
Monthly avg: ${monthlyAvg}₾. ${isTop ? 'Top performer.' : 'Needs improvement.'}
3-4 sentences in English.`,
    };

    const review = await ask(
      MODELS.cheap,
      prompts[driver.lang],
      isTop ? 'Как использовать успех для роста?' : 'Что изменить чтобы зарабатывать больше?',
      250
    );

    const flag: Record<string, string> = { ka: '🇬🇪', ru: '🇷🇺', en: '🇬🇧' };
    console.log(`\n  ${isTop ? '🏆' : '📈'} ${flag[driver.lang]} ${driver.name}`);
    console.log(`     ${driver.orders} заказов | ${driver.earned}₾ | рейтинг ${driver.rating.toFixed(1)}`);
    review.split('\n').filter(l => l.trim()).slice(0, 4).forEach(l =>
      console.log(`     ${l.slice(0, 80)}`)
    );

    await sleep(200);
  }
}

// ─── ФИНАЛЬНЫЙ ОТЧЁТ ─────────────────────────────────────────────────────────

function printYearReport(allStats: MonthStats[], improvements: PlatformImprovement[], drivers: Driver[]) {
  console.log(`\n${'═'.repeat(62)}`);
  console.log('  ГОДОВОЙ ОТЧЁТ — 2026');
  console.log('═'.repeat(62));

  // Динамика по кварталам
  console.log('\n  📈 ДИНАМИКА ПО КВАРТАЛАМ:');
  console.log(`  ${'Квартал'.padEnd(12)} ${'Заказов'.padEnd(10)} ${'Сделок'.padEnd(10)} ${'Конв.'.padEnd(8)} ${'Цена'.padEnd(8)} ${'Рейтинг'}`);
  console.log(`  ${'─'.repeat(58)}`);

  for (let q = 1; q <= 4; q++) {
    const qStats = allStats.filter(m => m.month >= (q-1)*3+1 && m.month <= q*3);
    if (qStats.length === 0) continue;
    const orders  = qStats.reduce((s, m) => s + m.orders, 0);
    const deals   = qStats.reduce((s, m) => s + m.deals, 0);
    const conv    = Math.round(deals / Math.max(orders, 1) * 100);
    const price   = Math.round(qStats.filter(m => m.avgPrice > 0).reduce((s, m) => s + m.avgPrice, 0) / Math.max(qStats.filter(m => m.avgPrice > 0).length, 1));
    const rating  = (qStats.reduce((s, m) => s + m.avgRating, 0) / qStats.length).toFixed(1);
    console.log(`  Q${q}          ${String(orders).padEnd(10)} ${String(deals).padEnd(10)} ${(conv + '%').padEnd(8)} ${(price + '₾').padEnd(8)} ${rating}/5`);
  }

  // Улучшения платформы
  console.log('\n  🔧 УЛУЧШЕНИЯ PLATFORM AGENT:');
  improvements.forEach(imp => {
    console.log(`\n  Q${imp.quarter}: ${imp.issue}`);
    console.log(`     Фикс: "${imp.fix.slice(0, 100)}"`);
    console.log(`     Модель: ${imp.model}`);
  });

  // Экономика
  const totalEarned = drivers.reduce((s, d) => s + d.earned, 0);
  const totalOrders = allStats.reduce((s, m) => s + m.orders, 0);
  const totalDeals  = allStats.reduce((s, m) => s + m.deals, 0);
  const topDriver   = [...drivers].sort((a, b) => b.earned - a.earned)[0];
  const avgMonthly  = Math.round(totalEarned / Math.max(drivers.filter(d => d.orders > 0).length, 1) / 12);

  console.log('\n  💰 ЭКОНОМИКА ГОДА:');
  console.log(`  Всего заказов:           ${totalOrders}`);
  console.log(`  Закрытых сделок:         ${totalDeals} (${Math.round(totalDeals/Math.max(totalOrders,1)*100)}%)`);
  console.log(`  Выплачено исполнителям:  ${totalEarned}₾`);
  console.log(`  Ср. заработок/мес:       ${avgMonthly}₾`);
  console.log(`  Лучший исполнитель:      ${topDriver?.name} (${topDriver?.earned}₾)`);

  // Финальный диагноз
  const lastConv = allStats[allStats.length - 1]?.convRate ?? 0;
  const firstConv = allStats[0]?.convRate ?? 0;
  console.log('\n  🎯 ИТОГ:');
  console.log(`  Конверсия: ${firstConv}% → ${lastConv}% за год`);
  console.log(`  Исполнителей: ${drivers.filter(d => d.joinedMonth <= 6).length} → ${drivers.length}`);
  console.log(`  Platform Agent сделал ${improvements.length} улучшений промптов`);

  if (lastConv >= 65) {
    console.log('\n  ✅ Система работает — платформа помогает зарабатывать всем');
  } else {
    console.log('\n  ⚠️  Есть над чем работать — продолжаем улучшения');
  }

  console.log(`\n${'═'.repeat(62)}`);
}

// ─── MAIN ─────────────────────────────────────────────────────────────────────

async function main() {
  console.log(`\n${'═'.repeat(62)}`);
  console.log('  MUSHEBI.GE — ГОДОВАЯ СИМУЛЯЦИЯ 2026');
  console.log('  12 месяцев | 30 исполнителей | 3 модели AI');
  console.log(`${'═'.repeat(62)}`);
  console.log(`\n  Модели:`);
  console.log(`  • Driver/Client Advisor: ${MODELS.fast}`);
  console.log(`  • Platform Agent:        ${MODELS.reasoning}`);
  console.log(`  • Growth Agent:          ${MODELS.cheap}`);

  if (!process.env.OPENROUTER_API_KEY) {
    console.error('\n❌ OPENROUTER_API_KEY не задан'); process.exit(1);
  }

  const drivers = generateDrivers();
  const allStats: MonthStats[] = [];
  const improvements: PlatformImprovement[] = [];

  // ── 12 месяцев ──────────────────────────────────────────────────
  for (let month = 1; month <= 12; month++) {
    const stats = await simulateMonth(month, drivers, improvements);
    allStats.push(stats);

    // Квартальный анализ Platform Agent
    if (month % 3 === 0) {
      const quarter = month / 3;
      const qStats  = allStats.slice(-3);
      const improvement = await platformAgentAnalysis(quarter, qStats, allStats);
      improvements.push(improvement);
      await sleep(500);
    }

    // Полугодовой Market Intelligence
    if (month === 6 || month === 12) {
      const halfStats = allStats.slice(month === 6 ? 0 : 6);
      await marketIntelligence(month === 6 ? 1 : 2, halfStats, drivers);
      await sleep(500);
    }

    await sleep(200);
  }

  // ── Годовой Growth Agent review ──────────────────────────────────
  await growthAgentYearlyReview(drivers);

  // ── Финальный отчёт ──────────────────────────────────────────────
  printYearReport(allStats, improvements, drivers);
}

main().catch(err => { console.error('\n❌ Fatal:', err.message); process.exit(1); });
