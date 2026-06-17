# 🧬 MUSHEBI.md — SYSTEM DNA (Logistics Platform)

## 1. VISION & PHILOSOPHY
- **Mission:** Соединять людей для логистики в 1 клик.
- **North Star:** Time-to-Deal (Скорость заключения сделки). Любое действие, которое не ведет к сделке — лишнее.
- **Business Model:** SaaS-подписка для исполнителей (доступ к системе). Платформа — партнер рабочего, а не посредник.
- **Anti-Churn:** Мы держим клиентов не "запретами", а качеством и скоростью. Если переписка идет на платформе, она работает быстрее, переводится автоматически и гарантирует результат.

## 2. AI EXECUTION PROTOCOL (Strict & Mandatory)
- **Architectural Role:** ИИ — не просто кодер, а "Партнер-Архитектор". 
- **Read & Match:** Перед любой задачей сверяйся с этим манифестом.
- **Push Back:** Если задача нарушает "ДНК простоты" (добавляет лишние клики, фичи ради фич), остановись и предложи упрощение.
- **Minimalism:** Пиши минимально возможный код. Избегай оверинжиниринга. Убирай неиспользуемые импорты.

## 3. INFRASTRUCTURE & ENVIRONMENT
- **Backend:** FastAPI (Python), PostgreSQL, Redis.
- **Frontend:** Next.js (App Router), Tailwind CSS.
- **Deployment:** Railway (Backend), Cloudflare Workers (Frontend).
- **Auth Service:** Node.js-бот (whatsapp-web.js) + Wappi API.
- **Communication:** Telegram (Primary notifications), WhatsApp (Auth & notifications).

## 4. DATA STORAGE GRID (The Absolute Truth)
| Сущность | Где хранится | Особенности |
| :--- | :--- | :--- |
| **Users** | PostgreSQL | `role`, `messenger_id`, `preferred_lang`. |
| **Posts** | PostgreSQL | `original_text`, `live_brief_ai`, `status` (active/closed). |
| **Comments** | PostgreSQL | Blind Bidding логика (скрыты от конкурентов). |
| **Chats** | PostgreSQL | Персистентный лог. |
| **Auth/Cache** | Redis | `auth_token:{token}` с TTL 7 дней. |

## 5. CORE PRODUCT LOGIC (The Soul)
- **Blind Bidding:** Рабочие видят только свои ставки. Заказчик видит всё. API отдает массив комментариев только если `req.user.id == post.author_id`.
- **Soft Delete:** Статус `active` -> `closed`. Пост физически не удаляется для истории аналитики.
- **Live-Brief (AI-powered):** Мы не меняем оригинал поста. Мы храним `original_text` и `live_brief_ai`. При добавлении нового уточняющего вопроса/ответа система триггерит LLM, которая обновляет `live_brief_ai`.
- **Communication:** Запрет на прямой Telegram-чат. Вся переписка — внутри платформы. Telegram/WhatsApp — только для уведомлений (push) со ссылкой на пост.
- **Localization:** 
    - Система "на лету" определяет язык сообщения.
    - Перевод осуществляется через LLM API. 
    - Исполнитель видит бриф и вопросы на языке, который выбрал при регистрации.

## 6. AUTHENTICATION PROTOCOL (Reverse OTP)
- **Flow:** Генерация `session_id` -> QR-код (Desktop) / DeepLink (Mobile) -> Бот -> Вебхук -> `wa_token` -> Авторизация.
- **Dual-Channel:** Использовать одновременно `whatsapp-web.js` (Self-hosted) и `Wappi API` как резерв.

## 7. EVOLUTION & SELF-IMPROVEMENT PROTOCOL
- **Anti-Bloat:** Если фича требует обучения пользователя — она запрещена.
- **Anti-Churn Logic:** Если время от публикации до первого комментария > 10 мин, система шлет автоматический пуш мастерам: "Есть заказ!".
- **Refactoring:** Если код функции превышает 3 уровня вложенности — обязательный рефакторинг.
- **Metrics:** При каждой итерации добавлять логирование "успешных сделок" (переход в чат -> обмен контактами -> статус closed), чтобы AI мог предлагать улучшения конверсии.