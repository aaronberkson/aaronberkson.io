// device-farm/df-smoke-ios/tests/smoke.ios.spec.js
const assert = require('assert');
const { Builder, By, until } = require('selenium-webdriver');
const fs = require('fs');
const path = require('path');
const cfg = require('../config');

function saveShot(bufName, base64) {
  const outDir = process.env.DEVICEFARM_LOG_DIR || path.join(process.cwd(), 'artifacts');
  try { fs.mkdirSync(outDir, { recursive: true }); } catch {}
  fs.writeFileSync(path.join(outDir, bufName), base64, 'base64');
}

describe('Mobile web smoke (iOS • Safari)', function () {
  this.timeout(600_000);
  /** @type {import('selenium-webdriver').ThenableWebDriver} */
  let driver;

  before(async () => {
    const caps = {
      platformName: 'iOS',
      browserName: 'Safari',
      'appium:automationName': 'XCUITest',
      'appium:newCommandTimeout': 120,
      'appium:nativeWebTap': true
    };

    driver = await new Builder()
      .usingServer('http://127.0.0.1:4723/wd/hub')
      .withCapabilities(caps)
      .build();

    await driver.manage().setTimeouts({
      pageLoad: cfg.PAGELOAD_TIMEOUT_MS,
      script: cfg.SCRIPT_TIMEOUT_MS,
      implicit: cfg.IMPLICIT_WAIT_MS
    });
  });

  after(async () => {
    if (driver) await driver.quit().catch(() => {});
  });

  it('loads homepage and basic UI', async () => {
    await driver.get(cfg.BASE_URL + cfg.START_PATH);

    // Wait for page title to contain your name/brand (more stable than a class)
    await driver.wait(until.titleMatches(/berkson/i), cfg.PAGELOAD_TIMEOUT_MS);

    // Remove common overlays that can hide elements
    await driver.executeScript(`
      document.querySelectorAll('iframe, [role="dialog"], [id*="consent"], [class*="cookie"]')
        .forEach(el => { try { el.remove(); } catch(e){} });
    `);

    // Try a few robust selectors for a visible nav/link
    const selectors = [
      'header a[href], nav a[href]',
      'a[href*="contact"]',
      'a[href*="work"], a[href*="projects"]',
      'a[href^="mailto:"], a[href^="tel:"]'
    ];

    let anchor;
    for (const sel of selectors) {
      const els = await driver.findElements(By.css(sel));
      if (els.length) { anchor = els[0]; break; }
    }
    assert(anchor, `Did not find a primary nav/link. Tried: ${selectors.join(' | ')}`);

    // Take a few frames while scrolling
    saveShot('home-ios.png', await driver.takeScreenshot());
    await driver.executeScript('window.scrollTo(0, Math.min(document.body.scrollHeight, window.innerHeight * 1.5));');
    saveShot('scroll1-ios.png', await driver.takeScreenshot());
    await driver.executeScript('window.scrollTo(0, Math.min(document.body.scrollHeight, window.innerHeight * 3));');
    saveShot('scroll2-ios.png', await driver.takeScreenshot());

    // Simple WebGL/content telemetry (if present)
    const canvasCount = await driver.executeScript('return document.querySelectorAll("canvas").length');
    console.log('Canvas count:', canvasCount);
  });
});
