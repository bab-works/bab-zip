# charles-create-graphics

<p align="center">
<img src="examples/first-sunrise.jpg" width="32%" alt="A Japanese Swiss poster on bone paper: Mount Fuji in black and white with a large red sun behind its summit, 初日の出 set vertically down the right, and a timeline of the first sunrise of 2026 along the bottom">
<img src="examples/east-river-bridge.jpg" width="24%" alt="A neo-Swiss poster: a 1982 survey photograph of the Brooklyn Bridge's Manhattan tower in black and white, the river printed in cobalt, the headline East River Bridge in compressed black capitals">
<img src="examples/first-week-of-june.jpg" width="32%" alt="A botanical stamp on a deep red ground: a bouquet of foxglove, pansies, a poppy and a peony from Prévost's 1805 plate, titled First week of June">
</p>

Posters and postage stamps that look printed: a real plate or photograph, live type, true words, and foil when
you want it.

```bash
npx skills add LemonFace0309/charles-skills --skill charles-create-graphics
```

Add `-g` to install it for every project, or copy this folder into `~/.claude/skills/` (Claude Code) or
`~/.agents/skills/` (Codex).

## What it does

- Reads your request, or a reference image, and picks one look: botanical plates, space age, Japanese Swiss,
  neo-Swiss or sports micrographics. Ask for two styles in one poster and it fuses them at the one thing they share
  (Vermeer's milkmaid pouring the Milky Way); for a stamp it asks you once which look leads
- Makes a poster unless you ask for a stamp. A botanical, space age or Japanese Swiss poster is a cover: the subject fills the
  sheet and stands in front of its own title. A stamp can be a single, a se-tenant pair, a strip, a block of four
  or a cluster, with real perforations
- Finds a real picture in open collections (museums, the Library of Congress, NASA, the Biodiversity Heritage
  Library) and credits it. The one exception is a sports photograph nobody may use: then it generates one and
  tells you
- Sets every word as live type, and fills the small type with facts you can check: the species in the crop, the
  hour the sun rises, the negative number
- Lays a finish through the artwork's own shapes when you ask: holographic, gold, silver or copper foil, liquid
  chrome, frosted glass, a prism, a blind emboss
- Renders at 2x with a phone-size copy, and can write a poster's build step by step for a tutorial

## Examples

<p align="center">
<img src="examples/sakurajima.jpg" width="27%" alt="A tall Japanese Swiss poster: the volcano Sakurajima in black and white with a red sun behind it, 桜島 down the right, and a timeline of when the first sunrise clears the volcano at four places in Kagoshima">
<img src="examples/kind-of-blue.jpg" width="35%" alt="A neo-Swiss poster for Miles Davis' Kind of Blue: five columns of grainy cobalt falling to near-black, each as wide as its track is long, with the timings from the 1959 label">
<img src="examples/pine-trees-at-new-year.jpg" width="35%" alt="A se-tenant pair of tall stamps on black: one panel from each of Hasegawa Tōhaku's Pine Trees screens, one red sun across the perforations between them">
</p>

Three looks. The Sakurajima poster and both neo-Swiss posters were made by agents that had only the skill.

<p align="center">
<img src="examples/tiger-lily-pair.jpg" width="49%" alt="A se-tenant pair of stamps on oxblood: a tiger lily shut and open, from an 1873 chromolithograph">
<img src="examples/anemone-foil.jpg" width="39%" alt="A stamp on black: the etched lines of a 1690 anemone stamped in holographic foil on a black panel inside a bone margin">
</p>

Stamps: a pair that shows one lily shut and open, and an etching's own lines stamped in holographic foil.

<p align="center">
<img src="examples/portugal-quince.jpg" width="45%" alt="A botanical cover poster on bone paper: Redouté's quince branch with one whole fruit and one cut across to show its five seed cells, titled Portugal quince, with the plate's imprint and volume mark in small serif type">
</p>

A botanical cover poster, made by an agent that had only the skill. A blind judge ranked it first of six.

<p align="center">
<img src="examples/saturn-v.jpg" width="30%" alt="A tall space age poster on black: the Apollo 11 Saturn V on its pad in bone ink with the launch tower printed in vermilion, SATURN V set vertically up the tower's edge, and four lines of facts above it">
<img src="examples/untethered.jpg" width="30%" alt="A tall space age poster on black: Bruce McCandless floating free in bone ink above the Earth printed in its own blue, UNTETHERED set vertically beside him, three lines of facts at the top">
</p>

Space age: NASA's own photographs, one second ink taken from the subject. Both were made by agents that had only the
skill, and each ranked first of six with a blind judge.

<p align="center">
<img src="examples/banking.jpg" width="40%" alt="A sports micrographics poster: a track cyclist leaning into the boards under amber light, 42° in giant type behind his helmet, and small marks for the velodrome's coordinates on a globe, the banking on a protractor and the 250 m lap">
<img src="examples/epee.jpg" width="40%" alt="A sports micrographics poster: an épée fencer lunging in a dark green hall, 750 in giant type for the grams of force that score a touch, with the weapon's figures, the piste to scale and a barcode in small marks">
</p>

Sports micrographics: one giant number from the sport's own rules, and small marks you can check. These two
photographs are generated, the one picture the skill may make, because free sports photographs are rare; the motion
blur and the matte, one-colour grade are made in code.

<p align="center">
<img src="examples/melk-weg.jpg" width="40%" alt="A fusion of the Dutch Golden Age and space age: Vermeer's milkmaid pours from her jug on a starry black sheet, and the milk falls, turns to stars and becomes NASA's map of the Milky Way, under MELK WEG in heavy capitals">
<img src="examples/kirifuri.jpg" width="40%" alt="A fusion of a Japanese print and Swiss design: Hokusai's Kirifuri waterfall, whose strands run straight down into a field of Prussian blue columns onto the name Kirifuri, with きりふりの滝 in red">
</p>

Fusions: two looks joined at the one thing they share. The Dutch call the galaxy the Melkweg, the milk way, so the
milkmaid's milk becomes NASA's map of it. Hokusai's falls already drop in columns, so they become a Swiss column
field. A blind critic ranked them first and second of eight posters and stamps.

## Try it

```text
/charles-create-graphics a poster about the first sunrise of the year on Mount Fuji
/charles-create-graphics a poster for our studio's open day, something Swiss and grainy
/charles-create-graphics a block of four stamps about the mushrooms of an English wood
/charles-create-graphics a holographic foil stamp of a stag beetle from an old engraving
/charles-create-graphics a sports poster of a track cyclist with micrographics and one big number
/charles-create-graphics a poster that fuses a Japanese woodblock print with Swiss design
/charles-create-graphics which look is this? ./reference.jpg
```

## Needs

Node 18+, Google Chrome and the npm package `playwright-core` (`npm install` in `kit/`). Python 3 with Pillow for
the contact sheets of search results, and NumPy for the botanical, space age, Japanese Swiss, sports and fusion
tools. A fusion's figure cut-out and the registration for its reveal run with [uv](https://docs.astral.sh/uv/), which
fetches what they need. Pictures, fonts and the study
references are free and download as you go; the Japanese checks call Wikipedia's and Jisho's public APIs.

## Pairs with

[charles-color-analysis](../charles-color-analysis/) to check a poster's palette.

## Credits

The bar it's held to is Alex Socoloff's posters and stamps ([produx.design](https://produx.design)). It takes the
art direction, never his pictures or words.

The pictures in the examples: Alpsdake's photograph of Mount Fuji from Mount Tonmaku, 2026, and Suicasmo's
photograph of Sakurajima, 2026 (both CC0, Wikimedia Commons). Jet Lowe's "View looking E at Manhattan Tower with
Manhattan Bridge in background", 1982, HAER NY-18-36, Historic American Engineering Record, Library of Congress
(public domain). Hasegawa Tōhaku's *Pine Trees*, about 1595, Tokyo National Museum (public domain, via Wikimedia
Commons). J. L. Prévost, *Collection des fleurs et des fruits*, Paris 1805, and J. B. Monnoyer, *Bouquet*, about
1690 (both Cleveland Museum of Art, CC0), with a hoverfly from Jacob Hoefnagel's *Diversae insectarum volatilium
icones*, 1630 (Rijksmuseum, public domain). *Lilium tigrinum splendens* from *Flore des serres et des jardins de
l'Europe*, vol. 19, Ghent 1873 (Missouri Botanical Garden, via the Biodiversity Heritage Library; public domain).
The Kind of Blue poster uses no picture: its timings are those printed on Columbia CL 1355, 1959. The quince is P.
J. Redouté's *Cydonia communis* from the *Nouveau Duhamel*, vol. 4, Paris 1809 (New York Public Library, via
Wikimedia Commons; public domain). The Saturn V is NASA S69-38661, the Apollo 11 countdown demonstration test, 1969;
the astronaut is NASA S84-27017, Bruce McCandless II on STS-41B, 7 February 1984 (both public domain). Melk Weg uses
Vermeer's *The Milkmaid*, about 1660 (Rijksmuseum, SK-A-2344, public domain), Don Pettit's photograph of the Milky
Way from the ISS, 2025 (NASA, iss072e574663), and NASA's *Deep Star Maps 2020* (Goddard Scientific Visualization
Studio, SVS 4851). Kirifuri is Katsushika Hokusai's *Kirifuri Waterfall at Kurokami Mountain in Shimotsuke*, about
1832 (the Met, JP2924, public domain). The cyclist and the fencer were generated with fal.
