# Puffies

**Live:** https://getpuffies.pages.dev

![The Puffies wall: an endless grid of minimal mascots](docs/wall.webp)

50 minimal open-source 3D mascots, each a clearly different hand-designed shape (cloud, ghost, cat, fox, octopus, robot, rocket, cupcake, crown, heart and more), made with three.js. Each one is just **one soft shape, one color and two eyes**,
sometimes with a small dot. Three finishes: **minimal** (flat matte color, no shine; the default), **clay** and **fur**.
Every mascot is code, not an image, so you can recolor it, change its finish and export it.

- A full-screen, endless wall: drag, scroll or use the trackpad in any direction (diagonal too) and it never ends; the 50 mascots repeat in a shuffled order
- 8 emotions for every mascot, shown by how it moves, not only its eyes: Neutral glances around and blinks, Happy bounces, Love floats with beating heart eyes, Surprised startles, Sleepy breathes slowly and nods off, Sad slumps and sighs, Angry trembles and huffs, Wink leans in and winks
- Eyes work like the OpenSES mascot's: one thick round-capped stroke per eye that morphs between expressions (`src/face2d.js`, motion in `src/motion.js`)
- Minimal finish by default; a compact bar at the bottom switches the finish, shape group, search and a "recolor everything" palette
- Very light: about 23 KB of code and ~5 KB per mascot image on first load; 3D only loads when you open a mascot
- Click a mascot to turn it in 3D, switch its style, edit its 5 colors and download **PNG**, **GLB** or **JSON**
- Your edits are kept in the browser (localStorage)

## The mascots

All 50, in the default **Minimal** finish (flat color, no shine):

![All 50 mascots in the Minimal finish](docs/all-minimal.webp)

The same set in **Clay**:

![All 50 mascots in the Clay finish](docs/all-clay.webp)

And in **Fur**:

![All 50 mascots in the Fur finish](docs/all-fur.webp)

## Eight emotions

Neutral, Happy, Love, Surprised, Sleepy, Sad, Angry and Wink. Each one also moves its own way: hops and spins, a
heartbeat, a startle, nodding off, sighing and turning away, stomping, a wink with a little hop.

![Three mascots in all eight emotions](docs/emotions.webp)

The images above are made by `tools/sheet.html` from the baked bodies, with the faces drawn on top.

## Run it

No build step and nothing to install: it is plain HTML, CSS and JavaScript modules.

No build step. Serve the folder and open it:

```bash
python3 -m http.server 8824
```

Then open http://localhost:8824. Add `#mascot-id` to the URL to open one directly, for example `#miso`.

## Use a mascot in your own three.js scene

```js
import { createMascot } from './src/mascot.js';
import { CATALOG } from './src/catalog.js';

const spec = CATALOG.find((m) => m.id === 'bo');
const mascot = createMascot(spec, { style: 'minimal', colors: { body: '#4361ee', eye: '#ffffff', accent: '#10b981' }, detail: 'high' });
scene.add(mascot);

// in your render loop
mascot.userData.update(seconds); // breathing, sway, blinking
mascot.userData.hop = seconds;   // make it jump
```

`three` must resolve through an import map or a bundler (`import * as THREE from 'three'`).

## Make your own mascot

A mascot is plain data. A minimal one is a shape, a color and eyes:

```js
{
  id: 'my-ghost', name: 'My Ghost', category: 'Clouds & ghosts', style: 'minimal',
  body: { shape: 'ghost', w: 1, h: 1.1, d: 1, flat: 0 },
  colors: { body: '#7b2cbf', eye: '#ffffff', accent: '#4cc9f0' },
  eyes: 'pill', mouth: 'none', extras: ['dot'], face: 1.55,
}
```

Minimal eyes: `pill`, `round`, `tiny`, `bean`, `tall`, `happy`, `sleepy`, `line`, `winkpill`. `extras: ['dot']` adds the small ball.

The engine can also do much more detailed characters (ears, mouths, patterns, accessories).
`src/catalog-detailed.js` has 119 of those as examples; the options are below.

| Part | Options |
| --- | --- |
| `body.shape` | round, egg, pear, bean, pill, cube, can, mochi, wide, tall, drop, flame, ghost, cloud, puff, star, sparkle, burst, flower, blossom, tri, hex, gem, heart, blob, loaf, dome, bell, mushroom, peanut, moon (`flip: true` turns a shape upside down) |
| `style` | minimal, clay, fur |
| `eyes` | dot, oval, big, sparkle, happy, sleepy, line, wink, angry, star, heart, x, spiral, cyclops, frog, mixed, none |
| `mouth` | smile, bigsmile, cat, o, flat, wavy, grin, teeth, tongue, fang, buck, beak, duckbill, snout, none |
| `ears` | cat, fox, bat, bear, mouse, koala, bunny, floppy, sheep, round, antenna, antenna1, horns, devil, unicorn, sprout, leaf, tuft, leafcrown, gills, fins, none |
| `pattern` | belly, mask, muzzle, face, twotone, cap, bottom, gradient, stripes, bands, spots, topspots, ribbon, band, belt, sides, back |
| `extras` | cheeks, nose, bignose, pinknose, carrot, whiskers, mustache, patches, freckles, arms, wave, feet, paws, tail, longtail, foxtail, wings, batwings, fairywings, spikes, fin, mane, rays, petals, tentacles, drips, hat, nightcap, beanie, crown, halo, bow, glasses, shades, flower, stem, cherry, seed, ring, sweat, shell, bubble, scarf, bandaid, badge, screen |

Tuning: `eyeY`, `eyeGap`, `eyeSize`, `mouthY`, `face` (feature scale), `earColor`, `innerColor`, `hornColor`, `spotCount`, `capOffset` and more; see `createMascot` in `src/mascot.js`.

To add a body shape, add one entry to `DESIGNS` in `src/outlines.js`: a silhouette drawn from circles, rounded boxes and polygons, with the face's center at the origin. It is puffed into 3D for you.

## How it works

- **The home page has no 3D.** Each mascot's body is a pre-rendered WebP with no face (`baked/<finish>/<id>.webp`, a few KB each), and `baked/<finish>/faces.json` says where its eyes go. The face and the emotion's motion are drawn live in 2D on top.
- **Motion** (`src/motion.js`) is one function of mood and time: squash, stretch, lean, hops, glances that overshoot and hold, blinks as a glance starts, and little extras (hearts, z's, tears, steam). Mascots also turn and move with the emotion (`yaw` and `x`): a happy one hops side to side and spins, an angry one stomps back and forth, a sad one turns away, a neutral one sometimes looks behind it. On the flat wall a turn is faked by narrowing and flipping the picture while the eyes slide across and hide; in 3D it is a real rotation. The wall and the 3D editor both use it.
- **Faces** (`src/face2d.js`) follow the OpenSES mascot: each eye is a thick stroke along a 3-point curve. A vertical line is a bar, a bent line a happy arch, a slanted line sad or angry; a blink flattens it.
- three.js loads only when you open a mascot or recolor everything.
- Bodies are a sphere deformed by a shape function; normals come from the function, so there are no seams. Minimal is unlit flat color; Clay has a fingerprint bump map; Fur uses shell texturing.

## Re-bake the images

After changing a mascot, shape or finish, re-render the images (free, runs in your browser):

```bash
python3 tools/bake-server.py 8825
```

Open http://127.0.0.1:8825/tools/bake.html (add `?styles=clay` to bake one finish). It saves bodies and `faces.json` straight into `baked/`.

## Files

```
index.html, styles.css   the page
src/wall.js              the endless wall (no three.js)
src/shared.js            state, palettes, look() for a mascot
src/studio.js            3D: live renders, editor, PNG/GLB/JSON export (lazy)
src/stage.js             renderer, lights and camera, shared with the bake tool
src/mascot.js            createMascot(): materials, body, face, ears, extras, animation
src/outlines.js          the designed silhouettes (one per mascot)
src/shapes.js            older free-form shapes (used by the detailed set)
src/styles.js            finishes and default colors
src/moods.js             the 8 emotions (names; 3D eye shapes for GLB export)
src/motion.js            how each emotion moves (shared by wall and editor)
src/face2d.js            2D eyes in the OpenSES style, plus hearts, z's, tears
src/catalog.js           the 50 minimal mascots
src/catalog-detailed.js  119 detailed examples (not shown on the page)
src/noise.js             seeded random and noise
baked/                   faceless bodies per finish (69 images) and faces.json
tools/bake.html          renders baked/ ; tools/bake-server.py saves it
tools/sheet.html         still grids of mascots with faces (the README images)
docs/                    README images
vendor/three/            three.js r187, minified (MIT)
```

## License

MIT, see `LICENSE`. Use the mascots, the code and the baked images in anything, including commercial work.

Credits:

- [three.js](https://threejs.org) r187, MIT (`vendor/three/LICENSE`).
- The eye shapes in `src/face2d.js` (each eye as one stroke along a 3-point curve) and the glance and blink timing in
  `src/motion.js` follow [bible-strong-avatar-lab](https://github.com/smontlouis/bible-strong-avatar-lab), MIT.

## Contributing

New mascots are welcome. See `CONTRIBUTING.md`.
