import { google } from 'googleapis';
import * as path from 'path';
import * as fs from 'fs';

// Функция для вывода инструкции по получению ключей
function printCredentialsInstructions() {
    console.error('\n❌ Ошибка: Файл авторизации `google-credentials.json` не найден в корне проекта!\n');
    console.log('📌 ПАМЯТКА: Как получить и настроить JSON-ключ для Google Search Console (GSC):');
    console.log('1. Перейди в Google Cloud Console (https://console.cloud.google.com/)');
    console.log('2. Создай новый проект или выбери текущий.');
    console.log('3. Перейди в раздел "API & Services" -> "Library" и включи "Google Search Console API".');
    console.log('4. Перейди в "Credentials" -> Нажми "Create Credentials" -> Выбери "Service account".');
    console.log('5. Введи имя (например, gsc-agent) и нажми "Done".');
    console.log('6. Открой созданный сервисный аккаунт, перейди во вкладку "Keys", нажми "Add Key" -> "Create new key" -> выбери "JSON".');
    console.log('   Файл скачается на твой компьютер.');
    console.log('7. Переименуй скачанный файл в `google-credentials.json` и положи его в корень папки проекта `mushebi.ge`.');
    console.log('\n⚠️ ВАЖНО: Добавь сервисный аккаунт в GSC!');
    console.log('Обязательно открой сам файл `google-credentials.json`, скопируй email из поля `client_email`.');
    console.log('Затем перейди в Google Search Console (https://search.google.com/search-console) -> Выбери свой сайт `mushebi.ge` -> "Settings" (Настройки) -> "Users and permissions".');
    console.log('Нажми "Add user", вставь этот email и выдай ему права "Full" или "Restricted" (Full лучше для проверок URL).\n');
    process.exit(1);
}

const keyFilePath = path.join(process.cwd(), 'google-credentials.json');

async function main() {
    if (!fs.existsSync(keyFilePath)) {
        printCredentialsInstructions();
    }

    const args = process.argv.slice(2);
    const command = args[0];
    const urlArg = args[1];

    if (!command) {
        console.log('Использование: npx tsx .agent/tools/gsc-client.ts <command> [url]');
        console.log('\nДоступные команды:');
        console.log('  sitemaps            Показать все Sitemaps для домена mushebi.ge');
        console.log('  inspect <url>       Запросить статус индексации конкретного URL');
        console.log('  delete-sitemap <url> Удалить старый/ошибочный Sitemap');
        console.log('  submit-sitemap <url> Отправить Sitemap на сканирование (Пинг Google)');
        process.exit(0);
    }

    // Настройка клиента GSC
    const auth = new google.auth.GoogleAuth({
        keyFile: keyFilePath,
        scopes: ['https://www.googleapis.com/auth/webmasters'],
    });

    const searchconsole = google.searchconsole({
        version: 'v1',
        auth: auth,
    });

    const siteUrl = 'https://mushebi.ge/';

    try {
        if (command === 'sitemaps') {
            console.log(`🔍 Проверка Sitemap для домена: ${siteUrl}`);
            const response = await searchconsole.sitemaps.list({
                siteUrl: siteUrl,
            });

            if (response.data.sitemap && response.data.sitemap.length > 0) {
                console.log('\n✅ Найдены Sitemaps:');
                response.data.sitemap.forEach(sm => {
                    console.log(`- URL: ${sm.path}`);
                    console.log(`  Последний обход: ${sm.lastDownloaded || 'не обходился'}`);
                    console.log(`  Ошибок: ${sm.errors || 0} / Предупреждений: ${sm.warnings || 0}`);
                });
            } else {
                console.log('\n⚠️ Sitemap не найден или домен не подтвержден в GSC.');
            }
        } else if (command === 'inspect') {
            if (!urlArg) {
                console.error('❌ Для команды inspect нужно указать URL. Пример: npx tsx ... inspect https://mushebi.ge/ru/blog');
                process.exit(1);
            }

            console.log(`🔍 Проверка индексации URL: ${urlArg}`);
            const inspection = await searchconsole.urlInspection.index.inspect({
                requestBody: {
                    inspectionUrl: urlArg,
                    siteUrl: siteUrl,
                }
            });

            const result = inspection.data.inspectionResult;
            if (result) {
                const indexStatus = result.indexStatusResult;
                console.log('\n📊 Статус индексации:');
                console.log(`Вердикт: ${indexStatus?.verdict}`);
                console.log(`Покрытие: ${indexStatus?.coverageState}`);
                console.log(`Сканирование: ${indexStatus?.lastCrawlTime || 'никогда'}`);
                console.log(`Индексируемость: ${indexStatus?.robotsTxtState}`);
            } else {
                console.log('Нет данных по индексации.');
            }
        } else if (command === 'delete-sitemap') {
            if (!urlArg) {
                console.error('❌ Укажи URL Sitemap для удаления. Пример: ... delete-sitemap https://mushebi.ge/sitemap-ka.xml');
                process.exit(1);
            }
            console.log(`🗑️ Удаление Sitemap: ${urlArg}`);
            await searchconsole.sitemaps.delete({
                siteUrl: siteUrl,
                feedpath: urlArg,
            });
            console.log('✅ Sitemap успешно удален из GSC.');
        } else if (command === 'submit-sitemap') {
            if (!urlArg) {
                console.error('❌ Укажи URL Sitemap для отправки. Пример: ... submit-sitemap https://mushebi.ge/sitemap.xml');
                process.exit(1);
            }
            console.log(`🚀 Отправка (Пинг) Sitemap в Google: ${urlArg}`);
            await searchconsole.sitemaps.submit({
                siteUrl: siteUrl,
                feedpath: urlArg,
            });
            console.log('✅ Sitemap успешно отправлен! Google поставлен в известность об изменениях.');
        } else {
            console.error(`❌ Неизвестная команда: ${command}`);
        }

    } catch (error: any) {
        console.error('\n❌ Произошла ошибка при обращении к GSC API:');
        if (error.response?.data?.error?.message) {
            console.error(error.response.data.error.message);
        } else {
            console.error(error.message);
        }
    }
}

main();
