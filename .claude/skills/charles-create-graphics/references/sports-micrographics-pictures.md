# Sports micrographics: the photograph

Where the frame comes from, and the three moves that make it this look's picture: the crop, the slow shutter, the
one colour. Read it at step 2 of [sports-micrographics.md](sports-micrographics.md).

**Contents:** What the frame must be · Where it comes from · Fit, matte, shutter, colour · How to tell each move
worked · The plain frame, for a build in steps

`<style>` is the skill's `style/sports-micrographics/` folder. `photo.py` there does every move below
(`python3 <style>/photo.py -h`); it needs Pillow and NumPy and nothing else.

## What the frame must be

One athlete, sharp, caught at the top of the move. The slow shutter and the colour are made afterwards from this
frame, so a frame that is already blurred or already graded cannot be used: its blur cannot be shaped and its colour
cannot be taken back.

It passes these, in order:

1. **A strong angle.** Straight down from above, from the floor looking up, or level with the athlete and close.
   Never from the stands at eye level. Why: seen from above the ground becomes a field of one colour; seen from the
   floor the athlete is cut by the frame. An eye-level frame from mid-distance is the snapshot this look starts from
   and leaves.
2. **The athlete is one shape you can name at 330 px wide,** 55 to 75% of the sheet's long side, cut by an edge or
   sweeping across the sheet on a diagonal. Shrink the frame to 330 px and say the sport aloud. Why: a blind judge
   read a front-crawl swimmer from above as "a dark blob" and "a smear", and the person this skill was built for
   called that poster "terrible" before he had read a word on it.
3. **A quarter of the frame is calm and dark,** in one or two blocks that touch the frame's corners: deep water,
   shadowed stands, a dark hall, sky. The marks sit there. `photo.py clear` measures it after the grade; under 22%,
   find another frame.
4. **The scene owns one colour** (blue water, pine boards, clay, ice, a lit hall). The grade deepens that colour.
5. **Nothing lettered:** no numbers, sponsor boards, scoreboards, flags, logos or watermarks, on the kit or in the
   ground. The sheet's own figures are the only figures on it.
6. **It is big enough:** 1,500 px across the part you keep. The shutter and the grain forgive a 1.4 times
   enlargement; no more.

## Where it comes from

```
Is there a real photograph you may use?
├── Yes: the person's own, or one whose licence allows it (Unsplash and Pexels allow use without credit; a
│        Wikimedia Commons file states its licence; a museum or agency file needs the right in writing)
│        → use it. Record the photographer, the page and the licence in pic/sources.json.
└── No  → generate it with the image model this session has. Say in one line that the photograph is generated.
          Never pass off a generated frame as a real athlete, and never ask for a real person. With no image
          model either, say so and ask for a photograph they may use.
```

A generated frame is asked for the way a picture editor briefs a photographer, in this order: the moment (the
sport, the move, what each limb is doing), the position and lens (straight down from a gantry; from the floor
beside the piste, wide lens; low on the infield, looking up the banking), the light (hard sun; one spotlight from
above and behind; warm arena light), the place and its one colour, where the calm dark ground is, the kit (plain,
no marks), then the refusals: "sharp, frozen at 1/2000 s, no motion blur; sports photojournalism; no text,
numbers, logos or watermarks anywhere". Ask for 4:5 at the model's largest size.

- Make three and keep one. Open each at full size and count: hands, arms, wheels, the blade, the oars. Why: an
  image model's commonest sports faults are a sixth finger on the handlebar, a third arm in the spray and a bicycle
  with its chain on the wrong side, and each is the first thing a viewer who plays the sport sees.
- Never ask the model for the blur, the colour, a poster, a design or any lettering. Why: its blur is baked in and
  cannot be animated or tuned, its type is never type, and "poster" brings a layout with it.
- Never give an image model anyone else's picture as a reference.

## Fit, matte, shutter, colour

```bash
python3 <style>/photo.py fit work/frame.png --out pic/sharp.jpg --focus 0.52,0.44 --zoom 1.15
```

`--focus` is the point of the frame to hold (fractions, read off `print.mjs grid`), `--zoom` crops in. Crop until
the athlete is cut by an edge or runs corner to corner.

**The matte** is the athlete with the equipment on transparency, from any background remover (the image model's
own, BiRefNet, rembg), fitted with the same `--focus` and `--zoom` as the frame:

```bash
python3 <style>/photo.py fit work/matte.png --out pic/matte.png --focus 0.52,0.44 --zoom 1.15
```

With no matte the shutter still works, but everything streaks, the athlete with the ground.

**The slow shutter** is a pan: the camera follows the athlete through the exposure, so what travels with the
athlete holds and everything else streaks. Every part streaks by its OWN length, as light does on film.

```bash
python3 <style>/photo.py blur pic/sharp.jpg --matte pic/matte.png --out pic/blur.jpg --angle 172 --len 0.09 --track 0.03 \
        --attach "0.02,0.86 0.30,0.78 0.60,0.80 0.42,0.88 0.08,0.93"
```

`--angle` is the direction of travel (0 to the right, 90 down, 180 to the left, -90 up) and `--len` the streak of
the ground, as a share of the sheet's width. The rest says what travels with the athlete and how far each part
streaks on its own (a share of `--len`):

| What | Flag | Why |
| --- | --- | --- |
| the athlete, with the equipment | `--matte`, streaking `--track 0.03` to `0.05` | no pan follows a body perfectly; a body with no streak beside streaked ground reads as cut out, and above 0.05 a face and a suit's ribbing go "smoothed and waxy" |
| the athlete's rim: thin bright things (a strap, a lace, hair) and dark kit's fringe | `--grow 0.003` to `0.004` (how far past the matte the hold reaches, a share of the width) | a matte stops a few pixels short of the body: a streak turns a strap into "a white scratch" and the fringe of black jammers into dark teeth, "ragged edges" |
| the athlete's shadow | `--attach "x,y x,y ..."` (polygons in fractions of the frame round the shadow), with `--attach-dark 0.25` so only the shadow inside them holds and the lit floor round it streaks | a shadow travels with the body: a contact shadow streaked like the scenery "floats" the wheel, and a shadow held only in part tears into "a black comb-tooth edge". But a polygon that held lit floor too left "only the band of lights streaked; the floor stays sharp, so the pan doesn't add up" |
| a thin bright thing on the athlete the matte missed (a lace tip, a strap's end) | `--hold "x,y x,y ..."` with `--hold-light 0.8` (only what is lighter than that holds) | streaked, a lace tip grew "a needle-thin spike" a judge called generated; held as a box, the floor round it stopped streaking in a rectangle |
| white water, snow or dust the body throws | `--spray 0.15` to `0.25` (how far from the body, a share of the width), streaking `--track-spray 0.3` | it travels with the body but flies on its own: frozen droplets on streaked water read "as if shot at two shutter speeds", fully streaked spray goes "muddy" |
| white near the body that is NOT spray: a lane rope, a painted line | `--ground "x,y x,y ..."` | the spray key finds white by colour; a held chunk of rope beside a streaked rope is a seam ("half sharp, half smeared") |
| a part that moves against the body by turning (the feet and cranks of a rider, a wheel) | `--move "x,y x,y ..."`, streaking `--track-move 0.18` | a pan slow enough to streak the boards would blur pedalling feet: a judge read frozen feet as the tell. Not a striking arm: a sword arm streaked on its own read as "a missed frame" |
| the ground's distance from a camera that travels with the athlete | `--depth "y0,y1,far"`: `far` (0.2) above y0, rising to 1 at y1 | a camera tracking at floor level streaks the near floor hard and the far wall and its lamps hardly at all; one length everywhere turned a lamp into "a flat-topped smudge" and cost the picture its mood |
| the part of the athlete IN the ground (legs under water, a boot in snow) | `--fade x0,y0,x1,y1` | lets go of the hold from the first point to the second, so that part streaks with the ground |

```
What moves in the frame?
├── the athlete crosses it (a rider, a runner, a skater, a rower)
│     → --angle along the travel, --len 0.08 to 0.10, --track 0.03, --attach the shadow
├── the athlete strikes from one spot (a lunge, a serve, a punch)
│     → --angle along the strike, --len 0.07, --track 0.03, --attach the shadow with --attach-dark 0.25,
│       --grow 0.004, --hdr 3, --depth with a near factor (the floor at the camera's feet streaks most), and LIGHTS
│       behind the athlete for the pan to streak (below); never --move the striking part
└── seen from above, through water, sand or snow
      → --angle along the body, --len 0.10 to 0.12, --track 0.035, --spray 0.22 --track-spray 0.3, --ground the rope
```

- **Highlights carry their light** (`--hdr`, 4 by default; 6 for spray, glints or a white rope; 3 where a bright
  hair or lace sits just outside the matte, or it streaks into a whisker): they are pushed up before the streak to
  the energy they had before the camera clipped them, and brought back after it by the exact inverse, so a pixel the
  streak does not touch comes back as it was. Why: averaged as they are, spray and glints streak into grey mud;
  carried as light, they streak into lines of light, as on film.
- **The ground behind the athlete is filled along the pan before it streaks,** so the athlete's colour never runs
  into the ground. Why: the earlier way, the blur divided by the matte's blur, left a halo, a red fringe and hard
  bright patches wherever the athlete hid most of a streak, and judges read all three as "a filter".
- **Each part streaks by its own length, laid down once.** Never a sharp copy mixed with a smeared one, and never a
  ghost trail: a sharp body over its own faint smear is a double image, and judges called it "ghosting" and "a zoom
  glow".
- Why the athlete holds at all: in blind pairs a frame whose athlete was smeared always lost to the frozen frame
  ("blurred and darker" against "sharp"), while a pan that held the rider and streaked the boards always won.

Open `pic/blur.jpg` beside `pic/sharp.jpg` at 330 px. The streaked one must look faster AND like a photograph a
picture editor would choose. When a blind judge prefers the sharp frame, read why: it is nearly always one part
streaking by the wrong length.

**A dark hall gives a pan nothing to streak.** A fencer lit by one spotlight in a black hall lost five blind pairs
in a row to its own sharp frame: the floor's streak cannot be seen at 330 px ("you can't tell them apart"), a
streaked spotlight reads as "a flat-topped smudge", and a striking arm streaked on its own reads as "a missed
frame" ("a lunge is a held pose ... the lunge carries the action on its own"). What won was the hall's own lights:
one edit of the sharp frame added the low row of lamps a real hall has along its far wall, and the pan turned them
into light trails behind a sharp athlete, "how a real panning shot looks". So for an indoor frame, ask for (or add
with one edit of your own frame) small lights behind the athlete at the height of the ground: edge lamps, a
scoreboard's glow, a row of windows. Keep them below the marks' corners. An edit re-renders the whole frame and
shifts its colours: check that it did not move (the kit's `look` on a corner, or a phase correlation) and map the
colours back with per-channel curves fitted outside what the edit changed.

**The one colour:**

```bash
node <kit>/print.mjs palette pic/blur.jpg          # the frame's own colours in OKLCH: take the hue of its largest field
python3 <style>/photo.py grade pic/blur.jpg --out pic/graded.jpg --hue 58 --keep 0.42 --skin 0.8 \
        --grad "right,0.3,0.3;bottom,0.3,0.58" --spot "0.545,0.29,0.035,-0.9"
```

- `--hue` is the scene's own colour, deepened: water to cobalt (250 to 262), pine boards to amber or orange (45 to
  70), clay to red (25 to 35), grass to green (140 to 150), ice to cyan (215 to 230). A dark hall has no colour of
  its own and takes any; choose one no other piece in the job uses. Why: a colour laid against the scene's own lost
  every blind pair to the ungraded frame ("magenta water stops reading as a pool", "cobalt turns 250 m of pine into
  ice"); the scene's own colour deepened won.
- **Matte, quiet, never crushed.** The darks stay a charcoal in the colour (`--black` 0.15: the darkest 2% at a
  lightness of 0.13 to 0.2), the colour lives in the shadows and middle tones, and the highlights go almost white
  (chroma under 0.04). Keep it quiet: `--chroma` 0.08 to 0.11 and `--contrast` 0.85 to 0.9, so the median chroma
  lands at 0.025 to 0.05. The one exception is a frame that is one strong colour by nature, like a clay court: its
  chroma may go higher, and its highlights still go near white. `photo.py grade` prints all three numbers and a
  PROBLEM when one is off. Why: Charles called the reference posters' grading "MUCH more tasteful" than ours (2 Dec
  2026). Measured, their darkest 2% sit at 0.12 to 0.21, the quiet ones' median chroma at 0.026 to 0.037 and their
  highlights' at 0.01 to 0.04, while ours crushed black to 0, ran the median chroma to 0.07 and tinted the light
  amber, which reads as a digital filter laid over a photograph.
- **One colour for everything in the frame, the athlete included.** `--keep` 0.25 to 0.45 is how much of every
  pixel's own colour survives. Skin keeps more (`--skin` 0.8; 0.88 against a cold colour such as a pool's navy, or
  the body goes grey), found by its hue the way a colourist keys it (`--skin-hue 42`, `--skin-width 24`: skin sits
  at OKLCH hue 30 to 55, pine boards at about 73). Never keep the athlete's colour by the matte. Why: a matte's edge
  becomes a rim ("a green glow rings the whole fencer"), and an athlete in colours the scene has lost (a navy suit
  on amber boards) reads as pasted in. A grade wins only while the athlete keeps a body: tone, the face, the
  muscles and warm skin, not the kit's own colours.
- **Where the marks sit, burn with light, never with a box:** `--grad "side,reach,amount"` darkens from one edge
  like a graduated filter (`top`, `bottom`, `left`, `right`; reach 0.2 to 0.3 of the frame, amount 0.2 to 0.6);
  `--spot "x,y,r,amount"` is a soft round burn, or with a negative amount a dodge (-0.9 opens a face under a visor).
  Why: a rectangle's edge shows however soft it is ("a hard-edged bright patch in the boards", "a dark box"), and a
  face the grade crushed to black loses the athlete's body.
- **White kit stays white.** `--neutral` (0.5) is where the highlights start to lose the colour and `--white-kit`
  (0.95) how much of it they lose, as film keeps colour in the shadows and middle tones. For white kit in a dark
  hall use `--neutral 0.42 --white-kit 0.95 --shadows 0.6`. Why: tinted into the highlights, a fencer's whites
  went "mint and sickly", "dyed rather than lit", and the colour step lost to the ungraded frame; kept white, a
  blind judge called the same grade "a black-and-green duotone on white paper" and ranked the ungraded frame last.
- `--shadows 1` to `1.5` on black kit (jammers, a skinsuit, a visor): it opens the deep shadows without lifting black,
  so the fabric keeps its sheen. Why: graded flat, black jammers read as "flat black ... the swimmer looks pasted on".
- `--white 0.8` to `0.85` and `--gamma 1.25` to `1.35` on a bright scene (pale boards, snow, sand, a sunlit court), so
  the ground comes down to a middle tone and the marks stay the lightest thing on the sheet.
- `--contrast` 1.1 at most, even on bare skin (1.2 turned a swimmer's back "plastic-looking, HDR"). `--halation` stays
  0: the grade's own glow round a bright athlete on a dark ground reads as a cut-out.
- In a job of several pieces no two share a hue within 60 degrees.

Then the two things the sheet takes from the finished frame:

```bash
python3 <style>/photo.py ink pic/graded.jpg                      # the marks' ink: put the value in --mg
python3 <style>/photo.py clear pic/graded.jpg --matte pic/matte.png   # the calm rectangle at each corner, in sheet px
```

To stand the athlete in front of the numeral, cut the athlete from the finished frame with the exposure's own numbers:

```bash
python3 <style>/photo.py cut pic/graded.jpg --matte pic/matte.png --out pic/subject.png --angle 172 --len 0.09 --track 0.05
```

## How to tell each move worked

Open each file at full size and at 330 px wide.

| Move | It worked when | It failed when |
| --- | --- | --- |
| fit | the athlete is cut by an edge or runs corner to corner; no limb is nicked by an edge | a whole figure floats in the middle; a fingertip or a wheel is shaved by 20 px |
| matte | its edge follows hair, fingers, spokes and the blade | a halo of the old ground, a hole in a wheel, a missing blade: remake it |
| blur | at 330 px you still name the sport, and the frame looks faster AND like a better photograph than the sharp one | the spray is mud or frozen (`--spray`, `--track-spray`), a rope or line is half held (`--ground`), the shadow streaks or tears under a held body (`--attach`), a lamp is smudged (`--depth`), the athlete looks cut out or waxy (`--track` 0.03), nothing changed (longer `--len`, `--move` the striking part) |
| grade | one colour through the whole frame, the athlete included; skin, a face, darks that stay a charcoal in the colour, and near-white light | a flat duotone (raise `--keep`), a rim round the athlete (the old matte keep: remove it), a crushed face (`--spot` dodge), a box where a burn was (use `--grad`) |

## The plain frame, for a build in steps

A build that starts from "a plain photo" needs one: the same athlete, place and kit from the stands at eye level,
mid-distance, the athlete small and near the centre, flat light. Make it by editing the sharp frame (so the athlete
and the venue stay the same), fit it to the sheet, and name it `pic/plain.jpg`. It must be dull without being ugly:
an ordinary photograph, not a bad one.
