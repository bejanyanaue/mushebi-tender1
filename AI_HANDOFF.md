# AI Session Handoff & SEO Context
**Date:** March 2026
**Project:** Mushebi.ge
**Framework:** Next.js (App Router), `next-intl` (ru, ka, en), Tailwind CSS.

## 📌 What was accomplished in the last session
We conducted a massive SEO overhaul to fix indexation issues ("Discovered - currently not indexed") and poor CTR.

1. **Unique Content Generation:**
   - Added unique, localized descriptions for all 15 services in `src/data/services.ts`.
   - Before this, all service/city combination pages had identical content, causing Google to ignore them.
2. **Server-Side Localization (`next-intl`):**
   - Fixed a critical bug where `useTranslations` (client-side) was causing Russian/English pages to render Georgian text on Vercel.
   - Switched to `await getTranslations()` and added `setRequestLocale(locale)` in `layout.tsx` and `page.tsx` for proper SSR language routing.
3. **UI Components fully Localized:**
   - `PriceTable`, `FAQ`, and feature blocks on Service pages are now 100% translated in `ka.json`, `ru.json`, and `en.json`.
4. **Sitemap Fixes:**
   - Removed 810 duplicate URLs from `sitemap.ts` (districts were being double-looped).
5. **Technical SEO Audit Fixes:**
   - **Canonical Tags:** Added dynamic `<link rel="canonical">` to `layout.tsx` and `page.tsx` via Next.js metadata `alternates` to prevent duplicate content flags from UTMs.
   - **Heading Hierarchy:** Changed `<h4/h3>` to `<h2>` on Feature blocks to ensure strict semantic flow (`H1 -> H2`).
   - **Schema:** Verified `FAQPage`, `BreadcrumbList`, and `Service`/`LocalBusiness` JSON-LD schemas are active and emitting dynamic prices correctly.

## 🏗 Current Architecture Notes
- Dynamic Routing: `/[locale]/[categorySlug]/[serviceSlug]/[citySlug]`
- Data Sources: `src/data/services.ts`, `src/data/cities.ts`, `src/data/districts.ts`.
- i18n: Uses `next-intl`. Layout passes `locale` explicitly to `NextIntlClientProvider` to keep Client Components in sync.

## 🚀 Ideas for the NEXT Session (What to improve)
When starting a new session with the AI, you can ask it to read this file (`AI_HANDOFF.md`), and continue with:
1. **Blog / Content Hub:** Create an SEO-driven blog (e.g., "How to choose a plumber in Tbilisi") to catch informational intent keywords.
2. **Backlink Strategy:** Plan a local directory submission strategy.
3. **Performance Tuning:** Optimize any remaining heavy images or scripts.
4. **Google Search Console Sync:** Review the GSC Coverage report to see if the "Discovered - not indexed" number is dropping after our fixes.

*Note for AI: Read this document to instantly regain context of the codebase status and SEO strategy.*
