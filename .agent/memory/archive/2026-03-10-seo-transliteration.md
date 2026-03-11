# 2026-03-10: SEO Transliteration and Blog Expansion

## Files Modified
*   `src/data/blog.ts`
*   `src/data/services.ts`
*   `src/app/[locale]/[...slug]/page.tsx`
*   `.agent/instructions.md`
*   `AI_HANDOFF.md`
*   `scripts/inject-seo.ts` (New Script)

## Logic Implemented
1.  **Blog Content Hub Expansion:** Added a new tri-lingual article on "Construction Waste Removal" (stroy musor / nagvis gatana) with integrated SEO keywords (`shavi musha`) into `src/data/blog.ts`.
2.  **Memory Architecture Update:** Cleaned up `.agent/instructions.md` to solely hold rigid rules, moving all active tasks exclusively to `AI_HANDOFF.md` as the single source of truth for current tasks.
3.  **Advanced "Hidden" Transliteration for SEO (Phase 13):**
    *   Instead of polluting the premium UI with Latin text, we implemented a White-Hat SEO technique leveraging `Schema.org` JSON-LD.
    *   Updated the `generateMetadata` and `application/ld+json` script in `page.tsx`. Specifically, added the `"alternateName"` attribute to the `"Service"` schema object, seamlessly pulling in the transliterated SEO keywords from `servicesData`.
    *   Wrote and executed a Node.js script (`scripts/inject-seo.ts`) to programmatically inject the most popular Latin-searched terms (like *'musha dgiurad'*, *'avejis gadazidva'*, *'satvirto taxi'*) into the `seoKeywords.ka` arrays in `src/data/services.ts`.
4.  **Traffic Analysis:** Ran `ga-client.ts` which verified actual active rankings for English terms (*piano moving company near me*) and strong CTR on localized Georgian URLs.

## Constants / Functions Added
*   Added `scripts/inject-seo.ts` for automated parsing and updating of `seoKeywords` within a large data file.
*   Added `"alternateName": service.seoKeywords?.ka || undefined` to the Schema.org Service definition.
