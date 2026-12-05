# Finding and preparing NASA photographs

Every picture here is a real photograph from NASA's own archive. `<kit>/print.mjs source ...` searches it, downloads
the full-size file, refuses anything that is not NASA's own (a partner's picture, a copyright notice) and writes the
credit to `sources.json` beside the file.

**Contents:** Searching · Where to look · Is it a photograph · Where the words come from · Cutting the plates ·
Printing them · Credits

## Searching

```bash
node <kit>/print.mjs source thumbs nasa "Gemini 4 White" --out work/white --limit 40    # look at work/white/thumbs.jpg
node <kit>/print.mjs source get nasa S65-34635 --out <dir>/pic                           # full size + pic/sources.json
```

- **Two or three words, never a sentence.** The archive returns only records that hold every word: "Gemini 4 White"
  finds 61 photographs, "Gemini IV Ed White spacewalk 1965" finds none. Search the craft and one noun, then narrow.
- **A frame number is a query.** `as08-14-2383`, `S65-34635`, `iss023e057948` each return that one record. For
  `source get`, write the id exactly as the search lists it (`s84-27017`, not `S84-27017`): the record is keyed
  in that case.
- **Famous names find press photos.** "Earthrise" returns anniversary events and newer missions first; "astronaut"
  returns thousands of portraits. Add the mission ("Apollo 8 earth") or go by frame number.
- Always open the contact sheet with the Read tool and pull three candidates at full size. Why: a thumbnail hides
  softness, a caption strip and whether the dark is truly black.

## Where to look

| Need | Search | What comes back |
| --- | --- | --- |
| A person in space, a spacecraft in orbit, the Earth's limb behind them | the mission and a surname: "Gemini 4 White", "Apollo 9 Schweickart" | Flight film, 3,000 to 4,100 px, colour and black-and-white frames of the same moment (`S65-...`, `AS09-...`) |
| The Moon's surface, bootprints, the lander, Earth over the horizon | the mission and the thing: "Apollo 11 bootprint", "Apollo 8 earth", or the frame number | Hasselblad frames (`as11-40-5877`, `as08-14-2383`) |
| Machines of the early space age on the ground: balloons, capsules, wind tunnels, test rigs, men beside them | the project: "Echo satellite", "Mercury capsule", "lunar landing research" | Langley's large-format black-and-white scans, 5,000 to 6,000 px, deep blacks (`LRC-1958-...`) |
| Rockets on the pad, roll-outs, launches, crowds watching | the vehicle and the event: "Saturn V Apollo 4", "Apollo 11 launch spectators" | Kennedy and Marshall archives (`KSC-69P-...`, seven-digit `69...` numbers) |
| A gradient with no object: sunset or sunrise on the limb, airglow, aurora, an eclipse | "limb sunset", "orbital sunrise limb", "aurora station" | Station frames in colour (`iss023e057948`), smooth bands from black through blue to orange |
| Planets and moons seen by probes | the probe and the body: "Voyager Saturn", "Viking Mars" | JPL releases (`PIA...`); many are mosaics or false colour: read the record |

## Is it a photograph

Read the record's description before you keep a file:

```bash
curl -s "https://images-api.nasa.gov/search?nasa_id=S65-34635" | python3 -c "import sys,json; d=json.load(sys.stdin)['collection']['items'][0]['data'][0]; print(d['title']); print(d.get('date_created')); print(d.get('photographer')); print(d['description'])"
```

- Drop it if the description says artist's concept, illustration, rendering, visualization, simulation or animation.
  Why: this look's whole claim is that the picture happened.
- A mosaic, a composite or false colour is allowed only if a line of small type says so.
- A frame from a station camera can carry a white strip with its number along the bottom. Crop it off
  (`plates.py crop`, or a box that ends above it) before it reaches the piece.

## Where the words come from

1. **The photograph's own record** (the command above): the date, who is in it, what they hold, lengths, altitudes,
   where the spacecraft was. This is the first source for every word, and the frame number in it is the piece's
   catalogue number.
2. **The catalogue**, for launch date, mass, orbit and how the flight ended:
   `https://nssdc.gsfc.nasa.gov/nmc/spacecraft/display.action?id=<COSPAR id>` (1965-043A is Gemini 4, 1960-009A is
   Echo 1; "Launch/Orbital information" on that page has the period and the orbit's height).
3. **One NASA feature page** about the event, for the sentence everybody quotes.
4. **The transcript**, for TELETYPE: the words said and their times. The Apollo Flight Journal and the Apollo Lunar
   Surface Journal (apollojournals.org; the old history.nasa.gov and hq.nasa.gov/alsj links redirect there) hold
   NASA's transcripts with corrections; NASA's "Mission transcripts: Mercury, Gemini and Apollo" page has the
   typed originals as scanned PDFs (image only: read them page by page). Quote the time as the transcript gives it
   (elapsed time in hours:minutes:seconds, or a clock time with its zone).

Write each fact down with its page before it goes on the piece. A frame's caption often lacks the number the idea
needs ("a few meters" where the mission page says 320 feet): take that sentence from the mission's NASA page and
cite it. When NASA's pages disagree (the spacewalk above is
21 minutes in the photograph's record and 23 on three other pages), print the figure most pages give and say so when
you deliver. Never average, never round a quoted number, never convert a unit the source did not.

## Cutting the plates

`<style>/plates.py` cuts one photograph into the plates a piece prints from (it needs Pillow and NumPy). Every output
has its input's size, so the plates register when each fills the same box.

```bash
python3 <style>/plates.py crop pic/nasa-S65-34635.jpg --out pic/base.jpg --size 1284x1712 --zoom 1.46 --focus 0.52,0.52 --at 0.55,0.50
python3 <style>/plates.py probe pic/base.jpg 0.33,0.66 0.78,0.74                # hue, saturation, value on the thing
python3 <style>/plates.py key pic/base.jpg --hue 15,55 --box 0.2,0.565,0.8,0.435 --out pic/second.png --black pic/black.jpg
python3 <style>/plates.py matte pic/base.jpg --out pic/matte.png --until 0.60,0.72
python3 <style>/plates.py clear pic/black.jpg pic/second.png                     # where the type can sit, in sheet px
```

| Command | Use | Numbers that worked |
| --- | --- | --- |
| `crop` | The crop the piece shows. `--size` is twice the box's CSS size (the 1080 x 1440 cover: 2160x2880; a 642 x 856 step sheet: 1284x1712). `--focus` is a point of the photograph (read it off `print.mjs grid`), `--at` where it lands in the crop, `--zoom` how far in | It refuses a crop that enlarges the photograph past 1.15x: fetch a bigger file or zoom out |
| `probe` | Reads the colour of the thing the second ink will print | Take three points on it and two on what surrounds it |
| `grey` | The black plate when nothing is keyed: the whole photograph in greys, in `key`'s mix (`--out pic/black.jpg`), so `clear` has a plate to read | `--mix` as below |
| `key` | The second-ink plate (`--out`: the thing alone, in its own tones on black) and the black plate (`--black`: the photograph in greys, giving up exactly what the second plate takes). `--grey` also writes the whole photograph in greys, for a tutorial's start | Gold tape: `--hue 15,55 --sat 0.27 --val 0.16`. A blue Earth: its clouds are white, so a hue key takes only the oceans and leaves ragged slabs; key everything lit inside a box round the globe (`--hue 0,360 --sat=-0.1 --val 0.12 --lift 1.0 --box ...`). Anything else: `probe` it first. `--box` keeps the key away from other things of that colour (Ed White's visor is gold-plated too); it is a rectangle, so a part of something else that dips into it (a boot over the Earth's limb) is painted out of the second plate afterwards with `print.mjs erase`; `--reach 4` (px) is how far a white highlight beside the thing still prints in its ink. `--paper` writes both plates for dark ink on bone paper (PAPER + BOX): print them without `invert` |
| `--mix r,g,b` | The grey mix of the black plate | `0.30,0.59,0.11` (neutral). A blue-weighted mix prints a blue Earth as a wide field of light grey static that outshouts the subject; a red-weighted one (`0.5,0.4,0.1`) darkens it to black and loses the horizon |
| `matte` | A flat shape of everything a black sky does not reach, cut a pixel inside the subject, to lay over a headline so it sits behind the subject | `--until y_left,y_right` stops it at the horizon; `--dark 0.085` is a black sky, raise it to 0.12 for a dim one |
| `clear` | The dark a DARK SHEET's type can sit in: the largest clear rectangle from each corner of the margin and the pockets along each side, in sheet px | `--size 642x856 --margin 34` (the cover: `--size 1080x1440 --margin 56`); `--gap 8` keeps type that far from anything lit |

Open every plate before you place it. Three things go wrong: the key catches a patch of something else (tighten
`--box` or the hue range), the key breaks the thing into pieces (lower `--sat` and `--val`), the matte eats a dark
part of the subject that touches the sky (it only matters where the headline crosses it).

A black-and-white photograph needs no plates: `<print-photo>` reads the file as it is, placed with `zoom` and `pos`.

## Printing them

```html
<!-- black sheet, light ink: the black plate, then the second-ink plate over it in the same box -->
<print-photo class="full" src="pic/black.jpg" mode="grain" invert ink="#EFE9DB" contrast="1.14" bright="-0.02" white="1" black="0.03" grain="0.3" size="1.0"></print-photo>
<print-photo class="full" src="pic/second.png" mode="grain" invert ink="#E2AC3A" contrast="1.1" bright="0.02" black="0.02" grain="0.3" size="1.0" seed="21"></print-photo>

<!-- bone paper, black ink: zoom and pos place the photograph in its box -->
<print-photo class="photo" src="pic/photo.jpg" mode="grain" zoom="1.12" pos="59% 100%" contrast="1.18" bright="0.02" black="0.03" white="0.97" grain="0.42" size="1.1"></print-photo>

<!-- a gradient, in colour, through a window -->
<div class="slit"><img src="pic/photo.jpg" alt="" data-focus="0.60 0.65" data-zoom="16" data-at="50% 52%">
  <print-grain amount="0.3" size="1.4" blend="overlay"></print-grain></div>
```

- `invert` makes the photograph's lights the ink. Contrast over 1.2 burns a white suit to a flat shape; `grain`
  over 0.5 turns faces and hardware to a photocopy, and over 0.35 turns a wide grey field (the Earth) to static.
- A dark detail the print crushes (a face behind a visor) is dodged in the black plate before printing, as a
  darkroom printer would: lift its greys by 30 to 60% inside a soft ellipse.
- The second plate takes a different `seed`, so the two inks' grains do not coincide.
- On paper the photograph's whites become the paper: nothing in it is whiter than the sheet.
- Grain at 0.3 speckles a gradient's colours into each other; under 0.2 it looks like a screen.
- `zoom` is how far past "just covers the box" the photograph is enlarged; `pos` is which part stays in view
  (`pos="50% 100%"` keeps the bottom edge). Sizes in the box: the subject's width in px = its share of the
  photograph x the photograph's width x the larger of (box width / photo width, box height / photo height) x zoom.

Render and look at the photograph alone before anything else exists. It must read in one glance on the phone copy:
if a white suit is a flat blob, lower `contrast`; if the dark half is mud, raise `bright` by 0.03.

## Credits

`pic/sources.json` holds the title, date, centre, object URL and licence of every file fetched with `source get`. On
the piece the credit is the frame number and, when the record names one, the photographer. When you deliver, list
each picture as: NASA frame number, title, date, URL, "public domain (NASA)". NASA's photographs are free to use;
its insignia, logotype and seal are not, and a real person's likeness cannot advertise a product without consent.
