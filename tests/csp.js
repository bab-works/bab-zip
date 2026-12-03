// 보안 헤더(vercel.json의 Content-Security-Policy)를 그대로 붙여 열어도 앱이 막히는 곳 없이 돌아가는지:
// 첫 화면 스크립트, 친구 탭·친구 집·대화, 표지 그림, 사진 글자 읽기(웹어셈블리 + 워커)까지
require('./sheet-read');
const { chromium, devices } = require('playwright'), fs = require('fs'), http = require('http'), path = require('path'), assert = require('assert');
const ROOT = path.join(__dirname, '..'), vercel = JSON.parse(fs.readFileSync(path.join(ROOT, 'vercel.json'), 'utf8'));
const CSP = vercel.headers.find(h => h.source === '/(.*)').headers.find(h => h.key === 'Content-Security-Policy').value;
const TYPES = { js: 'text/javascript', html: 'text/html', png: 'image/png', woff2: 'font/woff2', webmanifest: 'application/manifest+json', gz: 'application/gzip', json: 'application/json' };
http.createServer((q, r) => { const f = path.join(ROOT, q.url.split('?')[0] === '/' ? 'index.html' : decodeURIComponent(q.url.split('?')[0]));
  fs.readFile(f, (e, b) => { r.writeHead(e ? 404 : 200, { 'Content-Type': TYPES[f.split('.').pop()] || 'application/octet-stream', 'Content-Security-Policy': CSP }); r.end(b); }); }).listen(8811, async () => {
  const b = await chromium.launch(), ctx = await b.newContext({ ...devices['iPhone 13'], serviceWorkers: 'block' }), p = await ctx.newPage(), bad = [];
  p.on('pageerror', e => bad.push('pageerror ' + e.message));
  p.on('console', m => { if (/Content Security Policy|Refused to/.test(m.text())) bad.push(m.text()); });
  await ctx.addInitScript(() => { localStorage.setItem('skin', '"ios"'); localStorage.setItem('startSec', '"friends"'); localStorage.setItem('cfg', JSON.stringify({ url: 'https://script.google.com/macros/s/x/exec', token: 'f0123456789a' }));
    document.addEventListener('securitypolicyviolation', e => (window.__csp = window.__csp || []).push(e.violatedDirective + ' ' + e.blockedURI)); });
  const social = { friends: [{ name: '서현', icon: 'c3', intro: '' }], incoming: [], outgoing: [], house: {}, ownerName: '서현', dmUnread: 0 };
  await p.route('https://script.google.com/**', rt => { const u = rt.request().url();
    const body = /what=me/.test(u) ? { ok: true, role: 'friend', name: '민지', people: [], social } : /what=feed/.test(u) ? { ok: true, feed: [{ name: '서현', icon: 'c3', list: 'book', item: { id: 'b1', title: '페스트', image: 'https://example.invalid/c.jpg' } }] }
      : /what=house/.test(u) ? { ok: true, house: { name: '서현', icon: 'c3', items: { book: [{ id: 'b1', title: '페스트' }] } } } : /what=dm/.test(u) ? { ok: true, threads: [], messages: [] } : { ok: true, lists: {}, habits: [] };
    rt.fulfill({ contentType: 'application/json', body: JSON.stringify(body) }); });
  await p.route('https://example.invalid/**', rt => rt.fulfill({ contentType: 'image/png', body: fs.readFileSync(path.join(ROOT, 'icon-192.png')) }));
  await p.goto('http://localhost:8811/'); await p.waitForSelector('#feedList .post');
  assert.equal(await p.evaluate(() => document.documentElement.dataset.skin), 'ios', 'inline theme script allowed by its hash');
  assert.equal(await p.$eval('#feedList img', i => i.complete && i.naturalWidth > 0), true, 'outside cover images load');
  await p.click('#feedList [data-house]'); await p.waitForSelector('#houseRooms .work'); await p.click('#houseDm'); await p.waitForSelector('#chat[open]');
  // 사진 글자 읽기: 워커 + 웹어셈블리가 보안 정책 안에서 돌아감
  const text = await p.evaluate(async () => { const c = document.createElement('canvas'); c.width = 240; c.height = 60; const g = c.getContext('2d'); g.fillStyle = '#fff'; g.fillRect(0, 0, 240, 60); g.fillStyle = '#000'; g.font = '32px sans-serif'; g.fillText('4,500원', 10, 42);
    const blob = await new Promise(r => c.toBlob(r)); return readPhoto(new File([blob], 'a.png', { type: 'image/png' })); });
  assert.equal(typeof text, 'string', 'OCR runs under the CSP');
  bad.push(...(await p.evaluate(() => window.__csp || [])));
  assert.deepEqual(bad, [], 'no CSP violations');
  assert.equal(await p.evaluate(() => fetch('https://example.invalid/x').then(() => 'open', () => 'blocked')), 'blocked', 'the policy is really on (other hosts blocked)');
  console.log('CSP OK'); await b.close(); process.exit(0); });
