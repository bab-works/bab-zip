# Finding and preparing photographs

Every picture on a neo-Swiss piece is a real photograph from an open collection. `<kit>/print.mjs source ...`
searches, downloads at full size, refuses anything that is not public domain or CC0, and writes the credit to
`sources.json` beside the file.

**Contents:** Where to look · Choosing from a sheet · Preparing, by route · The record · When nothing real exists

## Where to look

Start with the row that matches the subject. Every search below was run and returned usable files.

| Subject | Best source | Search |
| --- | --- | --- |
| A structure in the United States: bridge, dam, tower, mill, station, plant | HABS/HAER survey photographs: large-format negatives, 3,400 to 4,700 px, public domain. Take the copy on Wikimedia Commons (see "Dead ends") | `source thumbs commons "<name> HAER" --out <dir>/work` |
| A dam, a national park, a 1940s landscape of work | Ansel Adams' 1941 to 1942 series for the Department of the Interior, at the National Archives (numbered 79-AA-...), on Commons | `source thumbs commons "Ansel Adams National Archives <place>"` |
| People at work, streets, railways, mills, farms, 1935 to 1945 | Farm Security Administration and Office of War Information photographs (Delano, Lange, Lee, Rothstein, Vachon), on Commons, up to 5,000 px | `source thumbs commons "<photographer> <subject>"` |
| Machines, engines, computers, aircraft, test rigs, wind tunnels | NASA and NACA photographs from 1940 on (Ames, Glenn, Langley) | `source thumbs nasa "<thing> <decade>"` |
| Motion studies and events before 1925 | Library of Congress (Muybridge, Bain News Service, Detroit Publishing) | `source thumbs loc "<subject>"` |
| A plant, seed head or bud close up, on a plain ground | Karl Blossfeldt's plates for *Urformen der Kunst* (1928), Rijksmuseum, each titled "Plantstudie" with the Latin name | `source thumbs rijks "creator:Blossfeldt"` |
| An object on a plain ground: a tool, an instrument, a vessel, a sculpture | Museum object photographs: the Met, the Art Institute of Chicago, Cleveland | `source thumbs met "<object>"` (or `aic`, `cma`) |
| Anything the US government ran: an army, a census, a launch, a weather station | US government photographs on Commons (Army, Navy, National Archives, NOAA) | `source thumbs commons "<subject> National Archives"` |

- Search the subject's name as it was then ("Boulder Dam" finds 1940s photographs that "Hoover Dam" misses) and
  its photographer's name once you know it.
- Always pull three candidates, never one. Why: a thumbnail hides softness, scratches and a blown sky; about one in
  three survives a look at 100%.
- Wikimedia allows about ten calls a minute; the tool waits for you. Never run two Commons searches at once.

**Dead ends.** The Library of Congress holds the FSA/OWI and HABS/HAER negatives itself, but `source get loc`
refuses those records (their rights line is worded differently); the Commons copy of the same negative carries the
same number and is accepted. Rijksmuseum searches in English titles miss its photographs: use `creator:` or the
Dutch title.

## Choosing from a sheet

Open the contact sheet with the Read tool and rank by the four tests in neo-swiss.md step 3. Then, for each survivor:

1. Open it at 100% where you will crop (`print.mjs grid <file>` first, to read the box). A scratch, dust, a
   negative number etched into the emulsion, a library stamp or a retoucher's paint inside the crop is residue: crop
   it out or `print.mjs erase` it. Outside the crop it does not matter.
2. Find the darkest and the lightest area you will show. If the darkest is a mid-grey and the lightest is fog, the
   print is flat: pass on it unless it is the only photograph of the subject (then TONAL with `contrast` 1.35).
3. Name the one shape a phone will show. If you cannot name it in two words ("the dam's face", "the horse in the
   air"), the crop is wrong or the photograph is.

## Preparing, by route

The route comes from neo-swiss.md step 2. Each has one treatment and one test that it worked.

| Route | Prepare | Place | It worked when |
| --- | --- | --- | --- |
| CUT-OUT | `print.mjs plate <file> --out <dir>/pic/cut.png --mode cut --mono --density 1.3 --box x,y,w,h --max 3000` | `<img class='cut' src='pic/cut.png'>` inside `<div class="picture">`, placed with `data-focus`, `data-zoom`, `data-at`; set `--contrast: 1.3 to 1.45; --bright: 1.03` on it | its edge has no pale halo over the darkest ground it crosses (open the render at 100%), and its brightest ridge is paper-white |
| PHOTOCOPY | a crop: `plate <file> --out <dir>/pic/crop.png --mode keep --box x,y,w,h` | `<print-photo mode="photocopy" black="0.3" white="0.66" contrast="1.3" grain="0.55" size="1.5">` | the shape reads with no mid-grey left; it breaks into specks → raise `black` by 0.05; it clogs into a blob → lower it |
| TONAL | the file as downloaded, or a crop with `--mode keep` | `<print-photo mode="mono" contrast="1.25" black="0.06" white="0.9" grain="0.5" size="1.2">` | there is a true black and a paper white somewhere on the sheet, and the grain is visible on the phone copy |

- CUT-OUT needs a subject on a light, plain ground: the matte floods in from the border through near-white. On a
  dark or busy ground it finds no edge: use TONAL.
- `print-photo` ignores transparency (a cut-out PNG prints its empty area black), so a cut-out is always an `<img>`.
- PHOTOCOPY forgives an enlargement of 2.5 times, because it keeps only shapes. TONAL and CUT-OUT show their
  softness above 1.2 times: check the render's "shown above its resolution" line.
- `mode="grain"` crushes to noise when the photograph is under about 600 px tall on the sheet: use `mono` there.
- A retouched or blown sky prints as bare paper, and the subject then reads as a box cut out of the sheet: set
  `white="1" bright="-0.1"` so the sky prints as a light grey and the band reads as a photograph.
- `print.mjs erase` paints paper, which is right for a plate and wrong for a photograph: on a grey sky it leaves a
  white hole. Crop dust and scratches out of a photograph, or leave specks smaller than the grain.

## The record

`pic/sources.json` already holds the maker, date, institution, object URL and licence of every file fetched with
`source get`. The photograph's own record also gives words the piece can print, each true:

- **The caption its maker wrote.** Library of Congress and FSA titles are the photographer's caption
  ("Houses and steel mill in Aliquippa, Pennsylvania"). Quote it, shortened, never reworded.
- **Its number.** National Archives `79-AAB-04`, HAER `CA-31-4`, FSA `fsa.8c29020`, NASA `GRC-1946-C-14242`,
  Rijksmuseum `RP-F-2008-51-2170-1`: a corner number that counts something real.
- **Its date and place,** as the record gives them. Where the record and the picture disagree (a year printed on
  the mount), the picture wins. Where the record disagrees with itself (a caption's year against its date field),
  print no year for the photograph.
- **Whose photograph it is.** For a museum object, `sources.json`'s `maker` is the object's maker (the violin's
  luthier), not the photographer: credit the photograph to the museum ("Photograph: The Metropolitan Museum of
  Art") and the object to its maker.

When you deliver, list each picture as: maker, title, date, institution, licence, URL.

## When nothing real exists

Some subjects have no photograph: a piece of music, a law, a date, a quantity, a product not yet made. In order:

1. Photograph the object the subject belongs to (neo-swiss.md step 2: a talk on type has a type case).
2. The person's own photograph, if they give one; it goes through the same route and treatment.
3. DIAGRAM: no picture; the subject's own numbers divide the sheet (neo-swiss.md step 5a).
4. Only then a generated picture, and only of an object (never a person, a place that exists, type, a number or a
   diagram), with no text in the prompt's subject. Say in the delivery that it is generated.
