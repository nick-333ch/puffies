// Designed silhouettes. Each one is drawn like a logo, from circles, rounded boxes and polygons (a 2D
// signed-distance function, y up, with the face's center at the origin). The outline is sampled once into a
// polar table r(angle), and the 3D body is that outline puffed out like a pillow.
// Adding a shape = adding one entry to DESIGNS (and a mascot that uses it in catalog.js).

const TAU = Math.PI * 2;
const smooth = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };

/* ---- 2D building blocks: each returns a function (x, y) -> distance (negative inside) */
const circ = (cx, cy, r) => (x, y) => Math.hypot(x - cx, y - cy) - r;
const ell = (cx, cy, a, b) => (x, y) => (Math.hypot((x - cx) / a, (y - cy) / b) - 1) * Math.min(a, b);
const rbox = (cx, cy, hw, hh, r) => (x, y) => {
  const qx = Math.abs(x - cx) - (hw - r), qy = Math.abs(y - cy) - (hh - r);
  return Math.hypot(Math.max(qx, 0), Math.max(qy, 0)) + Math.min(Math.max(qx, qy), 0) - r;
};
const cap = (ax, ay, bx, by, r) => (x, y) => {
  const px = x - ax, py = y - ay, dx = bx - ax, dy = by - ay;
  const h = Math.min(1, Math.max(0, (px * dx + py * dy) / (dx * dx + dy * dy)));
  return Math.hypot(px - dx * h, py - dy * h) - r;
};
/** Exact polygon distance; `round` puffs it out with round corners. */
const poly = (pts, round = 0) => (x, y) => {
  let d = Infinity, s = 1;
  for (let i = 0, j = pts.length - 1; i < pts.length; j = i, i++) {
    const [ax, ay] = pts[j], [bx, by] = pts[i];
    const ex = ax - bx, ey = ay - by, wx = x - bx, wy = y - by;
    const t = Math.min(1, Math.max(0, (wx * ex + wy * ey) / (ex * ex + ey * ey)));
    d = Math.min(d, (wx - ex * t) ** 2 + (wy - ey * t) ** 2);
    const c1 = y >= by, c2 = y < ay, c3 = ex * wy > ey * wx;
    if ((c1 && c2 && c3) || (!c1 && !c2 && !c3)) s = -s;
  }
  return s * Math.sqrt(d) - round;
};
const ngon = (n, R, rot = Math.PI / 2) => Array.from({ length: n }, (_, i) => [R * Math.cos(rot + (i / n) * TAU), R * Math.sin(rot + (i / n) * TAU)]);
const starPts = (n, R, r, rot = Math.PI / 2) => Array.from({ length: n * 2 }, (_, i) => { const q = i % 2 ? r : R, a = rot + (i / (n * 2)) * TAU; return [q * Math.cos(a), q * Math.sin(a)]; });
/** Union with a soft fillet of size k (k = 0: plain union). */
const join = (k, ...fs) => (x, y) => fs.reduce((a, f) => {
  const b = f(x, y);
  if (a === null) return b;
  if (!k) return Math.min(a, b);
  const h = Math.max(k - Math.abs(a - b), 0) / k;
  return Math.min(a, b) - h * h * k * 0.25;
}, null);
const both = (...fs) => (x, y) => Math.max(...fs.map((f) => f(x, y)));
const cut = (f, g, k = 0.08) => (x, y) => { const a = f(x, y), b = -g(x, y); const h = Math.max(k - Math.abs(a - b), 0) / k; return Math.max(a, b) + h * h * k * 0.25; };
const above = (y0) => (x, y) => y0 - y; // keeps y > y0
const below = (y0) => (x, y) => y - y0;
const mirror = (f) => (x, y) => f(Math.abs(x), y);
const turn = (f, a) => { const c = Math.cos(a), s = Math.sin(a); return (x, y) => f(x * c + y * s, -x * s + y * c); };

/* ---- the designs: [sdf, { soften: passes of outline smoothing, dz: depth }] */
const DESIGNS = {
  round: [ell(0, 0, 1.06, 0.95)],
  cube: [rbox(0, 0, 0.95, 0.9, 0.36)],
  cloud: [join(0.08, circ(-0.62, -0.1, 0.46), circ(0.64, -0.1, 0.46), circ(-0.2, 0.26, 0.58), circ(0.34, 0.3, 0.5), rbox(0, -0.32, 1.06, 0.26, 0.26)), { soften: 2 }],
  ghost: [join(0, circ(0, 0.2, 0.82), rbox(0, -0.3, 0.82, 0.5, 0.02), circ(-0.547, -0.8, 0.273), circ(0, -0.8, 0.273), circ(0.547, -0.8, 0.273)), { soften: 1 }],
  drop: [join(0, circ(0, -0.2, 0.78), poly([[0, 1.12], [-0.62, 0.27], [0.62, 0.27]])), { soften: 4 }],
  heart: [join(0, circ(-0.43, 0.3, 0.5), circ(0.43, 0.3, 0.5), poly([[0, -0.98], [-0.85, 0.03], [0, 0.5], [0.85, 0.03]])), { soften: 2 }],
  star: [poly(starPts(5, 0.92, 0.5), 0.16), { soften: 5 }],
  spark: [poly(starPts(4, 1.12, 0.42), 0.08), { soften: 6 }],
  burst: [poly(starPts(12, 0.98, 0.78), 0.06), { soften: 3 }],
  flower: [join(0, circ(0, 0, 0.66), ...ngon(6, 0.66).map(([x, y]) => circ(x, y, 0.37))), { soften: 1 }],
  clover: [join(0.04, ...[[1, 1], [-1, 1], [1, -1], [-1, -1]].map(([x, y]) => circ(x * 0.46, y * 0.46, 0.5))), { soften: 1 }],
  tri: [poly(ngon(3, 0.72), 0.34)],
  hex: [poly(ngon(6, 0.8, 0), 0.2)],
  gumdrop: [join(0, circ(0, 0.1, 0.86), rbox(0, -0.36, 0.86, 0.6, 0.24))],
  pill: [cap(0, -0.42, 0, 0.42, 0.64)],
  loaf: [join(0, rbox(0, 0.02, 1.16, 0.62, 0.56), rbox(0, -0.12, 1.16, 0.48, 0.18))],
  mushroom: [join(0.06, both(ell(0, 0, 1.12, 0.86), above(0)), rbox(0, 0.1, 1.12, 0.12, 0.12), rbox(0, -0.42, 0.5, 0.5, 0.3)), { soften: 1 }],
  bean: [cut(join(0.5, circ(-0.08, 0.42, 0.62), circ(-0.08, -0.42, 0.62)), circ(1.0, 0, 0.5), 0.2), { soften: 2 }],
  diamond: [poly([[0, 0.82], [0.64, 0], [0, -0.82], [-0.64, 0]], 0.26)],
  shield: [join(0, rbox(0, 0.42, 0.86, 0.42, 0.24), both(circ(-0.55, 0.3, 1.41), circ(0.55, 0.3, 1.41), below(0.3))), { soften: 2 }],
  tooth: [join(0, rbox(0, 0.24, 0.86, 0.66, 0.5), mirror(both(rbox(0.5, -0.12, 0.36, 0.86, 0.3), below(0.1)))), { soften: 2 }],
  cat: [join(0.05, ell(0, -0.08, 1.02, 0.84), mirror(poly([[0.24, 0.6], [0.8, 1.02], [0.96, 0.22]], 0.07))), { soften: 2 }],
  bunny: [join(0.06, ell(0, -0.1, 0.9, 0.76), mirror(cap(0.26, 0.42, 0.62, 1.34, 0.21))), { soften: 1 }],
  bear: [join(0.05, ell(0, -0.04, 1.0, 0.88), mirror(circ(0.74, 0.68, 0.33))), { soften: 1 }],
  crown: [poly([[-0.84, -0.62], [0.84, -0.62], [0.96, 0.66], [0.46, 0.18], [0, 0.84], [-0.46, 0.18], [-0.96, 0.66]], 0.12), { soften: 2 }],
  flame: [join(0.06, circ(0, -0.3, 0.74), poly([[0.08, 1.16], [-0.7, -0.12], [0.6, 0.12]]), poly([[0.84, 0.56], [0.2, 0.2], [0.72, -0.3]])), { soften: 7 }],
  plus: [join(0.22, rbox(0, 0, 1.02, 0.42, 0.34), rbox(0, 0, 0.42, 1.02, 0.34))],
  leaf: [turn(both(circ(-0.62, 0, 1.3), circ(0.62, 0, 1.3)), -0.6), { soften: 9 }],
  blob: [(x, y) => { const a = Math.atan2(y, x); return Math.hypot(x, y) - (0.9 + 0.14 * Math.cos(2 * a + 0.6) + 0.11 * Math.cos(3 * a - 1.1) + 0.05 * Math.cos(5 * a + 2)); }],
  snowman: [join(0.1, circ(0, 0, 0.6), circ(0, -0.98, 0.84))],
  // animals
  fish: [join(0.06, ell(-0.15, 0, 0.88, 0.62), poly([[0.5, 0], [1.22, 0.56], [1.22, -0.56]], 0.06), poly([[-0.3, 0.5], [0.18, 0.9], [0.3, 0.45]], 0.05)), { soften: 2 }],
  pumpkin: [join(0.03, ell(0, -0.1, 0.56, 0.74), mirror(ell(0.52, -0.1, 0.5, 0.66)), poly([[-0.12, 0.56], [0.1, 0.56], [0.2, 0.98], [-0.02, 0.98]], 0.05)), { soften: 1 }],
  chick: [join(0.04, circ(0, 0, 0.84), poly([[0.72, 0.24], [1.24, 0], [0.72, -0.24]], 0.04), cap(0, 0.75, -0.16, 1.1, 0.1), cap(0, 0.75, 0.18, 1.12, 0.1)), { soften: 2 }],
  frog: [join(0.06, ell(0, -0.12, 1.06, 0.7), mirror(circ(0.5, 0.52, 0.36))), { soften: 1 }],
  fox: [join(0.04, poly([[-0.92, 0.12], [-0.5, -0.5], [0, -0.78], [0.5, -0.5], [0.92, 0.12], [0.46, 0.44], [-0.46, 0.44]], 0.16), mirror(poly([[0.26, 0.4], [0.72, 1.12], [0.98, 0.24]], 0.06))), { soften: 2 }],
  dog: [join(0.05, ell(0, 0, 0.8, 0.8), mirror(cap(0.74, 0.5, 1.0, -0.3, 0.27))), { soften: 1 }],
  octopus: [join(0.05, circ(0, 0.14, 0.84), mirror(cap(0.26, -0.3, 0.3, -0.98, 0.17)), mirror(cap(0.66, -0.2, 0.98, -0.8, 0.17))), { soften: 1 }],
  butterfly: [join(0.03, mirror(circ(0.5, 0.32, 0.64)), mirror(circ(0.44, -0.44, 0.5)), cap(0, -0.5, 0, 0.5, 0.2)), { soften: 1 }],
  // food
  apple: [join(0.04, join(0.1, circ(-0.36, -0.1, 0.64), circ(0.36, -0.1, 0.64)), cap(0, 0.4, 0.03, 0.8, 0.075), both(circ(0.4, 1.12, 0.5), circ(0.4, 0.42, 0.5))), { soften: 2 }],
  lemon: [join(0.08, both(circ(0, -0.8, 1.45), circ(0, 0.8, 1.45)), mirror(circ(1.2, 0, 0.17))), { soften: 4 }],
  icecream: [join(0, circ(0, 0.32, 0.7), circ(-0.5, 0.0, 0.2), circ(0, -0.04, 0.2), circ(0.5, 0.0, 0.2), poly([[-0.56, 0.05], [0.56, 0.05], [0, -1.2]], 0.05)), { soften: 2 }],
  cupcake: [join(0.04, poly([[-0.62, -0.22], [0.62, -0.22], [0.46, -1.0], [-0.46, -1.0]], 0.06), rbox(0, -0.04, 0.86, 0.22, 0.22), rbox(0, 0.3, 0.6, 0.2, 0.2), circ(0, 0.62, 0.28), poly([[-0.14, 0.78], [0.14, 0.78], [0.04, 1.06]], 0.03)), { soften: 2 }],
  popsicle: [join(0.03, rbox(0, 0.2, 0.64, 0.82, 0.5), rbox(0, -0.86, 0.17, 0.42, 0.15))],
  candy: [join(0.05, circ(0, 0, 0.62), mirror(poly([[0.46, 0], [1.2, 0.52], [1.2, -0.52]], 0.07))), { soften: 2 }],
  // things
  robot: [join(0.02, rbox(0, -0.12, 0.88, 0.68, 0.22), cap(0, 0.5, 0, 1.0, 0.07), circ(0, 1.12, 0.2), mirror(rbox(0.96, -0.12, 0.13, 0.26, 0.09))), { soften: 1 }],
  rocket: [join(0.06, both(circ(-0.9, -0.1, 1.5), circ(0.9, -0.1, 1.5), above(-0.78)), mirror(poly([[0.42, -0.2], [1.0, -1.0], [0.36, -0.8]], 0.07))), { soften: 3 }],
  house: [join(0, poly([[-0.76, -0.86], [0.76, -0.86], [0.76, 0.1], [-0.76, 0.1]], 0.1), poly([[-1.0, 0.1], [0, 0.98], [1.0, 0.1]], 0.08), rbox(0.52, 0.72, 0.14, 0.32, 0.06)), { soften: 1 }],
  bulb: [join(0.18, circ(0, 0, 0.8), rbox(0, -0.82, 0.36, 0.34, 0.1), rbox(0, -1.18, 0.26, 0.12, 0.1)), { soften: 1 }],
  bubble: [join(0, rbox(0, 0.12, 1.06, 0.72, 0.42), poly([[-0.56, -0.5], [-0.7, -1.08], [-0.02, -0.56]], 0.04)), { soften: 1 }],
  pine: [join(0, poly([[0, 1.1], [-0.5, 0.42], [0.5, 0.42]], 0.07), poly([[0, 0.72], [-0.72, -0.12], [0.72, -0.12]], 0.07), poly([[0, 0.3], [-0.94, -0.72], [0.94, -0.72]], 0.07), rbox(0, -0.95, 0.2, 0.24, 0.08)), { soften: 1 }],
};

const N = 1440;
function sample(sdf, soften = 0) {
  let r = new Float32Array(N);
  for (let i = 0; i < N; i++) {
    const a = (i / N) * TAU - Math.PI, cx = Math.cos(a), cy = Math.sin(a);
    // March inward from far outside, so the outline is what you see from the center (small undercuts fill in).
    let t = 2.2;
    while (t > 0.02 && sdf(cx * t, cy * t) > 0) t -= 0.012;
    let lo = t, hi = t + 0.012;
    for (let k = 0; k < 12; k++) { const m = (lo + hi) / 2; if (sdf(cx * m, cy * m) > 0) hi = m; else lo = m; }
    r[i] = lo;
  }
  // Round off needle-sharp corners a little: a short blur around the outline.
  for (let p = 0; p < soften; p++) {
    const q = new Float32Array(N);
    for (let i = 0; i < N; i++) { let s = 0; for (let k = -4; k <= 4; k++) s += r[(i + k + N) % N]; q[i] = s / 9; }
    r = q;
  }
  // Fit every outline into the same box (about 2.1 units). The face center stays where it was drawn, and
  // `cx, cy` is the middle of the outline, so a lopsided shape (a fish with a tail) still sits centered.
  let x0 = 0, x1 = 0, y0 = 0, y1 = 0, rc = Infinity;
  for (let i = 0; i < N; i++) {
    const a = (i / N) * TAU - Math.PI, x = r[i] * Math.cos(a), y = r[i] * Math.sin(a);
    x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y);
  }
  const k = 2.12 / Math.max(x1 - x0, y1 - y0);
  for (let i = 0; i < N; i++) { r[i] *= k; rc = Math.min(rc, r[i]); }
  return { r, rc, cx: ((x0 + x1) / 2) * k, cy: ((y0 + y1) / 2) * k };
}

export const OUTLINE_NAMES = Object.keys(DESIGNS);
const made = {};
/**
 * The body function of an outline, plus `room`: how much space the face has (radius of the biggest circle
 * around the face center). Sampled on first use, so loading this file costs nothing.
 */
export function outline(name) {
  if (made[name]) return made[name];
  if (!DESIGNS[name]) return null;
  const [sdf, o = {}] = DESIGNS[name];
  const { r, rc, cx, cy } = sample(sdf, o.soften);
  const dz = (o.dz ?? 0.68) * Math.min(1, 0.55 + rc * 0.6);
  const fn = (x, y, z) => {
    const u = ((Math.atan2(y, x) + Math.PI) / TAU) * N;
    const i = Math.floor(u), f = u - i;
    const R = r[i % N] * (1 - f) + r[(i + 1) % N] * f;
    // Near the front and back the surface is a plain disc of radius rc (smooth face, and never wider than
    // the outline); toward the rim it takes the outline's shape.
    const k = rc + (R - rc) * smooth(0.3, 0.9, Math.hypot(x, y));
    return [x * k - cx, y * k - cy, z * dz];
  };
  return (made[name] = { fn, room: rc });
}
