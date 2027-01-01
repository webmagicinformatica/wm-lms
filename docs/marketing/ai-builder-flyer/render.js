// Renders flyer.html to ai-builder-flyer.png (1080×1920): node render.js   (needs playwright; CHROME = browser path, optional)
const { chromium } = require('playwright');
const path = require('path');
(async () => {
  const browser = await chromium.launch({ executablePath: process.env.CHROME || undefined });
  const page = await browser.newPage({ viewport: { width: 1080, height: 1920 } });
  await page.goto('file://' + path.join(__dirname, 'flyer.html'));
  await page.evaluate(() => document.fonts.ready);
  const main = await page.evaluate(() => document.querySelector('main').getBoundingClientRect().bottom);
  const buy = await page.evaluate(() => [document.querySelector('.buy').getBoundingClientRect().top, document.querySelector('.u').getBoundingClientRect().bottom]);
  console.log('content ends', main, '· price band starts, link ends', buy);
  await page.screenshot({ path: path.join(__dirname, 'ai-builder-flyer.png') });
  await browser.close();
})();
