# charles-store-screenshots

![Neap, a made-up sea-swimming app: what AI gives you on top. Below, the skill's set: one dawn sea that rises with the app's tide through every frame, and "Know when to get" split from a giant "in." across the first gap](examples/neap.jpg)

Designs App Store and Play Store screenshot sets that look like the best ones on the store.

```bash
npx skills add LemonFace0309/charles-skills --skill charles-store-screenshots
```

Add `-g` to install it for every project, or copy this folder into `~/.claude/skills/` (Claude Code) or
`~/.agents/skills/` (Codex).

## What it does

- A two-frame hook, and frames that run into each other like one picture
- Your real app UI at its best moment, with the app's real ratings and awards where people decide (App Store only:
  Google Play asks for none in the frames)
- Builds each set in HTML from your captures and photos, renders it at Apple's exact iPhone, iPad and iPhone Duo
  sizes and Google Play's 1080 x 1920, and checks it at search-result size and seam by seam, so nothing looks cut
  off by accident

## Examples

Neap isn't real: I made up the app, its coves and its screens, so no brand's work is in here. I built the screens
first, then gave a fresh model those screens and a plain prompt with no skill: that's the top row. The bottom row is
the skill run on the same screens: one dawn sea that rises with the app's own tide in every frame, "Know when to get"
split from "in." across the first gap, and each real screen a little deeper in the water.

## Try it

```text
/charles-store-screenshots three App Store screenshot sets for my habit tracker, from the captures in ./shots
/charles-store-screenshots critique my current screenshots in ./store
```

## Needs

Python 3 with Playwright, Pillow and requests, and Google Chrome. Generated art needs an OpenAI API key
(`OPENAI_API_KEY`), and photo cutouts need a fal.ai key (`FAL_KEY`).

## Pairs with

[charles-color-analysis](../charles-color-analysis/) to check the palette before you render.
