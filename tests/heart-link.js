// Real popup/origin handshake on mocked HTTPS endpoints; no production calls, downloads or writes.
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { chromium } = require('playwright');
const heart = 'https://bab-works.github.io/bab-zip/';
const digging = 'https://digging-me.vercel.app';
const foreign = 'https://invalid.example';
const nonce = '1234567890abcdef1234567890abcdef';
const fakeToken = 'f000000001aa';
const routerHtml = `<!doctype html><button id="start">open</button>
<script>
window.received=[];
window.addEventListener('message',e=>received.push({origin:e.origin,correct:e.source===window.heartPopup,body:e.data}));
start.onclick=()=>{window.heartPopup=window.open(${JSON.stringify(heart+'#digging_connect='+nonce)})};
window.send=(key)=>heartPopup.postMessage({type:'DIGGING_HEART_LINK_REQUEST',nonce:key},'https://bab-works.github.io');
</script>`;
const scripts = new Set(['index.html', 'app.js', 'notices.js', 'heart-link.js', 'heart-export.js', 'sw.js']);
const launch = process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE
  ? { executablePath:process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE, args:['--no-sandbox'] } : {};

(async () => {
  const browser = await chromium.launch(launch);
  try {
    const context = await browser.newContext({ serviceWorkers:'block' });
    const posts = [];
    await context.addInitScript(({ shareHost, token }) => {
      if (location.origin !== shareHost) return;
      localStorage.setItem('seenVer','"gagyebu-v134"');
      localStorage.setItem('startSec','"home"');
      localStorage.setItem('cfg',JSON.stringify({ url:'https://script.google.com/macros/s/mock/exec',token }));
    }, { shareHost:'https://bab-works.github.io', token:fakeToken });
    await context.route('**/*', route => {
      const request = route.request(), address = new URL(request.url());
      if ([digging,foreign].includes(address.origin)) return route.fulfill({ contentType:'text/html', body:routerHtml });
      if (request.url().startsWith(heart)) {
        const file = address.pathname.replace('/bab-zip/','') || 'index.html';
        if (!scripts.has(file)) return route.fulfill({ status:404 });
        return route.fulfill({ contentType:file.endsWith('.js')?'text/javascript':'text/html',
          body:fs.readFileSync(path.join(__dirname,'..',file)) });
      }
      if (address.origin==='https://script.google.com') {
        const data = request.method()==='POST' ? JSON.parse(request.postData() || '{}') : {};
        posts.push({ data, method:request.method(), url:request.url() });
        const fields = (data.what || address.searchParams.get('what'))==='me' ? { role:'friend', name:'샘플' } : {};
        return route.fulfill({ contentType:'application/json', headers:{'access-control-allow-origin':'*'},
          body:JSON.stringify({ ok:true, ...fields, people:[], habits:[], lists:{book:[
            { id:'own-demo', title:'샘플 책', author:'예시 저자', year:'2026년', token:fakeToken, email:'omit@example.test' },
            { id:'s:shared-other',title:'공유 받은 책' }, { id:'other-with-flag',title:'공유 예시',shared:true },
          ]}, diary:[] }) });
      }
      return route.abort();
    });
    const open = async page => {
      const [popup] = await Promise.all([page.waitForEvent('popup'),page.click('#start')]);
      await popup.waitForLoadState('domcontentloaded');
      await popup.waitForFunction(() => Boolean(me.role && me.token === cfg.token));
      return popup;
    };
    const received = (page, tag) => page.waitForFunction(type => received.some(x=>x.body.type===type),tag);
    const send = (page, key = nonce) => page.evaluate(value => send(value),key);

    const bad = await context.newPage();
    await bad.goto(foreign); const badPopup = await open(bad);
    await send(bad); assert.equal(await badPopup.locator('#heartDiggingConsent').isVisible(),false);
    assert.deepEqual(await bad.evaluate(()=>received),[]);
    await badPopup.close(); await bad.close();

    const good = await context.newPage();
    await good.goto(digging); let popup = await open(good);
    await received(good,'DIGGING_HEART_LINK_READY');
    await send(good,'f'.repeat(32));
    assert.equal(await popup.locator('#heartDiggingConsent').isVisible(),false);
    await send(good);
    await popup.getByRole('dialog',{name:'디깅으로 한 번 가져오기'}).waitFor();
    assert.equal(posts.filter(x=>x.data.what==='lists' && x.data.fresh==='1').length,0);
    await popup.getByRole('button',{name:'취소',exact:true}).click();
    await received(good,'DIGGING_HEART_LINK_ERROR');
    assert.equal(await good.evaluate(()=>received.find(x=>x.body.type==='DIGGING_HEART_LINK_ERROR').body.code),'cancelled');
    assert.equal(await good.evaluate(()=>received.some(x=>x.body.type==='DIGGING_HEART_LINK_DATA')),false);
    await popup.close();
    await good.evaluate(()=>received.splice(0));
    popup = await open(good);
    await received(good,'DIGGING_HEART_LINK_READY');
    await send(good);
    const box = popup.getByRole('dialog',{name:'디깅으로 한 번 가져오기'});
    await box.getByRole('button',{name:'한 번 가져오기'}).click();
    await received(good,'DIGGING_HEART_LINK_DATA');
    const message = await good.evaluate(()=>received.find(x=>x.body.type==='DIGGING_HEART_LINK_DATA'));
    assert.equal(message.origin,'https://bab-works.github.io');
    assert.equal(message.correct,true);
    assert.equal(message.body.nonce,nonce);
    assert.deepEqual(message.body.file,{ format:'heart-hobbies',version:1,lists:{book:[
      { id:'own-demo',title:'샘플 책',author:'예시 저자',year:'2026년' },
    ]} });
    const freshLists = posts.filter(x=>x.data.what==='lists' && x.data.fresh==='1');
    assert.equal(freshLists.length,1);
    assert.equal(freshLists[0].method,'POST');
    assert(!freshLists[0].url.includes(fakeToken));
    assert(!JSON.stringify(message).includes(fakeToken));
    await send(good); assert.equal(await good.evaluate(()=>received.filter(x=>x.body.type==='DIGGING_HEART_LINK_DATA').length),1);
    await popup.waitForSelector('#heartDiggingConsent:not([open])',{state:'hidden'});
    assert.equal(await popup.locator('#prefHeartLink').getAttribute('href'),digging+'/import/heart');
    assert(!fs.readFileSync(path.join(__dirname,'..','heart-export.js'),'utf8').includes('createObjectURL'));
    console.log('HEART LINK OK');
  } finally {
    await browser.close();
  }
})().catch(error=>{ console.error(error); process.exitCode=1; });
