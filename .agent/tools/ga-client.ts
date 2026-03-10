import { google } from 'googleapis';
import * as path from 'path';
import * as fs from 'fs';

/**
 * Mushebi GSC Analytics Client (Pure Node.js)
 * 
 * Этот инструмент автономно запрашивает данные о реальном трафике (клики, показы, CTR) 
 * из Google Search Console, чтобы агент понимал эффективность SEO/Блога.
 */

async function main() {
    const keyFilePath = path.join(process.cwd(), 'google-credentials.json');

    if (!fs.existsSync(keyFilePath)) {
        console.error('❌ Ошибка: Файл google-credentials.json не найден!');
        process.exit(1);
    }

    const auth = new google.auth.GoogleAuth({
        keyFile: keyFilePath,
        scopes: ['https://www.googleapis.com/auth/webmasters.readonly'],
    });

    const searchconsole = google.searchconsole({ version: 'v1', auth });
    const siteUrl = 'https://mushebi.ge/';

    console.log('📊 Запрос данных о поисковом трафике (Search Console API)...\n');

    try {
        const res = await searchconsole.searchanalytics.query({
            siteUrl: siteUrl,
            requestBody: {
                startDate: '2026-03-01', // За последние 10 дней
                endDate: new Date().toISOString().split('T')[0],
                dimensions: ['page'],
                rowLimit: 10,
                aggregationType: 'auto'
            }
        });

        const rows = res.data.rows;

        if (!rows || rows.length === 0) {
            console.log('ℹ️ Трафик пока отсутствует или данные еще не обработаны Google.');
            return;
        }

        console.log('--- Топ страниц по кликам и показам ---');
        rows.forEach((row, i) => {
            console.log(`${i + 1}. Page: ${row.keys?.[0]}`);
            console.log(`   🔸 Clicks: ${row.clicks} | Impressions: ${row.impressions} | CTR: ${(row.ctr! * 100).toFixed(2)}% | Pos: ${row.position?.toFixed(1)}`);
        });

        // 2nd Query: Top Keywords
        console.log('\n--- Топ поисковых запросов (Keywords) ---');
        const kwRes = await searchconsole.searchanalytics.query({
            siteUrl: siteUrl,
            requestBody: {
                startDate: '2026-03-01',
                endDate: new Date().toISOString().split('T')[0],
                dimensions: ['query'],
                rowLimit: 15,
                aggregationType: 'auto'
            }
        });

        const kwRows = kwRes.data.rows;
        if (kwRows) {
            kwRows.forEach((row, i) => {
                console.log(`${i + 1}. [${row.keys?.[0]}] | Click: ${row.clicks} | View: ${row.impressions} | CTR: ${(row.ctr! * 100).toFixed(2)}% | Pos: ${row.position?.toFixed(1)}`);
            });
        }

    } catch (err: any) {
        console.error(`⚠️ Ошибка API при запросе аналитики: ${err.message}`);
    }

    console.log('\n🎯 Анализ завершен. Используй эти данные для приоритизации контента.');
}

main().catch(console.error);
