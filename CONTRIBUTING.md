# Contributing to Puffies

Thanks for helping. The project is plain files: no build step and no dependencies to install.

## Run it

```bash
npm start
```

Then open http://localhost:8824.

## Add a mascot

1. Draw its outline in `src/outlines.js`: add one entry to `DESIGNS`, built from `circ`, `ell`, `rbox`, `cap` and
   `poly`, joined with `join`. Put the face's center at the origin, and make sure every point of the outline can be
   seen from there in a straight line (no hooks or holes).
2. Add a line to `SET` in `src/catalog.js`: name, outline, one solid color that no other mascot uses.
3. Re-bake the images (below) and look at the new mascot in Minimal, Clay and Fur.

Keep it minimal: one shape, one color, two eyes. No mouths, patterns or accessories in the main set.
Please do not add mascots that copy an existing character or a company's logo.

## Re-bake the images

```bash
npm run bake
```

Open http://127.0.0.1:8825/tools/bake.html and wait for "Done". Commit the changed files in `baked/`.

## Before you open a pull request

- The home page must still load without three.js (check the Network tab: no `vendor/three` request until you open a mascot).
- Each mascot image stays small (a few KB, WebP).
- No paid services, trackers or external requests.
