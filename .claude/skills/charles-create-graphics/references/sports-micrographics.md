# Sports micrographics

The sports micrographics look: a sharp sports photograph from a strong angle, put on a slow shutter and under one
colour, one giant numeral, and small light marks in tight blocks, each mark drawn from a number of the sport. A
poster. Read it whole before making one.

**Contents:** Goal · 1. The record, then the one number · 2. The photograph · 3. The numeral · 4. The marks ·
5. Where everything goes · 6. Words · 7. Render, read the checks, look twice · 8. More than one piece ·
9. A build in steps, only when asked for one · Never · Deliver

## Goal

A sheet that is read twice. From across a room: an athlete caught mid-move, one colour, one number. From a hand's
width: an instrument panel in which every dial, plan and table states something true about that sport, in one mono
face, packed into blocks as tight as a label on a machine. The photograph is loose and the marks are strict; that
contrast is the look.

It is judged on a phone beside the best sports posters of this kind, and it fails in four ways:

- **Marks with nothing in them:** a globe turned to no place, a barcode of nothing, a code printed five times, "SYSTEM
  ACTIVE". They are what makes a sheet read as generated.
- **A photograph the blur destroyed,** or one that was never a good photograph.
- **A set that shares one skeleton.**
- **No micrographics.** Blind judges call every bracket and barcode "stock". In one job that advice was followed all
  the way: the marks came off, three document jokes went on in their place (a care label, a ticket, a rating plate),
  the judges ranked the pieces first, and the person who had asked for micrographics called them terrible. The
  answer to "stock" is a mark that carries a number, never no marks.

`<kit>` is the skill's `kit/` folder (`<kit>/README.md` lists every command and component). This look's own parts are
in the skill's `style/sports-micrographics/` folder (`<style>` below): the components (`micro.js`, `micro.css`,
`fonts/`), the photograph's tool (`photo.py`), a starter (`new.mjs`) and two templates. Finding and preparing the
photograph is in [sports-micrographics-pictures.md](sports-micrographics-pictures.md).

## Steps

### 1. The record, then the one number

Start the piece and a notes file before any layout:

```bash
node <style>/new.mjs <dir> --sheet        # piece.html, sheet.html, style.css, style.js, fonts/, pic/, work/, out/
```

In `<dir>/notes.md` write twelve facts about the sport or more, each with where it came from. Fetch them; never
write one from memory. They come from three places:

- **The rulebook** of the sport's governing body: the size of the field of play, what the equipment may weigh and
  measure, how a point is timed and scored, what the athlete must and must not do.
- **The venue's own record,** when the piece is set somewhere: its length, its surface, what it is built of, its
  coordinates.
- **Arithmetic on those,** shown: 200 m in 9.73 s is 74.0 km/h.

A performance figure (a split, a stroke rate, a speed, a heart rate) goes on only as a published result with its
date and source. Never invent one. Why: "POWER: 78%" is the commonest line on a generated sports poster and the
first one a reader who plays the sport laughs at; a rule or a measurement cannot be wrong for the frame.

Then find the one number. These questions produce it:

- **Which number does the frame show?** (The track is banked 42 degrees, and the whole frame tilts by it.)
- **Which number decides the sport?** (An épée's tip closes at 750 grams. A swimmer must surface by 15 metres.)
- **Which number is on the athlete?** (Lane 4, where the rules put the fastest qualifier.)

One to three figures, with a unit or a word that says what it counts. Why a true number: the references print "07"
twice and it counts nothing; a number that counts something is the one place this sheet can beat them at a glance.

- A request for someone's own team, club or event: the numbers are theirs (a shirt number, a date, a distance).
  Use what they gave and never invent a fixture, a time or a name.

### 2. The photograph

Follow [sports-micrographics-pictures.md](sports-micrographics-pictures.md): one sharp frame from a strong angle,
the athlete one big shape cut by an edge, a quarter of the frame calm and dark. Then `photo.py`, in this order:
`fit` (the crop), `blur` (the slow shutter, the athlete held by a matte), `grade` (the scene's own colour,
deepened), `ink` (the marks' colour, into `--mg`) and `clear` (where the marks can sit).

Open `pic/graded.jpg` at 330 px wide before going on. You can name the sport, the athlete has a body, and one
colour owns the frame. If not, the fault is here and no mark will fix it.

### 3. The numeral

Set in Archivo, in ONE cut chosen by how many figures it has:

```
How many figures?
├── one          → wide black (.numeral.w), its ink 22 to 30% of the sheet's height: one figure can be enormous
├── two          → compressed black (.numeral.x), its ink 24 to 32% of the height
└── three        → compressed black (.numeral.x), its ink 14 to 20% of the height; or regular (.numeral), sized by
                   width (data-ink-w) to span the measure, when a band across the sheet is free for it
```

- **Size it by its ink:** `data-ink-h="310"` (or `data-ink-w`). The element becomes the figures' own ink box, so
  `left`, `top`, `right` and `bottom` put the ink itself on the margin. Why: a judge measured a numeral 15 px from
  the top beside a 51 px side margin; a line box always carries side bearings and space above the figures.
- **Where:** the largest calm corner `clear` reports, on the margin. It never covers the athlete's head, hands or
  the equipment's best shape.
- **Behind the athlete, once, when the frame offers it:** a big simple part of the athlete (a back, a helmet, a
  thigh) may stand in front of a third to a half of the figures' height. Cut the athlete with `photo.py cut` and
  lay `pic/subject.png` over the numeral. Never behind a thin part (an arm, a blade, a spoke). Why: tucked behind
  a mass, the number and the picture are one sheet; notched by a thin part, it reads as a damaged figure.
- **What it counts** is set beside its top or its foot in `.unit`, a cap height of 1.5% of the width or more: a unit
  ("G", "°") or one word ("LANE"). This and the numeral are the only set type on the sheet; everything smaller is a
  mark.

### 4. The marks

Render the components sheet once (`node <kit>/print.mjs render <dir> --html sheet.html`) and look at it: every part,
with real numbers in it. A part is a `<print-orn name="mg-...">` drawn from its attributes, so a part with nothing
to say has nothing to fill it with.

| It says | Parts | It needs |
| --- | --- | --- |
| Where on the field of play | `mg-venue` (pool, velodrome, piste, track, court: plans to scale) | a lane, a distance, a share of a lap |
| Where on Earth | `mg-globe` with the coordinates in `mg-lines` | the venue's latitude and longitude |
| What the rules fix | `mg-kv` (keys and values on one measure), `mg-table` (ruled) | three to five rule figures with units |
| Which moment this is | `mg-phases` (list or line), `mg-dial` (a clock), `mg-faces` | the move's named phases, in order, and which one the frame shows |
| How much, against a scale | `mg-ruler`, `mg-angle`, `mg-bars`, `mg-count`, `mg-wave`, `mg-polar` | a value and the range it sits in |
| A name or a code | `mg-label` (brackets, pill, tag, cells), `mg-matrix` (scoreboard lamps), `<print-barcode>` | the event, the stroke, the weapon; a barcode encodes that same code and scans |
| This thing, in the photograph | `mg-reticle` round the head or the hand, `mg-leader` from a thing to its figure | something in the frame worth pointing at |

**A module** is two to four parts stacked on ONE measure (`.mg-stack`, 22 to 26% of the sheet's width), one unit
(`--u`, 12 px) apart: a label or a heading, an instrument or a plan, a block of lettering. Every part inside is
made to the module's width (`w="250"` on each), so the block closes on both edges. Side by side on one baseline
they are a `.mg-row`.

- **Each module answers one question** from the table's first column. Three to five modules a sheet, six parts in
  the largest. Why: a block that answers "where is this" (a plan, the place's coordinates, the venue's figures) is
  read as an instrument; the same three parts scattered to three corners are read as garnish.
- **Lettering inside a module has two sizes:** the data at `font="11.5"` (a cap height of 0.85% of the width; never
  under 10.5) and one label two to four times that. Why: a phone shows the data as texture and that is its job
  there; the label is what a phone can still read.
- **One line weight** (`stroke`, 1.25) through every part of a piece. Solids are for one thing a module (the current
  phase, the lane, the bar that matters).
- **At most two marks tied to the photograph** (a reticle, a leader), each on something the facts name.
- **Leave the athlete clean.** No mark crosses the head, the hands or the equipment's best shape, except the one
  reticle that frames it. Nothing comes nearer than one margin to a fingertip, a toe or the equipment. Why: a judge
  measured fingertips 35 px from a table and called it crowding.
- **Rows that answer each other share a pitch.** A second row under a chart (the seed under each lane) sits on the
  chart's own columns (`labels2`), and the rows are named at their left (`rowlabels`). Why: two rows that "nearly
  line up but don't" were the second fault named on a poster, and a chart "has no key" was the third.
- **A barcode carries its own code** set under it, spaced out to the bars' width (`mg-lines` with `w` and
  `justify`), as a real label does.
- **Two parts that show one thing agree.** A plan beside a chart has the chart's count (eight lanes under eight
  seeds). Why: a ten-lane pool under an eight-lane seeding was the one figure a judge called wrong on a sheet
  whose every number was true.
- **A leader ends on the thing its words name.** NO BRAKE LEVERS may end on the hand on a bare bar; NO BRAKES
  ending on a glove "points at a glove, not the fork".

Why modules and not single marks: the sheets this look is measured against scatter one ornament to a corner. The
work that reads as designed packs its marks into blocks as tight as a rating plate, beside a picture left alone.

### 5. Where everything goes

Positions come from the photograph, never from the template. Read `photo.py clear`: it reports the calm, dark
rectangle hanging from each corner of the margin.

```
Where is the calm ground?
├── one side, top to bottom (28% of the width or more)   → COLUMN: the modules stack down that side on one
│                                                           measure; the numeral takes the far top or bottom corner
├── a band across the top or the foot (16% of the        → BAND: the modules sit side by side along it, tops or
│   height or more)                                         feet on one line; the numeral takes a far corner
├── two or three corners                                 → CORNERS: one module a corner; the numeral takes the
│                                                           largest
└── nearly everywhere (a dark hall, a night sky)         → FIELD: the modules form a grid across the sheet with
                                                            the athlete showing between them; the numeral is the
                                                            largest cell
```

- **One margin,** `--m`, 5.4% of the width, on all four sides. The numeral's ink, every module's outer edge and every
  cap top on the first line sit on it. Why: unequal margins are the first thing a judge measures.
- **Modules line up with each other:** two tops, two feet or two edges that miss by 4 to 16 px are read as errors,
  never as choices.
- **A corner with nothing true to say stays empty.**
- Where a module's ground is not dark enough for light marks, darken it in the grade with light: a graduated
  filter from the nearest edge (`photo.py grade --grad "bottom,0.3,0.55"`) or a soft round burn (`--spot`). Never
  lay a panel under the marks, and never burn a rectangle. Why: a panel reads as an app's card laid on a
  photograph, and a rectangle's edge shows however soft it is ("a dark box", "a hard-edged bright patch"); a grad is
  the photograph's own shadow.
- **One line at the foot.** A numeral, a table and a barcode that all sit low share one bottom edge. Why: a numeral
  ending 137 px above the edge beside a barcode ending 59 px above it was read as "two bottom lines".
- **Something true sits on the bottom margin.** When the numeral or the last module must stop short of the foot (a
  platform's interface will cover it), run one slim part along the bottom margin: a scale of the field of play, the
  venue's plan and figures. Why: "the top margin is 50 px against 137 px under the numeral", and a sheet with no
  type in its lower half was called top-heavy, with "dead space" at the foot.
- **No label under a bright line of the photograph** (a blade, a lane rope, a rail, a spoke): look where the line
  runs to the sheet's edge before placing anything on that side. Look again after the slow shutter: a streaked rope
  or rail is wider and brighter than the sharp one, and a label that cleared it can now sit on its streak.
- **What explains the numeral sits with it,** in one column on the numeral's own edge: its unit or word, its caption,
  the chart that proves it. Why: a caption set apart in the band beside the numeral read as "the heading of the
  callout under it", and a chart parked in the spray below the numeral "sits in the splash, and its small labels
  can't be read"; stacked under the numeral, the three read as one statement.
- **A chart's small labels need calm ground at full size.** Where the photograph's spray or grain runs under a
  chart, burn a soft spot under it in the grade (`--spot`), never a panel.
- If the piece will be shown under a platform's interface, keep the foot's last tenth free of anything that matters.

### 6. Words

Every figure is checkable against notes.md. 40 to 90 words and figures, all of them inside marks.

- **Nothing is printed twice,** with one exception: the numeral's number may appear once more, in the legend of the
  part that draws it (a protractor drawn at 42 degrees is labelled 42°). Why: judges counted each repeat ("0973
  reused", "REF printed twice") as carelessness, and counted a diagram that "draws 42° but labels only 12°" as a
  gap.
- **A rule is quoted by what it says, not by its number.** Why: rulebooks are renumbered; a judge who knew the old
  numbering called a correct article number wrong.
- **Two figures that look alike do not share a sheet.** A weapon of 770 g beside a tip that closes at 750 g "reads
  like a typo" whatever their keys say: print the one the idea needs.
- **One word, one meaning.** GUARD for a stance, for a part of the weapon and in a callout is three meanings: EN
  GARDE, BELL GUARD.
- **Keep the record's form:** a time as 9.73 S, coordinates to four places with their hemisphere, a rule by its
  number.
- **Capitals, in the record's words.** A key is the quantity ("BLADE", "WATER", "BANKING"), a value is the figure
  with its unit ("90 CM", "25 TO 28 °C", "42°").
- **No real brand's mark or name** (a swoosh beside an invented company is someone else's trademark), no athlete's
  name unless the piece is theirs, no bank details, no "FOR INTERNAL USE ONLY".
- Spell-check every line: one misspelt word in the line pretending to be official ("DISTRIRUTE") is the classic
  generated tell.

### 7. Render, read the checks, look twice

```bash
node <kit>/print.mjs render <dir>          # out/piece.png, out/piece-phone.png, check and PROBLEM lines
```

1. Fix every `PROBLEM` line.
2. Open the piece at 330 px wide. In three seconds: name the sport, read the numeral, see the marks as blocks. A
   mark you cannot find at this size is too faint or on the wrong ground; lettering you cannot read at this size
   is as it should be.
3. Open `out/piece.png` at full size and walk it: the four margins; every module closed on both edges; no part
   touching another, the athlete or an edge; every solid crisp; then read every figure against notes.md.
4. The blind check: `node <kit>/print.mjs check <dir>/out/piece.png --route sports`, then a fresh agent ranks the
   lettered images without knowing which is yours, names the three weakest things in each, and says which look
   generated or templated. Fix what it names in yours, with one exception: when it calls a mark "stock", give the
   mark a number or a job; do not remove the marks. Repeat with a new agent until yours is not last and is not
   called generated twice running.

### 8. More than one piece

Before placing anything, write each piece's row in notes.md:

| Piece | Sport and angle | Hue | Numeral (figures, cut, corner) | Structure | The modules' questions |
| --- | --- | --- | --- | --- | --- |

No two rows share a hue within 60 degrees, a numeral cut, a numeral corner or a structure. Why: three posters built
to one recipe, side by side, were called "one template applied three times" by five judges in a row, while each
ranked first. The recipe is the look; its parts are what can differ.

Then vary the three things a judge named when the layouts already differed ("one monospace font, dot leaders and
callout lines ending in rings"):

| What repeats | The choices |
| --- | --- |
| The small face | Martian Mono (the default) on at most two pieces; `<html data-mg-face="grot">` sets the third in Archivo capitals, a size up (15.5 where the mono is 14) |
| How rows are set | `mg-kv` with `lead="dots"`, with `lead="rules"`, or `mg-table` |
| How a thing in the photograph is marked | a leader ending in a ring, a leader with `mark="square"`, or an `mg-reticle` round it |

### 9. A build in steps, only when asked for one

For a tutorial that grows the piece on screen, the states are layers of one sheet, each exactly over the last:

| Step | What arrives | How |
| --- | --- | --- |
| 0 | the plain photo | `pic/plain.jpg` (pictures.md, "The plain frame") |
| 1 | the strong angle | `pic/sharp.jpg`, `data-step="1"` |
| 2 | the slow shutter | `pic/blur.jpg`, `data-step="2"`; `photo.py blur --frames 8` writes the shutter opening, frame by frame |
| 3 | the one colour | `pic/graded.jpg`, `data-step="3"` |
| 4 | the marks | `data-step="4"` on every module |
| 5 | the numeral, with what it counts | `data-step="5"` (and on `pic/subject.png` when the athlete stands in front of it) |

`render --steps` writes one image a step; `render --layers` writes each `data-layer` alone on transparency, for a
build that moves them (name the parts of a stacked module separately, `data-layer` on each child, and a column can
draw on part by part). Leave the grain without a step, so every state carries it.

- **The photograph is finished before any type lands.** Why: marks on an ungraded frame are judged as marks on a
  snapshot.
- **The numeral lands last.** Why: at 330 px it is the larger of the two type steps, so the build ends on its
  biggest change; and a numeral that rises behind the athlete is the one move in the build that shows depth.
- **What explains the numeral arrives with it** (its unit, its caption, the chart that proves it), never a step
  before: a caption beside an empty corner reads as a mistake.
- Test it: a fresh judge sees each pair of neighbouring steps unlabelled and shuffled, at full size and at 330 px,
  and must prefer the later one for every pair.

## Never

- **Never a mark with nothing in it,** and never a figure you cannot point to in notes.md.
- **Never take the marks off because a judge calls them stock.** Give them numbers.
- **Never let an image model draw the blur, the colour, a figure or a mark.** The photograph is asked for sharp;
  everything after it is made here.
- **Never smear the athlete, and never mix a sharp athlete with a smeared copy of it.** The camera pans: the
  athlete, its spray and its shadow hold, with one small streak of their own; the ground streaks.
- **Never a foreign colour over a scene that owns one.**
- **Never a panel, a card or a glow under or round the marks.**
- **Never a real brand's mark, a real athlete's name the piece does not belong to, or a real person's face from an
  image model.**
- **Never copy a reference poster's words, picture or layout,** and never give a reference image to an image model.

## Deliver

`out/piece.png` and `out/piece-phone.png`, the idea in one line (the number and what it counts), where the
photograph came from and its licence (or that it was generated), `notes.md` with the source of every figure, and
what the last blind check said.
