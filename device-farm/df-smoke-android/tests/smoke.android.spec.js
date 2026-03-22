// device-farm/df-smoke-android/tests/smoke.android.spec.js
const { Builder, By, until } = require('selenium-webdriver');
const fs = require('fs');
const path = require('path');
const cfg = require('../config');

function saveShot(bufName, base64) {
  const outDir = path.join(process.cwd(), 'artifacts');
  try { fs.mkdirSync(outDir, { recursive: true }); } catch {}
  fs.writeFileSync(path.join(outDir, bufName), base64, 'base64');
}

// Try several selectors; return the first visible element or null
async function findVisibleByCss(driver, selectors, perTryMs = 3000) {
  for (const sel of selectors) {
    try {
      const el = await driver.wait(until.elementLocated(By.css(sel)), perTryMs);
      await driver.wait(until.elementIsVisible(el), perTryMs);
      return el;
    } catch (_) { /* try next */ }
  }
  return null;
}

// As a last resort, find a button/link whose text contains "launch"
async function findLaunchByText(driver, timeoutMs = 4000) {
  const start = Date.now();
  while (Date.now() - start < timeoutMs) {
    const el = await driver.executeScript(`
      const els = Array.from(document.querySelectorAll('a,button'));
      return els.find(e => /\\blaunch\\b/i.test(e.textContent || '')) || null;
    `);
    if (el) return el; // Selenium will wrap DOM node into a WebElement
    await driver.sleep(250);
  }
  return null;
}

// Wait for DOM ready and a basic app shell to be on screen (header/nav/main/root/canvas)
async function waitForAppShell(driver, timeoutMs) {
  const deadline = Date.now() + timeoutMs;
  // Wait for document.readyState === 'complete'
  await driver.wait(async () => {
    const state = await driver.executeScript('return document.readyState');
    return state === 'complete';
  }, Math.min(timeoutMs, 30000));

  // Then poll for any of these to exist/paint
  while (Date.now() < deadline) {
    const ok = await driver.executeScript(`
      const hasBody = !!document.body;
      const hasShell = !!document.querySelector('main, #root, #app, nav, header, .hero, canvas');
      return hasBody && hasShell;
    `);
    if (ok) return;
    await driver.sleep(250);
  }
  throw new Error('Timed out waiting for app shell to render');
}

describe('Mobile web smoke (Android • Chrome)', function () {
  this.timeout(600_000);

  /** @type {import('selenium-webdriver').ThenableWebDriver} */
  let driver;

  before(async () => {
    const caps = {
      platformName: 'Android',
      browserName: 'Chrome',
      'appium:automationName': 'UiAutomator2',
      'appium:newCommandTimeout': 120,

      // Reduce Chrome/Chromedriver version mismatch pain on Device Farm
      'appium:chromedriverAutodownload': true,

      // Helpful on shared infra
      'goog:chromeOptions': {
        // Leave W3C mode default (true). Add a few stability flags:
        args: ['--disable-gpu', '--no-sandbox', '--disable-dev-shm-usage']
      }
    };

    driver = await new Builder()
      .usingServer('http://127.0.0.1:4723/wd/hub')
      .withCapabilities(caps)
      .build();

    await driver.manage().setTimeouts({
      pageLoad: cfg.PAGELOAD_TIMEOUT_MS,
      script:   cfg.SCRIPT_TIMEOUT_MS,
      implicit: cfg.IMPLICIT_WAIT_MS
    });
  });

  after(async () => {
    if (driver) await driver.quit().catch(() => {});
  });

  it('loads homepage and basic UI', async () => {
    await driver.get(cfg.BASE_URL + cfg.START_PATH);

    // Wait for DOM+shell to stabilize (React, fonts, etc.)
    await waitForAppShell(driver, cfg.PAGELOAD_TIMEOUT_MS);

    // First screenshot
    saveShot('home-android.png', await driver.takeScreenshot());

    // Verify a key UI control or obvious app shell element is present/visible.
    // Try a few selectors that are common across layouts, then a text fallback.
    const candidates = [
      '.btn-launch',
      '[data-testid="launch"]',
      // obvious global chrome that still shows we loaded "the right site"
      'nav', 'header', 'main', '.hero'
    ];
    let el = await findVisibleByCss(driver, candidates, cfg.IMPLICIT_WAIT_MS * 2);
    if (!el) el = await findLaunchByText(driver, cfg.IMPLICIT_WAIT_MS * 2);
    if (!el) throw new Error('Could not find a visible launch/control element');

    // Some content uses WebGL; record how many canvases were mounted
    const canvasCount = await driver.executeScript(
      'return document.querySelectorAll("canvas").length'
    );
    console.log('Canvas count:', canvasCount);

    // Scroll and capture a couple of frames
    await driver.executeScript('window.scrollBy(0, Math.floor(window.innerHeight * 0.9));');
    saveShot('scroll1-android.png', await driver.takeScreenshot());

    await driver.executeScript('window.scrollBy(0, Math.floor(window.innerHeight * 0.9));');
    saveShot('scroll2-android.png', await driver.takeScreenshot());

    // One last shot
    saveShot('final-android.png', await driver.takeScreenshot());
  });
});
