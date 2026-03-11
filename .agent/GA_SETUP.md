# Phase 15.1: Google Analytics Implementation Guide

## ✅ What Was Implemented

### 1. **Analytics Utility** (`src/lib/analytics.ts`)
- Centralized event tracking functions
- `trackWhatsAppClick()` — отслеживает клики на WhatsApp
- `trackPhoneClick()` — отслеживает вызовы
- Future: `trackServiceView()`, `trackBlogView()`

### 2. **Google Analytics Component** (`src/components/GoogleAnalytics.tsx`)
- Automatic GA4 script injection using `@next/third-parties`
- Requires `NEXT_PUBLIC_GA_ID` environment variable
- Gracefully falls back if GA ID is not set

### 3. **Updated CTA Components**
- **FloatingActions**: WhatsApp + Phone tracking
- **BlogCTA**: WhatsApp tracking
- **StickyCTA**: WhatsApp + Phone tracking

### 4. **Updated Layout** (`src/app/[locale]/layout.tsx`)
- GoogleAnalytics component added to `<head>`
- Injects gtag scripts on all pages

---

## 🚀 Setup Instructions (Required)

### Step 1: Get Your GA4 Property ID

1. Go to [https://analytics.google.com](https://analytics.google.com)
2. Sign in with your Google account (same one as Vercel/mushebi.ge domain)
3. Click **Admin** (bottom left)
4. Select **Mushebi.ge** property
5. Click **Property Settings**
6. Copy the **Property ID** (format: `G-XXXXXXXXXX`)

### Step 2: Add to Local Environment

Create `.env.local` file in project root:

```bash
NEXT_PUBLIC_GA_ID=G-YOUR_ID_HERE
```

Replace `G-YOUR_ID_HERE` with your actual Property ID (e.g., `G-1234ABCD5678`)

### Step 3: Test Locally

```bash
npm run dev
```

1. Open http://localhost:3000/ka
2. Click WhatsApp button (green floating action)
3. Go to Google Analytics → Real-time view
4. Should see "whatsapp_click" event in real-time

### Step 4: Deploy to Production

Once testing works locally:

```bash
git add .
git commit -m "Phase 15.1: Add Google Analytics event tracking"
git push origin main
```

On Vercel dashboard:
1. Go to **Settings → Environment Variables**
2. Add `NEXT_PUBLIC_GA_ID=G-YOUR_ID_HERE`
3. Redeploy

---

## 📊 Events Tracked

| Event | Source | Data |
|-------|--------|------|
| `whatsapp_click` | FloatingActions, BlogCTA, StickyCTA | `source`, `timestamp` |
| `phone_click` | FloatingActions, StickyCTA | `source`, `timestamp` |
| `cta_impression` | Future (Intersection Observer) | `cta_name`, `timestamp` |
| `service_view` | Future | `service`, `category`, `city` |
| `blog_view` | Future | `article_slug`, `article_title` |

---

## 🔍 Verification

### Local Testing
```bash
npm run dev
# Open DevTools → Network → look for "gtag/js" request
# Click WhatsApp button
# Check Google Analytics Real-time dashboard
```

### Production Verification
Once deployed:
1. Go to https://mushebi.ge/ka
2. Click WhatsApp button
3. Wait 5-10 seconds
4. Check Google Analytics Real-time view
5. Should see "whatsapp_click" event

---

## ⚙️ Future Enhancements

### Priority 1: Scroll-to-CTA Tracking
Add Intersection Observer to track when users see CTA sections:
```typescript
// Will use trackCTAImpression('BlogCTA') when visible
```

### Priority 2: Service Page Tracking
Track which services users view most:
```typescript
// In src/app/[locale]/[...slug]/page.tsx
trackServiceView(serviceName, category, city)
```

### Priority 3: Conversion Funnel
Create GA4 conversion events:
- Funnel: Visit → See CTA → Click WhatsApp → Contact Manager

---

## 🐛 Troubleshooting

### "NEXT_PUBLIC_GA_ID is not set"
- ✅ This is a warning, not an error
- Component returns `null` if ID is missing
- Add `.env.local` with your GA4 ID

### Events not showing in Google Analytics
1. Check `.env.local` has correct format: `G-XXXXX`
2. Verify Property ID in GA dashboard
3. Open DevTools → Console → type `window.gtag` (should not be undefined)
4. Wait for data to process (GA has slight latency)

### Still not working?
1. Check that GoogleAnalytics component is in layout head tag
2. Verify build: `npm run build` (should show 27/27 pages)
3. Check Vercel deployment logs for environment variable setup

---

## 📝 Files Modified

- ✅ `.env.local.example` — Template for GA ID
- ✅ `src/lib/analytics.ts` — NEW: Tracking utilities
- ✅ `src/components/GoogleAnalytics.tsx` — NEW: GA script injection
- ✅ `src/components/FloatingActions.tsx` — Added event tracking
- ✅ `src/components/Blog/BlogCTA.tsx` — Added event tracking
- ✅ `src/components/ServicePage/StickyCTA.tsx` — Added event tracking
- ✅ `src/app/[locale]/layout.tsx` — Added GoogleAnalytics component

---

## 📞 Next Phase: Phase 15.2 (Local Backlinks)

After GA is set up and working:
- Collect list of Georgian business directories
- Create outreach email template
- Automated seeding script (optional)

