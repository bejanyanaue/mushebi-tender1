/**
 * Google Analytics Setup for Mushebi.ge
 * 
 * IMPORTANT: Set GA_ID in .env.local before deployment
 * Get your Google Analytics 4 Property ID from:
 * https://analytics.google.com → Admin → Property Settings
 * 
 * Format: G-XXXXXXXXXX
 */

'use client';

import Script from 'next/script';

export default function GoogleAnalytics() {
  const gaId = process.env.NEXT_PUBLIC_GA_ID;

  if (!gaId) {
    console.warn('⚠️ NEXT_PUBLIC_GA_ID is not set. Analytics not enabled.');
    return null;
  }

  return (
    <>
      {/* Google Analytics Script */}
      <Script
        strategy="afterInteractive"
        src={`https://www.googletagmanager.com/gtag/js?id=${gaId}`}
      />
      
      {/* Initialize gtag */}
      <Script
        id="google-analytics"
        strategy="afterInteractive"
        dangerouslySetInnerHTML={{
          __html: `
            window.dataLayer = window.dataLayer || [];
            function gtag(){dataLayer.push(arguments);}
            gtag('js', new Date());
            gtag('config', '${gaId}', {
              page_path: window.location.pathname,
              anonymize_ip: true,
            });
          `,
        }}
      />
    </>
  );
}
