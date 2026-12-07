const assert = require('node:assert/strict');
const { readFileSync } = require('node:fs');
const { join } = require('node:path');
const vm = require('node:vm');
const script = readFileSync(join(__dirname, '..', 'woong-tabbar.js'), 'utf8');
function fixture({ money = false, reduced = false } = {}) {
  let timer = null, frame = null, notify, modal = false;
  const classes = new Set(money ? ['money'] : []);
  const home = { current: 'page', getAttribute: () => home.current };
  const nav = { hidden: !money, clientWidth: 294, querySelector: () => home, append(n) { this.sprite = n; } };
  const doc = { hidden: false, body: { classList: { contains: x => classes.has(x) } },
    getElementById: () => nav, querySelector: () => modal,
    createElement: () => ({ hidden: true, style: {}, setAttribute(k, v) { this[k] = v; } }),
    addEventListener() {} };
  const mql = { matches: reduced, addEventListener(name, f) { this.changed = f; } };
  vm.runInNewContext(script, {
    document: doc, matchMedia: () => mql,
    MutationObserver: class { constructor(f) { notify = f; } observe() {} },
    setTimeout(f) { timer = f; return 1; }, clearTimeout() { timer = null; },
    requestAnimationFrame(f) { frame = f; return 1; }, cancelAnimationFrame() { frame = null; },
  });
  return { nav, home, classes, mql, notify: () => notify(), next() { timer?.(); timer = null; },
    tick(t) { frame?.(t); }, queued: () => !!timer, framed: () => !!frame, openModal: () => { modal = true; } };
}
const f = fixture();
assert.equal(f.queued(), false, 'No animation outside the money section');
f.nav.hidden = false; f.classes.add('money'); f.notify();
assert(f.queued()); f.next(); f.tick(0);
assert.equal(f.nav.sprite.hidden, false); assert.equal(f.nav.sprite['aria-hidden'], 'true');
const initial = f.nav.sprite.style.backgroundPositionX;
f.tick(1000); assert.notEqual(f.nav.sprite.style.backgroundPositionX, initial);
f.tick(3000); assert.equal(f.nav.sprite.style.backgroundPositionX, '-320px');
f.tick(3601); assert(f.nav.sprite.hidden);
f.notify(); assert.equal(f.queued(), false, 'Only once during the page lifetime');
const g = fixture({ money: true, reduced: true }); assert.equal(g.queued(), false);
g.mql.matches = false; g.mql.changed(); g.next(); g.tick(0); g.openModal(); g.tick(1000); assert(g.nav.sprite.hidden);
const h = fixture({ money: true }); h.home.current = null; h.notify(); assert.equal(h.queued(), false);
assert(readFileSync(join(__dirname, '..', 'index.html'), 'utf8').includes('pointer-events:none; background:url("assets/woong-tabbar.png")'));
console.log('WOONG TABBAR OK');
