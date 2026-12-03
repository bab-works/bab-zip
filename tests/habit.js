const { chromium, devices } = require('playwright'), fs = require('fs'), http = require('http'), path = require('path'), assert = require('assert');
require('./sheet-read'); // 시트 읽기 POST → 가짜 시트가 알아보는 GET
const ROOT = require('path').join(__dirname, '..'), S = process.argv[2] || require('os').tmpdir(), body = JSON.stringify({ ok: true, items: [], meta: { cats: [], budgets: {}, payments: [], rules: [], recurring: [] } }); // 시트 응답은 빈 가짜 데이터, S = 스크린샷 폴더
http.createServer((q, r) => { const f = path.join(ROOT, q.url.split('?')[0] === '/' ? 'index.html' : q.url.split('?')[0]); fs.readFile(f, (e, b) => { r.writeHead(e ? 404 : 200, { 'Content-Type': f.endsWith('.woff2') ? 'font/woff2' : f.endsWith('.js') ? 'text/javascript' : 'text/html' }); r.end(b); }); }).listen(8783, async () => {
  const b = await chromium.launch(), ctx = await b.newContext({ ...devices['iPhone 15 Pro'], reducedMotion: 'reduce' });
  await ctx.addInitScript(() => void localStorage.setItem('startSec', '"money"') || localStorage.setItem('cfg', JSON.stringify({ url: 'https://script.google.com/macros/s/x/exec', token: 't' })));
  const p = await ctx.newPage(); p.on('pageerror', e => console.error('ERR', e.message));
  const t = new Date(Date.now() - new Date().getTimezoneOffset() * 6e4), st = k => +new Date(t - k * 864e5).toISOString().slice(0, 10).replace(/-/g, '');
  const H = (id, name, icon, color, rule, done, total, enc = '') => ({ id: id.repeat(24), name, icon, color, rule, done, total, enc });
  const iso = k => new Date(t - k * 864e5).toISOString().slice(0, 10);
  const habits = [{ ...H('a', '절주(술 마신날 체크)', 'habit_quit_drinking', '#F18BEC', 'RRULE:FREQ=DAILY', [st(1), st(2), st(3)], 167, '피부 건강을 위한 모닝 루틴'), start: iso(10) }, // 틱틱에서 10일 전에 만든 습관
    H('b', '운동', 'habit_exercising', '#BF8AF5', 'RRULE:FREQ=DAILY', [st(0), st(1)], 193, '하루 한 장'),
    H('c', '책 읽기', 'habit_reading', '#7BC4FA', 'RRULE:FREQ=DAILY', [], 7), H('d', '레티놀 크림', 'habit_skincare', '#FF9BAC', 'RRULE:FREQ=WEEKLY;BYDAY=XX', [], 7)];
  const posts = [];
  await p.route('https://script.google.com/**', rt => {
    const q = rt.request();
    if (q.method() === 'POST') { (x => x.action !== 'session' && posts.push(x))(JSON.parse(q.postData())); return rt.fulfill({ contentType: 'application/json', body: '{"ok":true}' }); }
    rt.fulfill({ contentType: 'application/json', body: /what=habits/.test(q.url()) ? JSON.stringify({ ok: true, habits }) : body });
  });
  await p.goto('http://localhost:8783/'); await p.waitForTimeout(800);
  await p.click('#menuBtn'); await p.click('#menuList [data-sec=habit]'); await p.waitForSelector('#hList .hcheck');
  assert.equal(await p.locator('#hList li').count(), 2, 'only 절주·운동'); assert.equal(await p.textContent('#hRest'), '');
  // 절주는 체크 = 마신 날: 오늘 안 마셨으니 달성, 어제 마셔서 연속은 오늘 하루
  assert.equal(await p.textContent('#hInfo'), '오늘 2/2 달성 · 절주는 마신 날만 체크');
  assert(/🔥 1일 연속 안 마심 · 마신 날 167일/.test(await p.textContent('#hList li:nth-child(1)')), 'not drinking counts');
  assert(/🔥 2일 연속/.test(await p.textContent('#hList li:nth-child(2)')));
  await p.screenshot({ path: S + '/habit.png' });
  await p.click('#hList li:nth-child(1) .hcheck'); await p.waitForTimeout(300);
  assert.deepEqual(posts.at(-1), { action: 'habitCheck', habitId: 'a'.repeat(24), stamp: st(0), done: true, token: 't' });
  assert.equal(await p.textContent('#hInfo'), '오늘 1/2 달성 · 절주는 마신 날만 체크', 'checking 절주 (drank) lowers the rate');
  assert(!/연속/.test(await p.textContent('#hList li:nth-child(1)')) && /마신 날 168일/.test(await p.textContent('#hList li:nth-child(1)')));
  const yd = new Date(t - 864e5).toISOString().slice(0, 10);
  const h0 = await p.evaluate(() => document.querySelector('#hClip').offsetHeight);
  assert(h0 < 80, 'folded to one week: ' + h0);
  assert.equal(await p.locator('#hGrid button.today .hdots i.on').count(), 1, 'only the achieved one is colored (drank today)');
  assert.equal(await p.locator(`#hGrid [data-d="${iso(3)}"] .hdots i`).count(), 1, '운동 had no record before its first check → not counted that day');
  assert.equal(await p.getAttribute('#hGrid button.today .hdots i:first-child', 'style'), '--c:#F18BEC');
  // 화면 읽기: 칸마다 그 날짜의 달로 읽힘 (최근 7일이 지난달에 걸쳐도 이번 달로 읽히지 않게)
  assert.ok(await p.$$eval('#hGrid button[data-d]', bs => bs.length && bs.every(b => b.getAttribute('aria-label').startsWith(+b.dataset.d.slice(5, 7) + '월 ' + +b.dataset.d.slice(8) + '일'))), 'aria-label month follows each cell');
  await p.click('#hGrab'); await p.waitForTimeout(400);
  const h1 = await p.evaluate(() => document.querySelector('#hClip').offsetHeight); assert(h1 > 200, 'expanded month: ' + h1);
  await p.screenshot({ path: S + '/habit-month.png' });
  await p.click('#hPrev'); assert(/년/.test(await p.textContent('#hMonth'))); await p.click('#hNext');
  assert.equal(await p.isDisabled('#hNext'), true);
  if (yd.slice(0, 7) !== iso(0).slice(0, 7)) await p.click('#hPrev'); // 1일이면 어제는 지난달 달력에
  await p.click(`#hGrid [data-d="${yd}"]`); // 어제
  assert.equal(await p.textContent('#hInfo'), '11월 15일 1/2 달성 · 절주는 마신 날만 체크'.replace(/\d+월 \d+일/, `${+yd.slice(5, 7)}월 ${+yd.slice(8)}일`));
  await p.click('#hList li:nth-child(2) .hcheck'); await p.waitForTimeout(300);
  assert.deepEqual(posts.at(-1).done, false); assert.equal(posts.at(-1).stamp, st(1));
  await p.evaluate(() => doReload()); await p.waitForTimeout(500);
  // 줄을 누르면 1년 잔디: 53주 전 일요일 ~ 오늘, 체크한 날은 진한 칸
  const n0 = posts.length; await p.click('#hList li:nth-child(1) div'); await p.waitForSelector('#hDetail[open]');
  assert.equal(posts.length, n0, 'opening detail does not check');
  const cells = await p.locator('#hdGrid i').count(); assert(cells >= 365 && cells <= 371, String(cells));
  assert(await p.locator('#hdGrid i.on').count() >= 1); assert.match(await p.textContent('#hdStats'), /최장 연속/);
  // 시작 전 날짜는 비워 두고(집계 안 함), 몇 월인지와 며칠째인지가 보임, 칸을 누르면 그날
  assert.equal(await p.locator('#hdGrid i:not(.pre)').count(), 11, 'only the 11 days since the habit was made count');
  assert.match(await p.textContent('#hdSince'), new RegExp(`${+iso(10).slice(5, 7)}월 ${+iso(10).slice(8)}일 시작 · 오늘 11일째`));
  assert.ok((await p.textContent('#hdMonths')).match(/월/g).length >= 12, 'month labels across the year');
  await p.waitForTimeout(100); assert.ok(await p.$eval('.heat-wrap', w => w.scrollLeft > 0 && w.scrollLeft + w.clientWidth >= w.scrollWidth - 2), 'opens on this week');
  await p.click('#hdGrid i:last-child'); assert.match(await p.textContent('#toast'), new RegExp(`${+iso(0).slice(5, 7)}월 ${+iso(0).slice(8)}일`));
  await p.click('#hdClose'); await p.waitForTimeout(300);
  assert.equal(await p.locator('#fab').isHidden(), true); assert.equal(await p.locator('nav:not(#lNav):not(#frNav)').isHidden(), true);
  await p.click('#menuBtn'); await p.click('#menuList [data-sec=money]'); await p.waitForTimeout(300);
  assert.equal(await p.locator('#v-habit').isHidden(), true); assert.equal(await p.locator('#v-home').isVisible(), true);
  await p.click('#menuBtn'); await p.click('#menuList [data-sec=book]'); await p.waitForTimeout(300);
  assert.equal(await p.locator('#v-habit').isHidden(), true); assert.equal(await p.locator('#v-lists').isVisible(), true);
  console.log('HABIT APP OK'); await b.close(); process.exit(0); });
