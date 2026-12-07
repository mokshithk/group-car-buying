import { test, expect } from '@playwright/test';
import * as fs from 'fs';
import * as path from 'path';

function loadTestEnv(): Record<string, string> {
  const envPath = path.resolve('.env.test');
  const result: Record<string, string> = {};
  if (!fs.existsSync(envPath)) return result;
  const raw = fs.readFileSync(envPath, 'utf8');
  for (const line of raw.split(/\r?\n/)) {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith('#')) continue;
    const eqIdx = trimmed.indexOf('=');
    if (eqIdx <= 0) continue;
    result[trimmed.slice(0, eqIdx).trim()] = trimmed.slice(eqIdx + 1).trim();
  }
  return result;
}

const e2eEnv = loadTestEnv();

test.describe('Group Car Buying Platform E2E Suite', () => {
  const screenshotsDir = path.resolve('docs/screenshots');

  test.beforeAll(async () => {
    if (!fs.existsSync(screenshotsDir)) {
      fs.mkdirSync(screenshotsDir, { recursive: true });
    }
  });

  test('1. Public landing page renders correctly and captures responsive screenshots', async ({ page }) => {
    // Desktop Viewport (1440px)
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto('/');
    await expect(page.locator('text=Group Buying Power for Your Next Car.')).toBeVisible();
    await expect(page.locator('text=Consumer Notice:').first()).toBeVisible();
    await expect(page.locator('text=Starting from').first()).toBeVisible();
    await page.waitForTimeout(400);
    await page.screenshot({ path: path.join(screenshotsDir, '1440px-landing.png'), fullPage: false });

    // Scrub through scroll showcase to "How AutoGroup Works" 4-step reveal
    await page.evaluate(() => {
      document.getElementById('how-it-works')?.scrollIntoView({ behavior: 'instant' as ScrollBehavior });
    });
    await page.waitForTimeout(500);
    await expect(page.locator('text=How AutoGroup Works')).toBeVisible();
    await expect(page.locator('text=Form or Join Group')).toBeVisible();
    await expect(page.locator('text=Dealers Compete')).toBeVisible();
    await expect(page.locator('text=Compare Quotes')).toBeVisible();
    await expect(page.locator('text=Lock Price & Book')).toBeVisible();
    await page.screenshot({ path: path.join(screenshotsDir, '1440px-landing-how-it-works.png'), fullPage: false });

    // Clicking bottom scroll arrow jumps cleanly to "Browse Vehicles & Form Groups"
    const downArrowBtn = page.locator('button[aria-label="Scroll to Browse Vehicles and Form Groups"]');
    await expect(downArrowBtn).toBeVisible();
    await downArrowBtn.click();
    await expect(page.locator('text=Browse Vehicles & Form Groups')).toBeInViewport({ timeout: 5000 });

    // Tablet Viewport (768px)
    await page.setViewportSize({ width: 768, height: 1024 });
    await page.goto('/');
    await expect(page.locator('text=Group Buying Power for Your Next Car.')).toBeVisible();
    await page.waitForTimeout(400);
    await page.screenshot({ path: path.join(screenshotsDir, '768px-landing.png'), fullPage: false });

    // Mobile Viewport (360px)
    await page.setViewportSize({ width: 360, height: 740 });
    await page.goto('/');
    await expect(page.locator('text=Group Buying Power for Your Next Car.')).toBeVisible();
    await page.waitForTimeout(400);
    await page.screenshot({ path: path.join(screenshotsDir, '360px-landing.png'), fullPage: false });

    // Reset to desktop for catalog filters test
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.locator('#cars').scrollIntoViewIfNeeded();
    const brandSelect = page.locator('select').first();
    if (await brandSelect.isVisible()) {
      await brandSelect.selectOption('Tata Motors');
      await expect(page.locator('text=Tata Nexon')).toBeVisible();
    }
  });

  test('2. Car detail page with variants table and active groups in district', async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto('/cars/b1111111-1111-1111-1111-111111111101');

    // Title and disclaimers
    await expect(page.locator('h1')).toContainText('Tata Nexon');
    await expect(page.locator('text=Indicative ex-showroom').first()).toBeVisible();

    // Variants table
    await expect(page.locator('text=Creative Plus').first()).toBeVisible();

    // Active groups section
    await expect(page.locator('text=Variants & Local Buying Groups')).toBeVisible();
    await page.screenshot({ path: path.join(screenshotsDir, '1440px-car-detail.png'), fullPage: false });
  });

  test('3. Register Role Chooser displays buyer and dealer options with correct links', async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto('/register');

    // Verify chooser elements
    await expect(page.getByRole('heading', { name: 'Choose Your Account Type' })).toBeVisible();
    await expect(page.locator("text=I'm a Buyer")).toBeVisible();
    await expect(page.locator("text=I'm a Dealership")).toBeVisible();

    // Verify link to buyer registration
    const buyerLink = page.locator('a[href="/register/buyer"]').first();
    await expect(buyerLink).toBeVisible();

    // Verify link to dealer registration
    const dealerLink = page.locator('a[href="/register/dealer"]').first();
    await expect(dealerLink).toBeVisible();

    // Verify footer link to login
    await expect(page.locator('a[href="/login"]').first()).toBeVisible();

    await page.screenshot({ path: path.join(screenshotsDir, '1440px-register-chooser.png'), fullPage: false });
  });

  test('4. Buyer registration UI, validation, and transition to OTP verification screen', async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto('/register/buyer');

    await expect(page.getByRole('heading', { name: 'Create Buyer Account' })).toBeVisible();
    await expect(page.locator('text=Buyer Registration')).toBeVisible();

    // Fill registration fields
    await page.fill('input[placeholder="Rahul Sharma"]', 'Test Buyer');
    const testEmail = `testbuyer_${Date.now()}@testdomain.com`;
    await page.fill('input[type="email"]', testEmail);
    await page.fill('input[placeholder="9876543210"]', '9876543210');

    // Select district
    const districtSelect = page.locator('select').first();
    await districtSelect.waitFor({ state: 'visible' });
    await districtSelect.selectOption({ index: 1 });

    await page.fill('input[type="password"]', 'Password123!');

    // Check consent checkbox
    await page.locator('input[type="checkbox"]').check();

    // Submit button should be enabled
    const submitBtn = page.locator('button:has-text("Create Buyer Account")');
    await expect(submitBtn).toBeEnabled();

    // Submit registration
    await submitBtn.click();

    // Must transition strictly to OTP verification screen and remain there (no auto-bypass)
    await expect(page.locator('text=Verify Buyer Account')).toBeVisible({ timeout: 15000 });
    await expect(page.locator('input[aria-label="Digit 1"]')).toBeVisible();
    await page.waitForTimeout(800);
    await expect(page.locator('text=Verify Buyer Account')).toBeVisible();

    await page.screenshot({ path: path.join(screenshotsDir, '1440px-buyer-otp-screen.png'), fullPage: false });

    // Entering an incorrect OTP must keep user on OTP screen and display an error
    for (let i = 1; i <= 6; i++) {
      await page.fill(`input[aria-label="Digit ${i}"]`, '0');
    }
    await expect(page.locator('[role="alert"]')).toBeVisible({ timeout: 5000 });
    await expect(page.locator('[role="alert"]')).toContainText(/Incorrect verification code/i);

    // Using Dev OTP Auto-Fill (when SMTP credentials are not configured) completes registration
    const autoFillBtn = page.locator('button:has-text("Auto-Fill")');
    if (await autoFillBtn.isVisible()) {
      await autoFillBtn.click();
      await expect(page).toHaveURL(/\/buyer\/dashboard/, { timeout: 15000 });
    }
  });

  test('5. Dealer registration UI, validation, and transition to OTP verification screen', async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto('/register/dealer');

    await expect(page.getByRole('heading', { name: 'Dealership Onboarding' })).toBeVisible();

    // Fill dealership fields with exact placeholders from component
    await page.fill('input[placeholder="Apex Motors Private Limited"]', 'Apex Motors Test');
    await page.fill('input[placeholder="Vikram Rao"]', 'Rajesh Kumar');
    await page.fill('input[placeholder="29AAAAA0000A1Z5"]', '29AAAAA0000A1Z5');
    const testEmail = `testdealer_${Date.now()}@testdomain.com`;
    await page.fill('input[placeholder="contact@apexmotors.com"]', testEmail);
    await page.fill('input[placeholder="+91 98450 11223"]', '9876543210');

    // Select operating district
    const districtSelect = page.locator('select').first();
    await districtSelect.waitFor({ state: 'visible' });
    await districtSelect.selectOption({ index: 1 });

    await page.fill('input[placeholder="Plot 45, Outer Ring Road, Marathahalli"]', '123 Test Road, Bengaluru');
    
    // Select at least one brand
    const brandBtn = page.locator('button:has-text("Tata Motors")');
    if (await brandBtn.isVisible()) {
      await brandBtn.click();
    }

    await page.fill('input[type="password"]', 'Password123!');

    const submitBtn = page.locator('button:has-text("Submit Dealership Application")');
    await expect(submitBtn).toBeEnabled();

    await submitBtn.click();

    // Must transition strictly to Dealership OTP verification screen and remain there
    await expect(page.locator('text=Verify Dealership Account')).toBeVisible({ timeout: 15000 });
    await expect(page.locator('input[aria-label="Digit 1"]')).toBeVisible();
    await page.waitForTimeout(800);
    await expect(page.locator('text=Verify Dealership Account')).toBeVisible();
    await page.screenshot({ path: path.join(screenshotsDir, '1440px-dealer-otp-screen.png'), fullPage: false });
  });

  test('6. Dealer pending approval page displays waiting message with no SQL helper or mock buttons', async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto('/dealer/pending-approval');

    // Should display awaiting verification message
    await expect(page.locator('text=Application Under Review')).toBeVisible();
    await expect(page.locator('text=Your dealership is awaiting verification.').first()).toBeVisible();

    // Must NOT have any SQL helper or instant approval simulation buttons
    await expect(page.locator('text=Instant Test Session')).not.toBeVisible();
    await expect(page.locator('text=Approve Dealership Now')).not.toBeVisible();
    await expect(page.locator('text=Run in Supabase SQL Editor')).not.toBeVisible();

    await page.screenshot({ path: path.join(screenshotsDir, '1440px-dealer-pending.png'), fullPage: false });
  });

  test('7. Login page displays error banner on invalid credentials and lacks demo buttons', async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto('/login');

    await expect(page.locator('text=Welcome Back')).toBeVisible();
    await expect(page.locator('text=Account Login')).toBeVisible();

    // Ensure Instant Test Session demo buttons are completely removed
    await expect(page.locator('text=Instant Test Session')).not.toBeVisible();
    await expect(page.locator('text=Buyer Test Session')).not.toBeVisible();
    await expect(page.locator('text=Dealer Test Session')).not.toBeVisible();

    // Submit invalid credentials
    await page.fill('input[type="email"]', 'invaliduser999@testdomain.com');
    await page.fill('input[type="password"]', 'IncorrectPassword123!');
    await page.click('button:has-text("Sign In")');

    // Error banner should appear
    const errorBanner = page.locator('[role="alert"]');
    await expect(errorBanner).toBeVisible({ timeout: 10000 });
    await expect(errorBanner).toContainText(/Invalid|credentials|login/i);
    await page.screenshot({ path: path.join(screenshotsDir, '1440px-login-error.png'), fullPage: false });
  });

  test('8. Forgot password recovery flow requests OTP and guards against direct reset', async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 900 });

    // Mock RPC and recover response for registered email test flow
    await page.route('**/rest/v1/rpc/is_email_registered*', async (route) => {
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify(true),
      });
    });
    await page.route('**/auth/v1/recover*', async (route) => {
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({}),
      });
    });

    await page.goto('/forgot-password');

    await expect(page.locator('text=Reset Your Password')).toBeVisible();
    await expect(page.locator('text=Password Recovery')).toBeVisible();

    // Enter registered email
    await page.fill('input[type="email"]', 'registered_buyer@testdomain.com');
    await page.click('button:has-text("Send Recovery Code")');

    // Should transition to 6-digit OTP verification screen
    await expect(page.locator('text=Verify Recovery Code')).toBeVisible({ timeout: 10000 });
    await expect(page.locator('input[aria-label="Digit 1"]')).toBeVisible();
    await expect(page.locator('input[aria-label="Digit 6"]')).toBeVisible();

    // Direct access to new-password step must NOT be possible without valid OTP verification
    // User remains in OTP verification state
    await expect(page.locator('button:has-text("Save New Password")')).not.toBeVisible();

    await page.screenshot({ path: path.join(screenshotsDir, '1440px-forgot-password-otp.png'), fullPage: false });
  });

  test('9. Route guards redirect unauthenticated requests to login', async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 900 });

    // Attempt to access protected buyer dashboard
    await page.goto('/buyer/dashboard');
    await page.waitForURL('**/login**');
    await expect(page.locator('text=Welcome Back')).toBeVisible();

    // Attempt to access protected dealer dashboard
    await page.goto('/dealer/dashboard');
    await page.waitForURL('**/login**');
    await expect(page.locator('text=Welcome Back')).toBeVisible();

    // Attempt to access protected buyer groups find
    await page.goto('/buyer/groups/find');
    await page.waitForURL('**/login**');
    await expect(page.locator('text=Welcome Back')).toBeVisible();
  });

  test('10. Dealer status page displays status notice, details, and compliance contact', async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto('/dealer/status');

    // Verify title and status elements
    const statusHeading = page.locator('text=Account Under Review')
      .or(page.locator('text=Dealership Application Rejected'))
      .or(page.locator('text=Dealership Account Suspended'));
    await expect(statusHeading.first()).toBeVisible();

    await expect(page.locator('text=support@autogroup.in')).toBeVisible();
    await expect(page.locator('text=Sign Out')).toBeVisible();
    await expect(page.locator('text=Re-check Status')).toBeVisible();

    await page.screenshot({ path: path.join(screenshotsDir, '1440px-dealer-status.png'), fullPage: false });
  });

  test('11. Password strength hints render in registration forms', async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto('/register/buyer');

    const passwordInput = page.locator('input[type="password"]');
    await passwordInput.fill('short');

    // Verify strength hints appear
    await expect(page.locator('text=8+ characters')).toBeVisible();
    await expect(page.locator('text=Letters & numbers/symbols')).toBeVisible();

    // Type strong password
    await passwordInput.fill('SecurePass123!');
    // Green indicators should be active
    await expect(page.locator('.text-emerald-700').first()).toBeVisible();
  });

  test('12. Forgot password shows unregistered email error with link to register', async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto('/forgot-password');

    await page.fill('input[type="email"]', 'completely_unregistered_email_9999@test.com');
    await page.click('button:has-text("Send Recovery Code")');

    // Should display unregistered warning
    const alert = page.locator('[role="alert"]').or(page.locator('text=This email is not registered'));
    await expect(alert.first()).toBeVisible({ timeout: 10000 });
    await expect(page.locator('a[href="/register"]').first()).toBeVisible();

    await page.screenshot({ path: path.join(screenshotsDir, '1440px-forgot-password-unregistered.png'), fullPage: false });
  });

  test('13. Admin route guards redirect unauthenticated access to login', async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto('/admin/dealers');
    await page.waitForURL('**/login**');
    await expect(page.locator('text=Welcome Back')).toBeVisible();
  });

  test('14. Forgot password fails closed when OTP API fails and resets via OTP + reset-password API', async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 });

    await page.route('**/rest/v1/rpc/is_email_registered*', async (route) => {
      await route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(true) });
    });

    // 1. Simulate missing/misconfigured Vercel OTP API (503) -> MUST show error & stay on email step
    await page.route('**/api/auth/send-otp', async (route) => {
      await route.fulfill({
        status: 503,
        contentType: 'application/json',
        body: JSON.stringify({ success: false, error: 'Email OTP service is not configured on the server.' }),
      });
    });

    await page.goto('/forgot-password');
    await page.fill('input[type="email"]', 'registered_buyer@testdomain.com');
    await page.click('button:has-text("Send Recovery Code")');

    await expect(page.locator('[role="alert"]')).toContainText('Email OTP service is not configured on the server.');
    await expect(page.locator('text=Verify Recovery Code')).not.toBeVisible();

    // 2. Now simulate healthy Vercel SMTP OTP -> verify-otp -> reset-password
    await page.unroute('**/api/auth/send-otp');
    await page.route('**/api/auth/send-otp', async (route) => {
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({
          success: true,
          channel: 'smtp',
          challengeToken: 'mock-challenge-token',
        }),
      });
    });
    await page.route('**/api/auth/verify-otp', async (route) => {
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({
          success: true,
          verificationToken: 'mock-verified-token',
        }),
      });
    });
    await page.route('**/api/auth/reset-password', async (route) => {
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({ success: true, message: 'Password updated successfully.' }),
      });
    });

    await page.click('button:has-text("Send Recovery Code")');
    await expect(page.locator('text=Verify Recovery Code')).toBeVisible({ timeout: 10000 });

    const digits = ['1', '2', '3', '4', '5', '6'];
    for (let i = 0; i < digits.length; i++) {
      await page.fill(`input[aria-label="Digit ${i + 1}"]`, digits[i]);
    }

    await expect(page.locator('text=Create New Password')).toBeVisible({ timeout: 10000 });
    await page.fill('input[placeholder="Enter at least 8 characters"]', 'NewSecurePass123!');
    await page.fill('input[placeholder="Confirm new password"]', 'NewSecurePass123!');
    await page.click('button:has-text("Save New Password")');

    await expect(page.locator('text=Password Reset Complete')).toBeVisible({ timeout: 10000 });
  });

  test('15. Footer governance policy modals open/close and HomePage fuel filter & reset work', async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto('/');
    await expect(page.locator('text=Loading live car models...')).toHaveCount(0, { timeout: 15000 });

    // Open and close a footer Governance policy modal
    const footer = page.locator('footer');
    await footer.scrollIntoViewIfNeeded();
    await footer.getByRole('button', { name: 'Price Lock Guarantee Terms' }).click();
    await expect(page.getByText('immutable price snapshot')).toBeVisible({ timeout: 5000 });
    await page.getByRole('button', { name: 'Close', exact: true }).click();
    await expect(page.getByText('immutable price snapshot')).toHaveCount(0);

    // Filter by Fuel Type = Electric and reset filters
    await page.locator('#cars').scrollIntoViewIfNeeded();
    const fuelSelect = page.locator('select').nth(2);
    await fuelSelect.selectOption('Electric');
    await expect(page.getByRole('button', { name: 'Reset Filters' })).toBeVisible();
    await page.getByRole('button', { name: 'Reset Filters' }).click();
    await expect(fuelSelect).toHaveValue('All');
    await expect(page.locator('text=Tata Nexon').first()).toBeVisible();
  });

  test('16. Authenticated dealer portal navigates /dealer/quotes, /dealer/groups, and /dealer/profile cleanly', async ({ page }) => {
    test.skip(!e2eEnv.TEST_DEALER_A_EMAIL || !e2eEnv.TEST_DEALER_A_PASSWORD, '.env.test dealer credentials required');

    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto('/login');
    await expect(page.locator('input[type="email"]')).toBeVisible({ timeout: 15000 });
    await page.fill('input[type="email"]', e2eEnv.TEST_DEALER_A_EMAIL);
    await page.fill('input[type="password"]', e2eEnv.TEST_DEALER_A_PASSWORD);
    await page.click('button[type="submit"]');
    await expect(page).toHaveURL(/\/dealer\//, { timeout: 15000 });

    // Dedicated /dealer/quotes route
    await page.goto('/dealer/quotes');
    await expect(page.locator('h1')).toContainText('My Submitted Quotations', { timeout: 15000 });
    await expect(page.getByText('Total Quotes')).toBeVisible();

    // Eligible groups & showroom profile
    await page.goto('/dealer/groups');
    await expect(page.locator('.animate-spin')).toHaveCount(0, { timeout: 15000 });
    await page.goto('/dealer/profile');
    await expect(page.locator('h1')).toBeVisible({ timeout: 15000 });

    // Verify 360px mobile viewport navigation has no horizontal overflow
    await page.setViewportSize({ width: 360, height: 740 });
    await page.goto('/dealer/quotes');
    await expect(page.locator('h1')).toContainText('My Submitted Quotations', { timeout: 15000 });
    const hasOverflow = await page.evaluate(() => document.documentElement.scrollWidth > window.innerWidth + 2);
    expect(hasOverflow).toBe(false);
  });
});
