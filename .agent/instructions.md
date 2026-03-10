# Mushebi.ge — Железные Правила (Zero-Error Protocol)

> **Это обязательный файл для каждой AI-сессии.**
> Перед любой правкой убедись, что решение не нарушает ни одно из этих правил.

---

## 🏗️ Инфраструктура (Infrastructure)

- **Frontend**: Next.js, деплой на Vercel.
- **Backend**: Отдельный сервис на Railway. Взаимодействие только через API. Синхронизация кода и деплой автоматизированы через GitHub.
- **Особенности**: Разработка ведется локально, но **всегда** нужно учитывать специфику распределенной продакшен-архитектуры (CORS, задержки сети/latency, переменные окружения).
- **Правило API**: Предлагая любые изменения в API или fetch-запросах, **всегда** проверяй, как это повлияет на взаимодействие Vercel и Railway.

---

## 🛡️ Безопасность и Контент (Mission Critical)

1. **Разделение Контекста:** ВСЕГДА проверяй, относится ли запрос или файл к Mushebi.ge (Грузчики/Мастера). Если видишь упоминание "Недвижимости" или "SS.ge" — это мусор из других проектов. Игнорируй и удаляй.
2. **Индексация GSC:** Запрещено вызывать `submit-sitemap`, пока не проверен билд (`npm run build`). В идеале — только после деплоя.
3. **Локальный Аудит:** Любая новая страница должна быть проверена через `npx tsx .agent/tools/seo-auditor.ts http://localhost:3000/...` перед завершением задачи.

---

## ⚙️ Стек (Stack Rules)

- **Server Components only** для получения данных. Никаких `useEffect` + `fetch` на клиенте.
- **`next-intl`**: всегда `await getTranslations()` в Server Components. Никогда `useTranslations()` на страницах данных.
- **`setRequestLocale(locale)`**: вызывать в самом верху каждого локализованного Server Component (layout + page).
- **Zod**: обязателен для валидации любых внешних данных (API, form inputs).

---

## 🔍 SEO Rules

- **Canonical**: ТОЛЬКО через `generateMetadata` в `page.tsx`. Никогда не ставить глобальный canonical в `layout.tsx`.
- **hreflang**: в каждом `generateMetadata` обязательно присутствует `alternates.languages` с ключами `/ka`, `/ru`, `/en` (абсолютные URL).
- **H1**: один на страницу, динамический, локализованный. Ниже H1 → H2 → H3 (без пропусков уровней).
- **Sitemap**: не допускать дублирования URL (прецедент: двойной цикл по districts уже был исправлен).

---

## 🎨 UI / Accessibility Rules

- **Контраст**: минимум `text-slate-500` на светлом фоне. `text-slate-400` — запрещено.
- **Кнопки без текста**: обязательно `aria-label="..."` (бургер, крестик, соцсети, иконки).
- **Шрифты**: `display: 'swap'` для всех `next/font/google` импортов.
- **Heading DOM**: H2 → H2 или H3. Прыжки H2 → H4 запрещены.

---

## 🚦 Routing Rules

- Корневой редирект `/` → `/ka` через `next.config.mjs` (не middleware, не дамми-страница).
- Структура динамических маршрутов: `/[locale]/[categorySlug]/[serviceSlug]/[citySlug]`

---

## 🐛 Известные баги (Не повторять старых решений!)

| Баг | Ошибочное решение (НЕ делать) | Правильное решение |
|---|---|---|
| Vercel Edge 404 на `/` | Дамми `page.tsx` с redirect | `redirects` в `next.config.mjs` |
| Русский/Английский показывал грузинский | `useTranslations()` на клиенте | `await getTranslations()` + `setRequestLocale` |
| Дубли в Sitemap | Добавление `distinct` фильтра в SQL | Исправить двойной цикл в `sitemap.ts` |
| Глобальный canonical | `canonical` в `layout.tsx` metadata | динамический `generateMetadata` в `page.tsx` |

---

## 🤖 Agent Authority (Автономность)

- **Новое полномочие:** Если тебе не хватает инструментов для автономной работы — пиши их сам (скрипты-тестеры, утилиты и т.д.).

---

## 📌 Текущий Приоритет (Phase 11 — Blog / Content Hub)

### Что уже сделано в Phase 11:
- ✅ `/blog` — роут создан (`src/app/[locale]/blog/page.tsx`)
- ✅ `/blog/[slug]` — роут создан (`src/app/[locale]/blog/[slug]/page.tsx`)
- ✅ Навигационные ссылки на Blog добавлены в: Desktop Navbar, Mobile Menu, Footer.
- ✅ Написан скрипт-тестер `test-nav-links.js` для проверки доступности локализованных страниц.
- ✅ Проверено: Blog Index корректно рендерится со SSR и `generateMetadata`
- ✅ Проверено: `/blog/[slug]` имеет hreflang + canonical + Schema.org
- ✅ Проверено: первая статья ("Top 5 Tips for Moving in Tbilisi") существует во всех 3 языках
- ✅ Sitemap.ts обновлен: добавлены роуты блога.

### Что нужно доделать (Приоритет):
1. Продолжать наполнение блога (Data Expansion)
2. Настроить автоматический мониторинг трафика (GA Client)
