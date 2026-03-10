import { google } from 'googleapis';
import * as path from 'path';
import * as fs from 'fs';
import { servicesData } from '../../src/data/services';

// Helper to write back to services.ts
function updateServicesDataFile(newServicesData: any) {
    const filePath = path.join(process.cwd(), 'src', 'data', 'services.ts');
    const content = `export const servicesData = ${JSON.stringify(newServicesData, null, 4)};\n\nexport default servicesData;\n`;
    fs.writeFileSync(filePath, content, 'utf-8');
    console.log('✅ Файл src/data/services.ts успешно обновлен (добавлен LSI/FAQ контент).');
}

// Function to simulate generating LSI Content / FAQ
function generateLSIContent(serviceSlug: string) {
    console.log(`🧠 AI Агент генерирует новый LSI-контент для услуги: ${serviceSlug}...`);
    // В реальном агенте здесь мог бы быть вызов OpenAI API или Gemini API.
    // Сейчас мы генерируем шаблонный, но уникальный FAQ.
    return {
        question: {
            ka: `რატომ უნდა ავირჩიოთ ${serviceSlug} ჩვენთან?`,
            ru: `Почему стоит выбрать ${serviceSlug} у нас?`,
            en: `Why choose our ${serviceSlug} service?`
        },
        answer: {
            ka: "ჩვენ გთავაზობთ საუკეთესო ხარისხს, სწრაფ მომსახურებას და კონკურენტულ ფასებს ბაზარზე.",
            ru: "Мы предлагаем высочайшее качество, быстрое обслуживание и самые конкурентные цены на рынке.",
            en: "We offer the highest quality, fast service, and the most competitive prices on the market."
        }
    };
}

async function main() {
    const keyFilePath = path.join(process.cwd(), 'google-credentials.json');

    if (!fs.existsSync(keyFilePath)) {
        console.error('❌ Ошибка: Файл google-credentials.json не найден!');
        process.exit(1);
    }

    const auth = new google.auth.GoogleAuth({
        keyFile: keyFilePath,
        scopes: ['https://www.googleapis.com/auth/webmasters'],
    });

    const searchconsole = google.searchconsole({ version: 'v1', auth });
    const siteUrl = 'https://mushebi.ge/';

    let isFileUpdated = false;

    console.log('🔄 Запуск Continuous Auditing (CA) Loop для сервисных страниц...\n');

    for (const category of servicesData) {
        for (const service of category.services) {
            // Test Russian URL as primary metric
            const targetUrl = `${siteUrl}ru/${category.slug}/${service.slug}`;
            console.log(`Проверка: ${targetUrl}`);

            let isIndexed = false;
            let verdict = 'UNKNOWN';

            try {
                const inspection = await searchconsole.urlInspection.index.inspect({
                    requestBody: {
                        inspectionUrl: targetUrl,
                        siteUrl: siteUrl,
                    }
                });
                const indexStatus = inspection.data.inspectionResult?.indexStatusResult;
                verdict = indexStatus?.verdict || 'UNKNOWN';

                if (verdict === 'PASS') {
                    isIndexed = true;
                    console.log(`✅ URL проиндексирован.`);
                } else {
                    console.log(`⚠️ Вердикт: ${verdict} | Покрытие: ${indexStatus?.coverageState}`);
                }
            } catch (err: any) {
                console.log(`⚠️ Ошибка API при проверке: ${err.message}. Пропускаем...`);
                // For demo/testing, assume NOT INDEXED if API fails (e.g. quota limit)
                // In production, we should handle this carefully.
                continue;
            }

            // If not indexed (e.g. Discovered, Crawled but not indexed, etc.)
            if (!isIndexed || verdict.includes('FAIL')) {
                console.log(`🚀 Инициируем автономное расширение контента (LSI Injection) для ${service.slug}...`);

                const newFaq = generateLSIContent(service.slug);
                if (!service.faq) service.faq = [];

                // Prevent duplicate addition for the template
                const exists = service.faq.some((f: any) => f.question.ru === newFaq.question.ru);
                if (!exists) {
                    service.faq.push(newFaq);
                    isFileUpdated = true;
                    console.log(`➕ Добавлен новый FAQ пункт для ${service.slug}`);

                    // Request re/indexing immediately after
                    try {
                        // Assuming sitemaps ping is the easiest way to request re-crawl within Quotas
                        await searchconsole.sitemaps.submit({
                            siteUrl: siteUrl,
                            feedpath: `${siteUrl}sitemap-ru.xml`,
                        });
                        console.log(`✅ Google уведомлен (Пинг Sitemap) об обновлении контента для ${service.slug}`);
                    } catch (e: any) {
                        console.log(`⚠️ Не удалось уведомить Google: ${e.message}`);
                    }

                } else {
                    console.log(`ℹ️ LSI контент уже был добавлен ранее.`);
                }
            }
        }

        console.log('\n🔄 Проверка статей Блога...\n');
        const { blogData } = require('../../src/data/blog');

        for (const post of blogData) {
            const targetUrl = `${siteUrl}ru/blog/${post.slug}`;
            console.log(`Проверка: ${targetUrl}`);

            try {
                const inspection = await searchconsole.urlInspection.index.inspect({
                    requestBody: {
                        inspectionUrl: targetUrl,
                        siteUrl: siteUrl,
                    }
                });
                const verdict = inspection.data.inspectionResult?.indexStatusResult?.verdict || 'UNKNOWN';

                if (verdict === 'PASS') {
                    console.log(`✅ Статья проиндексирована.`);
                } else {
                    console.log(`⚠️ Вердикт для статьи: ${verdict}. Отправляем запрос на индексацию...`);
                    await searchconsole.sitemaps.submit({
                        siteUrl: siteUrl,
                        feedpath: `${siteUrl}sitemap.xml`, // Общий sitemap
                    });
                }
            } catch (err: any) {
                console.log(`⚠️ Ошибка API для блога: ${err.message}`);
            }
            console.log('---------------------------------------------------');
        }

        if (isFileUpdated) {
            updateServicesDataFile(servicesData);
            console.log('\n🎉 Continuous Auditing завершен. Данные обновлены, требуется коммит/деплой.');
        } else {
            console.log('\n✅ CA Loop завершен. Все проверенные URL в порядке или уже расширены.');
        }
    }

    main().catch(console.error);
