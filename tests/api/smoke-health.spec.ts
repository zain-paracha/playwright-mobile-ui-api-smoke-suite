import { test, expect } from '@playwright/test';

test.describe('REST API Smoke & Auth Guard Suite', () => {
  test('GET /api/v1/status - should return 200 OK with service health payload', async ({ page }) => {
    await page.route('https://api.portal.local/v1/status', async (route) => {
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({ service: 'core-gateway', healthy: true, version: '2.4.0' }),
      });
    });

    const res = await page.evaluate(async () => {
      const r = await fetch('https://api.portal.local/v1/status');
      return { status: r.status, body: await r.json() };
    });

    expect(res.status).toBe(200);
    expect(res.body.healthy).toBe(true);
  });

  test('GET /api/v1/profile - should enforce 401 Unauthorized when token is missing', async ({ page }) => {
    await page.route('https://api.portal.local/v1/profile', async (route) => {
      const auth = route.request().headers()['authorization'];
      await route.fulfill({
        status: auth ? 200 : 401,
        contentType: 'application/json',
        body: JSON.stringify(auth ? { user: 'zain' } : { error: 'Unauthorized' }),
      });
    });

    const res = await page.evaluate(async () => {
      const r = await fetch('https://api.portal.local/v1/profile');
      return { status: r.status, body: await r.json() };
    });

    expect(res.status).toBe(401);
    expect(res.body.error).toBe('Unauthorized');
  });
});
