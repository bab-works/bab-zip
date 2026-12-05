# Finishes

A finish is a material laid through shapes the piece already has. Mark those elements `data-finish="<name>"`, put
options on the first of them as `data-finish-<option>`, and render as usual: the renderer photographs the piece
without the marked elements, photographs them alone as a mask, and builds the material inside the mask. The piece
stays the same piece; only what it is made of changes.

**Contents:** Choosing · Foil · Chrome · Glass · Prism · Blind emboss · Checks

## Choosing

| The request says | Finish | What takes it | Paper under it |
| --- | --- | --- | --- |
| foil, holographic, iridescent, hologram | `foil` (palette `holo`) | A line picture, the title, the value | Dark: a black or deep panel. On bone, holographic foil is a pale smear |
| gold, silver, copper, rose gold | `foil` with that palette | The title, the value, the keyline; or a line picture | Any. Gold and copper read on bone; silver needs dark |
| chrome, liquid metal, mercury | `chrome` | Heavy shapes: compressed black type 60 px tall or more, big numerals, a solid ornament | Dark |
| frosted, glass, blur | `glass` | One plain rectangle over about half the picture | The picture itself |
| prism, refraction, split light | `prism` | One band 20 to 30% of the picture's height | The picture itself |
| embossed, debossed, blind | `emboss` | The value, a seal, a keyline, a monogram | Bone, uninked |

Rules that hold for all of them:

- **One finish a piece.** Why: two materials on one small object cancel each other, and the eye stops believing either.
- **The finish replaces ink; it never decorates it.** An element marked for foil or chrome is not also printed.
- **Something stays plain.** Leave the small type in ink (or in paper-coloured ink on a dark panel). Why: the
  material only reads as precious next to something ordinary.

## Foil

Hot-stamped foil in place of ink. `print.mjs new <dir> --format stamp-foil` starts from this structure.

```html
<print-paper class="panel" color="#141311"></print-paper>            <!-- the dark panel, inside a bone margin -->
<div class="picture" data-finish="foil" data-finish-gain="1.25" data-finish-floor="0.06">
  <img src="pic/lines.png" data-focus="0.5 0.5" data-zoom="0.8" data-at="57% 50%">
</div>
<div class="hang tl"><h1 class="title serif-fine" data-finish="foil-flat">Flies at dusk</h1></div>
```

How holographic foil is drawn, so you can steer it: one light strikes the sheet. Most of the foil stays silver;
the spectrum shows in rings round where the light strikes, violet nearest it and red farthest, then a silver gap
and a fainter second order (the banding a grating gives); and the
foil is pressed into the paper, so each form of the drawing (a wing, a petal) is a low dome that bends the rings.
That is what makes it read as metal following the anatomy, not as a rainbow laid over a shape. Why it changed: three
judges in a row called the earlier foil "a one-click gradient map", "one left-to-right ramp that ignores the wing's
form", "a screen effect, not foil".

- **The picture must be line work:** an engraving, an etching, a woodcut, a pen drawing. Prepare it as lines only:
  `print.mjs plate <scan> --mono --black 0.1 --white 0.5 --density 1.5 --max 4000 --despeckle 90`. Why: foil is on or off. A tonal
  picture becomes a grey slab; hatched lines become thousands of small mirrors, and that is the whole effect.
- **Only the subject is stamped.** An engraved creature usually comes with a cast shadow of hatching beside it and
  scraps of its neighbours: in foil they turn into a pale cloud and specks, and a blind judge reads them as "scan
  debris". Paint them out of the prepared picture first, with shapes drawn round them on a zoomed grid
  (`print.mjs grid pic/lines.png --box x,y,w,h`): `print.mjs erase pic/lines.png --out pic/lines-clean.png --poly
  "x,y x,y x,y x,y" --feather 0.002` (a box leaves a straight notch; a polygon follows the subject; the small
  feather keeps the shape from eating the subject's own edge). Erase from the untouched `lines.png` into a copy, so
  a wrong shape costs one command, and fix the `--box` of `plate` BEFORE drawing shapes: a new box moves every
  fraction. Render, look at the foil at full size (`print.mjs look`), erase again. Where the shadow touches the
  subject, stop at the subject's outline and leave the stub: a nick in the creature is worse than a dash beside it.
- **The subject is big enough to fill the panel sharply:** 1,000 source pixels or more across it, so it can take
  55% of the panel's width at 2x. A small creature cut from a plate of twenty (about 500 px) has to be shown small
  to stay sharp, and a judge saw "the bee lost in its panel". Choose a plate where the subject is large.
- **Title and value in `data-finish="foil-flat"`:** the same foil read as bright silver with a slow sheen, no hue.
  The picture alone is `data-finish="foil"`. Why: hue running through letters was called "gradient-clipped text".
- **Type in at most two corners** (stamp.md, "Where the type goes"): a centred creature with a block in every corner
  was called "a stock layout" twice.
- **The subject is whole.** A foil creature is a specimen: every edge of the panel clears it by 14 px or more, and
  the stamp takes the subject's shape (stamp.md, "Forms and sizes": a spread beetle is a landscape stamp). Why: on
  black, a wing cut by the panel's side is the first thing a judge sees.
- **The picture box sits 4 px inside its panel,** so the press line at the foil's edge does not fall on the margin.
- `light`: where the light strikes, as "x y" fractions of the canvas. The default strikes the subject a little up
  and to the right of its centre: a white-hot core (the specular break a lamp makes on real foil), rings of colour
  round it, silver beyond. Move it onto the part the idea is about (the wing's scales, the bloom's centre). Why: a
  judge called a band of colour sweeping across the subject with no bright core "a phone-case hologram".
- `reach` 1: the size of the band. 0.8 narrows the colour to the subject's heart; 1.3 spreads it over the whole.
- `silver` 0.5: how much of the colour stays pale. Raise it to 0.7 for a quieter foil.
- `relief` 1: how high the forms dome. 0 is a flat sheet (the bands go straight and it reads as a gradient again);
  1.5 for a drawing with big simple forms.
- No bevel, shadow, glow or outline on foil type in CSS.
- The first model, a rainbow running across one sheet at an angle, is still there as `data-finish-model="sheet"`
  (with `angle` and `scale`): use it only when asked for a flat rainbow foil.
- `gain` 1.1 to 1.5 thickens faint lines; `floor` 0.05 to 0.12 drops a scan's haze so only real lines take foil.
- Palettes `gold`, `silver`, `copper`, `rose` are single metals with the same light and dark bands.

## Chrome

```html
<div class="grot-x" style="font-size:300px" data-finish="chrome" data-finish-swell="9">LIQUID</div>
```

- Heavy shapes only: strokes 12 px wide or more. `swell` is about a third of the stroke's width. Why: the shape is
  modelled as a dome, and a hairline has no room to turn through sky, horizon and floor.
- `liquid` 0.5: how much the reflections wander. 0 is machined chrome; 1 is mercury.
- `cool` 0.5 tints the sky reflection blue and the floor warm. `tint` colours the metal itself (a pale gold, a rose).
- Put it on black or a deep colour. Chrome on bone has nothing dark to reflect and turns to grey plastic.

## Glass

```html
<div data-finish="glass" data-finish-blur="7" data-finish-frost="0.7" data-finish-tint-amount="0.22"
     style="left:238px;top:29px;width:209px;height:658px;background:#000"></div>
```

A pane over whatever is under it: the view through it is blurred, frosted and slightly whitened, with a lit edge.
The element only supplies the shape (its own colour is ignored). Cover about half the picture, edge to edge on three
sides, so one clear half and one frosted half face each other. Why: frosted glass over everything is just a blurry
picture; the material needs the sharp half to be seen against.

## Prism

```html
<div data-finish="prism" data-finish-angle="12" style="left:29px;top:300px;width:418px;height:170px;background:#000"></div>
```

A clear bar: the view through it steps sideways (`shift` 14 px) and its colours part (`spread` 3.5 px; never above
5, where it turns into a glitch effect). One band, across the picture's busiest part.

## Blind emboss

```html
<div class="value serif" data-finish="emboss" data-finish-depth="1.2">27<sup>¢</sup></div>
```

The shape is raised out of the paper with no ink: light on its upper-left slopes, shade on its lower-right.
`data-finish-sink="1"` presses it in instead. Use it for one thing a hand would feel: the value, a seal, a frame.

## Checks

After the render, open `out/piece.png` at full size on the finished area:

- Foil: can you follow single lines of the drawing as bright threads? If it is a glowing fog, the mask is too soft:
  raise `--black` and lower `--white` in `plate`, or find a sharper scan.
- Does the foil read as silver with one band of colour? If colour covers everything, lower `reach` or raise
  `silver`; if the colour misses the subject, move `light`. The title and the value should be silver or one quiet
  hue, never three separate rainbows.
- Does the subject clear every edge of its panel by 14 px? The render refuses a nearer miss.
- Is the small type still plain ink? Is there exactly one material?
- On the phone copy the finish must still read as a material, not as a coloured picture. If the foil has averaged to
  grey-violet at that size, the lines are too thin: zoom the picture in.
