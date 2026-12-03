import { test, expect, chromium, webkit, devices, type BrowserType } from '@playwright/test';

interface ViewportTarget {
  name: string;
  browserType: BrowserType;
  device: (typeof devices)[keyof typeof devices];
}

interface BrokenImage {
  src: string;
  alt: string;
}

interface FailedResponse {
  status: number;
  statusText: string;
  url: string;
}

interface ViewportAuditResult {
  name: string;
  viewport: { width: number; height: number };
  scrollWidth: number;
  innerWidth: number;
  hasHorizontalOverflow: boolean;
  totalImages: number;
  brokenImages: BrokenImage[];
  consoleErrors: string[];
  failedResponses: FailedResponse[];
}

const VIEWPORT_TARGETS: ViewportTarget[] = [
  {
    name: 'Desktop Chrome',
    browserType: chromium,
    device: devices['Desktop Chrome'],
  },
  {
    name: 'iPhone 15 Pro',
    browserType: webkit,
    device: devices['iPhone 15 Pro'],
  },
];

async function auditViewport(targetUrl: string, target: ViewportTarget): Promise<ViewportAuditResult> {
  const { defaultBrowserType: _ignored, ...contextOptions } = target.device;
  const browser = await target.browserType.launch();

  try {
    const context = await browser.newContext(contextOptions);
    const page = await context.newPage();

    const consoleErrors: string[] = [];
    const failedResponses: FailedResponse[] = [];

    page.on('console', (msg) => {
      if (msg.type() === 'error') {
        consoleErrors.push(msg.text());
      }
    });

    page.on('pageerror', (err) => {
      consoleErrors.push(`[pageerror] ${err.message}`);
    });

    page.on('response', (response) => {
      if (response.status() >= 400) {
        failedResponses.push({
          status: response.status(),
          statusText: response.statusText(),
          url: response.url(),
        });
      }
    });

    await page.goto(targetUrl, { waitUntil: 'load', timeout: 30000 });

    // Wait for any in-flight images to finish loading or erroring before checking naturalWidth.
    await page.evaluate(async () => {
      await Promise.all(
        Array.from(document.images).map((img) =>
          img.complete
            ? Promise.resolve()
            : new Promise<void>((resolve) => {
                const timer = setTimeout(resolve, 5000);
                img.addEventListener(
                  'load',
                  () => {
                    clearTimeout(timer);
                    resolve();
                  },
                  { once: true },
                );
                img.addEventListener(
                  'error',
                  () => {
                    clearTimeout(timer);
                    resolve();
                  },
                  { once: true },
                );
              }),
        ),
      );
    });

    const domMetrics = await page.evaluate(() => {
      const scrollWidth = document.documentElement.scrollWidth;
      const innerWidth = window.innerWidth;
      const images = Array.from(document.images);
      const brokenImages = images
        .filter((img) => img.naturalWidth === 0)
        .map((img) => ({
          src: img.currentSrc || img.getAttribute('src') || '(no src)',
          alt: img.alt || '(no alt)',
        }));

      return {
        scrollWidth,
        innerWidth,
        hasHorizontalOverflow: scrollWidth > innerWidth,
        totalImages: images.length,
        brokenImages,
      };
    });

    await context.close();

    return {
      name: target.name,
      viewport: target.device.viewport,
      ...domMetrics,
      consoleErrors,
      failedResponses,
    };
  } finally {
    await browser.close();
  }
}

function formatSummaryReport(targetUrl: string, results: ViewportAuditResult[]): string {
  const lines: string[] = [
    '',
    '============================================================',
    ' SITE AUDIT SUMMARY REPORT',
    ` Target URL: ${targetUrl}`,
    '============================================================',
  ];

  for (const res of results) {
    const issueCount =
      (res.hasHorizontalOverflow ? 1 : 0) +
      res.brokenImages.length +
      res.consoleErrors.length +
      res.failedResponses.length;

    lines.push('');
    lines.push(
      `[${res.name}] (${res.viewport.width}x${res.viewport.height}) - ${issueCount === 0 ? 'PASS' : `${issueCount} issue(s) found`}`,
    );
    lines.push(
      `  • Horizontal Overflow : ${res.hasHorizontalOverflow ? 'FAIL' : 'PASS'} (scrollWidth=${res.scrollWidth}, innerWidth=${res.innerWidth})`,
    );
    lines.push(
      `  • Broken Images       : ${res.brokenImages.length} / ${res.totalImages}`,
    );
    for (const img of res.brokenImages) {
      lines.push(`      - src="${img.src}" alt="${img.alt}"`);
    }
    lines.push(`  • Console Errors      : ${res.consoleErrors.length}`);
    for (const err of res.consoleErrors) {
      lines.push(`      - ${err}`);
    }
    lines.push(`  • Failed Responses    : ${res.failedResponses.length}`);
    for (const resp of res.failedResponses) {
      lines.push(`      - ${resp.status} ${resp.statusText} (${resp.url})`);
    }
  }

  lines.push('');
  lines.push('============================================================');
  return lines.join('\n');
}

test.describe('Standalone Site Audit', () => {
  test('should audit TARGET_URL on Desktop Chrome and iPhone 15 Pro viewports', async ({ browserName }) => {
    test.setTimeout(90_000);
    const rawTargetUrl = process.env.TARGET_URL?.trim();
    test.skip(!rawTargetUrl, 'Set TARGET_URL environment variable to run the standalone site audit.');
    // Avoid duplicating the full multi-browser audit across both mobile projects in playwright.config.ts.
    test.skip(
      browserName !== 'chromium',
      'Audit runs both Desktop Chrome (Chromium) and iPhone 15 Pro (WebKit) once via the Chromium worker.',
    );

    const parsedUrl = new URL(rawTargetUrl!);
    const results: ViewportAuditResult[] = [];

    for (const target of VIEWPORT_TARGETS) {
      results.push(await auditViewport(parsedUrl.toString(), target));
    }

    console.log(formatSummaryReport(parsedUrl.toString(), results));

    for (const res of results) {
      expect.soft(res.hasHorizontalOverflow, `[${res.name}] Horizontal overflow detected`).toBe(false);
      expect.soft(res.brokenImages, `[${res.name}] Broken images detected`).toEqual([]);
      expect.soft(res.consoleErrors, `[${res.name}] Console errors detected`).toEqual([]);
      expect.soft(res.failedResponses, `[${res.name}] Failed network responses (>= 400) detected`).toEqual([]);
    }
  });
});
