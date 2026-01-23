import { spawn } from 'node:child_process';
import { mkdir } from 'node:fs/promises';
import path from 'node:path';
import { setTimeout as delay } from 'node:timers/promises';

const FRONTEND_CMD = process.env.FRONTEND_CMD ?? 'npm start';
const BACKEND_CMD = process.env.BACKEND_CMD;
const FRONTEND_URL = process.env.FRONTEND_URL ?? 'http://localhost:3000';
const BACKEND_URL = process.env.BACKEND_URL;
const SCREENSHOT_PATH = process.env.SCREENSHOT_PATH ?? 'artifacts/homepage.png';
const CHECK_TEXT = process.env.CHECK_TEXT ?? '视觉模型标注平台';
const STARTUP_TIMEOUT_MS = Number(process.env.STARTUP_TIMEOUT_MS ?? 120_000);

const processes = [];

const startProcess = (command, name, envOverrides = {}) => {
  const child = spawn(command, {
    shell: true,
    env: {
      ...process.env,
      ...envOverrides,
    },
    stdio: 'inherit',
  });

  child.on('exit', (code, signal) => {
    if (code !== null && code !== 0) {
      console.error(`[auto-check] ${name} exited with code ${code}`);
    }
    if (signal) {
      console.error(`[auto-check] ${name} exited with signal ${signal}`);
    }
  });

  processes.push(child);
  return child;
};

const waitForUrl = async (url, timeoutMs) => {
  const started = Date.now();
  while (Date.now() - started < timeoutMs) {
    try {
      const response = await fetch(url, { method: 'GET' });
      if (response.ok) {
        return true;
      }
    } catch (error) {
      // ignore until timeout
    }
    await delay(1000);
  }
  return false;
};

const runChecks = async () => {
  const errors = [];

  let chromium;
  try {
    ({ chromium } = await import('playwright'));
  } catch (error) {
    throw new Error(
      '[auto-check] Missing dependency: please install Playwright (npm install -D playwright) before running auto:check.'
    );
  }

  let browser;
  try {
    browser = await chromium.launch({ headless: true, channel: 'chrome' });
  } catch (error) {
    console.warn('[auto-check] Chrome channel unavailable, falling back to bundled Chromium.');
    browser = await chromium.launch({ headless: true });
  }

  const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });
  page.on('pageerror', (error) => errors.push(`pageerror: ${error.message}`));
  page.on('console', (message) => {
    if (message.type() === 'error') {
      errors.push(`console.${message.type()}: ${message.text()}`);
    }
  });

  const verify = async () => {
    await page.goto(FRONTEND_URL, { waitUntil: 'networkidle' });
    await page.getByText(CHECK_TEXT).waitFor({ timeout: 15_000 });
  };

  try {
    await verify();
  } catch (error) {
    console.warn('[auto-check] Initial verification failed, retrying after reload.');
    await page.reload({ waitUntil: 'networkidle' });
    await verify();
  }

  await mkdir(path.dirname(SCREENSHOT_PATH), { recursive: true });
  await page.screenshot({ path: SCREENSHOT_PATH, fullPage: true });

  await browser.close();

  if (errors.length > 0) {
    console.warn('[auto-check] Console errors detected during validation:');
    errors.forEach((entry) => console.warn(`  - ${entry}`));
  }
};

const shutdown = () => {
  processes.forEach((child) => {
    if (!child.killed) {
      child.kill();
    }
  });
};

process.on('SIGINT', () => {
  shutdown();
  process.exit(0);
});

process.on('SIGTERM', () => {
  shutdown();
  process.exit(0);
});

const main = async () => {
  if (BACKEND_CMD) {
    startProcess(BACKEND_CMD, 'backend');
    if (BACKEND_URL) {
      const backendReady = await waitForUrl(BACKEND_URL, STARTUP_TIMEOUT_MS);
      if (!backendReady) {
        throw new Error(`[auto-check] Backend did not become ready at ${BACKEND_URL}`);
      }
    }
  }

  startProcess(FRONTEND_CMD, 'frontend', { BROWSER: 'none' });
  const frontendReady = await waitForUrl(FRONTEND_URL, STARTUP_TIMEOUT_MS);
  if (!frontendReady) {
    throw new Error(`[auto-check] Frontend did not become ready at ${FRONTEND_URL}`);
  }

  await runChecks();
};

main()
  .then(() => {
    console.log('[auto-check] Validation completed successfully.');
    shutdown();
  })
  .catch((error) => {
    console.error(error);
    shutdown();
    process.exit(1);
  });
