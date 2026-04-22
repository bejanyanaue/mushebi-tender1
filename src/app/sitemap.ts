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

    // 2. Dynamic Service Pages — ka + ru, major cities only.
    // Tbilisi district pages are noindex (thin content), so excluded from sitemap.
    const MAJOR_CITY_SLUGS = ['tbilisi', 'batumi', 'kutaisi', 'rustavi', 'zugdidi', 'poti'];
    const majorCitiesData = citiesData.filter(c => MAJOR_CITY_SLUGS.includes(c.slug));

    const priorityLocales = ['ka', 'ru'];
    priorityLocales.forEach(locale => {
        servicesData.forEach(category => {
            category.services.forEach(service => {
                majorCitiesData.forEach(city => {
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

    // 3. English pages — major cities with higher priority for Tbilisi
    // EN pages drive 0-CTR high-impression queries (moving companies, piano moving company near me)
    const majorCities = majorCitiesData;
    majorCities.forEach(city => {
        servicesData.forEach(category => {
            category.services.forEach(service => {
                sitemapEntries.push({
                    url: `${BASE_URL}/en/${category.slug}/${service.slug}/${city.slug}`,
                    lastModified: new Date(),
                    changeFrequency: 'weekly',
                    priority: city.slug === 'tbilisi' ? 0.8 : 0.6,
                });
            });
        });
    });

    // 4. Vacancies Page — all locales
    routing.locales.forEach(locale => {
        sitemapEntries.push({
            url: `${BASE_URL}/${locale}/vacancies`,
            lastModified: new Date(),
            changeFrequency: 'weekly',
            priority: 0.8,
        });
    });

    // 6. Blog Index — all locales
    routing.locales.forEach(locale => {
        sitemapEntries.push({
            url: `${BASE_URL}/${locale}/blog`,
            lastModified: new Date(),
            changeFrequency: 'weekly',
            priority: 0.8,
        });
    });

    // 7. Blog Posts — all locales
    const { blogData } = require('@/data/blog');
    routing.locales.forEach(locale => {
        blogData.forEach((post: any) => {
            sitemapEntries.push({
                url: `${BASE_URL}/${locale}/blog/${post.slug}`,
                lastModified: new Date(),
                changeFrequency: 'monthly',
                priority: 0.7,
            });
        });
    });

    return sitemapEntries;
}

