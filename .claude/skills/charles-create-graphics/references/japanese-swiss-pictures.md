# Finding and preparing pictures for Japanese Swiss

Every picture is real: a photograph from an open collection or a painting or print from a museum's open access.
`<kit>/print.mjs source ...` searches, downloads, refuses anything that is not public domain or CC0, and writes the
credit to `sources.json`.

**Contents:** Where to look · Choosing · Photographs · Ink paintings and screens · Credits

## Where to look

| Need | Best source | How |
| --- | --- | --- |
| A modern photograph of a mountain, coast, temple roof or city (CC0) | Wikimedia Commons: many photographers release Japan photographs CC0 at 4,000 to 6,000 px | `source thumbs commons "Mount Fuji" --out work/fuji`; add a place or season ("Mount Fuji snow", "Kegon Falls") |
| A 19th-century photograph of Japan (albumen, often hand-coloured, so treat it as black and white) | Rijksmuseum (Kusakabe Kimbei, Felice Beato and studios, public domain); the Met (`met`) | `source thumbs rijks "berg Fuji"` (Dutch titles: "Gezicht op ..."), `source thumbs met "Japan albumen"` |
| An ink landscape on a hanging scroll (tall, often 6,000 x 15,000 px) | Cleveland Museum of Art, CC0: Yosa Buson, Kan Tenju, Ike no Taiga and many more | `source thumbs cma "landscape ink Japanese" --out work/ink` |
| An ink landscape or a pair of screens | The Art Institute of Chicago (`aic`), the Met (`met`); Tokyo National Museum's national treasures on Commons (PD-Art, very large) | `source search commons "Hasegawa Tohaku pine trees"`, `source thumbs aic "ink landscape"` |
| A sky, a sea, a horizon | Commons CC0, NASA (`nasa`, two or three words) for the sun and the Earth's limb | `source thumbs nasa "sunrise orbit"` |

- For a very large original (a museum's 16,000 px scan of a screen) Commons hands `source get` a 3,840 px copy;
  for most photographs it takes the original. When you crop one part (one panel of a screen, the top of a
  mountain), check the size it wrote, and if it is short, fetch the original from the file page's "Original file"
  link with `curl -L -A "<your-tool>/1.0"`, keeping the record `source get` wrote.
- Dead ends: Unsplash and Pexels block scripted downloads (an "anubis" page comes back); the Library of Congress's
  Japan views are mostly stereographs with two small frames and card mounts.

## Choosing

Open each thumbnail sheet with the Read tool, rank by japanese-swiss.md step 2's four tests, then for each survivor:

1. Find the high point the sun will sit behind on `print.mjs grid`, and the part you will crop. Is there sky, mist
   or bare paper above it for the disc?
2. Open that part at 100%. A telephoto view through haze is soft at 100% but holds at half size: count the shown
   width x 2 against the crop's source pixels.
3. Look inside the crop for a sensor dust spot, a watermark, a power line, a seam, a collector's stamp. Outside the
   crop it does not matter.

## Photographs

```bash
python3 -I <skill>/style/japanese-swiss/tools/tones.py pic/photo.jpg --filter red --box sky=0.3,0.02,0.4,0.1 snow=0.5,0.24,0.1,0.06 near=0.1,0.5,0.2,0.1
python3 -I <skill>/style/japanese-swiss/tools/skyline.py pic/photo.jpg --filter red --span 0.2,0.85 --sky 0.3,0.02,0.4,0.1 --out land.txt
```

- **The filter** decides what separates (japanese-swiss.md step 3). Run tones.py with two filters and keep the one that puts
  the most distance between the subject's light and the sky's: red gave snow 0.83 against sky 0.74 where plain
  luminance gave 0.89 against 0.84.
- **The curve** is a list of `lightness:paper` pairs on tones.py's scale: `0.25:0.02, 0.29:0.07, 0.34:0.14,
  0.48:0.32, 0.60:0.48, 0.665:0.62, 0.695:0.80, 0.715:0.96, 0.725:1` was the Fuji poster's (sky 0.74, haze 0.73,
  snow 0.83, near ridge 0.34). Put the sky's and the haze's p5 at 0.96 or above, the nearest ridge's p50 at 0.10 or
  below, and spread the rest evenly between.
- **The trace's filter and the print's may differ:** a dark ridge under a blue sky separates best with no filter
  (compare tones.py's sky p50 with the ridge's), while snow on haze separates best with red.
- **The sky cut:** paste land.txt's points into `land="..."` with `sky="cut" knock=".sun"`. The traced line is the
  edge across its span. Open `<photo>-skyline.jpg` and walk it: where the line leaves the silhouette (pale snow on
  haze, a cloud bank, a far ridge), read points off a zoomed grid (`print.mjs grid <photo> --box x,y,w,h`) and pass
  them as `--hand "x,y x,y ..."`. A clean ridge under a clear sky needs none; cloud sitting on a summit can need
  hand points along that whole stretch. If the trace stops early in a sky that pales toward the horizon, raise
  `--tol` to 0.05; if it runs into the land, lower it to 0.02 (the tracer follows the sky's slow change down each
  column).
- **Placing it:** give the print-photo a box from the high point's height to the bottom (`top`, `height`), then set
  `zoom` so the subject spans 1.1 to 1.7 times the sheet's width and `pos` so the high point lands where step 4
  wants it. With the box `W x H` and the photo `iw x ih`: the shown width is `dw = iw x max(W/iw, H/ih) x zoom`,
  and the point at fraction `fx` lands at `x = fx x dw + (W - dw) x pos`.
- **Grain:** `grain="0"` for clean steps, `grain="0.3" size="1.1"` for the print.

## Ink paintings and screens

```bash
node <kit>/print.mjs plate work/scan.jpg --out pic/panel.png --box x,y,w,h --mode lift --white 0.955 --density 1.15 --max 2600
```

- `--white 0.955` takes the paper's stains and the faint speckle of old paper to white, so the picture's box does
  not print as a pale rectangle; `--density 1.15` gives the ink back the depth it lost.
- **A folding screen** (byobu, six panels): the joins are dark vertical lines at 1/6, 2/6 ... of the width. Crop one
  whole panel and inset the box 0.3% of the screen's width from each join. The panel's edges are the painter's own
  edges, so a crown cut there is not a clipped tip. When a crop must cross a join:
  `python3 -I <skill>/style/japanese-swiss/tools/seams.py work/screen.jpg work/screen-clean.png 0.167 0.333 0.5 0.667 0.833`, then
  `plate` the clean copy.
- **A hanging scroll** is tall (about 0.35 to 0.45 wide to 1 tall): it fills a slit stamp or a poster's tall
  window as it is. Crop inside the mounting silk.
- The panels of a screen count from the right: 第一扇 is the rightmost. The right screen of a pair is 右隻, the left
  左隻.

## Credits

Every picture on the piece gets a line in `pic/sources.json` (`source get` writes it; add one by hand for a file you
fetched with curl: file, provider, title, maker, date, file page, licence, the sha256). Check its maker against the
museum's own record before it goes on the piece: the tool has dropped "Follower of" from a Cleveland record, and
"school of", "workshop of" and "attributed to" are facts the credit must keep. On the piece itself the
credit is a fact like any other: the maker and the date in the imprint line, the collection on the other stamp of a
pair or in the poster's small type.
