// 분류: 영화(영화/시리즈 + 장르, TMDB 검색 결과에서 같이 채움) · 방탈출 장르 · 보드게임 전략/파티/머더미스터리
require('./sheet-read'); // 시트 읽기 POST → 가짜 시트가 알아보는 GET
// 목록 위 분류 칩으로 골라 보기 (있는 분류만, 다시 누르면 전체). 기록은 전부 가짜
const { chromium, devices } = require('playwright'), fs = require('fs'), http = require('http'), path = require('path'), assert = require('assert');
http.createServer((q, r) => { const f = path.join(__dirname, '..', q.url.split('?')[0] === '/' ? 'index.html' : q.url.split('?')[0]); fs.readFile(f, (e, b) => { r.writeHead(e ? 404 : 200, { 'Content-Type': f.endsWith('.js') ? 'text/javascript' : f.endsWith('.png') ? 'image/png' : 'text/html' }); r.end(b); }); }).listen(8796, async () => {
  const b = await chromium.launch(), W = 'https://bab-zip-friends.tjdghks1119.workers.dev/';
  const ctx = await b.newContext({ ...devices['iPhone 13'], serviceWorkers: 'block' }), p = await ctx.newPage();
  p.on('pageerror', e => { console.error('ERR', e.message); process.exit(1); });
  await ctx.addInitScript(W => { localStorage.setItem('cfg', JSON.stringify({ url: 'https://script.google.com/macros/s/AKfycbzZWDgLW1AFlZbCGTgzWH0uZAs660hNJOh4YHzyqXFu4kZtyzUP_VWOBzj0T5PDBtxM/exec', token: 'so.t' }));
    localStorage.setItem('me', JSON.stringify({ token: 'so.t', role: 'owner', name: '서현', workerUrl: W })); localStorage.setItem('startSec', '"home"'); }, W);
  const lists = {
    movie: [{ id: 'm1', title: '가짜 영화', mtype: '영화', genre: '공포', date: '2026-11-01' }, { id: 'm2', title: '가짜 시리즈', mtype: '시리즈', genre: '드라마', date: '2026-11-02' }, { id: 'm3', title: '예전 기록', date: '2026-10-01' }],
    escape: [{ id: 'e1', theme: '가짜 테마', genre: '추리', date: '2026-11-03' }], board: [{ id: 'b1', name: '가짜 보드게임', kind: '보드게임', genre: '파티', date: '2026-11-04' }],
  };
  const sheetGets = [];
  await p.route('https://script.google.com/**', rt => { const u = rt.request().url(); sheetGets.push(u);
    rt.fulfill({ contentType: 'application/json', body: JSON.stringify(/what=mystery/.test(u) ? { ok: true, mysteries: [{ name: '가짜 저택 살인사건', maker: '샘플 제작소', players: '4인', time: '180분', image: '', url: 'https://mummyrok.vercel.app/mysteries/x' }] }
      : /what=board/.test(u) ? { ok: true, games: [{ name: '가짜 보드게임 2', image: '', price: 30000 }] }
      : { ok: true, role: 'owner', name: '서현', workerUrl: W, lists, items: [], meta: { cats: [], budgets: {}, payments: [], rules: [], recurring: [] }, habits: [] }) }); });
  await p.route(W + '**', rt => { const o = JSON.parse(rt.request().postData());
    rt.fulfill({ contentType: 'application/json', headers: { 'Access-Control-Allow-Origin': '*' }, body: JSON.stringify(o.what === 'movie' ? { ok: true, movies: [{ title: '검색된 가짜 시리즈', type: '시리즈', year: '2024', genre: 'SF', image: '' }] } : { ok: true, entries: [] }) }); });
  await p.goto('http://localhost:8796/'); await p.waitForTimeout(800);
  // 영화: 위쪽 분류 단추는 늘 전부 (영화·시리즈 먼저, 그다음 장르) + 개수, 기록 없는 건 흐리게. 고르면 그것만, 다시 누르면 전체
  await p.evaluate(() => { setSection('movie'); localStorage.setItem('movieView', '"list"'); }); await p.evaluate(() => { lists = JSON.parse(JSON.stringify(window.__l || lists)); renderLists(); });
  await p.evaluate(() => refreshLists()); await p.waitForTimeout(500);
  await p.evaluate(() => { document.querySelector('#lViews [data-v=list]')?.click(); }); await p.waitForTimeout(200);
  const chips = await p.$$eval('#lGenre button', bs => bs.map(b => b.textContent.replace(/\s+/g, ' ').trim()));
  assert.deepEqual(chips.slice(0, 5), ['전체 3', '영화 1', '시리즈 1', '액션 0', '모험 0'], 'types first, then every genre in a fixed order');
  assert.ok(chips.includes('공포 1') && chips.includes('드라마 1') && chips.includes('SF 0')); assert.equal(chips.length, 1 + 2 + 20);
  assert.equal(await p.getAttribute('#lGenre [data-genre="액션"]', 'class'), 'small none', 'empty genres are dimmed');
  assert.equal(await p.locator('#lList li[data-id]').count(), 3);
  await p.click('#lGenre [data-genre="시리즈"]'); assert.deepEqual(await p.$$eval('#lList li[data-id]', ls => ls.map(l => l.dataset.id)), ['m2']);
  assert.match(await p.textContent('#lList'), /시리즈 · 드라마/);
  await p.click('#lGenre [data-genre="시리즈"]'); assert.equal(await p.locator('#lList li[data-id]').count(), 3, 'tap again → all');
  await p.click('#lGenre [data-genre="공포"]'); assert.deepEqual(await p.$$eval('#lList li[data-id]', ls => ls.map(l => l.dataset.id)), ['m1']);
  await p.click('#lGenre [data-genre="액션"]'); assert.match(await p.textContent('#lList'), /「액션」 기록이 아직 없어요/);
  // 위시리스트로 바꾸면 고른 분류는 초기화 (위시리스트에도 같은 단추)
  await p.click('#lNav [data-list=movieWant]'); assert.ok(await p.isVisible('#lGenre')); assert.equal(await p.getAttribute('#lGenre [data-genre=""]', 'aria-pressed'), 'true');
  // TMDB 검색에서 고르면 구분·장르가 채워진 입력 창
  await p.click('#lNav [data-list=movie]'); await p.evaluate(() => openFind()); await p.fill('#findQ', '가짜'); await p.waitForSelector('#findList [data-to=movie]');
  assert.match(await p.textContent('#findList'), /2024 · 시리즈 · SF/);
  await p.click('#findList [data-to=movie]'); await p.waitForSelector('#lForm');
  assert.equal(await p.$eval('#lForm [name=mtype]:checked', i => i.value), '시리즈', '구분 is a segmented choice'); assert.equal(await p.inputValue('#lForm [name=genre]'), 'SF');
  await p.evaluate(() => document.querySelector('dialog[open]')?.close());
  // 방탈출 장르 · 보드게임 분류: 입력 창의 선택지
  await p.evaluate(() => { setSection('escape'); openItem(); }); await p.waitForSelector('#lForm [name=genre]');
  assert.deepEqual(await p.$$eval('#lForm [name=genre] option', o => o.map(x => x.value).filter(Boolean)), ['공포', '스릴러', '추리', '감성', '코믹', '판타지·SF', '어드벤처', '드라마', '기타']);
  await p.evaluate(() => document.querySelector('dialog[open]')?.close());
  await p.evaluate(() => { setSection('board'); openItem(); }); await p.waitForSelector('#lForm [name=genre]');
  assert.deepEqual(await p.$$eval('#lForm [name=genre]', o => o.map(x => x.value).filter(Boolean)), ['전략', '파티', '머더미스터리'], 'board kinds as a segmented choice');
  await p.evaluate(() => document.querySelector('dialog[open]')?.close());
  // 보드게임 검색: 위에서 「머더미스터리」를 고르면 머미록에서 찾고, 고르면 분류가 머더미스터리로
  await p.waitForFunction(() => !document.querySelector('dialog[open]')); // 앞 입력 창이 다 닫힌 뒤
  await p.evaluate(() => openFind()); assert.ok(await p.isVisible('#findKinds'));
  await p.fill('#findQ', '가짜'); await p.waitForSelector('#findList [data-to=board]'); assert.match(await p.textContent('#findList'), /가짜 보드게임 2/);
  await p.click('#findKinds [data-fk=mystery]'); await p.waitForFunction(() => /가짜 저택 살인사건/.test(document.querySelector('#findList').textContent));
  assert.match(await p.textContent('#findList'), /샘플 제작소 · 4인 · 180분/); assert.ok(await p.isVisible('#mysteryCredit'));
  assert.ok(sheetGets.some(u => /what=mystery&q=%EA%B0%80%EC%A7%9C/.test(u)), 'same query searched again as a mystery');
  await p.click('#findList [data-to=board]'); await p.waitForSelector('#lForm');
  assert.equal(await p.inputValue('#lForm [name=name]'), '가짜 저택 살인사건'); assert.equal(await p.$eval('#lForm [name=genre]:checked', i => i.value), '머더미스터리');
  console.log('CATEGORIES OK'); await b.close(); process.exit(0);
});
