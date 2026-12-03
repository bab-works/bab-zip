const { chromium, devices } = require('playwright'); const fs = require('fs'), http = require('http'), path = require('path');
require('./sheet-read'); // 시트 읽기 POST → 가짜 시트가 알아보는 GET
const ROOT = require('path').join(__dirname, '..'), S = process.argv[2] || require('os').tmpdir(), body = JSON.stringify({ ok: true, items: [], meta: { cats: [], budgets: {}, payments: [], rules: [], recurring: [] } }); // 시트 응답은 빈 가짜 데이터, S = 스크린샷 폴더
http.createServer((q, r) => { const f = path.join(ROOT, q.url.split('?')[0] === '/' ? 'index.html' : q.url.split('?')[0]);
  fs.readFile(f, (e, b) => { r.writeHead(e ? 404 : 200, { 'Content-Type': f.endsWith('.woff2') ? 'font/woff2' : f.endsWith('.js') ? 'text/javascript' : 'text/html' }); r.end(b); }); }).listen(8781, async () => {
  const b = await chromium.launch(); const ctx = await b.newContext({ ...devices['iPhone 15 Pro'] });
  await ctx.addInitScript(() => void localStorage.setItem('startSec', '"money"') || localStorage.setItem('cfg', JSON.stringify({ url: 'https://script.google.com/x', token: 't' })));
  const p = await ctx.newPage(); p.on('pageerror', e => console.error('ERR', e.message));
  await p.route('https://script.google.com/**', rt => rt.fulfill({ contentType: 'application/json', body }));
  await p.goto('http://localhost:8781/'); await p.waitForFunction(() => /동기화됨/.test(document.querySelector('#syncPop').textContent + document.querySelector('#status').textContent));
  const swipe = (sel, x0, dx, steps = 10, gap = 25) => p.evaluate(async ([sel, x0, dx, steps, gap]) => {
    const r = document.querySelector(sel), y = r.getBoundingClientRect().top + 10;
    const t = xx => new Touch({ identifier: 1, target: r, clientX: xx, clientY: y });
    r.dispatchEvent(new TouchEvent('touchstart', { touches: [t(x0)], bubbles: true, cancelable: true }));
    let mid = null;
    for (let i = 1; i <= steps; i++) { r.dispatchEvent(new TouchEvent('touchmove', { touches: [t(x0 + dx * i / steps)], bubbles: true, cancelable: true }));
      if (i === steps / 2) { const m = document.querySelector('#menu'); mid = [document.documentElement.classList.contains('pushing'), document.documentElement.style.getPropertyValue('--p')]; } await new Promise(z => setTimeout(z, gap)); }
    r.dispatchEvent(new TouchEvent('touchend', { touches: [], changedTouches: [t(x0 + dx)], bubbles: true, cancelable: true }));
    await new Promise(z => setTimeout(z, 450));
    return { open: document.querySelector('#menu').open, mid };
  }, [sel, x0, dx, steps, gap]);
  const assert = require('assert');
  let r = await swipe('#budgets', 60, 240); console.log('home drag right', r); assert(r.open && r.mid[0] === true && +r.mid[1] > 0 && +r.mid[1] < 1, 'follows finger without transition');
  // 손을 뗀 뒤 펼침 애니메이션이 다시 재생되지 않음 (두 번 펼쳐지던 문제)
  assert.equal(await p.evaluate(() => getComputedStyle(document.querySelector('#menu')).animationName), 'none'); await p.waitForTimeout(450);
  assert.equal(await p.evaluate(() => Math.round(document.querySelector('#menu').getBoundingClientRect().left)), 0);
  // 클로드식: 뒤 본문은 하얗게 흐려지고(블러), 다 열리면 메뉴 그림자가 짧고 선명
  // 손가락으로 연 경우: 손을 뗀 뒤 남은 거리가 끝나면 살짝 블러
  await p.waitForTimeout(500);
  assert.match(await p.evaluate(() => getComputedStyle(document.querySelector('#menu'), '::backdrop').backdropFilter || getComputedStyle(document.querySelector('#menu'), '::backdrop').webkitBackdropFilter), /blur/);
  // 다 열리면 메뉴는 선명(투명도 1·블러 0), 본문은 메뉴 폭만큼 밀려나 있음
  assert.equal(await p.evaluate(() => getComputedStyle(document.querySelector('#menu')).opacity), '1');
  // 둥근 모서리(::after)가 본문 왼쪽 끝에 딱 붙어 있음
  assert.match(await p.evaluate(() => getComputedStyle(document.querySelector('#menu'), '::after').transform), /^(none|matrix\(1, 0, 0, 1, 0, 0\))$/);
  const pushed = () => p.evaluate(() => Math.round(document.querySelector('header').getBoundingClientRect().left));
  await p.waitForTimeout(400); const w = await p.evaluate(() => document.querySelector('#menu').offsetWidth);
  assert.ok(Math.abs((await pushed()) - w - 16) < 3, 'content pushed by menu width');
  await p.screenshot({ path: S + '/menu-open.png' });
  r = await swipe('#menu', 250, -200); console.log('drag left on menu', r); assert(!r.open);
  await p.waitForTimeout(400); assert.ok(Math.abs(await pushed() - 16) < 3, 'content back in place');
  r = await swipe('#budgets', 60, 60, 10, 80); console.log('short slow drag', r); assert(!r.open);
  r = await swipe('#budgets', 60, 80, 4, 10); console.log('short fast flick', r); assert(r.open);
  await p.evaluate(() => document.querySelector('#menu').close()); await p.waitForTimeout(300);
  await p.click('nav button[data-view=cal]'); await p.waitForTimeout(300);
  const m0 = await p.textContent('#monthLabel');
  r = await swipe('#calGrid', 60, 240); const m1 = await p.textContent('#monthLabel'); console.log('calendar drag', r.open, m0, '->', m1); assert(!r.open && m0 !== m1);
  // 중간 프레임 캡처
  await p.click('nav button[data-view=home]'); await p.waitForTimeout(300);
  await p.evaluate(() => { const r = document.querySelector('#budgets'), t = x => new Touch({ identifier: 1, target: r, clientX: x, clientY: 300 });
    r.dispatchEvent(new TouchEvent('touchstart', { touches: [t(20)], bubbles: true })); r.dispatchEvent(new TouchEvent('touchmove', { touches: [t(40)], bubbles: true, cancelable: true }));
    r.dispatchEvent(new TouchEvent('touchmove', { touches: [t(170)], bubbles: true, cancelable: true })); });
  await p.screenshot({ path: S + '/menu-mid.png' });
  console.log('MENU OK'); await b.close(); process.exit(0); });
