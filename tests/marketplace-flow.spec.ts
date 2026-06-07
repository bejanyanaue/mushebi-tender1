import { test, expect, chromium } from '@playwright/test';
import { createClient } from '@supabase/supabase-js';
import bcrypt from 'bcryptjs';

// ── Supabase service role client ─────────────────────────────────────────────
const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL!;
const supabaseServiceKey = process.env.SUPABASE_SERVICE_ROLE_KEY!;

const supabase = createClient(supabaseUrl, supabaseServiceKey);

const TEST_DRIVER_PHONE = '+99599000001';
const TEST_DRIVER_NAME = 'Test Driver E2E';
const TEST_DRIVER_PASSWORD = 'testpass123';
const TEST_ORDER_DESCRIPTION = 'E2E test order - please ignore';
const BASE_URL = 'http://localhost:3000';

let testOrderId: string | null = null;
let testOrderToken: string | null = null;

// ── Setup: insert active test driver directly via Supabase ───────────────────
test.beforeAll(async () => {
  // Clean up any leftover from previous runs first
  await supabase.from('tender_drivers').delete().eq('phone', TEST_DRIVER_PHONE);

  const password_hash = await bcrypt.hash(TEST_DRIVER_PASSWORD, 12);
  const { error } = await supabase.from('tender_drivers').insert({
    name: TEST_DRIVER_NAME,
    phone: TEST_DRIVER_PHONE,
    password_hash,
    specialization: 'general',
    status: 'active',
    telegram_id: 999999001, // fake telegram_id for E2E test driver
  });

  if (error) throw new Error(`Failed to create test driver: ${error.message}`);
  console.log('[setup] Test driver created:', TEST_DRIVER_PHONE);
});

// ── Cleanup ──────────────────────────────────────────────────────────────────
test.afterAll(async () => {
  // Delete bids for test orders
  if (testOrderId) {
    await supabase.from('tender_bids').delete().eq('order_id', testOrderId);
    await supabase.from('tender_orders').delete().eq('id', testOrderId);
  }
  // Also cleanup by description in case testOrderId wasn't set
  const { data: orders } = await supabase
    .from('tender_orders')
    .select('id')
    .eq('cargo_description', TEST_ORDER_DESCRIPTION);
  if (orders && orders.length > 0) {
    for (const o of orders) {
      await supabase.from('tender_bids').delete().eq('order_id', o.id);
      await supabase.from('tender_orders').delete().eq('id', o.id);
    }
  }
  // Delete test driver
  await supabase.from('tender_drivers').delete().eq('phone', TEST_DRIVER_PHONE);
  console.log('[cleanup] done');
});

// ── The full marketplace flow ─────────────────────────────────────────────────
test('full marketplace flow: create order → driver bids → client accepts', async ({ request }) => {

  // ── Step 1: Client creates order ──────────────────────────────────────────
  console.log('[step 1] creating order...');
  const createRes = await request.post(`${BASE_URL}/api/tender/create`, {
    data: {
      client_name: 'Test Client',
      client_phone: '+99599000002',
      cargo_description: TEST_ORDER_DESCRIPTION,
      address_from: 'Test St 1',
      address_to: 'Test St 2',
    },
  });

  expect(createRes.status()).toBe(201);
  const createBody = await createRes.json();
  console.log('[step 1] response:', JSON.stringify(createBody));

  const clientUrl: string = createBody.client_url;
  expect(clientUrl).toBeTruthy();

  // Extract token from client_url: https://mushebi.ge/tender/order/{token}
  const tokenMatch = clientUrl.match(/\/tender\/order\/([^/]+)$/);
  expect(tokenMatch).toBeTruthy();
  testOrderToken = tokenMatch![1];
  testOrderId = createBody.order?.id ?? null;
  console.log('[step 1] order token:', testOrderToken, 'id:', testOrderId);

  // ── Step 2: Driver logs in and places bid ────────────────────────────────
  console.log('[step 2] driver login and bid...');
  const browser = await chromium.launch({ headless: true });
  const driverContext = await browser.newContext();

  // Mock Telegram API calls to prevent real network requests
  await driverContext.route('**api.telegram.org**', async (route) => {
    await route.fulfill({
      status: 200,
      contentType: 'application/json',
      body: JSON.stringify({ ok: true, result: { message_id: 999 } }),
    });
  });

  // Login via browserContext.request so cookie is stored in this context
  const loginRes = await driverContext.request.post(`${BASE_URL}/api/auth/driver/login`, {
    data: { phone: TEST_DRIVER_PHONE, password: TEST_DRIVER_PASSWORD },
    headers: { 'Content-Type': 'application/json' },
  });
  expect(loginRes.status()).toBe(200);
  const loginBody = await loginRes.json();
  console.log('[step 2] login response:', JSON.stringify(loginBody));
  expect(loginBody.ok).toBe(true);

  // Navigate dashboard with the same browser context (cookie is stored)
  const driverPage = await driverContext.newPage();

  // Mock Telegram on the page too
  await driverPage.route('**api.telegram.org**', async (route) => {
    await route.fulfill({
      status: 200,
      contentType: 'application/json',
      body: JSON.stringify({ ok: true, result: { message_id: 999 } }),
    });
  });

  await driverPage.goto(`${BASE_URL}/tender/dashboard`, { waitUntil: 'domcontentloaded' });
  console.log('[step 2] on dashboard:', driverPage.url());

  // Wait for the order card with our test description
  await driverPage.waitForSelector(`text=${TEST_ORDER_DESCRIPTION}`, { timeout: 30000 });
  console.log('[step 2] found order card');

  // Take screenshot for debugging
  await driverPage.screenshot({ path: 'test-results/step2-dashboard.png' });

  // Click the "Откликнуться" button — there should be exactly one since we just created this order
  const bidButton = driverPage.locator('button', { hasText: 'Откликнуться' }).first();
  await bidButton.waitFor({ state: 'visible', timeout: 10000 });
  await bidButton.click();
  console.log('[step 2] clicked Откликнуться');

  // Modal should appear — fill amount and comment
  await driverPage.waitForSelector('input[type="number"]', { timeout: 10000 });
  await driverPage.screenshot({ path: 'test-results/step2-modal.png' });
  await driverPage.fill('input[type="number"]', '150');
  await driverPage.fill('textarea', 'E2E test bid');

  // Submit the bid - find the Отправить button in the modal
  const submitBtn = driverPage.locator('button[type="submit"]', { hasText: 'Отправить' });
  await submitBtn.click();
  console.log('[step 2] bid submitted');

  // Wait for success state — button changes to "✅ Вы уже откликнулись"
  await driverPage.waitForSelector('text=✅ Вы уже откликнулись', { timeout: 15000 });
  console.log('[step 2] bid confirmed');
  await driverPage.screenshot({ path: 'test-results/step2-done.png' });

  await browser.close();

  // Give DB a moment to settle
  await new Promise((r) => setTimeout(r, 1000));

  // ── Step 3: Client views order and accepts bid ────────────────────────────
  console.log('[step 3] client accepts bid...');
  const clientBrowser = await chromium.launch({ headless: true });
  const clientContext = await clientBrowser.newContext();
  const clientPage = await clientContext.newPage();

  await clientPage.goto(`${BASE_URL}/tender/order/${testOrderToken}`, { waitUntil: 'networkidle' });
  console.log('[step 3] on order page:', clientPage.url());

  // Wait for bid card with amount 150
  await clientPage.waitForSelector('text=150 ₾', { timeout: 30000 });
  console.log('[step 3] bid card visible');

  // Click "👍 Выбрать этого мастера"
  const acceptBtn = clientPage.locator('button', { hasText: 'Выбрать этого мастера' });
  await acceptBtn.click();
  console.log('[step 3] clicked accept');

  // Wait for status badge to show "✅ Мастер выбран"
  await clientPage.waitForSelector('text=✅ Мастер выбран', { timeout: 20000 });
  console.log('[step 3] status updated to selected');

  await clientBrowser.close();

  // ── Step 4: Verify in DB ─────────────────────────────────────────────────
  console.log('[step 4] verifying DB...');
  const { data: finalOrder, error: finalError } = await supabase
    .from('tender_orders')
    .select('status')
    .eq('id', testOrderId!)
    .single();

  expect(finalError).toBeNull();
  expect(finalOrder?.status).toBe('selected');
  console.log('[step 4] DB status:', finalOrder?.status, '✅ PASS');
});
