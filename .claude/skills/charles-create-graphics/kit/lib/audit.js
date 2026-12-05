/* What the renderer prints after a render: measurements of the piece against the numbers the references keep.
   A line starting "check:" is a measurement to read; "PROBLEM" is something to fix before looking any further. */
(function () {
  const P = window.Print;
  /* The art of a picture inside its clipping box, as a small map: 1 where there is ink. Works for a plate whose paper
     was lifted to white and for a cut-out with transparency; a picture that fills its box edge to edge with paint
     (a painting, a photograph) returns { full: true }. The map reaches 27% of the box's width beyond the box on every
     side, so we can tell how much of a clipped form is hidden. */
  P.artMap = function (im) {
    const hostEl = im.parentElement; if (!hostEl || getComputedStyle(hostEl).overflow === 'visible') return null;
    const tf = getComputedStyle(im).transform; if (tf && tf !== 'none' && !/^matrix\(([-\d.e]+), 0, 0, \1, /.test(tf)) return null;   // rotated or skewed: not measured
    const box = hostEl.getBoundingClientRect(), r = im.getBoundingClientRect();
    if (box.width < 60 || box.height < 60) return null;
    const S = Math.min(1, 520 / Math.max(box.width, box.height)), M = Math.round(box.width * 0.27 * S);
    const bw = Math.round(box.width * S), bh = Math.round(box.height * S), cw = bw + 2 * M, ch = bh + 2 * M;
    const c = document.createElement('canvas'); c.width = cw; c.height = ch;
    const cx = c.getContext('2d', { willReadFrequently: true });
    const ix0 = (r.left - box.left) * S + M, iy0 = (r.top - box.top) * S + M, iw = r.width * S, ih = r.height * S;
    let d;
    try { cx.drawImage(im, ix0, iy0, iw, ih); d = cx.getImageData(0, 0, cw, ch).data; } catch (e) { return null; }
    const inPic = (x, y) => x >= ix0 + 1 && x < ix0 + iw - 1 && y >= iy0 + 1 && y < iy0 + ih - 1;
    let n = 0, clear = 0, white = 0;
    for (let y = 0; y < ch; y++) for (let x = 0; x < cw; x++) { if (!inPic(x, y)) continue; const q = (y * cw + x) * 4; n++; if (d[q + 3] < 128) clear++; else if (Math.min(d[q], d[q + 1], d[q + 2]) >= 232) white++; }
    if (!n) return null;
    const cut = clear / n > 0.08;                                  // a cut-out: art is whatever is opaque
    if (!cut && white / n < 0.08) {
      // a full picture: does a strip of the scan's own margin (a plate mark, a cream border) show along one edge?
      const lum = (x, y) => { const q = (y * cw + x) * 4; return (d[q] * 0.3 + d[q + 1] * 0.59 + d[q + 2] * 0.11) / 255; };
      const strips = [];
      const bx0 = M, by0 = M, bx1 = M + bw - 1, by1 = M + bh - 1, k = Math.max(2, Math.round(3 * S));
      const side = (name, at) => { let edge = 0, inner = 0, ne = 0, ni = 0;
        for (let t = 0; t < (name === 'left' || name === 'right' ? bh : bw); t += 2) for (let u = 0; u < k + 10; u++) {
          const [x, y] = at(t, u); if (!inPic(x, y)) continue; const v = lum(x, y); if (u < k) { edge += v; ne++; } else if (u >= k + 2) { inner += v; ni++; } }
        if (ne && ni && edge / ne - inner / ni > 0.1 && edge / ne > 0.55) strips.push(name); };
      side('left', (t, u) => [bx0 + u, by0 + t]); side('right', (t, u) => [bx1 - u, by0 + t]);
      side('top', (t, u) => [bx0 + t, by0 + u]); side('bottom', (t, u) => [bx0 + t, by1 - u]);
      return { full: true, strips };
    }
    const raw = new Uint8Array(cw * ch);
    for (let y = 0; y < ch; y++) for (let x = 0; x < cw; x++) { if (!inPic(x, y)) continue; const i = y * cw + x, q = i * 4; if (d[q + 3] >= 128 && (cut || Math.min(d[q], d[q + 1], d[q + 2]) < 232)) raw[i] = 1; }
    const grow = (src, rad) => { let a = src; for (let k = 0; k < rad; k++) { const b = new Uint8Array(cw * ch); for (let y = 0; y < ch; y++) for (let x = 0; x < cw; x++) { const i = y * cw + x; if (a[i] || (x && a[i - 1]) || (x < cw - 1 && a[i + 1]) || (y && a[i - cw]) || (y < ch - 1 && a[i + cw])) b[i] = 1; } a = b; } return a; };
    const inBox = (x, y) => x >= M && x < M + bw && y >= M && y < M + bh;
    let cov = 0; for (let y = M; y < M + bh; y++) for (let x = M; x < M + bw; x++) cov += raw[y * cw + x];
    // a line picture (an engraving printed in one ink, lines for foil) is measured by its outline, not its ink: the
    // share of the frame within a few px of a line. Outlines undercount (the gaps between petals are empty), so line
    // work floats under 42%, a colour plate under 50%
    // the form's silhouette: bridge small gaps in the drawn outline (grow, then shrink back), then flood the paper in
    // from the canvas border; whatever the flood cannot reach is inside a form (a petal drawn as an outline is solid)
    const R = Math.max(2, Math.round(4 * S)), grown = grow(raw, R), notG = new Uint8Array(cw * ch);
    for (let i = 0; i < notG.length; i++) notG[i] = grown[i] ? 0 : 1;
    const back = grow(notG, R), closed = new Uint8Array(cw * ch);
    for (let i = 0; i < closed.length; i++) closed[i] = back[i] ? 0 : 1;
    const outside = new Uint8Array(cw * ch), fl = [];
    const seed = (x, y) => { const i = y * cw + x; if (!closed[i] && !outside[i]) { outside[i] = 1; fl.push(i); } };
    for (let x = 0; x < cw; x++) { seed(x, 0); seed(x, ch - 1); } for (let y = 0; y < ch; y++) { seed(0, y); seed(cw - 1, y); }
    while (fl.length) { const i = fl.pop(), x = i % cw, y = (i / cw) | 0;
      if (x > 0) seed(x - 1, y); if (x < cw - 1) seed(x + 1, y); if (y > 0) seed(x, y - 1); if (y < ch - 1) seed(x, y + 1); }
    const sil = new Uint8Array(cw * ch); for (let i = 0; i < sil.length; i++) sil[i] = outside[i] ? 0 : 1;
    let silCov = 0; for (let y = M; y < M + bh; y++) for (let x = M; x < M + bw; x++) silCov += sil[y * cw + x];
    const line = silCov > 0 && cov / silCov < 0.5;
    const floating = line ? silCov / (bw * bh) < 0.4 : cov / (bw * bh) < 0.5;
    // for line work the forms are the outlines: hatch lines are not joined to one another
    const ink = line ? sil : grow(raw, 1), far = grow(raw, Math.max(2, Math.round(8 * S)));

    // edges: where the frame cuts the art, and how much of each cut form is hidden beyond it
    const maxD = Math.round(bw * 0.25), minRun = Math.max(2, Math.round(3 * S)), edges = [];
    const sides = [
      { side: 'left', len: bh, at: (t) => [M, M + t], out: (t, k) => [M - 1 - k, M + t], ext: ix0 < M - 2 },
      { side: 'right', len: bh, at: (t) => [M + bw - 1, M + t], out: (t, k) => [M + bw + k, M + t], ext: ix0 + iw > M + bw + 2 },
      { side: 'top', len: bw, at: (t) => [M + t, M], out: (t, k) => [M + t, M - 1 - k], ext: iy0 < M - 2 },
      { side: 'bottom', len: bw, at: (t) => [M + t, M + bh - 1], out: (t, k) => [M + t, M + bh + k], ext: iy0 + ih > M + bh + 2 },
    ];
    for (const sd of sides) {
      // nicks: forms the frame clips with only a little of them hidden. own: forms the picture's own border had already cut
      const e = { side: sd.side, nicks: [], own: [], share: 0 }; edges.push(e);
      const on = new Uint8Array(sd.len); let tot = 0;
      for (let t = 0; t < sd.len; t++) { const [x, y] = sd.at(t); if (ink[y * cw + x]) { on[t] = 1; tot++; } }
      e.share = tot / sd.len;
      for (let t = 0; t < sd.len; t++) {
        if (!on[t]) continue; let t1 = t; while (t1 + 1 < sd.len && on[t1 + 1]) t1++;
        if (t1 - t + 1 >= minRun) {
          // flood from this run into the hidden part of the picture, to see how far the clipped form goes on
          const seen = new Uint8Array(cw * ch), stack = []; let depth = -1, far = false, ends = false;
          for (let u = t; u <= t1; u++) { const [x, y] = sd.out(u, 0), [ex, ey] = sd.at(u); if (x >= 0 && x < cw && y >= 0 && y < ch) { if (!inPic(x, y)) { if (raw[ey * cw + ex]) ends = true; } else if (ink[y * cw + x]) { seen[y * cw + x] = 1; stack.push(x, y); } } }
          while (stack.length && !far) {
            const y = stack.pop(), x = stack.pop();
            const k = sd.side === 'left' ? M - 1 - x : sd.side === 'right' ? x - (M + bw) : sd.side === 'top' ? M - 1 - y : y - (M + bh);
            if (k > depth) depth = k;
            if (k >= maxD) { far = true; break; }
            for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [1, -1], [-1, 1], [-1, -1]]) {
              const X = x + dx, Y = y + dy; if (X < 0 || X >= cw || Y < 0 || Y >= ch || inBox(X, Y)) continue;
              if (!inPic(X, Y)) { if (raw[y * cw + x]) ends = true; continue; }       // only real ink at the picture's border counts
              const j = Y * cw + X; if (seen[j] || !ink[j]) continue; seen[j] = 1; stack.push(X, Y);
            }
          }
          const run = { at: (t + t1) / 2, len: t1 - t + 1, hidden: depth + 1 };
          // a decided cut hides a real share of the form. A tip (under 5% of the frame's width hidden) never is one; a
          // deeper cut is one only where the frame is busy: on a subject floating in paper it reads as art that did not fit
          if (far) { /* the form goes on well beyond the frame */ } else if (ends) e.own.push(run); else if (depth + 1 < bw * 0.05 || floating) e.nicks.push(run);
        }
        t = t1;
      }
    }
    // how close the art comes to an edge it does not touch (CSS-px-scale working px)
    const gapOf = (side) => { const vert = side === 'left' || side === 'right', len = vert ? bw : bh, across = vert ? bh : bw; for (let k = 0; k < len; k++) for (let u = 0; u < across; u++) { const x = vert ? (side === 'left' ? k : bw - 1 - k) : u, y = vert ? u : (side === 'top' ? k : bh - 1 - k); if (raw[(M + y) * cw + (M + x)]) return k; } return len; };
    for (const e of edges) e.gap = gapOf(e.side);
    // bare paper: the largest clear rectangle hanging from each corner of the frame, and the clear band along each side
    const clearAt = (x, y) => !far[(M + y) * cw + (M + x)];
    const corner = (fx, fy) => {
      let best = { w: 0, h: 0 }, hmin = bh;
      for (let w = 1; w <= bw; w++) {
        const x = fx ? bw - w : w - 1; let h = 0; while (h < hmin && clearAt(x, fy ? bh - 1 - h : h)) h++;
        hmin = Math.min(hmin, h); if (!hmin) break;
        if (w >= bw * 0.2 && hmin >= bh * 0.08 && w * hmin > best.w * best.h) best = { w, h: hmin };
      }
      return best;
    };
    const band = (vertical, flip) => { const len = vertical ? bw : bh, across = vertical ? bh : bw; let k = 0; for (; k < len; k++) { let ok = true; for (let u = 0; u < across && ok; u++) ok = vertical ? clearAt(flip ? bw - 1 - k : k, u) : clearAt(u, flip ? bh - 1 - k : k); if (!ok) break; } return k; };
    const corners = [['top left', 0, 0], ['top right', 1, 0], ['bottom left', 0, 1], ['bottom right', 1, 1]].map(([name, fx, fy]) => Object.assign({ name }, corner(fx, fy)));
    const bands = { top: band(false, false), bottom: band(false, true), left: band(true, false), right: band(true, true) };
    // how much of a client rect lies over art: [pixels over art, pixels inside the frame]
    const over = (rc) => {
      const x0 = Math.max(0, Math.floor((rc.left - box.left) * S)), x1 = Math.min(bw, Math.ceil((rc.right - box.left) * S)), y0 = Math.max(0, Math.floor((rc.top - box.top) * S)), y1 = Math.min(bh, Math.ceil((rc.bottom - box.top) * S));
      let o = 0, ar = 0; for (let y = y0; y < y1; y++) for (let x = x0; x < x1; x++) { ar++; o += raw[(M + y) * cw + (M + x)]; }
      return [o, ar];
    };
    return { S, bw, bh, cover: (line ? silCov : cov) / (bw * bh), line, floating, edges, corners, bands, over };
  };

  /* The piece's house: the choices a judge sees repeated when two pieces sit side by side (the faces, how the value
     is set, the issuer word, the frame, the imprint line, the edge, the paper and the ground). render writes it to
     out/house.json; `print.mjs house <dir>...` compares pieces made in one job. */
  P.house = function () {
    const canvas = document.querySelector('print-canvas'); if (!canvas) return null;
    const fam = (el) => (el ? getComputedStyle(el).fontFamily.split(',')[0].replace(/["']/g, '').trim() : '');
    const vis = (el) => el && !el.closest('.print-hidden') && getComputedStyle(el).visibility !== 'hidden';
    const texts = [...canvas.querySelectorAll('h1, h2, h3, p, div, span, i, em, b, strong, sup')].filter((el) => vis(el) && [...el.childNodes].some((n) => n.nodeType === 3 && n.nodeValue.trim()) && !el.closest('print-postmark, print-orn, print-barcode'));
    const big = texts.slice().sort((a, b) => parseFloat(getComputedStyle(b).fontSize) - parseFloat(getComputedStyle(a).fontSize));
    const value = canvas.querySelector('.value') || big.find((el) => /^\s*\d/.test(el.textContent)) || null;
    const title = canvas.querySelector('.title, h1') || big.find((el) => el !== value) || null;
    const small = big.length ? big[big.length - 1] : null;
    let vform = 'none';
    if (value) {
      const t = value.textContent.replace(/\s+/g, ' ').trim();
      vform = value.querySelector('sup') ? 'figures, raised mark' : /^\d+\s*[a-z¢$€£]+$/i.test(t) ? 'figures + mark' : /^\d+$/.test(t) ? 'bare figures' : /\d/.test(t) ? 'figures + word' : 'in words';
      if (value.closest('.tablet') || value.classList.contains('tablet')) vform += ', on a tablet';
    }
    const all = texts.map((el) => el.textContent.replace(/\s+/g, ' ').trim().toLowerCase());
    const inscription = all.find((t) => /^(postage|postes|post|porto|postage & revenue)$/.test(t)) || (all.some((t) => /\bpostage\b/.test(t)) ? 'postage (in a line)' : 'none');
    const frameEl = canvas.querySelector('.frame-double, .frame-band, .keyline');
    const frame = !frameEl || !vis(frameEl) ? 'none' : frameEl.classList.contains('frame-double') ? 'double rule' : frameEl.classList.contains('frame-band') ? 'band' : 'keyline';
    const stamp = canvas.querySelector('print-stamp');
    const edge = stamp ? `${stamp.dataset.kind || 'comb'}${stamp.dataset.offset ? ', off centre' : ''}` : 'none';
    return {
      titleFace: fam(title) + (title && title.querySelector('i, em') ? ', one word italic' : ''),
      smallFace: fam(small) + (small && /uppercase/.test(getComputedStyle(small).textTransform) ? ' caps' : ''),
      value: vform, inscription, frame,
      imprint: canvas.querySelectorAll('.imprint').length ? 'margin line' : 'none',
      edge, paper: stamp ? stamp.getAttribute('paper') || '' : '', ground: canvas.getAttribute('ground') || '',
    };
  };

  P.audit = function () {
    const out = [], canvas = document.querySelector('print-canvas');
    if (!canvas) return ['PROBLEM no <print-canvas> on the page'];
    const cb = canvas.getBoundingClientRect(), W = cb.width, H = cb.height;
    const pct = (v, of) => ((100 * v) / of).toFixed(1) + '%';

    // stamps: size on the ground, teeth
    const stamps = [...document.querySelectorAll('print-stamp')];
    // a canvas with no stamp is a poster: its numbers are poster.md's, not stamp.md's
    const poster = !stamps.length;
    stamps.forEach((s, i) => {
      const r = s.getBoundingClientRect(), cols = parseInt(s.getAttribute('cols') || '1', 10), rows = parseInt(s.getAttribute('rows') || '1', 10);
      const tx = parseInt(s.dataset.teethX, 10) / cols, ty = parseInt(s.dataset.teethY, 10) / rows, short = Math.min(tx, ty);
      const pitch = parseFloat(s.dataset.pitchX);
      let line = `check: stamp ${i + 1}: ${Math.round(r.width)} x ${Math.round(r.height)} = ${pct(r.width, W)} wide, ${pct(r.height, H)} tall on the ground; ${tx} x ${ty} teeth per stamp, pitch ${pct(pitch, W)} of the canvas width`;
      if (short < 10) line += `\nPROBLEM stamp ${i + 1} has ${short} teeth across its short side: under 10 it reads as a ticket. Lower perf (11 to 21 teeth is the reference range).`;
      if (short > 24 && cols * rows === 1) line += `\nPROBLEM stamp ${i + 1} has ${short} teeth across its short side: over 24 the holes turn to fuzz at phone size. Raise perf.`;
      if (r.left < cb.left - 1 || r.top < cb.top - 1 || r.right > cb.right + 1 || r.bottom > cb.bottom + 1) line += `\nPROBLEM stamp ${i + 1} runs off the canvas`;
      out.push(line);
    });
    const isSheet = (st) => (parseInt(st.getAttribute('cols') || '1', 10) * parseInt(st.getAttribute('rows') || '1', 10)) > 1;
    for (const st of stamps.filter(isSheet)) {
      const r = st.getBoundingClientRect();
      if (stamps.length === 1 && r.width / W < 0.76) out.push(`PROBLEM the sheet is ${pct(r.width, W)} of the canvas width: a set sits at 80 to 86%, or it reads as small and dull at feed size.`);
      // every stamp of a set drawn at one scale: different zooms give different line weights and it stops reading as a set
      const zooms = [...st.querySelectorAll('print-cell img[data-zoom]')].map((im) => { const box = im.parentElement.getBoundingClientRect(); return (parseFloat(im.dataset.zoom) * box.width) / im.naturalWidth; }).filter((z) => z > 0);
      if (zooms.length > 1 && Math.max(...zooms) / Math.min(...zooms) > 1.18) out.push(`PROBLEM the pictures in this set are drawn at different scales (largest ${(Math.max(...zooms) / Math.min(...zooms)).toFixed(2)}x the smallest): line weights will differ from stamp to stamp. Use one zoom for every cell when they come from one plate.`);
    }
    if (stamps.length === 1 && !isSheet(stamps[0])) {
      const r = stamps[0].getBoundingClientRect(), share = (r.width * r.height) / (W * H);
      out.push(`check: the stamp covers ${(100 * share).toFixed(0)}% of the canvas (a single stamp sits at 33 to 42%)`);
      if (share < 0.31) out.push(`PROBLEM a single stamp covers ${(100 * share).toFixed(0)}% of the canvas: under 31% blind judges call it small and safe, and its small type is dust on a phone. Use the sizes in stamp.md (600 x 900 for a 2:3 stamp).`);
      if (share > 0.46) out.push(`PROBLEM a single stamp covers ${(100 * share).toFixed(0)}% of the canvas: over 46% it stops reading as a stamp on a ground.`);
      const cx = (r.left + r.right) / 2 - cb.left, cy = (r.top + r.bottom) / 2 - cb.top;
      if (Math.abs(cx - W / 2) > W * 0.02 || Math.abs(cy - H / 2) > H * 0.03) out.push(`check: the stamp's centre is ${Math.round(cx - W / 2)} px right and ${Math.round(cy - H / 2)} px below the canvas centre (the references are centred to within a few px)`);
    }

    // type: sizes, families, fits
    const texts = [];
    const walker = document.createTreeWalker(canvas, NodeFilter.SHOW_TEXT, { acceptNode: (n) => (n.nodeValue.trim() ? NodeFilter.FILTER_ACCEPT : NodeFilter.FILTER_REJECT) });
    for (let n = walker.nextNode(); n; n = walker.nextNode()) {
      const el = n.parentElement; if (!el || el.closest('.print-hidden, svg defs, script, style')) continue;
      const cs = getComputedStyle(el); if (cs.visibility === 'hidden' || cs.display === 'none') continue;
      const range = document.createRange(); range.selectNodeContents(n);
      const rects = [...range.getClientRects()].filter((r) => r.width > 0 && r.height > 0); if (!rects.length) continue;
      texts.push({ el, cs, text: n.nodeValue.trim(), size: parseFloat(cs.fontSize), rects, family: cs.fontFamily.split(',')[0].replace(/["']/g, '').trim() });
    }
    if (texts.length) {
      // a cancellation, an ornament or a barcode is a mark, not set type: its lettering is not one of the piece's sizes
      const set = texts.filter((t) => !t.el.closest('print-postmark, print-orn, print-barcode'));
      const sizes = [...new Set((set.length ? set : texts).map((t) => Math.round(t.size * 2) / 2))].sort((a, b) => a - b);
      const fams = [...new Set(texts.map((t) => t.family))];
      const words = texts.reduce((s, t) => s + t.text.split(/\s+/).length, 0);
      const small = sizes[0], big = sizes[sizes.length - 1];
      // the real cap height of the smallest face, measured, not guessed from the font size
      const st = texts.find((t) => Math.round(t.size * 2) / 2 === small), mc = document.createElement('canvas').getContext('2d');
      mc.font = `${st.cs.fontStyle} ${st.cs.fontWeight} 100px ${st.cs.fontFamily}`;
      const capRatio = (mc.measureText('H').actualBoundingBoxAscent || 68) / 100, cap = small * capRatio;
      out.push(`check: type: ${sizes.length} sizes from ${small}px to ${big}px (largest is ${(big / small).toFixed(1)}x the smallest; the smallest has a cap height of ${cap.toFixed(1)}px = ${((100 * cap) / W).toFixed(2)}% of the canvas width), ${fams.length} families (${fams.join(', ')}), ${words} words`);
      const floor = stamps.some(isSheet) ? 0.0066 : 0.0075;
      if (stamps.length && cap < W * floor) out.push(`PROBLEM the smallest type has a cap height of ${cap.toFixed(1)}px (${((100 * cap) / W).toFixed(2)}% of the canvas width). On a single stamp nothing goes under 0.75% (12 to 13 px, by face); in a set's cell under 0.66% (11 px). Judges called smaller type unreadable on a phone in four rounds: cut the line rather than shrink it.`);
      if (poster && cap < W * 0.012) out.push(`PROBLEM on a poster the smallest type has a cap height of ${cap.toFixed(1)}px (${((100 * cap) / W).toFixed(2)}% of the width): under 1.2% a phone shows it as a grey bar. Facts and credits sit at 1.3 to 2.2% (poster.md, "Type sizes").`);
      if (fams.length > 3) out.push(`PROBLEM ${fams.length} type families. The references use two, sometimes three (a display face, a small face, Japanese).`);
      if (sizes.length > 6) out.push(poster ? `PROBLEM ${sizes.length} type sizes. Three or four on a poster, never more than five (poster.md, "Type sizes"); merge the near-duplicates.` : `PROBLEM ${sizes.length} type sizes. Six at most on a stamp (title, value, its raised mark, small capitals, imprint, one italic); merge the near-duplicates.`);
      for (const f of fams) {
        if (/^(inter|instrument serif)$/i.test(f)) out.push(`PROBLEM "${f}" is banned in this family of skills. Use a face from fonts.json.`);
        if (!document.fonts.check(`16px "${f}"`)) out.push(`PROBLEM the face "${f}" is not loaded: the text is falling back to a system font. Add it to data-fonts on <html>, or fix the family name.`);
      }
      // text that leaves its paper or the canvas
      for (const t of texts) {
        const host = t.el.closest('print-cell') || t.el.closest('print-stamp') || canvas, hb = host.getBoundingClientRect();
        const inset = host === canvas ? 0 : 6;
        for (const r of t.rects) {
          if (r.left < hb.left + inset - 0.5 || r.top < hb.top + inset - 0.5 || r.right > hb.right - inset + 0.5 || r.bottom > hb.bottom - inset + 0.5) { out.push(`PROBLEM text runs off its ${host === canvas ? 'canvas' : 'stamp'}: "${t.text.slice(0, 40)}"`); break; }
        }
        const col = t.cs.color.replace(/\s/g, '');
        if (col === 'rgb(0,0,0)' && !t.el.closest('[data-finish]')) out.push(`PROBLEM pure black type ("${t.text.slice(0, 30)}"): printed black is warm and a little grey. Use var(--ink).`);
      }
      // overlapping text blocks
      const boxes = texts.map((t) => { const x0 = Math.min(...t.rects.map((r) => r.left)), y0 = Math.min(...t.rects.map((r) => r.top)), x1 = Math.max(...t.rects.map((r) => r.right)), y1 = Math.max(...t.rects.map((r) => r.bottom)); return { t, x0, y0, x1, y1 }; });
      for (let i = 0; i < boxes.length; i++) for (let j = i + 1; j < boxes.length; j++) {
        const a = boxes[i], b = boxes[j]; if (a.t.el === b.t.el || a.t.el.contains(b.t.el) || b.t.el.contains(a.t.el)) continue;
        const oa = a.t.el.closest('print-postmark, print-orn, print-barcode'), ob = b.t.el.closest('print-postmark, print-orn, print-barcode');
        if (oa && oa === ob) continue;      // the ring and the date of one cancellation are one mark
        const ox = Math.min(a.x1, b.x1) - Math.max(a.x0, b.x0), oy = Math.min(a.y1, b.y1) - Math.max(a.y0, b.y0);
        if (ox > 2 && oy > 2 && a.t.el.parentElement !== b.t.el.parentElement) out.push(`PROBLEM two pieces of type overlap: "${a.t.text.slice(0, 24)}" and "${b.t.text.slice(0, 24)}"`);
      }
    }

    // pictures: enough pixels?
    const dpr = window.devicePixelRatio || 1;
    for (const im of canvas.querySelectorAll('img')) {
      if (!im.naturalWidth) { out.push(`PROBLEM a picture did not load: ${im.getAttribute('src')}`); continue; }
      const r = im.getBoundingClientRect(), need = r.width * dpr;
      // a picture whose own edge falls inside its clipping box, with art running up to that edge: the scan's border
      // would show as a straight cut through the art
      const box = im.parentElement.getBoundingClientRect(), sides = [];
      if (getComputedStyle(im.parentElement).overflow !== 'visible') {
        if (r.left > box.left + 1) sides.push(['left', 0, 0, 2, im.naturalHeight]);
        if (r.right < box.right - 1) sides.push(['right', im.naturalWidth - 2, 0, 2, im.naturalHeight]);
        if (r.top > box.top + 1) sides.push(['top', 0, 0, im.naturalWidth, 2]);
        if (r.bottom < box.bottom - 1) sides.push(['bottom', 0, im.naturalHeight - 2, im.naturalWidth, 2]);
      }
      for (const [side, sx, sy, sw, sh] of sides) {
        try {
          const c = document.createElement('canvas'); c.width = sw > 2 ? 400 : 2; c.height = sh > 2 ? 400 : 2;
          const cx = c.getContext('2d', { willReadFrequently: true }); cx.drawImage(im, sx, sy, sw, sh, 0, 0, c.width, c.height);
          const d = cx.getImageData(0, 0, c.width, c.height).data; let inked = 0, n = 0;
          for (let i = 0; i < d.length; i += 4) { n++; if (d[i + 3] > 40 && Math.min(d[i], d[i + 1], d[i + 2]) < 225) inked++; }
          if (inked / n > 0.04) out.push(`PROBLEM ${im.getAttribute('src')}: the picture's own ${side} edge is inside its box and the art runs up to it, so the scan's border shows as a straight cut. Raise data-zoom or move data-at until the picture covers that side.`);
        } catch (e) { /* cross-origin picture: cannot read it */ }
      }
      if (im.naturalWidth < need * 0.8) out.push(`PROBLEM ${im.getAttribute('src')} is ${im.naturalWidth}px wide but is shown ${Math.round(need)}px wide: it will look soft. Fetch a larger file or show it smaller.`);
    }
    // cancellations: struck, dated, crossing an edge
    for (const pm of canvas.querySelectorAll('print-postmark')) {
      if (!(pm.getAttribute('date') || '').trim()) out.push('PROBLEM a postmark has no date in its middle: an empty ring reads as a vector ornament. Give it date="14 MAY|1873" (a real date from the subject\'s record).');
      const op = parseFloat(getComputedStyle(pm).opacity);
      if (op < 0.72) out.push(`PROBLEM a postmark at ${Math.round(op * 100)}% opacity turns to grey hairlines and vanishes on a phone. Cancellations are struck in near-black ink: opacity 0.8 to 0.9 with class="ink-worn" for the uneven strike.`);
    }
    // pictures on bare paper: what the frame does to the art, how much of the frame it covers, where paper is left for type
    const frames = new Set();
    for (const im of canvas.querySelectorAll('img')) {
      // on a poster a second picture in the same box (a strokes layer over its plate) is the same art: measured once
      const fr = im.parentElement.getBoundingClientRect(), fk = [fr.left, fr.top, fr.width, fr.height].map(Math.round).join(',');
      if (poster && frames.has(fk)) continue;
      const a = im.naturalWidth ? P.artMap(im) : null; if (!a) continue;
      if (poster) frames.add(fk);
      if (a.full) { for (const sd of a.strips || []) out.push(`PROBLEM ${im.getAttribute('src')}: a light strip runs along the picture's ${sd} edge: the scan's own margin or plate mark is in the frame. Crop it out (a tighter --box in plate, or raise data-zoom).`); continue; }
      const name = im.getAttribute('src'), px = (v) => Math.round(v / a.S);
      // poster.md's Presence is a share of the sheet: the art in a frame smaller than the sheet covers less of it
      const sheet = (a.cover * Math.max(0, Math.min(fr.right, cb.right) - Math.max(fr.left, cb.left)) * Math.max(0, Math.min(fr.bottom, cb.bottom) - Math.max(fr.top, cb.top))) / (W * H);
      out.push(`check: ${name} covers ${(100 * a.cover).toFixed(0)}% of its frame${a.line ? ' (line work: measured by its outline)' : ''} (${px(a.bw)} x ${px(a.bh)} px)${poster ? `, ${(100 * sheet).toFixed(0)}% of the sheet` : ''}`);
      if (poster) { if (sheet < 0.30 && !im.closest('[data-finish]')) out.push(`PROBLEM ${name} covers ${(100 * sheet).toFixed(0)}% of the sheet: under 30% a poster's subject does not own its frame. Crop in until it is 55% of the sheet's height or more (poster.md, "Presence").`); }
      else if (a.cover < 0.4 && !im.closest('[data-finish]')) out.push(`PROBLEM ${name} covers ${(100 * a.cover).toFixed(0)}% of its frame: under 40% the stamp reads as empty and safe. Raise data-zoom until the art covers 55% or more (one bloom or creature alone: 55% of the frame's width or more). If the whole subject cannot reach 40% without an edge clipping it, it is too thin to carry the frame whole: change the stamp's shape to the subject's, or crop close on its densest part.`);
      // one picture running across the gutters (data-across): the sides that face a neighbouring stamp cut the
      // picture on purpose, so they are not judged as tips, near-misses or the scan's own edge
      const inner = new Set();
      const cellEl = im.closest('print-cell'), sheetEl = im.closest('print-stamp');
      if (cellEl && sheetEl && im.hasAttribute('data-across')) {
        const cs = [...sheetEl.querySelectorAll('print-cell')], k = cs.indexOf(cellEl);
        const cols = parseInt(sheetEl.getAttribute('cols') || '1', 10), rows = parseInt(sheetEl.getAttribute('rows') || '1', 10);
        const cx = k % cols, cy = Math.floor(k / cols);
        if (cx > 0) inner.add('left'); if (cx < cols - 1) inner.add('right'); if (cy > 0) inner.add('top'); if (cy < rows - 1) inner.add('bottom');
      }
      const flip = { left: 'right', right: 'left', top: 'bottom', bottom: 'top' }, push = { left: 'right', right: 'left', top: 'down', bottom: 'up' };
      const near = poster ? Math.round(0.03 * W) : Math.max(14, Math.round(0.05 * Math.min(px(a.bw), px(a.bh))));
      // a poster cuts a subject larger than its box on purpose: only a cut hiding under 5% of the sheet's width is a nick
      if (poster) for (const e of a.edges) e.nicks = e.nicks.filter((n) => px(n.hidden) < 0.05 * W);
      for (const e of a.edges) {
        if (inner.has(e.side)) continue;
        const along = e.side === 'left' || e.side === 'right' ? 'px down the frame' : 'px along the frame';
        if (e.nicks.length) {
          const worst = Math.max(...e.nicks.map((n) => n.hidden)), at = e.nicks.map((n) => px(n.at)).join(', ');
          const both = a.edges.find((o) => o.side === flip[e.side]).nicks.length > 0;
          if (poster) out.push(`PROBLEM ${name}: the frame's ${e.side} edge nicks the art at ${at} ${along}, with only ${px(worst)} px of the clipped form hidden (under 5% of the sheet's width): it reads as art that did not fit. ` +
            (both ? `It is nicked on the ${flip[e.side]} too: lower data-zoom until the subject clears both edges, or zoom in until both cut through its mass. ` : `Move the picture ${px(worst) + near + 2} px ${push[e.side]}, or zoom in until that edge cuts through the body of a form. `) +
            `An edge clears the art by 3% of the width (${near} px) or cuts through its mass (poster.md, "Edges").`);
          else out.push(`PROBLEM ${name}: the frame's ${e.side} edge clips the art at ${at} ${along}, with only ${px(worst)} px of the clipped form hidden: it reads as art that did not fit (a cut must hide ${a.floating ? 'a quarter of the frame\'s width of the form when the subject floats in paper, as this one does' : '5% of the frame\'s width of the form or more'}). An edge either clears the art by ${near} px or more, or cuts through its mass. ` +
            (both ? `It is clipped on the ${flip[e.side]} too: lower data-zoom until the whole subject clears both edges, or change the stamp's shape to the subject's.` : `Move the picture ${px(worst) + near + 2} px ${push[e.side]}, or zoom in until that edge cuts through the body of a form.`));
        }
        if (e.gap > 1 && px(e.gap) < near) out.push(poster ? `PROBLEM ${name}: the art comes within ${px(e.gap)} px of the frame's ${e.side} edge without touching it: a near-miss pinches. Move the picture ${near + 2 - px(e.gap)} px ${push[e.side]}, zoom out, or zoom in until the edge cuts the form. An edge clears the art by 3% of the width (${near} px) or cuts through its mass (poster.md, "Edges").` : `PROBLEM ${name}: the art comes within ${px(e.gap)} px of the frame's ${e.side} edge without touching it: a near-miss pinches (a blind judge: "the near-tangent pinches"). An edge clears the art by ${near} px (5% of the frame) or more, or cuts through its mass: move the picture ${near + 2 - px(e.gap)} px ${push[e.side]}, zoom out, or zoom in until the edge cuts the form.`);
        // the picture's own border had cut the form before the frame did (bottom excepted: stems run off there)
        if (e.own.length && e.side !== 'bottom' && (a.floating || a.cover < 0.55)) out.push(`PROBLEM ${name}: the art runs off the picture's own ${e.side} edge (at ${e.own.map((n) => px(n.at)).join(', ')} ${along}), so the frame shows a form cut flat when the plate was prepared. Prepare the plate again with a wider --box so the whole form is in the picture, then let it clear the frame or cut through its mass.`);
      }
      const host = (im.closest('print-cell') || im.closest('print-stamp') || canvas).getBoundingClientRect(), bx = im.parentElement.getBoundingClientRect();
      const ox = Math.round(bx.left - host.left), oy = Math.round(bx.top - host.top);
      const cor = a.corners.map((c) => `${c.name} ${c.w ? px(c.w) + ' x ' + px(c.h) : 'none'}`).join(', ');
      out.push(`check: bare paper at the frame's corners, w x h px: ${cor}. Clear bands: top ${px(a.bands.top)} px, bottom ${px(a.bands.bottom)} px, left ${px(a.bands.left)} px, right ${px(a.bands.right)} px. (The frame starts ${ox} px in and ${oy} px down its ${poster ? 'sheet' : 'stamp'}.)`);
      // type on the art. On a poster the meeting puts type on the picture on purpose, so it is a measurement to read
      const onArt = [];
      for (const t of texts) {
        if (t.el.closest('print-postmark, print-orn, print-barcode')) continue;
        let over = 0, area = 0;
        for (const r of t.rects) { const o = a.over(r); over += o[0]; area += o[1]; }
        if (area > 0 && over / area > 0.04) { if (poster) onArt.push(`"${t.text.slice(0, 30)}" ${Math.round((100 * over) / area)}%`); else out.push(`PROBLEM type sits on the picture: "${t.text.slice(0, 30)}" (${Math.round((100 * over) / area)}% of it is over art). Type goes on bare paper: read the corners line above, or move the picture.`); }
      }
      if (onArt.length) out.push(`check: type on ${name} (share of each block over art): ${onArt.join(', ')}. Right where the meeting puts it, wrong anywhere else: move any other block onto bare paper (poster.md, "The meeting").`);
    }
    // steps
    const stepped = canvas.querySelectorAll('[data-step]').length;
    if (stepped) out.push(`check: ${P.maxStep()} steps marked (render --steps writes one image per step)`);
    return [...new Set(out)];     // an exact repeat (one picture shown twice) carries nothing new
  };
})();
