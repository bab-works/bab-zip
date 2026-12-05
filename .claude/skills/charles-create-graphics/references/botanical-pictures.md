# Finding and preparing botanical plates

Every plate here is a real one from an open collection. `<kit>/print.mjs source ...` searches, downloads at full
size, refuses anything that is not public domain or CC0, and writes the credit to `sources.json` beside the file.

**Contents:** Where to look · Search recipes · Choosing from a sheet · Preparing · Line engravings · Credits

## Where to look

Start with the row that matches the subject. All were tested; "dead ends" are at the bottom so you skip them.

| Need | Best source | How |
| --- | --- | --- |
| A dense, dark, saturated single plant (rose, camellia, lily, rhododendron, azalea) | *Flore des serres et des jardins de l'Europe* (Van Houtte; this volume is no. 19, 1873): chromolithographs, the richest colour of any source | `source pages ia mobot31753002747423 --out <dir> --plates`, then `source get ia mobot31753002747423:<leaf> --out <dir>/pic` |
| A garden bouquet of five to ten flowers on plain paper | Jane Loudon, *The Ladies' Flower-Garden* (1840 to 1848): hand-coloured lithographs | `source pages ia ladiesflowerg00loud --out <dir> --plates` (annuals), `ladiesflowergard21844loud` (perennials), `ladiesflowergar00loud` (greenhouse) |
| A tied bouquet or fruit branch, stipple-engraved in colour | J. L. Prévost, *Collection des fleurs et des fruits* (1805); Monnoyer's etched bouquets (about 1690) | `source search cma "Prevost flowers"`, `source search cma "Monnoyer bouquet"` (Cleveland, CC0, 4,000 px and more) |
| Fungi | Anna Maria Hussey, *Illustrations of British Mycology* (1847): the plates are bound sideways, so give `plate` and `grid` `--rotate 90` | `source pages ia illustrationsofb00huss --out <dir> --plates` |
| Camellias | L. Berlèse, *Iconographie du genre Camellia* (1841 to 1843): one bloom a plate, CC0, 4,600 px | `source search cma "Berlese Camellia"` |
| Flowers on a dark ground (for a slit window, never for multiply) | Dutch still lifes: de Heem, Ruysch, van Huysum, Mignon | `source search rijks "still life with flowers type:painting"` |
| Dramatic single flowers on a painted sky | Thornton, *The Temple of Flora* (1799 to 1807) | `source search commons "category:The Temple of Flora"` |
| Insects, shells, fruit, single flowers as black line engravings (ENGRAVED and FOIL stamps) | Jacob Hoefnagel, *Archetypa* (1592): 5,300 px, every creature and flower alone on blank paper. The Rijksmuseum titles them in Dutch ("Dieren, planten en vruchten rond een slak"), so search those words and find a subject by eye | `source thumbs rijks "Dieren planten vruchten" --out <dir>/work`, then read the sheet |
| An etched insect, one to a few on a sheet | Wenceslaus Hollar, *Muscarum Scarabeorum* (1646), and his other plant and insect etchings, CC0, 4,400 px | `source search cma "Hollar Muscarum"`, `source search cma "Hollar insects"` |
| Fruit (apples, pears, plums, cherries) | Duhamel du Monceau, *Traité des arbres fruitiers* (1768), the whole fruit and its section on one plate, CC0 at Cleveland | `source search cma "Duhamel"`, then `source thumbs cma "Duhamel <fruit>" --out <dir>/work` |
| A single plant not in the books above (sunflower, a herb, a crop) | Wikimedia Commons holds single scans of whole floras (Millspaugh's *Medicinal Plants*, 1892; Köhler's *Medizinal-Pflanzen*, 1887): check the size, many are 3,000 px | `source thumbs commons "<Latin name>" --out <dir>/work`; the plate's own maker and year are in the record's `credit`, not its `maker` (that is the uploader) |
| Garden flowers by name (tulip, poppy, iris, rose, peony) | Loudon's *Ladies' Flower-Garden* (rows above) for bouquets; for one species large, *Flore des serres* and Redouté (below); Cleveland's flower prints | `source thumbs cma "<flower> print" --out <dir>/work`, then the books' `source pages ... --plates` |
| Coloured insects on plants | Maria Sibylla Merian, *Metamorphosis insectorum Surinamensium* (1705). The first files of the category are text pages: add `--offset 60` to reach the plates. Coloured, so not for foil | `source search commons "category:Metamorphosis Merian - KB copy" --offset 60` |
| Anything else | Cleveland (`cma`), the Art Institute of Chicago (`aic`), the Met (`met`) by plant name plus "print" or "botanical" | `source thumbs <provider> "<plant> print" --out <dir>/work` |

Other whole books on the Internet Archive that hold good plates: `mobot31753000795820` (Redouté, *Choix des plus
belles fleurs*), `mobot31753003066617` (Hooker, *Rhododendrons of Sikkim-Himalaya*), `atlasdeschampign00dufo`
(Dufour's mushroom atlas), `britishentomolog06curt` (Curtis, *British Entomology*). `source search ia "<title words>"`
finds more; `source pages ia <identifier> --plates` shows a book's colour plates on one sheet.

Dead ends, so you do not spend time on them: Wikimedia Commons' copies of these same books are usually under
1,800 px (too small); the Met has almost no Redouté, Ehret or Besler; title searches on the Internet Archive fail
for Prévost.

## Search recipes

```bash
node <kit>/print.mjs source thumbs cma "peony print" --out work/cma-peony --limit 24      # look at work/cma-peony/thumbs.jpg
node <kit>/print.mjs source pages ia mobot31753002747423 --out work/flore --plates        # every colour plate of a book
node <kit>/print.mjs source get cma 128484 --out <dir>/pic --max 4200                     # full size + sources.json
```

- Search the plant's common name AND its Latin genus: old plates are catalogued by either.
- For fungi and for insect engravings one source is named and one is enough; a second search elsewhere is for
  comparison, not a requirement.
- Always pull three candidates, never one. Why: the thumbnail hides softness, stains and fold lines; one in three
  survives a look at 100%.
- Wikimedia allows about ten calls a minute; the tool waits for you. Do not run two Commons searches at once.

## Choosing from a sheet

Open the thumbnail sheet with the Read tool and rank by the four tests in botanical.md step 2 (dark enough, dense
where you will crop, sharp, clean record). Then for each survivor:

1. Open a 100% crop of its densest part (`print.mjs grid` first, to find it). Count: can you see the individual
   stipple dots or etched lines? If the detail is smeared or screened into a rosette of dots, drop it.
2. Look for a fold line, a library stamp, show-through text or an ink blot INSIDE the area you will crop. Outside
   it does not matter.
3. Check that the hot colour has not oxidised to grey (white lead and some reds blacken): grey scabs on a petal
   cannot be graded out.

## Preparing

```bash
node <kit>/print.mjs plate <scan.jpg> --out <dir>/pic/plate.png --box 0.05,0.035,0.92,0.895 --max 4000 --white 0.93 --density 1.2 --chroma 1.12 --despeckle 60
```

| Option | Use | Range that worked |
| --- | --- | --- |
| `--box x,y,w,h` | Crop to inside the plate mark, above the caption (fractions of the scan) | read the corners off `print.mjs grid <scan>` |
| `--white` | How near to paper still counts as paper and is lifted to pure white | 0.90 to 0.93; lower it to 0.86 if the paper is stained or yellow (Loudon) |
| `--density` | Deepens the midtones and darks (a gamma) | 1.1 for a rich chromolithograph, 1.3 for a pale hand-coloured plate |
| `--chroma` | Restores faded colour, leaving near-white alone | 1.08 to 1.16 |
| `--black` | Lifts a faded print's darkest ink to full dark | 0.1 to 0.45, engravings and woodcuts only |
| `--max` | Longest side of the result | 3000 for a stamp, 4000 for a poster or a foil mask |
| `--mode cut` | Also cuts the art out with an alpha matte | only when two plates must overlap or the art sits on a dark field |

After `plate`, open the result. Three things go wrong: a grey line along one edge (the box caught the plate mark:
move it in 1%), a tide-line or fold surviving as a pale ghost (crop it out or choose another plate), and washed-out
lights (too low a `--white`: raise it).

Then clean it. Whatever is not the subject comes off the plate before it goes on the piece:

```bash
node <kit>/print.mjs grid <dir>/pic/plate.png --box 0.0,0.85,0.5,0.15      # zoom the grid on a corner: labels stay whole-picture fractions
node <kit>/print.mjs erase <dir>/pic/plate.png --box "0.02,0.93,0.34,0.05;0.88,0.0,0.12,0.06"
```

Signatures ("pinxit", "sculp."), plate numbers, figure numbers beside the plants and scraps of a neighbouring figure
at the edge of your crop all go. A coarse grid misreads small things by 0.04: zoom with `--box` before you erase.

## Line engravings

For spot illustrations and for foil masks, the picture must be lines only:

```bash
node <kit>/print.mjs plate <scan.jpg> --out <dir>/pic/lines.png --box ... --mono --black 0.1 --white 0.5 --density 1.5 --max 4000 --despeckle 90
```

- That recipe is for a big, dense engraving and for foil masks. A hand-coloured etching works too: `--mono` drops
  the colour and the levels keep only the etched lines. Raise `--white` toward 0.6 to keep more of the hatching's
  tone, lower it toward 0.45 for outlines only.
- When the engraving will be stamped in foil, the foil recipe in [finishes.md](finishes.md) replaces this
  one.
- A SMALL creature cut from a plate of many (one Hoefnagel plate holds twenty) is delicate: the recipe above erases
  its thin lines. Zoom the grid round it (`grid <scan> --box x,y,w,h`), read its box to a hundredth, then
  `plate <scan> --box ... --mono --black 0.08 --white 0.72 --density 1.5 --trim --max 700`. Never use the whole
  plate small.
- A spot engraving is placed like any plate (`class="plate"`), 7 to 12% of the stamp's width.

## Credits

`pic/sources.json` in the piece's folder already holds the maker, date, institution, object URL and licence of every
file fetched with `source get`. The imprint line on the piece comes from it, checked against the plate itself: read
the caption engraved under the picture (the species, the artist's `pinx.` or `del.`, the lithographer) at 100% before
you crop it away. Where the record and the plate disagree, the plate wins: a serial's record often carries the year
the series began, not the year of that volume (the book's own title in the record usually gives the volume's year). When you deliver, list each picture as:
maker, title, date, institution, licence, URL. Never credit a plate to an artist the record does not name.
