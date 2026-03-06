---
description: Next.js App Router SEO & UI Best Practices (Mushebi.ge Learnings)
---

# Next.js SEO & UI Best Practices

To avoid repeating previous mistakes, ALWAYS follow these rules for Next.js App Router projects (especially multilingual apps utilizing `next-intl`):

## 1. SEO & Metadata
- **Never Hardcode Canonical Links in Layout:** Do not set a global `canonical: 'https://domain.com'` in `layout.tsx`. It forces all child pages to canonicalize to the root, which causes SEO indexing failures. Compute the `canonical` URL dynamically inside `generateMetadata` in `page.tsx` using the active `locale` and `slug`.
- **Dynamic Meta Languages:** Always output the `languages` `alternates` object with `/ka`, `/ru`, `/en` absolute paths inside `generateMetadata` so crawlers understand localized variations.

## 2. Accessibility (A11y) & Core Web Vitals
- **Visual Contrast Minimums:** Ensure grey subtext on white/light backgrounds passes AAA contrast minimums. Rely on `text-slate-500` or `text-gray-500` instead of `text-slate-400`.
- **Semantic Heading Hierarchy:** Do not skip heading levels purely for visual sizing. An `<h2>` must be followed by another `<h2>` or an `<h3>`. Do not jump from `<h2>` directly to `<h4>`.
- **Icon / Menu Buttons:** Interactive elements without visible text (like Hamburger menus, X buttons, Social links) MUST carry an `aria-label="Action Name"` attribute, or PageSpeed Insights will penalize the score.

## 3. Performance (LCP)
- **Font Rendering:** Always pass `display: 'swap'` when configuring `next/font/google` (e.g., `Inter({ subsets: ['latin'], display: 'swap' })`). This informs the browser to render system text instantly instead of blocking the paint while waiting for networking, crushing LCP times.

## 4. Multilingual Rendering (`next-intl`)
- **Server Components:** Whenever possible, resolve translations fully server-side using `await getTranslations()`. This prevents hydration flashes where the client briefly sees the fallback language before the JSON payload maps.
- **`setRequestLocale`:** Always call `setRequestLocale(locale)` at the top of localized Server Components to guarantee the locale binds to the layout parameter correctly.

## 5. Next.js Routing & Deployments (Vercel)
- **Root Redirects over Edge Middleware:** If internationalization middleware handles `/` routing, but Vercel's edge cache architecture mysteriously drops the request and returns a 404, the absolute safest rock-solid fallback is to configure a permanent redirect in `next.config.mjs` explicitly mapping `/` `destination: '/ka'`. Do not build a dummy `page.tsx` just to redirect.
