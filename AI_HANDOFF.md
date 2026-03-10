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
6. **Blog / Content Hub (Phase 11):**
   - Launched fully localized Blog section with SSR, dynamic metadata, and Schema.org.
   - Integrated "Relevant Articles" section on each service page to improve conversion and SEO link equity.
7. **Autonomous Analytics & Radar (Phase 12):**
   - **`ga-client.ts`**: Fetches real GSC clicks/impressions/CTR to guide content strategy.
   - **`competitor-radar.ts`**: Pure Node.js tool for market price monitoring.
   - **`gsc-ca-loop.ts`**: Now monitors both Services and Blog indexing autonomously.
8. **Price Optimization:**
   - Competitive price adjustments implemented in `src/data/services.ts` based on radar findings.
9. **Safety Protocols:**
   - Added **Self-Doubt & Verification** rules to `.agent/instructions.md`.
   - Forbidden `curl` in PowerShell; all tools moved to pure Node.js/Fetch.

## 🏗 Current Architecture Notes
- Dynamic Routing: `/[locale]/[categorySlug]/[serviceSlug]/[citySlug]` (Services) and `/[locale]/blog/[slug]` (Blog).
- Data Sources: `src/data/services.ts`, `src/data/cities.ts`, `src/data/districts.ts`, `src/data/blog.ts`.
- i18n: Uses `next-intl`. Layout passes `locale` explicitly.

## 🚀 Ideas for the NEXT Session (What to improve)
When starting a new session, ask the AI to verify production state via its new tools:
1. **Traffic Analysis:** Run `npx tsx .agent/tools/ga-client.ts` to see what pages are gaining traction.
2. **Content Strategy:** Add more targeted articles based on CTR/Position data from GSC.
3. **Price Competitiveness:** Re-run `npx tsx .agent/tools/competitor-radar.ts` to stay updated on market shifts.
4. **Deployment Verification:** Always check live URLs vs Local using `seo-auditor.ts`.

*Note for AI: Read this document to instantly regain context of the codebase status and SEO strategy.*
