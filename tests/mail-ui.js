// 4단계 화면: 초대 → 가입(이메일·비밀번호) → 확인 메일 링크로 로그인 / 비밀번호 찾기 → 링크로 새 비밀번호 / 비밀번호 변경은 지금 비밀번호 확인 / 이메일 등록
require('./sheet-read'); // 시트 읽기 POST → 가짜 시트가 알아보는 GET
const { chromium, devices } = require('playwright'), fs = require('fs'), http = require('http'), path = require('path'), assert = require('assert');
http.createServer((q, r) => { const f = path.join(__dirname, '..', q.url.split('?')[0] === '/' ? 'index.html' : q.url.split('?')[0]); fs.readFile(f, (e, b) => { r.writeHead(e ? 404 : 200, { 'Content-Type': f.endsWith('.js') ? 'text/javascript' : f.endsWith('.png') ? 'image/png' : 'text/html' }); r.end(b); }); }).listen(8793, async () => {
  const b = await chromium.launch();
  const page = async (hash = '', init) => {
    const ctx = await b.newContext({ ...devices['iPhone 13'], serviceWorkers: 'block' }), p = await ctx.newPage(), sheet = [], worker = [];
    p.on('pageerror', e => { console.error('ERR', e.message); process.exit(1); });
    if (init) await ctx.addInitScript(init);
    await p.route('https://script.google.com/**', rt => {
      const q = rt.request(); let body;
      if (q.method() === 'POST') {
        const o = JSON.parse(q.postData()); sheet.push(o);
        body = o.action === 'redeem' ? { ok: true, signup: true, name: '민지' } : o.action === 'setPassword' ? (o.current === 'old-pass-1' ? { ok: true, wrote: true, token: 'so.after' } : { ok: false, error: '입력값 오류: 지금 비밀번호가 맞지 않아요' })
          : o.action === 'setEmail' ? { ok: true, wrote: true, email: o.email, emailOk: false } : o.action === 'widgetKey' ? { ok: true, wrote: true, key: 'wk.test-key' } : { ok: true, wrote: true };
      } else body = /what=me/.test(q.url()) ? { ok: true, role: 'owner', name: '서현', email: '', emailOk: false } : { ok: true, items: [], meta: { cats: [], budgets: {}, payments: [], rules: [], recurring: [] }, lists: {}, habits: [] };
      rt.fulfill({ contentType: 'application/json', body: JSON.stringify(body) });
    });
    await p.route('https://bab-zip-friends.tjdghks1119.workers.dev/**', rt => {
      const o = JSON.parse(rt.request().postData()); worker.push(o);
      const body = o.action === 'signup' ? { ok: true, sent: true, name: '민지' } : o.action === 'forgot' ? { ok: true, sent: true }
        : o.action === 'verifyEmail' ? (o.code === 'GOOD' ? { ok: true, verified: true, role: 'friend', name: '민지', token: 'sf.verified' } : { ok: false, error: '링크가 만료됐거나 이미 썼어요' })
        : o.action === 'resetPassword' ? { ok: true, role: 'friend', name: '민지', token: 'sf.reset' } : { ok: true };
      rt.fulfill({ contentType: 'application/json', body: JSON.stringify(body), headers: { 'Access-Control-Allow-Origin': '*' } });
    });
    await p.goto('http://localhost:8793/' + hash); await p.waitForTimeout(600);
    return { p, sheet, worker };
  };
  const cfgToken = p => p.evaluate(() => JSON.parse(localStorage.getItem('cfg') || '{}').token || '');
  // 1) 초대 링크 → 가입 창 (바로 로그인되지 않음). 짧은 비밀번호·다른 비밀번호는 막고, 맞으면 확인 메일 안내
  let { p, worker } = await page('#i=i0123456789');
  await p.waitForSelector('#signup[open]'); assert.equal(await p.textContent('#signupName'), '민지'); assert.equal(await cfgToken(p), '', 'not logged in by the invite alone');
  await p.fill('#signupForm [name=email]', 'mj@example.com'); await p.fill('#signupForm [name=pw1]', '1234'); await p.fill('#signupForm [name=pw2]', '1234'); await p.click('#signupForm .primary');
  assert.match(await p.textContent('#signupMsg'), /8자/);
  await p.fill('#signupForm [name=pw1]', 'password-1'); await p.fill('#signupForm [name=pw2]', 'password-2'); await p.click('#signupForm .primary');
  assert.match(await p.textContent('#signupMsg'), /달라요/);
  await p.fill('#signupForm [name=pw2]', 'password-1'); await p.click('#signupForm .primary'); await p.waitForTimeout(300);
  assert.deepEqual(worker.at(-1), { action: 'signup', invite: 'i0123456789', email: 'mj@example.com', password: 'password-1' });
  assert.match(await p.textContent('#signupMsg'), /mj@example\.com로 확인 메일/);
  assert.equal(await p.evaluate(() => location.hash), '', 'invite id removed');
  // 2) 확인 메일 링크 → 로그인 (주소창에서 바로 지움), 잘못된 링크는 안내
  ({ p, worker } = await page('#verify=GOOD'));
  assert.equal(await p.evaluate(() => location.hash), '');
  await p.waitForSelector('#hello', { state: 'hidden', timeout: 8000 }); await p.waitForTimeout(300);
  assert.equal(await cfgToken(p), 'sf.verified'); assert.deepEqual(worker[0], { action: 'verifyEmail', code: 'GOOD' });
  ({ p } = await page('#verify=BAD')); await p.waitForTimeout(300);
  assert.match(await p.textContent('#loginErr'), /만료/);
  // 3) 비밀번호 찾기: 이메일을 넣으면 같은 안내 (계정이 있는지 알려 주지 않음)
  await p.click('#loginForgot'); await p.waitForSelector('#forgot[open]');
  await p.fill('#forgotForm [name=email]', 'mj@example.com'); await p.click('#forgotForm .primary'); await p.waitForTimeout(300);
  assert.match(await p.textContent('#forgotMsg'), /가입된 이메일이면/);
  // 4) 비밀번호 찾기 링크 → 새 비밀번호 → 로그인
  ({ p, worker } = await page('#reset=RCODE'));
  await p.waitForSelector('#reset[open]'); assert.equal(await p.evaluate(() => location.hash), '');
  await p.fill('#resetForm [name=pw1]', 'new-password'); await p.fill('#resetForm [name=pw2]', 'other-password'); await p.click('#resetForm .primary');
  assert.match(await p.textContent('#resetMsg'), /달라요/);
  await p.fill('#resetForm [name=pw2]', 'new-password'); await p.click('#resetForm .primary');
  await p.waitForSelector('#hello', { state: 'hidden', timeout: 8000 }); await p.waitForTimeout(300);
  assert.deepEqual(worker.at(-1), { action: 'resetPassword', code: 'RCODE', password: 'new-password' }); assert.equal(await cfgToken(p), 'sf.reset');
  // 5) 비밀번호 변경: 지금 비밀번호를 같이 보냄, 틀리면 안내 / 6) 이메일 등록
  const owner = () => { localStorage.setItem('cfg', JSON.stringify({ url: 'https://script.google.com/macros/s/AKfycbzZWDgLW1AFlZbCGTgzWH0uZAs660hNJOh4YHzyqXFu4kZtyzUP_VWOBzj0T5PDBtxM/exec', token: 'so.before' })); localStorage.setItem('me', JSON.stringify({ token: 'so.before', role: 'owner', name: '서현' })); };
  let sheet; ({ p, sheet } = await page('', owner));
  await p.evaluate(() => { window.__askAuto = (m, isPrompt) => isPrompt ? 'seo@example.com' : true; });
  await p.click('#menuBtn'); await p.click('#menuSettings'); await p.waitForSelector('#prefs[open]');
  assert.match(await p.textContent('#prefEmailVal'), /등록 안 함/);
  await p.click('#prefPw'); await p.waitForSelector('#pwSheet[open]');
  await p.fill('#pwForm [name=cur]', 'wrong'); await p.fill('#pwForm [name=pw1]', 'new-pass-1'); await p.fill('#pwForm [name=pw2]', 'new-pass-1'); await p.click('#pwForm .primary'); await p.waitForTimeout(300);
  assert.match(await p.textContent('#pwErr'), /지금 비밀번호/);
  await p.fill('#pwForm [name=cur]', 'old-pass-1'); await p.click('#pwForm .primary'); await p.waitForTimeout(300);
  assert.deepEqual(sheet.filter(o => o.action === 'setPassword').at(-1), { action: 'setPassword', current: 'old-pass-1', password: 'new-pass-1', token: 'so.before' });
  assert.equal(await cfgToken(p), 'so.after');
  await p.click('#prefEmail'); await p.waitForTimeout(400);
  assert.equal(sheet.filter(o => o.action === 'setEmail').at(-1).email, 'seo@example.com');
  assert.match(await p.textContent('#prefEmailVal'), /seo@example\.com · 확인 전/);
  // 7) 홈 화면 위젯: 위젯 전용 열쇠를 만들어 코드에 넣어 복사 (한 번 연 동안엔 같은 열쇠)
  await p.evaluate(() => { window.__copied = []; navigator.clipboard.writeText = t => { window.__copied.push(t); return Promise.resolve(); }; });
  await p.waitForSelector('#prefs[open]'); await p.click('#prefWidget'); await p.waitForSelector('#widgetSheet[open]');
  await p.click('[data-widget=today]'); await p.waitForTimeout(500); await p.click('[data-widget=cards]'); await p.waitForTimeout(500);
  const copied = await p.evaluate(() => window.__copied);
  assert.equal(copied.length, 2); assert.ok(copied.every(c => c.includes("const KEY = 'wk.test-key';")) && /오늘 쓴 돈/.test(copied[0]) && /카드 실적/.test(copied[1]));
  assert.equal(sheet.filter(o => o.action === 'widgetKey').length, 1, 'one key per visit');
  assert.match(await p.textContent('#widgetMsg'), /카드 실적.*복사했어요/);
  console.log('MAIL UI OK'); await b.close(); process.exit(0);
});
