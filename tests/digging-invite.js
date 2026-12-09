// 하트에 한 번만 보이는 디깅 안내. 실제 시트나 디깅에 접속하지 않습니다.
const assert = require('node:assert/strict');
const fs = require('node:fs/promises');
const http = require('node:http');
const path = require('node:path');
const { chromium, devices } = require('playwright');

const FILES = new Set(['index.html', 'app.js', 'notices.js', 'sw.js']);
const server = http.createServer(async (request, response) => {
  const name = request.url.split('?')[0].slice(1) || 'index.html';
  if (!FILES.has(name)) { response.writeHead(404).end(); return; }
  try {
    const data = await fs.readFile(path.join(__dirname, '..', name));
    response.writeHead(200, { 'Content-Type': name.endsWith('.js') ? 'text/javascript' : 'text/html; charset=utf-8' }).end(data);
  } catch { response.writeHead(404).end(); }
});

async function run() {
  await new Promise(resolve => server.listen(0, '127.0.0.1', resolve));
  const origin = 'http://127.0.0.1:' + server.address().port;
  const launch = process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE
    ? { executablePath: process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE, args: ['--no-sandbox'] }
    : {};
  const browser = await chromium.launch(launch);
  try {
    for (const options of [{ ...devices['iPhone 13'] }, { viewport: { width: 1280, height: 840 } }]) {
      const context = await browser.newContext({ ...options, serviceWorkers: 'block' });
      await context.addInitScript(() => {
        localStorage.setItem('seenVer', '"gagyebu-v134"');
        localStorage.setItem('startSec', '"home"');
        localStorage.setItem('cfg', JSON.stringify({ url: 'https://script.google.com/macros/s/test/exec', token: 'f0123456789a' }));
      });
      await context.route('**/*', route => {
        const url = route.request().url();
        if (url.startsWith(origin + '/')) return route.continue();
        if (url === 'https://digging-me.vercel.app/') return route.fulfill({ status: 200, body: '테스트 디깅' });
        if (url.startsWith('https://script.google.com/')) return route.fulfill({
          contentType: 'application/json',
          body: JSON.stringify({ ok: true, role: 'friend', name: '테스트', lists: {}, habits: [], people: [] }),
        });
        return route.abort();
      });
      const page = await context.newPage();
      await page.goto(origin, { waitUntil: 'domcontentloaded' });
      const notice = page.getByRole('complementary', { name: '새로 단장한 디깅' });
      await notice.waitFor();
      assert.equal(page.url(), origin + '/');
      assert.match(await notice.textContent(), /기존 기록이 자동으로 옮겨지지는 않아요/);
      // Unrelated sticky bars must retain their normal geometry while the notice is still unread.
      await page.evaluate(() => setSection('escape'));
      await notice.waitFor({ state: 'hidden' });
      await page.evaluate(() => setSection('home'));
      await notice.waitFor();
      const open = notice.getByRole('link', { name: '디깅 열기' });
      const later = notice.getByRole('button', { name: '나중에' });
      for (const target of [open, later]) assert((await target.boundingBox()).height >= 44);
      assert(await notice.evaluate(el => el.getBoundingClientRect().right <= document.documentElement.clientWidth));
      if (options.isMobile) {
        await later.click();
      } else {
        const [external] = await Promise.all([page.waitForEvent('popup'), open.click()]);
        await external.waitForLoadState('domcontentloaded');
        assert.equal(external.url(), 'https://digging-me.vercel.app/');
        await external.close();
      }
      await notice.waitFor({ state: 'hidden' });
      assert.equal(page.url(), origin + '/');
      await page.reload({ waitUntil: 'domcontentloaded' });
      assert.equal(await page.locator('#diggingInvite').isVisible(), false);
      await page.locator('#menuBtn').click();
      await page.locator('#menu[open]').waitFor();
      await context.close();
    }
    console.log('DIGGING INVITE OK');
  } finally {
    await browser.close();
  }
}

run().catch(error => { console.error(error); process.exitCode = 1; }).finally(() => server.close());
