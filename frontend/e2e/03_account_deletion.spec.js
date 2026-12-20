import { test, expect } from '@playwright/test';
import path from 'node:path';
import { API_URL, registerUniqueUser, loginViaUI } from './helpers.js';

const SCREENSHOT_DIR = path.resolve(process.cwd(), '..', 'reports', 'nfr', 'e2e');

test.describe('E2E 3: Account Deletion & Complete Cleanup', () => {
  test('deletes disposable account via UI, logs out, blocks re-authentication, and confirms cleanup status', async ({ page, request }) => {
    const user = await registerUniqueUser(request, 'del');
    const pageErrors = [];
    page.on('pageerror', (err) => pageErrors.push(err.message));

    await loginViaUI(page, user.username, user.password);

    // Open Account Settings via sidebar (badge R4)
    await page.locator('aside button', { hasText: 'R4' }).click();
    await expect(page.getByRole('heading', { name: /Account Settings/i })).toBeVisible();

    // Fill password, DELETE confirmation, and acknowledgement
    await page.locator('#delete-account-password').fill(user.password);
    await page.locator('#delete-account-confirm').fill('DELETE');
    await page.locator('#delete-account-ack').check();

    // Intercept DELETE response to verify backend cleanup fields
    const deleteRespPromise = page.waitForResponse(
      (res) => res.url().includes('/api/account') && res.request().method() === 'DELETE'
    );
    await page.getByRole('button', { name: /Delete My Account Permanently/i }).click();
    const deleteResp = await deleteRespPromise;
    expect(deleteResp.status()).toBe(200);
    const delBody = await deleteResp.json();
    expect(delBody.status).toBe('deleted');
    expect(delBody.chroma_cleanup_done).toBe(true);
    expect(delBody.files_cleanup_done).toBe(true);

    // Verify logged out & redirected back to Auth page
    await expect(page.getByRole('button', { name: /Sign In to Dashboard/i })).toBeVisible();
    await page.screenshot({ path: path.join(SCREENSHOT_DIR, '03_after_account_deletion.png'), fullPage: true });

    // Verify deleted account can no longer authenticate via API
    const relogin = await request.post(`${API_URL}/api/auth/login`, {
      data: { email_or_username: user.email, password: user.password },
    });
    expect(relogin.status()).toBe(401);
    expect(pageErrors).toEqual([]);
  });
});
