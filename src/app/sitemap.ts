import { MetadataRoute } from 'next';
import servicesData from '@/data/services';
import citiesData from '@/data/cities';
import { routing } from '@/i18n/routing';

const BASE_URL = 'https://mushebi.ge';

export default function sitemap(): MetadataRoute.Sitemap {
    const sitemapEntries: MetadataRoute.Sitemap = [];

    // 1. Static Pages (Home) — all locales
    routing.locales.forEach(locale => {
        sitemapEntries.push({
            url: `${BASE_URL}/${locale}`,
            lastModified: new Date(),
            changeFrequency: 'daily',
            priority: 1.0,
        });
    });

    // 2. Dynamic Service Pages
    // citiesData already includes both major cities AND Tbilisi districts
    // We only generate for ka + ru (main audience) to preserve crawl budget
    const priorityLocales = ['ka', 'ru'];
    priorityLocales.forEach(locale => {
        servicesData.forEach(category => {
            category.services.forEach(service => {
                citiesData.forEach(city => {
                    sitemapEntries.push({
                        url: `${BASE_URL}/${locale}/${category.slug}/${service.slug}/${city.slug}`,
                        lastModified: new Date(),
                        changeFrequency: 'weekly',
                        priority: city.slug === 'tbilisi' ? 0.9 : 0.7,
                    });
                });
            });
        });
    });

    // 3. English pages — only for major cities (not districts)
    const majorCities = citiesData.slice(0, 6); // First 6 are major cities
    majorCities.forEach(city => {
        servicesData.forEach(category => {
            category.services.forEach(service => {
                sitemapEntries.push({
                    url: `${BASE_URL}/en/${category.slug}/${service.slug}/${city.slug}`,
                    lastModified: new Date(),
                    changeFrequency: 'monthly',
                    priority: 0.5,
                });
            });
        });
    });

    return sitemapEntries;
}

