// 일기 (주인만): 기분 + 글, 1초 뒤 자동 저장(친구 서버에 바로), 지난 일기 목록, 날짜 넘기기, 「오늘」 카드 / 친구 메뉴엔 없음
require('./sheet-read'); // 시트 읽기 POST → 가짜 시트가 알아보는 GET
// + 서드파티 키보드: 한글 조합 중 Enter는 검색 칸을 닫지 않음. 글은 전부 가짜
const { chromium, devices } = require('playwright'), fs = require('fs'), http = require('http'), path = require('path'), assert = require('assert');
const pad = n => String(n).padStart(2, '0'), d = new Date(), TODAY = `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
const y = new Date(d.getFullYear(), d.getMonth(), d.getDate() - 1), YDAY = `${y.getFullYear()}-${pad(y.getMonth() + 1)}-${pad(y.getDate())}`;
http.createServer((q, r) => { const f = path.join(__dirname, '..', q.url.split('?')[0] === '/' ? 'index.html' : q.url.split('?')[0]); fs.readFile(f, (e, b) => { r.writeHead(e ? 404 : 200, { 'Content-Type': f.endsWith('.js') ? 'text/javascript' : f.endsWith('.png') ? 'image/png' : 'text/html' }); r.end(b); }); }).listen(8794, async () => {
  const b = await chromium.launch();
  const W = 'https://bab-zip-friends.tjdghks1119.workers.dev/';
  const page = async role => {
    const ctx = await b.newContext({ ...devices['iPhone 13'], serviceWorkers: 'block' }), p = await ctx.newPage(), saves = [], sheet = [];
    p.on('pageerror', e => { console.error('ERR', e.message); process.exit(1); });
    await ctx.addInitScript(([role, W]) => {
      const tok = role === 'owner' ? 'so.test' : 'sf.test';
      localStorage.setItem('cfg', JSON.stringify({ url: 'https://script.google.com/macros/s/AKfycbzZWDgLW1AFlZbCGTgzWH0uZAs660hNJOh4YHzyqXFu4kZtyzUP_VWOBzj0T5PDBtxM/exec', token: tok }));
      localStorage.setItem('me', JSON.stringify({ token: tok, role, name: role === 'owner' ? '서현' : '민지', workerUrl: W }));
      localStorage.setItem('startSec', '"home"');
    }, [role, W]);
    await p.route('https://script.google.com/**', rt => { const q = rt.request(); if (q.method() === 'POST') sheet.push(JSON.parse(q.postData()));
      rt.fulfill({ contentType: 'application/json', body: JSON.stringify(/what=me/.test(q.url()) ? { ok: true, role, name: role === 'owner' ? '서현' : '민지', workerUrl: W } : { ok: true, items: [], meta: { cats: [], budgets: {}, payments: [], rules: [], recurring: [] }, lists: {}, habits: [] }) }); });
    await p.route(W + '**', rt => {
      const o = JSON.parse(rt.request().postData());
      if (o.action === 'diarySave') saves.push(o);
      const body = o.what === 'diary' ? { ok: true, entries: [{ date: YDAY, mood: '😐', text: '어제의 가짜 일기\n둘째 줄', updated: 1 }] } : o.what === 'me' ? { ok: true, role, name: '서현' } : { ok: true, wrote: true, lists: {}, habits: [] };
      rt.fulfill({ contentType: 'application/json', body: JSON.stringify(body), headers: { 'Access-Control-Allow-Origin': '*' } });
    });
    await p.goto('http://localhost:8794/'); await p.waitForTimeout(800);
    return { p, saves, sheet };
  };
  // 주인: 「오늘」에 일기 카드 → 누르면 일기 화면
  const { p, saves, sheet } = await page('owner');
  // 「오늘」: 아직 안 썼으면 일기 카드 없이 「오늘 기분」 타일이 안내 → 누르면 일기 화면
  await p.waitForSelector('#dashTiles [data-go=diary]'); assert.ok(await p.isHidden('#dashDiary'));
  assert.match(await p.textContent('#dashTiles [data-go=diary]'), /오늘 기분[\s\S]*눌러서 일기 쓰기/);
  assert.match(await p.textContent('#dashTiles'), /오늘 습관[\s\S]*오늘 기분[\s\S]*오늘 쓴 돈[\s\S]*월 기록/);
  await p.click('#dashTiles [data-go=diary]'); await p.waitForSelector('#v-diary:not([hidden])');
  assert.equal(await p.textContent('#appTitle'), '일기'); assert.match(await p.textContent('#dDate'), /오늘/);
  // 달력: 이번 달, 오늘 칸 선택, 미래는 못 누름, 어제 칸엔 그날 기분 색 점 (어제가 지난달이면 넘겨서)
  const sameMonth = YDAY.slice(0, 7) === TODAY.slice(0, 7), toYday = async () => { if (!sameMonth) await p.click('#dPrev'); };
  assert.equal(await p.getAttribute(`#dGrid [data-day="${TODAY}"]`, 'aria-pressed'), 'true'); assert.ok(await p.isDisabled('#dNext'), 'no future months');
  await toYday(); await p.waitForSelector(`#dGrid [data-day="${YDAY}"] .hdots i.on`);
  assert.match(await p.textContent('#dList'), /어제의 가짜 일기\s*둘째 줄/, 'monthly collection shows whole entries');
  assert.match(await p.textContent('#dMonthTitle'), /월 일기 모아보기 · 1편/);
  if (!sameMonth) await p.click('#dNext');
  assert.equal(await p.locator('#dMood button').count(), 5);
  // 기분 → 바로 저장, 글 → 1초 뒤 한 번만 저장 (친구 서버에 바로, 시트는 안 거침)
  await p.click('#dMood [data-mood="🙂"]'); await p.waitForTimeout(400);
  assert.deepEqual(saves.at(-1), { action: 'diarySave', date: TODAY, mood: '🙂', text: '', token: 'so.test' });
  await p.fill('#dText', '오늘의 가짜 일기\n잘 잤다'); await p.type('#dText', '!'); await p.waitForTimeout(1600);
  assert.deepEqual(saves.slice(1).map(s => s.text), ['오늘의 가짜 일기\n잘 잤다!'], 'typing saves once after a pause');
  assert.equal(saves.at(-1).mood, '🙂'); assert.match(await p.textContent('#dState'), /저장됨/);
  assert.ok(!sheet.some(o => o.action === 'diarySave'), 'diary never goes through the Sheet when the server is reachable');
  if (sameMonth) assert.match(await p.textContent('#dList'), /오늘의 가짜 일기[\s\S]*어제의 가짜 일기/, 'newest first');
  assert.equal(await p.locator(`#dGrid [data-day="${TODAY}"] .hdots i`).count(), 1, 'today now has a dot');
  // 같은 기분을 다시 누르면 지움 / 지난 일기 누르면 그날로
  await p.click('#dMood [data-mood="🙂"]'); await p.waitForTimeout(300); assert.equal(saves.at(-1).mood, '');
  await toYday(); await p.click(`#dGrid [data-day="${YDAY}"]`); await p.waitForTimeout(200);
  assert.match(await p.textContent('#dDate'), /어제/); assert.equal(await p.inputValue('#dText'), '어제의 가짜 일기\n둘째 줄');
  assert.equal(await p.getAttribute('#dMood [data-mood="😐"]', 'aria-pressed'), 'true');
  if (!sameMonth) await p.click('#dNext');
  await p.click(`#dList [data-day="${TODAY}"]`); assert.match(await p.textContent('#dDate'), /오늘/, 'tapping an entry in the collection opens it');
  // 「오늘」 카드에 오늘 일기 첫 줄
  await p.evaluate(() => setSection('home')); await p.waitForTimeout(200);
  assert.match(await p.textContent('#dashDiary'), /오늘의 가짜 일기/);
  assert.match(await p.textContent('#dashTiles [data-go=diary]'), /—[\s\S]*기분도 골라 봐요/);
  // 서드파티 키보드: 한글 조합 중 Enter는 검색 칸을 닫지 않고, 조합이 끝난 Enter는 닫음
  await p.evaluate(() => setSection('book')); await p.waitForTimeout(200);
  for (const id of ['lq', 'q', 'findQ']) {
    const blurs = await p.evaluate(id => { const q = document.getElementById(id); let n = 0; q.blur = () => { n++; };
      q.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', isComposing: true, bubbles: true }));
      q.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', keyCode: 229, bubbles: true }));
      const during = n; q.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', bubbles: true })); return [during, n]; }, id);
    assert.deepEqual(blurs, [0, 1], id + ': Enter while composing keeps the field, a plain Enter closes it');
  }
  // 친구: 메뉴에도 「오늘」에도 없고, 주소로 열어도 「오늘」로
  const f = await page('friend');
  assert.ok(await f.p.isHidden('#dashDiary')); assert.equal(await f.p.locator('#dashTiles [data-go=diary], #dashTiles [data-go=money]').count(), 0, 'friends see no diary or money tiles');
  await f.p.evaluate(() => setSection('diary')); await f.p.waitForTimeout(200);
  assert.equal(await f.p.textContent('#appTitle'), '오늘'); assert.ok(await f.p.isHidden('#v-diary'));
  assert.equal(await f.p.evaluate(() => menuOrder().includes('diary')), false);
  assert.equal(f.saves.length, 0);
  console.log('DIARY OK'); await b.close(); process.exit(0);
});
