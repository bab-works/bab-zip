// 친구 탭(피드 · DM · 검색 · 홈): 피드 → 작품 시트에서 위시리스트 담기, 신청·수락, 친구 집, DM / 기록의 「친구 집에 공개」 / 친구 기록에 내 별점 따로 남기기
require('./sheet-read'); // 시트 읽기 POST → 가짜 시트가 알아보는 GET
const { chromium, devices } = require('playwright'), fs = require('fs'), http = require('http'), path = require('path'), assert = require('assert');
http.createServer((q, r) => { const f = path.join(__dirname, '..', q.url.split('?')[0] === '/' ? 'index.html' : q.url.split('?')[0]); fs.readFile(f, (e, b) => { r.writeHead(e ? 404 : 200, { 'Content-Type': f.endsWith('.js') ? 'text/javascript' : f.endsWith('.png') ? 'image/png' : 'text/html' }); r.end(b); }); }).listen(8796, async () => {
  const b = await chromium.launch(), ctx = await b.newContext({ ...devices['iPhone 13'] }), p = await ctx.newPage(), posts = [];
  p.on('pageerror', e => { console.error('ERR', e.message); process.exit(1); });
  await ctx.addInitScript(() => { localStorage.setItem('pubDefault','true'); window.__askAuto = () => true; if (!localStorage.getItem('cfg')) void localStorage.setItem('startSec', '"friends"') || localStorage.setItem('cfg', JSON.stringify({ url: 'https://script.google.com/macros/s/x/exec', token: 'f0123456789a' })); });
  let social = { friends: [{ name: '서현', icon: 'c3', intro: '책 좋아해요' }], incoming: ['준호'], outgoing: [], house: {}, ownerName: '서현', dmUnread: 2 };
  const dms = [{ id: 1, mine: false, text: '안녕 이 책 읽어 봐', at: 1764720000, seen: true }, { id: 2, mine: false, text: '진짜 좋아', at: 1764720060, seen: true }];
  await p.route('https://script.google.com/**', rt => {
    const q = rt.request(), u = q.url(); let body;
    if (q.method() === 'POST') {
      const o = JSON.parse(q.postData()); (x => x.action !== 'session' && posts.push(x))(o);
      if (o.action === 'friendAccept') social = { ...social, incoming: [], friends: [...social.friends, { name: o.name, icon: '', intro: '' }] };
      if (o.action === 'friendRequest') social = { ...social, outgoing: [o.name] };
      if (o.action === 'friendRemove') social = { ...social, friends: social.friends.filter(f => f.name !== o.name), outgoing: social.outgoing.filter(n => n !== o.name) };
      if (o.action === 'setHouse') social = { ...social, house: { ...social.house, icon: o.icon, intro: o.intro } };
      if (o.action === 'setPhoto') social = { ...social, house: { ...social.house, icon: 'photo', photo: 'P'.repeat(24) } };
      if (o.action === 'dmSend') { const m = { id: dms.length + 1, mine: true, text: o.text, at: Math.floor(Date.now() / 1000), seen: false }; dms.push(m); return rt.fulfill({ contentType: 'application/json', body: JSON.stringify({ ok: true, wrote: true, message: m }) }); }
      body = { ok: true, wrote: true, social };
    } else body = /what=feed/.test(u) ? { ok: true, feed: [{ name: '서현', icon: 'c3', list: 'book', item: { id: 'b1', title: '페스트', author: '카뮈', stars: '😍', review: '명작', date: '2026-12-01' } }, { name: '서현', icon: 'c3', list: 'movie', item: { id: 'm1', title: '파묘', rating: '🙂', image: 'https://example.invalid/x.jpg' } }] }
      : /what=dm&name=/.test(u) ? { ok: true, name: '서현', messages: dms.filter(m => m.id > +(new URL(u).searchParams.get('after') || 0)) }
      : /what=dm/.test(u) ? { ok: true, threads: [{ name: '서현', icon: 'c3', last: { text: dms.at(-1).text, at: dms.at(-1).at, mine: dms.at(-1).mine }, unread: 2 }] }
      : /what=me/.test(u) ? { ok: true, role: 'friend', name: '민지', people: ['민지', '서현'], social }
      : /what=house/.test(u) ? { ok: true, house: { name: '서현', icon: 'c3', intro: '책 좋아해요', items: { book: [{ id: 'b1', title: '페스트', author: '카뮈', stars: '😍', review: '명작' }, ...Array.from({ length: 8 }, (_, k) => ({ id: 'bx' + k, title: '가짜 긴 제목의 책 ' + k, stars: '🙂' }))], escape: [], board: [], movie: [{ id: 'm1', title: '파묘', rating: '🙂' }], play: [] } } }
      : /what=lists/.test(u) ? { ok: true, lists: { escape: [{ id: 's:owner:e9', theme: '오시리스', shop: '키이스케이프', rating: '😍', with: '민지', shared: '서현' }, { id: 'e1', theme: '사라진 목격자', rating: '🙂', others: [{ name: '서현', rating: '😫', review: '' }] }] } }
      : /what=habits/.test(u) ? { ok: true, habits: [] } : { ok: true, items: [], meta: { cats: [], budgets: {}, payments: [], rules: [], recurring: [] } };
    rt.fulfill({ contentType: 'application/json', body: JSON.stringify(body) });
  });
  const leaked = []; p.on('request', r => { if (/script\.google/.test(r.url()) && /[?&]token=/.test(r.url())) leaked.push(r.url()); }); // 실제로 나간 주소 (가짜 시트용으로 바꾸기 전)
  await p.goto('http://localhost:8796/'); await p.waitForTimeout(900);
  // 0) 헤더: 설정 단추 대신 친구 바로가기 + 숫자(안 읽은 메시지 2 + 받은 신청 1)
  assert.equal(await p.locator('#openSettings').count(), 0); assert.equal(await p.textContent('#frGoBadge'), '3');
  assert.match(await p.getAttribute('#frGo', 'aria-label'), /안 읽은 메시지 2개 · 받은 친구 신청 1개/); assert.equal(await p.getAttribute('#frGo', 'aria-expanded'), 'true');
  // 1) 친구 탭은 피드부터: 하단바 4칸, 받은 신청·안 읽은 메시지 숫자
  assert.equal(await p.textContent('#appTitle'), '피드'); assert.equal(await p.isVisible('#frNav'), true); assert.equal(await p.isVisible('nav[aria-label="화면 이동"]'), false);
  assert.deepEqual(await p.$$eval('#frNav [data-frtab]', b => b.map(x => x.textContent.trim())), ['피드', '2DM', '1검색', '홈']);
  await p.waitForSelector('#feedList .post'); assert.match(await p.textContent('#feedList'), /서현[\s\S]*읽었어요[\s\S]*페스트[\s\S]*최고[\s\S]*명작/);
  await p.waitForTimeout(500); assert.equal(await p.$eval('#feedList .post:nth-child(2) .cv', e => e.classList.contains('broken')), true, 'broken cover falls back to a title cover');
  await p.screenshot({ path: require('os').tmpdir() + '/feed.png' });
  // 작품 → 바텀시트 → 위시리스트에 담기 (기본 공개 설정을 따름)
  await p.click('#feedList [data-feed="0"]'); await p.waitForSelector('#workSheet[open]');
  assert.equal(await p.textContent('#wsTitle'), '페스트'); assert.match(await p.textContent('#wsMeta'), /카뮈[\s\S]*서현님의 기록/); assert.equal(await p.textContent('#wsWant'), '위시리스트에 담기');
  await p.screenshot({ path: require('os').tmpdir() + '/work-sheet.png' });
  await p.click('#wsWant'); await p.waitForTimeout(400); assert.equal(await p.textContent('#wsWant'), '담았어요');
  const wl = posts.find(o => o.action === 'listSave' && o.list === 'buy'); assert.deepEqual([wl.item.title, wl.item.memo, wl.item.pub], ['페스트', '서현님 집에서', undefined]);
  assert.deepEqual(posts.at(-1), { action: 'setPub', list: 'buy', id: wl.item.id, on: true, token: 'f0123456789a' }, 'new wishlist item follows default-public');
  await p.click('#wsClose'); await p.waitForSelector('#workSheet', { state: 'hidden' });
  // 2) 검색: 받은 신청 맨 위 → 수락, 아이디로 신청, 작품 찾기
  await p.click('#frNav [data-frtab=search]'); assert.equal(await p.textContent('#appTitle'), '검색');
  assert.match(await p.textContent('#frInCard'), /받은 친구 신청 1[\s\S]*준호/);
  await p.click('#frIn [data-fr=friendAccept]'); await p.waitForTimeout(400);
  assert.deepEqual(posts.at(-1), { action: 'friendAccept', name: '준호', token: 'f0123456789a' }); assert.match(await p.textContent('#frMine'), /준호/); assert.equal(await p.isVisible('#frInCard'), false);
  assert.match(await p.textContent('#frMineTitle'), /내 친구 2/); assert.match(await p.textContent('#frMine'), /서현[\s\S]*책 좋아해요[\s\S]*준호/);
  await p.fill('#frName', '지현'); assert.equal(await p.textContent('#frSend'), '「지현」님에게 친구 신청'); await p.press('#frName', 'Enter'); await p.waitForTimeout(400);
  assert.equal(posts.at(-1).action, 'friendRequest'); assert.match(await p.textContent('#frOut'), /지현[\s\S]*기다리는 중/);
  await p.fill('#frName', '페스'); assert.match(await p.textContent('#frWorks'), /페스트[\s\S]*서현님이 읽었어요/); assert.equal(await p.isVisible('#frSend'), true);
  await p.fill('#frName', '서'); assert.equal(await p.isVisible('#frSend'), true); await p.fill('#frName', '서현'); assert.equal(await p.isVisible('#frSend'), false, 'already a friend');
  await p.fill('#frName', ''); await p.screenshot({ path: require('os').tmpdir() + '/search.png' });
  // 친구 끊기는 그 친구 집의 「더 보기」에서 (초대해 준 친구는 메뉴가 없음)
  await p.click('#frMine [data-house="준호"]'); await p.waitForSelector('#house[open]'); assert.equal(await p.isVisible('#houseMore'), true);
  await p.click('#houseMore'); await p.waitForSelector('#pickSheet[open]'); await p.click('#pickList button:has-text("친구 끊기")'); await p.waitForTimeout(600);
  assert.deepEqual(posts.filter(o => o.action === 'friendRemove').at(-1), { action: 'friendRemove', name: '준호', token: 'f0123456789a' }); await p.waitForSelector('#house', { state: 'hidden' });
  assert.doesNotMatch(await p.textContent('#frMine'), /준호/);
  // 3) 서현네 집: 오른쪽에서 밀려 들어옴, 프로필 + 방 칩 + 선반
  await p.click('#frMine [data-house="서현"]'); await p.waitForSelector('#house[open]'); await p.waitForSelector('#houseRooms .work');
  assert.equal(await p.$eval('#house', d => getComputedStyle(d).animationName), 'pushIn');
  await p.waitForTimeout(400); await p.screenshot({ path: require('os').tmpdir() + '/house-top.png' });
  assert.equal(await p.textContent('#houseTitle'), '서현'); assert.equal(await p.isVisible('#houseMore'), false, 'inviter cannot be unfriended here');
  assert.match(await p.textContent('#houseHero'), /10[\s\S]*공개 기록[\s\S]*책 좋아해요[\s\S]*메시지/);
  assert.match(await p.textContent('#houseRooms'), /읽은 책[\s\S]*페스트[\s\S]*영화[\s\S]*파묘/);
  assert.doesNotMatch(await p.textContent('#houseRooms'), /방탈출/, 'empty rooms hidden');
  // 책이 많아도 집 화면은 옆으로 안 밀리고, 선반만 옆으로 넘김
  assert.ok(await p.$eval('#house', d => d.scrollWidth <= d.clientWidth + 1), 'house does not scroll sideways');
  assert.ok(await p.$eval('#houseRooms .shelf', s => s.scrollWidth > s.clientWidth && s.clientWidth <= innerWidth), 'the shelf scrolls instead');
  await p.click('#houseRooms .work[data-k=book]'); await p.waitForSelector('#workSheet[open]');
  assert.equal(await p.textContent('#wsWant'), '위시리스트에 있어요'); assert.equal(await p.isDisabled('#wsWant'), true);
  await p.click('#wsClose'); await p.waitForSelector('#workSheet', { state: 'hidden' });
  await p.click('#houseRooms .work[data-k=movie]'); await p.waitForSelector('#workSheet[open]'); await p.click('#wsWant'); await p.waitForTimeout(400);
  assert.equal(posts.filter(o => o.action === 'listSave').at(-1).list, 'movieWant'); await p.click('#wsClose'); await p.waitForSelector('#workSheet', { state: 'hidden' });
  await p.waitForTimeout(400); await p.screenshot({ path: require('os').tmpdir() + '/house.png' });
  for (const k of ['clay', 'ios', 'linear']) { await p.evaluate(k => document.documentElement.dataset.skin = k, k); await p.waitForTimeout(200); await p.screenshot({ path: require('os').tmpdir() + `/house-${k}.png` }); }
  await p.evaluate(() => setSkin(skin()));
  // 4) 집에서 메시지 → 대화: 받은 메시지, 보내기
  await p.click('#houseDm'); await p.waitForSelector('#chat[open]'); await p.waitForSelector('#chatLog li:has-text("진짜 좋아")');
  assert.equal(await p.textContent('#chatTitle'), '서현'); assert.equal(await p.isDisabled('#chatSend'), true);
  await p.fill('#chatText', '고마워 읽어 볼게'); await p.click('#chatSend'); await p.waitForTimeout(500);
  assert.deepEqual(posts.at(-1), { action: 'dmSend', name: '서현', text: '고마워 읽어 볼게', token: 'f0123456789a' });
  assert.equal(await p.locator('#chatLog li.mine').count(), 1); assert.equal(await p.locator('#chatLog li.pending').count(), 0);
  await p.waitForTimeout(4300); assert.equal(await p.locator('#chatLog li.mine').count(), 1, 'polling does not duplicate my message');
  await p.screenshot({ path: require('os').tmpdir() + '/chat.png' });
  await p.click('#chatClose'); await p.waitForSelector('#chat', { state: 'hidden' }); await p.click('#houseClose'); await p.waitForSelector('#house', { state: 'hidden' });
  // 4-1) 좌우로 밀어 탭 이동 (검색 → DM → 피드), 선반 위에서 민 건 탭이 안 바뀜
  // 손가락 밀기 흉내: 16ms마다 조금씩 (slow면 천천히 끌다 멈춤)
  const swipe = (sel, x0, x1, slow, y = 400) => p.evaluate(async ([sel, x0, x1, slow, y]) => { const el = document.querySelector(sel), t = x => [new Touch({ identifier: 1, target: el, clientX: x, clientY: y })], wait = () => new Promise(r => setTimeout(r, 16));
    el.dispatchEvent(new TouchEvent('touchstart', { bubbles: true, touches: t(x0), changedTouches: t(x0) }));
    for (let k = 1; k <= 6; k++) { await wait(); el.dispatchEvent(new TouchEvent('touchmove', { bubbles: true, cancelable: true, touches: t(x0 + (x1 - x0) * k / 6), changedTouches: t(x0 + (x1 - x0) * k / 6) })); }
    if (slow) { await new Promise(r => setTimeout(r, 120)); el.dispatchEvent(new TouchEvent('touchmove', { bubbles: true, cancelable: true, touches: t(x1), changedTouches: t(x1) })); }
    el.dispatchEvent(new TouchEvent('touchend', { bubbles: true, touches: [], changedTouches: t(x1) })); }, [sel, x0, x1, slow, y]);
  assert.equal(await p.textContent('#appTitle'), '검색');
  await swipe('#frMineCard', 300, 120); await p.waitForTimeout(300); assert.equal(await p.textContent('#appTitle'), '민지', 'swipe left → next tab (홈)');
  await swipe('#myHouse', 120, 300); await p.waitForTimeout(300); assert.equal(await p.textContent('#appTitle'), '검색', 'swipe right → previous tab');
  assert.equal(await p.evaluate(() => $('#menu').open), false, 'swiping inside the friends tab does not open the menu');
  // 친구 집: 왼쪽 가장자리에서 오른쪽으로 끌면 뒤로, 조금만 끌면 제자리
  await p.click('#frMine [data-house="서현"]'); await p.waitForSelector('#house[open]'); await p.waitForTimeout(400);
  await swipe('#house .house-body', 8, 60, true); await p.waitForTimeout(400); assert.equal(await p.evaluate(() => $('#house').open), true, 'short drag snaps back');
  assert.equal(await p.$eval('#house', d => d.style.transform), '');
  await swipe('#house .house-body', 8, 300); await p.waitForSelector('#house', { state: 'hidden' });
  // DM 입력창: 글자(플레이스홀더) 아래가 잘리지 않음
  await p.evaluate(() => openChat('서현')); await p.waitForSelector('#chat[open]'); await p.waitForTimeout(400);
  const ta = await p.$eval('#chatText', t => ({ h: t.clientHeight, need: parseFloat(getComputedStyle(t).lineHeight) + parseFloat(getComputedStyle(t).paddingTop) + parseFloat(getComputedStyle(t).paddingBottom) }));
  assert.ok(ta.h >= ta.need - .5, `placeholder fits ${JSON.stringify(ta)}`);
  await swipe('#chatLog', 6, 300); await p.waitForSelector('#chat', { state: 'hidden' });
  // 넓은 화면: 친구 집은 본문처럼 560px로 가운데
  await p.setViewportSize({ width: 1200, height: 800 }); await p.click('#frMine [data-house="서현"]'); await p.waitForSelector('#house[open]'); await p.waitForTimeout(400);
  const hb = await p.$eval('#house', d => d.getBoundingClientRect().toJSON()); assert.ok(hb.width === 560 && Math.abs(hb.left - 320) < 2, JSON.stringify(hb));
  await p.screenshot({ path: require('os').tmpdir() + '/house-wide.png' });
  await p.click('#houseClose'); await p.waitForSelector('#house', { state: 'hidden' }); await p.setViewportSize({ width: 390, height: 664 });
  // 5) DM 목록 · 홈(친구가 보는 내 집)
  await p.click('#frNav [data-frtab=dm]'); await p.waitForTimeout(400); assert.equal(await p.textContent('#appTitle'), '메시지');
  assert.match(await p.textContent('#dmList'), /서현[\s\S]*나: 고마워 읽어 볼게/);
  await p.screenshot({ path: require('os').tmpdir() + '/dm.png' });
  await p.click('#frNav [data-frtab=home]'); await p.waitForTimeout(400); assert.equal(await p.textContent('#appTitle'), '민지');
  assert.match(await p.textContent('#myHouse'), /공개 기록[\s\S]*친구[\s\S]*민지[\s\S]*한 줄 소개를 써 보세요/);
  await p.screenshot({ path: require('os').tmpdir() + '/home.png' });
  // 프로필 그림: 기본은 인물 모양 → 하트 아이콘 그림 고르기 → 앨범 사진 올리기
  assert.equal(await p.locator('#myHouse .h-av.person').count(), 1, 'default avatar is the person icon');
  await p.click('#avatarEdit'); await p.waitForSelector('#avatarSheet[open]');
  assert.equal(await p.getAttribute('#avatarList [data-av=""]', 'aria-checked'), 'true'); assert.ok(await p.locator('#avatarList [data-av^="i:"]').count() >= 8, 'every app icon picture is a choice');
  await p.screenshot({ path: require('os').tmpdir() + '/avatar-sheet.png' });
  await p.click('#avatarList [data-av="i:c3"]'); await p.waitForSelector('#avatarSheet', { state: 'hidden' }); await p.waitForTimeout(300);
  assert.equal(posts.filter(o => o.action === 'setHouse').at(-1).icon, 'i:c3'); assert.match(await p.$eval('#myHouse .h-av', e => e.style.backgroundImage), /icon-c3/);
  await p.route('https://bab-zip-friends.tjdghks1119.workers.dev/p/**', rt => rt.fulfill({ contentType: 'image/png', body: fs.readFileSync(path.join(__dirname, '..', 'icon-192.png')) }));
  await p.click('#avatarEdit'); await p.waitForSelector('#avatarSheet[open]');
  await p.setInputFiles('#avatarFile', path.join(__dirname, '..', 'icon-192.png')); await p.waitForSelector('#photoEdit[open]');
  // 사진 편집: 3x3 격자 · 끌어서 옮기기 · 크기 막대 · 필터
  await p.waitForSelector('#avatarSheet', { state: 'hidden' }); // 고르기 창은 닫히고 편집 창만
  assert.equal(await p.isVisible('#peFrame .pe-grid'), true); assert.equal(await p.$eval('#peFrame .pe-grid', e => getComputedStyle(e, '::before').borderLeftWidth), '1px', '3x3 grid lines');
  assert.equal(await p.locator('#peFilters [data-f]').count(), 7); assert.equal(await p.getAttribute('#peFilters [data-f=none]', 'aria-checked'), 'true');
  await p.$eval('#peZoom', e => { e.value = 2; e.dispatchEvent(new Event('input', { bubbles: true })); });
  const tf0 = await p.$eval('#peImg', e => e.style.transform); assert.match(tf0, /scale\(2\)/, 'the size bar zooms');
  const fb = await p.locator('#peFrame').boundingBox();
  await p.mouse.move(fb.x + fb.width / 2, fb.y + fb.height / 2); await p.mouse.down(); await p.mouse.move(fb.x + fb.width / 2 + 40, fb.y + fb.height / 2 + 30, { steps: 4 });
  assert.equal(await p.$eval('#peFrame', e => e.classList.contains('drag')), true); await p.mouse.up();
  assert.notEqual(await p.$eval('#peImg', e => e.style.transform), tf0, 'dragging moves the photo');
  await p.mouse.move(fb.x + 10, fb.y + 10); await p.mouse.down(); await p.mouse.move(fb.x + fb.width, fb.y + fb.height, { steps: 4 }); await p.mouse.up();
  const [tx, ty] = await p.$eval('#peImg', e => e.style.transform.match(/translate\(([-\d.]+)px, ?([-\d.]+)px\)/).slice(1).map(Number));
  assert.ok(Math.abs(tx) <= fb.width / 2 + 1 && Math.abs(ty) <= fb.height / 2 + 1, `the photo never leaves an empty edge (${tx}, ${ty})`);
  await p.click('#peFilters [data-f=mono]'); assert.equal(await p.getAttribute('#peFilters [data-f=mono]', 'aria-checked'), 'true');
  assert.equal(await p.$eval('#pePic', e => e.style.filter), 'url("#pf-mono")');
  await p.screenshot({ path: require('os').tmpdir() + '/photo-edit.png' });
  await p.click('#peSave'); await p.waitForSelector('#photoEdit', { state: 'hidden' });
  const ph = posts.filter(o => o.action === 'setPhoto').at(-1); assert.match(ph.photo, /^data:image\/jpeg;base64,/); assert.ok(ph.photo.length < 60000, 'sent small (256px)');
  const px = await p.evaluate(async u => { const i = new Image(); i.src = u; await i.decode(); const c = document.createElement('canvas'); c.width = i.width; c.height = i.height; const x = c.getContext('2d'); x.drawImage(i, 0, 0);
    let sp = 0; const d = x.getImageData(0, 0, c.width, c.height).data; for (let k = 0; k < d.length; k += 4) sp = Math.max(sp, Math.abs(d[k] - d[k + 1]), Math.abs(d[k + 1] - d[k + 2])); return [c.width, sp]; }, ph.photo);
  assert.equal(px[0], 256); assert.ok(px[1] < 12, 'black-and-white filter is in the saved photo: ' + px[1]);
  assert.match(await p.$eval('#myHouse .h-av', e => e.style.backgroundImage), /workers\.dev\/p\/P{24}/, 'shows the uploaded photo');
  await p.screenshot({ path: require('os').tmpdir() + '/home-photo.png' });
  // 사이드바 프로필에서도: 같은 사진이 보이고, 누르면 프로필 사진 고르기
  await p.click('#menuBtn'); await p.waitForSelector('#menu[open]'); await p.waitForTimeout(450);
  assert.match(await p.$eval('#menuAvatar', e => e.style.backgroundImage), /workers\.dev\/p\/P{24}/, 'menu shows my profile photo');
  assert.equal(await p.getAttribute('#menuAv', 'aria-label'), '프로필 사진 바꾸기');
  await p.click('#menuAv'); await p.waitForSelector('#avatarSheet[open]'); await p.click('#avatarClose'); await p.waitForSelector('#avatarSheet', { state: 'hidden' });
  // 6) 방탈출: 친구 평가가 내 줄에 함께 / 친구 기록 → 내 평가 남기기 → 한 줄로 합쳐짐 + 공개 켜기
  await p.evaluate(() => setSection('escape')); await p.waitForTimeout(500);
  assert.match(await p.getAttribute('#fab', 'aria-label'), /^방탈출.* 추가$/, 'the ＋ button says what it adds here'); assert.match(await p.getAttribute('#lFlow', 'aria-label'), /^방탈출.* 표지 넘겨보기$/);
  if (await p.locator('#lViews [data-v=list]').count()) await p.click('#lViews [data-v=list]');
  assert.match(await p.textContent('#v-lists'), /서현 😫/);
  await p.click('#lList li:has-text("오시리스")'); await p.waitForSelector('#lItem[open]');
  assert.equal(await p.inputValue('#lForm [name=theme]'), '오시리스'); assert.equal(await p.inputValue('#lForm [name=with]'), '서현');
  assert.equal(await p.isChecked('#lForm [name=__pub]'), true, 'new records start public'); await p.click('#lForm button.primary'); await p.waitForTimeout(500);
  const save = posts.find(o => o.action === 'listSave' && o.list === 'escape'), pub = posts.find(o => o.action === 'setPub' && o.list === 'escape');
  assert.ok(save && !save.item.id.startsWith('s:') && save.item.others === undefined, 'saved as my own record');
  assert.deepEqual([pub.list, pub.id, pub.on], ['escape', save.item.id, true]);
  const rows = await p.locator('#lList li:has-text("오시리스")').count(); assert.equal(rows, 1, 'merged into one row');
  assert.equal(await p.locator('#lList li:has-text("오시리스") .pub-mark svg').count(), 1, 'public mark is an icon'); assert.match(await p.textContent('#lList li:has-text("오시리스")'), /서현 😍/);
  // 화면을 열 때 붙는 enter 애니메이션이 친구 집 입장 화면(고정 위치)과 섞이면 안 됨 (커졌다 줄어드는 버그)
  assert.notEqual(await p.$eval('#v-lists', e => getComputedStyle(e).position), 'fixed');
  // 4) 선택해서 한 번에: 전체 선택 → 공개 / 상태 변경 / 삭제
  await p.click('#lSelect'); assert.equal(await p.isVisible('#selBar'), true);
  await p.click('#selAll'); assert.match(await p.textContent('#selCount'), /^2개 선택/, 'shared items not selectable');
  assert.equal(await p.locator('#selActs [data-act]').count(), 3, 'fewer choices: 공개 설정 · 상태 변경 · 삭제');
  await p.click('[data-act=pub]'); await p.waitForSelector('#pickSheet[open]'); await p.click('#pickList button:has-text("비공개")'); await p.waitForTimeout(400);
  const up = posts.filter(o => o.action === 'setPub').at(-1); assert.deepEqual([up.on, up.ids.length], [false, 2]);
  assert.equal(await p.isVisible('#selBar'), false, 'leaves select mode after action');
  await p.click('#lSelect'); await p.click('#lList li:has-text("사라진 목격자")'); await p.click('[data-act=state]');
  await p.waitForSelector('#pickSheet[open]'); assert.match(await p.textContent('#pickList'), /장르/, 'genre can be changed in bulk too');
  await p.click('#pickList button:has-text("결과")'); await p.waitForTimeout(400);
  await p.waitForSelector('#pickSheet[open]'); await p.click('#pickList button:has-text("성공")'); await p.waitForTimeout(400);
  const bk = posts.filter(o => o.action === 'bulk').at(-1); assert.deepEqual(bk.ops.map(o => [o.action, o.item.theme, o.item.result]), [['listSave', '사라진 목격자', '성공']]);
  // 여러 개 삭제: 확인창 대신 「되돌리기」 (6초 동안은 서버에 안 보냄)
  const nBulk = () => posts.filter(o => o.action === 'bulk').length, b0 = nBulk();
  await p.click('#lSelect'); await p.click('#lList li:has-text("사라진 목격자")'); await p.click('[data-act=del]'); await p.waitForTimeout(400);
  assert.equal(await p.locator('#lList li:has-text("사라진 목격자")').count(), 0); assert.equal(nBulk(), b0, 'not sent yet');
  await p.click('#toast button'); await p.waitForTimeout(300);
  assert.equal(await p.locator('#lList li:has-text("사라진 목격자")').count(), 1, 'undo brings it back'); assert.equal(nBulk(), b0, 'undo sends nothing');
  await p.click('#lSelect'); await p.click('#lList li:has-text("사라진 목격자")'); await p.click('[data-act=del]'); await p.waitForTimeout(6400);
  assert.deepEqual(posts.filter(o => o.action === 'bulk').at(-1).ops.map(o => o.action), ['listDelete'], 'sent after the undo window'); assert.equal(await p.locator('#lList li:has-text("사라진 목격자")').count(), 0);
  // 5) 새 기록은 기본 공개 (설정에서 끌 수 있음), 공개 스위치는 입력 창 맨 위
  await p.evaluate(() => openItem()); await p.waitForSelector('#lItem[open]');
  assert.equal(await p.evaluate(() => $('#lTitle').nextElementSibling.classList.contains('pub-pill')), true); assert.equal(await p.isChecked('#lForm [name=__pub]'), true);
  await p.click('#lCancel'); await p.waitForSelector('#lItem', { state: 'hidden' }); await p.evaluate(() => store.set('pubDefault', false)); await p.evaluate(() => openItem()); await p.waitForSelector('#lItem[open]'); assert.equal(await p.isChecked('#lForm [name=__pub]'), false); await p.click('#lCancel'); await p.waitForSelector('#lItem', { state: 'hidden' });
  // 선택 막대는 화면 위에 고정
  await p.click('#lSelect'); assert.ok((await p.locator('#selBar').boundingBox()).y < 100, 'select bar pinned at top'); await p.screenshot({ path: require('os').tmpdir() + '/seltop.png' }); await p.click('#selDone');
  // 위시리스트도 친구 공개 (입력 창 맨 위 「친구 공개」 아이콘 스위치)
  await p.click('#lNav [data-list=escapeWant]'); await p.waitForTimeout(200); await p.evaluate(() => openItem()); await p.waitForSelector('#lItem[open]');
  await p.screenshot({ path: require('os').tmpdir() + '/pill.png' });  assert.match(await p.textContent('#lForm .pub-pill'), /^친구 공개/); assert.equal(await p.locator('#lForm .pub-pill svg').count(), 1);
  const lay = await p.evaluate(() => { const pill = $('#lForm .pub-pill').getBoundingClientRect(), t = $('#lForm .ltitle').getBoundingClientRect(); return { pw: Math.round(pill.width), tw: Math.round(t.width), ph: Math.round(pill.height), r: getComputedStyle($('#lForm .pub-pill')).borderRadius, rt: getComputedStyle($('#lForm .ltitle')).borderRadius, ol: getComputedStyle($('#lTitle')).outlineStyle, pad: getComputedStyle($('#lForm .pub-pill')).paddingLeft, tpad: getComputedStyle($('#lForm .ltitle')).paddingLeft }; });
  assert.equal(lay.pw, lay.tw, 'friend-public row is as wide as the fields below'); assert.equal(lay.r, lay.rt, 'same corner as the fields'); assert.ok(lay.ph < 80, 'one tidy row, not a blob'); assert.equal(lay.ol, 'none', 'no focus box on the title'); assert.ok(parseFloat(lay.pad) >= 12, 'text not glued to the edge ' + lay.pad);
  await p.click('#lCancel'); await p.waitForSelector('#lItem', { state: 'hidden' });
  // 6) 책: 선택해서 위시리스트로 옮기기
  await p.evaluate(() => { lists.book = [{ id: 'k1', title: '데미안', author: '헤세', status: '읽는중' }, { id: 'k2', title: '변신', status: '읽는중' }]; setSection('book'); });
  await p.waitForTimeout(400); await p.click('#lSelect'); await p.click('#selAll'); await p.click('[data-act=move]');
  await p.screenshot({ path: require('os').tmpdir() + '/sel.png' }); await p.waitForSelector('#pickSheet[open]'); await p.click('#pickList button:has-text("위시리스트")'); await p.waitForTimeout(300);
  assert.match(await p.textContent('#toast'), /옮겼어요/); await p.evaluate(() => undoable?.go()); await p.waitForTimeout(600);
  const mv = posts.filter(o => o.action === 'bulk').slice(-2); assert.deepEqual([mv[0].ops.map(o => o.list + ':' + o.item.title), mv[1].ops.map(o => o.action + ':' + o.id)], [['buy:데미안', 'buy:변신'], ['listDelete:k1', 'listDelete:k2']]);
  assert.deepEqual(leaked, [], 'sheet reads keep the pass out of the address');
  // 친구는 왼쪽 메뉴에 없고, 오른쪽 위 단추로 펼쳤다 접으면 보던 화면(목록 탭)으로 돌아감
  await p.click('#menuBtn'); await p.waitForTimeout(300); assert.equal(await p.locator('#menuList [data-sec=friends]').count(), 0); await p.keyboard.press('Escape'); await p.waitForTimeout(400);
  await p.evaluate(() => setSection('escape')); await p.waitForTimeout(300); await p.click('#lNav [data-list=escapeWant]'); await p.waitForTimeout(200);
  await p.click('#frGo'); await p.waitForTimeout(400); assert.equal(await p.isVisible('#v-friends'), true); assert.equal(await p.getAttribute('#frGo', 'aria-expanded'), 'true');
  assert.match(await p.getAttribute('#frGo', 'aria-label'), /^친구 닫기/);
  await p.click('#frGo'); await p.waitForTimeout(500);
  assert.equal(await p.textContent('#appTitle'), '방탈출'); assert.equal(await p.getAttribute('#lNav [data-list=escapeWant]', 'aria-current'), 'page', 'back to the same list tab');
  assert.equal(await p.isVisible('#v-friends'), false); assert.equal(await p.getAttribute('#frGo', 'aria-expanded'), 'false');
  console.log('SOCIAL OK'); await b.close(); process.exit(0); });
