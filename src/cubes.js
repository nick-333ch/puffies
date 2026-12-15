// Cube buttons: the Sesi-style cube drawn small, in a finish and an emotion, with a tiny label under it.
// Used by the home bar and by the options of an opened mascot, so both look the same. No three.js here.

import { byId, bakedUrl, facesUrl } from './shared.js';
import { motion } from './motion.js';
import { drawFace } from './face2d.js';

const CUBE = 'pek';
const cache = {}; // finish -> { img, face, ready, waiting }
function cubeData(style, done) {
  let e = cache[style];
  if (!e) {
    e = cache[style] = { img: new Image(), face: null, ready: false, waiting: [] };
    const img = new Promise((ok) => { e.img.onload = ok; e.img.src = bakedUrl(CUBE, style); });
    const face = fetch(facesUrl(style)).then((r) => r.json()).then((f) => { e.face = f[CUBE]; });
    Promise.all([img, face]).then(() => { e.ready = true; e.waiting.splice(0).forEach((f) => f()); }).catch(() => {});
  }
  if (e.ready) done(); else e.waiting.push(done);
}

/** A small canvas showing the cube in `style` with the face of `mood`. */
export function cubeIcon(style, mood) {
  const c = document.createElement('canvas');
  c.width = c.height = 68;
  cubeData(style, () => {
    const { img, face: f } = cache[style];
    const g = c.getContext('2d');
    // The body fills about 60% of its image, so zoom in around it.
    const Z = 68 * 1.4, o = (68 - Z) / 2;
    g.drawImage(img, o, o + 2, Z, Z);
    const face = { e: f.e.map(([x, y]) => [o + x * Z, o + 2 + y * Z]), d: f.d * Z };
    drawFace(g, face, mood, { ...motion(mood, 0.75, 3), x: 0, y: 0, rot: 0, sx: 1, sy: 1, blink: 0, lx: 0, ly: 0, yaw: 0, wink: mood === 'wink' ? 1 : 0, open: 0, eye: 1 }, byId[CUBE].colors.eye);
  });
  return c;
}

/** A button: an icon (any element) with a very small label under it. */
export function cubeButton(icon, label, title, pressed, onclick) {
  const b = document.createElement('button');
  b.className = 'cube';
  b.title = title;
  b.setAttribute('aria-pressed', pressed);
  b.onclick = onclick;
  const text = document.createElement('small');
  text.textContent = label;
  b.append(icon, text);
  return b;
}
