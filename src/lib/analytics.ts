/**
 * Mushebi.ge Analytics Utility
 * Centralized event tracking for WhatsApp, Phone, and other conversions
 */

export function trackEvent(eventName: string, eventData?: Record<string, any>) {
    // Use gtag.js if available (injected by @next/third-parties/google)
    if (typeof window !== 'undefined' && (window as any).gtag) {
        (window as any).gtag('event', eventName, eventData);
    } else {
        // Fallback: log to console in dev mode
        console.log(`[Analytics Event] ${eventName}`, eventData);
    }
}

/**
 * Track WhatsApp Click
 */
export function trackWhatsAppClick(source: string, locale?: string) {
    trackEvent('contact_whatsapp', {
        source: source,
        locale: locale,
        timestamp: new Date().toISOString(),
    });
}

/**
 * Track Phone Call Click
 */
export function trackPhoneClick(source: string, locale?: string) {
    trackEvent('contact_phone', {
        source: source,
        locale: locale,
        timestamp: new Date().toISOString(),
    });
}

/**
 * Track Viber Click
 */
export function trackViberClick(source: string, locale?: string) {
    trackEvent('contact_viber', {
        source: source,
        locale: locale,
        timestamp: new Date().toISOString(),
    });
}

/**
 * Track Telegram Click
 */
export function trackTelegramClick(source: string, locale?: string) {
    trackEvent('contact_telegram', {
        source: source,
        locale: locale,
        timestamp: new Date().toISOString(),
    });
}

/**
 * Track price request click (Get Price CTA)
 */
export function trackRequestClick(source: string) {
    trackEvent('click_request', {
        source,
        timestamp: new Date().toISOString(),
    });
}

/**
 * Track CTA Impression
 */
export function trackCTAImpression(ctaName: string) {
    trackEvent('cta_impression', {
        cta: ctaName,
        timestamp: new Date().toISOString(),
    });
}

/**
 * Track Service Page View with Service Details
 */
export function trackServiceView(serviceName: string, category: string, city: string) {
    trackEvent('service_view', {
        service: serviceName,
        category: category,
        city: city,
        timestamp: new Date().toISOString(),
    });
}

/**
 * Track Blog Article View
 */
export function trackBlogView(articleSlug: string, articleTitle: string) {
    trackEvent('blog_view', {
        article_slug: articleSlug,
        article_title: articleTitle,
        timestamp: new Date().toISOString(),
    });
}
