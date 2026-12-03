// 독서 보기 3가지: 커버플로우(기본) · 카드 3열 · 목록, 가운데 책 평가 저장
require('./sheet-read'); // 시트 읽기 POST → 가짜 시트가 알아보는 GET
const { chromium, devices } = require('playwright'), fs = require('fs'), http = require('http'), path = require('path'), assert = require('assert');
const ROOT = path.join(__dirname, '..'), S = process.argv[2] || require('os').tmpdir(), COVERS = process.env.COVERS === '1'; // COVERS=1 이면 실제 표지 주소로 스크린샷
const IMG = ['https://image.aladin.co.kr/product/26249/89/cover500/k862738481_1.jpg', 'https://image.aladin.co.kr/product/36943/15/cover500/k382030510_1.jpg',
  'https://image.aladin.co.kr/product/36489/68/cover500/k852039119_1.jpg', 'https://image.aladin.co.kr/product/39802/11/cover500/s832131283_1.jpg',
  'https://image.aladin.co.kr/product/10222/18/cover500/k202536889_1.jpg', 'https://image.aladin.co.kr/product/37895/44/cover500/k532033629_1.jpg',
  'https://image.aladin.co.kr/product/34283/72/cover500/k752932072_1.jpg', 'https://image.aladin.co.kr/product/7492/9/cover500/8956609950_2.jpg'];
const books = ['종의 기원', '추리소설가의 살인사건', '더럽혀진 성지순례에 대하여', '새는 날아가면서 뒤돌아보지 않는다', '투명한 나선', '살인편지', '다정한 사람이 이긴다', '페스트']
  .map((title, k) => ({ id: 'b' + k, title, author: '저자' + k, year: '2026년', month: '11월', status: k === 7 ? '읽는중' : '완독', stars: k === 6 ? '🙂' : '', image: COVERS ? IMG[7 - k] : (k === 3 ? 'http://localhost:1/broken.jpg' : '') }));
const empty = JSON.stringify({ ok: true, items: [], meta: { cats: [], budgets: {}, payments: [], rules: [], recurring: [] } });
http.createServer((q, r) => { const f = path.join(ROOT, q.url.split('?')[0] === '/' ? 'index.html' : q.url.split('?')[0]); fs.readFile(f, (e, b) => { r.writeHead(e ? 404 : 200, { 'Content-Type': f.endsWith('.woff2') ? 'font/woff2' : f.endsWith('.js') ? 'text/javascript' : 'text/html' }); r.end(b); }); }).listen(8791, async () => {
  const b = await chromium.launch(), ctx = await b.newContext({ ...devices['iPhone 15 Pro'] });
  await ctx.addInitScript(() => { void localStorage.setItem('startSec', '"last"') || localStorage.setItem('cfg', JSON.stringify({ url: 'https://script.google.com/macros/s/x/exec', token: 't' })); localStorage.setItem('sec', '"book"'); });
  const p = await ctx.newPage(); p.on('pageerror', e => { console.error('ERR', e.message); process.exit(1); });
  const posts = []; let movieCalls=0;
  await p.route('https://script.google.com/**', rt => {
    const q = rt.request();
    if (/what=movie&/.test(q.url())) {
      movieCalls++; return rt.fulfill({json:{ok:true,source:'tmdb',movies:[{title:'가상 작품',type:'시리즈',year:'2020',image:''}]}});
    }
    if (q.method() === 'POST') { (x => x.action !== 'session' && posts.push(x))(JSON.parse(q.postData())); return rt.fulfill({ contentType: 'application/json', body: '{"ok":true}' }); }
    rt.fulfill({ contentType: 'application/json', body: /what=escape&/.test(q.url()) ? JSON.stringify({ ok: true, themes: [{ theme: '오시리스', shop: '서울이스케이프룸 홍대점', genre: '공포', image: 'https://image.roomsescape.org/theme/83.jpg', url: '' }] }) : /what=book&/.test(q.url()) ? JSON.stringify({ ok: true, books: [{ title: '페스트', author: '알베르 카뮈', image: 'https://image.aladin.co.kr/x/cover500/p.jpg' }] }) : /what=lists/.test(q.url()) ? JSON.stringify({ ok: true, lists: { book: books, buy: [], wish: [] } }) : empty });
  });
  await p.goto('http://localhost:8791/'); await p.waitForSelector('#lFlow .fc'); await p.waitForTimeout(COVERS ? 2500 : 600);
  // 기본은 커버플로우, 가장 최근(시트 맨 아래) 책이 가운데
  assert.equal(await p.getAttribute('#lViews [data-v=flow]', 'aria-pressed'), 'true');
  assert.equal(await p.isVisible('#lListCard'), false);
  assert.equal(await p.textContent('#fTitle'), '페스트');
  assert.equal(await p.isVisible('#lNav'), true); assert.equal(await p.locator('#lNav button[data-list]').count(), 3); assert.equal(await p.locator('#lNav [data-search]').count(), 1); assert.equal(await p.isVisible('#lTabs'), false);
  assert.equal(await p.getAttribute('#lNav [data-list=book]', 'aria-current'), 'page');
  assert.equal(await p.isVisible('#fab'), true, 'same floating + as money'); assert.equal(await p.locator('#lNav [data-find]').count(), 0);
  // ＋ → 「책 검색해서 추가」「직접 입력」 → 책 검색 → 결과에서 바로 위시리스트·읽는 중에 추가
  await p.click('#fab'); await p.waitForSelector('#addMenu:not([hidden])');
  assert.deepEqual(await p.$$eval('#addMenu [data-add]', b => b.map(x => x.dataset.add)), ['find', 'manual']);
  const n0 = posts.length; await p.click('#addMenu [data-add=find]'); await p.waitForSelector('#bookFind[open]');
  await p.fill('#findQ', '페스트'); await p.waitForSelector('#findList [data-to=buy]');
  await p.click('#findList [data-to=buy]'); await p.waitForTimeout(400);
  const add = posts.slice(n0).find(x => x.action === 'listSave');
  assert.deepEqual([add.list, add.item.title, add.item.author, add.item.done, add.item.image], ['buy', '페스트', '알베르 카뮈', false, 'https://image.aladin.co.kr/x/cover500/p.jpg']);
  assert.equal(await p.isDisabled('#findList [data-to=buy]'), true);
  await p.click('#findManual'); await p.waitForSelector('#lItem[open]'); assert.equal(await p.inputValue('#lForm [name=title]'), '');
  await p.fill('#lForm [name=title]', '페스'); await p.click('#bookHits [data-hit="0"]');
  assert.equal(await p.inputValue('#lForm [name=author]'), '알베르 카뮈'); assert.equal(await p.inputValue('#lForm [name=image]'), 'https://image.aladin.co.kr/x/cover500/p.jpg');
  assert.equal(await p.inputValue('#lForm [name=title]'), '페스트'); assert.equal(await p.locator('#bookHits button').count(), 0); await p.click('#lCancel'); await p.waitForTimeout(300);
  await p.screenshot({ path: S + '/flow.png' });
  // 옆 책을 누르면 가운데로 넘어오고 정보가 바뀜
  await p.click('#lFlow .fc:nth-child(2)', { force: true }); await p.waitForTimeout(700);
  assert.equal(await p.textContent('#fTitle'), '다정한 사람이 이긴다');
  assert.equal(await p.getAttribute('#fRate [data-r="🙂"]', 'aria-pressed'), 'true');
  // 손가락으로 밀기 (스크롤) → 두 칸 넘어감
  await p.evaluate(() => { document.querySelector('#lFlow').scrollLeft += 160; }); await p.waitForTimeout(300);
  assert.equal(await p.textContent('#fTitle'), '투명한 나선');
  await p.screenshot({ path: S + '/flow-mid.png' });
  // 이모지로 평가 → 그 책만 시트에 저장, 보던 책 그대로
  await p.click('#fRate [data-r="😍"]'); await p.waitForTimeout(400);
  assert.deepEqual(posts.at(-1), { action: 'listSave', list: 'book', item: { id: 'b4', title: '투명한 나선', stars: '😍' }, token: 't' });
  assert.equal(await p.textContent('#fTitle'), '투명한 나선');
  assert.equal(await p.getAttribute('#fRate [data-r="😍"]', 'aria-pressed'), 'true');
  await p.click('#fRate [data-r="😍"]'); await p.waitForTimeout(300); assert.equal(posts.at(-1).item.stars, '', 'tap again clears');
  // 감상평 탭: 가운데 책의 감상평을 쓰고 저장 → 그 책만 review 칸으로
  assert.equal(await p.isVisible('#fReview'), false); await p.click('#reviewTools summary');
  assert.equal(await p.isVisible('#fRate'), true); assert.equal(await p.isVisible('#fReview'), true, 'rating and one-line review on one screen');
  await p.fill('#fReviewText', '반전이 좋았다'); await p.click('#fReview button'); await p.waitForTimeout(400);
  assert.deepEqual(posts.at(-1), { action: 'listSave', list: 'book', item: { id: 'b4', title: '투명한 나선', review: '반전이 좋았다' }, token: 't' });
  // 가운데 책을 누르면 편집 창
  await p.click('#lFlow .fc:nth-child(4)', { force: true }); await p.waitForSelector('#lItem[open]');
  assert.equal(await p.inputValue('#lForm [name=title]'), '투명한 나선'); await p.click('#lCancel'); await p.waitForTimeout(300);
  // 카드 3열
  await p.click('#lViews [data-v=grid]');
  assert.equal(await p.isVisible('#lFlowCard'), false); assert.equal(await p.isVisible('#fab'), true);
  const xs = await p.$$eval('#lList.grid li', ls => ls.slice(0, 4).map(l => Math.round(l.getBoundingClientRect().top)));
  assert.ok(xs[0] === xs[1] && xs[1] === xs[2] && xs[3] > xs[0], '3 per row ' + xs);
  if (!COVERS) assert.ok(await p.locator('#lList .cover.ph').count() >= 1, 'missing/broken cover shows title card');
  await p.waitForTimeout(COVERS ? 1500 : 200); await p.screenshot({ path: S + '/grid.png' });
  // 목록
  await p.click('#lViews [data-v=list]');
  assert.equal(await p.locator('#lList.grid').count(), 0); assert.equal(await p.locator('#lList li[data-id]').count(), 8);
  // 고른 보기는 기억, 다른 취미 목록은 늘 목록 보기
  await p.reload(); await p.waitForSelector('#lList li[data-id]'); assert.equal(await p.getAttribute('#lViews [data-v=list]', 'aria-pressed'), 'true');
  // 읽는 책 → 위시리스트로 옮기기: 위시리스트에 저장한 뒤 읽는 책에서 지움, 토스트 「되돌리기」로 원래대로
  await p.click('#lList li[data-id] >> nth=0'); await p.waitForSelector('#lItem[open]');
  const moving = await p.inputValue('#lForm [name=title]');
  assert.deepEqual(await p.$$eval('#lMove [data-move]', b => b.map(x => x.dataset.move)), ['buy', 'wish']);
  const m0 = posts.length; await p.click('#lMove [data-move=buy]'); await p.waitForTimeout(800);
  const mv = posts.slice(m0).map(x => [x.action, x.list, x.item?.title || x.id]);
  assert.deepEqual(mv.map(x => x.slice(0, 2)), [['listSave', 'buy'], ['listDelete', 'book']]); assert.equal(mv[0][2], moving);
  assert.equal(await p.locator('#lList li[data-id]').count(), 7, 'gone from 읽는 책');
  assert.match(await p.textContent('#toast'), /위시리스트\(으\)로 옮겼어요/);
  const u0 = posts.length; await p.click('#toast button'); await p.waitForTimeout(800);
  assert.deepEqual(posts.slice(u0).map(x => [x.action, x.list]), [['listSave', 'book'], ['listDelete', 'buy']]);
  assert.equal(await p.locator('#lList li[data-id]').count(), 8, 'back in 읽는 책');
  await p.click('#lViews [data-v=flow]');
  await p.click('#menuBtn'); await p.click('#menuList [data-sec=escape]'); await p.waitForTimeout(300);
  assert.equal(await p.isVisible('#lViews'), true, 'escape also has 3 views');
  assert.equal(await p.isVisible('#lNav'), true, 'same tab bar everywhere'); assert.equal(await p.locator('#lNav [data-search]').count(), 1);
  assert.equal(await p.locator('#lNav .tab-pill').count(), 1, 'liquid glass pill');
  // 방탈출 ＋ → 테마 검색 → 고르면 테마·매장·포스터가 채워진 입력 창
  await p.click('#fab'); assert.deepEqual(await p.$$eval('#addMenu [data-add]', b => b.map(x => x.textContent)), ['테마 검색해서 추가', '직접 입력']);
  await p.click('#addMenu [data-add=find]'); await p.waitForSelector('#bookFind[open]');
  assert.equal(await p.textContent('#findTitle'), '테마 검색해서 추가');
  await p.fill('#findQ', '오시리스'); await p.waitForSelector('#findList [data-to=escape]');
  assert.match(await p.textContent('#findList'), /서울이스케이프룸 홍대점 · 공포/);
  await p.click('#findList [data-to=escape]'); await p.waitForSelector('#lItem[open]');
  assert.deepEqual([await p.inputValue('#lForm [name=theme]'), await p.inputValue('#lForm [name=shop]'), await p.inputValue('#lForm [name=image]')], ['오시리스', '서울이스케이프룸 홍대점', 'https://image.roomsescape.org/theme/83.jpg']);
  assert.equal(await p.isHidden('#lDelete'), true, 'new record, not edit');
  await p.click('#lCancel'); await p.waitForTimeout(300);
  await p.click('#menuBtn'); await p.click('#menuList [data-sec=movie]'); await p.waitForTimeout(300);
  assert.equal(await p.isVisible('#lViews'), true, 'movies too');
  assert.equal(await p.locator('#lNav [data-list=movieWant]').count(), 1, 'want-to-see tab');
  await p.click('#fab'); await p.click('#addMenu [data-add=find]'); await p.fill('#findQ','가상'); await p.waitForSelector('#findList [data-to=movie]');
  assert.match(await p.textContent('#findList'),/가상 작품.*2020.*시리즈/);
  await p.fill('#findQ','가'); assert.equal(await p.textContent('#findList'),'');
  await p.fill('#findQ','가상'); await p.waitForSelector('#findList [data-to=movie]');
  assert.equal(movieCalls,1);
  await p.click('#findList [data-to=movie]'); await p.waitForSelector('#lItem[open]');
  assert.equal(await p.inputValue('#lForm [name=title]'),'가상 작품'); await p.click('#lCancel');

  await p.click('#menuBtn'); await p.click('#menuList [data-sec=book]'); await p.waitForTimeout(400);
  // 독서 목표 고리: 눌러서 정하면 올해 완독 / 목표
  await p.evaluate(() => { window.__askAuto = () => '10'; }); await p.click('#goalSet');
  assert.match(await p.textContent('#goalSet'), /\/10/);
  // 밑줄 문장: 가운데 책에서 열어 추가
  await p.click('#fQuotes'); await p.waitForSelector('#quotes[open]');
  await p.fill('#qText', '가장 좋은 문장'); await p.click('#qForm button.primary');
  assert.equal(await p.locator('#qCards .qcard:not(.empty)').count(), 1);
  await p.click('#qClose'); await p.waitForTimeout(300);
  assert.match(await p.textContent('#fQuotes'), /밑줄 1/);
  console.log('BOOK VIEWS OK'); await b.close(); process.exit(0); });
