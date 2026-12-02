# Playwright Mobile Web UI & REST API Smoke Suite

[![Mobile & API Smoke CI](https://github.com/zain-paracha/playwright-mobile-ui-api-smoke-suite/actions/workflows/smoke.yml/badge.svg)](https://github.com/zain-paracha/playwright-mobile-ui-api-smoke-suite/actions/workflows/smoke.yml)

Automated cross-device Mobile Web UI and REST API smoke validation suite built with **Playwright**, **TypeScript**, and **GitHub Actions CI/CD**.

## What This Suite Validates
- **Multi-Device Mobile Emulation:** Executes tests across **iPhone 15 Pro (WebKit)** and **Pixel 7 (Chromium)** profiles.
- **Responsive & Accessibility Checks:** Verifies zero horizontal viewport overflow (`scrollWidth <= innerWidth`), mobile touch-target sizing (`>= 44px`), and tap-based navigation drawers.
- **REST API Smoke & Auth Guards:** Validates gateway health endpoints (`200 OK`) and unauthorized access enforcement (`401 Unauthorized`).
- **Automated CI Pipeline:** Runs on every push via GitHub Actions with downloadable HTML trace reports.

## Quick Start
```bash
pnpm install
pnpm exec playwright install chromium webkit
pnpm exec playwright test
```

---
**Author:** [Zain Ali Paracha](https://github.com/zain-paracha) — Software QA Automation Engineer
