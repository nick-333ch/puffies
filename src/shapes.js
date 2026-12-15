// Body shapes. Each maps a unit direction (x, y, z) on a sphere to a point on the body surface.
// Face is +z, up is +y. Shapes are roughly 2 units tall.

export const smooth = (a, b, x) => {
  const t = Math.min(1, Math.max(0, (x - a) / (b - a)));
  return t * t * (3 - 2 * t);
};
const sup = (x, y, z, p) => 1 / Math.pow(Math.abs(x) ** p + Math.abs(y) ** p + Math.abs(z) ** p, 1 / p);
const TAU = Math.PI * 2;
/**
 * Weight for angle-based outline detail. The angle around the face's center is undefined at the very
 * front and back, so detail must be exactly zero there or the surface pinches. It fades in toward the rim.
 */
const rim = (x, y) => smooth(0.35, 0.88, Math.hypot(x, y));

/** Radial "silhouette" shapes: r(angle) in the front (xy) plane, with depth `dz`. */
function planar(rFn, { dz = 0.7, sx = 1, sy = 1 } = {}) {
  return (x, y, z) => {
    const a = Math.atan2(y, x);
    const rho = Math.hypot(x, y);
    // Blend toward the plain sphere near the front/back poles so the face stays smooth.
    const k = 1 + (rFn(a) - 1) * rim(x, y);
    return [x * k * sx, y * k * sy, z * dz];
  };
}

export const SHAPES = {
  round: (x, y, z) => [x, y, z],
  egg: (x, y, z) => { const s = 1 - 0.15 * y; return [x * s, y * 1.12, z * s]; },
  pear: (x, y, z) => { const s = 1 - 0.24 * y; return [x * s * 1.04, y * 1.08, z * s * 1.04]; },
  bean: (x, y, z) => { const r = sup(x, y, z, 2.5); return [x * r * 0.92, y * r * 1.2, z * r * 0.88]; },
  pill: (x, y, z) => { const r = sup(x * 0.9, y * 0.62, z * 0.9, 2.2); return [x * r * 0.85, y * r * 0.72, z * r * 0.85]; },
  cube: (x, y, z) => { const r = sup(x, y, z, 4.4); return [x * r * 1.02, y * r, z * r * 0.92]; },
  can: (x, y, z) => {
    // Cylinder with soft rims.
    const r = sup(Math.hypot(x, z), y, 0, 5);
    return [x * r * 0.85, y * r * 1.15, z * r * 0.85];
  },
  mochi: (x, y, z) => {
    const p = 2 + 1.6 * smooth(0, 0.5, -y);
    const r = sup(x, y, z, p);
    const ys = 0.82 - 0.3 * smooth(-0.3, 0.3, -y);
    return [x * r * 1.18, y * r * ys, z * r * 1.1];
  },
  wide: (x, y, z) => {
    const p = 2 + 1.2 * smooth(0, 0.5, -y);
    const r = sup(x, y, z, p);
    return [x * r * 1.3, y * r * 0.82, z * r * 1.02];
  },
  tall: (x, y, z) => { const r = sup(x, y, z, 2.4); return [x * r * 0.82, y * r * 1.32, z * r * 0.82]; },
  drop: (x, y, z) => {
    const t = Math.max(0, y);
    const s = 1 - 0.82 * Math.pow(t, 1.5);
    return [x * s, y * 1.1 + 0.25 * t ** 3, z * s];
  },
  flame: (x, y, z) => {
    const t = Math.max(0, y);
    const s = 1 - 0.85 * Math.pow(t, 1.3);
    const tw = 0.18 * t * t;
    return [x * s + tw, y * 1.2 + 0.35 * t ** 3, z * s];
  },
  ghost: (x, y, z) => {
    const p = 2 + 1.8 * smooth(0, 0.6, -y);
    const r = sup(x, y, z, p);
    const hem = smooth(-0.55, -0.95, y);
    const w = 0.09 * (0.5 + 0.5 * Math.cos(6 * Math.atan2(z, x))) * hem * smooth(0.15, 0.55, Math.hypot(x, z));
    return [x * r * 0.95, y * r * 1.25 - w, z * r * 0.9];
  },
  cloud: (x, y, z) => {
    const a = Math.atan2(y, x);
    const b = 0.5 + 0.5 * Math.cos(7 * a + 0.4);
    const k = 1 + 0.11 * b * rim(x, y) * smooth(-0.55, 0.05, y);
    return [x * k * 1.32, y * k * 0.86, z * k * 0.9];
  },
  puff: (x, y, z) => {
    // Lumpy cauliflower cloud, bumps all over.
    const bumps = [[0, 1, 0], [0.7, 0.6, 0.3], [-0.7, 0.6, 0.3], [0.8, -0.1, 0.5], [-0.8, -0.1, 0.5], [0, 0.5, 0.85], [0.45, 0.4, -0.7], [-0.45, 0.4, -0.7], [0, -0.2, -0.95]];
    let k = 1;
    for (const [bx, by, bz] of bumps) {
      const l = Math.hypot(bx, by, bz);
      const d = (x * bx + y * by + z * bz) / l;
      k += 0.075 * Math.pow(Math.max(0, d), 9);
    }
    return [x * k * 1.12, y * k * 0.95, z * k];
  },
  star: planar((a) => 0.8 + 0.55 * Math.pow(0.5 + 0.5 * Math.cos(5 * (a - Math.PI / 2)), 2.2), { dz: 0.62, sx: 1.05, sy: 1.05 }),
  sparkle: planar((a) => 0.55 + 0.75 * Math.pow(0.5 + 0.5 * Math.cos(4 * (a - Math.PI / 2)), 3.2), { dz: 0.6, sx: 1.1, sy: 1.15 }),
  burst: planar((a) => 0.82 + 0.32 * Math.pow(0.5 + 0.5 * Math.cos(10 * a + Math.PI / 2), 1.6), { dz: 0.66, sx: 1.08, sy: 1.08 }),
  flower: planar((a) => 0.86 + 0.2 * Math.pow(0.5 + 0.5 * Math.cos(6 * a + Math.PI / 2), 0.7), { dz: 0.7, sx: 1.08, sy: 1.08 }),
  blossom: planar((a) => 0.82 + 0.3 * Math.pow(0.5 + 0.5 * Math.cos(5 * (a - Math.PI / 2)), 0.6), { dz: 0.68, sx: 1.08, sy: 1.08 }),
  tri: planar((a) => 0.92 + 0.17 * Math.cos(3 * (a - Math.PI / 2)), { dz: 0.78, sx: 1.06 }),
  hex: planar((a) => { const s = TAU / 6; const m = (((a % s) + s) % s) - s / 2; return (Math.cos(s / 2) / Math.cos(m)) * 0.6 + 0.4 * 0.95; }, { dz: 0.75, sx: 1.05, sy: 1.05 }),
  gem: (x, y, z) => {
    // Faceted-soft diamond: wide top, pointed bottom.
    const top = y > 0;
    const p = top ? 5 : 1.4;
    const r = sup(x, y * (top ? 1.6 : 1), z, p);
    return [x * r, y * r * (top ? 0.7 : 1.25), z * r * 0.85];
  },
  heart: (x, y, z) => {
    // Front silhouette is a heart (tip down); depth is rounded.
    const rho = Math.hypot(x, y);
    const k = 1 + (heartRadius(Math.atan2(y, x)) * 1.25 - 1) * rim(x, y);
    return [x * k * 1.1, y * k * 1.05, z * 0.72];
  },
  blob: null, // noise-driven, handled in body()
  loaf: (x, y, z) => {
    // Cat-loaf: long, low, flat bottom.
    const p = 2 + 1.8 * smooth(0, 0.4, -y);
    const r = sup(x, y, z, p);
    return [x * r * 1.4, y * r * 0.72, z * r * 1.0];
  },
  dome: (x, y, z) => {
    const p = 2 + 3 * smooth(0, 0.35, -y);
    const r = sup(x, y, z, p);
    return [x * r * 1.15, (y > 0 ? y * 1.05 : y * 0.35) * r, z * r * 1.1];
  },
  bell: (x, y, z) => {
    const s = 0.72 + 0.4 * smooth(0.3, -0.9, y);
    const p = 2 + 2 * smooth(0, 0.5, -y);
    const r = sup(x, y, z, p);
    return [x * r * s * 1.1, y * r * 1.15, z * r * s * 1.1];
  },
  mushroom: (x, y, z) => {
    // Wide cap on top, short chubby stem below.
    const cap = smooth(-0.15, 0.2, y);
    const s = 0.62 + 0.6 * cap;
    const r = sup(x, y, z, 2 + 1.5 * smooth(0, 0.6, -y));
    return [x * r * s, (y > 0 ? y * 0.85 : y * 1.05) * r, z * r * s];
  },
  peanut: (x, y, z) => {
    const waist = 1 - 0.22 * Math.exp(-((y * 2.2) ** 2));
    return [x * waist * 0.9, y * 1.3, z * waist * 0.9];
  },
  moon: (x, y, z) => {
    // Chubby crescent, opening to the right.
    const a = Math.atan2(y, x);
    const rho = Math.hypot(x, y);
    const bite = Math.pow(Math.max(0, Math.cos(a)), 4) * 0.55;
    const k = 1 - bite * rim(x, y);
    return [x * k * 1.05, y * 1.1, z * 0.75];
  },
};

// Precomputed polar radius of a heart outline (tip down), normalised to ~1.
const HEART = (() => {
  const N = 720, pts = [];
  for (let i = 0; i < N; i++) {
    const t = (i / N) * Math.PI * 2;
    const hx = 16 * Math.sin(t) ** 3;
    const hy = 13 * Math.cos(t) - 5 * Math.cos(2 * t) - 2 * Math.cos(3 * t) - Math.cos(4 * t);
    pts.push([hx / 16, (hy + 2.5) / 15]);
  }
  const bins = new Float32Array(360).fill(0);
  for (const [px, py] of pts) {
    const a = Math.atan2(py, px);
    const b = Math.floor(((a + Math.PI) / (Math.PI * 2)) * 360) % 360;
    bins[b] = Math.max(bins[b], Math.hypot(px, py));
  }
  for (let pass = 0; pass < 3; pass++) {
    for (let i = 0; i < 360; i++) if (!bins[i]) bins[i] = bins[(i + 359) % 360] || bins[(i + 1) % 360];
  }
  // Light blur so the cleft and tip stay soft (clay-like).
  const out = new Float32Array(360);
  for (let i = 0; i < 360; i++) {
    let s = 0;
    for (let j = -6; j <= 6; j++) s += bins[(i + j + 360) % 360];
    out[i] = s / 13;
  }
  return out;
})();
function heartRadius(a) {
  const f = ((a + Math.PI) / (Math.PI * 2)) * 360;
  const i = Math.floor(f) % 360, j = (i + 1) % 360, t = f - Math.floor(f);
  return HEART[i] * (1 - t) + HEART[j] * t;
}

export const SHAPE_NAMES = Object.keys(SHAPES);
