import { test, expect } from '@playwright/test';
import path from 'node:path';
import { registerUniqueUser, deleteUserQuietly, loginViaUI } from './helpers.js';

const SCREENSHOT_DIR = path.resolve(process.cwd(), '..', 'reports', 'nfr', 'e2e');

test.describe('E2E 2: Knowledge Chat (EN / TE / HI + Citations + Mobile)', () => {
  test('renders English, Telugu, and Hindi responses independently, shows citation badge, and fits mobile viewport', async ({ page, request }) => {
    const user = await registerUniqueUser(request, 'chat');
    const pageErrors = [];
    page.on('pageerror', (err) => pageErrors.push(err.message));

    try {
      await loginViaUI(page, user.username, user.password);
      await page.locator('[data-tour="nav-chat"]').click();
      await expect(page.locator('#chat-answer-language')).toBeVisible();

      const sendPrompt = async (lang, text) => {
        await page.locator('#chat-answer-language').selectOption(lang);
        await page.locator('#chat-query-input').fill(text);
        await page.locator('form button[type="submit"]').click();
      };

      // 1. English response
      await sendPrompt('en', 'Show my AtCoder submissions.');
      await expect(page.locator('[role="log"]')).toContainText(/Citations Verified/i, { timeout: 45_000 });

      // 2. Telugu UI stays independent + Telugu answer language
      await page.locator('#sidebar-ui-language').selectOption('te');
      await expect(page.locator('main h1')).toContainText(/వ్యక్తిగత కోడింగ్ మెంటార్/);
      await sendPrompt('te', 'నా AtCoder submissions చూపించు.');
      await expect(page.locator('[role="log"]')).toContainText(/[\u0C00-\u0C7F]/, { timeout: 45_000 });
      await expect(page.locator('[role="log"]')).toContainText(/Citations ధృవీకరించబడ్డాయి/);

      // 3. Hindi answer language while UI remains Telugu
      await sendPrompt('hi', 'मेरे AtCoder सबमिशन दिखाओ।');
      await expect(page.locator('[role="log"]')).toContainText(/[\u0900-\u097F]/, { timeout: 45_000 });
      await expect(page.locator('#sidebar-ui-language')).toHaveValue('te');
      await expect(page.locator('#chat-answer-language')).toHaveValue('hi');

      // 4. Mobile viewport overflow check (390x844)
      await page.setViewportSize({ width: 390, height: 844 });
      const overflow = await page.evaluate(() => ({
        scrollWidth: document.documentElement.scrollWidth,
        innerWidth: window.innerWidth,
      }));
      expect(overflow.scrollWidth).toBeLessThanOrEqual(overflow.innerWidth);

      await page.screenshot({ path: path.join(SCREENSHOT_DIR, '02_chat_multilingual_mobile.png'), fullPage: true });
      expect(pageErrors).toEqual([]);
    } finally {
      await deleteUserQuietly(request, user.email, user.password);
    }
  });
});
