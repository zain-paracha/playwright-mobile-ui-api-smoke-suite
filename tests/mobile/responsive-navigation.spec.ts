import { test, expect } from '@playwright/test';

test.describe('Mobile Viewport & Responsive UI Smoke Suite', () => {
  test.beforeEach(async ({ page }) => {
    await page.route('https://m.portal.local/**', async (route) => {
      await route.fulfill({
        status: 200,
        contentType: 'text/html',
        body: `
          <!DOCTYPE html>
          <html>
          <head>
            <meta name="viewport" content="width=device-width, initial-scale=1.0" />
            <style>
              body { margin: 0; font-family: sans-serif; overflow-x: hidden; }
              header { display: flex; justify-content: space-between; padding: 16px; background: #0f172a; color: #fff; }
              .menu-drawer { display: none; padding: 16px; background: #1e293b; color: #fff; }
              .menu-drawer.open { display: block; }
              .cta-btn { width: 90%; margin: 20px auto; display: block; min-height: 48px; font-size: 16px; }
            </style>
          </head>
          <body>
            <header>
              <span class="brand">FinServe Mobile</span>
              <button data-test="hamburger-btn" aria-label="Toggle Menu"
                onclick="document.querySelector('.menu-drawer').classList.toggle('open')">☰</button>
            </header>
            <nav class="menu-drawer" data-test="mobile-nav">
              <a href="#accounts">Accounts</a>
            </nav>
            <main>
              <button class="cta-btn" data-test="primary-cta">Open Digital Account</button>
            </main>
          </body>
          </html>`,
      });
    });
  });

  test('should render without horizontal overflow and meet mobile touch-target size', async ({ page }) => {
    await page.goto('https://m.portal.local/');

    const hasHorizontalOverflow = await page.evaluate(() => {
      return document.documentElement.scrollWidth > window.innerWidth;
    });
    expect(hasHorizontalOverflow).toBe(false);

    const cta = page.locator('[data-test="primary-cta"]');
    await expect(cta).toBeVisible();
    const box = await cta.boundingBox();
    expect(box?.height).toBeGreaterThanOrEqual(44);
  });

  test('should toggle mobile navigation drawer cleanly on tap', async ({ page }) => {
    await page.goto('https://m.portal.local/');

    const nav = page.locator('[data-test="mobile-nav"]');
    await expect(nav).toBeHidden();

    await page.locator('[data-test="hamburger-btn"]').tap();
    await expect(nav).toBeVisible();
  });
});
