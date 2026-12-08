const titles = new Map(
  Object.entries({
    book: "title",
    buy: "title",
    wish: "title",
    escape: "theme",
    board: "name",
    movie: "title",
    play: "title",
    escapeWant: "theme",
    boardWant: "name",
    movieWant: "title",
    playWant: "title",
  }),
);
const owner = "owner";
const separator = /[,·、/&+\s]+/;
class InputError extends Error {}
function check(ok, message = "입력값 오류") {
  if (!ok) throw new InputError(message);
}
const clip = (v, n) => String(v ?? "").slice(0, n);
const sha256hex = async (s) => [...new Uint8Array(await crypto.subtle.digest("SHA-256", new TextEncoder().encode(s)))].map((x) => x.toString(16).padStart(2, "0")).join("");
async function hash(code, pw) {
  const bytes = new TextEncoder().encode(code + ":" + pw);
  return btoa(
    String.fromCharCode(
      ...new Uint8Array(await crypto.subtle.digest("SHA-256", bytes)),
    ),
  );
}
// 비밀번호는 PBKDF2(SHA-256, 10만 번)로 저장. 예전 방식(SHA-256 한 번)은 로그인에 성공하면 바로 새 방식으로 바꿔 저장
const b64u = (u8) => btoa(String.fromCharCode(...u8)).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
async function pbkdf2(pw, salt) {
  const key = await crypto.subtle.importKey("raw", new TextEncoder().encode(pw), "PBKDF2", false, ["deriveBits"]);
  return b64u(new Uint8Array(await crypto.subtle.deriveBits({ name: "PBKDF2", hash: "SHA-256", salt: new TextEncoder().encode(salt), iterations: 100000 }, key, 256)));
}
async function makePw(pw) {
  const salt = b64u(crypto.getRandomValues(new Uint8Array(16)));
  return `p2$${salt}$${await pbkdf2(pw, salt)}`;
}
async function pwMatches(a, pw) {
  if (String(a.pw).startsWith("p2$")) { const [, salt, h] = a.pw.split("$"); return (await pbkdf2(pw, salt)) === h; }
  return (await hash(a.code, pw)) === a.pw;
}
// 출입증(세션): 친구 sf. / 주인 so.(시트가 만들어 알려 줌, 여기선 책·영화 검색만)
// 슬라이딩: 쓸 때마다 마지막 사용 + 30일로 연장(쓰기는 하루 한 번). 30일 넘게 안 쓰면 끝. 7일 넘은 출입증은 앱을 열 때 새것으로 교체
const SESSION_SEC = 30 * 86400, ROTATE_SEC = 7 * 86400, GRACE_SEC = 120;
// 예전 앱이 들고 있는 접속코드는 이날까지만 받음 (그 전에 앱이 알아서 출입증으로 바꿈)
const LEGACY_UNTIL = Date.parse("2027-01-01T00:00:00+09:00") / 1000;
async function newSession(env, person, now) {
  const token = "sf." + b64u(crypto.getRandomValues(new Uint8Array(32)));
  await env.DB.batch([
    env.DB.prepare("DELETE FROM sessions WHERE expires<?").bind(now),
    env.DB.prepare("INSERT INTO sessions(hash,person,expires,created) VALUES(?,?,?,?)").bind(await sha256hex(token), person, now + SESSION_SEC, now),
  ]);
  return token;
}
const friendsQuery = `SELECT a.id,a.name,coalesce(h.icon,'') icon,coalesce(h.intro,'') intro,coalesce(ph.key,'') photo
 FROM accounts a LEFT JOIN houses h ON h.person=a.id LEFT JOIN photos ph ON ph.person=a.id
 WHERE a.id<>?1 AND (a.id='owner' OR ?1='owner' OR EXISTS
 (SELECT 1 FROM relations r WHERE r.accepted AND ((r.sender=?1 AND r.recipient=a.id) OR (r.recipient=?1 AND r.sender=a.id))))`;

// 프로필 그림 고르기: '' = 기본 인물, 'i:아이콘' = 하트 아이콘 그림, 'photo' = 올린 사진
const avatarChoice = (v) => { v = String(v || ""); return v === "photo" || /^i:[a-z0-9]{1,8}$/.test(v) ? v : ""; };

// TMDB 장르 번호 → 앱 장르 (영화·시리즈 공통, 앱 MOVIE_GENRES와 같은 이름). 맨 앞 장르 하나만
const TMDB_GENRE = { 28: "액션", 12: "모험", 16: "애니메이션", 35: "코미디", 80: "범죄", 99: "다큐멘터리", 18: "드라마", 10751: "가족", 14: "판타지", 36: "역사",
  27: "공포", 10402: "음악", 9648: "미스터리", 10749: "로맨스", 878: "SF", 10770: "드라마", 53: "스릴러", 10752: "전쟁", 37: "서부",
  10759: "액션", 10762: "가족", 10763: "다큐멘터리", 10764: "리얼리티", 10765: "SF", 10766: "드라마", 10767: "리얼리티", 10768: "전쟁" };
async function movieSearch(env, query) {
  const url = new URL("https://api.themoviedb.org/3/search/multi");
  const q = clip(query, 80).trim();
  if (q.length < 2) return { movies: [] };
  url.search = new URLSearchParams({
    query: q,
    language: "ko-KR",
    include_adult: "false",
  });
  if (!env.TMDB_READ_TOKEN)
    throw new InputError("영화 검색 연결 설정이 필요해요");
  const response = await fetch(url, {
    headers: {
      Authorization: "Bearer " + env.TMDB_READ_TOKEN,
      Accept: "application/json",
    },
    redirect: "manual",
    signal: AbortSignal.timeout(10000),
  });
  if (!response.ok)
    return {
      ok: false,
      retry: true,
      error:
        response.status === 429
          ? "영화 검색이 몰렸어요. 잠시 후 다시 검색해 주세요"
          : "영화 정보를 불러오지 못했어요",
    };
  const { results } = await response.json();
  const movies = results
    .filter(
      (r) =>
        ["movie", "tv"].includes(r.media_type) &&
        !r.adult &&
        (r.title || r.name),
    )
    .sort(
      (a, b) =>
        Number(b.media_type === "movie") - Number(a.media_type === "movie"),
    )
    .slice(0, 20)
    .map((r) => ({
      title: r.title || r.name,
      type: r.media_type === "movie" ? "영화" : "시리즈",
      genre: (r.genre_ids || []).map((g) => TMDB_GENRE[g]).find(Boolean) || "",
      year: (r.release_date || r.first_air_date || "").slice(0, 4),
      image: /^\/[a-zA-Z0-9_-]+\.(jpg|png|webp)$/.test(r.poster_path)
        ? "https://image.tmdb.org/t/p/w185" + r.poster_path
        : "",
    }));
  return { movies, source: "tmdb" };
}

// 책: 카카오 도서 검색 (REST 키 KAKAO_REST_KEY = 깃허브 비밀값 → 배포 때 Worker 비밀값). 키가 없거나 실패하면 ok:false → 시트(알라딘)가 대신 찾음
async function bookSearch(env, query) {
  const q = clip(query, 80).trim();
  if (q.length < 2) return { books: [] };
  if (!env.KAKAO_REST_KEY) return { ok: false, retry: true, error: "책 검색 연결 설정이 필요해요" };
  const url = new URL("https://dapi.kakao.com/v3/search/book");
  url.search = new URLSearchParams({ query: q, size: "20" });
  const response = await fetch(url, {
    headers: { Authorization: "KakaoAK " + env.KAKAO_REST_KEY },
    redirect: "manual",
    signal: AbortSignal.timeout(8000),
  }).catch(() => null);
  if (!response?.ok) return { ok: false, retry: true, error: "책 정보를 불러오지 못했어요" };
  const { documents = [] } = await response.json();
  const books = documents
    .filter((d) => d.title)
    .map((d) => ({
      title: d.title,
      author: (d.authors || []).join(", "),
      image: /^https:\/\//.test(d.thumbnail || "") ? d.thumbnail : "",
      publisher: d.publisher || "",
      year: (d.datetime || "").slice(0, 4),
    }));
  return { books, source: "kakao" };
}

// ── 카드 결제 문자 → 가계부 ──
// 단축어가 「승인」(또는 「취소」) 문자를 그대로 보내면 해석해서 sms_inbox에 저장. 시트(Apps Script)가 smsPull로 가져가 거래 탭에 씀
// 단축어 열쇠: 열쇠 자체는 저장소에 두지 않고 SHA-256만 둠 (긴 무작위 값이라 거꾸로 알아낼 수 없음). 바꾸려면 새 열쇠의 해시로 교체
const SMS_HOOK_SHA = "354b2bde9f3adf6a418e5bfce9ee0199a4e0aa9e0e66a65a560123bc668c043f";
// 디깅(digging-me.vercel.app)에도 같은 결제 문자를 바로 복제합니다 (1초 안쪽).
// 단축어 열쇠(Authorization)를 그대로 넘겨 디깅이 같은 해시로 확인하고, 주소가 바뀌면 env.DIGGING_SMS_URL 로 덮어씁니다.
const DIGGING_SMS_URL = "https://digging-me.vercel.app/api/sms";
function mirrorToDigging(env, text, authorization, ctx) {
  const target = env.DIGGING_SMS_URL === "" ? "" : env.DIGGING_SMS_URL || DIGGING_SMS_URL;
  if (!target) return null;
  const task = fetch(target, {
    method: "POST",
    headers: { "Content-Type": "application/json", ...(authorization ? { Authorization: authorization } : {}) },
    body: JSON.stringify({ text }),
    signal: AbortSignal.timeout(8000),
  }).then((r) => r.text()).catch(() => null);
  if (ctx && typeof ctx.waitUntil === "function") ctx.waitUntil(task); // 하트 응답을 기다리게 하지 않습니다
  return task;
}
// 결제 문구를 걷어 낸 나머지 말 = 가맹점. 「[현대카드] 홍*동님 11/08 샘플 / 클리닉 사용 2,750,000원 취소처리」 → 「샘플 클리닉」
// 이름이 두 줄로 끊겨 오는 취소·자동납부 문자에서 한 줄만 보면 가맹점을 못 찾기 때문
const SMS_NOISE = [/\[[^\]]*\]/g, /\S*\*\S*/g, /(?:^|\s)(?:KB)?(?:현대|롯데|국민)\s*(?:카드|M|네이버|체크)\d*/g,
  /\d{1,2}\/\d{1,2}(?:\s+\d{1,2}:\d{2})?/g, /누적\s*[\d,]+원/g, /[\d,]+\s*원/g, /\d{1,2}\s*개월/g,
  /자동납부|해외승인|승인|취소\s*(?:처리|완료)?|일시불|할부|되었습니다|사용\s*금액|사용/g];
const cleanMerchant = (text) => SMS_NOISE.reduce((s, r) => s.replace(r, " "), text).replace(/\s+/g, " ").trim();
// 카드사별 문자 모양 (롯데·현대·국민). 이름·카드번호는 쓰지 않고 날짜·시간·금액·가맹점·할부·취소만 뽑음
export function parseSms(text, now = new Date()) {
  const lines = String(text || "").split(/\r?\n/).map((l) => l.replace(/\s+/g, " ").trim())
    .filter((l) => l && !/^\[?Web발신\]?$/.test(l) && l !== "제목없음");
  const t = lines.join("\n");
  const card = /롯데/.test(t) ? "롯데" : /현대/.test(t) ? "현대" : /KB|국민/.test(t) ? "국민" : "";
  if (!card || !/승인|취소/.test(t)) return null;
  const cancel = /취소/.test(t);
  const noTotal = t.replace(/누적\s*[\d,]+원/g, "");
  const fx = noTotal.match(/\b(USD|JPY|EUR|CNY|GBP|HKD|TWD|SGD|THB|VND|AUD|CAD|CHF|PHP)\s*([\d,]+(?:\.\d+)?)/);
  const won = noTotal.match(/([\d,]+)원/);
  const amount = won ? Number(won[1].replace(/,/g, "")) : 0;
  if (!fx && !(amount > 0)) return null;
  const inst = Number((noTotal.match(/(\d{1,2})개월/) || [])[1] || 0);
  // 날짜+시각, 취소 문자처럼 날짜만, 둘 다 없으면 오늘
  const kst = new Date(now.getTime() + 9 * 3600e3), dt = t.match(/(\d{1,2})\/(\d{1,2})\s+(\d{1,2}):(\d{2})/)
    || t.match(/(?:^|\s)(0?[1-9]|1[0-2])\/(0?[1-9]|[12]\d|3[01])(?=\s|$)/);
  let year = kst.getUTCFullYear(), month = dt ? +dt[1] : kst.getUTCMonth() + 1, day = dt ? +dt[2] : kst.getUTCDate();
  if (month > kst.getUTCMonth() + 2) year--; // 12월 결제 문자를 1월에 받은 경우
  const pad = (n) => String(n).padStart(2, "0");
  const date = `${year}-${pad(month)}-${pad(day)}`, time = dt?.[3] ? `${pad(dt[3])}:${dt[4]}` : `${pad(kst.getUTCHours())}:${pad(kst.getUTCMinutes())}`;
  // 가맹점: 현대·국민은 날짜 줄 다음 줄, 롯데는 첫 줄, 자동납부·취소는 결제 문구를 뺀 나머지 말 (두 줄로 끊긴 이름도 이어 붙임)
  const at = lines.findIndex((l) => /\d{1,2}\/\d{1,2}\s+\d{1,2}:\d{2}/.test(l)), next = lines[at + 1] || "";
  let merchant = at >= 0 && next && !/^누적/.test(next) ? next
    : card === "롯데" ? lines[0]
    : cleanMerchant(t);
  merchant = merchant.replace(/^\[[^\]]*\]\s*/, "").replace(/\s*(?:승인\s*)?취소\s*(?:처리|완료|승인)?\s*$/, "").trim().slice(0, 60); // 「가맹점 취소처리」 → 가맹점 (원래 결제와 이름이 같아야 짝지음)
  return { card, type: cancel ? "환불" : "지출", amount: fx ? 0 : amount, currency: fx ? fx[1] : "", foreign: fx ? Number(fx[2].replace(/,/g, "")) : 0,
    inst: inst >= 2 ? inst : 0, date, time, merchant: merchant || `${card}카드` };
}
// 해외 결제: 그날 환율로 원화 (유럽중앙은행 기준 공개 환율). 실패하면 0 → 다음에 다시
async function toKrw(p) {
  if (!p.currency || p.amount) return p;
  const r = await fetch(`https://api.frankfurter.app/latest?from=${p.currency}&to=KRW`, { signal: AbortSignal.timeout(5000) }).catch(() => null);
  const rate = r?.ok ? (await r.json())?.rates?.KRW : 0;
  return rate ? { ...p, amount: Math.round(p.foreign * rate), rate } : p;
}
async function smsHook(env, request, ctx) {
  const key = (request.headers.get("Authorization") || "").replace(/^Bearer\s+/, "");
  check(key && (await sha256hex(key)) === (env.SMS_HOOK_SHA || SMS_HOOK_SHA), "열쇠가 맞지 않아요"); // 테스트는 env로 바꿔 끼움
  const b = await request.json(), text = clip(b?.text, 2000);
  const p = parseSms(text);
  check(p, "결제 문자가 아니에요");
  const id = "sms:" + (await sha256hex([p.card, p.type, p.date, p.time, p.amount, p.currency, p.foreign, p.merchant].join("|"))).slice(0, 24);
  const parsed = await toKrw(p);
  const r = await env.DB.prepare("INSERT OR IGNORE INTO sms_inbox (id, received, text, parsed) VALUES (?, ?, ?, ?)")
    .bind(id, Math.floor(Date.now() / 1000), text, JSON.stringify(parsed)).run();
  mirrorToDigging(env, text, request.headers.get("Authorization") || "", ctx);
  const m = await metaAll(env);
  if (m.active) await smsToLedger(env, m); // 가계부가 D1으로 옮겨졌으면 바로 거래로
  return { saved: r.meta.changes > 0, duplicate: r.meta.changes === 0, id,
    summary: `${parsed.card} ${parsed.type} ${parsed.currency ? parsed.currency + " " + parsed.foreign : parsed.amount.toLocaleString("ko-KR") + "원"} ${parsed.merchant}` };
}

// ── 가계부 (주인 전용, 2단계): 전환(active) 뒤엔 D1이 원본, 구글 시트는 한 시간마다 채우는 백업 ──
// 시트 Code.gs와 같은 규칙: 저장 검사(check_), 결제유형(카테고리 H:I), 할부 진행(L열 수식), 반복(runRecurring_), 문자(smsTx_), 위젯 요약(summary_)
const TYPES = ["지출", "수입", "환불", "이체"];
const LEDGER_READ = ["ledger", "summary"], LEDGER_WRITE = ["save", "delete", "recSave", "recDelete", "budget", "cardGoal", "widgetKey"];
const LEDGER_SERVICE = ["ledgerImport", "ledgerVerify", "ledgerActivate", "ledgerDeactivate", "ledgerMeta", "ledgerExport"];
const kst = () => new Date(Date.now() + 9 * 3600e3).toISOString(); // "2026-11-27T16:00…" (한국 시간)
const nextMonth = (m) => { const [y, mo] = m.split("-").map(Number); return mo === 12 ? `${y + 1}-01` : `${y}-${String(mo + 1).padStart(2, "0")}`; };
const daysIn = (m) => { const [y, mo] = m.split("-").map(Number); return new Date(Date.UTC(y, mo, 0)).getUTCDate(); };
// 취소 금액과 같은 결제: 금액이 같거나, 할부 한 달 치 × 개월 수가 같음 (반올림 차이는 개월 수 원까지). 바인드 값 2개(취소 금액)
const SAME_AMT = "(amount=? OR (inst>=2 AND abs(amount*inst-?)<=inst))";
const addDays = (d, n) => new Date(Date.parse(d + "T00:00:00Z") + n * 864e5).toISOString().slice(0, 10);
const t200 = (v, n = 200) => String(v ?? "").trim().slice(0, n);
const won = (v) => Math.round(Number(String(v ?? "").replace(/,/g, "")) || 0);
async function metaAll(env) {
  const o = {};
  for (const r of (await env.DB.prepare("SELECT key,value FROM ledger_meta").all()).results) o[r.key] = JSON.parse(r.value);
  return o;
}
const metaSet = (env, key, value) => env.DB.prepare("INSERT INTO ledger_meta(key,value) VALUES(?,?) ON CONFLICT(key) DO UPDATE SET value=excluded.value").bind(key, JSON.stringify(value));
const touched = (env) => metaSet(env, "ver", Date.now()); // 시트 백업이 바뀐 게 있을 때만 다시 쓰게
const publicMeta = (m) => ({ cats: m.cats || [], budgets: m.budgets || {}, cards: m.cards || [], payments: m.payments || [], rules: m.rules || [], recurring: m.recurring || [] });
function txIn(i) {
  const amount = won(i?.amount), inst = Math.round(Number(i?.inst) || 0);
  check(i && t200(i.id, 100) && /^\d{4}-\d{2}-\d{2}$/.test(i.date) && TYPES.includes(i.type) && amount > 0 && t200(i.major), "입력값 오류");
  return { id: t200(i.id, 100), date: i.date, time: /^\d{2}:\d{2}$/.test(i.time || "") ? i.time : "", type: i.type, major: t200(i.major), minor: t200(i.minor),
    content: t200(i.content), pay: t200(i.pay), amount, memo: t200(i.memo, 500), orig: t200(i.orig), inst: inst >= 2 ? inst : 0 };
}
// 새 거래는 맨 뒤(seq), 고친 거래는 자리 그대로. 원본분류(K열)는 값이 올 때만 바꿈 (앱은 안 보냄)
const upsertTx = (env, x, rev = Date.now()) => env.DB.prepare(`INSERT INTO ledger_tx(id,date,time,type,major,minor,content,pay,amount,memo,orig,inst,seq,rev)
  VALUES(?,?,?,?,?,?,?,?,?,?,?,?,(SELECT coalesce(max(seq),0)+1 FROM ledger_tx),?)
  ON CONFLICT(id) DO UPDATE SET date=excluded.date,time=excluded.time,type=excluded.type,major=excluded.major,minor=excluded.minor,content=excluded.content,
  pay=excluded.pay,amount=excluded.amount,memo=excluded.memo,orig=CASE WHEN excluded.orig<>'' THEN excluded.orig ELSE ledger_tx.orig END,inst=excluded.inst,rev=excluded.rev`)
  .bind(x.id, x.date, x.time, x.type, x.major, x.minor, x.content, x.pay, x.amount, x.memo, x.orig, x.inst, rev);
function txOut(r, payTypes, ym) {
  const k = ym - (Number(r.date.slice(0, 4)) * 12 + Number(r.date.slice(5, 7))) + 1; // 시트 L열 수식과 같은 회차
  return { id: r.id, date: r.date, time: r.time, type: r.type, major: r.major, minor: r.minor, content: r.content,
    payType: r.pay ? payTypes.get(r.pay) ?? "미지정" : "", pay: r.pay, amount: r.amount, memo: r.memo,
    inst: r.inst >= 2 ? r.inst : "", instState: r.inst >= 2 && Number.isFinite(k) ? (k > r.inst ? "완료" : `${k}/${r.inst}회차`) : "" };
}
// 반복 거래: 지정일이 지난 달마다 한 번씩 (id = rec-규칙id-월 이라 여러 번 돌아도 중복 없음). 하루 한 번 또는 규칙을 바꿨을 때
async function runRecurring(env, m, force) {
  const today = kst().slice(0, 10), cur = today.slice(0, 7);
  if (!force && m.recRun === today) return;
  const rec = m.recurring || [], batch = [];
  for (const r of rec) {
    if (!r.id || !(won(r.amount) > 0) || !TYPES.includes(r.type)) continue;
    let mo = r.done ? nextMonth(r.done) : r.start || cur;
    while (mo <= cur && (!r.end || mo <= r.end)) {
      const date = `${mo}-${String(Math.min(Math.max(1, won(r.day)), daysIn(mo))).padStart(2, "0")}`;
      if (date > today) break;
      batch.push(env.DB.prepare(`INSERT OR IGNORE INTO ledger_tx(id,date,time,type,major,minor,content,pay,amount,memo,seq,rev)
        VALUES(?,?,'',?,?,?,?,?,?,'반복',(SELECT coalesce(max(seq),0)+1 FROM ledger_tx),?)`)
        .bind(`rec-${r.id}-${mo}`, date, r.type, t200(r.major), t200(r.minor), t200(r.content), t200(r.pay), won(r.amount), Date.now()));
      r.done = mo; mo = nextMonth(mo);
    }
  }
  batch.push(metaSet(env, "recurring", rec), metaSet(env, "recRun", today));
  if (batch.length > 2) batch.push(touched(env));
  await env.DB.batch(batch);
  m.recurring = rec; m.recRun = today;
}
// 카드 문자 → 거래 (시트 smsTx_와 같은 규칙). 외화는 환율을 못 받으면 보관함에 남겨 다음에 다시
function smsTx(id, p, m) {
  const kw = { 롯데: /롯데/, 현대: /현대/, 국민: /국민|KB/i }[p.card];
  const pay = ((m.payments || []).find((x) => kw && kw.test(x[0])) || [])[0] || p.card + "카드";
  const text = String(p.merchant || ""), majors = [...new Set((m.cats || []).map((c) => c[0]))];
  const rule = (m.rules || []).find((r) => r[0] && text.toLowerCase().includes(String(r[0]).toLowerCase()) && (!r[1] || r[1] === p.type) && majors.includes(r[2]));
  return { id, date: p.date, time: p.time, type: p.type, major: rule ? rule[2] : majors.find((x) => /미분류|기타/.test(x)) || majors[0] || "기타",
    minor: rule ? rule[3] || "" : "", content: p.type === "환불" ? text + " 취소" : text, pay, amount: p.amount, inst: p.inst || 0,
    memo: ["문자 자동", p.currency ? `${p.currency} ${p.foreign}${p.rate ? " · 환율 " + p.rate : ""}` : ""].filter(Boolean).join(" · ") };
}
async function smsToLedger(env, m) {
  const items = (await env.DB.prepare("SELECT id, parsed FROM sms_inbox WHERE status='new' ORDER BY received LIMIT 50").all()).results;
  for (const x of items) {
    let p = JSON.parse(x.parsed);
    if (p.currency && !p.amount) p = await toKrw(p);
    if (!(p.amount > 0)) continue;
    const tx = smsTx(x.id, p, m);
    if (tx.type === "환불") { // 취소 문자는 원래 결제(같은 가맹점, 92일 안, 금액 ≥ 취소 금액)의 분류를 그대로 (안 그러면 「미분류」가 마이너스가 됨)
      // 같은 가맹점, 아니면 같은 결제수단에 같은 금액(할부는 한 달 치 × 개월 수)
      const o = await env.DB.prepare(`SELECT major, minor FROM ledger_tx WHERE type='지출' AND date<=? AND date>=? AND ((content=? AND amount>=?) OR (pay=? AND ${SAME_AMT})) ORDER BY (content=?) DESC, date DESC LIMIT 1`)
        .bind(tx.date, addDays(tx.date, -92), String(p.merchant || ""), tx.amount, tx.pay, tx.amount, tx.amount, String(p.merchant || "")).first();
      if (o) { tx.major = o.major; tx.minor = o.minor || ""; }
    }
    await env.DB.batch([upsertTx(env, txIn(tx)), env.DB.prepare("UPDATE sms_inbox SET status='done', note='', text='', parsed='{}' WHERE id=?").bind(x.id), touched(env)]);
  }
}
async function ledger(env, b, service) {
  const sql = (s, ...a) => env.DB.prepare(s).bind(...a), action = b.action;
  if (LEDGER_SERVICE.includes(action) || b.what === "ledgerExport") check(service, "로그인이 필요해요");
  const m = await metaAll(env);
  // 시트 → D1 옮기기: 비우고(reset) 나눠 받기 → 건수·합계 확인 → 켜기. 켜진 뒤엔 다시 옮기지 않음 (덮어쓰기 방지)
  if (action === "ledgerImport") {
    check(!m.active && Array.isArray(b.rows) && b.rows.length <= 1000, "입력값 오류");
    const batch = b.reset ? [sql("DELETE FROM ledger_tx")] : [];
    for (const r of b.rows) { // 시트에 있던 줄은 검사 없이 그대로 (예전 기록이 규칙에 안 맞아도 잃지 않게). id만 꼭 있어야 함
      check(t200(r?.id, 100), "입력값 오류");
      const x = { id: t200(r.id, 100), date: t200(r.date, 20), time: t200(r.time, 10), type: t200(r.type, 20), major: t200(r.major), minor: t200(r.minor),
        content: t200(r.content), pay: t200(r.pay), amount: won(r.amount), memo: t200(r.memo, 500), orig: t200(r.orig), inst: Math.round(Number(r.inst) || 0) };
      batch.push(sql(`INSERT OR REPLACE INTO ledger_tx(id,date,time,type,major,minor,content,pay,amount,memo,orig,inst,seq,rev) VALUES(?,?,?,?,?,?,?,?,?,?,?,?,?,0)`,
        x.id, x.date, x.time, x.type, x.major, x.minor, x.content, x.pay, x.amount, x.memo, x.orig, x.inst, Number(r.seq) || 0));
    }
    if (b.meta) for (const k of ["cats", "payments", "rules", "budgets", "budgetMajors", "recurring", "cards"]) if (b.meta[k] !== undefined) batch.push(metaSet(env, k, b.meta[k]));
    if (b.recRun) batch.push(metaSet(env, "recRun", b.recRun));
    await env.DB.batch(batch);
    return {};
  }
  if (action === "ledgerVerify") return await sql("SELECT count(*) count, coalesce(sum(amount),0) sum FROM ledger_tx").first();
  if (action === "ledgerActivate" || action === "ledgerDeactivate") {
    await env.DB.batch([metaSet(env, "active", action === "ledgerActivate"), touched(env)]);
    if (action === "ledgerActivate") await smsToLedger(env, m); // 옮기는 동안 온 문자
    return { active: action === "ledgerActivate" };
  }
  // 카테고리·결제수단·분류규칙은 시트에서 고침 → 시트가 바뀔 때 알려 줌
  if (action === "ledgerMeta") {
    const same = (k) => JSON.stringify(m[k]) === JSON.stringify(b[k]); // 그대로면 안 씀 (백업이 매시간 시트를 다시 쓰지 않게)
    const batch = ["cats", "payments", "rules", "budgetMajors"].filter((k) => Array.isArray(b[k]) && !same(k)).map((k) => metaSet(env, k, b[k]));
    if (b.budgets && typeof b.budgets === "object" && !same("budgets")) batch.push(metaSet(env, "budgets", b.budgets));
    if (batch.length) await env.DB.batch([...batch, touched(env)]);
    return {};
  }
  if (b.what === "ledgerExport") { // 시트 백업용: 바뀐 게 없으면(ver 같음) 줄은 안 보냄. 앱을 안 열어도 반복·문자가 채워지게 먼저 돌림
    if (m.active) { await runRecurring(env, m); await smsToLedger(env, m); Object.assign(m, await metaAll(env)); }
    if (b.ver && String(b.ver) === String(m.ver)) return { same: true, ver: m.ver };
    return { ver: m.ver || 0, active: !!m.active, rows: (await sql("SELECT id,date,time,type,major,minor,content,pay,amount,memo,orig,inst FROM ledger_tx ORDER BY seq").all()).results, meta: publicMeta(m), budgetMajors: m.budgetMajors || [],
      diary: (await sql("SELECT date,mood,text FROM diary ORDER BY date").all()).results };
  }
  check(m.active, "가계부를 옮기는 중이에요 · 잠시 후 다시 해 주세요");
  // 홈 화면 위젯 열쇠: 요약(what=summary)만 읽을 수 있음. 새로 만들면 예전 열쇠는 바로 끝. 열쇠 원문은 저장 안 함
  if (action === "widgetKey") {
    const key = "wk." + b64u(crypto.getRandomValues(new Uint8Array(32)));
    await env.DB.batch([metaSet(env, "widgetKey", await sha256hex(key))]);
    return { wrote: true, key };
  }
  if (LEDGER_WRITE.includes(action)) {
    const batch = [];
    if (action === "save") batch.push(upsertTx(env, txIn(b.item)));
    else if (action === "delete") batch.push(sql("DELETE FROM ledger_tx WHERE id=?", String(b.id || "")));
    else if (action === "budget") {
      const major = String(b.major || "");
      check((m.budgetMajors || Object.keys(m.budgets || {})).includes(major), "입력값 오류: 카테고리 탭에 없는 대분류");
      batch.push(metaSet(env, "budgets", { ...(m.budgets || {}), [major]: Math.max(0, won(b.amount)) }));
    } else if (action === "cardGoal") {
      const cards = m.cards || [], c = cards.find((x) => x.name === String(b.name || ""));
      check(c, "입력값 오류: 없는 카드");
      c.goal = Math.max(0, won(b.goal));
      batch.push(metaSet(env, "cards", cards));
    } else if (action === "recSave") {
      const r = b.rule || {};
      check(r.id && t200(r.content) && TYPES.includes(r.type) && won(r.amount) > 0 && won(r.day) >= 1 && won(r.day) <= 31 &&
        /^\d{4}-\d{2}$/.test(r.start) && (!r.end || /^\d{4}-\d{2}$/.test(r.end)), "입력값 오류");
      const rec = m.recurring || [], old = rec.find((x) => x.id === String(r.id));
      const next = { id: String(r.id).slice(0, 100), content: t200(r.content), type: r.type, major: t200(r.major), minor: t200(r.minor), pay: t200(r.pay),
        amount: won(r.amount), day: won(r.day), start: r.start, end: r.end || "", done: old?.done || "" };
      m.recurring = old ? rec.map((x) => (x === old ? next : x)) : [...rec, next];
      batch.push(metaSet(env, "recurring", m.recurring));
    } else if (action === "recDelete") batch.push(metaSet(env, "recurring", (m.recurring || []).filter((x) => x.id !== String(b.id))));
    await env.DB.batch([...batch, touched(env)]);
    if (action === "recSave") await runRecurring(env, m, true);
    return { wrote: true };
  }
  await runRecurring(env, m);
  await smsToLedger(env, m);
  const now = kst(), today = now.slice(0, 10), ym = Number(today.slice(0, 4)) * 12 + Number(today.slice(5, 7));
  if (b.what === "summary") { // 위젯: 오늘·이번 달 쓴 돈, 예산, 카드 실적 (시트 summary_와 같은 계산)
    const mon = today.slice(0, 7), cards = (m.cards || []).map((c) => ({ ...c, spent: 0 }));
    let day = 0, month = 0;
    for (const r of (await sql("SELECT date,type,pay,amount,content FROM ledger_tx WHERE date>=? AND date<?", mon + "-01", nextMonth(mon) + "-01").all()).results) {
      // 지난달 이전 결제의 취소는 그 달 몫이라 이번 달에서 빼지 않음 (앱 spendItems와 같은 뜻)
      const before = r.type === "환불" && await sql(`SELECT 1 FROM ledger_tx WHERE type='지출' AND date<? AND date>=? AND ((content=? AND amount>=?) OR (pay=? AND ${SAME_AMT})) LIMIT 1`,
        mon + "-01", addDays(r.date, -92), String(r.content || "").replace(/\s*(취소|환불)\s*$/, ""), r.amount, r.pay, r.amount, r.amount).first();
      const n = r.type === "지출" ? r.amount : r.type === "환불" && !before ? -r.amount : 0;
      month += n; if (r.date === today) day += n;
      const c = n && cards.find((x) => new RegExp(x.match, "i").test(r.pay)); if (c) c.spent += n;
    }
    const budget = Object.values(m.budgets || {}).reduce((s, v) => s + won(v), 0), daysLeft = daysIn(mon) - Number(today.slice(8, 10)) + 1;
    return { date: today, today: day, month, budget, left: budget - month, daily: budget ? Math.max(0, Math.round((budget - (month - day)) / daysLeft)) : 0,
      cards: cards.map((c) => ({ name: c.name, goal: c.goal, spent: c.spent })) };
  }
  // 가계부: since=날짜 이후만 보내고, 그 전은 지문(old.h)만. 지문 = 건수·합계·마지막 수정·이번 달(할부 회차가 달마다 바뀜)
  const since = /^\d{4}-\d{2}-\d{2}$/.test(b.since || "") ? b.since : "", full = !since || String(b.full) === "1";
  const payTypes = new Map((m.payments || []).map((p) => [p[0], p[1]]));
  const rowsOut = (await (full ? sql("SELECT * FROM ledger_tx ORDER BY seq") : sql("SELECT * FROM ledger_tx WHERE date>=? ORDER BY seq", since)).all()).results;
  let old = null;
  if (since) {
    const o = await sql("SELECT count(*) n, coalesce(sum(amount),0) s, coalesce(max(rev),0) r FROM ledger_tx WHERE date<?", since).first();
    old = { since, h: `d1:${o.n}:${o.s}:${o.r}:${ym}` };
  }
  return { items: rowsOut.map((r) => txOut(r, payTypes, ym)), full, old, meta: publicMeta(m) };
}


// ── 4단계: 이메일 (초대 가입 확인, 비밀번호 찾기). 메일은 Resend로 habit-tracker.party에서 ──
const APP_URL = "https://bab-works.github.io/bab-zip/";
const MAIL_FROM = "하트 <no-reply@habit-tracker.party>";
const PW_MIN = 8;
const cleanEmail = (v) => String(v || "").trim().toLowerCase().slice(0, 254);
const emailValid = (e) => /^[^\s@]{1,64}@[^\s@]+\.[^\s@]{2,}$/.test(e);
const pwValid = (p) => typeof p === "string" && p.length >= PW_MIN && p.length <= 100;
async function sendMail(env, to, subject, text) {
  check(env.RESEND_API_KEY, "메일 설정이 아직이에요");
  const r = await fetch("https://api.resend.com/emails", {
    method: "POST", headers: { Authorization: "Bearer " + env.RESEND_API_KEY, "Content-Type": "application/json" },
    body: JSON.stringify({ from: MAIL_FROM, to: [to], subject, text }), signal: AbortSignal.timeout(10000),
  }).catch(() => null);
  if (!r?.ok) throw new Error("메일을 보내지 못했어요");
}
// 횟수 제한: key마다 sec초 동안 max번까지. 넘으면 true
async function overLimit(env, key, max, sec, now) {
  const r = await env.DB.prepare(`INSERT INTO mail_limits VALUES (?,1,?) ON CONFLICT(key) DO UPDATE SET
    count=CASE WHEN expires<=? THEN 1 ELSE count+1 END, expires=CASE WHEN expires<=? THEN excluded.expires ELSE expires END RETURNING count`)
    .bind(key, now + sec, now, now).first();
  return r.count > max;
}
// 메일 링크 토큰: 같은 사람·같은 종류의 예전 링크는 지움(마지막 메일 것만 됨)
async function mailToken(env, person, kind, email, ttl, now) {
  const token = b64u(crypto.getRandomValues(new Uint8Array(32)));
  await env.DB.batch([
    env.DB.prepare("DELETE FROM mail_tokens WHERE expires<? OR (person=? AND kind=?)").bind(now, person, kind),
    env.DB.prepare("INSERT INTO mail_tokens(hash,person,kind,email,expires) VALUES(?,?,?,?,?)").bind(await sha256hex(token), person, kind, email, now + ttl),
  ]);
  return token;
}
async function takeToken(env, token, kind, now) { // 한 번 쓰면 끝
  const row = await env.DB.prepare("DELETE FROM mail_tokens WHERE hash=? AND kind=? RETURNING person,email,expires").bind(await sha256hex(String(token || "")), kind).first();
  check(row && row.expires > now, kind === "reset" ? "링크가 만료됐거나 이미 썼어요 · 비밀번호 찾기를 다시 해 주세요" : "링크가 만료됐거나 이미 썼어요");
  return row;
}
const verifyMail = (env, name, email, token) => sendMail(env, email, "[하트] 이메일을 확인해 주세요",
  `${name}님, 아래 링크를 24시간 안에 눌러 이메일을 확인해 주세요.\n\n${APP_URL}#verify=${token}\n\n아이디: ${name}\n직접 요청하지 않았다면 이 메일은 무시해 주세요.`);
// 주인 비밀번호는 시트에 있어서, 비밀번호 찾기로 바꿀 땐 시트에 시트 연결 비밀값으로 부탁 (시트가 모든 출입증도 끊음)
async function sheetCall(env, body) {
  if (!env.SHEET_URL) return null;
  const r = await fetch(env.SHEET_URL, { method: "POST", headers: { "Content-Type": "text/plain;charset=utf-8" },
    body: JSON.stringify({ ...body, proof: env.BRIDGE_SECRET }), redirect: "follow", signal: AbortSignal.timeout(30000) }).catch(() => null);
  return r?.ok ? r.json().catch(() => null) : null;
}
// 로그인 없이 쓰는 것: 초대 가입·이메일 확인·비밀번호 찾기·재설정
async function mailPublic(env, b, ip, now) {
  const sql = (s, ...a) => env.DB.prepare(s).bind(...a), action = b.action;
  if (action === "signup") {
    const email = cleanEmail(b.email);
    check(emailValid(email), "이메일 주소를 확인해 주세요");
    check(pwValid(b.password), `비밀번호는 ${PW_MIN}자 이상으로 정해 주세요`);
    check(!(ip && await overLimit(env, "ip:" + ip, 20, 3600, now)), "잠시 후 다시 해 주세요");
    const a = await sql("SELECT id,name FROM accounts WHERE invite=? AND id<>'owner' AND email IS NULL", String(b.invite || "")).first();
    check(a, "초대 링크가 맞지 않거나 이미 가입했어요 · 로그인해 주세요");
    check(!(await sql("SELECT 1 FROM accounts WHERE email=?", email).first()), "이미 가입한 이메일이에요");
    await sql("UPDATE accounts SET email=?, email_ok=0, pending=1, pw=? WHERE id=?", email, await makePw(b.password), a.id).run();
    await verifyMail(env, a.name, email, await mailToken(env, a.id, "verify", email, 86400, now));
    return { sent: true, name: a.name };
  }
  if (action === "verifyEmail") {
    check(!(ip && await overLimit(env, "ip:" + ip, 30, 3600, now)), "잠시 후 다시 해 주세요");
    const t = await takeToken(env, b.code, "verify", now);
    const a = await sql("UPDATE accounts SET email_ok=1, pending=0 WHERE id=? AND email=? RETURNING id,name", t.person, t.email).first();
    check(a, "링크가 만료됐거나 이미 썼어요");
    return a.id === owner ? { verified: true, role: owner } : { verified: true, role: "friend", name: a.name, token: await newSession(env, a.id, now) };
  }
  if (action === "forgot") { // 가입 여부와 관계없이 항상 같은 답 (계정이 있는지 알 수 없게)
    const email = cleanEmail(b.email);
    check(emailValid(email), "이메일 주소를 확인해 주세요");
    const same = { sent: true };
    if ((ip && await overLimit(env, "ip:" + ip, 10, 3600, now)) || (await overLimit(env, "mail:" + email, 3, 3600, now))) return same;
    const a = await sql("SELECT id,name FROM accounts WHERE email=? AND email_ok=1", email).first();
    if (a) await sendMail(env, email, "[하트] 비밀번호 다시 정하기",
      `${a.name}님, 아래 링크를 30분 안에 눌러 새 비밀번호를 정해 주세요. 한 번만 쓸 수 있어요.\n\n${APP_URL}#reset=${await mailToken(env, a.id, "reset", email, 1800, now)}\n\n아이디: ${a.name}\n직접 요청하지 않았다면 이 메일은 무시해 주세요. 비밀번호는 그대로예요.`).catch(() => {});
    return same;
  }
  // resetPassword
  check(pwValid(b.password), `비밀번호는 ${PW_MIN}자 이상으로 정해 주세요`);
  check(!(ip && await overLimit(env, "ip:" + ip, 20, 3600, now)), "잠시 후 다시 해 주세요");
  const t = await takeToken(env, b.code, "reset", now);
  if (t.person === owner) {
    const r = await sheetCall(env, { action: "ownerReset", password: b.password });
    check(r?.ok && r.token, "지금은 바꾸지 못했어요 · 비밀번호 찾기를 다시 해 주세요");
    return { role: owner, name: r.name, token: r.token };
  }
  await env.DB.batch([
    sql("UPDATE accounts SET pw=?, pending=0 WHERE id=?", await makePw(b.password), t.person),
    sql("DELETE FROM sessions WHERE person=?", t.person), // 비밀번호를 다시 정하면 모든 기기 로그아웃
    sql("DELETE FROM login_limits WHERE person=?", t.person),
  ]);
  const a = await sql("SELECT name FROM accounts WHERE id=?", t.person).first();
  return { role: "friend", name: a.name, token: await newSession(env, t.person, now) };
}
const MAIL_PUBLIC = ["signup", "verifyEmail", "forgot", "resetPassword"];
// ── 일기 (주인만): 날짜마다 한 편. 기분은 취미 평가와 같은 이모지 5단계 또는 빈칸. 글도 기분도 비우면 지움 ──
const MOODS = ["", "😫", "😕", "😐", "🙂", "😍"];
async function diary(env, b) {
  if (b.action === "diarySave") {
    const date = String(b.date || ""), mood = String(b.mood || ""), text = String(b.text ?? "").slice(0, 20000);
    check(/^\d{4}-\d{2}-\d{2}$/.test(date) && MOODS.includes(mood), "입력값 오류");
    await env.DB.batch([
      text.trim() || mood
        ? env.DB.prepare("INSERT INTO diary(date,mood,text,updated) VALUES(?,?,?,?) ON CONFLICT(date) DO UPDATE SET mood=excluded.mood,text=excluded.text,updated=excluded.updated").bind(date, mood, text, Date.now())
        : env.DB.prepare("DELETE FROM diary WHERE date=?").bind(date),
      touched(env), // 시트 백업에도
    ]);
    return { wrote: true };
  }
  return { entries: (await env.DB.prepare("SELECT date,mood,text,updated FROM diary ORDER BY date DESC").all()).results };
}

async function dispatch(env, b, authorization, ip = "") {
  const sql = (s, ...args) => env.DB.prepare(s).bind(...args);
  const rows = async (s, ...args) => (await sql(s, ...args).all()).results;
  const now = Math.floor(Date.now() / 1000);
  const action = b.action;
  if (action === "login") {
    const denied = "아이디 또는 비밀번호가 맞지 않아요";
    const a = await sql(
      "SELECT id,name,code,pw,email,pending FROM accounts WHERE name=? AND id<>'owner'",
      clip(b.name, 200).trim(),
    ).first();
    check(
      a && typeof b.password === "string" && b.password.length <= 1000,
      denied,
    );
    // Reserve an attempt atomically so concurrent guesses cannot all pass the limit.
    const attempt = await sql(
      `INSERT INTO login_limits VALUES (?,1,?)
      ON CONFLICT(person) DO UPDATE SET failures=CASE WHEN expires<=? THEN 1 ELSE failures+1 END,expires=excluded.expires
      WHERE expires<=? OR failures<10 RETURNING failures`,
      a.id,
      now + 600,
      now,
      now,
    ).first();
    check(attempt, "너무 많이 틀렸어요 · 10분 뒤에 다시 해 주세요");
    check(await pwMatches(a, b.password), denied);
    await sql("DELETE FROM login_limits WHERE person=?", a.id).run();
    if (!a.pw.startsWith("p2$")) await sql("UPDATE accounts SET pw=? WHERE id=?", await makePw(b.password), a.id).run();
    if (a.pending) { // 초대 가입 후 이메일 확인 전: 로그인 막고 확인 메일을 다시 (한 시간에 3번까지)
      if (!(await overLimit(env, "mail:" + a.email, 3, 3600, now))) await verifyMail(env, a.name, a.email, await mailToken(env, a.id, "verify", a.email, 86400, now)).catch(() => {});
      check(false, "메일함에서 가입 확인 링크를 눌러 주세요 · 확인 메일을 다시 보냈어요");
    }
    return { role: "friend", name: a.name, token: await newSession(env, a.id, now) };
  }
  if (action === "redeem") {
    const a = await sql(
      "SELECT id,name,email FROM accounts WHERE invite=? AND id<>'owner'",
      String(b.invite || ""),
    ).first();
    check(a, "초대 링크가 맞지 않거나 취소됐어요");
    // 초대 링크로는 이메일·비밀번호를 정해 가입만 (바로 로그인되지 않음). 이미 가입했으면 로그인으로
    check(!a.email, "이미 가입했어요 · 아이디와 비밀번호로 로그인해 주세요");
    return { signup: true, name: a.name };
  }
  if (MAIL_PUBLIC.includes(action)) return mailPublic(env, b, ip, now);
  // Apps Script authenticates the owner before making a server-to-server request.
  const service =
    !!env.BRIDGE_SECRET && authorization === "Bearer " + env.BRIDGE_SECRET;
  if (action === "cutoverStatus" || action === "promoteSnapshot") {
    check(service);
    const active = !!(await sql(
      "SELECT id FROM friend_cutover WHERE id=1",
    ).first());
    if (action === "cutoverStatus" || active) return { active };
    check(await sql("SELECT id FROM stage_verified WHERE id=1").first());
    const tables = [
      "accounts",
      "records",
      "publications",
      "relations",
      "houses",
      "habits",
      "habit_days",
      "reports",
    ];
    const batch = [sql("INSERT INTO friend_cutover VALUES(1)")];
    for (const t of tables) {
      check(!(await sql("SELECT 1 FROM " + t + " LIMIT 1").first()));
      batch.push(sql("INSERT INTO " + t + " SELECT * FROM stage_" + t));
    }
    for (const t of ["verified", "login_limits", ...tables.slice().reverse()])
      batch.push(sql("DROP TABLE IF EXISTS stage_" + t));
    await env.DB.batch(batch);
    return { active: true };
  }
  // 주인 출입증은 시트가 만들어 여기에 알려 줌(해시만). 「모든 기기에서 로그아웃」이면 시트가 지움
  if (action === "ownerSession") {
    check(service && /^[0-9a-f]{64}$/.test(String(b.hash)) && Number.isInteger(b.expires));
    await sql("INSERT OR REPLACE INTO sessions(hash,person,expires,created) VALUES(?,'owner',?,?)", b.hash, Math.min(b.expires, now + SESSION_SEC), now).run();
    return {};
  }
  if (action === "dropOwnerSessions") {
    check(service);
    if (Array.isArray(b.hashes)) await sql("DELETE FROM sessions WHERE person='owner' AND hash IN (SELECT value FROM json_each(?))", JSON.stringify(b.hashes)).run();
    else await sql("DELETE FROM sessions WHERE person='owner'").run();
    return {};
  }
  // 시트가 문자 보관함에서 새 결제를 가져가고(smsPull) 다 쓴 것을 알려 줌(smsAck). 시트 연결 비밀값으로만
  if (action === "smsPull") {
    check(service);
    if ((await metaAll(env)).active) return { items: [] }; // 가계부가 D1에 있으면 시트는 문자를 쓰지 않음 (두 번 적히지 않게)
    const items = (await rows("SELECT id, parsed FROM sms_inbox WHERE status='new' ORDER BY received LIMIT 50")).map((x) => ({ id: x.id, parsed: JSON.parse(x.parsed) }));
    for (const x of items) if (x.parsed.currency && !x.parsed.amount) { x.parsed = await toKrw(x.parsed); await sql("UPDATE sms_inbox SET parsed=? WHERE id=?", JSON.stringify(x.parsed), x.id).run(); }
    return { items: items.filter((x) => x.parsed.amount > 0) };
  }
  if (action === "smsAck") {
    check(service && Array.isArray(b.done) && Array.isArray(b.failed));
    // 시트에 적은 문자는 원본·해석 내용을 지우고 중복 확인용 id만 남김 (서버에 결제 내역이 쌓이지 않게)
    for (const id of b.done.slice(0, 50)) await sql("UPDATE sms_inbox SET status='done', note='', text='', parsed='{}' WHERE id=?", String(id)).run();
    for (const f of b.failed.slice(0, 50)) await sql("UPDATE sms_inbox SET note=? WHERE id=?", clip(f.error, 120), String(f.id)).run();
    return {};
  }
  const token = String(b.token || "");
  if (/^wk\./.test(token)) { // 위젯 열쇠: 요약만
    const m = await metaAll(env);
    check(!action && b.what === "summary" && m.widgetKey && (await sha256hex(token)) === m.widgetKey, "위젯 열쇠가 맞지 않아요 · 앱 설정에서 새로 만들어 주세요");
    return ledger(env, { what: "summary" }, false);
  }
  const me = service
    ? await sql("SELECT id,name FROM accounts WHERE id='owner'").first()
    : /^s[fo]\./.test(token)
      ? await sql("SELECT a.id,a.name,s.hash,s.expires,s.created FROM sessions s JOIN accounts a ON a.id=s.person WHERE s.hash=? AND s.expires>?", await sha256hex(token), now).first()
      : now < LEGACY_UNTIL && token
        ? await sql("SELECT id,name FROM accounts WHERE code=?", token).first()
        : null;
  check(me, "로그인이 필요해요");
  // 주인 출입증으로 친구 서버에서 할 수 있는 건 책·영화 검색뿐 (나머지는 시트를 거침)
  check(service || me.id !== owner || (!action && ["book", "movie", "diary", "feed", "dm", ...LEDGER_READ].includes(b.what)) || LEDGER_WRITE.includes(action) || ["diarySave", "dmSend"].includes(action), "로그인이 필요해요");
  if (action === "session") { // 예전 접속코드 → 출입증으로 바꾸기
    check(!me.hash && me.id !== owner);
    return { role: "friend", name: me.name, token: await newSession(env, me.id, now) };
  }
  if (action === "logout" || action === "logoutAll") {
    check(!service);
    if (action === "logoutAll") await sql("DELETE FROM sessions WHERE person=?", me.id).run();
    else if (me.hash) await sql("DELETE FROM sessions WHERE hash=?", me.hash).run();
    return {};
  }
  let rotated;
  if (me.hash && me.id !== owner && me.created >= 0) { // 주인 출입증은 시트가 연장·교체해서 알려 줌. created -1 = 이미 바꾼 것(2분 유예만)
    if (!action && b.what === "me" && now - me.created > ROTATE_SEC) {
      rotated = await newSession(env, me.id, now);
      await sql("UPDATE sessions SET expires=?, created=-1 WHERE hash=?", Math.min(me.expires, now + GRACE_SEC), me.hash).run(); // 이미 보낸 요청이 끊기지 않게 2분만 더
    } else if (me.expires - now < SESSION_SEC - 86400)
      await sql("UPDATE sessions SET expires=? WHERE hash=?", now + SESSION_SEC, me.hash).run();
  }
  if ((!action && LEDGER_READ.includes(b.what)) || b.what === "ledgerExport" || LEDGER_WRITE.includes(action) || LEDGER_SERVICE.includes(action)) {
    check(service || me.id === owner, "가계부는 주인만 볼 수 있어요");
    return ledger(env, b, service);
  }
  if ((!action && b.what === "diary") || action === "diarySave") {
    check(service || me.id === owner, "일기는 주인만 볼 수 있어요");
    return diary(env, b);
  }
  if (!action && b.what === "movie") return movieSearch(env, b.q);
  if (!action && b.what === "book") return bookSearch(env, b.q);
  const id = me.id;
  const network = () => rows(friendsQuery, id);
  async function social() {
    const friends = await network();
    const pending = await rows(
      `SELECT r.sender,r.recipient,a.name FROM relations r JOIN accounts a
      ON a.id=CASE WHEN r.sender=?1 THEN r.recipient ELSE r.sender END
      WHERE (r.sender=?1 OR r.recipient=?1) AND NOT r.accepted`,
      id,
    );
    return {
      friends: friends.map(({ name, icon, intro, photo }) => ({ name, icon, intro, photo })),
      incoming: pending.filter((r) => r.recipient === id).map((r) => r.name),
      outgoing: pending.filter((r) => r.sender === id).map((r) => r.name),
      house:
        (await sql(
          "SELECT h.icon,h.intro,coalesce(ph.key,'') photo FROM houses h LEFT JOIN photos ph ON ph.person=h.person WHERE h.person=?",
          id,
        ).first()) || {},
      ownerName:
        (await sql("SELECT name FROM accounts WHERE id='owner'").first())
          ?.name || "",
      dmUnread: (await sql("SELECT count(*) n FROM dms d WHERE recipient=? AND NOT seen AND sender IN (SELECT id FROM (" + friendsQuery + "))", id).first())?.n || 0,
    };
  }
  // 피드: 친구들이 공개한 기록, 기록한 날짜 최신순 (같은 날이면 늦게 바뀐 것 먼저)
  if (!action && b.what === "feed") {
    const out = [];
    for (const r of await rows(
      `SELECT f.name,f.icon,f.photo,r.list,r.item FROM records r JOIN publications p USING(person,list,id) JOIN (${friendsQuery}) f ON f.id=r.person
      ORDER BY coalesce(json_extract(r.item,'$.date'),'') DESC, r.updated DESC LIMIT 80`, id)) {
      const { with: companions, cost, quotes, ...item } = JSON.parse(r.item);
      out.push({ name: r.name, icon: r.icon, photo: r.photo, list: r.list, item });
    }
    return { feed: out };
  }
  // DM: 친구끼리만. what=dm → 대화 목록(친구마다 마지막 메시지·안 읽은 수), name을 주면 그 친구와의 대화(읽음 처리)
  if ((!action && b.what === "dm") || action === "dmSend") {
    const friends = await network(), pal = b.name ? friends.find((f) => f.name === String(b.name)) : null;
    if (action === "dmSend") {
      check(pal, "친구에게만 메시지를 보낼 수 있어요");
      const text = String(b.text || "").trim();
      check(text && text.length <= 1000, "메시지는 1000자까지 보낼 수 있어요");
      check(!(await overLimit(env, "dm:" + id, 60, 600, now)), "잠시 후 다시 보내 주세요");
      const m = await sql("INSERT INTO dms(sender,recipient,text,created) VALUES(?,?,?,?) RETURNING id,created", id, pal.id, text, now).first();
      return { wrote: true, message: { id: m.id, mine: true, text, at: m.created } };
    }
    // 읽기는 대화를 보는 동안 4초마다 → 1분에 40번까지면 충분 (그 이상은 잘못 돈 반복)
    check(!(await overLimit(env, "dmread:" + id, 40, 60, now)), "잠시 후 다시 열어 주세요");
    if (b.name) {
      check(pal, "친구와만 대화할 수 있어요");
      const msgs = await rows(`SELECT id,sender,text,created,seen FROM dms WHERE ((sender=?1 AND recipient=?2) OR (sender=?2 AND recipient=?1))
        AND id>?3 ORDER BY id DESC LIMIT 100`, id, pal.id, Number(b.after) || 0);
      await sql("UPDATE dms SET seen=1 WHERE sender=? AND recipient=? AND NOT seen", pal.id, id).run();
      return { name: pal.name, icon: pal.icon, photo: pal.photo, messages: msgs.reverse().map((m) => ({ id: m.id, mine: m.sender === id, text: m.text, at: m.created, seen: !!m.seen })) };
    }
    const last = await rows(`SELECT CASE WHEN sender=?1 THEN recipient ELSE sender END pal, text, created, sender=?1 mine,
      (SELECT count(*) FROM dms u WHERE u.sender=CASE WHEN d.sender=?1 THEN d.recipient ELSE d.sender END AND u.recipient=?1 AND NOT u.seen) unread
      FROM dms d WHERE id IN (SELECT max(id) FROM dms WHERE sender=?1 OR recipient=?1 GROUP BY min(sender,recipient), max(sender,recipient))`, id);
    const byId = new Map(last.map((x) => [x.pal, x]));
    return { threads: friends.map((f) => ({ name: f.name, icon: f.icon, photo: f.photo, last: byId.get(f.id) ? { text: byId.get(f.id).text, at: byId.get(f.id).created, mine: !!byId.get(f.id).mine } : null, unread: byId.get(f.id)?.unread || 0 }))
      .sort((a, b) => (b.last?.at || 0) - (a.last?.at || 0)) };
  }
  if (["ownerOverlay", "projectionContext"].includes(b.what)) {
    check(service);
    const people = (await network()).map((f) => f.name);
    const publications = await rows(
      "SELECT list,id FROM publications WHERE person='owner'",
    );
    if (b.what === "projectionContext") return { people, publications };
    const tags = [];
    for (const r of await rows(
      `SELECT r.person,r.list,r.item,a.name FROM records r JOIN accounts a ON a.id=r.person
      WHERE r.person<>'owner' AND instr(json_extract(r.item,'$.with'),?)>0 ORDER BY r.rowid`,
      me.name,
    )) {
      const item = JSON.parse(r.item);
      if (
        String(item.with || "")
          .split(separator)
          .includes(me.name)
      )
        tags.push({ item, list: r.list, from: r.person, name: r.name });
    }
    return { people: [me.name, ...people], publications, tags };
  }
  // 바뀐 기록만 친구에게 보이는 사본에서 빼고(remove) 다시 넣음(records). 전체를 다시 만들면 시트가 모든 목록을 읽느라 저장이 45초를 넘김
  if (action === "patchProjection") {
    check(service && Array.isArray(b.remove) && Array.isArray(b.records) && b.remove.length <= 2000 && b.records.length <= 2000);
    const batch = [];
    for (const r of b.remove) { check(titles.has(r?.list) && validId(r?.id)); batch.push(sql("DELETE FROM records WHERE person='owner' AND list=? AND id=?", r.list, r.id)); }
    for (const r of b.records) { check(titles.has(r?.list) && validId(r?.item?.id)); batch.push(sql("INSERT OR REPLACE INTO records(person,list,id,item) VALUES('owner',?,?,?)", r.list, r.item.id, JSON.stringify(r.item))); }
    if (batch.length) await env.DB.batch(batch);
    return { wrote: true };
  }
  if (action === "replaceProjection") {
    check(service && Array.isArray(b.records));
    const batch = [sql("DELETE FROM records WHERE person='owner'")];
    let chunk = [],
      size = 0;
    const insert = () =>
      sql(
        `INSERT INTO records(person,list,id,item) SELECT 'owner',json_extract(value,'$.list'),
      json_extract(value,'$.item.id'),json_extract(value,'$.item') FROM json_each(?)`,
        JSON.stringify(chunk),
      );
    for (const r of b.records) {
      check(titles.has(r.list) && validId(r.item?.id));
      const n = JSON.stringify(r).length;
      if (chunk.length && size + n > 120000) {
        batch.push(insert());
        chunk = [];
        size = 0;
      }
      chunk.push(r);
      size += n;
    }
    if (chunk.length) batch.push(insert());
    await env.DB.batch(batch);
    return { wrote: true };
  }
  if (!action) {
    if (b.what === "me") {
      const s = await social(), acc = await sql("SELECT email,email_ok FROM accounts WHERE id=?", id).first();
      return {
        role: service ? owner : "friend",
        ...(rotated && { token: rotated }),
        email: acc?.email || "", emailOk: !!acc?.email_ok,
        name: me.name,
        social: s,
        people: [me.name, ...s.friends.map((f) => f.name)],
        friends: service
          ? await rows(
              "SELECT name,code,invite FROM accounts WHERE id<>'owner'",
            )
          : undefined,
      };
    }
    if (b.what === "house") {
      const target = (await network()).find((f) => f.name === b.name);
      check(target, "친구가 된 사람의 집만 놀러 갈 수 있어요");
      const items = Object.fromEntries(
        [...titles.keys()].filter((k) => k !== "wish").map((k) => [k, []]),
      );
      const publicRows = await rows(
        `SELECT r.list,r.item FROM records r JOIN publications p USING(person,list,id)
        WHERE r.person IN (SELECT id FROM (${friendsQuery}) WHERE name=?2)`,
        id,
        target.name,
      );
      for (const row of publicRows) {
        const {
          with: companions,
          cost,
          quotes,
          ...item
        } = JSON.parse(row.item);
        items[row.list]?.push(item);
      }
      return {
        house: {
          name: target.name,
          icon: target.icon,
          photo: target.photo || "",
          intro: target.intro,
          items,
        },
      };
    }
    if (b.what === "lists") {
      const lists = Object.fromEntries([...titles.keys()].map((k) => [k, []]));
      for (const r of await rows(
        "SELECT r.list,r.item,p.id published FROM records r LEFT JOIN publications p USING(person,list,id) WHERE r.person=?",
        id,
      )) {
        const item = JSON.parse(r.item);
        if (r.published) item.pub = true;
        lists[r.list].push(item);
      }
      const tagged = await rows(
        `SELECT r.*,f.name FROM records r JOIN (${friendsQuery}) f ON r.person=f.id
        WHERE instr(json_extract(r.item,'$.with'),?2)>0 ORDER BY (f.id='owner') DESC,r.rowid`,
        id,
        me.name,
      );
      for (const r of tagged) {
        const item = JSON.parse(r.item);
        if (
          !String(item.with || "")
            .split(separator)
            .includes(me.name)
        )
          continue;
        const key = titles.get(r.list),
          norm = (v) =>
            String(v || "")
              .replace(/\s+/g, "")
              .toLowerCase();
        const hit = lists[r.list].find(
          (it) =>
            norm(it[key]) &&
            norm(it[key]) === norm(item[key]) &&
            (r.list !== "board" ||
              !it.date ||
              !item.date ||
              it.date === item.date),
        );
        if (hit)
          (hit.others ||= []).push({
            name: r.name,
            rating: item.rating || item.stars || "",
            review: item.review || "",
          });
        else
          lists[r.list].push({
            ...item,
            id: "s:" + r.person + ":" + r.id,
            shared: r.name,
          });
      }
      return {
        lists,
        people: [me.name, ...(await network()).map((f) => f.name)],
      };
    }
    check(b.what === "habits" && !service);
    const habits = await rows(
      `SELECT h.id,h.name,h.icon,h.color,substr(h.created,1,10) start,
      (SELECT json_group_array(stamp ORDER BY stamp) FROM habit_days d WHERE d.person=h.person AND d.id=h.id) days
      FROM habits h WHERE h.person=?`,
      id,
    );
    return {
      habits: habits.map(({ days, ...h }) => {
        const done = JSON.parse(days);
        return {
          ...h,
          done,
          total: done.length,
          rule: "RRULE:FREQ=DAILY",
          enc: "",
          local: true,
        };
      }),
    };
  }
  const wrote = { wrote: true };
  if (action === "invite" || action === "setName") {
    const name = clip(String(b.name || "").trim(), 20);
    check(name && !separator.test(name));
    if (action === "invite") check(service);
    check(
      !(await sql(
        "SELECT id FROM accounts WHERE name=? AND id<>?",
        name,
        action === "invite" ? "" : id,
      ).first()),
      "이미 있는 이름이에요",
    );
    if (action === "setName") {
      await sql("UPDATE accounts SET name=? WHERE id=?", name, id).run();
      return { ...wrote, name };
    }
    const random = () => crypto.randomUUID().replaceAll("-", "");
    const code = "f" + random().slice(0, 11),
      invite = "i" + random().slice(0, 9);
    check(env.FIRST_PASSWORD, "초대 설정이 필요해요");
    await sql(
      "INSERT INTO accounts(id,name,code,invite,pw) VALUES(?,?,?,?,?)",
      random(),
      name,
      code,
      invite,
      await hash(code, env.FIRST_PASSWORD),
    ).run();
    return { ...wrote, code, invite };
  }
  if (action === "uninvite") {
    check(service);
    await sql("DELETE FROM accounts WHERE code=?", String(b.code || "")).run();
  } else if (action === "setEmail") { // 비밀번호 찾기에 쓸 이메일 등록·변경 → 확인 링크를 눌러야 쓸 수 있음
    const email = cleanEmail(b.email);
    check(emailValid(email), "이메일 주소를 확인해 주세요");
    check(!(await sql("SELECT 1 FROM accounts WHERE email=? AND id<>?", email, id).first()), "이미 다른 계정에 등록된 이메일이에요");
    check(!(await overLimit(env, "mail:" + email, 3, 3600, now)) && !(await overLimit(env, "setEmail:" + id, 5, 3600, now)), "잠시 후 다시 해 주세요");
    await sql("UPDATE accounts SET email=?, email_ok=0 WHERE id=?", email, id).run();
    await verifyMail(env, me.name, email, await mailToken(env, id, "verify", email, 86400, now));
    return { ...wrote, email, emailOk: false };
  } else if (action === "setPassword") {
    // 지금 비밀번호를 확인한 뒤에만 (출입증을 주운 사람이 비밀번호를 못 바꾸게)
    const acc = await sql("SELECT code,pw FROM accounts WHERE id=?", id).first();
    check(!service && !(await overLimit(env, "pw:" + id, 10, 600, now)), "너무 많이 틀렸어요 · 10분 뒤에 다시 해 주세요");
    check(typeof b.current === "string" && (await pwMatches(acc, b.current)), "지금 비밀번호가 맞지 않아요");
    check(pwValid(b.password), `비밀번호는 ${PW_MIN}자 이상으로 정해 주세요`);
    // 비밀번호를 바꾸면 모든 출입증(이 기기 것 포함)을 끊고, 이 기기엔 새 출입증
    await env.DB.batch([
      sql("UPDATE accounts SET pw=? WHERE id=?", await makePw(b.password), id),
      sql("DELETE FROM sessions WHERE person=?", id),
    ]);
    return { ...wrote, token: await newSession(env, id, now) };
  } else if (
    ["friendRequest", "friendAccept", "friendRemove"].includes(action)
  ) {
    const target = await sql(
      "SELECT id FROM accounts WHERE name=?",
      String(b.name || "").trim(),
    ).first();
    check(target && target.id !== id);
    if (!service && target.id !== owner) {
      const t = target.id;
      if (action === "friendRemove")
        await sql(
          "DELETE FROM relations WHERE (sender=?1 AND recipient=?2) OR (sender=?2 AND recipient=?1)",
          id,
          t,
        ).run();
      else if (action === "friendAccept") {
        check(
          await sql(
            "UPDATE relations SET accepted=1 WHERE (sender=? AND recipient=?) OR (accepted AND sender=? AND recipient=?) RETURNING accepted",
            t,
            id,
            id,
            t,
          ).first(),
          "받은 친구 신청이 없어요",
        );
      } else
        await sql(
          `INSERT INTO relations(sender,recipient) VALUES(?,?) ON CONFLICT DO UPDATE SET
        accepted=(relations.accepted OR relations.sender=excluded.recipient)`,
          id,
          t,
        ).run();
    }
    return { ...wrote, social: await social() };
  } else if (action === "setHouse") {
    await sql(
      "INSERT OR REPLACE INTO houses VALUES(?,?,?)",
      id,
      avatarChoice(b.icon),
      clip(b.intro, 60),
    ).run();
  } else if (action === "setPhoto") {
    // 프로필 사진: 앱이 256px 정사각형 JPEG로 줄여 data URL로 보냄. 빈 값이면 지움
    const photo = String(b.photo || "");
    if (!photo) {
      await sql("DELETE FROM photos WHERE person=?", id).run();
      await sql("UPDATE houses SET icon='' WHERE person=? AND icon='photo'", id).run();
    } else {
      check(!(await overLimit(env, "photo:" + id, 20, 3600, now)), "잠시 후 다시 해 주세요");
      const m = photo.match(/^data:(image\/(?:jpeg|png|webp));base64,([A-Za-z0-9+/=]+)$/);
      check(m && m[2].length <= 400000, "사진은 300KB 이하의 JPEG·PNG·WebP만 올릴 수 있어요");
      const bytes = Uint8Array.from(atob(m[2]), (c) => c.charCodeAt(0)), hex = [...bytes.slice(0, 4)].map((x) => x.toString(16).padStart(2, "0")).join("");
      check(/^ffd8ff|^89504e47|^52494646/.test(hex), "사진 파일이 아니에요");
      const key = b64u(crypto.getRandomValues(new Uint8Array(18)));
      await sql("INSERT OR REPLACE INTO photos(person,key,type,data,updated) VALUES(?,?,?,?,?)", id, key, m[1], bytes, now).run();
      await sql("INSERT INTO houses(person,icon,intro) VALUES(?,'photo','') ON CONFLICT(person) DO UPDATE SET icon='photo'", id).run();
    }
    return { ...wrote, social: await social() };
  } else if (action === "report") {
    const msg = clip(String(b.text || "").trim(), 1000);
    check(msg);
    await sql(
      "INSERT INTO reports(name,text,ver,ua) VALUES(?,?,?,?)",
      me.name,
      msg,
      clip(b.ver, 20),
      clip(b.ua, 120),
    ).run();
  } else if (action === "setPub") {
    const ids = [...new Set(Array.isArray(b.ids) ? b.ids : [b.id])];
    check(
      titles.has(b.list) &&
        ids.length &&
        ids.length <= 2000 &&
        ids.every(validId),
    );
    const q = b.on
      ? "INSERT OR IGNORE INTO publications SELECT ?,?,value FROM json_each(?)"
      : "DELETE FROM publications WHERE person=? AND list=? AND id IN (SELECT value FROM json_each(?))";
    await sql(q, id, b.list, JSON.stringify(ids)).run();
  } else if (["bulk", "listSave", "listDelete"].includes(action)) {
    const ops = action === "bulk" ? b.ops : [b];
    check(Array.isArray(ops) && ops.length && ops.length <= 300);
    const statements = ops.map((o) => {
      check(o && titles.has(o.list));
      if (o.action === "listDelete") {
        check(validId(o.id));
        return sql(
          "DELETE FROM records WHERE person=? AND list=? AND id=?",
          id,
          o.list,
          o.id,
        );
      }
      check(o.action === "listSave" && validId(o.item?.id));
      const item = { ...o.item };
      for (const key of ["shared", "pub", "others"]) delete item[key];
      // json_set keeps explicit nulls and replaces arrays/objects as whole fields like Object.assign.
      const data = JSON.stringify(item);
      check(
        data.length <= 45000 &&
          Object.keys(item).every((k) => /^[A-Za-z][A-Za-z0-9_]*$/.test(k)),
      );
      const fields = Object.keys(item)
        .map((k) => "'$." + k + "',excluded.item->'$." + k + "'")
        .join(",");
      return sql(
        "INSERT INTO records(person,list,id,item) VALUES(?,?,?,?) ON CONFLICT(person,list,id) DO UPDATE SET updated=CURRENT_TIMESTAMP,item=json_set(records.item," +
          fields +
          ")",
        id,
        o.list,
        item.id,
        data,
      );
    });
    await env.DB.batch(statements);
  } else if (["habitAdd", "habitCheck", "habitDelete"].includes(action)) {
    check(!service && /^h[0-9a-f-]{8,40}$/.test(b.habitId));
    if (action === "habitAdd") {
      const name = clip(String(b.name || "").trim(), 40);
      check(name);
      await sql(
        "INSERT OR IGNORE INTO habits(person,id,name,icon,color) VALUES(?,?,?,?,?)",
        id,
        b.habitId,
        name,
        clip(b.icon || "⭐", 4),
        /^#[0-9a-f]{6}$/i.test(b.color) ? b.color : "#3182f6",
      ).run();
    } else {
      check(
        await sql(
          "SELECT id FROM habits WHERE person=? AND id=?",
          id,
          b.habitId,
        ).first(),
        "없는 습관이에요",
      );
      if (action === "habitDelete")
        await sql(
          "DELETE FROM habits WHERE person=? AND id=?",
          id,
          b.habitId,
        ).run();
      else {
        check(/^\d{8}$/.test(b.stamp));
        await sql(
          b.done
            ? "INSERT OR IGNORE INTO habit_days VALUES(?,?,?)"
            : "DELETE FROM habit_days WHERE person=? AND id=? AND stamp=?",
          id,
          b.habitId,
          Number(b.stamp),
        ).run();
      }
    }
  } else check(false, "지원하지 않는 요청이에요");
  return wrote;
}
function validId(v) {
  return typeof v === "string" && v.length > 0 && !v.startsWith("s:");
}

// 앱이 열리는 주소들 (GitHub Pages → Vercel 이전 중엔 둘 다)
const APP_ORIGINS = ["https://bab-works.github.io", "https://app.habit-tracker.party", "https://bab-zip.vercel.app"];
// Vercel 미리보기(브랜치·PR마다 생기는 주소). 로그인은 그 주소에서 따로 해야 함
const PREVIEW_ORIGIN = /^https:\/\/bab-zip-[a-z0-9-]+-bab-works\.vercel\.app$/;
export default {
  async fetch(request, env, ctx) {
    const origin = request.headers.get("Origin");
    const headers = {
      "Cache-Control": "no-store",
      "Access-Control-Allow-Origin": APP_ORIGINS.includes(origin) || PREVIEW_ORIGIN.test(origin || "") ? origin : APP_ORIGINS[0],
      Vary: "Origin",
      "Access-Control-Allow-Headers": "Content-Type, Authorization",
      "Access-Control-Allow-Methods": "GET, POST, OPTIONS",
    };
    if (request.method === "OPTIONS")
      return new Response(null, { status: 204, headers });
    try {
      const url = new URL(request.url);
      if (url.pathname === "/health") {
        await env.DB.prepare("SELECT id FROM accounts LIMIT 1").first();
        return Response.json({ ok: true }, { headers });
      }
      const pic = request.method === "GET" && url.pathname.match(/^\/p\/([A-Za-z0-9_-]{24})$/);
      if (pic) { // 프로필 사진: 주소(key)를 아는 친구만. 올릴 때마다 key가 바뀌어 오래 저장해도 됨
        const r = await env.DB.prepare("SELECT type,data FROM photos WHERE key=?").bind(pic[1]).first();
        if (!r) return new Response("", { status: 404, headers: { "Cache-Control": "no-store" } });
        return new Response(new Uint8Array(r.data), { headers: { "Content-Type": r.type, "Cache-Control": "public, max-age=31536000, immutable", "X-Content-Type-Options": "nosniff", "Content-Security-Policy": "default-src 'none'", "Cross-Origin-Resource-Policy": "cross-origin" } });
      }
      if (url.pathname === "/hook/sms" && request.method === "POST")
        return Response.json({ ok: true, ...(await smsHook(env, request, ctx)) }, { headers });
      check(url.pathname === "/" && ["GET", "POST"].includes(request.method));
      const b =
        request.method === "POST"
          ? await request.json()
          : Object.fromEntries(url.searchParams);
      check(
        b && typeof b === "object" && (request.method === "POST" || !b.action),
      );
      // Tokens for new requests travel in headers or POST bodies, never in URLs.
      check(!url.searchParams.has("token"));
      const authorization = request.headers.get("Authorization") || "";
      if (authorization.startsWith("Bearer ")) b.token = authorization.slice(7);
      return Response.json(
        { ok: true, ...(await dispatch(env, b, authorization, request.headers.get("CF-Connecting-IP") || "")) },
        { headers },
      );
    } catch (e) {
      // D1 errors may include private values. Only expose our own input messages.
      const constraint = /(?:UNIQUE|CHECK|FOREIGN KEY) constraint failed/i.test(
        String(e?.cause?.message || e?.message),
      );
      const invalid =
        e instanceof InputError || e instanceof SyntaxError || constraint;
      return Response.json(
        {
          ok: false,
          error:
            !(e instanceof InputError) && invalid
              ? "입력값 오류"
              : invalid
                ? e.message
                : "잠시 후 다시 시도해 주세요",
          ...(!invalid && { retry: true }),
        },
        { headers },
      );
    }
  },
};
