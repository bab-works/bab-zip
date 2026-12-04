// 화면을 껐다 켤 때: 잠깐이면 보던 화면 그대로 · 오래 지나면 시작 화면(오늘)에 시간대 인사 + 습관 한 줄
// 새 버전이 나왔을 때: 새 서비스 워커가 준비된 뒤 딱 한 번만 새로고침 (예전엔 여러 번 새로고침되며 버벅임)
require('./sheet-read'); // 시트 읽기 POST → 가짜 시트가 알아보는 GET
const { chromium, devices } = require('playwright'), fs = require('fs'), http = require('http'), path = require('path'), assert = require('assert');
const ROOT = path.join(__dirname, '..'), REAL = fs.readFileSync(path.join(ROOT, 'sw.js'), 'utf8').match(/gagyebu-v\d+/)[0];
let V = REAL; // 지금 배포돼 있다고 칠 버전 (app.js · sw.js 둘 다 이 버전으로 바꿔서 줌)
http.createServer((q, r) => {
  const u = q.url.split('?')[0], f = path.join(ROOT, u === '/' ? 'index.html' : u);
  fs.readFile(f, (e, b) => {
    if (e) { r.writeHead(404); return r.end(); }
    const js = f.endsWith('.js'), txt = js || f.endsWith('.html');
    r.writeHead(200, { 'Content-Type': js ? 'text/javascript' : f.endsWith('.png') ? 'image/png' : f.endsWith('.woff2') ? 'font/woff2' : f.endsWith('.svg') ? 'image/svg+xml' : f.endsWith('.webmanifest') ? 'application/manifest+json' : 'text/html', 'Cache-Control': 'no-store' });
    r.end(txt ? b.toString().replaceAll(REAL, V) : b);
  });
}).listen(8801, async () => {
  const b = await chromium.launch();
  const stamp = d => +d.replace(/-/g, ''), day = (iso, n) => { const d = new Date(iso + 'T12:00:00Z'); d.setUTCDate(d.getUTCDate() + n); return d.toISOString().slice(0, 10); };
  const habitsFor = today => [ // 운동: 어제까지 5일 연속, 오늘은 아직 · 절주: 어제부터 안 마심(체크 = 마신 날)
    { id: 'a'.repeat(24), name: '운동', icon: 'habit_exercising', color: '#7BC4FA', rule: 'RRULE:FREQ=DAILY', done: [1, 2, 3, 4, 5].map(n => stamp(day(today, -n))), total: 5, enc: '', start: day(today, -10) },
    { id: 'b'.repeat(24), name: '절주', icon: 'habit_quit_drinking', color: '#BF8AF5', rule: 'RRULE:FREQ=DAILY', done: [], total: 0, enc: '', start: day(today, -1) }];
  const page = async (ctx, today) => {
    const p = await ctx.newPage(); p.on('pageerror', e => { console.error('ERR', e.message); process.exit(1); });
    await p.route('https://script.google.com/**', rt => {
      const u = rt.request().url();
      rt.fulfill({ contentType: 'application/json', body: JSON.stringify(/what=me/.test(u) ? { ok: true, role: 'owner', name: '민지', people: ['민지'], friends: [] }
        : /what=habits/.test(u) ? { ok: true, habits: habitsFor(today) } : { ok: true, items: [], meta: { cats: [], budgets: {}, payments: [], rules: [], recurring: [] } }) });
    });
    return p;
  };
  const init = hs => { if (!localStorage.getItem('cfg')) { localStorage.setItem('startSec', '"home"'); if (hs) localStorage.setItem('habits', JSON.stringify(hs)); localStorage.setItem('cfg', JSON.stringify({ url: 'https://script.google.com/macros/s/x/exec', token: 'owner-pw' })); } };

  // 1) 시간대 인사 + 습관 한 줄
  const greet = async (when, hi, nudge) => {
    const ctx = await b.newContext({ ...devices['iPhone 13'], timezoneId: 'Asia/Seoul', reducedMotion: 'reduce', serviceWorkers: 'block' }); await ctx.addInitScript(init, habitsFor(when.slice(0, 10)));
    const p = await page(ctx, when.slice(0, 10)); await p.clock.setFixedTime(new Date(when + '+09:00'));
    await p.goto('http://localhost:8801/'); await p.waitForTimeout(900);
    await p.evaluate(() => renderDash());
    assert.equal(await p.textContent('#dashHi'), hi, when);
    assert.match(await p.textContent('#dashNudge'), nudge, when);
    await p.screenshot({ path: require('os').tmpdir() + `/greet-${when.slice(11, 13)}.png` });
    await ctx.close();
  };
  await greet('2026-12-02T12:30:00', '민지님 점심식사는 하셨어요?', /^운동 5일째 이어 가는 중 · 오늘 1개 남았어요$/);
  await greet('2026-12-05T08:10:00', '민지님 잘 잤어요? 좋은 아침이에요', /운동 5일째/);
  await greet('2026-12-03T19:40:00', '민지님 저녁은 맛있게 드셨어요?', /^운동 5일 연속이에요\. 오늘도 체크해서 이어 가요$/);
  await greet('2026-12-04T01:20:00', '민지님 늦은 시간에 오셨네요!', /운동/);
  // 습관 줄을 누르면 습관 화면으로
  { const td = new Date(Date.now() - new Date().getTimezoneOffset() * 6e4).toISOString().slice(0, 10), ctx = await b.newContext({ ...devices['iPhone 13'], reducedMotion: 'reduce', serviceWorkers: 'block' }); await ctx.addInitScript(init, habitsFor(td));
    await ctx.addInitScript(() => { if (sessionStorage.getItem('stale')) { sessionStorage.removeItem('stale'); localStorage.setItem('resume', JSON.stringify({ sec: 'book', list: 'book', y: 0, at: Date.now() - 20 * 60e3 })); } });
    const p = await page(ctx, td); await p.goto('http://localhost:8801/'); await p.waitForTimeout(900);
    await p.click('#dashNudge'); await p.waitForTimeout(300); assert.equal(await p.textContent('#appTitle'), '습관');

    // 2) 잠깐 껐다 켰는데 앱이 새로 열림 → 보던 화면 그대로 / 15분 넘게 지나면 시작 화면
    await p.evaluate(() => setSection('book'));
    await p.evaluate(() => { Object.defineProperty(document, 'hidden', { value: true, configurable: true }); document.dispatchEvent(new Event('visibilitychange')); });
    assert.equal((await p.evaluate(() => JSON.parse(localStorage.getItem('resume')))).sec, 'book', 'saved where I was when the screen went off');
    await p.reload(); await p.waitForTimeout(700);
    assert.equal(await p.textContent('#appTitle'), await p.evaluate(() => SECTIONS.book.title), 'came back to the same screen');
    await p.evaluate(() => sessionStorage.setItem('stale', '1')); // 다음에 열릴 때 「20분 전에 껐음」으로 (앱보다 먼저 도는 스크립트가 바꿔 둠)
    await p.reload(); await p.waitForTimeout(700);
    assert.equal(await p.textContent('#appTitle'), '오늘', 'after a long time it opens on the start screen');
    await ctx.close(); }

  // 3) 새 버전: 화면에 돌아오면 새 서비스 워커를 받은 뒤 한 번만 새로고침하고, 보던 화면 그대로
  { const ctx = await b.newContext({ ...devices['iPhone 13'], reducedMotion: 'reduce' }); await ctx.addInitScript(init);
    const p = await page(ctx, '2026-12-04');
    await p.goto('http://localhost:8801/'); await p.evaluate(() => navigator.serviceWorker.ready); await p.waitForTimeout(500);
    await p.reload(); await p.waitForFunction(() => !!navigator.serviceWorker.controller); await p.waitForTimeout(800);
    await p.evaluate(() => setSection('book'));
    let navs = 0; p.on('framenavigated', f => { if (f === p.mainFrame()) navs++; });
    V = 'gagyebu-v999';
    await p.evaluate(() => document.dispatchEvent(new Event('visibilitychange'))); // 화면에 돌아옴
    await p.waitForFunction(() => typeof APP_VERSION !== 'undefined' && APP_VERSION === 'gagyebu-v999', null, { timeout: 15000 });
    await p.waitForTimeout(3000); // 더 새로고침되지 않는지 지켜봄
    assert.equal(navs, 1, `reloaded exactly once (${navs})`);
    assert.equal(await p.evaluate(() => SECTIONS[sec].title), await p.evaluate(() => SECTIONS.book.title), 'still on the same screen after the update');
    await ctx.close(); }
  console.log('RESUME OK'); process.exit(0);
});
