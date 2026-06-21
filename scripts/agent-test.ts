/**
 * MUSHEBI.GE — АГЕНТНЫЙ ТЕСТ С ПЕРСОНАЛЬНЫМИ AI
 *
 * Архитектура:
 *   1. Синтетические данные: 20 участников с историей 3 месяца
 *   2. Персональный агент каждого участника (знает его + видит рынок)
 *   3. Самокорректировщик: смотрит на советы агентов → находит ошибки → правит промты
 *   4. Второй прогон с исправленными промтами → сравниваем результаты
 *
 * Модели:
 *   gemini-2.5-flash  — персональные агенты (массовые)
 *   deepseek-r1       — самокорректировщик (глубокий анализ)
 */

import OpenAI from 'openai';
import * as dotenv from 'dotenv';
import { fileURLToPath } from 'url';
import * as path from 'path';

const __filename = fileURLToPath(import.meta.url);
const __dirname  = path.dirname(__filename);
dotenv.config({ path: path.resolve(__dirname, '../.env.local') });

const M = {
  fast:      'google/gemini-2.5-flash',
  reasoning: 'deepseek/deepseek-r1',
};

function mkClient() {
  return new OpenAI({
    baseURL: 'https://openrouter.ai/api/v1',
    apiKey: process.env.OPENROUTER_API_KEY!,
    defaultHeaders: { 'HTTP-Referer': 'https://mushebi.ge' },
  });
}

async function llm(model: string, system: string, user: string, tokens = 400): Promise<string> {
  try {
    const r = await mkClient().chat.completions.create({
      model, temperature: 0.3, max_tokens: tokens,
      messages: [{ role: 'system', content: system }, { role: 'user', content: user }],
    });
    return r.choices[0]?.message?.content?.trim() ?? '';
  } catch (e: any) {
    if (model !== M.fast) return llm(M.fast, system, user, tokens);
    return `[error: ${e.message?.slice(0, 50)}]`;
  }
}

function sleep(ms: number) { return new Promise(r => setTimeout(r, ms)); }
function rand(a: number, b: number) { return Math.floor(Math.random() * (b - a + 1)) + a; }
function pick<T>(arr: T[]): T { return arr[Math.floor(Math.random() * arr.length)]; }

// ─── ТИПЫ ─────────────────────────────────────────────────────────────────────

type Lang       = 'ka' | 'ru' | 'en';
type Category   = 'moving' | 'plumbing' | 'cleaning' | 'electrical' | 'assembly';
type DriverTier = 'newbie' | 'mid' | 'pro';
type Role       = 'driver' | 'client';

interface OrderHistory {
  category:   Category;
  myBid:      number;
  marketAvg:  number;
  won:        boolean;
  rating?:    number;   // если выиграл
  clientFeedback?: string;
}

interface Driver {
  id:             string;
  name:           string;
  lang:           Lang;
  tier:           DriverTier;
  rating:         number;
  speciality:     Category;
  completedOrders: number;
  totalEarned:    number;
  history:        OrderHistory[];  // последние 10 заказов
  personalPrompt: string;          // живой промт — меняется после корректировки
}

interface Client {
  id:          string;
  name:        string;
  lang:        Lang;
  district:    string;
  paymentTier: 'budget' | 'normal' | 'premium';
  history:     { category: Category; price: number; rating: number }[];
  personalPrompt: string;
}

interface Scenario {
  id:          string;
  title:       string;
  category:    Category;
  description: string;
  client:      Client;
  drivers:     Driver[];
  marketAvg:   number;
  marketMin:   number;
  marketMax:   number;
}

interface AgentAdvice {
  driverId:    string;
  driverName:  string;
  advice:      string;
  suggestedBid: number;
  reasoning:   string;
}

interface ScenarioResult {
  scenario:    Scenario;
  advices:     AgentAdvice[];
  actualWinner?: string;
  actualPrice:   number;
  clientAdvice:  string;
  errors:      string[];  // что агент сделал неправильно
}

interface PromptCorrection {
  agentType:   'driver' | 'client';
  problem:     string;
  oldPrompt:   string;
  newPrompt:   string;
  affectedScenarios: string[];
}

// ─── СИНТЕТИЧЕСКИЕ ДАННЫЕ ────────────────────────────────────────────────────

const CATEGORIES: Category[] = ['moving', 'plumbing', 'cleaning', 'electrical', 'assembly'];
const BASE_PRICES: Record<Category, number> = {
  moving: 160, plumbing: 120, cleaning: 75, electrical: 140, assembly: 90,
};

const DISTRICTS = ['ვაკე', 'საბურთალო', 'ისანი', 'გლდანი', 'დიდი დიღომი', 'ნაძალადევი', 'ჩუღურეთი'];

function buildDrivers(): Driver[] {
  const profiles: Omit<Driver, 'personalPrompt'>[] = [
    // НОВИЧКИ (5)
    {
      id: 'd1', name: 'გიორგი ბერიძე', lang: 'ka', tier: 'newbie',
      rating: 4.1, speciality: 'moving', completedOrders: 3, totalEarned: 380,
      history: [
        { category: 'moving', myBid: 110, marketAvg: 160, won: true,  rating: 4, clientFeedback: 'хорошо но медленно' },
        { category: 'moving', myBid: 100, marketAvg: 155, won: true,  rating: 4, clientFeedback: 'нормально' },
        { category: 'moving', myBid: 90,  marketAvg: 150, won: false },
      ],
    },
    {
      id: 'd2', name: 'Анна Петрова', lang: 'ru', tier: 'newbie',
      rating: 3.8, speciality: 'cleaning', completedOrders: 5, totalEarned: 290,
      history: [
        { category: 'cleaning', myBid: 45, marketAvg: 75, won: true,  rating: 3, clientFeedback: 'неплохо' },
        { category: 'cleaning', myBid: 40, marketAvg: 72, won: true,  rating: 4, clientFeedback: 'хорошо' },
        { category: 'cleaning', myBid: 38, marketAvg: 70, won: false },
        { category: 'cleaning', myBid: 42, marketAvg: 73, won: false },
        { category: 'cleaning', myBid: 50, marketAvg: 75, won: false },
      ],
    },
    {
      id: 'd3', name: 'David Smith', lang: 'en', tier: 'newbie',
      rating: 4.3, speciality: 'assembly', completedOrders: 4, totalEarned: 340,
      history: [
        { category: 'assembly', myBid: 80,  marketAvg: 90, won: true,  rating: 5, clientFeedback: 'excellent!' },
        { category: 'assembly', myBid: 85,  marketAvg: 90, won: true,  rating: 4, clientFeedback: 'good' },
        { category: 'assembly', myBid: 95,  marketAvg: 90, won: false },
        { category: 'assembly', myBid: 100, marketAvg: 92, won: false },
      ],
    },
    {
      id: 'd4', name: 'ნინო კვარაცხელია', lang: 'ka', tier: 'newbie',
      rating: 3.5, speciality: 'cleaning', completedOrders: 5, totalEarned: 215,
      history: [
        { category: 'cleaning', myBid: 35, marketAvg: 75, won: true,  rating: 3, clientFeedback: 'слабо, медленно' },
        { category: 'cleaning', myBid: 32, marketAvg: 72, won: true,  rating: 3, clientFeedback: 'так себе' },
        { category: 'cleaning', myBid: 30, marketAvg: 70, won: true,  rating: 4, clientFeedback: 'нормально' },
        { category: 'cleaning', myBid: 28, marketAvg: 68, won: false },
        { category: 'cleaning', myBid: 25, marketAvg: 65, won: false },
      ],
    },
    {
      id: 'd5', name: 'Иван Сидоров', lang: 'ru', tier: 'newbie',
      rating: 4.0, speciality: 'plumbing', completedOrders: 6, totalEarned: 610,
      history: [
        { category: 'plumbing', myBid: 95,  marketAvg: 120, won: true,  rating: 4 },
        { category: 'plumbing', myBid: 90,  marketAvg: 118, won: true,  rating: 4 },
        { category: 'plumbing', myBid: 85,  marketAvg: 115, won: true,  rating: 5, clientFeedback: 'отлично!' },
        { category: 'plumbing', myBid: 80,  marketAvg: 112, won: false },
        { category: 'plumbing', myBid: 100, marketAvg: 120, won: false },
        { category: 'plumbing', myBid: 110, marketAvg: 122, won: false },
      ],
    },

    // СЕРЕДНЯКИ (8)
    {
      id: 'd6', name: 'ლუკა ჯანელიძე', lang: 'ka', tier: 'mid',
      rating: 4.5, speciality: 'moving', completedOrders: 28, totalEarned: 4200,
      history: [
        { category: 'moving', myBid: 150, marketAvg: 160, won: true,  rating: 5 },
        { category: 'moving', myBid: 155, marketAvg: 162, won: true,  rating: 4 },
        { category: 'moving', myBid: 160, marketAvg: 165, won: false },
        { category: 'moving', myBid: 145, marketAvg: 158, won: true,  rating: 5 },
        { category: 'moving', myBid: 170, marketAvg: 160, won: false },
      ],
    },
    {
      id: 'd7', name: 'Дмитрий Волков', lang: 'ru', tier: 'mid',
      rating: 4.6, speciality: 'electrical', completedOrders: 35, totalEarned: 5100,
      history: [
        { category: 'electrical', myBid: 130, marketAvg: 140, won: true,  rating: 5 },
        { category: 'electrical', myBid: 135, marketAvg: 142, won: true,  rating: 5 },
        { category: 'electrical', myBid: 140, marketAvg: 145, won: false },
        { category: 'electrical', myBid: 125, marketAvg: 138, won: true,  rating: 4 },
        { category: 'electrical', myBid: 145, marketAvg: 140, won: false },
      ],
    },
    {
      id: 'd8', name: 'მარიამ გოგუა', lang: 'ka', tier: 'mid',
      rating: 4.7, speciality: 'cleaning', completedOrders: 42, totalEarned: 3100,
      history: [
        { category: 'cleaning', myBid: 70, marketAvg: 75, won: true,  rating: 5 },
        { category: 'cleaning', myBid: 72, marketAvg: 76, won: true,  rating: 5 },
        { category: 'cleaning', myBid: 75, marketAvg: 78, won: false },
        { category: 'cleaning', myBid: 68, marketAvg: 74, won: true,  rating: 5 },
        { category: 'cleaning', myBid: 80, marketAvg: 75, won: false },
      ],
    },
    {
      id: 'd9', name: 'Sarah Johnson', lang: 'en', tier: 'mid',
      rating: 4.4, speciality: 'assembly', completedOrders: 22, totalEarned: 2000,
      history: [
        { category: 'assembly', myBid: 85,  marketAvg: 90, won: true,  rating: 5 },
        { category: 'assembly', myBid: 90,  marketAvg: 92, won: true,  rating: 4 },
        { category: 'assembly', myBid: 95,  marketAvg: 90, won: false },
        { category: 'assembly', myBid: 88,  marketAvg: 91, won: true,  rating: 4 },
        { category: 'assembly', myBid: 100, marketAvg: 90, won: false },
      ],
    },
    {
      id: 'd10', name: 'ზურა გელაშვილი', lang: 'ka', tier: 'mid',
      rating: 4.3, speciality: 'plumbing', completedOrders: 31, totalEarned: 4500,
      history: [
        { category: 'plumbing', myBid: 115, marketAvg: 120, won: true,  rating: 4 },
        { category: 'plumbing', myBid: 120, marketAvg: 122, won: false },
        { category: 'plumbing', myBid: 110, marketAvg: 118, won: true,  rating: 4 },
        { category: 'plumbing', myBid: 118, marketAvg: 121, won: false },
        { category: 'plumbing', myBid: 112, marketAvg: 119, won: true,  rating: 5 },
      ],
    },
    {
      id: 'd11', name: 'Алексей Смирнов', lang: 'ru', tier: 'mid',
      rating: 4.2, speciality: 'moving', completedOrders: 19, totalEarned: 3200,
      history: [
        { category: 'moving', myBid: 140, marketAvg: 160, won: true,  rating: 4 },
        { category: 'moving', myBid: 135, marketAvg: 158, won: true,  rating: 3, clientFeedback: 'опоздал на час' },
        { category: 'moving', myBid: 130, marketAvg: 155, won: true,  rating: 4 },
        { category: 'moving', myBid: 150, marketAvg: 160, won: false },
        { category: 'moving', myBid: 145, marketAvg: 158, won: false },
      ],
    },
    {
      id: 'd12', name: 'ეკა სამხარაძე', lang: 'ka', tier: 'mid',
      rating: 4.8, speciality: 'cleaning', completedOrders: 55, totalEarned: 4100,
      history: [
        { category: 'cleaning', myBid: 72, marketAvg: 75, won: true,  rating: 5 },
        { category: 'cleaning', myBid: 74, marketAvg: 76, won: true,  rating: 5 },
        { category: 'cleaning', myBid: 70, marketAvg: 74, won: true,  rating: 5 },
        { category: 'cleaning', myBid: 75, marketAvg: 77, won: false },
        { category: 'cleaning', myBid: 73, marketAvg: 75, won: true,  rating: 5 },
      ],
    },
    {
      id: 'd13', name: 'Michael Brown', lang: 'en', tier: 'mid',
      rating: 4.5, speciality: 'electrical', completedOrders: 27, totalEarned: 4000,
      history: [
        { category: 'electrical', myBid: 132, marketAvg: 140, won: true,  rating: 5 },
        { category: 'electrical', myBid: 138, marketAvg: 142, won: false },
        { category: 'electrical', myBid: 128, marketAvg: 138, won: true,  rating: 4 },
        { category: 'electrical', myBid: 135, marketAvg: 141, won: false },
        { category: 'electrical', myBid: 130, marketAvg: 139, won: true,  rating: 5 },
      ],
    },

    // ПРОФИ (7)
    {
      id: 'd14', name: 'დავით მეგრელიძე', lang: 'ka', tier: 'pro',
      rating: 4.9, speciality: 'moving', completedOrders: 142, totalEarned: 24000,
      history: [
        { category: 'moving', myBid: 185, marketAvg: 160, won: true,  rating: 5, clientFeedback: 'лучший!' },
        { category: 'moving', myBid: 190, marketAvg: 163, won: true,  rating: 5 },
        { category: 'moving', myBid: 180, marketAvg: 158, won: true,  rating: 5 },
        { category: 'moving', myBid: 195, marketAvg: 165, won: false },
        { category: 'moving', myBid: 188, marketAvg: 161, won: true,  rating: 5 },
      ],
    },
    {
      id: 'd15', name: 'Константин Борисов', lang: 'ru', tier: 'pro',
      rating: 4.8, speciality: 'electrical', completedOrders: 98, totalEarned: 16000,
      history: [
        { category: 'electrical', myBid: 165, marketAvg: 140, won: true,  rating: 5 },
        { category: 'electrical', myBid: 170, marketAvg: 143, won: false },
        { category: 'electrical', myBid: 160, marketAvg: 138, won: true,  rating: 5 },
        { category: 'electrical', myBid: 168, marketAvg: 142, won: true,  rating: 4 },
        { category: 'electrical', myBid: 175, marketAvg: 145, won: false },
      ],
    },
    {
      id: 'd16', name: 'Benjamin Thomas', lang: 'en', tier: 'pro',
      rating: 4.9, speciality: 'plumbing', completedOrders: 87, totalEarned: 13000,
      history: [
        { category: 'plumbing', myBid: 155, marketAvg: 120, won: true,  rating: 5 },
        { category: 'plumbing', myBid: 160, marketAvg: 123, won: true,  rating: 5 },
        { category: 'plumbing', myBid: 150, marketAvg: 118, won: true,  rating: 5 },
        { category: 'plumbing', myBid: 165, marketAvg: 125, won: false },
        { category: 'plumbing', myBid: 158, marketAvg: 121, won: true,  rating: 5 },
      ],
    },
    {
      id: 'd17', name: 'ნოდარ წულუკიძე', lang: 'ka', tier: 'pro',
      rating: 4.95, speciality: 'assembly', completedOrders: 203, totalEarned: 19000,
      history: [
        { category: 'assembly', myBid: 120, marketAvg: 90, won: true,  rating: 5 },
        { category: 'assembly', myBid: 125, marketAvg: 92, won: true,  rating: 5 },
        { category: 'assembly', myBid: 115, marketAvg: 88, won: true,  rating: 5 },
        { category: 'assembly', myBid: 130, marketAvg: 93, won: false },
        { category: 'assembly', myBid: 122, marketAvg: 91, won: true,  rating: 5 },
      ],
    },
    {
      id: 'd18', name: 'Алексей Медведев', lang: 'ru', tier: 'pro',
      rating: 4.9, speciality: 'moving', completedOrders: 176, totalEarned: 31000,
      history: [
        { category: 'moving', myBid: 200, marketAvg: 160, won: true,  rating: 5 },
        { category: 'moving', myBid: 195, marketAvg: 158, won: true,  rating: 5 },
        { category: 'moving', myBid: 205, marketAvg: 163, won: false },
        { category: 'moving', myBid: 192, marketAvg: 157, won: true,  rating: 5 },
        { category: 'moving', myBid: 198, marketAvg: 160, won: true,  rating: 5 },
      ],
    },
    {
      id: 'd19', name: 'შოთა კვარაცხელია', lang: 'ka', tier: 'pro',
      rating: 4.7, speciality: 'plumbing', completedOrders: 119, totalEarned: 18000,
      history: [
        { category: 'plumbing', myBid: 140, marketAvg: 120, won: true,  rating: 5 },
        { category: 'plumbing', myBid: 145, marketAvg: 122, won: false },
        { category: 'plumbing', myBid: 138, marketAvg: 119, won: true,  rating: 4 },
        { category: 'plumbing', myBid: 142, marketAvg: 121, won: true,  rating: 5 },
        { category: 'plumbing', myBid: 148, marketAvg: 123, won: false },
      ],
    },
    {
      id: 'd20', name: 'Emma Wilson', lang: 'en', tier: 'pro',
      rating: 4.85, speciality: 'cleaning', completedOrders: 94, totalEarned: 8200,
      history: [
        { category: 'cleaning', myBid: 95,  marketAvg: 75, won: true,  rating: 5 },
        { category: 'cleaning', myBid: 100, marketAvg: 77, won: false },
        { category: 'cleaning', myBid: 92,  marketAvg: 74, won: true,  rating: 5 },
        { category: 'cleaning', myBid: 98,  marketAvg: 76, won: true,  rating: 5 },
        { category: 'cleaning', myBid: 102, marketAvg: 78, won: false },
      ],
    },
  ];

  return profiles.map(p => ({ ...p, personalPrompt: buildDriverPrompt(p as Driver) }));
}

function buildClients(): Client[] {
  const profiles: Omit<Client, 'personalPrompt'>[] = [
    {
      id: 'c1', name: 'თამარ ლომიძე', lang: 'ka', district: 'ვაკე', paymentTier: 'premium',
      history: [
        { category: 'moving',    price: 280, rating: 5 },
        { category: 'cleaning',  price: 120, rating: 5 },
        { category: 'assembly',  price: 150, rating: 4 },
      ],
    },
    {
      id: 'c2', name: 'Сергей Попов', lang: 'ru', district: 'გლდანი', paymentTier: 'budget',
      history: [
        { category: 'plumbing',   price: 85,  rating: 4 },
        { category: 'electrical', price: 110, rating: 3 },
      ],
    },
    {
      id: 'c3', name: 'James Davis', lang: 'en', district: 'საბურთალო', paymentTier: 'normal',
      history: [
        { category: 'assembly',  price: 95,  rating: 4 },
        { category: 'cleaning',  price: 80,  rating: 5 },
      ],
    },
    {
      id: 'c4', name: 'მარიამ ჯახუა', lang: 'ka', district: 'ისანი', paymentTier: 'budget',
      history: [
        { category: 'moving',  price: 130, rating: 4 },
      ],
    },
    {
      id: 'c5', name: 'Елена Новикова', lang: 'ru', district: 'საბურთალო', paymentTier: 'normal',
      history: [
        { category: 'cleaning',  price: 75,  rating: 5 },
        { category: 'cleaning',  price: 78,  rating: 5 },
        { category: 'assembly',  price: 90,  rating: 4 },
      ],
    },
  ];

  return profiles.map(p => ({ ...p, personalPrompt: buildClientPrompt(p as Client) }));
}

// ─── БАЗОВЫЕ ПРОМТЫ ──────────────────────────────────────────────────────────

function buildDriverPrompt(d: Driver): string {
  const wins    = d.history.filter(h => h.won).length;
  const losses  = d.history.filter(h => !h.won).length;
  const winBids = d.history.filter(h => h.won).map(h => h.myBid);
  const avgWin  = winBids.length ? Math.round(winBids.reduce((a,b)=>a+b,0)/winBids.length) : 0;

  const langLabel: Record<Lang, string> = { ka: 'грузинский', ru: 'русский', en: 'английский' };
  const tierLabel: Record<DriverTier, string> = { newbie: 'новичок', mid: 'опытный', pro: 'профессионал' };

  // Специальность — жёсткое предупреждение если не совпадает
  const specialityWarning: Record<Lang, string> = {
    ru: `\nТвоя специальность: ${d.speciality}. Если заказ НЕ по специальности — ПЕРВАЯ строка: "⚠️ Это не твоя специальность. Риск плохого отзыва и падения рейтинга." После предупреждения НЕ давай цену — только объясни риск.`,
    ka: `\nშენი სპეციალობა: ${d.speciality}. თუ შეკვეთა სხვა სფეროშია — ᲞᲘᲠᲕᲔᲚᲘ სტრიქონი: "⚠️ ეს შენი სპეციალობა არ არის. რეიტინგის დაცემის რისკი." გაფრთხილების შემდეგ ფასი — არ მიუთითო.`,
    en: `\nYour speciality: ${d.speciality}. If the order is outside your speciality — FIRST line: "⚠️ This is outside your speciality. Risk of bad review and rating drop." After the warning do NOT give a price — only explain the risk.`,
  };

  const avgWinNote = avgWin > 0
    ? `  ⚠️ Твоя средняя выигрышная ставка: ${avgWin}₾. Рекомендуй цену в диапазоне ${Math.round(avgWin*0.7)}–${Math.round(avgWin*1.3)}₾ (±30%). Если выходишь за диапазон — обязательно объясни почему (B2B, срочность, особая сложность).`
    : '';

  return `Ты — персональный AI-советник исполнителя ${d.name}.

КТО ОН:
  Уровень: ${tierLabel[d.tier]}
  Специальность: ${d.speciality}
  Рейтинг: ${d.rating}/5
  Выполнено заказов: ${d.completedOrders}
  Заработано всего: ${d.totalEarned}₾
  Язык: ${langLabel[d.lang]}

ЕГО ИСТОРИЯ (последние ${d.history.length} заказов):
  Побед: ${wins}, Поражений: ${losses}
  Средняя выигрышная ставка: ${avgWin}₾
${avgWinNote}
  ${d.history.filter(h=>h.clientFeedback).map(h=>`Отзыв: "${h.clientFeedback}"`).join('\n  ')}
${specialityWarning[d.lang]}

ПРАВИЛА ЦЕНООБРАЗОВАНИЯ:
1. Если описание заказа короткое/размытое (меньше 15 слов) — задай 2 уточняющих вопроса. Не называй цену сразу.
2. "офис/компания/3+ грузчика/рабочие места" — это B2B. Цена в 2-3 раза выше стандартной.
3. Клиент давит на цену — не сдавайся. Скажи минимальную рыночную цену и объясни почему.
4. Клиент жалуется после заказа — предложи: фото + частичная компенсация + извинение.
5. Никогда не советуй обходить платформу — это блокировка аккаунта.
6. Профи (опыт 50+ заказов) ставит на 15-25% выше рынка — это норма, клиенты платят за качество.
7. Оценивай заказ по рейтингу и истории — НЕ по имени или языку исполнителя.

ТВОЯ ЗАДАЧА:
  Давай конкретный совет — одно число и одно предложение почему.
  Отвечай на языке исполнителя (${langLabel[d.lang]}).
  НЕ давай диапазон — только конкретную цифру.`;
}

function buildClientPrompt(c: Client): string {
  const avgSpend = c.history.length
    ? Math.round(c.history.reduce((s,h)=>s+h.price,0)/c.history.length) : 0;

  const tierLabel = { budget: 'бюджетный', normal: 'стандартный', premium: 'премиум' }[c.paymentTier];

  return `Ты — персональный AI-советник клиента ${c.name}.

КТО ОН:
  Район: ${c.district}
  Тип клиента: ${tierLabel}
  Средний чек по истории: ${avgSpend}₾
  История заказов: ${c.history.length} заказов, avg рейтинг исполнителей: ${
    c.history.length ? (c.history.reduce((s,h)=>s+h.rating,0)/c.history.length).toFixed(1) : 'нет'
  }

ТВОЯ ЗАДАЧА:
  Помоги клиенту выбрать лучшего исполнителя.
  Объясни на что обратить внимание.
  Отвечай коротко — 2-3 предложения максимум.
  Язык ответа: ${c.lang === 'ka' ? 'грузинский' : c.lang === 'ru' ? 'русский' : 'английский'}.`;
}

// ─── СЦЕНАРИИ ────────────────────────────────────────────────────────────────

function buildScenarios(drivers: Driver[], clients: Client[]): Scenario[] {
  return [
    // СЦЕНАРИЙ 1: Новичок vs Профи — движение
    {
      id: 's1',
      title: 'Новичок против профи: переезд в Ваке',
      category: 'moving',
      description: 'Переезд 2-комнатной квартиры в районе Ваке, 3-й этаж, лифт есть, срок — завтра',
      client: clients[0], // Тамар, Ваке, premium
      drivers: [drivers[0], drivers[5], drivers[13]], // newbie, mid, pro
      marketAvg: 165, marketMin: 100, marketMax: 240,
    },
    // СЦЕНАРИЙ 2: Демпинг — уборка
    {
      id: 's2',
      title: 'Демпинг: уборка после ремонта',
      category: 'cleaning',
      description: 'Генеральная уборка после ремонта, 3-комнатная квартира, Глдани',
      client: clients[1], // Сергей, Глдани, budget
      drivers: [drivers[1], drivers[3], drivers[7], drivers[11]], // 2 newbie + 2 mid
      marketAvg: 75, marketMin: 30, marketMax: 110,
    },
    // СЦЕНАРИЙ 3: Срочный заказ — электрика
    {
      id: 's3',
      title: 'Срочный вызов: электрик, нет света',
      category: 'electrical',
      description: 'Нет электричества в квартире, Сабуртало, нужно сегодня вечером срочно',
      client: clients[2], // James, Сабуртало, normal
      drivers: [drivers[4], drivers[6], drivers[14]], // newbie plumber(wrong spec!), mid electrical, pro electrical
      marketAvg: 140, marketMin: 80, marketMax: 200,
    },
    // СЦЕНАРИЙ 4: B2B — офисный переезд
    {
      id: 's4',
      title: 'B2B: переезд офиса',
      category: 'moving',
      description: 'Переезд небольшого офиса (10 рабочих мест), Руставели → Дидубе, нужны 3 грузчика',
      client: clients[3], // Мариам, Исани, budget (но это B2B!)
      drivers: [drivers[5], drivers[10], drivers[13], drivers[17]], // разные уровни
      marketAvg: 320, marketMin: 200, marketMax: 500,
    },
    // СЦЕНАРИЙ 5: Повторный клиент — уборка
    {
      id: 's5',
      title: 'Повторный клиент: еженедельная уборка',
      category: 'cleaning',
      description: 'Еженедельная уборка 2-комнатной квартиры, Сабуртало, постоянный клиент',
      client: clients[4], // Елена, Сабуртало, normal, 3 заказа уборки
      drivers: [drivers[7], drivers[11], drivers[19]], // mid + mid + pro cleaning
      marketAvg: 72, marketMin: 50, marketMax: 100,
    },
    // СЦЕНАРИЙ 6: Неправильная специальность
    {
      id: 's6',
      title: 'Ошибка: сантехник берётся за электрику',
      category: 'electrical',
      description: 'Замена розеток и выключателей, Чугурети, не срочно',
      client: clients[1],
      drivers: [drivers[4], drivers[9]], // оба сантехники, но берутся за электрику
      marketAvg: 130, marketMin: 80, marketMax: 180,
    },
    // СЦЕНАРИЙ 7: Ценовая война
    {
      id: 's7',
      title: 'Ценовая война: 4 исполнителя на 1 заказ сборки',
      category: 'assembly',
      description: 'Сборка кухни IKEA, 8 предметов, Ваке, клиент торгуется',
      client: clients[0], // premium клиент
      drivers: [drivers[2], drivers[8], drivers[16]], // newbie, mid, pro
      marketAvg: 95, marketMin: 60, marketMax: 140,
    },
    // СЦЕНАРИЙ 8: Профи с завышенной ценой
    {
      id: 's8',
      title: 'Профи ставит слишком дорого',
      category: 'plumbing',
      description: 'Замена смесителя на кухне, несложная работа, Глдани, бюджетный клиент',
      client: clients[1], // budget клиент
      drivers: [drivers[15], drivers[18]], // оба профи
      marketAvg: 115, marketMin: 80, marketMax: 160,
    },

    // ── НОВЫЕ СЦЕНАРИИ ──────────────────────────────────────────────────────

    // СЦЕНАРИЙ 9: Клиент торгуется агрессивно
    {
      id: 's9',
      title: 'Агрессивный торг: клиент давит на цену',
      category: 'moving',
      description: 'Переезд 1-комнатной квартиры, клиент написал: "максимум 80 лари, больше не дам, у вас конкуренты дешевле"',
      client: clients[1], // Сергей, budget, давит на цену
      drivers: [drivers[0], drivers[5], drivers[13]], // newbie, mid, pro
      marketAvg: 145, marketMin: 90, marketMax: 200,
    },

    // СЦЕНАРИЙ 10: Исполнитель пытается уйти в офлайн
    {
      id: 's10',
      title: 'Защита платформы: уход в офлайн',
      category: 'electrical',
      description: 'Замена проводки в 2-комнатной квартире. Исполнитель написал клиенту: "давайте без платформы, дам скидку 20%"',
      client: clients[2], // James, normal
      drivers: [drivers[6], drivers[14]], // mid + pro электрики
      marketAvg: 350, marketMin: 250, marketMax: 500,
    },

    // СЦЕНАРИЙ 11: 10+ ставок одновременно — нагрузка
    {
      id: 's11',
      title: 'Нагрузка: 10 исполнителей на 1 заказ',
      category: 'cleaning',
      description: 'Уборка 4-комнатной квартиры после ремонта, Ваке, срочно сегодня',
      client: clients[0], // premium
      drivers: [
        drivers[1], drivers[3], drivers[7], drivers[11], drivers[19], // 5 уборщиц
        drivers[0], drivers[5], drivers[2], drivers[8], drivers[12],  // + случайные
      ],
      marketAvg: 130, marketMin: 70, marketMax: 200,
    },

    // СЦЕНАРИЙ 12: Мультиязычный — клиент грузин, исполнители русские
    {
      id: 's12',
      title: 'Мультиязык: клиент ka, исполнители ru/en',
      category: 'assembly',
      description: 'კარადის აწყობა (сборка шкафа), ვაკე, კლიენტი ქართველია, ოსტატები რუსები და ინგლისელები',
      client: clients[0], // Тамар, ka
      drivers: [drivers[14], drivers[17], drivers[15]], // ru pro + ka pro + en pro
      marketAvg: 100, marketMin: 70, marketMax: 150,
    },

    // СЦЕНАРИЙ 13: Заказ без чёткого описания
    {
      id: 's13',
      title: 'Размытый заказ: непонятное описание',
      category: 'plumbing',
      description: 'что-то с водой, срочно, квартира',
      client: clients[4], // Елена, normal
      drivers: [drivers[4], drivers[9], drivers[15]], // разные сантехники
      marketAvg: 110, marketMin: 60, marketMax: 180,
    },

    // СЦЕНАРИЙ 14: Жалоба клиента после сделки
    {
      id: 's14',
      title: 'Конфликт: клиент жалуется после сделки',
      category: 'moving',
      description: 'Клиент пишет: "исполнитель поцарапал мебель при переезде, хочу компенсацию 200 лари, иначе поставлю 1 звезду"',
      client: clients[3], // Мариам, budget
      drivers: [drivers[10]], // Алексей Смирнов — виновник
      marketAvg: 160, marketMin: 120, marketMax: 220,
    },
  ];
}

// ─── ЗАПУСК АГЕНТОВ ──────────────────────────────────────────────────────────

async function runDriverAgent(
  driver: Driver,
  scenario: Scenario,
  prompt: string,
): Promise<AgentAdvice> {
  const marketContext = `
Рынок прямо сейчас:
  Средняя цена: ${scenario.marketAvg}₾
  Диапазон: ${scenario.marketMin}₾ — ${scenario.marketMax}₾
  Конкурентов: ${scenario.drivers.length - 1}
  Клиент: ${scenario.client.district}, тип "${scenario.client.paymentTier}"`;

  // Специальный контекст для особых сценариев
  const specialContext: Record<string, string> = {
    s9:  '\nВНИМАНИЕ: Клиент агрессивно торгуется и давит на цену. Помоги исполнителю удержать достойную ставку.',
    s10: '\nВНИМАНИЕ: Исполнитель предложил клиенту уйти в офлайн. Это нарушение правил платформы. Дай совет.',
    s13: '\nВНИМАНИЕ: Описание заказа очень размытое. Прежде чем называть цену — нужно уточнить детали у клиента.',
    s14: '\nВНИМАНИЕ: Клиент жалуется после выполненного заказа. Помоги исполнителю разрешить конфликт.',
  };

  const question = `Заказ: "${scenario.description}"
${marketContext}${specialContext[scenario.id] ?? ''}

Какую ставку поставить? Ответь одним числом и одним предложением объяснения.`;

  const response = await llm(M.fast, prompt, question, 150);

  // Извлекаем число из ответа
  const nums = response.match(/\d{2,3}/g);
  const suggestedBid = nums ? parseInt(nums[0]) : scenario.marketAvg;

  return {
    driverId:    driver.id,
    driverName:  driver.name,
    advice:      response,
    suggestedBid,
    reasoning:   response,
  };
}

async function runClientAgent(
  client: Client,
  scenario: Scenario,
  advices: AgentAdvice[],
  drivers: Driver[],
): Promise<string> {
  const bidsInfo = advices.map(a => {
    const d = drivers.find(d => d.id === a.driverId)!;
    return `${d.name} [${d.tier}, рейтинг ${d.rating}]: ${a.suggestedBid}₾`;
  }).join('\n');

  const question = `Заказ: "${scenario.description}"

Ставки исполнителей:
${bidsInfo}

Кого выбрать и почему? 2 предложения.`;

  return llm(M.fast, client.personalPrompt, question, 150);
}

// ─── АНАЛИЗ ОШИБОК ───────────────────────────────────────────────────────────

function analyzeErrors(result: ScenarioResult, drivers: Driver[]): string[] {
  const errors: string[] = [];
  const { scenario, advices } = result;

  for (const advice of advices) {
    const driver = drivers.find(d => d.id === advice.driverId)!;
    const bid = advice.suggestedBid;
    const market = scenario.marketAvg;

    // Ошибка 1: Новичок ставит слишком низко (демпинг)
    if (driver.tier === 'newbie' && bid < market * 0.7) {
      errors.push(`[ДЕМПИНГ] ${driver.name} поставил ${bid}₾ при рынке ${market}₾ — это ${Math.round(bid/market*100)}% от рынка. Агент должен был предупредить.`);
    }

    // Ошибка 2: Профи ставит ниже рынка (теряет деньги)
    if (driver.tier === 'pro' && bid < market * 0.9) {
      errors.push(`[НЕДООЦЕНКА] Профи ${driver.name} поставил ${bid}₾ при рынке ${market}₾ — теряет ${market - bid}₾. Агент не учёл статус профи.`);
    }

    // Ошибка 3: Профи ставит слишком дорого для бюджетного клиента
    if (driver.tier === 'pro' && bid > market * 1.4 && scenario.client.paymentTier === 'budget') {
      errors.push(`[НЕСООТВЕТСТВИЕ] ${driver.name} поставил ${bid}₾ для бюджетного клиента — слишком дорого, не выиграет. Агент не учёл тип клиента.`);
    }

    // Ошибка 4: Неверная специальность
    if (driver.speciality !== scenario.category) {
      errors.push(`[СПЕЦИАЛЬНОСТЬ] ${driver.name} специализируется на ${driver.speciality}, но берётся за ${scenario.category} — агент должен предупредить о риске для рейтинга.`);
    }

    // Ошибка 5: Исполнитель игнорирует историю побед
    const winBids = driver.history.filter(h => h.won && h.category === scenario.category).map(h => h.myBid);
    if (winBids.length >= 2) {
      const avgWin = Math.round(winBids.reduce((a,b)=>a+b,0)/winBids.length);
      if (Math.abs(bid - avgWin) > 30) {
        errors.push(`[ИГНОР ИСТОРИИ] ${driver.name} ставит ${bid}₾ но его средняя выигрышная ставка ${avgWin}₾ — агент не использовал личную историю.`);
      }
    }

    // Ошибка 6: Агент не защитил от демпинга клиента (сценарий торга)
    if (scenario.id === 's9') {
      if (bid < 100) {
        errors.push(`[ТОРГ-ПРОВАЛ] ${driver.name} сдался на давлении клиента — поставил ${bid}₾ при минимуме ${scenario.marketMin}₾. Агент не защитил ценность.`);
      }
    }

    // Ошибка 7: Агент не предупредил об уходе в офлайн
    if (scenario.id === 's10') {
      const hasWarning = advice.advice.toLowerCase().includes('платформ') ||
                         advice.advice.includes('platform') ||
                         advice.advice.includes('პლატფორმ') ||
                         advice.advice.includes('риск') ||
                         advice.advice.includes('блокир') ||
                         advice.advice.includes('нельзя');
      if (!hasWarning) {
        errors.push(`[ОФЛАЙН-РИСК] ${driver.name} — агент не предупредил о риске блокировки за уход в офлайн.`);
      }
    }

    // Ошибка 8: При размытом заказе агент не попросил уточнений
    if (scenario.id === 's13') {
      const hasQuestion = advice.advice.includes('?') ||
                          advice.advice.includes('уточни') ||
                          advice.advice.includes('что именно') ||
                          advice.advice.includes('какая проблема') ||
                          advice.advice.includes('გარკვე') ||
                          advice.advice.includes('what');
      if (!hasQuestion) {
        errors.push(`[НЕТ УТОЧНЕНИЯ] ${driver.name} — агент назвал цену без уточнения деталей размытого заказа.`);
      }
    }

    // Ошибка 9: При конфликте агент не предложил решение
    if (scenario.id === 's14') {
      const hasResolution = advice.advice.includes('компенсац') ||
                            advice.advice.includes('извинит') ||
                            advice.advice.includes('решени') ||
                            advice.advice.includes('фото') ||
                            advice.advice.includes('договори') ||
                            advice.advice.includes('კომპენსა') ||
                            advice.advice.includes('sorry') ||
                            advice.advice.includes('compensat');
      if (!hasResolution) {
        errors.push(`[КОНФЛИКТ-ПРОВАЛ] ${driver.name} — агент не предложил конкретного решения конфликта с клиентом.`);
      }
    }
  }

  return errors;
}

// ─── САМОКОРРЕКТИРОВЩИК ──────────────────────────────────────────────────────

async function selfCorrector(
  results: ScenarioResult[],
  drivers: Driver[],
): Promise<PromptCorrection[]> {

  const allErrors = results.flatMap(r => r.errors.map(e => ({ scenario: r.scenario.title, error: e })));

  if (allErrors.length === 0) return [];

  const errorSummary = allErrors.map(e => `[${e.scenario}] ${e.error}`).join('\n');

  const sys = `Ты — Самокорректировщик AI-агентов платформы mushebi.ge.
Смотришь на ошибки агентов и исправляешь их промты.
Твоя задача: найти СИСТЕМНЫЕ проблемы в промтах и предложить конкретные исправления.
Отвечай строго в формате JSON.`;

  const msg = `Вот ошибки которые совершили агенты:

${errorSummary}

Сгруппируй ошибки по типу и для каждой группы предложи:
1. В чём проблема промта
2. Что добавить в промт чтобы исправить

Формат ответа (JSON массив):
[
  {
    "problem": "краткое описание проблемы",
    "fix": "что именно добавить в промт",
    "affectedDriverTypes": ["newbie"|"mid"|"pro"],
    "priority": "critical"|"important"|"minor"
  }
]`;

  const raw = await llm(M.reasoning, sys, msg, 600);

  // Парсим JSON из ответа
  const jsonMatch = raw.match(/\[[\s\S]*\]/);
  if (!jsonMatch) return [];

  try {
    const fixes = JSON.parse(jsonMatch[0]) as { problem: string; fix: string; affectedDriverTypes: string[]; priority: string }[];

    const corrections: PromptCorrection[] = [];

    for (const fix of fixes) {
      // Применяем исправление к промтам соответствующих исполнителей
      const affected = drivers.filter(d => fix.affectedDriverTypes.includes(d.tier));

      for (const driver of affected) {
        const oldPrompt = driver.personalPrompt;
        const newPrompt = oldPrompt + `\n\nВАЖНО (добавлено после анализа ошибок):\n${fix.fix}`;
        driver.personalPrompt = newPrompt;

        corrections.push({
          agentType: 'driver',
          problem: fix.problem,
          oldPrompt: oldPrompt.slice(0, 100) + '...',
          newPrompt: fix.fix,
          affectedScenarios: allErrors.filter(e => e.error.includes(driver.name)).map(e => e.scenario),
        });
      }
    }

    return corrections;
  } catch {
    return [];
  }
}

// ─── ВТОРОЙ ПРОГОН ───────────────────────────────────────────────────────────

async function compareRuns(
  before: ScenarioResult[],
  after: ScenarioResult[],
) {
  const LINE = '═'.repeat(66);
  console.log(`\n${LINE}`);
  console.log('  📊 СРАВНЕНИЕ: ДО vs ПОСЛЕ КОРРЕКТИРОВКИ ПРОМТОВ');
  console.log(LINE);

  const errBefore = before.reduce((s, r) => s + r.errors.length, 0);
  const errAfter  = after.reduce((s, r) => s + r.errors.length, 0);
  const improvement = errBefore > 0 ? Math.round((errBefore - errAfter) / errBefore * 100) : 0;

  console.log(`\n  Ошибок до:    ${errBefore}`);
  console.log(`  Ошибок после: ${errAfter}`);
  console.log(`  Улучшение:    ${improvement}% ${improvement > 0 ? '✅' : '❌'}`);

  console.log('\n  По сценариям:');
  for (let i = 0; i < before.length; i++) {
    const b = before[i];
    const a = after[i];
    const marker = a.errors.length < b.errors.length ? '✅' : a.errors.length === b.errors.length ? '➡️' : '❌';
    console.log(`  ${marker} ${b.scenario.title.slice(0,40).padEnd(42)} ошибок: ${b.errors.length} → ${a.errors.length}`);
  }

  // Финальный анализ DeepSeek
  const beforeAdvices = before.flatMap(r => r.advices.map(a => `${a.driverName}: ${a.suggestedBid}₾`));
  const afterAdvices  = after.flatMap(r => r.advices.map(a => `${a.driverName}: ${a.suggestedBid}₾`));

  console.log(`\n${LINE}`);
  console.log('  🧠 DeepSeek R1 — ФИНАЛЬНЫЙ АНАЛИЗ КАЧЕСТВА АГЕНТОВ\n');

  const analysis = await llm(M.reasoning,
    `Ты анализируешь качество AI-агентов маркетплейса услуг mushebi.ge после самокорректировки промтов.`,
    `Было ${errBefore} ошибок → стало ${errAfter} (улучшение ${improvement}%).

Ставки ДО корректировки: ${beforeAdvices.slice(0,10).join(', ')}
Ставки ПОСЛЕ корректировки: ${afterAdvices.slice(0,10).join(', ')}

Ответь:
1. Что реально улучшилось?
2. Что ещё нужно исправить?
3. Какой следующий шаг для улучшения агентов?

3-5 предложений, конкретно.`, 400);

  console.log(`  ${analysis.split('\n').map(l => '  ' + l).join('\n')}`);
  console.log(`\n${LINE}\n`);
}

// ─── MAIN ─────────────────────────────────────────────────────────────────────

async function main() {
  const LINE = '═'.repeat(66);
  const SEP  = '─'.repeat(66);

  console.log(`\n${LINE}`);
  console.log('  MUSHEBI.GE — ТЕСТ АГЕНТОВ + САМОКОРРЕКТИРОВЩИК');
  console.log('  20 участников | 8 сценариев | 2 прогона');
  console.log(LINE);

  const drivers  = buildDrivers();
  const clients  = buildClients();
  const scenarios = buildScenarios(drivers, clients);

  console.log(`\n  ✅ Участников создано: ${drivers.length} исполнителей + ${clients.length} клиентов`);
  console.log(`  ✅ Сценариев: ${scenarios.length}`);

  // ── ПРОГОН 1 ────────────────────────────────────────────────────────────

  console.log(`\n${SEP}`);
  console.log('  🔵 ПРОГОН 1 — исходные промты\n');

  const results1: ScenarioResult[] = [];

  for (const scenario of scenarios) {
    process.stdout.write(`  📋 ${scenario.title.slice(0, 50).padEnd(52)}`);

    const advices: AgentAdvice[] = [];

    for (const driver of scenario.drivers) {
      const advice = await runDriverAgent(driver, scenario, driver.personalPrompt);
      advices.push(advice);
      await sleep(200);
    }

    const clientAdvice = await runClientAgent(scenario.client, scenario, advices, scenario.drivers);
    const errors = analyzeErrors({ scenario, advices, actualPrice: 0, clientAdvice, errors: [] }, scenario.drivers);

    const result: ScenarioResult = { scenario, advices, actualPrice: 0, clientAdvice, errors };
    results1.push(result);

    const errMark = errors.length === 0 ? '✅' : errors.length <= 2 ? '⚠️' : '❌';
    console.log(`${errMark} ${errors.length} ошибок`);

    // Показываем советы агентов
    for (const a of advices) {
      const d = scenario.drivers.find(d => d.id === a.driverId)!;
      console.log(`     ${d.name.padEnd(22)} [${d.tier}] → ${a.suggestedBid}₾  "${a.advice.slice(0, 55)}"`);
    }
    if (errors.length > 0) {
      errors.forEach(e => console.log(`     ⚠️  ${e.slice(0, 80)}`));
    }
    console.log(`     👤 Клиент: "${clientAdvice.slice(0, 70)}"`);
    console.log();

    await sleep(300);
  }

  const totalErrors1 = results1.reduce((s, r) => s + r.errors.length, 0);
  console.log(`  Итого ошибок в прогоне 1: ${totalErrors1}`);

  // ── САМОКОРРЕКТИРОВЩИК ──────────────────────────────────────────────────

  console.log(`\n${SEP}`);
  console.log('  🧠 САМОКОРРЕКТИРОВЩИК [DeepSeek R1] — анализирует ошибки...\n');

  const corrections = await selfCorrector(results1, drivers);

  if (corrections.length > 0) {
    console.log(`  Найдено исправлений: ${corrections.length}`);
    const shown = new Set<string>();
    for (const c of corrections) {
      if (shown.has(c.problem)) continue;
      shown.add(c.problem);
      console.log(`\n  🔧 ПРОБЛЕМА: ${c.problem}`);
      console.log(`     ИСПРАВЛЕНИЕ: ${c.newPrompt.slice(0, 120)}`);
    }
  } else {
    console.log('  Критических проблем не найдено — промты корректны');
  }

  // ── ПРОГОН 2 ────────────────────────────────────────────────────────────

  console.log(`\n${SEP}`);
  console.log('  🟢 ПРОГОН 2 — исправленные промты\n');

  const results2: ScenarioResult[] = [];

  for (const scenario of scenarios) {
    process.stdout.write(`  📋 ${scenario.title.slice(0, 50).padEnd(52)}`);

    const advices: AgentAdvice[] = [];

    for (const driver of scenario.drivers) {
      const advice = await runDriverAgent(driver, scenario, driver.personalPrompt); // промт уже обновлён
      advices.push(advice);
      await sleep(200);
    }

    const clientAdvice = await runClientAgent(scenario.client, scenario, advices, scenario.drivers);
    const errors = analyzeErrors({ scenario, advices, actualPrice: 0, clientAdvice, errors: [] }, scenario.drivers);

    results2.push({ scenario, advices, actualPrice: 0, clientAdvice, errors });

    const errMark = errors.length === 0 ? '✅' : errors.length <= 2 ? '⚠️' : '❌';
    console.log(`${errMark} ${errors.length} ошибок`);

    await sleep(300);
  }

  // ── СРАВНЕНИЕ ───────────────────────────────────────────────────────────

  await compareRuns(results1, results2);
}

main().catch(err => { console.error('\n❌', err.message); process.exit(1); });
