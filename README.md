# Mushebi.ge

Service Marketplace (Lead Generation Platform) built with Next.js 14, TypeScript, and Tailwind CSS.

## Features

- **SEO First**: Optimized URL structure `[lang]/[category]/[service]/[city]`.
- **Performance**: Static generation support, lightweight UI.
- **i18n**: Support for Georgian (ka), English (en), Russian (ru).
- **Mobile First**: Design optimized for mobile users.
- **No-Auth**: Direct booking lead form.

## Project Structure

- `src/app`: App Router structure.
  - `[locale]`: Localization root.
    - `[...slug]`: Dynamic catch-all route for services.
- `src/data`: Static data for services and cities.
- `src/components`: UI components.
- `messages`: Translation files.

## Getting Started

1. Install dependencies:
   ```bash
   npm install
   ```

2. Run development server:
   ```bash
   npm run dev
   ```

3. Build for production:
   ```bash
   npm run build
   ```

## Key Components

- `LeadForm`: Booking modal.
- `StickyCTA`: Mobile floating action button.
- `PriceTable`: Data-driven pricing display.

## SEO

- Sitemap is auto-generated at `/sitemap.xml` (via `sitemap.ts`).
- Metadata is dynamically generated based on service and city.
