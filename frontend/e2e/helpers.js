import { test, expect } from '@playwright/test';

const API_URL = process.env.E2E_API_URL || 'http://localhost:8015';

async function registerUniqueUser(request, prefix) {
  const stamp = `${Date.now()}_${Math.floor(Math.random() * 10000)}`;
  const email = `e2e_${prefix}_${stamp}@example.com`;
  const username = `e2e_${prefix}_${stamp}`.slice(0, 28);
  const password = 'StrongPass123';

  const res = await request.post(`${API_URL}/api/auth/register`, {
    data: { email, username, password },
  });
  expect(res.status()).toBe(201);
  const data = await res.json();
  return { email, username, password, token: data.access_token, userId: data.user.id };
}

async function deleteUserQuietly(request, email, password) {
  try {
    const loginRes = await request.post(`${API_URL}/api/auth/login`, {
      data: { email_or_username: email, password },
    });
    if (loginRes.ok()) {
      const { access_token } = await loginRes.json();
      await request.delete(`${API_URL}/api/account`, {
        headers: { Authorization: `Bearer ${access_token}` },
        data: { password, confirmation: 'DELETE' },
      });
    }
  } catch {
    // Best-effort cleanup
  }
}

async function loginViaUI(page, username, password) {
  await page.addInitScript(() => {
    localStorage.setItem('coderecall_onboarding_seen', 'true');
    localStorage.setItem('coderecall_tour_completed', 'true');
    localStorage.setItem('coderecall_ui_language', 'en');
    localStorage.setItem('coderecall_chat_language', 'en');
  });
  await page.goto('/');
  await page.getByLabel(/Email or Username/i).fill(username);
  await page.getByLabel(/^Password$/i).fill(password);
  await page.getByRole('button', { name: /Sign In to Dashboard/i }).click();
  await expect(page.getByRole('navigation', { name: /Main navigation/i })).toBeVisible();
}

export { API_URL, registerUniqueUser, deleteUserQuietly, loginViaUI };
