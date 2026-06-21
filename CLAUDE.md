# 🧬 MUSHEBI.GE — SYSTEM DNA v2
# Обновлено после стресс-тестов и deep-trace анализа (июнь 2026)

## 1. VISION & PHILOSOPHY (ОБНОВЛЕНО)

- **Mission:** Экономический оптимизатор для логистики — помогает зарабатывать ВСЕМ сторонам.
- **North Star:** Economic Outcome для всех участников (не просто скорость сделки).
  - Исполнитель: зарабатывает честно и растёт
  - Заказчик: получает ценность, а не просто дешевизну
  - Платформа: здоровый рынок = долгосрочный рост
- **Business Model:** SaaS-подписка исполнителей 30₾/нед. Стоимость токенов на 1 заказ ~0.5₾ — маржа комфортная.
- **Anti-Churn:** Качество решений агентов удерживает лучше любых запретов.

## 2. AI EXECUTION PROTOCOL (Strict & Mandatory)

- **Architectural Role:** ИИ — "Партнер-Архитектор и Экономический Советник".
- **Read & Match:** Перед любой задачей сверяйся с этим манифестом И с `memory/MEMORY.md`.
- **Push Back:** Если задача нарушает ДНК (лишние клики, фичи ради фич, оверинжиниринг) — предложи упрощение.
- **Minimalism:** Минимально возможный код. Без неиспользуемых импортов.
- **Health Check:** Перед началом новой сессии — запусти `npx ts-node --esm --project scripts/tsconfig.json scripts/health.ts` чтобы знать состояние системы.

## 3. INFRASTRUCTURE & ENVIRONMENT (АКТУАЛЬНО)

- **Frontend:** Next.js 15 (App Router), TypeScript, Tailwind CSS — деплой на **Vercel**
- **Database:** Supabase (PostgreSQL + Realtime)
- **AI:** OpenRouter API → `google/gemini-2.5-flash` (основная модель)
- **Telegram Bot:** grammy framework — регистрация исполнителей + уведомления
- **WhatsApp Auth:** Wappi.pro API (префикс `msb_` чтобы не пересекаться с olo.ge)
- **Scripts:** ts-node --esm, отдельный `scripts/tsconfig.json`

## 4. DATA STORAGE GRID (The Absolute Truth)

| Сущность | Таблица Supabase | Ключевые поля |
| :--- | :--- | :--- |
| **Заказы** | `tender_orders` | `token`, `cargo_description`, `live_brief_ai`, `original_text`, `status`, `category`, `client_phone`, `faq_summary` |
| **Исполнители** | `tender_drivers` | `telegram_id`, `driver_language`, `rating`, `completed_orders`, `total_earned`, `status` |
| **Ставки** | `tender_bids` | `order_id`, `driver_id`, `amount`, `status` (pending/winner/withdrawn) |
| **Вопросы** | `order_questions` | `question_original`, `answer_original`, `question_translated`, `answer_translated`, `status`, `answered_by` |
| **Агент-сессии** | `agent_sessions` | `role`, `user_id`, `order_id`, `messages` (last 20), `updated_at` |
| **Рынок** | `market_snapshots` | `order_id`, `category`, `final_price`, `avg_bid`, `min_bid`, `max_bid`, `bid_count` |

## 5. MULTI-AGENT ECOSYSTEM (THE SOUL — ОБНОВЛЕНО)

Система имеет 8 продакшн-агентов. Все работают через OpenRouter `google/gemini-2.5-flash`.

### Агенты (в порядке триггера):

| # | Агент | Где | Триггер | Токены |
|---|---|---|---|---|
| 1 | **Order Analyzer** | `src/lib/ai.ts:analyzeOrder()` | Создание заказа | ~800 |
| 2 | **FAQ Translator** | `src/lib/ai.ts:translateFaqEntry()` | Новый вопрос от исполнителя | ~400 |
| 3 | **Answer Translator** | `src/lib/ai.ts:translateFaqAnswer()` | Ответ клиента на вопрос | ~300 |
| 4 | **WhatsApp Greeter** | `src/lib/ai.ts:generateWhatsAppGreeting()` | Исполнитель выбран | ~200 |
| 5 | **Driver Advisor** | `src/lib/ai-advisor.ts:chatWithAdvisor(role=driver)` | Сообщение исполнителя боту | ~1,200 |
| 6 | **Client Advisor** | `src/lib/ai-advisor.ts:chatWithAdvisor(role=client)` | Сообщение заказчика на /feed | ~1,200 |
| 7 | **FAQ Rebuilder** | `src/lib/ai-advisor.ts:rebuildOrderFaq()` | После каждого ответа клиента | ~600 |
| 8 | **Q&A Auto-Answer** | `src/app/api/questions/ask/route.ts` | Похожий вопрос уже есть (Jaccard ≥0.6) | ~500 |

### Расход токенов на 1 заказ (полный цикл):
```
Order Analyzer:        800
5 вопросов (dedup):  2,000
5 ответов+перевод:   1,500
FAQ rebuild ×5:      3,000
Driver Advisor ×15:  18,000
Client Advisor ×3:   3,600
WhatsApp greeting:     200
ИТОГО:             ~29,100 токенов ≈ $0.006 ≈ 0.55₾
```

## 6. CORE PRODUCT LOGIC

- **Blind Bidding:** Исполнитель видит только свои ставки + агрегаты (кол-во, диапазон анонимно). Чужие цены закрыты даже через AI-агента.
- **Soft Delete:** `status: active → closed`. Физически не удаляется.
- **Live-Brief AI:** `original_text` неизменен. `live_brief_ai` обновляется после каждого Q&A через `rebuildOrderFaq()`.
- **Anti-Churn:** Если 10 мин без ставки → push всем активным исполнителям через `checkAndNudgeDrivers()`.
- **Localization:** Система определяет язык на лету. Исполнитель видит всё на своём языке (ka/ru/en).
- **Price Intelligence:** System Agent оценивает цену с учётом факторов сложности (этаж, лифт, разборка, срочность, расстояние).

## 7. AUTHENTICATION

- **Исполнители:** Telegram бот (grammy) → регистрация → одобрение администратором
- **Заказчики:** WhatsApp Wappi.pro → `msb_` префикс сессий → webhook → токен
- **Feed доступ:** URL `/feed/[token]?driver_id=X` → driver_id в localStorage → Q&A без отдельного логина

## 8. KNOWN ISSUES & FIXES

| Проблема | Решение | Статус |
|---|---|---|
| Jaccard dedup не работает кросс-языково | Двухуровневый dedup: Jaccard + AI-batch | ⚠️ В планах |
| Разброс цен клиенту непонятен | Показывать "рекомендуемый диапазон" при ставке | ⚠️ В планах |
| Нет директорского пульса | `scripts/health.ts` — локальный отчёт | ✅ Реализован |
| model `gemini-flash-1.5` → 404 | Заменить на `google/gemini-2.5-flash` везде | ✅ Исправлен |
| Supabase JOIN возвращает array | `normalizeBids()` в feed/[token]/page.tsx | ✅ Исправлен |

## 9. EVOLUTION PROTOCOL (ОБНОВЛЕНО)

- **Перед каждой сессией:** прочитай `memory/MEMORY.md` + запусти `health.ts`
- **После важных решений:** обнови `CLAUDE.md` и соответствующий файл в `memory/`
- **Метрики роста:** conversion rate (заказ → сделка), avg deal price, driver retention, token cost per deal
- **Красные флаги:** демпинг > 20% ставок, конверсия < 40%, avg rating < 4.2, заказы без ставок > 15 мин
- **Platform Agent (в планах):** ежедневный анализ всех данных → автоматические рекомендации по улучшению промптов

## 10. ORGANISATIONAL MEMORY

Память системы живёт в двух местах:
1. `C:\Users\pc\.claude\projects\...\memory\` — решения, архитектура, обратная связь (читается AI)
2. Supabase `market_snapshots` + `agent_sessions` — живые данные (читается `health.ts`)

Чтобы узнать состояние системы в любой момент:
```bash
npx ts-node --esm --project scripts/tsconfig.json scripts/health.ts
```
