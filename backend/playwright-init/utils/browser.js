/**
 * Browser Utilities for Playwright Initialization
 * 
 * Provides reusable browser automation functions.
 */

const { chromium } = require('playwright');
const { BASE_URL } = require('../config');

let browser = null;
let context = null;
let page = null;

/**
 * Initialize browser instance
 */
async function initBrowser(options = {}) {
  const { headless = true, slowMo = 0 } = options;
  
  browser = await chromium.launch({
    headless,
    slowMo
  });
  
  context = await browser.newContext({
    viewport: { width: 1280, height: 720 }
  });
  
  page = await context.newPage();
  
  // Set default timeout
  page.setDefaultTimeout(30000);
  
  return { browser, context, page };
}

/**
 * Close browser instance
 */
async function closeBrowser() {
  if (page) await page.close();
  if (context) await context.close();
  if (browser) await browser.close();
  
  page = null;
  context = null;
  browser = null;
}

/**
 * Get current page instance
 */
function getPage() {
  if (!page) {
    throw new Error('Browser not initialized. Call initBrowser() first.');
  }
  return page;
}

/**
 * Navigate to a URL (relative or absolute)
 */
async function navigateTo(path) {
  const url = path.startsWith('http') ? path : `${BASE_URL}${path}`;
  await getPage().goto(url, { waitUntil: 'networkidle' });
}

/**
 * Wait for element and click
 */
async function clickElement(selector, options = {}) {
  const p = getPage();
  await p.waitForSelector(selector, { state: 'visible', ...options });
  await p.click(selector);
}

/**
 * Fill input field
 */
async function fillInput(selector, value, options = {}) {
  const p = getPage();
  await p.waitForSelector(selector, { state: 'visible', ...options });
  await p.fill(selector, value);
}

/**
 * Select dropdown option
 */
async function selectOption(selector, value) {
  const p = getPage();
  await p.waitForSelector(selector, { state: 'visible' });
  await p.selectOption(selector, value);
}

/**
 * Check if element exists
 */
async function elementExists(selector, timeout = 5000) {
  try {
    await getPage().waitForSelector(selector, { state: 'visible', timeout });
    return true;
  } catch {
    return false;
  }
}

/**
 * Wait for text to appear
 */
async function waitForText(text, options = {}) {
  const p = getPage();
  await p.waitForSelector(`text=${text}`, { state: 'visible', ...options });
}

/**
 * Get text content of element
 */
async function getTextContent(selector) {
  const p = getPage();
  await p.waitForSelector(selector, { state: 'visible' });
  return await p.textContent(selector);
}

/**
 * Take screenshot for debugging
 */
async function takeScreenshot(name) {
  const p = getPage();
  await p.screenshot({ path: `./screenshots/${name}.png`, fullPage: true });
}

/**
 * Wait for navigation to complete
 */
async function waitForNavigation() {
  await getPage().waitForLoadState('networkidle');
}

/**
 * Log action with timestamp
 */
function log(message, type = 'info') {
  const timestamp = new Date().toISOString();
  const prefix = {
    info: '📘',
    success: '✅',
    error: '❌',
    warn: '⚠️'
  }[type] || '📘';
  
  console.log(`${prefix} [${timestamp}] ${message}`);
}

module.exports = {
  initBrowser,
  closeBrowser,
  getPage,
  navigateTo,
  clickElement,
  fillInput,
  selectOption,
  elementExists,
  waitForText,
  getTextContent,
  takeScreenshot,
  waitForNavigation,
  log
};
