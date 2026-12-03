// 앱은 시트 읽기를 POST 본문({read:1, what, …, token})으로 보냄 (출입증이 주소에 안 남게).
// 테스트의 가짜 시트는 예전처럼 주소(?token=…&what=…)를 보고 답하므로, 여기서 읽기 POST를 같은 뜻의 GET으로 바꿔서 넘겨 줌.
// 쓰는 법: 테스트 맨 위에서 require('./sheet-read') 한 번
const pw = require('playwright');
const asGet = rt => {
  const q = rt.request(); let b = null;
  try { b = q.method() === 'POST' && JSON.parse(q.postData()); } catch (e) {}
  if (!b || !b.read || b.action) return rt;
  const { read, token, ...rest } = b, u = new URL(q.url());
  u.searchParams.set('token', token); for (const [k, v] of Object.entries(rest)) u.searchParams.set(k, v);
  const fq = new Proxy(q, { get: (t, k) => k === 'method' ? () => 'GET' : k === 'url' ? () => u.href : ['postData', 'postDataJSON', 'postDataBuffer'].includes(k) ? () => null : typeof t[k] === 'function' ? t[k].bind(t) : t[k] });
  return new Proxy(rt, { get: (t, k) => k === 'request' ? () => fq : typeof t[k] === 'function' ? t[k].bind(t) : t[k] });
};
const wrap = proto => {
  if (proto.__sheetRead) return; proto.__sheetRead = true;
  const orig = proto.route;
  proto.route = function (url, h, o) { return orig.call(this, url, /script\.google/.test(String(url)) ? (rt, req) => h(asGet(rt), req && asGet(rt).request()) : h, o); };
};
const launch = pw.chromium.launch;
pw.chromium.launch = async function (...a) {
  const b = await launch.apply(this, a), ctx = await b.newContext(), pg = await ctx.newPage();
  wrap(Object.getPrototypeOf(pg)); wrap(Object.getPrototypeOf(ctx)); await ctx.close();
  return b;
};
module.exports = { asGet };
