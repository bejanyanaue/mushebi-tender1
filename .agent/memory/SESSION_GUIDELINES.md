# Session Guidelines & Lessons Learned
**Document Status:** Living Document (updated after each major session)
**Last Updated:** March 11, 2026
**Session Focus:** WhatsApp Lead Optimization (Phases 17-17.1)

---

## 🚨 CRITICAL ERRORS TO AVOID (Из опыта этой сессии)

### ❌ Error #1: Hardcoded Localized Content (BlogCTA)
**Что произошло:**
- Создали BlogCTA с hardcoded переводами прямо в компонент
- `const content = { ka: {...}, ru: {...}, en: {...} }`
- Нарушило паттерн `next-intl` для проекта

**Почему ошибка:**
- Не масштабируется при добавлении новых языков
- Сложнее поддерживать переводы (разбросаны по разным файлам)
- Нарушает DRY принцип

**Правильное решение:**
```tsx
// ✅ ПРАВИЛЬНО: Используй next-intl hooks
const t = useTranslations('BlogCTA');
const title = t('title');  // из messages/[lang].json
```

**Lesson:** Все текстовые строки, которые могут быть переведены → в `messages/[lang].json`, НЕ в компоненты.

---

### ❌ Error #2: Passing Locale Prop When It's Already Available
**Что произошло:**
- Добавили `locale` параметр в BlogCTA: `<BlogCTA locale={locale} />`
- Потом пришлось удалять, потому что `next-intl` уже дает доступ через контекст

**Почему ошибка:**
- И компонент, и хук `useTranslations()` автоматически получают текущий `locale` из middleware
- Передача параметра = избыточность и путаница

**Правильное решение:**
```tsx
// ✅ next-intl handles locale context automatically
const t = useTranslations('BlogCTA');
// locale уже известен внутри компонента через контекст
```

**Lesson:** Если используешь `next-intl` в проекте — не передавай `locale` вручную в пропсы.

---

### ❌ Error #3: Blog Component With Static Text Nodes
**Что произошло:**
- "Заказать сервис" на русском языке показывался даже когда пользователь выбрал КА или EN
- Пользователь сразу это заметил → пришлось исправлять

**Почему ошибка:**
- Не провели визуальную проверку на всех языках перед коммитом
- "Быстро заметить ошибку" не = не было ошибки

**Правильное решение:**
```
ОБЯЗАТЕЛЬНО проверить:
1. Открыть браузер http://localhost:3000/ka/blog/... (КА версия)
2. Переключить язык на RU, EN
3. Убедиться что ВСЕ текст поменялся
```

**Lesson:** ANY UI change → immediate visual audit on ALL locales before git commit.

---

## ✅ BEST PRACTICES THAT WORKED

### Practice #1: Direct WhatsApp Link Over Modal Form
**Что сделали:**
- Убрали LeadForm modal (требовал заполнения)
- Заменили на прямую ссылку: `https://wa.me/995599994875`

**Почему работает:**
- ✅ Zero handoff friction (сразу в чат)
- ✅ Higher conversion (люди любят мессенджеры)
- ✅ Better analytics (сами менеджеры видят кто пишет)
- ✅ Can A/B test later (form + WhatsApp одновременно)

**Lesson:** Для B2B/сервисных проектов → прямые чаты优先于 формы.

---

### Practice #2: Atomic Git Commits
**Что сделали:**
- Commit #1: WhatsApp кнопки (ui + icons)
- Commit #2: Локализация (translations)
- Commit #3: Memory update

**Почему работает:**
- ✅ Легче откатывать (revert одного баги не сломает всё)
- ✅ Clear git history (видно какие изменения когда)
- ✅ Easier code review
- ✅ Multi-agent safety (другой агент может влиться между коммитами)

**Lesson:** One feature = one atomic commit. No mega-commits.

---

### Practice #3: Testing Build Before Deploy
**Что сделали:**
```bash
npm run lint  # ESLint проверка
npm run build # Production build
git push      # Только тогда деплой
```

**Почему работает:**
- ✅ Prevents broken production builds
- ✅ Catches type errors early
- ✅ Verifies all 27 pages compile

**Lesson:** ALWAYS: lint → build → push. Никогда не пропускай эти шаги.

---

## 🎯 KEY DECISIONS MADE THIS SESSION

### Decision #1: Remove LeadForm Entirely
**Решение:** Убрали modal форму, оставили только WhatsApp/Call CTA.

**Обоснование:**
- Юзер сказал: "операторы сами подбирают цену"
- Форма была лишняя инфраструктура
- WhatsApp = прямое общение с оператором

**Future:** Если понадобится форма для analytics → можно добавить позже с A/B тестом.

---

### Decision #2: Exclude Dynamic Pricing Engine
**Решение:** Удалили из Phase 15 задач.

**Обоснование:**
- Юзер: "цены подбираются индивидуально"
- Competitor-radar инструмент не нужен
- Manual pricing через оператора = корректнее

**Follow-up:** Если появится need → пересоздать как Priority #4.

---

### Decision #3: BlogCTA Dynamic Translations
**Решение:** Переместили все тексты в messages JSON + используем next-intl.

**Обоснование:**
- Align with project standards
- Single source of truth для переводов
- Масштабируется если добавить язык

---

## 🔧 TECHNICAL PATTERNS TO USE NEXT TIME

### Pattern #1: Migrations in Code
Если нужно refactor большой компонент:
```tsx
// ❌ Плохо: всё переписать одним PR
// ✅ Хорошо: 
// - Commit 1: Добавить новую логику (параллельно старой)
// - Commit 2: Switch to новой, удалить старую
// - Commit 3: Cleanup
```

### Pattern #2: Message File Structure
```
messages/
├── ru.json     (root keys: HomePage, ServicePage, BlogCTA, Blog...)
├── ka.json
└── en.json
```
Когда добавляешь новый компонент:
1. Добавить перевод во ВСЕ 3 файла одновременно
2. Использовать `useTranslations('ComponentName')` в компоненте
3. Не дублировать текст

### Pattern #3: Git Commit Message Format
```
// ✅ Good
Commit: "Phase 17: WhatsApp optimization - direct CTA integration"

// ❌ Bad
Commit: "fix stuff"
```

---

## ⚠️ ANTI-PATTERNS TO AVOID

| Anti-Pattern | Why Bad | Solution |
|---|---|---|
| Locale prop passing | Redundant with next-intl | Use hooks only |
| Hardcoded translations in TSX | Not maintainable | messages/*.json |
| Skipping linting before commit | Breaks production | `npm run lint` always |
| UI changes without browser check | Catches issues too late | Open browser, test all locales |
| Mega commits (many features) | Hard to revert | Atomic commits (1 feature) |
| Assuming "it works locally" | Vercel builds are different | Always run `npm run build` |
| Not updating memory after session | AI forgets patterns | THIS FILE! |

---

## 📋 NEXT SESSION CHECKLIST

When starting a new session:

- [ ] Read `AI_HANDOFF.md` for current priorities
- [ ] Check `.agent/instructions.md` for ZERO-ERROR protocol
- [ ] Review this file (SESSION_GUIDELINES.md) for lessons
- [ ] Verify git is clean (`git status`)
- [ ] **Always confirm:** Is this a UI change? → Will visual audit AFTER write
- [ ] **Always confirm:** Do I need translations? → Add to `messages/[lang].json` first
- [ ] **Terminal habit:** lint → build → test locally → git push
- [ ] **Memory update:** After every completed task, update `AI_HANDOFF.md` with new status

---

## 📊 SESSION METRICS (March 11, 2026)

| Metric | Value | Status |
|--------|-------|--------|
| Commits | 3 | ✅ |
| Files Changed | 6 | ✅ |
| Build Errors | 0 | ✅ |
| Lint Errors | 0 | ✅ |
| Type Errors | 0 | ✅ |
| UI Audit Gaps | 1 (BlogCTA early) | ⚠️ Fixed |
| Production Status | Live | ✅ |
| Time to Deploy | ~5 min | ✅ |

---

## 🧠 COGNITIVE PATTERNS FOR AI

### Question to Ask Before Every Change
1. **Context:** What locale(s) will see this text?
2. **Data Flow:** Is this static data or from DB?
3. **Scale:** Will this work if we add 10 more features?
4. **Test:** Can I verify this works on browser before push?

### Red Flags to Watch
- 🚩 Hardcoded strings in TSX files
- 🚩 Locale parameters passed down components
- 🚩 UI changes without before/after verification
- 🚩 Commits without lint/build checks
- 🚩 Using old patterns from earlier phases
- 🚩 **Keyboard layout trap:** ensure English layout when typing git/terminal commands; Russian letters like "с" can sneak into `git` and cause errors.

### Green Flags (You're On Track)
- ✅ All text in messages files
- ✅ Atomic, well-described commits
- ✅ Visual verified on all locales
- ✅ Clean build output
- ✅ Memory file updated

---

## 🔮 FUTURE SESSIONS (Phase 15 Priorities)

**WHEN YOU START NEXT SESSION:**

1. **Advanced Analytics** (HIGH)
   - Enhance `ga-client.ts` 
   - Track: WhatsApp clicks, Call events, Scroll depth
   - Output: GTM segments for operator dashboard

2. **Local Backlink Strategy** (MEDIUM)
   - Research Georgian business directories
   - Create outreach template
   - Output: JSON with partners + contact info

3. **NOT:** Dynamic Pricing (EXCLUDED per user decision)

---

**END OF SESSION GUIDELINES**

*This document is a living record. Update it after each major session with new lessons.*
