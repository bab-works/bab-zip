// 친구 접속코드: 초대 → 친구는 가계부 못 봄, 취미 기록·습관은 친구마다 따로, 「함께한 사람」 태그는 서로의 앱에 같이 보임
const fs = require('fs'), vm = require('vm'), path = require('path'), assert = require('assert');
class Sheet {
  constructor(rows) { this.d = rows.map(r => [...r]); }
  cell(r, c) { const v = (this.d[r - 1] || [])[c - 1]; return v == null ? '' : v; }
  set(r, c, v) { if (typeof v === 'string' && v.startsWith("'")) v = v.slice(1); while (this.d.length < r) this.d.push([]); this.d[r - 1][c - 1] = v; }
  getRange(r, c, nr = 1, nc = 1) {
    const s = this;
    return { getValues: () => Array.from({ length: nr }, (_, i) => Array.from({ length: nc }, (_, j) => s.cell(r + i, c + j))),
      setValues: v => v.forEach((row, i) => row.forEach((x, j) => s.set(r + i, c + j, x))),
      getFormulas: () => Array.from({ length: nr }, () => Array(nc).fill('')), getValue: () => s.cell(r, c), setValue: x => s.set(r, c, x) };
  }
  getMaxRows() { return 1000 } getMaxColumns() { return 40 } insertRowsAfter() {} insertColumnsAfter() {}
  getLastColumn() { return Math.max(1, ...this.d.map(r => (r || []).length)); }
  getLastRow() { let l = 0; this.d.forEach((r, i) => { if (r && r.some(x => x !== '' && x != null)) l = i + 1; }); return l; }
  deleteRow(r) { this.d.splice(r - 1, 1); }
  appendRow(v) { const r = this.getLastRow() + 1; v.forEach((x, j) => this.set(r, j + 1, x)); }
}
const tabs = {}, props = {}; let uid = 0;
const ctx = {
  SpreadsheetApp: { getActiveSpreadsheet: () => ({ getSheetByName: n => tabs[n] || null, insertSheet: n => (tabs[n] = new Sheet([])), getSpreadsheetTimeZone: () => 'Asia/Seoul' }), flush() {} },
  ContentService: { MimeType: { JSON: 1 }, createTextOutput: s => ({ setMimeType: () => s }) },
  LockService: { getScriptLock: () => ({ waitLock() {}, releaseLock() {} }) },
  PropertiesService: { getScriptProperties: () => ({ getProperty: k => props[k] ?? null, setProperty: (k, v) => { props[k] = v; } }) },
  Utilities: { getUuid: () => String(++uid).padStart(8, '0') + '-cccc-dddd-eeee-ffffffffffff', formatDate: d => d.toISOString().slice(0, 10),
    DigestAlgorithm: { SHA_256: 'sha256' }, computeDigest: (a, t) => [...require('crypto').createHash('sha256').update(t).digest()], base64Encode: b => Buffer.from(b).toString('base64') },
};
vm.createContext(ctx);
vm.runInContext(fs.readFileSync(path.join(__dirname, '../apps-script/Code.gs'), 'utf8').replace(/^const TOKEN = .*$/m, "const TOKEN = 'owner-pw';"), ctx);
// 주인 시트의 취미 탭들 (setupSheet가 만드는 제목 줄 그대로)
const TABS = vm.runInContext('TABS_', ctx), LISTS = vm.runInContext('LISTS', ctx);
Object.values(LISTS).filter(c => !c.create).forEach(c => { tabs[c.tab] = new Sheet(TABS[c.tab]); });
const get = (token, what, extra = {}) => JSON.parse(ctx.doGet({ parameter: { token, what, ...extra } }));
const post = (token, o) => JSON.parse(ctx.doPost({ postData: { contents: JSON.stringify({ token, ...o }) } }));
const OWNER = 'owner-pw';

// 주인: 이름 정하고 친구 초대 → 접속코드
assert.equal(post(OWNER, { action: 'setName', name: '나리' }).ok, true);
const inv = post(OWNER, { action: 'invite', name: '민지' }); assert.equal(inv.ok, true); assert.match(inv.code, /^f[0-9a-f]{11}$/);
const MJ = inv.code, JH = post(OWNER, { action: 'invite', name: '준호' }).code;
assert.equal(post(OWNER, { action: 'invite', name: '민지' }).ok, false, 'duplicate name');
assert.equal(post(OWNER, { action: 'invite', name: '김 민지' }).ok, false, 'no spaces (tags split on spaces)');
assert.deepEqual(get(OWNER, 'me').people, ['나리', '민지', '준호']);
assert.deepEqual([get(MJ, 'me').role, get(MJ, 'me').name], ['friend', '민지']);
assert.equal(get(MJ, 'me').friends, undefined, 'friends cannot see others’ codes');
assert.equal(get('nope-code-1', 'me').ok, false);

// 친구는 가계부 금지 (읽기·쓰기·초대)
assert.match(get(MJ, undefined).error, /가계부/); assert.match(get(MJ, 'summary').error, /가계부/);
assert.equal(post(MJ, { action: 'save', item: { id: 'x', date: '2026-11-16', type: '지출', major: '식비', amount: 1 } }).ok, false);
assert.equal(post(MJ, { action: 'invite', name: '해커' }).ok, false);

// 친구 기록은 친구 것만 + 일부만 바꿔도 나머지 유지
assert.equal(post(MJ, { action: 'listSave', list: 'escape', item: { id: 'e1', theme: '오시리스', shop: '서울이스케이프룸', with: '나리, 준호', date: '2026-11-15' } }).ok, true);
assert.equal(post(MJ, { action: 'listSave', list: 'escape', item: { id: 'e1', theme: '오시리스', rating: '😍' } }).ok, true);
assert.equal(post(MJ, { action: 'listSave', list: 'book', item: { id: 'b1', title: '페스트', author: '카뮈' } }).ok, true);
const mj = get(MJ, 'lists').lists;
assert.deepEqual([mj.escape.length, mj.escape[0].with, mj.escape[0].rating, mj.book[0].title], [1, '나리, 준호', '😍', '페스트']);
assert.equal(get(JH, 'lists').lists.book.length, 0, 'friends do not see each other’s own lists');

// 태그: 민지가 「나리, 준호」와 간 방탈출 → 나리(주인)·준호 앱에 읽기 전용으로
const ownerEsc = get(OWNER, 'lists').lists.escape.find(i => i.shared);
assert.deepEqual([ownerEsc.theme, ownerEsc.shared, ownerEsc.id], ['오시리스', '민지', 's:' + MJ + ':e1']);
// 게스트끼리는 아직 친구가 아니라 준호 앱엔 안 보이고, 준호 태그 칩에도 민지가 없음
assert.equal(get(JH, 'lists').lists.escape.length, 0, 'not friends → tag not shown');
assert.deepEqual(get(JH, 'me').people, ['준호', '나리'], 'tag chips: me + friends only');
// 친구 신청 → 받은 쪽 수락 → 친구
assert.equal(post(MJ, { action: 'friendRequest', name: '없는사람' }).ok, false);
assert.deepEqual(post(MJ, { action: 'friendRequest', name: '준호' }).social.outgoing, ['준호']);
assert.deepEqual(get(JH, 'me').social.incoming, ['민지']);
assert.deepEqual(post(JH, { action: 'friendAccept', name: '민지' }).social.friends.map(f => f.name).sort(), ['나리', '민지']);
assert.deepEqual(get(MJ, 'me').social.incoming, []);
assert.equal(get(JH, 'lists').lists.escape[0].shared, '민지');
assert.equal(post(OWNER, { action: 'listSave', list: 'escape', item: { id: ownerEsc.id, theme: 'x' } }).ok, false, 'cannot edit someone else’s record');
assert.equal(post(JH, { action: 'listSave', list: 'escape', item: { id: ownerEsc.id, theme: 'x' } }).ok, false);
// 주인이 민지를 태그한 기록 → 민지 앱에
assert.equal(post(OWNER, { action: 'listSave', list: 'movie', item: { id: 'm1', title: '파묘', with: '민지' } }).ok, true);
const mjMovie = get(MJ, 'lists').lists.movie; assert.deepEqual(mjMovie.map(i => [i.title, i.shared]), [['파묘', '나리']]);
assert.equal(get(JH, 'lists').lists.movie.length, 0, 'not tagged → not shown');

// 친구 습관 (틱틱 없이)
assert.equal(post(MJ, { action: 'habitAdd', habitId: 'h1234abcd', name: '물 마시기', icon: '💧', color: '#3182f6' }).ok, true);
assert.equal(post(MJ, { action: 'habitCheck', habitId: 'h1234abcd', stamp: 20261116, done: true }).ok, true);
let h = get(MJ, 'habits').habits; assert.deepEqual([h.length, h[0].name, h[0].icon, h[0].done, h[0].local], [1, '물 마시기', '💧', [20261116], true]);
post(MJ, { action: 'habitCheck', habitId: 'h1234abcd', stamp: 20261116, done: false }); assert.deepEqual(get(MJ, 'habits').habits[0].done, []);
assert.equal(get(JH, 'habits').habits.length, 0, 'habits are per code');
assert.equal(post(JH, { action: 'habitCheck', habitId: 'h1234abcd', stamp: 20261116, done: true }).ok, false, 'cannot check someone else’s habit');
post(MJ, { action: 'habitDelete', habitId: 'h1234abcd' }); assert.equal(get(MJ, 'habits').habits.length, 0);

// 로그인: 주인은 이름 + 시트 비밀번호, 친구는 짧은 초대 링크(비밀번호 없음)로 들어와서 비밀번호를 정한 뒤 이름 + 비밀번호
assert.match(post(undefined, { action: 'login', name: '나리', password: OWNER }).token, /^so\./, 'login gives a session, never the password');
assert.equal(post(undefined, { action: 'login', name: '남', password: OWNER }).ok, false, 'owner name must match');
assert.match(post(undefined, { action: 'login', name: '나리', password: 'x' }).error, /맞지 않아요/);
const mjInv = get(OWNER, 'me').friends.find(f => f.name === '민지').invite; assert.match(mjInv, /^i[0-9a-f]{9}$/);
assert.notEqual(mjInv, MJ, 'invite id is not the access code');
const red = post(undefined, { action: 'redeem', invite: mjInv }); assert.deepEqual([red.token, red.name, red.hasPassword], [MJ, '민지', true]);
assert.equal(post(undefined, { action: 'redeem', invite: 'i000000000' }).ok, false);
assert.equal(post(undefined, { action: 'login', name: '민지', password: MJ }).ok, false, 'access code alone is not a password');
assert.equal(post(undefined, { action: 'login', name: '민지', password: '1234' }).token, MJ, 'first password is 1234');
assert.equal(post(MJ, { action: 'setPassword', password: 'cat1' }).ok, true);
assert.equal(post(undefined, { action: 'login', name: '민지', password: 'cat1' }).token, MJ);
assert.equal(tabs['친구'].d.some(r => r.includes('cat1')), false, 'password stored hashed');
assert.equal(post(MJ, { action: 'setPassword', password: 'ab' }).ok, false, 'too short');
// 중복 없애기: 주인이 혼자 먼저 기록해 둔 테마를 민지가 뒤늦게 태그 → 한 줄만, 민지 평가는 주인 기록에 붙음
assert.equal(post(OWNER, { action: 'listSave', list: 'escape', item: { id: 'o1', theme: '사라진 목격자', rating: '🙂', date: '2026-11-01' } }).ok, true);
assert.equal(post(MJ, { action: 'listSave', list: 'escape', item: { id: 'e2', theme: '사라진  목격자', rating: '😍', review: '최고', with: '나리' } }).ok, true);
const twice = get(OWNER, 'lists').lists.escape.filter(i => i.theme.replace(/\s/g, '') === '사라진목격자');
assert.equal(twice.length, 1, 'no duplicate'); assert.deepEqual([twice[0].rating, twice[0].others], ['🙂', [{ name: '민지', rating: '😍', review: '최고' }]]);
// 친구 집: 공개한 것만, 친구만 / 함께한 사람은 안 보임
assert.equal(post(MJ, { action: 'setPub', list: 'escape', id: 'e1', on: true }).ok, true);
assert.equal(post(MJ, { action: 'setHouse', icon: 'c3', intro: '방탈출 좋아해요' }).ok, true);
assert.equal(get(MJ, 'lists').lists.escape.find(i => i.id === 'e1').pub, true);
const hs = get(JH, 'house', { name: '민지' }).house;
assert.deepEqual([hs.name, hs.icon, hs.intro, hs.items.escape.map(i => i.theme), hs.items.escape[0].with], ['민지', 'c3', '방탈출 좋아해요', ['오시리스'], undefined]);
assert.equal(get(OWNER, 'house', { name: '민지' }).house.items.escape.length, 1, 'owner is friends with invited guests');
// 한 번에: 여러 개 공개 / 여러 개 저장·삭제
post(MJ, { action: 'listSave', list: 'movie', item: { id: 'mv1', title: 'A' } }); post(MJ, { action: 'listSave', list: 'movie', item: { id: 'mv2', title: 'B' } });
assert.equal(post(MJ, { action: 'setPub', list: 'movie', ids: ['mv1', 'mv2', 'mv1'], on: true }).ok, true);
assert.deepEqual(get(OWNER, 'house', { name: '민지' }).house.items.movie.map(i => i.title).sort(), ['A', 'B']);
assert.equal(post(MJ, { action: 'setPub', list: 'movie', ids: ['mv1', 'mv2'], on: false }).ok, true);
assert.equal(get(OWNER, 'house', { name: '민지' }).house.items.movie.length, 0);
assert.equal(post(MJ, { action: 'bulk', ops: [{ action: 'listSave', list: 'movie', item: { id: 'mv1', title: 'A', rating: '😍' } }, { action: 'listDelete', list: 'movie', id: 'mv2' }] }).ok, true);
assert.deepEqual(get(MJ, 'lists').lists.movie.filter(i => !i.shared).map(i => [i.title, i.rating]), [['A', '😍']]);
assert.equal(post(MJ, { action: 'bulk', ops: [{ action: 'listDelete', list: 'escape', id: 's:owner:x' }] }).ok, false, 'cannot bulk-touch shared');
assert.equal(post(OWNER, { action: 'bulk', ops: [{ action: 'listSave', list: 'escape', item: { id: 'o1', theme: '사라진 목격자', result: '성공' } }] }).ok, true);
assert.equal(get(OWNER, 'lists').lists.escape.find(i => i.id === 'o1').result, '성공');
// 친구 끊기 → 집도 태그도 안 보임
assert.equal(post(JH, { action: 'friendRemove', name: '민지' }).ok, true);
assert.equal(get(JH, 'house', { name: '민지' }).ok, false); assert.equal(get(JH, 'lists').lists.escape.length, 0);
post(MJ, { action: 'setPub', list: 'escape', id: 'e1', on: false }); assert.equal(get(OWNER, 'house', { name: '민지' }).house.items.escape.length, 0);
// 주인 비밀번호 바꾸기 → 새 토큰으로만
assert.match(post(OWNER, { action: 'setPassword', current: 'wrong', password: 'newpw123' }).error, /지금 비밀번호/, 'needs the current password');
assert.match(post(OWNER, { action: 'setPassword', current: OWNER, password: 'short' }).error, /8자/);
const np = post(OWNER, { action: 'setPassword', current: OWNER, password: 'newpw123' }); assert.match(np.token, /^so\./);
assert.equal(get(OWNER, 'me').ok, false); assert.equal(get('newpw123', 'me').role, 'owner'); assert.equal(get(np.token, 'me').role, 'owner');
assert.equal(post(np.token, { action: 'setPassword', current: 'newpw123', password: OWNER }).ok, true); // 원래대로

// 초대 취소 → 그 코드는 더 못 씀
post(OWNER, { action: 'uninvite', code: JH }); assert.equal(get(JH, 'lists').ok, false);
props.FRIEND_MODE='freeze';
assert.equal(post(MJ,{action:'listDelete',list:'book',id:'test'}).retry,true);
props.FRIEND_MODE='worker';
const forwarded=[];
ctx.UrlFetchApp={fetch:(_,options)=>{
 const body=JSON.parse(options.payload); forwarded.push({body,headers:options.headers});
 return {getResponseCode:()=>200,getContentText:()=>JSON.stringify({ok:true,wrote:true,role:'friend',name:'가짜'})};
}};
assert.equal(get(MJ,'me').role,'friend');
assert.equal(post(MJ,{action:'listSave',list:'book',item:{id:'test'}}).ok,true);
assert.equal(forwarded.at(-1).body.token,MJ);
assert.equal(get(MJ,'summary').ok,false);
assert.equal(post(MJ,{action:'promoteSnapshot'}).ok,false);
post(OWNER,{action:'invite',name:'가짜'});
assert.equal(forwarded.at(-1).body.token,undefined);
assert.ok(forwarded.at(-1).headers.Authorization);
// 분류 열(영화 구분·장르, 방탈출 장르, 보드게임 분류)은 처음 저장할 때 탭 오른쪽 끝에 생기고, 기존 열은 그대로
{
  const before = tabs['영화 기록'].d[0].slice();
  ctx.listSave_('movie', { id: 'mv1', title: '가짜 영화', mtype: '시리즈', genre: 'SF' });
  assert.deepEqual(tabs['영화 기록'].d[0], [...before, '구분', '장르']);
  const mr = ctx.listRead_('movie').find(x => x.id === 'mv1'); assert.deepEqual([mr.title, mr.mtype, mr.genre], ['가짜 영화', '시리즈', 'SF']);
  ctx.listSave_('escape', { id: 'es1', theme: '가짜 테마', genre: '공포' }); assert.equal(ctx.listRead_('escape').find(x => x.id === 'es1').genre, '공포');
  ctx.listSave_('board', { id: 'bd1', name: '가짜 보드게임', kind: '보드게임', genre: '머더미스터리' }); assert.equal(ctx.listRead_('board').find(x => x.id === 'bd1').genre, '머더미스터리');
  ctx.listSave_('movie', { id: 'mv2', title: '분류 없음' }); assert.equal(tabs['영화 기록'].d[0].filter(x => x === '장르').length, 1, 'column made once');
}
// 주인 출입증(세션): 로그인 → so.…, 쓸 때마다 30일 연장, 30일 넘게 안 쓰면 끝, 7일 넘으면 새것으로, 로그아웃·모든 기기·비밀번호 변경은 즉시 끝
{
  const H = t => require('crypto').createHash('sha256').update(t).digest('hex'), S = () => JSON.parse(props.SESSIONS || '{}');
  // (이 테스트 앞부분이 다른 모드로 바꿔 놨을 수 있어서 시트 모드로 로그인)
  props.FRIEND_MODE = ''; props.OWNER_NAME = '나리';
  const login = pw => post(undefined, { action: 'login', name: '나리', password: pw });
  const t1 = login('owner-pw').token; assert.match(t1, /^so\.[0-9a-f]{64}$/);
  assert.ok(!props.SESSIONS.includes(t1) && !props.SESSIONS.includes('owner-pw'), 'only hashes are stored');
  assert.equal(get(t1, 'me').role, 'owner');
  // 슬라이딩: 남은 기간이 하루 넘게 줄었으면 쓸 때 다시 30일
  let s = S(); s[H(t1)].e = Date.now() + 3 * 864e5; props.SESSIONS = JSON.stringify(s);
  get(t1, 'summary'); assert.ok(S()[H(t1)].e > Date.now() + 29 * 864e5, 'use pushes expiry to 30 days');
  s = S(); s[H(t1)].e = Date.now() - 1; props.SESSIONS = JSON.stringify(s);
  assert.equal(get(t1, 'me').ok, false, '30 days unused → signed out');
  // 7일 넘은 출입증: 앱을 열 때(me) 새것, 예전 것은 2분만
  const t2 = login('owner-pw').token; s = S(); s[H(t2)].c = Date.now() - 8 * 864e5; props.SESSIONS = JSON.stringify(s);
  const t3 = get(t2, 'me').token; assert.match(t3, /^so\./); assert.notEqual(t3, t2);
  assert.ok(S()[H(t2)].e <= Date.now() + 120e3, 'old one lives 2 more minutes'); assert.equal(get(t2, 'lists').ok, true);
  assert.equal(get(t2, 'me').token, undefined, 'old one is not rotated twice'); assert.ok(S()[H(t2)].e <= Date.now() + 120e3, 'nor extended');
  assert.equal(get(t3, 'me').token, undefined, 'fresh token not rotated again');
  // 로그아웃: 그 기기만
  const t4 = login('owner-pw').token;
  post(t4, { action: 'logout' }); assert.equal(get(t4, 'me').ok, false); assert.equal(get(t3, 'me').role, 'owner', 'other devices stay');
  // 예전 앱이 들고 있던 비밀번호 → 출입증으로 바꾸기 (기존 비밀번호 그대로)
  const t5 = post(undefined, { action: 'session', token: 'owner-pw' }).token; assert.match(t5, /^so\./);
  assert.equal(post(undefined, { action: 'session', token: 'wrong' }).ok, false);
  // 모든 기기에서 로그아웃
  post(t5, { action: 'logoutAll' }); assert.equal(get(t3, 'me').ok, false); assert.equal(get(t5, 'me').ok, false);
  // 비밀번호 변경: 모든 출입증 끝, 이 기기엔 새 출입증
  const t6 = login('owner-pw').token, t7 = login('owner-pw').token;
  const t8 = post(t6, { action: 'setPassword', current: 'owner-pw', password: 'new-pw-1' }).token;
  assert.match(t8, /^so\./); assert.equal(get(t6, 'me').ok, false); assert.equal(get(t7, 'me').ok, false); assert.equal(get(t8, 'me').role, 'owner');
  assert.equal(login('owner-pw').ok, false); assert.match(login('new-pw-1').token, /^so\./);
}
console.log('FRIENDS OK');
