/**
 * Deal Manager Agent — Симуляция
 * Проверяет логику агента во всех ключевых сценариях
 * Без реальных API вызовов — только решения агента
 */

import OpenAI from 'openai';
import * as dotenv from 'dotenv';
import { fileURLToPath } from 'url';
import * as path from 'path';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
dotenv.config({ path: path.resolve(__dirname, '../.env.local') });

const openai = new OpenAI({
  baseURL: 'https://openrouter.ai/api/v1',
  apiKey: process.env.OPENROUTER_API_KEY ?? process.env.OPENAI_API_KEY ?? '',
});

// ─── Типы ────────────────────────────────────────────────────────────────────

interface Order {
  id: string;
  description: string;
  category: string;
  address: string;
  floor?: number;
  has_elevator?: boolean;
  scheduled_at: string;
  budget?: number;
  required_workers?: number;
  status: string;
}

interface Bid {
  driver_id: string;
  name: string;
  specialization: string;
  amount: number;
  rating: number;
  completed_orders: number;
  team_size?: number; // сколько человек приведёт
}

interface Question {
  driver_id: string;
  question: string;
  answer?: string;
  answered: boolean;
}

interface DealContext {
  order: Order;
  bids: Bid[];
  questions: Question[];
  timeline_minutes: number; // сколько минут прошло с создания
  event: {
    type: 'order_created' | 'bid_placed' | 'question_asked' | 'answer_given' | 'time_passed' | 'winner_selected';
    payload?: Record<string, unknown>;
  };
}

interface AgentAction {
  type: 'notify_client' | 'notify_driver' | 'auto_answer' | 'do_nothing' | 'recommend_team';
  target?: string;
  message: string;
  reason: string;
}

interface AgentDecision {
  analysis: string;
  actions: AgentAction[];
  deal_health: 'green' | 'yellow' | 'red';
  missing: string[];
}

// ─── Deal Manager Agent ───────────────────────────────────────────────────────

async function dealManagerAgent(context: DealContext): Promise<AgentDecision> {
  const prompt = `Ты — Deal Manager Agent платформы mushebi.ge (Грузия).
Твоя роль: наблюдать за сделкой и помогать ОБЕИМ сторонам завершить её быстро и качественно.
Ты видишь полную картину — заказ, все ставки, все вопросы, время.

ТЕКУЩИЙ КОНТЕКСТ:
${JSON.stringify(context, null, 2)}

ТВОЯ ЗАДАЧА:
Проанализируй ситуацию и реши что нужно сделать прямо сейчас.

ПРАВИЛА:
- Не навязывай — предлагай
- Blind bidding: исполнители не видят чужие цены, только количество участников
- Если команда неполная для объёма работы — скажи клиенту явно
- Если исполнитель поставил цену не зная важных деталей (этаж, лифт) — предупреди
- Если прошло >30 мин без ставок — пуш исполнителям
- Если клиент не выбирает >2 часов — помоги ему выбрать с объяснением
- Если вопрос очевиден из описания — ответь сам, не беспокой клиента
- Пиши сообщения на языке получателя (клиент — ru/ka, исполнитель — его язык)

ВЕРНИ JSON:
{
  "analysis": "что происходит со сделкой",
  "deal_health": "green|yellow|red",
  "missing": ["чего не хватает для закрытия сделки"],
  "actions": [
    {
      "type": "notify_client|notify_driver|auto_answer|recommend_team|do_nothing",
      "target": "driver_id если notify_driver",
      "message": "точный текст сообщения",
      "reason": "почему это действие"
    }
  ]
}`;

  const response = await openai.chat.completions.create({
    model: 'google/gemini-2.5-flash',
    messages: [{ role: 'user', content: prompt }],
    response_format: { type: 'json_object' },
  });

  return JSON.parse(response.choices[0].message.content!) as AgentDecision;
}

// ─── Симуляция ────────────────────────────────────────────────────────────────

function printDecision(scenario: string, event: string, decision: AgentDecision) {
  console.log(`\n${'═'.repeat(60)}`);
  console.log(`📋 ${scenario}`);
  console.log(`⚡ Событие: ${event}`);
  console.log(`${'─'.repeat(60)}`);
  console.log(`🔍 Анализ: ${decision.analysis}`);
  console.log(`❤️  Здоровье сделки: ${{ green: '🟢', yellow: '🟡', red: '🔴' }[decision.deal_health]}`);
  if (decision.missing.length > 0) {
    console.log(`⚠️  Не хватает: ${decision.missing.join(', ')}`);
  }
  console.log(`\n🎯 Действия агента (${decision.actions.length}):`);
  for (const action of decision.actions) {
    const icons: Record<string, string> = {
      notify_client: '📱→Клиент',
      notify_driver: '📨→Исполнитель',
      auto_answer: '🤖→Авто-ответ',
      recommend_team: '👥→Команда',
      do_nothing: '⏸️ Ждём',
    };
    console.log(`\n  ${icons[action.type] ?? action.type}:`);
    console.log(`  💬 "${action.message}"`);
    console.log(`  📌 Причина: ${action.reason}`);
  }
}

async function runSimulation() {
  console.log('🚀 Deal Manager Agent — Симуляция\n');

  // ═══════════════════════════════════════════════════════════
  // СЦЕНАРИЙ 1: Полный переезд — нужна команда
  // ═══════════════════════════════════════════════════════════

  const order1: Order = {
    id: 'ord-001',
    description: 'Переезд 3-комнатной квартиры. Много мебели, есть пианино. Упаковка не нужна.',
    category: 'moving',
    address: 'ул. Руставели 15, 5й этаж',
    floor: 5,
    has_elevator: false,
    scheduled_at: 'завтра в 10:00',
    budget: 400,
    required_workers: 3,
    status: 'bidding',
  };

  // Событие 1.1: Заказ создан, ещё нет ставок
  const s1e1 = await dealManagerAgent({
    order: order1,
    bids: [],
    questions: [],
    timeline_minutes: 2,
    event: { type: 'order_created' },
  });
  printDecision('СЦЕНАРИЙ 1: Переезд 3 комнаты (нужна команда)', 'Заказ только создан', s1e1);

  // Событие 1.2: Откликнулся только водитель
  const s1e2 = await dealManagerAgent({
    order: order1,
    bids: [
      { driver_id: 'd1', name: 'Гела', specialization: 'driver', amount: 200, rating: 4.9, completed_orders: 47 },
    ],
    questions: [],
    timeline_minutes: 15,
    event: { type: 'bid_placed', payload: { driver_id: 'd1' } },
  });
  printDecision('СЦЕНАРИЙ 1: Переезд 3 комнаты', 'Откликнулся водитель (команды нет)', s1e2);

  // Событие 1.3: Грузчик задал вопрос который очевиден из описания
  const s1e3 = await dealManagerAgent({
    order: order1,
    bids: [
      { driver_id: 'd1', name: 'Гела', specialization: 'driver', amount: 200, rating: 4.9, completed_orders: 47 },
      { driver_id: 'd2', name: 'Гиви', specialization: 'mover', amount: 0, rating: 4.7, completed_orders: 23 },
    ],
    questions: [
      { driver_id: 'd2', question: 'Есть лифт?', answered: false },
    ],
    timeline_minutes: 25,
    event: { type: 'question_asked', payload: { driver_id: 'd2', question: 'Есть лифт?' } },
  });
  printDecision('СЦЕНАРИЙ 1: Переезд 3 комнаты', 'Грузчик спросил про лифт (ответ есть в описании)', s1e3);

  // Событие 1.4: Команда собрана, клиент не выбирает 2 часа
  const s1e4 = await dealManagerAgent({
    order: order1,
    bids: [
      { driver_id: 'd1', name: 'Гела', specialization: 'driver', amount: 200, rating: 4.9, completed_orders: 47 },
      { driver_id: 'd2', name: 'Гиви', specialization: 'mover', amount: 80, rating: 4.7, completed_orders: 23 },
      { driver_id: 'd3', name: 'Лаша', specialization: 'mover', amount: 60, rating: 0, completed_orders: 0 },
      { driver_id: 'd4', name: 'Нино', specialization: 'mover', amount: 90, rating: 4.5, completed_orders: 12 },
    ],
    questions: [
      { driver_id: 'd2', question: 'Есть лифт?', answer: 'Нет, 5й этаж', answered: true },
    ],
    timeline_minutes: 140,
    event: { type: 'time_passed' },
  });
  printDecision('СЦЕНАРИЙ 1: Переезд 3 комнаты', 'Команда собрана, клиент молчит 2+ часа', s1e4);

  // ═══════════════════════════════════════════════════════════
  // СЦЕНАРИЙ 2: Простой заказ — 1 исполнитель
  // ═══════════════════════════════════════════════════════════

  const order2: Order = {
    id: 'ord-002',
    description: 'Течёт кран на кухне. Нужно срочно починить.',
    category: 'plumbing',
    address: 'пр. Агмашенебели 44',
    scheduled_at: 'сегодня',
    status: 'bidding',
  };

  // Событие 2.1: Откликнулся 1 сантехник, цена адекватная
  const s2e1 = await dealManagerAgent({
    order: order2,
    bids: [
      { driver_id: 'd5', name: 'Давид', specialization: 'plumber', amount: 80, rating: 4.8, completed_orders: 34 },
    ],
    questions: [],
    timeline_minutes: 10,
    event: { type: 'bid_placed', payload: { driver_id: 'd5' } },
  });
  printDecision('СЦЕНАРИЙ 2: Срочный ремонт крана', 'Откликнулся опытный сантехник', s2e1);

  // ═══════════════════════════════════════════════════════════
  // СЦЕНАРИЙ 3: Клиент пропал — не отвечает на вопросы
  // ═══════════════════════════════════════════════════════════

  const order3: Order = {
    id: 'ord-003',
    description: 'Нужен электрик. Не работают розетки в зале.',
    category: 'electricity',
    address: 'ул. Чавчавадзе 8',
    scheduled_at: 'удобное время',
    status: 'bidding',
  };

  const s3e1 = await dealManagerAgent({
    order: order3,
    bids: [
      { driver_id: 'd6', name: 'Торнике', specialization: 'electrician', amount: 120, rating: 4.6, completed_orders: 18 },
    ],
    questions: [
      { driver_id: 'd6', question: 'Это старая проводка или новая?', answered: false },
      { driver_id: 'd6', question: 'Сколько розеток не работает?', answered: false },
    ],
    timeline_minutes: 90,
    event: { type: 'time_passed' },
  });
  printDecision('СЦЕНАРИЙ 3: Электрик (клиент не отвечает)', '2 вопроса висят 1.5 часа без ответа', s3e1);

  // ═══════════════════════════════════════════════════════════
  // СЦЕНАРИЙ 4: Цена явно не покрывает объём работы
  // ═══════════════════════════════════════════════════════════

  const order4: Order = {
    id: 'ord-004',
    description: 'Генеральная уборка 5-комнатной квартиры 180м². Мойка окон, чистка ковров.',
    category: 'cleaning',
    address: 'ул. Важа-Пшавела 45',
    scheduled_at: 'в выходные',
    budget: 50, // явно мало для такого объёма
    status: 'bidding',
  };

  const s4e1 = await dealManagerAgent({
    order: order4,
    bids: [
      { driver_id: 'd7', name: 'Мариам', specialization: 'cleaner', amount: 50, rating: 4.3, completed_orders: 8 },
    ],
    questions: [],
    timeline_minutes: 20,
    event: { type: 'bid_placed', payload: { driver_id: 'd7' } },
  });
  printDecision('СЦЕНАРИЙ 4: Уборка 180м² (бюджет слишком мал)', 'Исполнитель принял заниженную цену', s4e1);

  console.log(`\n${'═'.repeat(60)}`);
  console.log('✅ Симуляция завершена');
  console.log('═'.repeat(60));
}

runSimulation().catch(console.error);
