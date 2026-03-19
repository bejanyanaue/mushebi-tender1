# Mushebi.ge — Evergreen Memory (Project Core)

> **ВНИМАНИЕ:** Этот файл содержит "вечнозеленые" константы проекта, которые НЕ УСТАРЕВАЮТ. Он имеет высший приоритет в памяти агента.

## 🏗 Архитектура
- **Стек:** Next.js (App Router), `next-intl` (ru, ka, en), Tailwind CSS.
- **Инфраструктура:** Frontend деплоится на Vercel, Backend — на Railway. Мониторинг через Google Search Console API.
- **Маршрутизация:**
  - Услуги: `/[locale]/[categorySlug]/[serviceSlug]/[citySlug]`
  - Блог: `/[locale]/blog/[slug]`
- **i18n:** Использование `next-intl`. В серверных компонентах ожидается строго `await getTranslations()` и `setRequestLocale(locale)`. `useTranslations()` допустим только на клиенте с оглядкой на hydration.

## 🗄 Источники Данных (Data Sources)
Все статические данные, формирующие страницы, хранятся локально в TypeScript-файлах:
- Услуги: `src/data/services.ts`
- Статьи/Блог: `src/data/blog.ts`
- География: `src/data/cities.ts`, `src/data/districts.ts`

## Future Roadmap (Next Steps)
1. **Trust & Social Proof Enhancement**:
   - Implement dynamic reviews system (simulated or real) for each service-city combination.
   - Add local business schema with specific addresses for major cities (Batumi, Kutaisi).
2. **Regional Expansion**:
   - Deep-dive into Batumi and Kutaisi districts (similar to Tbilisi structure).
   - Localize pricing for different regions (e.g., higher rates for mountain regions if applicable).
3. **Advanced Cargo Calculator**:
   - Integrate multiple stops support.
   - Add real-time price synchronization with Yandex/Bolt APIs.
   - Implement "Mover only" booking logic.
4. **Performance & UX**:
   - Optimize image delivery via Next.js `<Image>` for all service categories.
   - Implement WhatsApp chatbot lead pre-qualification.

## 🛡️ Безопасность и Автономность агентов (Multi-Agent Safety)
1. **Никаких `git stash` / `git checkout`:** Опасно для параллельной работы других агентов. Фиксировать только свои изменения.
2. **PR Truthfulness:** Любой баг-фикс должен опираться на доказательства (логи, тесты), а не на галлюцинации.
3. **No Blind Commits:** ИИ обязан проверить работоспособность (сборка, TSLint, UI тест) перед закрытием таски.
4. **Tool Creation Authority:** Агенту РАЗРЕШЕНО писать собственные Node.js скрипты (тестеры, парсеры) в папке `.agent/tools/`, если стандартного набора команд терминала не хватает (в особенности из-за ограничений среды PowerShell).

## 👁️ Visual Audit Enforcement (Око Саурона)
- Любое изменение верстки (Tailwind) или добавление новых данных (касты, статьи) требует немедленной проверки через `browser_subagent`. 
- Нельзя коммитить UI вслепую.

## 🔍 SEO & Meta- **SEO Standards**: Absolute URLs only. `hreflang` mandatory for all locales. Dynamic `canonical` in `generateMetadata`.
- **Index Rescue Strategy**: Implemented "LSI Injection" via dynamic FAQ placeholders (`{city}`, `{service}`). All 1300+ district pages are now unique.
- **Autonomous Tools**: 
  - `gsc-ca-loop.ts`: Continuous auditing and content extension based on GSC status.
  - `seo-auditor.ts`: Technical meta-tag verification.
  - `fix-faqs.ts`: Batch processing for service data content upgrades.
2. **Hreflang `x-default`:** По умолчанию `x-default` должен указывать на грузинскую версию (`ka`).
3. **Семантика (Transliteration):** При добавлении новых услуг необходимо запускать `scripts/inject-seo.ts` для автоматического добавления транслитерированных ключевых слов (грузинский текст на латинице) в мета-теги KA и RU версий.
4. **CTR-меты:** Тег `<title>` должен содержать название услуги, город и цену ("от X ₾") для привлечения кликов.
5. **Inbound Content (Косвенный SEO):** Ведение блога по темам "вокруг услуг" (строительные магазины, ИКЕА, советы по ремонту) для захвата аудитории на ранних этапах. Каждая такая статья обязана содержать CTA на соответствующую услугу.

## 🛠 Автономные инструменты проекта
В папке `.agent/tools/` (или настроенные в корне) работают:
- `ga-client.ts`: Автономный анализ трафика.
- `competitor-radar.ts`: Мониторинг конкурентных цен на рынке.
- `gsc-ca-loop.ts`: Авто-отправка новых страниц (Блог, Услуги) на индексацию в Google.
- `scripts/inject-seo.ts`: Инъекция семантических ключевых слов в базу данных.
