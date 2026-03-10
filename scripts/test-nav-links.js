const http = require('http');
const https = require('https');

const BASE_URL = process.env.BASE_URL || 'http://localhost:3000';
const PATHS_TO_TEST = [
    '/ka/blog',
    '/ru/blog',
    '/en/blog'
];

async function checkUrl(url) {
    return new Promise((resolve, reject) => {
        const client = url.startsWith('https') ? https : http;
        const req = client.get(url, (res) => {
            if (res.statusCode >= 300 && res.statusCode < 400 && res.headers.location) {
                // handle redirect if necessary (usually we expect 200 on absolute path)
                resolve({ status: res.statusCode, redirected: res.headers.location });
            } else {
                resolve({ status: res.statusCode });
            }
        });

        req.on('error', (e) => {
            reject(e);
        });

        req.end();
    });
}

async function runTests() {
    console.log(`Starting Navigation Link Tests against ${BASE_URL}...`);
    let allPassed = true;

    for (const p of PATHS_TO_TEST) {
        const fullUrl = `${BASE_URL}${p}`;
        try {
            const res = await checkUrl(fullUrl);
            if (res.status === 200) {
                console.log(`✅ [PASS] ${fullUrl} returned 200 OK`);
            } else {
                console.error(`❌ [FAIL] ${fullUrl} returned ${res.status}`);
                if (res.redirected) console.error(`   Redirected to: ${res.redirected}`);
                allPassed = false;
            }
        } catch (e) {
            console.error(`❌ [FAIL] ${fullUrl} Error: ${e.message}`);
            allPassed = false;
        }
    }

    if (allPassed) {
        console.log('\n🎉 All localized blog links are working correctly!');
        process.exit(0);
    } else {
        console.error('\n⚠️ Some links failed.');
        process.exit(1);
    }
}

runTests();
