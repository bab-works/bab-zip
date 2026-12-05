// 지난달 결제를 이번 달에 취소: 예산·지출 합계에서는 원래 결제의 달·분류로 셈 (이번 달 「미분류」가 마이너스로 찍히지 않게). 목록에는 실제 날짜 그대로
require('./sheet-read');
const { chromium, devices } = require('playwright'), fs = require('fs'), http = require('http'), path = require('path'), assert = require('assert');
http.createServer((q, r) => { const f = path.join(__dirname, '..', q.url.split('?')[0] === '/' ? 'index.html' : q.url.split('?')[0]); fs.readFile(f, (e, b) => { r.writeHead(e ? 404 : 200, { 'Content-Type': f.endsWith('.js') ? 'text/javascript' : 'text/html' }); r.end(b); }); }).listen(8802, async () => {
  const b = await chromium.launch(), ctx = await b.newContext({ ...devices['iPhone 13'] }), p = await ctx.newPage();
  p.on('pageerror', e => { console.error('ERR', e.message); process.exit(1); });
  const today = new Date(Date.now() - new Date().getTimezoneOffset() * 6e4).toISOString().slice(0, 10), [y, m] = today.split('-').map(Number);
  const prevM = m === 1 ? `${y - 1}-12` : `${y}-${String(m - 1).padStart(2, '0')}`;
  const tx = (id, date, type, major, content, amount, pay = '현대카드') => ({ id, date, time: '', type, major, minor: '', content, pay, amount, memo: '' });
  const items = [
    tx('a', prevM + '-25', '지출', '쇼핑', '가짜가맹점', 250000), // 지난달 결제
    tx('b', today, '환불', '미분류', '가짜가맹점 취소', 250000), // 이번 달 취소 문자 (분류 규칙이 없어 미분류)
    tx('c', today, '지출', '식비', '점심', 30000, '롯데카드'),
    tx('d', today, '환불', '식비', '모르는곳 취소', 5000, '국민카드'), // 짝 없는 취소는 그대로 차감
  ];
  await ctx.addInitScript(() => { if (!localStorage.getItem('cfg')) { localStorage.setItem('startSec', '"money"'); localStorage.setItem('cfg', JSON.stringify({ url: 'https://script.google.com/macros/s/x/exec', token: 'pw1' })); } });
  await p.route('https://script.google.com/**', rt => { const q = rt.request();
    rt.fulfill({ contentType: 'application/json', body: JSON.stringify(q.method() === 'POST' ? { ok: true, wrote: true } : { ok: true, full: true, items, meta: { cats: [['식비', ''], ['쇼핑', ''], ['미분류', '']], budgets: { 식비: 100000, 쇼핑: 300000 }, payments: [], rules: [], recurring: [] } }) }); });
  await p.goto('http://localhost:8802/'); await p.waitForTimeout(1500);
  const budgets = await p.textContent('#budgets');
  assert.doesNotMatch(budgets, /-\s*250,000|미분류/, 'no negative 미분류 row this month: ' + budgets);
  assert.match(budgets, /식비[\s\S]*25,000원/, 'unpaired refund still subtracts');
  assert.match(await p.textContent('#exp'), /25,000/);
  assert.match(await p.textContent('#recent'), /가짜가맹점 취소/, 'refund still listed on its real date');
  // 달력·내역 화면의 이번 달 지출 합계도 같은 계산 (점심 30,000 - 짝 없는 취소 5,000)
  await p.evaluate(() => { show('cal'); }); await p.waitForTimeout(400);
  assert.match(await p.textContent('#calMonthTitle'), /지출 25,000원/, 'calendar month total');
  await p.evaluate(() => { show('list'); }); await p.waitForTimeout(400);
  assert.match(await p.textContent('#listInfo'), /지출 25,000원/, 'list month total');
  await p.evaluate(() => { show('home'); }); await p.waitForTimeout(200);
  // 지난달로 가면 결제와 취소가 서로 지워져 쇼핑 0원
  await p.evaluate(v => { $('#month').value = v; render(); }, prevM); await p.waitForTimeout(400);
  assert.doesNotMatch(await p.textContent('#budgets'), /쇼핑[\s\S]*250,000원/, 'paired refund cancels the purchase in its own month');
  // 정리 함수 직접 확인
  const pairs = await p.evaluate(() => [...refundPairs()].map(([r, e]) => r.id + '>' + e.id));
  assert.deepEqual(pairs, ['b>a']);
  console.log('REFUND BUDGET OK'); await b.close(); process.exit(0); });
