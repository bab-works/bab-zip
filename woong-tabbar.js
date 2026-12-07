(() => {
  const nav = document.getElementById('moneyNav');
  const home = nav?.querySelector('[data-view="home"]');
  if (!home) return;
  const reduce = matchMedia('(prefers-reduced-motion: reduce)');
  const sprite = document.createElement('span');
  sprite.className = 'woong-tabbar';
  sprite.hidden = true;
  sprite.setAttribute('aria-hidden', 'true');
  nav.append(sprite);
  let delay = 0, raf = 0, played = false;
  const ready = () => !document.hidden && !reduce.matches && !nav.hidden &&
    document.body.classList.contains('money') && !document.body.classList.contains('searching') &&
    home.getAttribute('aria-current') === 'page' && !document.querySelector('dialog[open]');
  function stop() {
    clearTimeout(delay);
    cancelAnimationFrame(raf);
    delay = raf = 0;
    sprite.hidden = true;
  }
  function start() {
    delay = 0;
    if (played || !ready() || nav.clientWidth < 190) return;
    played = true;
    let startTime;
    function frame(now) {
      startTime ??= now;
      const t = (now - startTime) / 1000;
      if (t >= 3.6 || !ready()) return stop();
      const endX = nav.clientWidth / 2 - 20;
      let x = 8, y = 0, turn = 0, index = 9, opacity = 1;
      if (t < 0.42) {
        const q = t / 0.42;
        y = (1 - q) * 14;
        opacity = q;
      } else if (t < 2.12) {
        const q = (t - 0.42) / 1.7;
        index = Math.floor(q * 16) % 8;
        x += q * (endX - 8);
        y = -Math.abs(Math.sin(q * 8 * Math.PI)) * 2;
      } else if (t < 2.52) {
        index = 7;
        x = endX;
        turn = Math.sin((t - 2.12) * 22) * 13;
      } else {
        index = 8;
        x = endX;
        const q = (t - 2.52) / 1.08;
        y = Math.min(q * 190, 46);
        turn = Math.sin(q * 8) * 5;
        opacity = Math.min(1, (1 - q) * 5);
      }
      sprite.style.backgroundPositionX = (-index * 40) + 'px';
      sprite.style.transform = 'translate(' + x + 'px,' + y + 'px) rotate(' + turn + 'deg)';
      sprite.style.opacity = opacity;
      sprite.hidden = false;
      raf = requestAnimationFrame(frame);
    }
    raf = requestAnimationFrame(frame);
  }
  function update() {
    if (!ready()) return stop();
    if (!played && !delay && !raf) delay = setTimeout(start, 720);
  }
  const observer = new MutationObserver(update);
  observer.observe(document.body, { attributes: true, attributeFilter: ['class'] });
  observer.observe(nav, { attributes: true, attributeFilter: ['hidden'] });
  observer.observe(home, { attributes: true, attributeFilter: ['aria-current'] });
  reduce.addEventListener?.('change', update);
  document.addEventListener('visibilitychange', update);
  update();
})();
