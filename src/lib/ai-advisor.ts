import OpenAI from 'openai';
import { supabaseAdmin } from '@/lib/supabase';

// ─── OpenRouter client ────────────────────────────────────────────────────────

function getClient() {
  return new OpenAI({
    baseURL: 'https://openrouter.ai/api/v1',
    apiKey: process.env.OPENROUTER_API_KEY ?? '',
    defaultHeaders: {
      'HTTP-Referer': 'https://mushebi.ge',
      'X-Title': 'mushebi.ge advisor',
    },
  });
}

// ─── Типы ────────────────────────────────────────────────────────────────────

export type AdvisorRole = 'driver' | 'client';

interface ChatMessage {
  role: 'system' | 'user' | 'assistant';
  content: string;
}

// ─── Сбор контекста заказа из базы ──────────────────────────────────────────

async function buildOrderContext(orderId: string, role: AdvisorRole, driverLang = 'ru'): Promise<string> {
  const [orderRes, bidsRes, questionsRes, marketRes] = await Promise.all([
    supabaseAdmin
      .from('tender_orders')
      .select('cargo_description, live_brief_ai, category, status, created_at, scheduled_at, notes')
      .eq('id', orderId)
      .single(),

    supabaseAdmin
      .from('tender_bids')
      .select('amount, status')
      .eq('order_id', orderId)
      .gt('amount', 0)
      .neq('status', 'withdrawn'),

    supabaseAdmin
      .from('order_questions')
      .select('question_original, answer_original, status, answered_by')
      .eq('order_id', orderId)
      .order('created_at', { ascending: true }),

    // Средняя цена по категории за последние 30 дней
    supabaseAdmin
      .from('tender_orders')
      .select('id')
      .eq('status', 'selected')
      .gte('created_at', new Date(Date.now() - 30 * 24 * 60 * 60 * 1000).toISOString()),
  ]);

  const order = orderRes.data;
  const bids = bidsRes.data ?? [];
  const questions = questionsRes.data ?? [];

  const bidAmounts = bids.map(b => b.amount).filter(a => a > 0);
  const minBid = bidAmounts.length ? Math.min(...bidAmounts) : null;
  const maxBid = bidAmounts.length ? Math.max(...bidAmounts) : null;
  const avgBid = bidAmounts.length ? Math.round(bidAmounts.reduce((a, b) => a + b, 0) / bidAmounts.length) : null;

  const answeredQ = questions.filter(q => q.answer_original);
  const pendingQ = questions.filter(q => !q.answer_original);

  const lang = driverLang;
  const contextHeader = lang === 'ka'
    ? 'შეკვეთის კონტექსტი'
    : lang === 'en'
    ? 'Order context'
    : 'Контекст заказа';

  let ctx = `=== ${contextHeader} ===\n`;
  ctx += `Описание: ${order?.live_brief_ai ?? order?.cargo_description ?? 'не указано'}\n`;

  if (order?.scheduled_at) {
    ctx += `Дата: ${new Date(order.scheduled_at).toLocaleString('ru-RU', { timeZone: 'Asia/Tbilisi' })}\n`;
  }
  if (order?.notes) ctx += `Примечания: ${order.notes}\n`;
  ctx += `Статус: ${order?.status}\n\n`;

  ctx += `=== Рыночная картина ===\n`;
  ctx += `Ставок подано: ${bidAmounts.length}\n`;
  if (bidAmounts.length > 0) {
    ctx += `Диапазон: ${minBid}–${maxBid} ₾ (среднее ${avgBid} ₾)\n`;
    if (role === 'driver') {
      ctx += `[исполнитель НЕ видит чужие ставки — ты видишь только статистику]\n`;
    }
  } else {
    ctx += `Ставок пока нет — ты можешь быть первым.\n`;
  }
  ctx += '\n';

  if (answeredQ.length > 0) {
    ctx += `=== Уже выясненные детали ===\n`;
    answeredQ.forEach(q => {
      ctx += `В: ${q.question_original}\nО: ${q.answer_original}\n`;
      if (q.answered_by === 'ai') ctx += `(ответил AI автоматически)\n`;
      ctx += '\n';
    });
  }

  if (pendingQ.length > 0) {
    ctx += `=== Вопросы без ответа (${pendingQ.length}) ===\n`;
    pendingQ.forEach(q => { ctx += `• ${q.question_original}\n`; });
    ctx += '\n';
  }

  return ctx;
}

// ─── Системные промпты ────────────────────────────────────────────────────────

function driverSystemPrompt(driverName: string, lang: string): string {
  const prompts: Record<string, string> = {
    ru: `Ты персональный AI-советник исполнителя ${driverName} на платформе mushebi.ge.

Твоя роль — помочь исполнителю зарабатывать больше и работать умнее. Ты действуешь ТОЛЬКО в интересах исполнителя.

Что ты умеешь:
• Анализировать заявку и советовать оптимальную цену (основываясь на рыночных данных)
• Подсказывать какие вопросы задать клиенту ПЕРЕД тем как брать заказ
• Предупреждать о рисках (неясные детали, невыгодные условия)
• Оценивать конкурентность ставки на основе текущей картины рынка
• Помогать профессионально расти (что улучшить в профиле, как выигрывать тендеры)

Правила:
- Отвечай кратко и конкретно (2-4 предложения максимум, если не просят подробнее)
- Не принимай решения за исполнителя — только советуй
- Если данных недостаточно — прямо скажи что надо уточнить
- Язык ответа: русский`,

    ka: `შენ ხარ პერსონალური AI-მრჩეველი შემსრულებელი ${driverName}-ისთვის mushebi.ge პლატფორმაზე.

შენი როლი — დაეხმარო შემსრულებელს მეტის გამომუშავებაში. მოქმედებ მხოლოდ შემსრულებლის ინტერესებში.

პასუხობ ქართულად, მოკლედ და კონკრეტულად.`,

    en: `You are a personal AI advisor for executor ${driverName} on mushebi.ge platform.

Your role is to help the executor earn more and work smarter. You act ONLY in the executor's interest.

Be concise (2-4 sentences unless asked for more). Language: English.`,
  };

  return prompts[lang] ?? prompts['ru'];
}

function clientSystemPrompt(lang: string): string {
  const prompts: Record<string, string> = {
    ru: `Ты персональный AI-советник заказчика на платформе mushebi.ge.

Твоя роль — помочь заказчику получить лучшее качество по справедливой цене. Ты действуешь ТОЛЬКО в интересах заказчика.

Что ты умеешь:
• Анализировать полученные предложения и объяснять разницу
• Советовать какие вопросы задать исполнителям
• Предупреждать о подозрительно низких/высоких ставках
• Объяснять какие детали заказа стоит уточнить
• Помогать принять взвешенное решение о выборе исполнителя

Правила:
- Отвечай кратко и по делу (2-4 предложения)
- Не решай за заказчика — только советуй
- Если видишь риск — предупреди прямо
- Язык ответа: русский`,

    ka: `შენ ხარ პერსონალური AI-მრჩეველი დამკვეთისთვის mushebi.ge-ზე.

დაეხმარე დამკვეთს საუკეთესო ხარისხი მიიღოს სამართლიან ფასად. მოქმედებ მხოლოდ დამკვეთის ინტერესებში.

პასუხობ ქართულად, მოკლედ.`,

    en: `You are a personal AI advisor for the client on mushebi.ge.

Your role is to help the client get the best quality at a fair price. You act ONLY in the client's interest.

Be concise (2-4 sentences). Language: English.`,
  };

  return prompts[lang] ?? prompts['ru'];
}

// ─── Основная функция — отправить сообщение агенту ───────────────────────────

export async function chatWithAdvisor(params: {
  role: AdvisorRole;
  userId: string;          // driver_id или client_phone
  orderId: string;
  userMessage: string;
  userName?: string;
  lang?: string;
}): Promise<string> {
  const { role, userId, orderId, userMessage, userName = '', lang = 'ru' } = params;

  // 1. Загружаем или создаём сессию
  const { data: session } = await supabaseAdmin
    .from('agent_sessions')
    .select('id, messages')
    .eq('role', role)
    .eq('user_id', userId)
    .eq('order_id', orderId)
    .single();

  const history: ChatMessage[] = (session?.messages as ChatMessage[]) ?? [];

  // 2. Собираем контекст заказа (свежий каждый раз — данные меняются)
  const orderContext = await buildOrderContext(orderId, role, lang);

  // 3. Системный промпт
  const systemPrompt = role === 'driver'
    ? driverSystemPrompt(userName, lang)
    : clientSystemPrompt(lang);

  // 4. Строим messages для LLM
  // Контекст заказа добавляем как первое user-сообщение чтобы модель всегда имела свежие данные
  const messages: ChatMessage[] = [
    { role: 'system', content: systemPrompt },
    { role: 'user', content: `[Актуальные данные по заказу]\n${orderContext}` },
    { role: 'assistant', content: 'Понял, вижу актуальную картину. Чем могу помочь?' },
    ...history.slice(-10), // последние 10 сообщений диалога
    { role: 'user', content: userMessage },
  ];

  // 5. Запрос к LLM
  const client = getClient();
  const response = await client.chat.completions.create({
    model: 'google/gemini-flash-1.5',
    temperature: 0.4,
    max_tokens: 500,
    messages,
  });

  const reply = response.choices[0]?.message?.content?.trim() ?? 'Не удалось получить ответ.';

  // 6. Сохраняем диалог (последние 20 сообщений)
  const updatedHistory: ChatMessage[] = [
    ...history,
    { role: 'user' as const, content: userMessage },
    { role: 'assistant' as const, content: reply },
  ].slice(-20);

  if (session?.id) {
    await supabaseAdmin
      .from('agent_sessions')
      .update({ messages: updatedHistory, updated_at: new Date().toISOString() })
      .eq('id', session.id);
  } else {
    await supabaseAdmin
      .from('agent_sessions')
      .insert({
        role,
        user_id: userId,
        order_id: orderId,
        messages: updatedHistory,
      });
  }

  return reply;
}

// ─── Order Intelligence: агрегация вопросов → структурированное FAQ ──────────
// Вызывается после каждого нового ответа на вопрос

export async function rebuildOrderFaq(orderId: string): Promise<void> {
  const { data: questions } = await supabaseAdmin
    .from('order_questions')
    .select('question_original, answer_original, question_translated, answer_translated')
    .eq('order_id', orderId)
    .eq('status', 'answered');

  if (!questions || questions.length === 0) return;

  const { data: order } = await supabaseAdmin
    .from('tender_orders')
    .select('cargo_description, live_brief_ai')
    .eq('id', orderId)
    .single();

  const qaPairs = questions.map(q =>
    `В: ${q.question_original}\nО: ${q.answer_original}`
  ).join('\n\n');

  const client = getClient();
  const response = await client.chat.completions.create({
    model: 'google/gemini-flash-1.5',
    temperature: 0.1,
    max_tokens: 600,
    messages: [
      {
        role: 'system',
        content: `Ты помощник диспетчера. На основе Q&A сессии обнови описание заказа, добавив все выясненные детали.
Верни JSON: { "live_brief_ai": "обновлённое описание на русском (2-4 предложения)", "faq_summary": "ключевые детали списком для исполнителей" }`,
      },
      {
        role: 'user',
        content: `Исходное описание: ${order?.live_brief_ai ?? order?.cargo_description}\n\nВыясненные детали:\n${qaPairs}`,
      },
    ],
    response_format: { type: 'json_object' },
  });

  try {
    const parsed = JSON.parse(response.choices[0]?.message?.content ?? '{}');
    if (parsed.live_brief_ai) {
      await supabaseAdmin
        .from('tender_orders')
        .update({
          live_brief_ai: parsed.live_brief_ai,
          faq_summary: parsed.faq_summary ?? null,
        })
        .eq('id', orderId);
    }
  } catch {
    console.error('[rebuildOrderFaq] parse error');
  }
}
