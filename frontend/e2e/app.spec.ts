import { expect, test } from '@playwright/test';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const screenshotsDir = path.resolve(__dirname, '../../screenshots');

test.describe('EventPulse End-to-End User & Admin Journeys', () => {
  test('full user journey: register, browse, search, book, cancel, and admin management', async ({
    page,
  }) => {
    const uniqueEmail = `e2e.${Date.now()}@example.com`;
    const uniqueCode = `E2E-${Date.now()}`;

    // 1. Home Page
    await page.goto('/');
    await expect(page.getByRole('heading', { name: /unforgettable live experiences/i })).toBeVisible();
    await page.screenshot({ path: path.join(screenshotsDir, '01-home.png'), fullPage: true });

    // 2. Register a new user
    await page.getByRole('link', { name: /get started/i }).click();
    await page.getByLabel(/full name/i).fill('E2E Craftsperson');
    await page.getByLabel(/email address/i).fill(uniqueEmail);
    await page.getByLabel(/^password$/i).fill('StrongPass123!');
    await page.getByLabel(/confirm password/i).fill('StrongPass123!');
    await page.getByRole('button', { name: /create account/i }).click();

    // 3. Events Dashboard
    await expect(page).toHaveURL(/\/events/);
    await expect(page.getByText('Symphony Under the Stars')).toBeVisible();
    await page.screenshot({
      path: path.join(screenshotsDir, '02-events-dashboard.png'),
      fullPage: true,
    });

    // Mobile responsive screenshot
    await page.setViewportSize({ width: 390, height: 844 });
    await page.screenshot({
      path: path.join(screenshotsDir, '07-mobile-responsive.png'),
      fullPage: false,
    });
    await page.setViewportSize({ width: 1280, height: 800 });

    // 4. Search & Filter Page
    await page.getByRole('link', { name: /advanced search/i }).click();
    await expect(page).toHaveURL(/\/search/);
    await page.getByLabel(/event name/i).fill('Symphony');
    await page.getByRole('button', { name: /apply filters/i }).click();
    await expect(page.getByText('Symphony Under the Stars')).toBeVisible();
    await page.screenshot({
      path: path.join(screenshotsDir, '03-search-filter.png'),
      fullPage: true,
    });

    // 5. Event Details & Booking
    await page.getByRole('link', { name: /details/i }).first().click();
    await expect(page).toHaveURL(/\/events\/.+/);
    await expect(page.getByText(/about this event/i)).toBeVisible();

    await page.getByRole('button', { name: /increase tickets/i }).click();
    await page.screenshot({
      path: path.join(screenshotsDir, '04-event-details.png'),
      fullPage: true,
    });
    await page.getByRole('button', { name: /confirm booking/i }).click();
    await expect(page.getByText(/booking confirmed/i)).toBeVisible();

    // 6. My Bookings & Cancellation
    await page.getByRole('link', { name: /my bookings/i }).first().click();
    await expect(page).toHaveURL(/\/bookings/);
    await expect(page.getByText('CONFIRMED', { exact: true })).toBeVisible();
    await page.screenshot({
      path: path.join(screenshotsDir, '05-my-bookings.png'),
      fullPage: true,
    });

    await page.getByRole('button', { name: /cancel booking/i }).click();
    await page.getByRole('button', { name: /confirm cancellation/i }).click();
    await expect(page.getByText('CANCELLED', { exact: true })).toBeVisible();

    // 7. User Profile & Logout
    await page.getByRole('link', { name: /e2e craftsperson/i }).click();
    await expect(page).toHaveURL(/\/profile/);
    await page.getByRole('button', { name: /sign out/i }).click();
    await expect(page).toHaveURL(/\/login/);

    // 8. Admin Login & Admin Dashboard (create, add seats, delete)
    await page.getByLabel(/email address/i).fill('admin@eventpulse.local');
    await page.getByLabel(/^password$/i).fill('AdminDevPass!2026');
    await page.getByRole('button', { name: /sign in/i }).click();

    await expect(page).toHaveURL(/\/events/);
    await page.getByRole('link', { name: /^admin$/i }).click();
    await expect(page).toHaveURL(/\/admin/);
    await expect(page.getByRole('heading', { name: /admin dashboard/i })).toBeVisible();

    // Create Event
    await page.getByRole('button', { name: /create event/i }).click();
    await page.getByLabel(/event code/i).fill(uniqueCode);
    await page.getByLabel(/event name/i).fill('Playwright E2E Summit');
    await page.getByLabel(/venue/i).fill('Test Arena, Pune');
    await page.getByRole('button', { name: /save event/i }).click();
    await expect(page.getByText('Playwright E2E Summit', { exact: true })).toBeVisible();

    await page.screenshot({
      path: path.join(screenshotsDir, '06-admin-dashboard.png'),
      fullPage: true,
    });

    // Delete the E2E test event so seeded DB stays clean
    const row = page.locator('tr', { hasText: uniqueCode });
    await row.getByRole('button', { name: /delete/i }).click();
    await page.getByRole('button', { name: /delete event/i }).click();
    await expect(page.getByText(uniqueCode)).toHaveCount(0);
  });
});