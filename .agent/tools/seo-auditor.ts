import * as cheerio from 'cheerio';

async function auditUrl(url: string) {
    try {
        console.log(`\n🔍 Запуск SEO аудита для: ${url}`);
        const response = await fetch(url);
        if (!response.ok) {
            console.error(`❌ Ошибка загрузки страницы: ${response.status} ${response.statusText}`);
            return;
        }

        const html = await response.text();
        const $ = cheerio.load(html);

        console.log('\n--- Базовые Мета-теги ---');

        // Title
        const title = $('title').text();
        console.log(`Title: ${title ? `✅ Присутствует (${title.length} символов)` : '❌ Отсутствует'}`);
        if (title) console.log(`  └ ${title}`);
        if (title.length > 60) console.log(`  ⚠️ Внимание: Title длиннее 60 символов.`);

        // Description
        const description = $('meta[name="description"]').attr('content');
        console.log(`Description: ${description ? `✅ Присутствует (${description.length} символов)` : '❌ Отсутствует'}`);
        if (description) console.log(`  └ ${description}`);

        console.log('\n--- Ключевые SEO теги ---');

        // Canonical
        const canonical = $('link[rel="canonical"]').attr('href');
        console.log(`Canonical: ${canonical ? `✅ ${canonical}` : '❌ Отсутствует'}`);

        // Hreflang
        const hreflangs = $('link[rel="alternate"][hreflang]');
        if (hreflangs.length > 0) {
            console.log(`Hreflang теги: ✅ Найдено ${hreflangs.length} шт.`);
            hreflangs.each((_, el) => {
                console.log(`  └ [${$(el).attr('hreflang')}] -> ${$(el).attr('href')}`);
            });
        } else {
            console.log(`Hreflang теги: ❌ Отсутствуют`);
        }

        console.log('\n--- Структура Контента ---');

        // H1
        const h1s = $('h1');
        console.log(`Заголовки H1: ${h1s.length === 1 ? '✅ Найдено ровно 1' : h1s.length > 1 ? `❌ Слишком много (${h1s.length})` : '❌ Отсутствуют'}`);
        if (h1s.length > 0) {
            h1s.each((_, el) => console.log(`  └ ${$(el).text().replace(/\s+/g, ' ').trim()}`));
        }

        // Schema.org
        const ldJson = $('script[type="application/ld+json"]');
        if (ldJson.length > 0) {
            console.log(`✅ Найдена разметка Schema.org (JSON-LD) (${ldJson.length} блоков).`);
            let hasFaq = false;
            ldJson.each((_, el) => {
                const schemaHtml = $(el).html() || '';
                if (schemaHtml.includes('"FAQPage"')) {
                    hasFaq = true;
                }
            });
            console.log(`  └ FAQPage Schema: ${hasFaq ? '✅ Присутствует' : '❌ Не найдено'}`);
        } else {
            console.log(`❌ Разметка Schema.org отсутствует.`);
        }

        console.log('\n🚀 Аудит завершен!\n');

    } catch (error) {
        console.error('❌ Ошибка при выполнении аудита:', error);
    }
}

const args = process.argv.slice(2);
if (args.length !== 1) {
    console.log('Использование: npx tsx .agent/tools/seo-auditor.ts <url>');
    process.exit(1);
}

auditUrl(args[0]);
