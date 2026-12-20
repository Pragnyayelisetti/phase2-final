import { test, expect } from '@playwright/test';
import path from 'node:path';
import { registerUniqueUser, deleteUserQuietly, loginViaUI } from './helpers.js';

const SCREENSHOT_DIR = path.resolve(process.cwd(), '..', 'reports', 'nfr', 'e2e');

test.describe('E2E 1: Login -> Platform Sync -> Practice Plan', () => {
  test('authenticates isolated user, connects & syncs platform, views submission, and renders Practice Plan', async ({ page, request }) => {
    const user = await registerUniqueUser(request, 'plan');
    const pageErrors = [];
    page.on('pageerror', (err) => pageErrors.push(err.message));

    try {
      // Deterministic platform connect/sync mocks so E2E never depends on external CF APIs
      const mockSubmission = {
        id: `${user.userId}_cf_e2e_1`,
        submission_id: 'e2e_sub_1001',
        platform: 'codeforces',
        problem_id: '706B',
        problem_title: 'Interesting Drink',
        problem_url: 'https://codeforces.com/problemset/problem/706/B',
        language: 'cpp',
        verdict: 'ACCEPTED',
        difficulty: '1100',
        tags: ['binary search', 'dp'],
        submitted_at: '2026-12-01T10:00:00Z',
        has_source_code: false,
        code_source: 'api_metadata',
      };

      let connected = false;
      let synced = false;

      await page.route('**/api/platforms/status', async (route) => {
        await route.fulfill({
          status: 200,
          contentType: 'application/json',
          body: JSON.stringify(
            connected
              ? [{
                  platform: 'codeforces',
                  handle: 'e2e_demo_handle',
                  total_submissions_synced: synced ? 55 : 0,
                  has_api_credentials: false,
                  last_synced_at: synced ? '2026-12-19T12:00:00Z' : null,
                }]
              : []
          ),
        });
      });

      await page.route('**/api/platforms/codeforces/connect', async (route) => {
        connected = true;
        await route.fulfill({
          status: 200,
          contentType: 'application/json',
          body: JSON.stringify({
            platform: 'codeforces',
            handle: 'e2e_demo_handle',
            message: 'Codeforces handle connected.',
          }),
        });
      });

      await page.route('**/api/platforms/codeforces/sync', async (route) => {
        synced = true;
        await route.fulfill({
          status: 200,
          contentType: 'application/json',
          body: JSON.stringify({
            platform: 'codeforces',
            new_submissions_stored: 55,
            message: 'Synced 55 Codeforces submissions successfully.',
          }),
        });
      });

      await page.route('**/api/submissions**', async (route) => {
        await route.fulfill({
          status: 200,
          contentType: 'application/json',
          body: JSON.stringify(synced ? [mockSubmission] : []),
        });
      });

      await page.route('**/api/practice-plan', async (route) => {
        await route.fulfill({
          status: 200,
          contentType: 'application/json',
          body: JSON.stringify({
            eligibility: {
              eligible: true,
              total_synced_submissions: 55,
              minimum_required: 50,
              codeforces_connected: true,
              weak_topics_preview: [{ tag: 'dp', accuracy_percent: 33.3 }],
            },
            plan: {
              id: 'plan_e2e_1',
              duration_days: 14,
              problems_per_day: 3,
              total_problems: 42,
              completed_problems: 1,
              remaining_problems: 41,
              completion_percentage: 2.4,
              completed_days: 0,
              current_day: 1,
              current_streak: 1,
              longest_streak: 1,
              weak_topic_match_pct: 76.2,
              user_rating: 1200,
              min_rating: 1300,
              max_rating: 1500,
              difficulty_fallback: false,
              weak_topics: [{ tag: 'dp', mastery_score: 38, accuracy_percent: 33.3, failed_attempts: 4, unresolved_problems: 2 }],
              days: Array.from({ length: 14 }, (_, idx) => ({
                day_number: idx + 1,
                date: `2026-12-${String(Math.min(28, idx + 1)).padStart(2, '0')}`,
                is_today: idx === 0,
                is_completed: false,
                completed_problems: idx === 0 ? 1 : 0,
                total_problems: 3,
                remaining_problems: idx === 0 ? 2 : 3,
                problems: [
                  {
                    id: `pp_${idx}_1`,
                    day_number: idx + 1,
                    platform: 'codeforces',
                    problem_id: `${1300 + idx}A`,
                    problem_name: `DP Practice Problem ${idx + 1}`,
                    problem_url: `https://codeforces.com/problemset/problem/${1300 + idx}/A`,
                    rating: 1300,
                    tags: ['dp'],
                    is_weak_topic_match: true,
                    status: idx === 0 ? 'completed' : 'pending',
                    completed_at: idx === 0 ? '2026-12-19T12:00:00Z' : null,
                    reason: 'Recommended because Dynamic Programming is one of your weakest topics.',
                  },
                ],
              })),
            },
          }),
        });
      });

      await loginViaUI(page, user.username, user.password);

      // Connect Codeforces profile on Dashboard
      await page.getByPlaceholder(/Codeforces Handle/i).fill('e2e_demo_handle');
      await page.getByRole('button', { name: /Connect Profile/i }).click();
      await expect(page.getByText(/connected successfully/i)).toBeVisible();

      // Trigger Sync and verify submission appears
      await page.getByRole('button', { name: /Sync Codeforces/i }).click();
      await expect(page.getByText(/Synced 55 Codeforces submissions/i)).toBeVisible();
      await expect(page.getByText('Interesting Drink')).toBeVisible();

      // Navigate to Practice Plan and confirm full 14-day plan dashboard renders
      await page.locator('[data-tour="nav-practice-plan"]').click();
      await expect(page.getByRole('heading', { name: /My Practice Plan/i })).toBeVisible();
      await expect(page.getByText(/76.2%/i)).toBeVisible();
      await expect(page.getByText('DP Practice Problem 1')).toBeVisible();
      await expect(page.getByText(/14-Day Practice Calendar/i)).toBeVisible();

      await page.screenshot({ path: path.join(SCREENSHOT_DIR, '01_practice_plan.png'), fullPage: true });
      expect(pageErrors).toEqual([]);
    } finally {
      await deleteUserQuietly(request, user.email, user.password);
    }
  });
});
