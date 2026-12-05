#!/usr/bin/env python3
"""Sports micrographics: the photograph's moves, made in code from ONE sharp frame, so every state lies exactly over
the one before it (a build can show them as one sheet changing).

  python3 photo.py fit   <frame> --out pic/sharp.jpg [--size 2160x2700] [--focus 0.5,0.45] [--zoom 1.0]
        Crop to the sheet round a focal point. Give the matte and the plain frame the SAME --focus and --zoom.
  python3 photo.py blur  <sharp> --out pic/blur.jpg [--matte pic/matte.png] [--angle 0] [--len 0.10] [--track 0.06]
                         [--hdr 4] [--attach POLYS] [--spray 0] [--track-spray T] [--ground POLYS] [--move POLYS]
                         [--track-move 0.4] [--depth y0,y1,far[,near]] [--grow 0.0015] [--attach-dark L] [--hold POLYS [--hold-light L]]
                         [--fade x0,y0,x1,y1]
                         [--frames 8 --frames-dir pic/blur]
        A slow shutter, as a pan: the camera follows the athlete, so what travels with it holds and the ground
        streaks. --angle is the direction of travel in degrees clockwise from "to the right" (0 right, 90 down,
        180 left, -90 up); --len the ground's streak as a share of the sheet's width. Every part streaks by its
        own length, a share of --len. By --track: the athlete (--matte), what is attached to it (--attach
        polygons: its shadow; with --attach-dark 0.25 only what is darker than that inside them holds, so lit floor
        still streaks) and --hold polygons (a lace tip or a strap the matte missed; with --hold-light 0.8 only what is
        lighter than that, so the floor round it still streaks). By --track-spray:
        the spray it throws (--spray, how far from the body; found by colour). By --track-move: a part that turns
        against the body (--move polygons: pedalling feet). --ground polygons are white that is never spray (a lane
        rope). --depth lets a camera tracking at floor level streak the near floor more than the far wall (`far`
        above y0, 1 at y1, `near` at the bottom edge). --hdr carries clipped highlights as light through the
        streak. --grow is how far past the matte the hold reaches (a share of the width), so a strap or the
        fringe of dark kit does not streak into a scratch. --fade lets go of a part that is IN the ground (legs
        under water). With no matte everything streaks. --frames writes the in-between frames of the shutter
        opening, for a build. POLYS: "x,y x,y x,y;x,y ..." in fractions of the frame.
  python3 photo.py grade <frame> --out pic/graded.jpg --hue 256 [--keep 0.3] [--chroma 0.1] [--skin 0.6]
                         [--skin-hue 42] [--skin-width 24] [--contrast 0.9] [--black 0.15] [--white 0.9] [--gamma 1]
                         [--lift 0] [--vignette 0.2] [--grad "side,reach,amount;..."] [--spot "x,y,r,amount;..."]
                         [--neutral 0.5] [--white-kit 0.95] [--shadows 0] [--halation 0] [--grain 0.03] [--seed 7]
        One colour over the whole frame, the athlete included. --hue is the colour's OKLCH hue: deepen the scene's
        own colour (read it with `print.mjs palette`), never lay a foreign one over it. --keep is how much of each
        pixel's own colour survives (0 a duotone, 1 untouched); --skin keeps more of it on skin, found by its hue
        (--skin-hue, --skin-width) and never by a matte. --black is the darkest the frame may go: a matte charcoal in the
        colour (0.15), never black, which reads as a digital filter. --white is the lightest: 0.8 to 0.85 on a bright
        scene, so the marks stay the lightest thing on the sheet; --gamma above 1 deepens the middle tones.
        --grad darkens from one edge (top, bottom, left, right) like a graduated filter, where marks will sit;
        --spot is a soft round burn, or a dodge with a negative amount (a face under a visor). --neutral is where
        highlights start to lose the colour, --white-kit how much of it they lose (0.45 and 0.95 keep white kit white). --shadows 1 to 1.5 opens the deep shadows
        (black kit) without lifting black. (--burn, rectangles, is kept for old pieces: its edge shows.) It then prints
        the darkest 2%'s lightness, the median chroma and the highlights' chroma, and a PROBLEM when black is crushed,
        the colour is loud or it sits in the highlights.
  python3 photo.py cut   <frame> --matte pic/matte.png --out pic/subject.png [--angle --len --track] [--shrink 0]
        The athlete alone on transparency, cut from a finished frame with the exposure's own edge, to stand in front
        of the numeral. Give it the blur's numbers.
  python3 photo.py clear <frame> [--matte pic/matte.png] [--sheet 1080x1350] [--margin 58]
        Where marks can sit: the calm, dark rectangle hanging from each corner of the margin, in sheet px.
  python3 photo.py ink   <frame>
        The marks' ink: the frame's own highlight colour, lifted to a lightness of 0.955, as an OKLCH value.

Needs python3 with Pillow and NumPy. Every result is the same on every run (--seed)."""
import argparse, math, sys
from pathlib import Path
import numpy as np
from PIL import Image

Image.MAX_IMAGE_PIXELS = None


# ---- colour ----
def to_lin(u):
    u = np.clip(u, 0, 1)
    return np.where(u <= 0.04045, u / 12.92, ((u + 0.055) / 1.055) ** 2.4).astype(np.float32)


def to_srgb(v):
    v = np.clip(v, 0, 1)
    return np.where(v <= 0.0031308, v * 12.92, 1.055 * np.power(v, 1 / 2.4) - 0.055).astype(np.float32)


M1 = np.array([[0.4122214708, 0.5363325363, 0.0514459929], [0.2119034982, 0.6806995451, 0.1073969566], [0.0883024619, 0.2817188376, 0.6299787005]], np.float32)
M2 = np.array([[0.2104542553, 0.7936177850, -0.0040720468], [1.9779984951, -2.4285922050, 0.4505937099], [0.0259040371, 0.7827717662, -0.8086757660]], np.float32)
M1i, M2i = np.linalg.inv(M1).astype(np.float32), np.linalg.inv(M2).astype(np.float32)


def lin_to_oklab(lin):
    lms = np.cbrt(np.clip(lin @ M1.T, 0, None))
    return lms @ M2.T


def oklab_to_lin(lab):
    lms = lab @ M2i.T
    return (lms ** 3) @ M1i.T


def load(p):
    return np.asarray(Image.open(p).convert('RGB'), np.float32) / 255.0


def load_matte(p, size):
    im = Image.open(p)
    a = im.getchannel('A') if 'A' in im.getbands() else im.convert('L')
    if a.size != size:
        a = a.resize(size, Image.LANCZOS)
    return np.asarray(a, np.float32) / 255.0


def save(arr, p, quality=95):
    p = Path(p); p.parent.mkdir(parents=True, exist_ok=True)
    im = Image.fromarray(np.clip(arr * 255 + 0.5, 0, 255).astype(np.uint8))
    if p.suffix.lower() in ('.jpg', '.jpeg'):
        im.convert('RGB').save(p, quality=quality, subsampling=0)
    else:
        im.save(p)


def gauss(a, r):
    """A blur of radius r px (three box passes), on a 2-D or 3-D float array."""
    if r < 0.5:
        return a
    k = max(1, int(round(r * 0.6)))
    for _ in range(3):
        a = box(a, k, 1); a = box(a, k, 0)
    return a


def box(a, k, axis):
    """A box filter of half-width k along an axis, edges reflected."""
    if k < 1:
        return a
    pad = [(0, 0)] * a.ndim; pad[axis] = (k + 1, k)
    c = np.cumsum(np.pad(a, pad, mode='reflect'), axis=axis, dtype=np.float64)
    n = a.shape[axis]
    hi = np.take(c, np.arange(2 * k + 1, 2 * k + 1 + n), axis=axis)
    lo = np.take(c, np.arange(0, n), axis=axis)
    return ((hi - lo) / (2 * k + 1)).astype(np.float32)


# ---- the slow shutter ----
def _rot(a, deg):
    """Rotate a float array (H, W) or (H, W, C) by deg (counter-clockwise), expanding. A turn there and back is exact
    to a thousandth of a pixel, so the held athlete lies exactly over the sharp frame."""
    if abs(deg) < 1e-6:
        return a
    chans = [a] if a.ndim == 2 else [a[..., i] for i in range(a.shape[2])]
    out = [np.asarray(Image.fromarray(np.ascontiguousarray(c), 'F').rotate(deg, resample=Image.BICUBIC, expand=True), np.float32) for c in chans]
    return out[0] if a.ndim == 2 else np.stack(out, -1)


def _streak(a, length, taper=0.3):
    """Blur along x by a shutter that was open for `length` px of travel: flat in the middle (the pan's speed is even),
    soft at both ends (it is never perfectly even). On a 2-D or 3-D float array."""
    L = float(length)
    if L < 1.5:
        return a
    k1 = max(1, int(round(L * (1 - taper) / 2)))
    k2 = max(0, int(round(L * taper / 2)))
    a = box(a, k1, 1)
    return box(a, k2, 1) if k2 else a


def smoothstep(x, a, b):
    t = np.clip((x - a) / (b - a), 0, 1)
    return t * t * (3 - 2 * t)


Y709 = np.array([0.2126, 0.7152, 0.0722], np.float32)


def hdr_lut(hdr, knee=0.5):
    """A camera clips a glint, a lamp or white spray at white; on film they were many times brighter, which is why
    they streak as lines of light. Light above `knee` (linear) is pushed up to `hdr` times at white before the
    streak, and brought back after it by the exact inverse, so an unstreaked pixel comes back as it was."""
    xs = np.linspace(0, 1, 8193).astype(np.float64)
    w = np.clip((xs - knee) / (1 - knee), 0, 1) ** 2
    return xs, xs * (1 + (max(hdr, 1.0) - 1) * w)


def _expand(lin, lut):
    xs, ys = lut
    lum = np.clip(lin @ Y709, 0, 1)
    up = np.interp(lum, xs, ys).astype(np.float32)
    return lin * (up / np.maximum(lum, 1e-6))[..., None]


def _compress(linh, lut):
    xs, ys = lut
    lum = np.maximum(linh @ Y709, 0)
    down = np.interp(lum, ys, xs).astype(np.float32)
    return np.clip(linh * (down / np.maximum(lum, 1e-6))[..., None], 0, 1)


def _fill_rows(img, known):
    """Every unknown pixel takes the straight line between the known pixels either side of it on its row (the rows
    run along the pan), or the nearest known one at a row's end: the ground behind the athlete, guessed the way the
    streak will spread it anyway."""
    out = img.copy()
    for y in range(known.shape[0]):
        k = known[y]
        if k.all():
            continue
        idx = np.flatnonzero(k)
        if not len(idx):
            continue
        miss = np.flatnonzero(~k)
        for c in range(img.shape[2]):
            out[y, miss, c] = np.interp(miss, idx, img[y, idx, c])
    return out


def _streak_var(a, lengths, taper=0.3):
    """Each pixel smeared along x by its OWN length (lengths: a 2-D map in px), as light spreads on film: the image is
    split into bands by length (linear weights between neighbouring lengths), each band is streaked by its length,
    and the bands are added back. Nothing is gathered from a neighbour's length, so a short streak (a body) beside a
    long one (spray, the floor) keeps its own edge."""
    Lmax = float(lengths.max()) if lengths.size else 0.0
    if Lmax < 1.5:
        return a
    lv = [0.0, 1.5]
    while lv[-1] * 1.45 < Lmax:
        lv.append(lv[-1] * 1.45)
    lv.append(Lmax)
    lv = np.array(lv, np.float32)
    out = np.zeros_like(a)
    for i, l in enumerate(lv):
        lo = lv[i - 1] if i > 0 else None
        hi = lv[i + 1] if i + 1 < len(lv) else None
        w = np.zeros(lengths.shape, np.float32)
        if lo is not None:
            m = (lengths >= lo) & (lengths <= l)
            w[m] = (lengths[m] - lo) / max(l - lo, 1e-6)
        else:
            w[lengths <= l] = 1.0
        if hi is not None:
            m = (lengths > l) & (lengths < hi)
            w[m] = (hi - lengths[m]) / max(hi - l, 1e-6)
        else:
            w[lengths >= l] = 1.0
        if not w.any():
            continue
        band = a * (w[..., None] if a.ndim == 3 else w)
        out += _streak(band, l, taper) if l >= 1.5 else band
    return out


class Pan:
    """One slow-shutter exposure with the camera panning on the athlete, made from the sharp frame.

    What moves with the camera is HELD (the athlete, the spray it throws, its shadow): it keeps the sharp frame's
    detail and streaks only by its own small length (`rmap`, a share of the streak: no pan follows a body perfectly,
    and spray flies on its own). Everything else is GROUND and streaks by the full length times `depth` (a camera
    that travels with the athlete streaks the near floor more than the far wall). The ground hidden behind the held
    part is filled along the pan before it streaks, so the athlete's colour never runs into the ground and nothing is
    divided by a matte (that division is what leaves halos, fringes and hard patches). The held part is laid over the
    streaked ground once: never a sharp copy mixed with a smeared one, which reads as a ghost."""

    def __init__(self, lin, hold, angle, hdr=4.0, rmap=None, depth=None):
        self.H, self.W = lin.shape[:2]
        self.angle, self.lut = angle, hdr_lut(hdr)
        self.pad = int(self.W * 0.2) + 16
        linh = self.linh = _expand(lin, self.lut)
        rm = rmap if rmap is not None else np.full((self.H, self.W), 0.06, np.float32)
        dp = depth if depth is not None else np.ones((self.H, self.W), np.float32)
        st = np.dstack([linh, hold, np.ones((self.H, self.W), np.float32), rm, dp])
        st = np.pad(st, ((self.pad, self.pad), (self.pad, self.pad), (0, 0)), mode='reflect')
        R = _rot(st, angle)
        self.alpha = np.clip(R[..., 3], 0, 1)
        known = (R[..., 4] > 0.999) & (self.alpha < 0.02)
        self.plate = _fill_rows(R[..., :3], known)
        # unmix: where the hold is partial (a soft edge, water between droplets) the pixel is the held colour over the
        # ground; the held layer is what is left after the ground's share, so an unstreaked exposure is the frame itself
        self.frame = R[..., :3]
        self.pre = self.frame - (1 - self.alpha)[..., None] * self.plate
        self.rmap, self.depth = np.clip(R[..., 5], 0, None), np.clip(R[..., 6], 0, None)

    def expose(self, length, taper=0.3):
        """Linear RGB of the exposure, and the held part's alpha, at the sheet's size."""
        plate = _streak_var(self.plate, self.depth * length, taper)
        r = self.rmap * length
        pre, a = _streak_var(self.pre, r, 0.5), _streak_var(self.alpha, r, 0.5)
        over = np.maximum(a, 1.0)                                           # spray streaked over the body: one coverage
        pre, a = pre / over[..., None], np.clip(a / over, 0, 1)
        # only the CHANGE is turned back and added to the untouched frame, so a streak of nothing is the frame itself
        # (a turn there and back resamples, and would soften the whole picture by a hair)
        delta = np.maximum(pre + plate * (1 - a)[..., None], 0) - self.frame
        back = _rot(np.dstack([delta, a]), -self.angle)
        y0, x0 = (back.shape[0] - self.H) // 2, (back.shape[1] - self.W) // 2
        back = back[y0:y0 + self.H, x0:x0 + self.W]
        return _compress(np.maximum(self.linh + back[..., :3], 0), self.lut), np.clip(back[..., 3], 0, 1)


def spray_mask(I, matte, reach):
    """White water, snow or dust within `reach` (a share of the width) of the athlete: it was thrown by the body and
    travels with it, so a pan holds it. Found by its colour: light and nearly grey, where the water is saturated."""
    W = I.shape[1]
    lum = I @ np.array([0.299, 0.587, 0.114], np.float32)
    mx, mn = I.max(-1), I.min(-1)
    sat = (mx - mn) / np.maximum(mx, 1e-4)
    white = smoothstep(lum, 0.45, 0.78) * (1 - smoothstep(sat, 0.2, 0.48))
    near = np.clip(gauss(matte, W * reach) * 5, 0, 1)
    return np.clip(white * near, 0, 1)


def polygons(spec, W, H, feather):
    """'x,y x,y x,y;x,y ...' in fractions of the frame: one or more polygons, filled and feathered."""
    from PIL import ImageDraw
    im = Image.new('L', (W, H), 0)
    d = ImageDraw.Draw(im)
    for part in (spec or '').split(';'):
        pts = [tuple(float(v) for v in p.split(',')) for p in part.split()]
        if len(pts) >= 3:
            d.polygon([(x * W, y * H) for x, y in pts], fill=255)
    return gauss(np.asarray(im, np.float32) / 255.0, W * feather)


def fade_ramp(fade, W, H):
    """1 at the first point, falling to 0 at the second: the part of the athlete that is IN the ground (legs under
    water) and travels through it, so the shutter lets go of it."""
    yy, xx = np.mgrid[0:H, 0:W].astype(np.float32)
    ax, ay, bx, by = fade[0] * W, fade[1] * H, fade[2] * W, fade[3] * H
    t = ((xx - ax) * (bx - ax) + (yy - ay) * (by - ay)) / max((bx - ax) ** 2 + (by - ay) ** 2, 1.0)
    t = np.clip(t, 0, 1)
    return 1 - t * t * (3 - 2 * t)


def parts_of(I, matte, a):
    """What the pan holds and how far each held part streaks on its own, as (hold, rmap):
    the athlete (its cut edge never sharper than the lens, grown by a hair so highlights on its rim hold with it) and
    anything attached to it (its shadow) streak by --track; the spray it throws by --track-spray; a part that moves
    against the body (a striking arm, a blade) by --track-move. --fade lets go of a part that is IN the ground."""
    H, W = I.shape[:2]
    body = np.clip(gauss(matte, W * max(a.grow, 0.0015)) * 1.35, 0, 1)   # --grow: thin bright things on the rim (a strap, a lace) hold
    if getattr(a, 'fade', None):
        body = body * fade_ramp([float(v) for v in a.fade.split(',')], W, H)
    if getattr(a, 'attach', None):
        att = polygons(a.attach, W, H, 0.006)
        if getattr(a, 'attach_dark', None) is not None:   # only the shadow inside the polygon travels; lit floor streaks
            lum = I @ np.array([0.299, 0.587, 0.114], np.float32)
            att = att * gauss(1 - smoothstep(lum, a.attach_dark, a.attach_dark + 0.1), W * 0.0015)
        body = np.maximum(body, att)
    if getattr(a, 'hold', None):                          # a thin thing on the athlete the matte missed (a lace tip)
        hp = polygons(a.hold, W, H, 0.002)
        if getattr(a, 'hold_light', None) is not None:    # only what is lighter than that: the lace, not the floor round it
            lum = I @ np.array([0.299, 0.587, 0.114], np.float32)
            hp = hp * gauss(smoothstep(lum, a.hold_light - 0.06, a.hold_light), W * 0.001)
        body = np.maximum(body, hp)
    hold = body
    rmap = np.full((H, W), a.track, np.float32)
    if getattr(a, 'spray', 0):
        sp = spray_mask(I, matte, a.spray)
        if getattr(a, 'ground', None):            # white that is NOT spray: a lane rope's floats, a line, a wall
            sp = sp * (1 - np.clip(polygons(a.ground, W, H, 0.004) * 1.5, 0, 1))
        hold = np.maximum(hold, sp)
        ts = a.track_spray if a.track_spray is not None else a.track
        share = np.clip(sp - body, 0, 1)
        rmap = rmap + (ts - a.track) * share
    if getattr(a, 'move', None):
        mv = np.clip(polygons(a.move, W, H, 0.02) * 1.2, 0, 1)
        rmap = rmap + (a.track_move - a.track) * mv * (hold > 0.02)
    return np.clip(hold, 0, 1), rmap.astype(np.float32)


def depth_of(a, W, H):
    """How far the ground streaks, as a share of --len, by its distance from a camera that travels with the athlete:
    --depth "y0,y1,far[,near]": `far` above y0 (a lamp overhead, the sky), rising to 1 at y1 (the far wall's foot),
    and on to `near` at the bottom edge (the floor at the camera's feet streaks most; 1 when left out)."""
    if not getattr(a, 'depth', None):
        return None
    v = [float(x) for x in a.depth.split(',')]
    y0, y1, far = v[:3]; near = v[3] if len(v) > 3 else 1.0
    yy = np.linspace(0, 1, H, dtype=np.float32)[:, None] * np.ones((1, W), np.float32)
    t = np.clip((yy - y0) / max(y1 - y0, 1e-4), 0, 1)
    d = far + (1 - far) * t
    u = np.clip((yy - y1) / max(1 - y1, 1e-4), 0, 1)
    return d + (near - 1) * u


def cmd_blur(a):
    I = load(a.frame); H, W = I.shape[:2]
    matte = load_matte(a.matte, (W, H)) if a.matte else np.zeros((H, W), np.float32)
    lin = to_lin(I); L = a.len * W
    hold, rmap = parts_of(I, matte, a)
    pan = Pan(lin, hold, a.angle, a.hdr, rmap, depth_of(a, W, H))
    if a.frames:
        d = Path(a.frames_dir or Path(a.out).with_suffix('')); d.mkdir(parents=True, exist_ok=True)
        for i in range(a.frames + 1):
            t = i / a.frames; e = t * t * (3 - 2 * t)
            out = lin if i == 0 else pan.expose(L * e, a.taper)[0]
            save(to_srgb(out), d / f'{i:02d}.jpg', 93)
        print(f'blur: {a.frames + 1} frames in {d} (00 is the sharp frame, {a.frames:02d} the full shutter)')
    out, _ = pan.expose(L, a.taper)
    save(to_srgb(out), a.out)
    if a.hold_out:
        save(np.dstack([hold, np.clip(rmap / max(float(rmap.max()), 1e-6), 0, 1) * hold, hold * 0]), a.hold_out)
    held = 'nothing held: everything streaks' if not matte.any() else f'the athlete held, its own streak {a.track:g} of it'
    print(f'blur: {a.out} ({W} x {H}; streak {L:.0f} px at {a.angle:g} degrees; {held}; highlights x{a.hdr:g})')


def cmd_cut(a):
    """The athlete alone (matte only: no spray, no shadow), with the same small streak the exposure gave its edge."""
    I = load(a.frame); H, W = I.shape[:2]
    matte = gauss(load_matte(a.matte, (W, H)), W * 0.0008)
    r = a.len * W * a.track
    alp = matte
    if r >= 1.5:
        pad = int(r) + 16
        m = _rot(np.pad(matte, pad, mode='reflect'), a.angle)
        m = _rot(_streak(m, r, 0.5), -a.angle)
        y0, x0 = (m.shape[0] - H) // 2, (m.shape[1] - W) // 2
        alp = m[y0:y0 + H, x0:x0 + W]
    if a.shrink:
        alp = np.clip((gauss(alp, a.shrink) - 0.5) * 2 + 0.5 - 0.08, 0, 1)
    save(np.dstack([I, np.clip(alp, 0, 1)]), a.out)
    print(f"cut: {a.out} ({W} x {H}), the athlete on transparency with the exposure's edge")


# ---- the grade ----
def grade(I, hue, keep=0.3, chroma=0.1, matte=None, skin=0.6, contrast=0.9, black=0.15, white=0.9, lift=0.0, gamma=1.0, drift=14.0,
          vignette=0.2, burns=(), grads=(), spots=(), halation=0.0, grain=0.03, seed=7, amount=1.0, skin_hue=42.0, skin_width=24.0, neutral=0.5, shadows=0.0, white_kit=0.95):
    H, W = I.shape[:2]
    lab = lin_to_oklab(to_lin(I))
    L = lab[..., 0]
    lo, hi = np.percentile(L, 0.6), np.percentile(L, 99.6)
    t = np.clip((L - lo) / max(hi - lo, 1e-4), 0, 1)
    # a film curve: a shoulder and a toe, strength from --contrast
    s = t * t * (3 - 2 * t)
    t = t + (s - t) * (contrast - 1) * 2.2
    t = np.clip(t + lift * (1 - t) * 0.5, 0, 1)
    if shadows:     # open the deep shadows (black kit, a visor) without lifting black itself or anything above a quarter
        u = np.clip(1 - t / 0.25, 0, 1)
        t = t + shadows * t * u * u
    if gamma != 1.0:
        t = np.power(t, gamma)
    yy, xx = np.mgrid[0:H, 0:W].astype(np.float32)
    if vignette:
        r = np.hypot((xx - W / 2) / (W / 2), (yy - H / 2) / (H / 2)) / 1.4142
        t = t * (1 - vignette * np.clip(r, 0, 1) ** 2.4)
    for (bx, by, bw, bh, amt) in burns:          # kept for old pieces; a rectangle shows its edge: use grads and spots
        m = np.clip(np.minimum.reduce([(xx / W - bx) / 0.07, (bx + bw - xx / W) / 0.07, (yy / H - by) / 0.07, (by + bh - yy / H) / 0.07]) + 0.5, 0, 1)
        m = m * m * (3 - 2 * m)
        t = t * (1 - amt * m)
    for (side, reach, amt) in grads:            # a graduated filter from one edge: full at the edge, gone at `reach`
        d = {'top': yy / H, 'bottom': 1 - yy / H, 'left': xx / W, 'right': 1 - xx / W}[side]
        m = 1 - smoothstep(d, 0, reach)
        t = t * (1 - amt * m)
    for (sx, sy, sr, amt) in spots:              # a soft round burn (amount > 0) or dodge (< 0), no edge anywhere
        m = np.exp(-(((xx / W - sx) ** 2 + ((yy - sy * H) / W) ** 2) / (2 * sr * sr)))
        t = t * (1 - amt * m) if amt > 0 else np.power(np.clip(t, 0, 1), 1 / (1 + (-amt) * m))   # a dodge opens the shadows, keeps black and white
    Lg = black + (white - black) * t
    # the one colour: most chroma in the middle of the scale, the hue drifting a few degrees from shadow to light
    hdeg = hue + drift * (t - 0.5)
    C = chroma * np.power(np.clip(4 * t * (1 - t), 0, 1), 0.55) * (0.55 + 0.45 * t)
    roll = np.clip((t - neutral) / (0.98 - neutral), 0, 1); C = C * (1 - white_kit * roll * roll * (3 - 2 * roll))   # spray, lamps and white kit stay near white
    ta, tb = C * np.cos(np.radians(hdeg)), C * np.sin(np.radians(hdeg))
    # skin keeps more of its own colour, found by its hue as a colourist keys it, never by a matte: a matte's edge
    # becomes a rim round the athlete, and a body that keeps a light the scene has lost reads as pasted in
    C0 = np.hypot(lab[..., 1], lab[..., 2])
    h0 = (np.degrees(np.arctan2(lab[..., 2], lab[..., 1])) + 360) % 360
    dh = np.abs((h0 - skin_hue + 180) % 360 - 180)
    key = (1 - smoothstep(dh, skin_width * 0.55, skin_width)) * smoothstep(C0, 0.025, 0.06) * smoothstep(L, 0.22, 0.4)
    key = gauss(key, W * 0.002)
    k = keep + (skin - keep) * key
    ga = k * lab[..., 1] + (1 - k) * ta
    gb = k * lab[..., 2] + (1 - k) * tb
    out = np.stack([Lg, ga, gb], -1)
    if amount < 1:
        out = lab + (out - lab) * amount
    lin = oklab_to_lin(out)
    # bring anything outside sRGB back by lowering its chroma: the largest share of it that fits, found per pixel, so
    # a smooth field stays smooth (a fixed step leaves contour bands in it)
    bad = (lin.min(-1) < -1e-4) | (lin.max(-1) > 1 + 1e-4)
    if bad.any():
        px = out[bad]; lo = np.zeros(len(px), np.float32); hi = np.ones(len(px), np.float32)
        for _ in range(9):
            mid = (lo + hi) / 2
            t3 = oklab_to_lin(np.stack([px[:, 0], px[:, 1] * mid, px[:, 2] * mid], -1))
            ok = (t3.min(-1) >= -1e-4) & (t3.max(-1) <= 1 + 1e-4)
            lo = np.where(ok, mid, lo); hi = np.where(ok, hi, mid)
        px[:, 1] *= lo; px[:, 2] *= lo; out[bad] = px
        lin = oklab_to_lin(out)
    lin = np.clip(lin, 0, 1)
    if halation and amount > 0:
        lum = lin @ np.array([0.2126, 0.7152, 0.0722], np.float32)
        glow = gauss(np.clip(lum - 0.62, 0, 1)[..., None] * lin, W * 0.012)
        lin = np.clip(lin + glow * halation * 1.6 * amount, 0, 1)
    rgb = to_srgb(lin)
    if grain and amount > 0:
        rng = np.random.default_rng(seed)
        n = rng.standard_normal((H, W)).astype(np.float32)
        n2 = gauss(rng.standard_normal((H, W)).astype(np.float32), W / 1080 * 1.1) * 2.6
        g = (n * 0.62 + n2 * 0.38)
        lum = rgb @ np.array([0.299, 0.587, 0.114], np.float32)
        mid = np.power(np.clip(4 * lum * (1 - lum), 0, 1), 0.5) * 0.75 + 0.25
        rgb = rgb + (g * mid * grain * amount)[..., None]
    return np.clip(rgb, 0, 1)


def parse_grads(s):
    out = []
    for part in (s or '').split(';'):
        v = [x.strip() for x in part.split(',') if x.strip()]
        if len(v) == 3 and v[0] in ('top', 'bottom', 'left', 'right'):
            out.append((v[0], float(v[1]), float(v[2])))
    return out


def parse_spots(s):
    out = []
    for part in (s or '').split(';'):
        v = [float(x) for x in part.split(',') if x.strip()]
        if len(v) == 4:
            out.append(tuple(v))
    return out


def parse_burns(s):
    out = []
    for part in (s or '').split(';'):
        v = [float(x) for x in part.split(',') if x.strip()]
        if len(v) == 5:
            out.append(tuple(v))
    return out


def cmd_grade(a):
    I = load(a.frame); H, W = I.shape[:2]
    matte = load_matte(a.matte, (W, H)) if a.matte else None
    kw = dict(hue=a.hue, keep=a.keep, chroma=a.chroma, matte=matte, skin=a.skin, contrast=a.contrast, black=a.black, white=a.white, lift=a.lift, gamma=a.gamma,
              drift=a.drift, vignette=a.vignette, burns=parse_burns(a.burn), grads=parse_grads(a.grad), spots=parse_spots(a.spot),
              halation=a.halation, grain=a.grain, seed=a.seed, skin_hue=a.skin_hue, skin_width=a.skin_width, neutral=a.neutral, shadows=a.shadows, white_kit=a.white_kit)
    if a.frames:
        d = Path(a.frames_dir or Path(a.out).with_suffix('')); d.mkdir(parents=True, exist_ok=True)
        for i in range(a.frames + 1):
            save(grade(I, amount=i / a.frames, **kw), d / f'{i:02d}.jpg', 93)
    out = grade(I, **kw)
    save(out, a.out)
    print(f'grade: {a.out} ({W} x {H}; hue {a.hue:g}, keeping {a.keep:g} of the frame\'s own colour, {a.skin:g} on skin)')
    # what makes a grade read as a filter: black crushed to nothing, loud colour, and colour pushed into the light
    lab = lin_to_oklab(to_lin(out[::4, ::4])); L = lab[..., 0]; C = np.hypot(lab[..., 1], lab[..., 2])
    dark, mid = float(np.percentile(L, 2)), float(np.median(C))
    light = float(C[L > 0.7].mean()) if (L > 0.7).any() else 0.0
    print(f'grade: darkest 2% at lightness {dark:.2f} (aim 0.13 to 0.2), median chroma {mid:.3f} (aim 0.025 to 0.05), '
          f'highlights\' chroma {light:.3f} (aim under 0.04)')
    if dark < 0.12: print(f'PROBLEM black is crushed ({dark:.2f}): raise --black to 0.15, so the darks stay a charcoal in the colour')
    if mid > 0.07: print(f'PROBLEM the colour is loud ({mid:.3f}): lower --chroma or --keep, unless the frame is one strong colour by nature (a clay court)')
    if light > 0.04: print(f'PROBLEM the colour sits in the highlights ({light:.3f}): lower --neutral or raise --white-kit')


# ---- fit, clear, ink ----
def cmd_fit(a):
    im = Image.open(a.frame)
    W, H = [int(v) for v in a.size.lower().split('x')]
    fx, fy = [float(v) for v in a.focus.split(',')]
    s = max(W / im.width, H / im.height) * a.zoom
    cw, ch = W / s, H / s
    x0 = min(max(fx * im.width - cw / 2, 0), im.width - cw); y0 = min(max(fy * im.height - ch / 2, 0), im.height - ch)
    out = im.resize((W, H), Image.LANCZOS, box=(x0, y0, x0 + cw, y0 + ch))
    p = Path(a.out); p.parent.mkdir(parents=True, exist_ok=True)
    if p.suffix.lower() in ('.jpg', '.jpeg'):
        out.convert('RGB').save(p, quality=96, subsampling=0)
    else:
        out.save(p)
    print(f'fit: {a.out} ({W} x {H}), the source box {x0:.0f},{y0:.0f} {cw:.0f} x {ch:.0f} of {im.width} x {im.height}' + (' (enlarged: it will look soft)' if s > 1.25 else ''))


def cmd_clear(a):
    I = load(a.frame); H, W = I.shape[:2]
    SW, SH = [int(v) for v in a.sheet.lower().split('x')]
    lum = I @ np.array([0.299, 0.587, 0.114], np.float32)
    g = 10                                                     # one cell = 10 sheet px
    cols, rows = SW // g, SH // g
    small = np.asarray(Image.fromarray((lum * 255).astype(np.uint8)).resize((cols * 4, rows * 4), Image.BOX), np.float32) / 255
    cells = small.reshape(rows, 4, cols, 4)
    mean, busy = cells.mean((1, 3)), cells.std((1, 3))
    ok = (mean < a.light) & (busy < a.busy)
    if a.matte:
        m = np.asarray(Image.fromarray((load_matte(a.matte, (W, H)) * 255).astype(np.uint8)).resize((cols, rows), Image.BOX), np.float32) / 255
        ok &= m < 0.08
    mc = a.margin // g
    print(f'clear: calm, dark ground for light marks, in sheet px ({SW} x {SH}, margin {a.margin}). A cell is calm when its lightness is under {a.light} and its detail under {a.busy}.')
    for name, fx, fy in (('top left', 0, 0), ('top right', 1, 0), ('bottom left', 0, 1), ('bottom right', 1, 1)):
        best = (0, 0, 0)
        ys = range(mc, rows - mc) if fy == 0 else range(rows - mc - 1, mc - 1, -1)
        xs = list(range(mc, cols - mc)) if fx == 0 else list(range(cols - mc - 1, mc - 1, -1))
        limit = len(xs)
        for hcount, y in enumerate(ys, 1):
            run = 0
            for x in xs[:limit]:
                if not ok[y, x]:
                    break
                run += 1
            limit = min(limit, run)
            if limit == 0:
                break
            if limit * hcount > best[0]:
                best = (limit * hcount, limit, hcount)
        _, bw, bh = best
        x = a.margin if fx == 0 else SW - a.margin - bw * g
        y = a.margin if fy == 0 else SH - a.margin - bh * g
        print(f'  {name:<13} {bw * g:>4} x {bh * g:<4} px   at left {x}, top {y}' + ('' if bw * bh else '   (nothing calm here: move the crop, burn the corner in the grade, or leave it empty)'))
    share = ok.mean()
    print(f'  {share * 100:.0f}% of the sheet is calm and dark' + ('' if share >= 0.22 else ': under 22%. The marks need a quarter of the sheet; crop wider or burn a side (grade --burn).'))


def cmd_ink(a):
    I = load(a.frame)
    lab = lin_to_oklab(to_lin(I)).reshape(-1, 3)
    top = lab[lab[:, 0] >= np.percentile(lab[:, 0], 93)]
    aa, bb = float(top[:, 1].mean()), float(top[:, 2].mean())
    C, h = math.hypot(aa, bb), (math.degrees(math.atan2(bb, aa)) + 360) % 360
    c = min(0.03, max(0.012, C * 0.45))
    print(f'ink: oklch(0.955 {c:.3f} {h:.0f})   (the frame\'s highlights are oklch({top[:, 0].mean():.2f} {C:.3f} {h:.0f}); put the value in --mg)')


def main():
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    sub = ap.add_subparsers(dest='cmd', required=True)
    def motion(p):
        p.add_argument('--matte'); p.add_argument('--angle', type=float, default=0.0); p.add_argument('--len', type=float, default=0.10)
        p.add_argument('--track', type=float, default=0.06); p.add_argument('--hdr', type=float, default=4.0); p.add_argument('--taper', type=float, default=0.3)
        p.add_argument('--spray', type=float, default=0.0); p.add_argument('--attach'); p.add_argument('--fade'); p.add_argument('--ground')
        p.add_argument('--track-spray', type=float, default=None); p.add_argument('--move'); p.add_argument('--track-move', type=float, default=0.4); p.add_argument('--depth'); p.add_argument('--grow', type=float, default=0.0015); p.add_argument('--attach-dark', type=float, default=None); p.add_argument('--hold'); p.add_argument('--hold-light', type=float, default=None)
    p = sub.add_parser('fit'); p.add_argument('frame'); p.add_argument('--out', required=True); p.add_argument('--size', default='2160x2700'); p.add_argument('--focus', default='0.5,0.5'); p.add_argument('--zoom', type=float, default=1.0); p.set_defaults(fn=cmd_fit)
    p = sub.add_parser('blur'); p.add_argument('frame'); p.add_argument('--out', required=True); motion(p); p.add_argument('--frames', type=int, default=0); p.add_argument('--frames-dir'); p.add_argument('--hold-out'); p.set_defaults(fn=cmd_blur)
    p = sub.add_parser('cut'); p.add_argument('frame'); p.add_argument('--out', required=True); motion(p); p.add_argument('--shrink', type=float, default=0.0); p.set_defaults(fn=cmd_cut)
    p = sub.add_parser('grade'); p.add_argument('frame'); p.add_argument('--out', required=True); p.add_argument('--hue', type=float, required=True)
    p.add_argument('--keep', type=float, default=0.3); p.add_argument('--chroma', type=float, default=0.1); p.add_argument('--matte'); p.add_argument('--skin', type=float, default=0.6)
    p.add_argument('--contrast', type=float, default=0.9); p.add_argument('--black', type=float, default=0.15); p.add_argument('--white', type=float, default=0.9); p.add_argument('--lift', type=float, default=0.0); p.add_argument('--gamma', type=float, default=1.0)
    p.add_argument('--drift', type=float, default=14.0); p.add_argument('--vignette', type=float, default=0.2); p.add_argument('--burn'); p.add_argument('--grad'); p.add_argument('--spot'); p.add_argument('--halation', type=float, default=0.0)
    p.add_argument('--skin-hue', type=float, default=42.0); p.add_argument('--skin-width', type=float, default=24.0); p.add_argument('--neutral', type=float, default=0.5); p.add_argument('--shadows', type=float, default=0.0); p.add_argument('--white-kit', type=float, default=0.95)
    p.add_argument('--grain', type=float, default=0.03); p.add_argument('--seed', type=int, default=7); p.add_argument('--frames', type=int, default=0); p.add_argument('--frames-dir'); p.set_defaults(fn=cmd_grade)
    p = sub.add_parser('clear'); p.add_argument('frame'); p.add_argument('--matte'); p.add_argument('--sheet', default='1080x1350'); p.add_argument('--margin', type=int, default=58)
    p.add_argument('--light', type=float, default=0.5); p.add_argument('--busy', type=float, default=0.07); p.set_defaults(fn=cmd_clear)
    p = sub.add_parser('ink'); p.add_argument('frame'); p.set_defaults(fn=cmd_ink)
    a = ap.parse_args()
    if getattr(a, 'matte', None) and not Path(a.matte).exists():
        sys.exit(f'error: no such matte: {a.matte}')
    if not Path(a.frame).exists():
        sys.exit(f'error: no such file: {a.frame}')
    a.fn(a)


if __name__ == '__main__':
    main()
