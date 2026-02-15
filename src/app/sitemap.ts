import { MetadataRoute } from 'next';
import servicesData from '@/data/services';
import citiesData from '@/data/cities';
import { routing } from '@/i18n/routing';

const BASE_URL = 'https://mushebi.ge'; // Change this to your actual domain

export default function sitemap(): MetadataRoute.Sitemap {
    const sitemapEntries: MetadataRoute.Sitemap = [];

    // 1. Static Pages (Home)
    routing.locales.forEach(locale => {
        sitemapEntries.push({
            url: `${BASE_URL}/${locale}`,
            lastModified: new Date(),
            changeFrequency: 'daily',
            priority: 1.0,
        });
    });

    // 2. Dynamic Service Pages
    // Loop: locale -> category -> service -> city
    routing.locales.forEach(locale => {
        servicesData.forEach(category => {
            category.services.forEach(service => {
                citiesData.forEach(city => {
                    sitemapEntries.push({
                        url: `${BASE_URL}/${locale}/${category.slug}/${service.slug}/${city.slug}`,
                        lastModified: new Date(),
                        changeFrequency: 'weekly',
                        priority: 0.8,
                    });
                });
            });
        });
    });

    return sitemapEntries;
}
