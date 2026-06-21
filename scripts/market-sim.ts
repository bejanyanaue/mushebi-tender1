/**
 * MUSHEBI.GE — РЫНОЧНАЯ СИМУЛЯЦИЯ
 * Вопрос: 100 исполнителей + партнёрство со строительными магазинами
 * Сколько заказов в день/сезон? Когда платформа выходит в плюс?
 *
 * Модель: deepseek/deepseek-r1 — стратегический анализ
 */

import OpenAI from 'openai';
import * as dotenv from 'dotenv';
import { fileURLToPath } from 'url';
import * as path from 'path';

const __filename = fileURLToPath(import.meta.url);
const __dirname  = path.dirname(__filename);
dotenv.config({ path: path.resolve(__dirname, '../.env.local') });

function mkClient() {
  return new OpenAI({
    baseURL: 'https://openrouter.ai/api/v1',
    apiKey: process.env.OPENROUTER_API_KEY!,
    defaultHeaders: { 'HTTP-Referer': 'https://mushebi.ge' },
  });
}

async function think(prompt: string, tokens = 800): Promise<string> {
  const r = await mkClient().chat.completions.create({
    model: 'deepseek/deepseek-r1',
    temperature: 0.2,
    max_tokens: tokens,
    messages: [
      {
        role: 'system',
        content: `Ты стратегический аналитик рынка логистики и сервисов в Грузии (Тбилиси).
Оперируешь реальными данными: население Тбилиси ~1.2 млн, ~400,000 домохозяйств.
Строительный рынок Грузии растёт 8-12% в год.
Отвечай структурированно, с цифрами и обоснованием. Без воды.`,
      },
      { role: 'user', content: prompt },
    ],
  });
  return r.choices[0]?.message?.content?.trim() ?? '';
}

// ─── Типы ────────────────────────────────────────────────────────────────────

interface Channel {
  name: string;
  type: 'b2c' | 'b2b';
  monthlyOrders: number[];  // по месяцам [янв..дек]
  avgOrderValue: number;    // средний чек ₾
  conversionRate: number;   // % заявок → сделок
  repeatRate: number;       // % повторных заказов
  description: string;
}

interface MonthData {
  month: string;
  totalOrders: number;
  completedOrders: number;
  revenue: number;          // выплачено исполнителям
  platformFee: number;      // подписки исполнителей
  b2bOrders: number;
  b2cOrders: number;
  ordersPerDay: number;
}

// ─── Каналы привлечения заказов ──────────────────────────────────────────────

const MONTHS = ['Янв','Фев','Мар','Апр','Май','Июн','Июл','Авг','Сен','Окт','Ноя','Дек'];

// Сезонный коэффициент для строительных/ремонтных услуг в Грузии
// Пик: весна (март-май) и осень (сен-ноя), спад: зима и разгар лета
const SEASON = [0.5, 0.6, 1.1, 1.3, 1.4, 1.0, 0.8, 0.7, 1.2, 1.3, 1.1, 0.6];

function buildChannels(scenario: 'conservative' | 'realistic' | 'optimistic'): Channel[] {
  const mult = { conservative: 0.6, realistic: 1.0, optimistic: 1.6 }[scenario];

  return [
    // ── B2C каналы ──────────────────────────────────────────────────────────
    {
      name: 'Органика (сарафан + SEO)',
      type: 'b2c',
      // Начинается медленно, растёт к концу года
      monthlyOrders: SEASON.map((s, i) => Math.round(s * (3 + i * 0.5) * mult)),
      avgOrderValue: 120,
      conversionRate: 0.72,
      repeatRate: 0.25,
      description: 'Клиенты находят через Google, WhatsApp-рекомендации соседей',
    },
    {
      name: 'Строительные магазины (партнёрство)',
      type: 'b2c',
      // Партнёрство запускается с апреля, пик в сезон ремонтов
      monthlyOrders: SEASON.map((s, i) => Math.round(s * (i >= 3 ? 8 : 1) * mult)),
      avgOrderValue: 150,
      conversionRate: 0.68,
      repeatRate: 0.35,  // высокий повтор — купил материалы, вернулся за услугой
      description: 'QR-коды в магазинах, листовки у кассы, реклама на экранах',
    },
    {
      name: 'WhatsApp-группы районов',
      type: 'b2c',
      monthlyOrders: SEASON.map((s) => Math.round(s * 4 * mult)),
      avgOrderValue: 100,
      conversionRate: 0.60,
      repeatRate: 0.20,
      description: 'Сообщества Вараке, Ваке-Парке, Исани, Глдани и др.',
    },

    // ── B2B каналы ──────────────────────────────────────────────────────────
    {
      name: 'Строительные компании',
      type: 'b2b',
      // Постоянный поток, не сезонный
      monthlyOrders: SEASON.map((s) => Math.round(s * 6 * mult)),
      avgOrderValue: 350,   // крупные заказы: грузчики на объект, вывоз мусора
      conversionRate: 0.80,
      repeatRate: 0.70,     // B2B очень лоялен
      description: 'Строй-компании нужны грузчики/перевозки регулярно',
    },
    {
      name: 'Риелторы и агентства недвижимости',
      type: 'b2b',
      monthlyOrders: SEASON.map((s) => Math.round(s * 5 * mult)),
      avgOrderValue: 200,
      conversionRate: 0.75,
      repeatRate: 0.60,
      description: 'Каждая сделка купли-продажи = переезд клиента',
    },
    {
      name: 'Управляющие компании / ЖК',
      type: 'b2b',
      // Стабильно весь год
      monthlyOrders: Array(12).fill(Math.round(4 * mult)),
      avgOrderValue: 180,
      conversionRate: 0.85,
      repeatRate: 0.80,
      description: 'Мелкий ремонт в квартирах жильцов по договору',
    },
    {
      name: 'Офисы и коворкинги',
      type: 'b2b',
      monthlyOrders: Array(12).fill(Math.round(3 * mult)),
      avgOrderValue: 250,
      conversionRate: 0.78,
      repeatRate: 0.50,
      description: 'Переезды офисов, мелкий ремонт, установка мебели',
    },
  ];
}

// ─── Расчёт месяца ───────────────────────────────────────────────────────────

function calcMonth(monthIdx: number, channels: Channel[], driverCount: number): MonthData {
  let totalOrders = 0;
  let completedOrders = 0;
  let revenue = 0;
  let b2bOrders = 0;
  let b2cOrders = 0;

  for (const ch of channels) {
    const orders = ch.monthlyOrders[monthIdx];
    const completed = Math.round(orders * ch.conversionRate);
    const chRevenue = completed * ch.avgOrderValue;

    totalOrders += orders;
    completedOrders += completed;
    revenue += chRevenue;

    if (ch.type === 'b2b') b2bOrders += completed;
    else b2cOrders += completed;
  }

  // Ограничение пропускной способностью исполнителей
  // Каждый исполнитель делает ~3-5 заказов в месяц реально
  const maxCapacity = driverCount * 4;
  if (completedOrders > maxCapacity) {
    const ratio = maxCapacity / completedOrders;
    completedOrders = maxCapacity;
    revenue = Math.round(revenue * ratio);
    b2bOrders = Math.round(b2bOrders * ratio);
    b2cOrders = Math.round(b2cOrders * ratio);
  }

  const daysInMonth = [31,28,31,30,31,30,31,31,30,31,30,31][monthIdx];
  const platformFee = driverCount * 120; // 30₾/нед = ~120₾/мес

  return {
    month: MONTHS[monthIdx],
    totalOrders,
    completedOrders,
    revenue,
    platformFee,
    b2bOrders,
    b2cOrders,
    ordersPerDay: Math.round(completedOrders / daysInMonth * 10) / 10,
  };
}

// ─── Сценарий исполнителей ───────────────────────────────────────────────────

interface DriverGrowth {
  month: string;
  count: number;
  source: string;
}

function driverGrowthPlan(): DriverGrowth[] {
  return [
    { month: 'Янв', count: 23,  source: 'Текущие (из health.ts)' },
    { month: 'Фев', count: 40,  source: '+17 из Telegram-рекламы' },
    { month: 'Мар', count: 60,  source: '+20 из партнёрств со строй-компаниями' },
    { month: 'Апр', count: 80,  source: '+20 партнёрский запуск с магазинами' },
    { month: 'Май', count: 100, source: '+20 органика + реферальная программа' },
    { month: 'Июн', count: 110, source: '+10 стабилизация' },
    { month: 'Июл', count: 115, source: '+5 лето — медленно' },
    { month: 'Авг', count: 115, source: 'стабильно' },
    { month: 'Сен', count: 130, source: '+15 осенний сезон' },
    { month: 'Окт', count: 145, source: '+15 пик сезона' },
    { month: 'Ноя', count: 150, source: '+5 выход на плато' },
    { month: 'Дек', count: 145, source: '-5 зимний отток' },
  ];
}

// ─── MAIN ─────────────────────────────────────────────────────────────────────

async function main() {
  const LINE = '═'.repeat(66);
  const SEP  = '─'.repeat(66);

  console.log(`\n${LINE}`);
  console.log('  MUSHEBI.GE — РЫНОЧНАЯ СИМУЛЯЦИЯ 2026');
  console.log('  100 исполнителей + строительные магазины + B2B');
  console.log(LINE);

  const drivers = driverGrowthPlan();

  // ── Три сценария ────────────────────────────────────────────────────────

  const scenarios = [
    { id: 'conservative' as const, label: '🔵 Консервативный (реалистичный минимум)' },
    { id: 'realistic'    as const, label: '🟢 Реалистичный (целевой)' },
    { id: 'optimistic'  as const, label: '🟡 Оптимистичный (если всё пойдёт хорошо)' },
  ];

  const scenarioResults: Record<string, { months: MonthData[]; annual: {
    orders: number; completed: number; revenue: number; platformRevenue: number;
    b2b: number; b2c: number; avgPerDay: number; peakDay: number;
  }}> = {};

  for (const sc of scenarios) {
    const channels = buildChannels(sc.id);
    const months: MonthData[] = [];

    for (let i = 0; i < 12; i++) {
      const driverCount = drivers[i].count;
      months.push(calcMonth(i, channels, driverCount));
    }

    const annual = {
      orders:          months.reduce((s, m) => s + m.totalOrders, 0),
      completed:       months.reduce((s, m) => s + m.completedOrders, 0),
      revenue:         months.reduce((s, m) => s + m.revenue, 0),
      platformRevenue: months.reduce((s, m) => s + m.platformFee, 0),
      b2b:             months.reduce((s, m) => s + m.b2bOrders, 0),
      b2c:             months.reduce((s, m) => s + m.b2cOrders, 0),
      avgPerDay:       Math.round(months.reduce((s, m) => s + m.ordersPerDay, 0) / 12 * 10) / 10,
      peakDay:         Math.max(...months.map(m => m.ordersPerDay)),
    };

    scenarioResults[sc.id] = { months, annual };
  }

  // ── Таблица по месяцам (реалистичный) ──────────────────────────────────

  console.log('\n  📅 ПОМЕСЯЧНЫЙ ПЛАН (реалистичный сценарий):\n');
  console.log(`  ${'Мес'.padEnd(5)} ${'Исп.'.padEnd(6)} ${'Заявок'.padEnd(8)} ${'Сделок'.padEnd(8)} ${'В день'.padEnd(7)} ${'B2B'.padEnd(6)} ${'B2C'.padEnd(6)} ${'Выручка'.padEnd(9)} ${'Подписки'}`);
  console.log(`  ${SEP}`);

  const realMonths = scenarioResults['realistic'].months;
  for (let i = 0; i < 12; i++) {
    const m = realMonths[i];
    const d = drivers[i];
    const isPeak = m.ordersPerDay >= 8;
    const marker = isPeak ? ' 🔥' : '';
    console.log(
      `  ${m.month.padEnd(5)} ${String(d.count).padEnd(6)} ${String(m.totalOrders).padEnd(8)} ${String(m.completedOrders).padEnd(8)} ${String(m.ordersPerDay).padEnd(7)} ${String(m.b2bOrders).padEnd(6)} ${String(m.b2cOrders).padEnd(6)} ${(m.revenue+'₾').padEnd(9)} ${m.platformFee}₾${marker}`
    );
  }

  // ── Сравнение сценариев ─────────────────────────────────────────────────

  console.log(`\n${SEP}`);
  console.log('  📊 СРАВНЕНИЕ СЦЕНАРИЕВ — ИТОГ ГОДА:\n');
  console.log(`  ${'Показатель'.padEnd(28)} ${'Консерв.'.padEnd(14)} ${'Реалист.'.padEnd(14)} ${'Оптимист.'}`);
  console.log(`  ${'─'.repeat(60)}`);

  const metrics = [
    ['Заявок за год',           r => r.annual.orders + ''],
    ['Сделок за год',           r => r.annual.completed + ''],
    ['Заказов в день (среднее)',r => r.annual.avgPerDay + ''],
    ['Заказов в день (пик)',    r => r.annual.peakDay + ''],
    ['B2B сделок',              r => r.annual.b2b + ' (' + Math.round(r.annual.b2b/r.annual.completed*100) + '%)'],
    ['B2C сделок',              r => r.annual.b2c + ' (' + Math.round(r.annual.b2c/r.annual.completed*100) + '%)'],
    ['Выплачено исполн.',       r => r.annual.revenue + '₾'],
    ['Выручка (подписки)',      r => r.annual.platformRevenue + '₾'],
    ['Прибыль платформы',       r => (r.annual.platformRevenue - Math.round(r.annual.platformRevenue * 0.3)) + '₾'],
  ] as [string, (r: typeof scenarioResults[string]) => string][];

  for (const [label, fn] of metrics) {
    const cons = fn(scenarioResults['conservative']);
    const real = fn(scenarioResults['realistic']);
    const opt  = fn(scenarioResults['optimistic']);
    console.log(`  ${label.padEnd(28)} ${cons.padEnd(14)} ${real.padEnd(14)} ${opt}`);
  }

  // ── Строительные магазины — детальный расчёт ──────────────────────────

  console.log(`\n${SEP}`);
  console.log('  🏪 КАНАЛ "СТРОИТЕЛЬНЫЕ МАГАЗИНЫ" — ДЕТАЛЬНЫЙ РАСЧЁТ:\n');

  const storeTypes = [
    { name: 'Leroy Merlin / Практикер',  stores: 3,  visitsPerDay: 3000, convToLead: 0.003, desc: 'Крупный гипермаркет' },
    { name: 'Средний строй-магазин',      stores: 15, visitsPerDay: 400,  convToLead: 0.005, desc: 'Районные магазины' },
    { name: 'Небольшой магазин плитки',   stores: 30, visitsPerDay: 80,   convToLead: 0.008, desc: 'Специализированные' },
    { name: 'Сантехника / электрика',     stores: 20, visitsPerDay: 150,  convToLead: 0.010, desc: 'Профильные магазины' },
  ];

  console.log(`  ${'Тип магазина'.padEnd(30)} ${'Магазинов'.padEnd(11)} ${'Лидов/день'.padEnd(12)} ${'Заказов/мес'}`);
  console.log(`  ${'─'.repeat(60)}`);

  let totalLeadsPerDay = 0;
  for (const st of storeTypes) {
    const leadsPerDay = Math.round(st.stores * st.visitsPerDay * st.convToLead * 10) / 10;
    const ordersPerMonth = Math.round(leadsPerDay * 30 * 0.65); // 65% конверсия лид→заказ
    totalLeadsPerDay += leadsPerDay;
    console.log(`  ${st.name.padEnd(30)} ${String(st.stores).padEnd(11)} ${String(leadsPerDay).padEnd(12)} ${ordersPerMonth}`);
  }

  console.log(`  ${'─'.repeat(60)}`);
  console.log(`  ${'ИТОГО (пик сезона)'.padEnd(30)} ${String(storeTypes.reduce((s,t)=>s+t.stores,0)).padEnd(11)} ${Math.round(totalLeadsPerDay*10)/10+''.padEnd(12)} ${Math.round(totalLeadsPerDay * 30 * 0.65)}`);
  console.log(`  ${'ИТОГО (зима ×0.5)'.padEnd(30)} ${''.padEnd(11)} ${''.padEnd(12)} ${Math.round(totalLeadsPerDay * 30 * 0.65 * 0.5)}`);

  // ── B2B расчёт ─────────────────────────────────────────────────────────

  console.log(`\n${SEP}`);
  console.log('  🏢 B2B КАНАЛ — ПОТЕНЦИАЛ ТБИЛИСИ:\n');

  const b2bSegments = [
    { name: 'Строительные компании',      count: 400,  penetration: 0.05, ordersPerMonth: 8,  avgOrder: 350 },
    { name: 'Риелторские агентства',      count: 200,  penetration: 0.08, ordersPerMonth: 6,  avgOrder: 200 },
    { name: 'Управляющие компании ЖК',    count: 150,  penetration: 0.10, ordersPerMonth: 5,  avgOrder: 180 },
    { name: 'Офисы (малый бизнес)',       count: 5000, penetration: 0.02, ordersPerMonth: 1,  avgOrder: 250 },
    { name: 'Гостиницы и хостелы',        count: 300,  penetration: 0.04, ordersPerMonth: 3,  avgOrder: 220 },
    { name: 'Рестораны (мелкий ремонт)',  count: 2000, penetration: 0.02, ordersPerMonth: 0.5,avgOrder: 150 },
  ];

  console.log(`  ${'Сегмент'.padEnd(28)} ${'Клиентов'.padEnd(10)} ${'Прон.%'.padEnd(8)} ${'Заказов/мес'.padEnd(13)} ${'Выручка/мес'}`);
  console.log(`  ${'─'.repeat(66)}`);

  let totalB2BOrders = 0;
  let totalB2BRevenue = 0;

  for (const seg of b2bSegments) {
    const clients = Math.round(seg.count * seg.penetration);
    const orders = Math.round(clients * seg.ordersPerMonth);
    const revenue = orders * seg.avgOrder;
    totalB2BOrders += orders;
    totalB2BRevenue += revenue;
    console.log(`  ${seg.name.padEnd(28)} ${String(clients).padEnd(10)} ${(seg.penetration*100+'%').padEnd(8)} ${String(orders).padEnd(13)} ${revenue}₾`);
  }

  console.log(`  ${'─'.repeat(66)}`);
  console.log(`  ${'ИТОГО B2B (реалист.)'.padEnd(28)} ${''.padEnd(10)} ${''.padEnd(8)} ${String(totalB2BOrders).padEnd(13)} ${totalB2BRevenue}₾`);

  // ── Точка безубыточности ───────────────────────────────────────────────

  console.log(`\n${SEP}`);
  console.log('  💰 ТОЧКА БЕЗУБЫТОЧНОСТИ ПЛАТФОРМЫ:\n');

  // Расходы платформы в месяц
  const fixedCosts = {
    'Vercel + Supabase':     50,
    'OpenRouter (AI токены)': 30,  // ~500 заказов × 0.006$
    'Маркетинг (минимум)':   200,
    'Итого':                 280,
  };

  console.log('  Фиксированные расходы/мес:');
  for (const [k, v] of Object.entries(fixedCosts)) {
    console.log(`    ${k.padEnd(28)} $${v}`);
  }

  // Подписки
  console.log('\n  Выручка от подписок при разном числе исполнителей:');
  for (const count of [23, 50, 100, 150]) {
    const midDrivers = Math.round(count * 0.5);
    const proDrivers = Math.round(count * 0.2);
    const revenue = midDrivers * 60 + proDrivers * 120; // ₾ в месяц
    const revenueUSD = Math.round(revenue / 2.7); // примерный курс
    const profitable = revenueUSD > 280;
    console.log(`    ${count} исполн. → ${revenue}₾/мес ($${revenueUSD}) ${profitable ? '✅ прибыльно' : '❌ в минусе'}`);
  }

  // ── AI анализ стратегии ────────────────────────────────────────────────

  console.log(`\n${LINE}`);
  console.log('  🧠 DeepSeek R1 — СТРАТЕГИЧЕСКИЙ АНАЛИЗ\n');

  const analysis = await think(`
Стартап mushebi.ge — маркетплейс логистических и ремонтных услуг в Тбилиси, Грузия.
Сейчас: 23 активных исполнителя, ~20 заказов в месяц.

ПЛАН ВЛАДЕЛЬЦА:
1. Набрать 100 исполнителей к маю 2026
2. Партнёрство со строительными магазинами (60+ магазинов в Тбилиси)
3. Подключить B2B: строительные компании, риелторы, управляющие компании ЖК

РАСЧЁТЫ (реалистичный сценарий к концу 2026):
- Заказов в месяц (пик, май/окт): 120-160 сделок
- Заказов в день (пик): 5-8
- Заказов в день (зима): 1.5-2
- B2B: ~35% заказов
- Средний чек: B2C 120₾, B2B 280₾
- Подписка исполнителей: 30₾/нед (120₾/мес для mid, 240₾/мес для pro — но у нас 120₾)

ВОПРОСЫ:
1. Реалистичен ли этот план для Тбилиси?
2. Что самое рискованное в этой стратегии?
3. Какой канал (строй-магазины vs B2B) даст быстрее отдачу?
4. Сколько заказов нужно в месяц чтобы система была "самоподдерживающейся" — исполнители зарабатывают стабильно?
5. Что делать в первые 90 дней?

Отвечай честно, с цифрами, без лести.
`, 1000);

  console.log(`  ${analysis.split('\n').map(l => '  ' + l).join('\n')}`);

  console.log(`\n${LINE}\n`);
}

main().catch(err => { console.error('\n❌', err.message); process.exit(1); });
