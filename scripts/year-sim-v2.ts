/**
 * MUSHEBI.GE — ГОДОВАЯ СИМУЛЯЦИЯ v2
 *
 * 500 заказов | 100 исполнителей | 12 типов событий
 * Реальные трения: отказы, уходы, конфликты, повторные клиенты, сезонность
 *
 * Модели:
 *   gemini-2.5-flash             — Driver/Client Advisor (массовые вызовы)
 *   deepseek/deepseek-r1         — Platform Agent, Market Intelligence
 *   meta-llama/llama-3.3-70b-instruct — Growth Agent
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

// ─── Модели ───────────────────────────────────────────────────────────────────

const M = {
  fast:      'google/gemini-2.5-flash',
  reasoning: 'deepseek/deepseek-r1',
  cheap:     'meta-llama/llama-3.3-70b-instruct',
};

function mkClient() {
  return new OpenAI({
    baseURL: 'https://openrouter.ai/api/v1',
    apiKey: process.env.OPENROUTER_API_KEY!,
    defaultHeaders: { 'HTTP-Referer': 'https://mushebi.ge', 'X-Title': 'mushebi-v2' },
  });
}

async function llm(model: string, system: string, user: string, tokens = 400): Promise<string> {
  try {
    const r = await mkClient().chat.completions.create({
      model, temperature: 0.3, max_tokens: tokens,
      messages: [{ role: 'system', content: system }, { role: 'user', content: user }],
    });
    return r.choices[0]?.message?.content?.trim() ?? '';
  } catch {
    if (model !== M.fast) return llm(M.fast, system, user, tokens);
    return '[error]';
  }
}

function sleep(ms: number) { return new Promise(r => setTimeout(r, ms)); }
function rand(min: number, max: number) { return Math.floor(Math.random() * (max - min + 1)) + min; }
function pick<T>(arr: T[]): T { return arr[Math.floor(Math.random() * arr.length)]; }

// ─── Типы ─────────────────────────────────────────────────────────────────────

type Lang = 'ka' | 'ru' | 'en';
type Category = 'moving' | 'plumbing' | 'cleaning' | 'electrical' | 'assembly';
type DriverTier = 'newbie' | 'mid' | 'pro';

interface Driver {
  id: string;
  name: string;
  lang: Lang;
  tier: DriverTier;
  exp: number;
  rating: number;
  completedOrders: number;
  totalEarned: number;
  consecutiveLosses: number;
  active: boolean;
  joinMonth: number;
  speciality: Category;
  listenedToAgent: number;  // сколько раз следовал совету
  ignoredAgent: number;     // сколько раз игнорировал
  leftReason?: string;
}

interface Order {
  id: string;
  month: number;
  category: Category;
  clientLang: Lang;
  description: string;
  budget: number;
  isRepeat: boolean;
  clientId: string;
}

interface Bid {
  driverId: string;
  amount: number;
  followedAdvice: boolean;
}

interface OrderResult {
  orderId: string;
  month: number;
  category: Category;
  outcome: 'completed' | 'client_refused' | 'driver_no_show' | 'no_bids';
  dealPrice: number;
  winnerId?: string;
  rating?: number;
  bidsCount: number;
  dumpingBids: number;
  qaCount: number;
  clientReturned: boolean;
  minFloorPrice: number;
}

interface MonthReport {
  month: number;
  label: string;
  orders: number;
  completed: number;
  clientRefused: number;
  driverNoShow: number;
  noBids: number;
  convRate: number;
  avgDealPrice: number;
  dumpingPct: number;
  activeDrivers: number;
  driversLeft: number;
  newDrivers: number;
  repeatClients: number;
  avgRating: number;
  totalQA: number;
  platformRevenue: number;  // подписки
  totalPaidOut: number;     // выплачено исполнителям
}

// platform_rules — минимальные цены по категории (меняются Platform Agent)
interface PlatformRules {
  floors: Record<Category, number>;
  updatedQ: number;
  reason: string;
}

// ─── Данные ───────────────────────────────────────────────────────────────────

const MONTH_LABELS = ['', 'Январь','Февраль','Март','Апрель','Май','Июнь',
                          'Июль','Август','Сентябрь','Октябрь','Ноябрь','Декабрь'];

const ORDERS_PER_MONTH = [0, 10, 20, 35, 50, 60, 55, 40, 35, 45, 55, 50, 45];

const BASE_PRICES: Record<Category, number> = {
  moving: 150, plumbing: 120, cleaning: 80, electrical: 140, assembly: 90,
};

const CATEGORIES: Category[] = ['moving', 'plumbing', 'cleaning', 'electrical', 'assembly'];

const ORDER_TEXTS: Record<Category, Record<Lang, string[]>> = {
  moving: {
    ka: ['ბინის გადასახლება ვაკიდან ისანში', 'ავეჯის გადაზიდვა სახლიდან სახლში', '2-ოთახიანი ბინის გადასახლება'],
    ru: ['Переезд 2-комнатной квартиры', 'Перевозка мебели и вещей', 'Переезд офиса в новое здание'],
    en: ['Moving 2-room apartment', 'Furniture delivery across city', 'Office relocation needed'],
  },
  plumbing: {
    ka: ['ონკანის შეკეთება', 'სველი წერტილის სარემონტო სამუშაო', 'მილის გაჟონვის აღმოფხვრა'],
    ru: ['Замена смесителя на кухне', 'Ремонт протечки в ванной', 'Установка унитаза'],
    en: ['Fix leaking pipe', 'Install new faucet', 'Bathroom plumbing repair'],
  },
  cleaning: {
    ka: ['ბინის გენერალური დასუფთავება', 'გამოსვლის შემდეგ დასუფთავება', 'ოფისის დასუფთავება'],
    ru: ['Генеральная уборка квартиры', 'Уборка после ремонта', 'Мытьё окон и балкона'],
    en: ['Deep cleaning apartment', 'Post-renovation cleanup', 'Office cleaning service'],
  },
  electrical: {
    ka: ['გაყვანილობის შეცვლა', 'განათების მოწყობა', 'როზეტების დამონტაჟება'],
    ru: ['Замена электропроводки', 'Установка люстры и розеток', 'Подключение электроплиты'],
    en: ['Replace electrical wiring', 'Install ceiling lights', 'Connect electric stove'],
  },
  assembly: {
    ka: ['კარადის აწყობა', 'სამზარეულოს ავეჯის მონტაჟი', 'საოფისე სავარძლების შეკრება'],
    ru: ['Сборка шкафа-купе ИКЕА', 'Сборка кухонного гарнитура', 'Сборка офисной мебели'],
    en: ['Assemble IKEA wardrobe', 'Kitchen cabinet assembly', 'Office furniture setup'],
  },
};

// ─── Генерация 100 исполнителей ───────────────────────────────────────────────

function buildDrivers(): Driver[] {
  const names: Record<Lang, string[]> = {
    ka: ['გიორგი ბერიძე','ნინო კვარაცხელია','ლუკა ჯანელიძე','მარიამ გოგუა','დავით მეგრელიძე',
         'ანა ჩიქოვანი','გიგა ხარაიშვილი','სოფო ბაქრაძე','ნიკა კაპანაძე','თამარ ლომიძე',
         'ზურა გელაშვილი','ეკა სამხარაძე','ვახო ჩხეიძე','მაია კვირიკაშვილი','ლევან გუგუნავა',
         'ნანა ბოჭორიშვილი','ოთო ჭელიძე','ქეთი ავალიშვილი','ბექა ნარიმანიძე','ნათია მჭედლიძე',
         'შოთა კვარაცხელია','ია ტყებუჩავა','გია ბარბაქაძე','ლიკა ღვინიანიძე','ზვიად ლომთათიძე',
         'ეთო მიქელაძე','ბადრი ღოღობერიძე','ნინი ცხოვრებაძე','ლაშა კობახიძე','ანა ხიდაშელი',
         'კახა ბუბუტეიშვილი','მარინა ყიფიანი','გოგა ახალაია','სანდრა ჯახუა','ელგუჯა ჩხარტიშვილი',
         'მანანა ელიავა','გელა ადეიშვილი','ხათუნა ბაგრატიონი','ნოდარ წულუკიძე','დია გრიგალაშვილი'],
    ru: ['Артём Белов','Иван Кузнецов','Марина Сидорова','Сергей Попов','Елена Новикова',
         'Дмитрий Волков','Ольга Соколова','Андрей Морозов','Татьяна Лебедева','Павел Козлов',
         'Алексей Смирнов','Наталья Фёдорова','Михаил Петров','Светлана Захарова','Роман Николаев',
         'Анна Кириллова','Владимир Орлов','Юлия Макарова','Константин Борисов','Ирина Соловьёва',
         'Никита Тихонов','Валентина Кузьмина','Евгений Попович','Галина Антонова','Илья Воробьёв',
         'Ксения Громова','Руслан Зайцев','Вера Степанова','Денис Лазарев','Полина Яковлева',
         'Виктор Семёнов','Людмила Павлова','Станислав Голубев','Ирина Виноградова','Максим Поляков',
         'Тамара Ковалёва','Алексей Медведев','Нина Коваленко','Роман Мельников','Диана Романова'],
    en: ['David Smith','Sarah Johnson','Michael Brown','Emma Wilson','James Davis',
         'Olivia Miller','William Taylor','Sophia Anderson','Benjamin Thomas','Isabella Jackson',
         'Ethan White','Mia Harris','Alexander Martin','Charlotte Garcia','Daniel Martinez',
         'Amelia Robinson','Matthew Clark','Harper Lewis','Logan Lee','Evelyn Walker',
         'Sebastian Hall','Abigail Allen','Jack Young','Emily Hernandez','Owen King'],
  };

  const specs: Category[] = ['moving','moving','moving','plumbing','plumbing',
                               'cleaning','cleaning','electrical','electrical','assembly'];

  const drivers: Driver[] = [];
  let id = 1;

  // 40 грузин, 40 русских, 20 английских
  const langDist: [Lang, number][] = [['ka', 40], ['ru', 40], ['en', 20]];

  for (const [lang, count] of langDist) {
    for (let i = 0; i < count; i++) {
      const tier: DriverTier = i < count * 0.3 ? 'newbie' : i < count * 0.8 ? 'mid' : 'pro';
      const expMap = { newbie: rand(0, 2), mid: rand(3, 8), pro: rand(9, 20) };
      const ratingMap = { newbie: 3.5 + Math.random(), mid: 4.0 + Math.random() * 0.8, pro: 4.5 + Math.random() * 0.5 };

      drivers.push({
        id: `d${id++}`,
        name: names[lang][i % names[lang].length],
        lang,
        tier,
        exp: expMap[tier],
        rating: Math.min(5, ratingMap[tier]),
        completedOrders: tier === 'pro' ? rand(50, 200) : tier === 'mid' ? rand(10, 50) : rand(0, 10),
        totalEarned: 0,
        consecutiveLosses: 0,
        active: true,
        joinMonth: tier === 'newbie' ? rand(1, 6) : rand(1, 3),
        speciality: specs[i % specs.length],
        listenedToAgent: 0,
        ignoredAgent: 0,
      });
    }
  }

  return drivers;
}

// ─── Генерация заказа ─────────────────────────────────────────────────────────

function buildOrder(month: number, idx: number, repeatClients: Set<string>): Order {
  const cat = pick(CATEGORIES);
  const lang = pick<Lang>(['ka', 'ka', 'ka', 'ru', 'ru', 'en']); // больше грузин
  const isRepeat = repeatClients.size > 0 && Math.random() < 0.25;
  const clientId = isRepeat ? pick([...repeatClients]) : `client-${month}-${idx}`;

  // Сезонность: лето дешевле (меньше спрос), осень дороже
  const seasonFactor = [0,1.0,1.0,1.05,1.1,1.15,0.95,0.9,0.85,1.1,1.15,1.1,1.0][month];
  const budget = Math.round(BASE_PRICES[cat] * seasonFactor * (0.8 + Math.random() * 0.6));

  return {
    id: `o-${month}-${idx}`,
    month, category: cat, clientLang: lang,
    description: pick(ORDER_TEXTS[cat][lang]),
    budget, isRepeat, clientId,
  };
}

// ─── СОБЫТИЕ 1-3: Ставки ─────────────────────────────────────────────────────

async function runBidding(
  order: Order,
  drivers: Driver[],
  rules: PlatformRules,
  useLLM: boolean,
): Promise<Bid[]> {
  const active = drivers.filter(d => d.active && d.joinMonth <= order.month);
  if (active.length === 0) return [];

  // 3-7 исполнителей делают ставки
  const count = rand(3, Math.min(7, active.length));
  const candidates = active.sort(() => Math.random() - 0.5).slice(0, count);
  const floor = rules.floors[order.category];
  const bids: Bid[] = [];

  for (const driver of candidates) {
    let bid: number;
    let followedAdvice = false;

    if (useLLM && Math.random() < 0.3) { // 30% получают LLM совет
      const sys = {
        ka: `შენ ხარ AI-მრჩეველი ${driver.name}-ისთვის. ბაზრის საშუალო: ${BASE_PRICES[order.category]}₾. მინიმუმი: ${floor}₾.`,
        ru: `Ты советник ${driver.name}. Рынок: ${BASE_PRICES[order.category]}₾. Минимум платформы: ${floor}₾. Только цифру.`,
        en: `Advise ${driver.name}. Market: ${BASE_PRICES[order.category]}₾. Platform floor: ${floor}₾. Number only.`,
      }[driver.lang];

      const advice = await llm(M.fast, sys, `Цена для "${order.description}"?`, 60);
      const num = parseInt(advice.replace(/\D/g, '')) || BASE_PRICES[order.category];
      bid = Math.max(floor, Math.min(num, BASE_PRICES[order.category] * 2));
      followedAdvice = true;
      driver.listenedToAgent++;
    } else {
      // Логика без LLM — быстро
      const base = BASE_PRICES[order.category];
      if (driver.tier === 'newbie' && Math.random() < 0.45) {
        bid = Math.round(base * (0.6 + Math.random() * 0.2)); // демпинг
        driver.ignoredAgent++;
      } else if (driver.tier === 'pro') {
        bid = Math.round(base * (1.0 + Math.random() * 0.2));
        followedAdvice = true;
        driver.listenedToAgent++;
      } else {
        bid = Math.round(base * (0.85 + Math.random() * 0.3));
        followedAdvice = Math.random() > 0.4;
        if (followedAdvice) driver.listenedToAgent++; else driver.ignoredAgent++;
      }
    }

    // Валидация platform floor
    if (bid < floor) {
      bid = floor; // принудительно поднимаем до минимума
    }

    bids.push({ driverId: driver.id, amount: bid, followedAdvice });
  }

  return bids;
}

// ─── СОБЫТИЕ 4: Q&A ──────────────────────────────────────────────────────────

function simulateQA(order: Order): number {
  // 2-5 вопросов на заказ, часть дедуплицируется
  const raw = rand(2, 6);
  const unique = Math.max(1, Math.round(raw * 0.6)); // ~40% дублей схлопываются
  return unique;
}

// ─── СОБЫТИЕ 5-8: Выбор и исход заказа ───────────────────────────────────────

function resolveOrder(
  order: Order,
  bids: Bid[],
  drivers: Driver[],
  rules: PlatformRules,
): OrderResult {
  const floor = rules.floors[order.category];
  const dumpingBids = bids.filter(b => b.amount < BASE_PRICES[order.category] * 0.8).length;
  const qaCount = simulateQA(order);

  if (bids.length === 0) {
    return {
      orderId: order.id, month: order.month, category: order.category,
      outcome: 'no_bids', dealPrice: 0, bidsCount: 0,
      dumpingBids: 0, qaCount, clientReturned: false, minFloorPrice: floor,
    };
  }

  // Клиент отказывается в 18% случаев (все ставки слишком высокие или нет доверия)
  const allTooExpensive = bids.every(b => b.amount > order.budget * 1.3);
  if (allTooExpensive || Math.random() < 0.18) {
    return {
      orderId: order.id, month: order.month, category: order.category,
      outcome: 'client_refused', dealPrice: 0, bidsCount: bids.length,
      dumpingBids, qaCount, clientReturned: false, minFloorPrice: floor,
    };
  }

  // Выбираем победителя: баланс цены и рейтинга
  const sorted = [...bids].sort((a, b) => {
    const da = drivers.find(d => d.id === a.driverId)!;
    const db = drivers.find(d => d.id === b.driverId)!;
    // Score: рейтинг важнее цены (60/40)
    const scoreA = (da.rating / 5) * 0.6 + (1 - a.amount / (BASE_PRICES[order.category] * 1.5)) * 0.4;
    const scoreB = (db.rating / 5) * 0.6 + (1 - b.amount / (BASE_PRICES[order.category] * 1.5)) * 0.4;
    return scoreB - scoreA;
  });

  const winBid = sorted[0];
  const winner = drivers.find(d => d.id === winBid.driverId)!;

  // Исполнитель не выходит на связь в 4% случаев
  if (Math.random() < 0.04) {
    winner.consecutiveLosses++;
    winner.rating = Math.max(3.0, winner.rating - 0.3);
    // Берём второго
    if (sorted.length > 1) {
      const second = drivers.find(d => d.id === sorted[1].driverId)!;
      const rating = rand(3, 5);
      second.completedOrders++;
      second.totalEarned += sorted[1].amount;
      second.consecutiveLosses = 0;
      second.rating = Math.min(5, (second.rating * (second.completedOrders - 1) + rating) / second.completedOrders);

      return {
        orderId: order.id, month: order.month, category: order.category,
        outcome: 'driver_no_show', dealPrice: sorted[1].amount,
        winnerId: second.id, rating, bidsCount: bids.length,
        dumpingBids, qaCount, clientReturned: Math.random() < 0.4, minFloorPrice: floor,
      };
    }
    return {
      orderId: order.id, month: order.month, category: order.category,
      outcome: 'driver_no_show', dealPrice: 0, bidsCount: bids.length,
      dumpingBids, qaCount, clientReturned: false, minFloorPrice: floor,
    };
  }

  // Успешное завершение
  // Рейтинг: профи получают выше, новички — случайнее
  const baseRating = winner.tier === 'pro' ? 4.5 : winner.tier === 'mid' ? 4.0 : 3.5;
  const rating = Math.min(5, Math.max(1, Math.round(baseRating + (Math.random() - 0.3) * 2)));

  winner.completedOrders++;
  winner.totalEarned += winBid.amount;
  winner.consecutiveLosses = 0;
  winner.rating = Math.min(5, (winner.rating * (winner.completedOrders - 1) + rating) / winner.completedOrders);

  // Проигравшие накапливают потери
  for (const bid of sorted.slice(1)) {
    const loser = drivers.find(d => d.id === bid.driverId)!;
    loser.consecutiveLosses++;
  }

  // Клиент возвращается с вероятностью 25% если доволен
  const clientReturned = rating >= 4 && Math.random() < 0.25;

  return {
    orderId: order.id, month: order.month, category: order.category,
    outcome: 'completed', dealPrice: winBid.amount,
    winnerId: winner.id, rating, bidsCount: bids.length,
    dumpingBids, qaCount, clientReturned, minFloorPrice: floor,
  };
}

// ─── СОБЫТИЕ 10: Отток исполнителей ──────────────────────────────────────────

function processChurn(drivers: Driver[], month: number): string[] {
  const churned: string[] = [];

  for (const d of drivers) {
    if (!d.active) continue;

    // Уходят если: 3+ проигрыша подряд И маленький заработок
    const monthlyEarned = d.totalEarned / Math.max(month, 1);
    const subscriptionCost = d.tier === 'newbie' ? 0 : d.tier === 'mid' ? 60 : 120;

    if (d.consecutiveLosses >= 3 && monthlyEarned < subscriptionCost * 0.7) {
      d.active = false;
      d.leftReason = `3 проигрыша подряд, заработок ${Math.round(monthlyEarned)}₾/мес < подписки ${subscriptionCost}₾`;
      churned.push(d.name);
    }
    // Новички с рейтингом < 3.5 после 5+ заказов без улучшения
    if (d.tier === 'newbie' && d.completedOrders >= 5 && d.rating < 3.5) {
      d.active = false;
      d.leftReason = `Низкий рейтинг ${d.rating.toFixed(1)} после ${d.completedOrders} заказов`;
      churned.push(d.name);
    }
  }

  return churned;
}

// ─── СОБЫТИЕ 11: Growth Agent после 5 заказов ────────────────────────────────

async function growthCheck(driver: Driver, useLLM: boolean): Promise<string> {
  if (!useLLM) return '';
  if (driver.completedOrders % 5 !== 0 || driver.completedOrders === 0) return '';

  const prompts: Record<Lang, string> = {
    ru: `Исполнитель ${driver.name}: ${driver.completedOrders} заказов, ${driver.totalEarned}₾, рейтинг ${driver.rating.toFixed(1)}. Следовал совету AI: ${driver.listenedToAgent} раз, игнорировал: ${driver.ignoredAgent}. Один конкретный совет для роста дохода. 2 предложения.`,
    ka: `${driver.name}: ${driver.completedOrders} შეკვეთა, ${driver.totalEarned}₾, ${driver.rating.toFixed(1)}/5. 2 წინადადება ზრდისთვის.`,
    en: `${driver.name}: ${driver.completedOrders} orders, ${driver.totalEarned}₾, rating ${driver.rating.toFixed(1)}. 2 sentences to grow income.`,
  };

  return llm(M.cheap, prompts[driver.lang], 'Совет:', 150);
}

// ─── СИМУЛЯЦИЯ МЕСЯЦА ────────────────────────────────────────────────────────

async function simulateMonth(
  month: number,
  drivers: Driver[],
  rules: PlatformRules,
  repeatClients: Set<string>,
  allResults: OrderResult[],
  useLLM: boolean,
): Promise<MonthReport> {
  const label = MONTH_LABELS[month];
  const orderCount = ORDERS_PER_MONTH[month];
  const activeDrivers = drivers.filter(d => d.active && d.joinMonth <= month);
  const newDrivers = drivers.filter(d => d.joinMonth === month).length;

  process.stdout.write(`\n  📅 ${label.padEnd(10)} ${orderCount} заказов | ${activeDrivers.length} исп. `);

  const results: OrderResult[] = [];
  let totalPaidOut = 0;
  let newRepeatClients = 0;

  for (let i = 0; i < orderCount; i++) {
    const order = buildOrder(month, i, repeatClients);
    const bids = await runBidding(order, drivers, rules, useLLM && i < 3); // LLM только для первых 3
    const result = resolveOrder(order, bids, drivers, rules);

    results.push(result);
    allResults.push(result);

    if (result.outcome === 'completed') {
      totalPaidOut += result.dealPrice;
      if (result.clientReturned) {
        repeatClients.add(order.clientId);
        newRepeatClients++;
      }
    }

    // Growth Agent для исполнителя (раз в 5 заказов)
    if (result.winnerId && useLLM) {
      const winner = drivers.find(d => d.id === result.winnerId);
      if (winner) await growthCheck(winner, useLLM);
    }

    process.stdout.write('.');
    if (useLLM && i < 3) await sleep(100);
  }

  // Отток
  const churned = processChurn(drivers, month);

  // Статистика месяца
  const completed = results.filter(r => r.outcome === 'completed');
  const refused   = results.filter(r => r.outcome === 'client_refused').length;
  const noShow    = results.filter(r => r.outcome === 'driver_no_show').length;
  const noBids    = results.filter(r => r.outcome === 'no_bids').length;

  const dealPrices = completed.map(r => r.dealPrice).filter(p => p > 0);
  const avgDeal = dealPrices.length ? Math.round(dealPrices.reduce((a, b) => a + b) / dealPrices.length) : 0;

  const allBids = results.flatMap(r => {
    const b = r.bidsCount;
    const dump = r.dumpingBids;
    return Array(dump).fill(true).concat(Array(b - dump).fill(false));
  });
  const dumpingPct = allBids.length > 0
    ? Math.round(allBids.filter(Boolean).length / allBids.length * 100)
    : 0;

  const activeNow = drivers.filter(d => d.active);
  const avgRating = activeNow.length
    ? Math.round(activeNow.reduce((s, d) => s + d.rating, 0) / activeNow.length * 10) / 10
    : 0;

  const totalQA = results.reduce((s, r) => s + r.qaCount, 0);
  // Подписки: mid платят 60₾/мес, pro 120₾/мес
  const platformRevenue = activeNow.filter(d => d.tier === 'mid').length * 60
                        + activeNow.filter(d => d.tier === 'pro').length * 120;

  const report: MonthReport = {
    month, label,
    orders: orderCount,
    completed: completed.length,
    clientRefused: refused,
    driverNoShow: noShow,
    noBids,
    convRate: Math.round(completed.length / Math.max(orderCount, 1) * 100),
    avgDealPrice: avgDeal,
    dumpingPct,
    activeDrivers: activeNow.length,
    driversLeft: churned.length,
    newDrivers,
    repeatClients: newRepeatClients,
    avgRating,
    totalQA,
    platformRevenue,
    totalPaidOut,
  };

  process.stdout.write(
    ` → ${completed.length}/${orderCount} (${report.convRate}%) | ${avgDeal}₾ | демпинг ${dumpingPct}% | ушло ${churned.length}`
  );

  return report;
}

// ─── PLATFORM AGENT — квартальный анализ (DeepSeek R1) ───────────────────────

async function platformAgent(
  quarter: number,
  qReports: MonthReport[],
  allResults: OrderResult[],
  rules: PlatformRules,
  drivers: Driver[],
): Promise<void> {
  console.log(`\n\n  🧠 Platform Agent [DeepSeek R1] — Q${quarter} анализ...`);

  const totalOrders    = qReports.reduce((s, m) => s + m.orders, 0);
  const totalCompleted = qReports.reduce((s, m) => s + m.completed, 0);
  const totalRefused   = qReports.reduce((s, m) => s + m.clientRefused, 0);
  const totalNoShow    = qReports.reduce((s, m) => s + m.driverNoShow, 0);
  const totalNoBids    = qReports.reduce((s, m) => s + m.noBids, 0);
  const totalChurned   = qReports.reduce((s, m) => s + m.driversLeft, 0);
  const avgConv        = Math.round(totalCompleted / Math.max(totalOrders, 1) * 100);
  const avgPrice       = Math.round(qReports.filter(m => m.avgDealPrice > 0).reduce((s, m) => s + m.avgDealPrice, 0) / Math.max(qReports.filter(m => m.avgDealPrice > 0).length, 1));
  const avgDumping     = Math.round(qReports.reduce((s, m) => s + m.dumpingPct, 0) / qReports.length);
  const totalRevenue   = qReports.reduce((s, m) => s + m.platformRevenue, 0);
  const totalPaidOut   = qReports.reduce((s, m) => s + m.totalPaidOut, 0);

  // Топ проблемы по категориям
  const catStats: Record<string, { orders: number; completed: number; avgPrice: number }> = {};
  const qMonths = qReports.map(r => r.month);
  const qResults = allResults.filter(r => qMonths.includes(r.month));
  for (const cat of CATEGORIES) {
    const catR = qResults.filter(r => r.category === cat);
    const catC = catR.filter(r => r.outcome === 'completed');
    catStats[cat] = {
      orders: catR.length,
      completed: catC.length,
      avgPrice: catC.length ? Math.round(catC.reduce((s, r) => s + r.dealPrice, 0) / catC.length) : 0,
    };
  }

  const sys = `Ты Platform Agent — AI-директор mushebi.ge.
Видишь ВСЕ данные платформы. Принимаешь решения которые РЕАЛЬНО меняют правила системы.
Твои решения влияют на следующий квартал через platform_rules.`;

  const msg = `КВАРТАЛ Q${quarter} — ДАННЫЕ:

Заказы: ${totalOrders} | Сделки: ${totalCompleted} (${avgConv}%) | Отказы клиентов: ${totalRefused} | Нет ставок: ${totalNoBids}
Исполнители не вышли: ${totalNoShow} | Ушли с платформы: ${totalChurned}
Средняя цена сделки: ${avgPrice}₾ | Демпинг: ${avgDumping}%
Выручка платформы (подписки): ${totalRevenue}₾ | Выплачено исполнителям: ${totalPaidOut}₾

По категориям:
${Object.entries(catStats).map(([cat, s]) => `  ${cat}: ${s.orders} заказов, ${s.completed} сделок, ${s.avgPrice}₾ ср.цена`).join('\n')}

Текущие минимальные цены: ${Object.entries(rules.floors).map(([c, p]) => `${c}:${p}₾`).join(', ')}

ЗАДАЧА:
1. Назови ТОП-3 проблемы этого квартала с цифрами
2. Предложи новые минимальные цены для каждой категории (JSON формат)
3. Что нужно изменить в поведении агентов?
4. Прогноз на следующий квартал`;

  const analysis = await llm(M.reasoning, sys, msg, 700);

  console.log(`\n  ┌─ 🧠 Platform Agent Q${quarter}`);
  analysis.split('\n').filter(l => l.trim()).slice(0, 12).forEach(l =>
    console.log(`  │  ${l.slice(0, 88)}`)
  );
  console.log(`  └${'─'.repeat(60)}`);

  // Извлекаем новые полы цен из ответа и обновляем rules
  for (const cat of CATEGORIES) {
    const pattern = new RegExp(`${cat}[^\\d]*(\\d{2,3})`, 'i');
    const match = analysis.match(pattern);
    if (match) {
      const newFloor = parseInt(match[1]);
      if (newFloor > 30 && newFloor < 400) {
        rules.floors[cat] = newFloor;
      }
    }
  }
  rules.updatedQ = quarter;
  rules.reason = analysis.slice(0, 200);

  console.log(`  📏 Обновлённые полы: ${Object.entries(rules.floors).map(([c, p]) => `${c}:${p}₾`).join(' | ')}`);
}

// ─── MARKET INTELLIGENCE — полугодие ─────────────────────────────────────────

async function marketIntelligence(
  half: number,
  reports: MonthReport[],
  results: OrderResult[],
  drivers: Driver[],
) {
  console.log(`\n\n${'═'.repeat(62)}`);
  console.log(`  📊 MARKET INTELLIGENCE [DeepSeek R1] — ${half === 1 ? 'H1' : 'H2'} 2026`);
  console.log('═'.repeat(62));

  const totalOrders    = reports.reduce((s, m) => s + m.orders, 0);
  const totalCompleted = reports.reduce((s, m) => s + m.completed, 0);
  const totalRevenue   = reports.reduce((s, m) => s + m.platformRevenue, 0);
  const totalPaidOut   = reports.reduce((s, m) => s + m.totalPaidOut, 0);
  const totalRepeat    = reports.reduce((s, m) => s + m.repeatClients, 0);
  const totalChurned   = reports.reduce((s, m) => s + m.driversLeft, 0);

  const topDrivers = [...drivers]
    .filter(d => d.completedOrders > 0)
    .sort((a, b) => b.totalEarned - a.totalEarned)
    .slice(0, 5);

  const bottomDrivers = [...drivers]
    .filter(d => d.completedOrders > 0)
    .sort((a, b) => a.totalEarned - b.totalEarned)
    .slice(0, 3);

  const sys = `Ты Market Intelligence Agent mushebi.ge. Анализируй данные глубоко.
Цель: найти инсайты которые помогут ВСЕМ зарабатывать больше.`;

  const msg = `${half === 1 ? 'Первое' : 'Второе'} полугодие 2026:

ЭКОНОМИКА:
- Заказов: ${totalOrders} | Сделок: ${totalCompleted} (${Math.round(totalCompleted/Math.max(totalOrders,1)*100)}%)
- Выручка платформы (подписки): ${totalRevenue}₾
- Выплачено исполнителям: ${totalPaidOut}₾
- Повторных клиентов: ${totalRepeat}
- Ушло исполнителей: ${totalChurned}

ТОП-5 ЗАРАБАТЫВАЮТ:
${topDrivers.map((d, i) => `${i+1}. ${d.name} [${d.lang}/${d.tier}] — ${d.totalEarned}₾, ${d.completedOrders} заказов, рейтинг ${d.rating.toFixed(1)}, слушал AI: ${d.listenedToAgent}x, игнорировал: ${d.ignoredAgent}x`).join('\n')}

АУТСАЙДЕРЫ:
${bottomDrivers.map(d => `• ${d.name} — ${d.totalEarned}₾, ${d.completedOrders} заказов, рейтинг ${d.rating.toFixed(1)}, слушал AI: ${d.listenedToAgent}x`).join('\n')}

Ответь на:
1. Почему топ зарабатывает больше? Корреляция с рейтингом/опытом/следованием AI?
2. Почему клиенты уходят не завершив заказ?
3. Что делать с оттоком исполнителей?
4. Прогноз на следующие 6 месяцев`;

  const analysis = await llm(M.reasoning, sys, msg, 800);
  console.log(`\n  ${analysis.split('\n').filter(l => l.trim()).slice(0, 16).join('\n  ')}`);
}

// ─── ГОДОВОЙ ОТЧЁТ ────────────────────────────────────────────────────────────

function printAnnualReport(reports: MonthReport[], results: OrderResult[], drivers: Driver[], rules: PlatformRules) {
  console.log(`\n\n${'═'.repeat(62)}`);
  console.log('  ГОДОВОЙ ОТЧЁТ mushebi.ge — 2026');
  console.log('═'.repeat(62));

  // Квартальная динамика
  console.log('\n  📈 ДИНАМИКА ПО КВАРТАЛАМ:');
  console.log(`  ${'Q'.padEnd(4)} ${'Заказов'.padEnd(9)} ${'Сделок'.padEnd(9)} ${'Конв.'.padEnd(7)} ${'Цена'.padEnd(7)} ${'Демп.'.padEnd(7)} ${'Ушло'.padEnd(6)} ${'Рейт.'}`);
  console.log(`  ${'─'.repeat(60)}`);

  for (let q = 1; q <= 4; q++) {
    const qR = reports.filter(m => m.month >= (q-1)*3+1 && m.month <= q*3);
    if (!qR.length) continue;
    const orders  = qR.reduce((s, m) => s + m.orders, 0);
    const done    = qR.reduce((s, m) => s + m.completed, 0);
    const conv    = Math.round(done / Math.max(orders, 1) * 100);
    const price   = Math.round(qR.filter(m => m.avgDealPrice > 0).reduce((s, m) => s + m.avgDealPrice, 0) / Math.max(qR.filter(m => m.avgDealPrice > 0).length, 1));
    const dump    = Math.round(qR.reduce((s, m) => s + m.dumpingPct, 0) / qR.length);
    const churn   = qR.reduce((s, m) => s + m.driversLeft, 0);
    const rating  = (qR.reduce((s, m) => s + m.avgRating, 0) / qR.length).toFixed(1);
    console.log(`  Q${q}   ${String(orders).padEnd(9)} ${String(done).padEnd(9)} ${(conv+'%').padEnd(7)} ${(price+'₾').padEnd(7)} ${(dump+'%').padEnd(7)} ${String(churn).padEnd(6)} ${rating}/5`);
  }

  // Типы исходов
  console.log('\n  📋 ИСХОДЫ ЗАКАЗОВ ЗА ГОД:');
  const completed = results.filter(r => r.outcome === 'completed').length;
  const refused   = results.filter(r => r.outcome === 'client_refused').length;
  const noShow    = results.filter(r => r.outcome === 'driver_no_show').length;
  const noBids    = results.filter(r => r.outcome === 'no_bids').length;
  const total     = results.length;
  console.log(`  ✅ Завершено:              ${completed} (${Math.round(completed/total*100)}%)`);
  console.log(`  ❌ Клиент отказался:       ${refused} (${Math.round(refused/total*100)}%)`);
  console.log(`  👻 Исполнитель не вышел:   ${noShow} (${Math.round(noShow/total*100)}%)`);
  console.log(`  📭 Нет ставок:             ${noBids} (${Math.round(noBids/total*100)}%)`);

  // Экономика
  const totalPaid    = reports.reduce((s, m) => s + m.totalPaidOut, 0);
  const totalRevenue = reports.reduce((s, m) => s + m.platformRevenue, 0);
  const totalRepeat  = reports.reduce((s, m) => s + m.repeatClients, 0);
  const totalChurned = reports.reduce((s, m) => s + m.driversLeft, 0);
  const activeEnd    = drivers.filter(d => d.active).length;
  const avgMonthly   = Math.round(totalPaid / Math.max(drivers.filter(d => d.completedOrders > 0).length, 1) / 12);

  console.log('\n  💰 ЭКОНОМИКА ГОДА:');
  console.log(`  Выплачено исполнителям:  ${totalPaid}₾`);
  console.log(`  Выручка платформы:       ${totalRevenue}₾ (подписки)`);
  console.log(`  Ср. заработок/мес:       ${avgMonthly}₾`);
  console.log(`  Повторных клиентов:      ${totalRepeat}`);
  console.log(`  Ушло исполнителей:       ${totalChurned} (осталось ${activeEnd}/100)`);

  // Топ и аутсайдеры
  const sorted = [...drivers].filter(d => d.completedOrders > 0).sort((a, b) => b.totalEarned - a.totalEarned);
  console.log('\n  🏆 ТОП-5 ИСПОЛНИТЕЛЕЙ:');
  sorted.slice(0, 5).forEach((d, i) => {
    const ratio = d.listenedToAgent + d.ignoredAgent > 0
      ? Math.round(d.listenedToAgent / (d.listenedToAgent + d.ignoredAgent) * 100) : 0;
    console.log(`  ${i+1}. ${d.name.padEnd(24)} ${d.totalEarned}₾ | ${d.completedOrders} заказов | ${d.rating.toFixed(1)}⭐ | AI-доверие: ${ratio}%`);
  });

  console.log('\n  📉 АУТСАЙДЕРЫ (ушли):');
  drivers.filter(d => !d.active).slice(0, 5).forEach(d => {
    console.log(`  • ${d.name.padEnd(24)} Причина: ${d.leftReason}`);
  });

  // Корреляция: следование AI совету → заработок
  const followedGroup  = drivers.filter(d => d.listenedToAgent > d.ignoredAgent && d.completedOrders > 0);
  const ignoredGroup   = drivers.filter(d => d.ignoredAgent > d.listenedToAgent && d.completedOrders > 0);
  const followedAvg    = followedGroup.length ? Math.round(followedGroup.reduce((s, d) => s + d.totalEarned, 0) / followedGroup.length) : 0;
  const ignoredAvg     = ignoredGroup.length  ? Math.round(ignoredGroup.reduce((s, d) => s + d.totalEarned, 0) / ignoredGroup.length)  : 0;

  console.log('\n  🤖 ЭФФЕКТ AI-АГЕНТОВ:');
  console.log(`  Следовали совету агента:  ${followedGroup.length} чел → ср. заработок ${followedAvg}₾`);
  console.log(`  Игнорировали агента:      ${ignoredGroup.length} чел → ср. заработок ${ignoredAvg}₾`);
  console.log(`  Разница:                  ${followedAvg - ignoredAvg}₾ (${followedAvg > ignoredAvg ? 'агент помогает ✅' : 'агент не помогает ❌'})`);

  // Финальные правила
  console.log('\n  📏 ФИНАЛЬНЫЕ ПРАВИЛА ПЛАТФОРМЫ (после 4 квартальных анализов):');
  Object.entries(rules.floors).forEach(([cat, price]) => {
    console.log(`  ${cat.padEnd(15)} минимум ${price}₾`);
  });

  // Главные выводы
  console.log('\n  🎯 ГЛАВНЫЕ ВЫВОДЫ ДЛЯ СТРАТЕГИИ:');
  if (avgMonthly < 100) console.log('  ⚠️  Средний заработок < 100₾/мес — экономика не сходится');
  if (totalChurned > 20) console.log(`  ⚠️  Высокий отток: ${totalChurned} ушло — нужна программа удержания`);
  if (Math.round(refused/total*100) > 20) console.log(`  ⚠️  ${Math.round(refused/total*100)}% клиентов отказываются — ставки слишком высоки или нет доверия`);
  if (totalRepeat > 30) console.log(`  ✅ ${totalRepeat} повторных клиентов — лояльность растёт`);
  if (followedAvg > ignoredAvg * 1.2) console.log('  ✅ AI-агенты дают +20% к заработку — усилить обучение');

  console.log(`\n${'═'.repeat(62)}\n`);
}

// ─── MAIN ─────────────────────────────────────────────────────────────────────

async function main() {
  console.log(`\n${'═'.repeat(62)}`);
  console.log('  MUSHEBI.GE — ГОДОВАЯ СИМУЛЯЦИЯ v2');
  console.log('  500 заказов | 100 исполнителей | 12 типов событий');
  console.log(`${'═'.repeat(62)}`);
  console.log(`  ${M.fast} — советники`);
  console.log(`  ${M.reasoning} — Platform Agent`);
  console.log(`  ${M.cheap} — Growth Agent`);

  if (!process.env.OPENROUTER_API_KEY) {
    console.error('\n❌ OPENROUTER_API_KEY не задан'); process.exit(1);
  }

  const drivers = buildDrivers();
  const rules: PlatformRules = {
    floors: { moving: 100, plumbing: 80, cleaning: 60, electrical: 90, assembly: 65 },
    updatedQ: 0, reason: 'начальные значения',
  };
  const repeatClients = new Set<string>();
  const allResults: OrderResult[] = [];
  const allReports: MonthReport[] = [];

  // LLM только для репрезентативной выборки чтобы не тратить весь бюджет
  const USE_LLM_MONTHS = new Set([1, 3, 6, 9, 12]); // ключевые месяцы

  for (let month = 1; month <= 12; month++) {
    const useLLM = USE_LLM_MONTHS.has(month);
    const report = await simulateMonth(month, drivers, rules, repeatClients, allResults, useLLM);
    allReports.push(report);

    // Квартальный Platform Agent
    if (month % 3 === 0) {
      const qReports = allReports.slice(-3);
      await platformAgent(month / 3, qReports, allResults, rules, drivers);
    }

    // Полугодовой Market Intelligence
    if (month === 6 || month === 12) {
      const halfReports = allReports.slice(month === 6 ? 0 : 6);
      await marketIntelligence(month === 6 ? 1 : 2, halfReports, allResults, drivers);
    }

    await sleep(100);
  }

  printAnnualReport(allReports, allResults, drivers, rules);
}

main().catch(err => { console.error('\n❌', err.message); process.exit(1); });
