---
name: charles-create-graphics
description: "Makes posters and stamps that look printed, from real plates and photographs with live type: botanical, space age (NASA photos), Japanese Swiss (a red sun), neo-Swiss (grotesk, grain), sports micrographics (a giant number, tiny technical marks) or two looks fused, with foil or chrome on request. Use for a botanical, space, Japanese, Swiss, brutalist or sports poster, two styles in one poster, or a stamp. Not for a one-idea brand poster, a logo or a screen."
compatibility: "Node 18+, Google Chrome and the npm package playwright-core (npm install in kit/, or run from a project that has it). python3 with Pillow and NumPy for the botanical, Japanese Swiss, space-age, sports micrographics and fusion tools, and uv for the fusion tools' figure matte and registration. Pictures, fonts and study references are fetched from the network on first use."
---

# Goal

One printed piece, a poster or a stamp, in ONE look (or a poster of two looks fused, which has its own page), with
the format and any finish decided before a picture is chosen. The steps below only decide. Each decision names the
reference that makes the piece; read those and no others. Why: each look is one decision about picture, palette and
type that took its own study, and a maker who has read three looks averages them.

It makes printed pieces only. For a logo, a screen or a one-idea brand poster, say in one line that it isn't one and
stop: never offer a print-look version, because pressed into one of these looks it becomes a costume of the look.

`<skill>` is this folder. `<kit>` is `<skill>/kit`, the one renderer every look and format uses
(`<kit>/README.md` lists every command and component). A look's own style files are in `<skill>/style/<look>/`.

# Steps

## 1. Format

```
What object did they ask for?
├── a stamp, postage, a pair, a strip, a block, a sheet, a collectible object  → STAMP
└── anything else                                                              → POSTER
```

- **POSTER:** the look's own reference carries its poster steps. Ask for the size only if they will print it. The
  default sheet is 1214 x 2048, and 3:4 (1080 x 1440) when they name Instagram or a feed, except:
  - A Japanese Swiss, botanical or space age poster is a cover poster: its default sheet is the cover of
    [references/poster.md](references/poster.md), 1080 x 1440, and that page holds its sheet, how large the subject
    is, where headline and picture meet, its type sizes and what its render must show. A botanical poster also has
    its own compose tree and type table at sheet size: [references/botanical-poster.md](references/botanical-poster.md).
  - A fusion is a cover poster too, 1080 x 1440 by default; its steps are in
    [references/fusion.md](references/fusion.md).
  - A sports micrographics poster's sheet is 1080 x 1350 (4:5), and its steps are all in its own reference; it
    does not use poster.md.
- **STAMP:** [references/stamp-steps.md](references/stamp-steps.md) makes the object (teeth, sets, grounds), with its
  numbers in [references/stamp.md](references/stamp.md).

## 2. Look

Match their words and their subject, top to bottom. The first row that fits wins.

| They say, or the subject is | Look | Read |
| --- | --- | --- |
| flowers, plants, fruit, fungi, insects, herbarium, garden, "botanical" | Real 16th- to 19th-century plates from open collections, cropped hard, printed as their period would have printed them, true words in the plate's own period face; a stamp, a set or a poster | [references/botanical.md](references/botanical.md) |
| space, the Moon, orbit, rockets, astronauts, NASA, "space age" | NASA's real photographs, one frame in grain on a black sheet or bone paper, one second ink taken from the subject, the record's own numbers set as its press set them; a poster (this look's stamps have not passed their rounds: for a stamp, say so and offer the poster) | [references/space-age.md](references/space-age.md) |
| Japan, a red sun, Japanese words, kanji, Kamekura, ink landscape, "Japanese Swiss" | Bone paper, black ink and one red sun behind a real monochrome photograph or ink painting, true vertical Japanese, a few checked facts; a poster, a tutorial poster in steps or a stamp pair | [references/japanese-swiss.md](references/japanese-swiss.md) |
| sport, an athlete, a team, a race, match day, "micrographics", motion blur and a giant number, a sports data poster | A sharp sports photograph from a strong angle, put on a slow shutter and under one colour in code, one giant numeral, and small light marks in tight blocks, each drawn from a number of the sport's rules or its venue; a poster (for a stamp, say this look makes posters and offer one) | [references/sports-micrographics.md](references/sports-micrographics.md) |
| "Swiss", "International Style", "brutalist", "grotesk", grainy gradients, a studio or event poster, a label stamp | A real monochrome photograph or a grainy gradient, a grotesk headline stating the one fact the picture proves, small type from the record, one hot colour; a poster or a label stamp | [references/neo-swiss.md](references/neo-swiss.md) |

If they gave a reference image, read it for seven signals before the table: the picture's kind (plate, painting,
photograph, none), the ground, serif or grotesk headline, how many colours besides black and paper, any Japanese
type, which ornaments (globe, crosshair, barcode, cancellation), and whether one giant numeral sits on a sports
photograph with small light technical marks packed in blocks (sports micrographics). Name the look those add up to.

```
How many rows fit?
├── One   → that look
├── Two, or they name two styles ("an old master and the space age", "a Japanese print on a Swiss sheet")
│        ├── a POSTER → a fusion. Say both in one line ("a Japanese print on a Swiss sheet") and walk
│        │              references/fusion.md, which finds the one thing the two looks share and builds the
│        │              poster on it. A style with no row above may still have a card in
│        │              references/fusion-looks.md; with neither a row nor a card, the "None" branch applies
│        └── a STAMP  → ask which leads, once. The leader supplies picture and palette; take only type or
│                       ornaments from the other
└── None
    ├── a STAMP, or they handed over finished artwork to frame or finish
    │        → no look: stamp-steps.md alone, with their artwork as the picture
    └── a POSTER → say in one line that no look here makes it, name the nearest, and ask what the piece is for
                   and what picture they imagine. Never pick silently, and never fake a look this table does
                   not list.
```

Why a fusion has its own page: each look is one decision about picture, palette and type, and half of two looks is
a pastiche. A fusion takes one whole thing from each and joins them at the one thing they already share (fusion.md,
"The hinge"). "One leads, the other lends its type" gave the leader's poster in the other's letters, which judges
called "the stock museum poster".

## 3. Finish

Only when they ask: foil, holographic, gold, chrome, liquid metal, glass, frosted, prism, embossed. One finish a
piece. The recipes are in [references/finishes.md](references/finishes.md); they are written on a stamp and work
through a poster's shapes too.

## 4. Read, then make

Say in one line where the request went and why ("botanical look, as a se-tenant pair, no finish"). Then read the
pages in your row, all in `references/`, and no others:

| Look | Poster | Stamp |
| --- | --- | --- |
| Botanical | botanical.md, botanical-poster.md, poster.md | botanical.md, stamp-steps.md, stamp.md |
| Space age | space-age.md, poster.md | none yet: offer the poster |
| Japanese Swiss | japanese-swiss.md, poster.md | japanese-swiss.md, stamp-steps.md, stamp.md |
| Sports micrographics | sports-micrographics.md, sports-micrographics-pictures.md | none: offer the poster |
| Neo-Swiss | neo-swiss.md | neo-swiss.md, stamp-steps.md, stamp.md |
| Two looks | fusion.md, poster.md, and each look's page (or its card in fusion-looks.md) | the leading look's row |
| No look | none: ask (step 2) | stamp-steps.md, stamp.md |

With a finish, add finishes.md to the row: its recipe overrules the look's paper, ink and colour rules for whatever
takes the finish.

Walk them in one of three orders:

- **One page, first step to last:** a neo-Swiss or sports micrographics poster (sports reads its pictures page at
  its step 2), and a stamp with no look (stamp-steps.md, with their artwork as the picture).
- **The look, then the format, then the look:** every other poster in one look, and every stamp in a look.
  1. The look's page: the subject, the picture and its preparation.
  2. The format's page: for a poster, poster.md's sheet, peak, presence and meeting, with the look's poster steps
     deciding how; for a stamp, stamp-steps.md's form, issue, shape and ground, then the composition (the look's
     tree says what to keep of the picture; stamp-steps.md places it and hangs the type).
  3. The look's page again: its colours, type and words, at the format's sizes.
  4. Render, then the format's checks: poster.md's, or stamp-steps.md's render, finish and checks.

  A botanical poster takes its colours with the plate in 1, and botanical-poster.md stands in for botanical.md's
  compose step and type table in 2 and 3.
- **Two looks fused:** fusion.md's steps in order, reading each look only for its own part: the look that gives
  the hero picture for finding and preparing it, the other for the sheet, type and marks. Then render, poster.md's
  checks and fusion.md's tests.

Pass on to those steps: the subject, the format, the finish, every word the person gave, and any reference image.

# Never

- **Never read a second look's reference "for ideas".** One look a piece; the other look's rules pull the piece
  toward an average of the two. A fusion is the one piece that reads two, each for its own part (fusion.md).
- **Never fake a look the table does not list** from its name alone. A look here is a studied decision about
  pictures and type; a guessed one is a costume.
- **Never copy a reference piece's words, picture or layout,** and never give a reference image to an image model.
  The kit's study set (`print.mjs refs`) is there to measure against.
- **Never pass off a generated photograph as a real one.** Only the sports micrographics look may use a generated
  photograph, when no usable real one exists; say so in the line that delivers the piece.

# Deliver

The one line saying where the request went, then everything the look's reference (and stamp-steps.md, for a
stamp) lists under its own Deliver.
