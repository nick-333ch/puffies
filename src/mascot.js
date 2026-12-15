// Puffies: procedural 3D mascots for three.js.
// createMascot(spec, { style, colors }) returns a THREE.Group you can add to any scene.

import * as THREE from 'three';
import { SHAPES, smooth } from './shapes.js';
import { outline } from './outlines.js';
import { fbm, rng, strHash } from './noise.js';
import { applyMood } from './moods.js';

import { STYLES, DEFAULT_COLORS } from './styles.js';
export { STYLES, DEFAULT_COLORS };

const UP = new THREE.Vector3(0, 1, 0);
const ZF = new THREE.Vector3(0, 0, 1);

/* ------------------------------------------------------------------ textures */

let TEX = null;
function textures() {
  if (TEX) return TEX;
  const canvasTex = (size, draw, { repeat = 1, nearest = false, color = false } = {}) => {
    const c = document.createElement('canvas');
    c.width = c.height = size;
    const g = c.getContext('2d');
    draw(g, size);
    const t = new THREE.CanvasTexture(c);
    t.wrapS = t.wrapT = THREE.RepeatWrapping;
    t.repeat.set(repeat, repeat);
    if (nearest) { t.magFilter = THREE.NearestFilter; t.minFilter = THREE.NearestFilter; t.generateMipmaps = false; }
    if (color) t.colorSpace = THREE.SRGBColorSpace;
    return t;
  };
  const r = rng(7);
  // Clay: soft blotches plus fine pits and a few thumb smears.
  const clay = canvasTex(512, (g, s) => {
    g.fillStyle = '#808080'; g.fillRect(0, 0, s, s);
    for (let i = 0; i < 900; i++) {
      const x = r() * s, y = r() * s, rad = 6 + r() * 26, v = 110 + r() * 40;
      const gr = g.createRadialGradient(x, y, 0, x, y, rad);
      gr.addColorStop(0, `rgba(${v},${v},${v},0.18)`); gr.addColorStop(1, 'rgba(128,128,128,0)');
      g.fillStyle = gr; g.fillRect(x - rad, y - rad, rad * 2, rad * 2);
    }
    for (let i = 0; i < 40; i++) {
      const x = r() * s, y = r() * s, rad = 14 + r() * 20;
      g.strokeStyle = 'rgba(90,90,90,0.12)'; g.lineWidth = 1.2;
      for (let k = 0; k < 6; k++) { g.beginPath(); g.arc(x, y, rad - k * 2.6, r() * 3, r() * 3 + 2.2); g.stroke(); }
    }
    for (let i = 0; i < 5000; i++) {
      const v = r() < 0.5 ? 70 : 170;
      g.fillStyle = `rgba(${v},${v},${v},0.25)`;
      g.fillRect(r() * s, r() * s, 1.2, 1.2);
    }
  }, { repeat: 2 });
  // Fur: one random value per strand (hard-edged pixels read as individual hairs), sampled per shell with an increasing alphaTest.
  const fur = canvasTex(256, (g, s) => {
    const img = g.createImageData(s, s);
    for (let i = 0; i < s * s; i++) {
      const v = Math.pow(r(), 0.8) * 255;
      img.data[i * 4] = img.data[i * 4 + 1] = img.data[i * 4 + 2] = v; img.data[i * 4 + 3] = 255;
    }
    g.putImageData(img, 0, 0);
  }, { nearest: true });
  fur.repeat.set(9, 5);
  // Soft contact shadow.
  const shadow = canvasTex(256, (g, s) => {
    const gr = g.createRadialGradient(s / 2, s / 2, 0, s / 2, s / 2, s / 2);
    gr.addColorStop(0, 'rgba(0,0,0,0.42)'); gr.addColorStop(0.45, 'rgba(0,0,0,0.18)'); gr.addColorStop(1, 'rgba(0,0,0,0)');
    g.fillStyle = gr; g.fillRect(0, 0, s, s);
  });
  shadow.wrapS = shadow.wrapT = THREE.ClampToEdgeWrapping;
  TEX = { clay, fur, shadow };
  return TEX;
}

/* ----------------------------------------------------------------- materials */

function shellCompile(shader) {
  shader.uniforms.uShell = { value: this.userData.shell };
  shader.uniforms.uDroop = { value: this.userData.droop };
  shader.vertexShader = 'uniform float uShell;\nuniform float uDroop;\n' + shader.vertexShader.replace(
    '#include <begin_vertex>',
    '#include <begin_vertex>\ntransformed += objectNormal * uShell;\ntransformed.y -= uShell * uShell * uDroop;',
  );
}

const KITS = {};
/** Materials are shared per style; colour lives in vertex colours, so recolouring never touches materials. */
export function kit(style) {
  if (KITS[style]) return KITS[style];
  const T = textures();
  const vc = { vertexColors: true };
  let surf, shells = [], furLen = 0;
  switch (style) {
    case 'minimal':
      // Completely flat: one solid color with no shading, highlights or reflections (the OpenSES look).
      surf = new THREE.MeshBasicMaterial({ ...vc, toneMapped: false });
      break;
    case 'clay':
      surf = new THREE.MeshStandardMaterial({ ...vc, roughness: 0.86, bumpMap: T.clay, bumpScale: 2.2 });
      break;
    case 'fur': {
      // Real fur: long strands with dark roots and light tips that droop a little under gravity.
      surf = new THREE.MeshStandardMaterial({ ...vc, roughness: 1 });
      surf.color.setScalar(0.5);
      furLen = 0.11;
      const N = 18;
      for (let i = 0; i < N; i++) {
        const f = (i + 1) / N;
        const m = new THREE.MeshStandardMaterial({ ...vc, roughness: 1, alphaMap: T.fur, alphaTest: 0.04 + f * 0.9 });
        m.color.setScalar(0.52 + 0.58 * Math.pow(f, 0.8));
        m.userData = { shell: furLen * f, droop: 3.2 };
        m.onBeforeCompile = shellCompile;
        m.customProgramCacheKey = () => 'shell';
        shells.push(m);
      }
      break;
    }
    default:
      return kit('minimal');
  }
  const k = {
    style,
    surf,
    shells,
    furLen,
    // Eyes and mouth: glossy beads on clay and fur, flat unlit color on Minimal.
    gloss: style === 'minimal' ? new THREE.MeshBasicMaterial({ ...vc, toneMapped: false }) : new THREE.MeshPhysicalMaterial({ ...vc, roughness: 0.12, clearcoat: 1, clearcoatRoughness: 0.03 }),
    matte: style === 'minimal' ? new THREE.MeshBasicMaterial({ ...vc, toneMapped: false }) : new THREE.MeshStandardMaterial({ ...vc, roughness: 0.7 }),
    shine: new THREE.MeshBasicMaterial({ ...vc }),
    blush: new THREE.MeshStandardMaterial({ ...vc, roughness: 0.9, transparent: true, opacity: 0.6, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2 }),
    gold: new THREE.MeshStandardMaterial({ ...vc, roughness: 0.28, metalness: 0.85 }),
    glass: new THREE.MeshPhysicalMaterial({ ...vc, roughness: 0.1, transparent: true, opacity: 0.45, clearcoat: 1 }),
    shadow: new THREE.MeshBasicMaterial({ map: T.shadow, transparent: true, depthWrite: false, toneMapped: false }),
  };
  KITS[style] = k;
  return k;
}

/* ------------------------------------------------------------------ geometry */

const col = new THREE.Color();
function paint(geo, color) {
  col.set(color);
  const n = geo.attributes.position.count;
  const a = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) { a[i * 3] = col.r; a[i * 3 + 1] = col.g; a[i * 3 + 2] = col.b; }
  geo.setAttribute('color', new THREE.BufferAttribute(a, 3));
  return geo;
}
const ell = (rx, ry, rz, seg = 28) => new THREE.SphereGeometry(1, seg, Math.round(seg * 0.7)).scale(rx, ry, rz);
const halfEll = (rx, ry, rz) => new THREE.SphereGeometry(1, 28, 14, 0, Math.PI * 2, Math.PI / 2, Math.PI / 2).scale(rx, ry, rz);
/** Rounded cone along +Y. p=1 is a cone, p=2 a dome. */
function cone(r, h, p = 1.3, seg = 24) {
  const pts = [];
  const N = 18;
  pts.push(new THREE.Vector2(0.0001, -h * 0.12));
  pts.push(new THREE.Vector2(r * 0.9, -h * 0.1));
  for (let i = 0; i <= N; i++) {
    const t = i / N;
    pts.push(new THREE.Vector2(Math.max(0.0001, r * Math.pow(1 - Math.pow(t, p), 1 / p)), t * h));
  }
  return new THREE.LatheGeometry(pts, seg);
}
function arc(R, tube, span, up) {
  const g = new THREE.TorusGeometry(R, tube, 10, 28, span);
  g.rotateZ(up ? Math.PI / 2 - span / 2 : -Math.PI / 2 - span / 2);
  return g;
}
const capsule = (r, len) => new THREE.CapsuleGeometry(r, len, 8, 16);

/* ---------------------------------------------------------------------- body */

function bodyFn(spec, style) {
  const b = spec.body || {};
  const shape = b.shape || 'round';
  const { w = 1, h = 1, d = 1 } = b;
  // Designed outlines (outlines.js) keep their exact silhouette, so no flattened bottom by default.
  const flat = b.flat ?? (b.outline ? 0 : 0.35);
  const seed = strHash(spec.id || 'x') % 997;
  const base = (b.outline ? outline(shape)?.fn : SHAPES[shape]) || null;
  const lump = style === 'clay' ? 0.014 : 0;
  const blob = (x, y, z) => { const k = 1 + 0.16 * fbm(x * 1.3 + seed, y * 1.3, z * 1.3, seed, 2); return [x * k * 1.05, y * k, z * k]; };
  const f0 = base || blob;
  const f = b.flip ? (x, y, z) => { const p = f0(x, -y, z); p[1] = -p[1]; return p; } : f0;
  const minY = Math.abs(f(0, -1, 0)[1]) || 1;
  return (x, y, z) => {
    const p = f(x, y, z);
    if (flat > 0 && p[1] < 0) {
      const t = -p[1] / minY;
      const e = t > 0.5 ? ((t - 0.5) * (t - 0.5)) / 0.5 : 0;
      p[1] = -(t - flat * e) * minY;
    }
    let k = 1;
    if (lump) k += lump * fbm(x * 2.4 + seed, y * 2.4, z * 2.4, seed, 2);
    return [p[0] * w * k, p[1] * h * k, p[2] * d * k];
  };
}

const _t1 = new THREE.Vector3(), _t2 = new THREE.Vector3(), _a = new THREE.Vector3(), _b = new THREE.Vector3(), _c = new THREE.Vector3(), _dd = new THREE.Vector3();
function evalAt(F, v, out) { const p = F(v.x, v.y, v.z); return out.set(p[0], p[1], p[2]); }
function normalAt(F, d, out) {
  const e = 0.003;
  _t1.crossVectors(d, Math.abs(d.y) > 0.95 ? ZF : UP).normalize();
  _t2.crossVectors(d, _t1).normalize();
  evalAt(F, _dd.copy(d).addScaledVector(_t1, e).normalize(), _a);
  evalAt(F, _dd.copy(d).addScaledVector(_t1, -e).normalize(), _b);
  _a.sub(_b);
  evalAt(F, _dd.copy(d).addScaledVector(_t2, e).normalize(), _b);
  evalAt(F, _dd.copy(d).addScaledVector(_t2, -e).normalize(), _c);
  _b.sub(_c);
  out.crossVectors(_a, _b).normalize();
  evalAt(F, d, _c);
  if (out.dot(_c) < 0) out.negate();
  return out;
}

/** Colour patterns painted on the body. Each returns [colourKey, weight]. */
function patternFns(spec) {
  const r = rng(strHash(spec.id || 'p') + 11);
  const spots = Array.from({ length: spec.spotCount || 11 }, () => {
    const v = new THREE.Vector3(r() * 2 - 1, r() * 2 - 1, r() * 2 - 1).normalize();
    return { v, rad: 0.16 + r() * 0.14 };
  });
  const face = (d) => { const u = d.x / 0.5, v = (d.y - 0.02) / 0.42; return d.z > 0 ? smooth(1.1, 0.8, u * u + v * v) * smooth(0.2, 0.5, d.z) : 0; };
  return {
    belly: (d) => ['belly', d.z <= 0 ? 0 : smooth(1, 0.82, (d.x / 0.52) ** 2 + ((d.y + 0.38) / 0.55) ** 2) * smooth(0, 0.3, d.z)],
    mask: (d) => ['belly', d.z <= 0 ? 0 : smooth(1, 0.85, (d.x / 0.62) ** 2 + ((d.y + 0.12) / 0.46) ** 2) * smooth(0.1, 0.4, d.z)],
    muzzle: (d) => ['accent', d.z <= 0 ? 0 : smooth(1, 0.8, (d.x / 0.32) ** 2 + ((d.y + 0.14) / 0.22) ** 2) * smooth(0.3, 0.6, d.z)],
    twotone: (d) => ['accent', smooth(0.04, 0.12, d.y + 0.045 * Math.sin(Math.atan2(d.z, d.x) * 9) + (spec.capOffset || 0))],
    cap: (d) => ['accent', smooth(0.34, 0.42, d.y + 0.07 * Math.sin(Math.atan2(d.z, d.x) * 7) - (d.z > 0.4 ? 0.08 : 0))],
    bottom: (d) => ['accent', smooth(-0.3, -0.4, d.y)],
    gradient: (d) => ['accent', smooth(-0.9, 0.9, d.y)],
    stripes: (d) => ['accent', smooth(0.35, 0.6, Math.sin(d.y * 16 + 1.6 * Math.sin(Math.atan2(d.x, d.z) * 3))) * (1 - face(d))],
    bands: (d) => ['accent', smooth(0.2, 0.35, Math.sin(d.y * 9.5 + 0.5))],
    spots: (d) => ['accent', spots.reduce((m, s) => Math.max(m, smooth(s.rad, s.rad * 0.75, d.distanceTo(s.v))), 0) * (1 - face(d))],
    topspots: (d) => ['belly', d.y < 0.12 ? 0 : spots.reduce((m, s) => Math.max(m, smooth(s.rad * 0.8, s.rad * 0.6, d.distanceTo(s.v))), 0)],
    ribbon: (d) => ['accent', Math.max(smooth(0.15, 0.11, Math.abs(d.x)) * (d.z < 0.55 ? 1 : 0), smooth(0.15, 0.11, Math.abs(d.z)))],
    band: (d) => ['accent', d.z > 0 ? smooth(-0.15, -0.25, d.y) * smooth(0.5, 0.42, Math.abs(d.x)) : 0],
    belt: (d) => ['accent', smooth(0.13, 0.09, Math.abs(d.y + 0.18))],
    face: (d) => ['belly', face(d)],
    sides: (d) => ['accent', smooth(0.45, 0.65, Math.abs(d.x)) * (1 - face(d))],
    back: (d) => ['accent', smooth(0.1, -0.3, d.z) * smooth(-0.6, -0.3, d.y)],
  };
}

function buildBody(spec, style, C, F, detail) {
  const seg = detail === 'high' ? 128 : 84;
  const geo = new THREE.SphereGeometry(1, seg, Math.round(seg * 0.72));
  const pos = geo.attributes.position, nrm = geo.attributes.normal;
  const colors = new Float32Array(pos.count * 3);
  const pats = patternFns(spec);
  const use = (spec.pattern ? [].concat(spec.pattern) : []).map((p) => pats[p]).filter(Boolean);
  const d = new THREE.Vector3(), p = new THREE.Vector3(), n = new THREE.Vector3(), c = new THREE.Color();
  for (let i = 0; i < pos.count; i++) {
    d.fromBufferAttribute(pos, i).normalize();
    evalAt(F, d, p);
    normalAt(F, d, n);
    pos.setXYZ(i, p.x, p.y, p.z);
    nrm.setXYZ(i, n.x, n.y, n.z);
    c.copy(C.body);
    for (const fn of use) {
      const [key, w] = fn(d);
      if (w > 0) c.lerp(C[key], w);
    }
    colors[i * 3] = c.r; colors[i * 3 + 1] = c.g; colors[i * 3 + 2] = c.b;
  }
  geo.setAttribute('color', new THREE.BufferAttribute(colors, 3));
  geo.computeBoundingBox();
  geo.computeBoundingSphere();
  return geo;
}

/* ----------------------------------------------------------------- assembly */

/**
 * @param spec   a catalog entry (see catalog.js) or any object of the same shape
 * @param opts   { style, colors, mood, detail: 'high' | 'low', ground }
 *               mood: neutral | happy | love | surprised | sleepy | sad | angry | wink (see moods.js)
 */
export function createMascot(baseSpec, opts = {}) {
  const spec = applyMood(baseSpec, opts.mood);
  const pose = spec.pose || {};
  const style = opts.style || spec.style || 'minimal';
  const K = kit(style);
  const raw = { ...DEFAULT_COLORS, ...(spec.colors || {}), ...(opts.colors || {}) };
  const C = {};
  for (const k of Object.keys(raw)) C[k] = new THREE.Color(raw[k]);
  C.white = new THREE.Color('#ffffff');
  C.dark = new THREE.Color(raw.eye);
  C.mouth = new THREE.Color(raw.eye).lerp(new THREE.Color('#5a1f2e'), 0.45);
  C.tongue = new THREE.Color('#ff6f8a');
  C.inner = new THREE.Color(raw.cheek).lerp(C.white, 0.35);
  C.gold = new THREE.Color('#f4c247');
  C.leaf = new THREE.Color(spec.leaf || '#67b34a');
  C.stem = new THREE.Color('#7a5436');
  C.orange = new THREE.Color(spec.beakColor || '#ffa63d');
  C.love = new THREE.Color(spec.restEyes === 'bar' ? raw.eye : '#ff3d6e');
  const hex = (k) => (C[k] ? C[k] : new THREE.Color(k));

  const F = bodyFn(spec, style);
  const detail = opts.detail || 'low';
  const root = new THREE.Group();
  root.name = spec.name || 'Mascot';
  const anim = new THREE.Group();
  const holder = new THREE.Group();
  root.add(anim);
  anim.add(holder);
  const furry = [];
  const eyes = [];
  const face = spec.face ?? 1;
  const lift = K.furLen * 0.85;

  const mesh = (geo, mat, colorKey, { fur = false, shadow = true } = {}) => {
    if (colorKey) paint(geo, hex(colorKey));
    const m = new THREE.Mesh(geo, mat);
    m.castShadow = shadow;
    m.receiveShadow = true;
    if (fur) furry.push(m);
    return m;
  };
  const surf = (geo, colorKey, o = {}) => mesh(geo, K.surf, colorKey, { fur: o.fur !== false, ...o });

  const body = mesh(buildBody(spec, style, C, F, detail), K.surf, null, { fur: true });
  holder.add(body);

  const S = (x, y, z) => {
    const d = new THREE.Vector3(x, y, z).normalize();
    const p = evalAt(F, d, new THREE.Vector3());
    const n = normalAt(F, d, new THREE.Vector3());
    return { p, n, d };
  };
  /** Put `obj` on the surface at direction (x,y,z). axis: which local axis points out of the surface. */
  const put = (obj, dir, { out = 0, axis = ZF, upright = 0, roll = 0, tilt = 0, parent = holder } = {}) => {
    const s = S(...dir);
    const n = s.n.clone().lerp(UP, upright).normalize();
    obj.position.copy(s.p).addScaledVector(s.n, out);
    obj.quaternion.setFromUnitVectors(axis, n);
    if (roll) obj.rotateOnAxis(axis, roll);
    if (tilt) obj.rotateX(tilt);
    parent.add(obj);
    return s;
  };
  const faceLift = (extra = 0) => lift + extra;

  /* ---------- eyes */
  // Eyes are placed by direction from the face center, so on a designed outline with a narrow face
  // (small room) the angle is wider, to keep the eyes a similar distance apart.
  const room = spec.body?.outline ? outline(spec.body.shape)?.room : 0;
  const ey = spec.eyeY ?? (room ? Math.min(0.2, 0.07 / room) : 0.14);
  const gap = spec.eyeGap ?? (room ? Math.min(0.3, 0.17 / room) : 0.3);
  const es = (spec.eyeSize ?? 1) * face;
  // Where the eyes look: a small shift of both eyes across the face.
  const [lx, ly] = spec.look || [0, 0];
  const moodK = spec.moodScale || 1;
  const flatEye = (rx, ry) => () => { const g = new THREE.Group(); g.add(mesh(ell(rx, ry, 0.032), K.gloss, 'dark')); return g; };
  const eyeKinds = {
    // Minimal eyes: flat shapes, no highlights (the Sesi look).
    pill: flatEye(0.058, 0.108),
    // Rounded bar, like Sesi: a flat capsule that can tilt (spec.eyeTilt).
    bar: () => { const g = new THREE.Group(); const m = mesh(capsule(0.075, 0.2), K.gloss, 'dark'); m.scale.z = 0.3; m.rotation.z = spec.eyeTilt || 0; g.add(m); return g; },
    round: flatEye(0.072, 0.074),
    tiny: flatEye(0.04, 0.042),
    bean: flatEye(0.082, 0.052),
    tall: flatEye(0.045, 0.13),
    // Pill eyes with a short brow; the brow's tilt is set per side below.
    sadpill: () => { const g = flatEye(0.054, 0.094)(); g.children[0].position.y = -0.015; const b = mesh(capsule(0.017, 0.075), K.gloss, 'dark'); b.position.set(0, 0.135, 0.01); g.add(b); g.userData.brow = b; return g; },
    madpill: () => { const g = flatEye(0.058, 0.1)(); const b = mesh(capsule(0.018, 0.085), K.gloss, 'dark'); b.position.set(0, 0.14, 0.01); g.add(b); g.userData.brow = b; return g; },
    dot: () => { const g = new THREE.Group(); g.add(mesh(ell(0.068, 0.085, 0.04), K.gloss, 'dark')); const h = mesh(ell(0.022, 0.024, 0.012), K.shine, 'white', { shadow: false }); h.position.set(0.022, 0.032, 0.034); g.add(h); return g; },
    oval: () => { const g = new THREE.Group(); g.add(mesh(ell(0.05, 0.1, 0.035), K.gloss, 'dark')); const h = mesh(ell(0.017, 0.022, 0.01), K.shine, 'white', { shadow: false }); h.position.set(0.016, 0.045, 0.03); g.add(h); return g; },
    big: (iris = false) => {
      const g = new THREE.Group();
      g.add(mesh(ell(0.13, 0.14, 0.05), K.gloss, 'white'));
      if (iris) { const ir = mesh(ell(0.095, 0.1, 0.03), K.gloss, 'eye'); ir.position.z = 0.03; g.add(ir); const pu = mesh(ell(0.05, 0.055, 0.02), K.gloss, '#0d0b10'); pu.position.z = 0.048; g.add(pu); }
      else { const pu = mesh(ell(0.085, 0.095, 0.035), K.gloss, 'dark'); pu.position.set(0, -0.005, 0.03); g.add(pu); }
      const h1 = mesh(ell(0.03, 0.032, 0.012), K.shine, 'white', { shadow: false }); h1.position.set(0.032, 0.04, 0.064); g.add(h1);
      const h2 = mesh(ell(0.014, 0.014, 0.008), K.shine, 'white', { shadow: false }); h2.position.set(-0.03, -0.035, 0.062); g.add(h2);
      return g;
    },
    happy: () => { const g = new THREE.Group(); g.add(mesh(arc(0.06, 0.017, Math.PI * 0.85, true), K.gloss, 'dark')); g.children[0].position.y = -0.03; return g; },
    sleepy: () => { const g = new THREE.Group(); g.add(mesh(arc(0.058, 0.016, Math.PI * 0.8, false), K.gloss, 'dark')); g.children[0].position.y = 0.03; return g; },
    line: () => { const g = new THREE.Group(); const m = mesh(capsule(0.017, 0.08), K.gloss, 'dark'); m.rotation.z = Math.PI / 2; g.add(m); return g; },
    angry: () => { const g = eyeKinds.dot(); const b = mesh(capsule(0.016, 0.09), K.gloss, 'dark'); b.rotation.z = Math.PI / 2; b.position.set(0, 0.12, 0.01); g.add(b); g.userData.brow = b; return g; },
    star: () => { const g = new THREE.Group(); const sh = new THREE.Shape(); for (let i = 0; i < 10; i++) { const a = (i / 10) * Math.PI * 2 + Math.PI / 2; const r = i % 2 ? 0.035 : 0.085; i ? sh.lineTo(Math.cos(a) * r, Math.sin(a) * r) : sh.moveTo(Math.cos(a) * r, Math.sin(a) * r); } const geo = new THREE.ExtrudeGeometry(sh, { depth: 0.02, bevelEnabled: true, bevelThickness: 0.015, bevelSize: 0.012, bevelSegments: 3 }); g.add(mesh(geo, K.gloss, 'eye')); return g; },
    heart: () => { const g = new THREE.Group(); const sh = new THREE.Shape(); const s = 0.0062; sh.moveTo(0, -7 * s); sh.bezierCurveTo(-12 * s, 0, -8 * s, 10 * s, 0, 4 * s); sh.bezierCurveTo(8 * s, 10 * s, 12 * s, 0, 0, -7 * s); const geo = new THREE.ExtrudeGeometry(sh, { depth: 0.02, bevelEnabled: true, bevelThickness: 0.015, bevelSize: 0.012, bevelSegments: 3 }); geo.center(); g.add(mesh(geo, K.gloss, 'love')); return g; },
    x: () => { const g = new THREE.Group(); for (const r of [0.78, -0.78]) { const m = mesh(capsule(0.015, 0.09), K.gloss, 'dark'); m.rotation.z = r; g.add(m); } return g; },
    spiral: () => { const g = new THREE.Group(); const pts = []; for (let i = 0; i < 60; i++) { const t = i / 59, a = t * Math.PI * 4.5, r = 0.012 + t * 0.07; pts.push(new THREE.Vector3(Math.cos(a) * r, Math.sin(a) * r, 0)); } g.add(mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 80, 0.011, 8), K.gloss, 'dark')); return g; },
  };
  const placeEye = (g, x, y, z = 1, scale = es) => {
    g.scale.setScalar(scale);
    const wrap = new THREE.Group();
    wrap.add(g);
    put(wrap, [x, y, z], { out: faceLift(0.012) });
    eyes.push(g);
    return wrap;
  };
  const ek = spec.eyes || 'dot';
  if (ek === 'cyclops') placeEye(eyeKinds.big(true), 0, ey + 0.04, 1, es * 1.55);
  else if (ek === 'frog') {
    for (const sx of [-1, 1]) {
      const sock = surf(ell(0.21, 0.2, 0.19), 'body');
      put(sock, [sx * 0.42, 0.78, 0.42], { out: -0.05 });
      const e = eyeKinds.big(false);
      e.scale.setScalar(es * 1.05);
      e.position.copy(sock.position).add(new THREE.Vector3(0, 0.03, 0.15 + lift));
      holder.add(e);
      eyes.push(e);
    }
  } else if (ek === 'winkpill') {
    if (spec.restEyes === 'bar') placeEye(eyeKinds.bar(), -gap + lx, ey + ly, 1, es / moodK);
    else placeEye(eyeKinds.pill(), -gap + lx, ey + ly);
    placeEye(eyeKinds.happy(), gap + lx, ey + ly);
  } else if (ek === 'wink') {
    placeEye(eyeKinds.dot(), -gap, ey);
    placeEye(eyeKinds.happy(), gap, ey);
  } else if (ek === 'mixed') {
    placeEye(eyeKinds.big(true), -gap, ey, 1, es * 1.05);
    placeEye(eyeKinds.dot(), gap, ey, 1, es * 0.9);
  } else if (ek !== 'none') {
    const make = ek === 'sparkle' ? () => eyeKinds.big(true) : eyeKinds[ek] || eyeKinds.dot;
    for (const sx of [-1, 1]) {
      const e = placeEye(make(), sx * gap + lx, ey + ly);
      if (ek === 'angry') e.children[0].userData.brow.rotation.z = Math.PI / 2 + sx * 0.35;
      if (ek === 'madpill') e.children[0].userData.brow.rotation.z = Math.PI / 2 + sx * 0.45;
      if (ek === 'sadpill') e.children[0].userData.brow.rotation.z = Math.PI / 2 - sx * 0.4;
    }
  }

  /* ---------- mouth */
  const my = spec.mouthY ?? -0.1;
  const mouthAt = (g, x = 0, y = my) => { g.scale.setScalar(face * Math.sqrt(moodK)); put(g, [x, y, 1], { out: faceLift(0.008) }); return g; };
  const smile = (R = 0.065) => mesh(arc(R, 0.016, Math.PI * 0.75, false), K.gloss, 'mouth');
  const mk = spec.mouth || 'smile';
  const mouths = {
    smile: () => { const g = new THREE.Group(); g.add(smile()); return g; },
    frown: () => { const g = new THREE.Group(); g.add(mesh(arc(0.05, 0.016, Math.PI * 0.7, true), K.gloss, 'mouth')); return g; },
    bigsmile: () => { const g = new THREE.Group(); g.add(smile(0.1)); return g; },
    cat: () => { const g = new THREE.Group(); for (const sx of [-1, 1]) { const a = mesh(arc(0.034, 0.014, Math.PI * 0.85, false), K.gloss, 'mouth'); a.position.x = sx * 0.034; g.add(a); } return g; },
    o: () => { const g = new THREE.Group(); g.add(mesh(new THREE.TorusGeometry(0.032, 0.013, 10, 28), K.gloss, 'mouth')); const in_ = mesh(ell(0.03, 0.03, 0.01), K.matte, 'mouth'); g.add(in_); return g; },
    flat: () => { const g = new THREE.Group(); const m = mesh(capsule(0.014, 0.06), K.gloss, 'mouth'); m.rotation.z = Math.PI / 2; g.add(m); return g; },
    wavy: () => { const g = new THREE.Group(); const pts = []; for (let i = 0; i <= 30; i++) { const t = i / 30; pts.push(new THREE.Vector3((t - 0.5) * 0.16, Math.sin(t * Math.PI * 3) * 0.014, 0)); } g.add(mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 40, 0.013, 8), K.gloss, 'mouth')); return g; },
    grin: (teeth = false) => {
      const g = new THREE.Group();
      g.add(mesh(halfEll(0.1, 0.085, 0.03), K.matte, 'mouth'));
      const t = mesh(ell(0.055, 0.032, 0.02), K.matte, 'tongue'); t.position.set(0, -0.052, 0.014); g.add(t);
      if (teeth) { const tt = mesh(new THREE.BoxGeometry(0.12, 0.028, 0.02), K.gloss, 'white'); tt.position.set(0, -0.012, 0.016); g.add(tt); }
      return g;
    },
    tongue: () => { const g = mouths.smile(); const t = mesh(ell(0.032, 0.042, 0.016), K.gloss, 'tongue'); t.position.set(0.018, -0.07, 0.006); t.rotation.z = 0.2; g.add(t); return g; },
    fang: () => { const g = mouths.smile(); for (const sx of [-1, 1]) { const f = mesh(cone(0.014, 0.03, 1.2, 10), K.gloss, 'white'); f.rotation.z = Math.PI; f.position.set(sx * 0.035, -0.045, 0.006); g.add(f); } return g; },
    buck: () => { const g = mouths.cat(); for (const sx of [-1, 1]) { const t = mesh(new THREE.BoxGeometry(0.026, 0.036, 0.014), K.gloss, 'white'); t.position.set(sx * 0.015, -0.045, 0); g.add(t); } return g; },
    teeth: () => mouths.grin(true),
    beak: () => { const g = new THREE.Group(); const b = mesh(cone(0.075, 0.13, 1.25), K.surf, 'orange'); b.scale.set(1, 1, 0.65); b.rotation.x = Math.PI / 2; g.add(b); return g; },
    duckbill: () => { const g = new THREE.Group(); const b = mesh(ell(0.13, 0.05, 0.11), K.surf, 'orange'); b.position.z = 0.05; g.add(b); return g; },
    snout: () => {
      const g = new THREE.Group();
      const s = mesh(new THREE.CylinderGeometry(0.1, 0.11, 0.07, 32), K.surf, spec.snoutColor || 'accent'); s.rotation.x = Math.PI / 2; s.position.z = 0.02; s.scale.set(1, 1, 0.75); g.add(s);
      for (const sx of [-1, 1]) { const h = mesh(ell(0.018, 0.026, 0.01), K.matte, 'mouth'); h.position.set(sx * 0.035, 0, 0.058); g.add(h); }
      return g;
    },
    none: () => null,
  };
  const mouthObj = (mouths[mk] || mouths.smile)();
  if (mouthObj) mouthAt(mouthObj);

  /* ---------- ears and head toppers */
  const earColor = spec.earColor || 'body';
  const innerColor = spec.innerColor || 'inner';
  const ears = spec.ears || 'none';
  const pair = (fn) => { for (const sx of [-1, 1]) fn(sx); };
  const earKinds = {
    cat: (big = 1) => pair((sx) => {
      const g = new THREE.Group();
      g.add(surf(cone(0.2 * big, 0.34 * big, 1.25).scale(1, 1, 0.55), earColor));
      const inn = mesh(cone(0.12 * big, 0.24 * big, 1.25).scale(1, 1, 0.3), K.surf, innerColor); inn.position.set(0, 0.04 * big, 0.06 + lift * 0.4); g.add(inn);
      put(g, [sx * 0.55, 0.85, 0.1], { axis: UP, upright: 0.35, out: -0.04, roll: 0 });
      g.rotateZ(-sx * 0.12);
    }),
    fox: () => earKinds.cat(1.35),
    bear: () => pair((sx) => {
      const g = new THREE.Group();
      g.add(surf(ell(0.19, 0.18, 0.11), earColor));
      const inn = mesh(ell(0.1, 0.095, 0.04), K.surf, innerColor); inn.position.z = 0.07 + lift * 0.6; g.add(inn);
      put(g, [sx * 0.62, 0.8, 0.05], { out: 0.06 - 0.02, upright: 0.4 });
      g.quaternion.setFromUnitVectors(ZF, new THREE.Vector3(sx * 0.1, 0.15, 1).normalize());
    }),
    mouse: () => pair((sx) => {
      const g = new THREE.Group();
      g.add(surf(ell(0.3, 0.29, 0.08), earColor));
      const inn = mesh(ell(0.19, 0.18, 0.03), K.surf, innerColor); inn.position.z = 0.055 + lift * 0.5; g.add(inn);
      put(g, [sx * 0.72, 0.72, -0.05], { out: 0.12 });
      g.quaternion.setFromUnitVectors(ZF, new THREE.Vector3(sx * 0.15, 0.1, 1).normalize());
    }),
    koala: () => pair((sx) => {
      const g = new THREE.Group();
      g.add(surf(ell(0.3, 0.27, 0.13), earColor));
      const inn = mesh(ell(0.17, 0.15, 0.06), K.surf, 'belly'); inn.position.z = 0.08 + lift * 0.6; g.add(inn);
      put(g, [sx * 0.92, 0.5, 0], { out: 0.06 });
      g.quaternion.setFromUnitVectors(ZF, new THREE.Vector3(sx * 0.35, 0.05, 1).normalize());
    }),
    bunny: () => pair((sx) => {
      const g = new THREE.Group();
      const e = surf(capsule(0.1, 0.5).translate(0, 0.33, 0).scale(1, 1, 0.55), earColor); g.add(e);
      const inn = mesh(capsule(0.055, 0.4).translate(0, 0.33, 0).scale(1, 1, 0.3), K.surf, innerColor); inn.position.z = 0.035 + lift * 0.4; g.add(inn);
      put(g, [sx * 0.3, 0.95, 0], { axis: UP, upright: 0.6, out: -0.06 });
      g.rotateZ(-sx * 0.16);
      if (spec.floppyEar && sx === 1) g.rotateZ(-0.9);
    }),
    floppy: () => pair((sx) => {
      const e = surf(ell(0.15, 0.3, 0.07).translate(0, -0.2, 0), earColor);
      put(e, [sx * 0.8, 0.55, 0.05], { out: 0.03 });
      e.quaternion.setFromEuler(new THREE.Euler(0.15, sx * 0.25, sx * 0.3));
    }),
    sheep: () => pair((sx) => {
      const e = surf(ell(0.16, 0.08, 0.06).translate(sx * 0.12, 0, 0), earColor, { fur: false });
      put(e, [sx * 0.85, 0.45, 0.2], { out: 0.02 });
      e.quaternion.setFromEuler(new THREE.Euler(0, 0, -sx * 0.4));
    }),
    antenna: () => pair((sx) => {
      const g = new THREE.Group();
      g.add(mesh(new THREE.CylinderGeometry(0.016, 0.02, 0.36, 10).translate(0, 0.18, 0), K.surf, 'dark'));
      const b = mesh(ell(0.065, 0.065, 0.065), K.gloss, 'accent'); b.position.y = 0.38; g.add(b);
      put(g, [sx * 0.3, 0.95, 0], { axis: UP, upright: 0.5, out: -0.02 });
      g.rotateZ(-sx * 0.3);
    }),
    antenna1: () => {
      const g = new THREE.Group();
      g.add(mesh(new THREE.CylinderGeometry(0.018, 0.022, 0.32, 10).translate(0, 0.16, 0), K.surf, 'dark'));
      const b = mesh(ell(0.075, 0.075, 0.075), K.gloss, 'accent'); b.position.y = 0.35; g.add(b);
      put(g, [0, 1, 0], { axis: UP, out: -0.02 });
    },
    horns: () => pair((sx) => {
      const h = mesh(cone(0.075, 0.24, 1.15), K.surf, spec.hornColor || 'accent');
      put(h, [sx * 0.45, 0.88, 0.1], { axis: UP, upright: 0.3, out: -0.03 });
      h.rotateZ(-sx * 0.35);
    }),
    devil: () => pair((sx) => {
      const pts = []; for (let i = 0; i <= 12; i++) { const t = i / 12; pts.push(new THREE.Vector3(sx * Math.sin(t * 1.2) * 0.1, t * 0.24, 0)); }
      const h = mesh(cone(0.07, 0.24, 1.1), K.surf, spec.hornColor || 'accent');
      put(h, [sx * 0.42, 0.9, 0.1], { axis: UP, upright: 0.2, out: -0.03 });
      h.rotateZ(sx * 0.35);
    }),
    unicorn: () => {
      const h = mesh(cone(0.085, 0.38, 1.05, 32), K.surf, spec.hornColor || 'gold');
      put(h, [0, 0.95, 0.35], { axis: UP, upright: 0.4, out: -0.04 });
      for (let i = 1; i < 4; i++) { const r = mesh(new THREE.TorusGeometry(0.085 * (1 - i / 4.5), 0.012, 8, 20), K.surf, spec.hornColor || 'gold'); r.rotation.x = Math.PI / 2 + 0.15; r.position.y = i * 0.075; h.add(r); }
    },
    sprout: () => {
      const g = new THREE.Group();
      g.add(mesh(new THREE.CylinderGeometry(0.018, 0.024, 0.2, 10).translate(0, 0.1, 0), K.surf, 'leaf'));
      for (const sx of [-1, 1]) { const l = mesh(ell(0.12, 0.05, 0.035).translate(sx * 0.11, 0, 0), K.surf, 'leaf'); l.position.y = 0.2; l.rotation.z = sx * 0.35; g.add(l); }
      put(g, [0, 1, 0], { axis: UP, out: -0.02 });
    },
    leaf: () => {
      const g = new THREE.Group();
      g.add(mesh(new THREE.CylinderGeometry(0.022, 0.03, 0.12, 10).translate(0, 0.06, 0), K.surf, 'stem'));
      const l = mesh(ell(0.15, 0.045, 0.07).translate(0.15, 0, 0), K.surf, 'leaf'); l.position.y = 0.1; l.rotation.z = 0.5; g.add(l);
      put(g, [0, 1, 0], { axis: UP, out: -0.02 });
    },
    tuft: () => {
      const g = new THREE.Group();
      for (const [x, rz, s] of [[-0.06, 0.45, 0.85], [0, 0, 1], [0.06, -0.45, 0.85]]) { const c = surf(cone(0.06, 0.2 * s, 1.4), spec.tuftColor || 'body'); c.position.x = x; c.rotation.z = rz; g.add(c); }
      put(g, [0, 1, 0.1], { axis: UP, out: -0.04 });
    },
    leafcrown: () => {
      const g = new THREE.Group();
      for (let i = 0; i < 6; i++) { const a = (i / 6) * Math.PI * 2; const l = mesh(ell(0.06, 0.16, 0.03).translate(0, 0.12, 0), K.surf, 'leaf'); l.rotation.set(Math.sin(a) * 1.0, 0, Math.cos(a) * 1.0, 'XZY'); g.add(l); }
      put(g, [0, 1, 0], { axis: UP, out: -0.04 });
    },
    gills: () => pair((sx) => {
      for (let i = 0; i < 3; i++) {
        const c = mesh(capsule(0.035, 0.16).translate(0, 0.1, 0), K.surf, 'accent');
        put(c, [sx * 0.9, 0.15 + i * 0.18, 0], { axis: UP, out: -0.02 });
        c.rotateZ(-sx * (0.6 - i * 0.35));
      }
    }),
    fins: () => pair((sx) => {
      const f = surf(cone(0.13, 0.26, 1.3).scale(1, 1, 0.3), 'accent');
      put(f, [sx * 0.95, 0.35, -0.1], { axis: UP, out: -0.02 });
      f.rotateZ(-sx * 0.6);
    }),
    bat: () => earKinds.cat(1.5),
    round: () => pair((sx) => {
      const e = surf(ell(0.13, 0.13, 0.12), earColor);
      put(e, [sx * 0.58, 0.82, 0], { out: 0.02 });
    }),
    none: () => {},
  };
  for (const e of [].concat(ears)) (earKinds[e] || earKinds.none)();

  /* ---------- extras */
  const box = new THREE.Box3().setFromBufferAttribute(body.geometry.attributes.position);
  const bodyW = box.max.x - box.min.x, bodyH = box.max.y - box.min.y;
  const ex = {
    dot: () => { const d = mesh(ell(0.15, 0.15, 0.09), K.surf, 'accent'); put(d, spec.dotAt || [0.66, 0.66, 0.32], { out: -0.03 }); },
    cheeks: () => pair((sx) => { const c = mesh(ell(0.085, 0.055, 0.02), K.blush, 'cheek', { shadow: false }); put(c, [sx * (gap + 0.2), ey - 0.15, 1], { out: faceLift(0.006) }); }),
    nose: () => { const n = mesh(ell(0.045, 0.034, 0.03), K.gloss, spec.noseColor || 'dark'); put(n, [0, (ey + my) / 2 + 0.01, 1], { out: faceLift(0.012) }); },
    bignose: () => { const n = mesh(ell(0.1, 0.075, 0.06), K.gloss, spec.noseColor || 'dark'); put(n, [0, (ey + my) / 2, 1], { out: faceLift(0.025) }); },
    pinknose: () => { const n = mesh(ell(0.04, 0.03, 0.026), K.gloss, 'cheek'); put(n, [0, (ey + my) / 2 + 0.01, 1], { out: faceLift(0.012) }); },
    carrot: () => { const n = mesh(cone(0.05, 0.22, 1.2), K.surf, 'orange'); put(n, [0, (ey + my) / 2, 1], { axis: UP, out: faceLift(-0.01) }); },
    whiskers: () => pair((sx) => {
      for (let i = 0; i < 3; i++) {
        const w = mesh(new THREE.CylinderGeometry(0.006, 0.006, 0.2, 6), K.gloss, 'dark', { shadow: false });
        w.rotation.z = Math.PI / 2 + (i - 1) * 0.2 * sx;
        const g = new THREE.Group(); g.add(w); w.position.x = sx * 0.09;
        put(g, [sx * 0.35, my - 0.02 + (1 - i) * 0.04, 1], { out: faceLift(0.01) });
      }
    }),
    mustache: () => pair((sx) => { const m = mesh(ell(0.08, 0.035, 0.03), K.gloss, 'dark'); m.rotation.z = sx * 0.3; const g = new THREE.Group(); m.position.x = sx * 0.065; g.add(m); put(g, [0, my + 0.05, 1], { out: faceLift(0.02) }); }),
    patches: () => pair((sx) => { const p = mesh(ell(0.12, 0.15, 0.03), K.surf, 'accent'); p.rotation.z = sx * 0.6; put(p, [sx * gap, ey - 0.02, 1], { out: faceLift(-0.004) }); }),
    freckles: () => {
      const r = rng(strHash(spec.id || 'f') + 3);
      const key = spec.freckleColor || 'accent';
      for (let i = 0; i < (spec.freckleCount || 26); i++) {
        const d = [r() * 2 - 1, r() * 1.8 - 0.8, r() * 2 - 1];
        if (d[2] > 0.3 && Math.abs(d[0]) < 0.6 && d[1] > -0.4 && d[1] < 0.5) continue;
        const f = mesh(ell(0.025, 0.035, 0.012), K.gloss, key, { shadow: false });
        put(f, d, { out: lift * 0.5 });
      }
    },
    arms: () => pair((sx) => {
      const a = surf(capsule(0.085, 0.16), spec.armColor || 'body');
      put(a, [sx, -0.15, 0.25], { axis: UP, out: -0.02 });
      a.quaternion.setFromEuler(new THREE.Euler(0.2, 0, sx * 0.9));
      a.position.y -= 0.05;
    }),
    wave: () => pair((sx) => {
      const a = surf(capsule(0.085, 0.16), spec.armColor || 'body');
      put(a, [sx, sx > 0 ? 0.1 : -0.15, 0.25], { axis: UP, out: -0.02 });
      a.quaternion.setFromEuler(new THREE.Euler(0.2, 0, sx > 0 ? -0.6 : -0.9));
    }),
    feet: () => pair((sx) => {
      const f = surf(ell(0.15, 0.08, 0.17), spec.feetColor || 'accent');
      f.position.set(sx * bodyW * 0.22, box.min.y + 0.04, (box.max.z) * 0.35);
      holder.add(f);
    }),
    paws: () => pair((sx) => {
      const f = surf(ell(0.1, 0.08, 0.08), spec.feetColor || 'body');
      put(f, [sx * 0.42, -0.35, 1], { out: -0.03 });
    }),
    tail: () => { const t = surf(ell(0.15, 0.15, 0.15), spec.tailColor || 'belly'); put(t, [0, -0.45, -1], { out: 0.02 }); },
    longtail: () => {
      const pts = []; for (let i = 0; i <= 20; i++) { const t = i / 20; pts.push(new THREE.Vector3(Math.sin(t * 2.4) * 0.35, t * 0.6 - 0.1, -t * 0.35)); }
      const t = surf(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 40, 0.07, 12), spec.tailColor || 'body');
      put(t, [0.25, -0.6, -1], { out: -0.05, axis: ZF });
      t.quaternion.identity();
    },
    foxtail: () => { const t = surf(ell(0.2, 0.42, 0.2).translate(0, 0.3, 0), spec.tailColor || 'body'); put(t, [0.3, -0.6, -1], { out: -0.06, axis: UP }); t.quaternion.setFromEuler(new THREE.Euler(-0.9, 0, -0.5)); const tip = surf(ell(0.15, 0.17, 0.15).translate(0, 0.66, 0), 'belly'); t.add(tip); },
    wings: () => pair((sx) => {
      const w = surf(ell(0.08, 0.26, 0.17).translate(0, -0.12, 0), spec.wingColor || 'accent');
      put(w, [sx, 0, 0], { out: 0 });
      w.quaternion.setFromEuler(new THREE.Euler(0, 0, sx * 0.35));
    }),
    batwings: () => pair((sx) => {
      const sh = new THREE.Shape(); sh.moveTo(0, 0); sh.quadraticCurveTo(0.25, 0.3, 0.5, 0.18); sh.quadraticCurveTo(0.42, 0.06, 0.45, -0.04); sh.quadraticCurveTo(0.33, -0.02, 0.3, -0.12); sh.quadraticCurveTo(0.2, -0.05, 0.15, -0.14); sh.quadraticCurveTo(0.08, -0.04, 0, -0.06);
      const geo = new THREE.ExtrudeGeometry(sh, { depth: 0.03, bevelEnabled: true, bevelThickness: 0.02, bevelSize: 0.02, bevelSegments: 3 });
      if (sx < 0) geo.scale(-1, 1, 1);
      const w = mesh(geo, K.surf, spec.wingColor || 'accent');
      put(w, [sx, 0.15, -0.3], { out: -0.08 });
      w.quaternion.setFromEuler(new THREE.Euler(0, -sx * 0.5, 0));
    }),
    fairywings: () => pair((sx) => {
      for (const [y, s] of [[0.12, 1], [-0.12, 0.7]]) {
        const w = mesh(ell(0.26 * s, 0.14 * s, 0.015).translate(sx * 0.22 * s, 0, 0), K.glass, spec.wingColor || 'white', { shadow: false });
        put(w, [sx * 0.6, y + 0.1, -0.9], { out: 0 });
        w.quaternion.setFromEuler(new THREE.Euler(0, -sx * 0.6, sx * (y > 0 ? 0.35 : -0.35)));
      }
    }),
    spikes: () => {
      for (let i = 0; i < 5; i++) {
        const t = i / 4;
        const s = mesh(cone(0.08, 0.17, 1.2), K.surf, spec.spikeColor || 'accent');
        s.scale.set(1, 1, 0.45);
        put(s, [0, Math.cos(t * 2.2 - 0.1), -Math.sin(t * 2.2 - 0.1)], { axis: UP, out: -0.03 });
      }
    },
    fin: () => { const f = mesh(cone(0.18, 0.3, 1.15).scale(0.45, 1, 1), K.surf, 'body'); put(f, [0, 1, -0.2], { axis: UP, out: -0.05 }); f.rotateX(-0.3); },
    mane: () => {
      for (let i = 0; i < 14; i++) {
        const a = (i / 14) * Math.PI * 2;
        const m = surf(ell(0.2, 0.2, 0.14), spec.maneColor || 'accent');
        put(m, [Math.cos(a) * 0.82, Math.sin(a) * 0.82 + 0.05, 0.4], { out: -0.05 });
      }
    },
    rays: () => {
      for (let i = 0; i < 10; i++) {
        const a = (i / 10) * Math.PI * 2;
        const c = mesh(cone(0.12, 0.26, 1.3).scale(1, 1, 0.55), K.surf, 'accent');
        put(c, [Math.cos(a), Math.sin(a), 0], { axis: UP, out: -0.05 });
      }
    },
    petals: () => {
      for (let i = 0; i < 8; i++) {
        const a = (i / 8) * Math.PI * 2;
        const c = surf(ell(0.22, 0.3, 0.12).translate(0, 0.2, 0), 'accent');
        put(c, [Math.cos(a), Math.sin(a), -0.1], { axis: UP, out: -0.12 });
      }
    },
    tentacles: () => {
      for (let i = 0; i < 6; i++) {
        const a = (i / 6) * Math.PI * 2 + 0.3;
        const pts = []; for (let k = 0; k <= 14; k++) { const t = k / 14; pts.push(new THREE.Vector3(Math.cos(a) * t * 0.35, -t * 0.25 + Math.sin(t * 3 + i) * 0.04, Math.sin(a) * t * 0.35)); }
        const tg = new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 24, 0.07, 12);
        const m = surf(tg, 'body');
        m.position.set(Math.cos(a) * bodyW * 0.3, box.min.y + 0.16, Math.sin(a) * bodyW * 0.3);
        holder.add(m);
      }
    },
    drips: () => {
      const r = rng(strHash(spec.id || 'd'));
      for (let i = 0; i < 7; i++) {
        const a = (i / 7) * Math.PI * 2 + r();
        const dd = surf(capsule(0.07, 0.08 + r() * 0.18), 'accent', { fur: false });
        put(dd, [Math.cos(a), 0.25, Math.sin(a)], { axis: UP, out: -0.04 });
        dd.quaternion.identity();
        dd.position.y -= 0.1;
      }
    },
    hat: () => {
      const g = new THREE.Group();
      g.add(mesh(cone(0.2, 0.46, 1.08, 32), K.surf, spec.hatColor || 'accent'));
      const pom = surf(ell(0.07, 0.07, 0.07), 'white'); pom.position.y = 0.47; g.add(pom);
      put(g, [0.18, 1, 0], { axis: UP, upright: 0.5, out: -0.06 });
      g.rotateZ(-0.2);
    },
    nightcap: () => {
      const pts = []; for (let i = 0; i <= 20; i++) { const t = i / 20; pts.push(new THREE.Vector3(t * 0.45 * t, t * 0.42, 0)); }
      const g = new THREE.Group();
      g.add(mesh(cone(0.33, 0.45, 1.6, 32).scale(1, 1, 0.95), K.surf, spec.hatColor || 'accent'));
      const pom = surf(ell(0.08, 0.08, 0.08), 'white'); pom.position.set(0.05, 0.47, 0); g.add(pom);
      const brim = mesh(new THREE.TorusGeometry(0.31, 0.055, 12, 36), K.surf, 'white'); brim.rotation.x = Math.PI / 2; g.add(brim);
      put(g, [0.15, 1, 0], { axis: UP, upright: 0.6, out: -0.1 });
      g.rotateZ(-0.3);
    },
    beanie: () => {
      const g = new THREE.Group();
      const cap = mesh(halfEll(0.62, 0.45, 0.62).rotateX(Math.PI), K.surf, spec.hatColor || 'accent'); g.add(cap);
      const rib = mesh(new THREE.CylinderGeometry(0.64, 0.64, 0.13, 40, 1, true), K.surf, spec.hatColor || 'accent'); rib.position.y = 0.02; g.add(rib);
      const pom = surf(ell(0.13, 0.13, 0.13), 'white'); pom.position.y = 0.46; g.add(pom);
      put(g, [0, 1, 0], { axis: UP, out: -0.32 });
    },
    crown: () => {
      const g = new THREE.Group();
      g.add(mesh(new THREE.CylinderGeometry(0.22, 0.2, 0.08, 32, 1, true), K.gold, 'gold'));
      for (let i = 0; i < 5; i++) { const a = (i / 5) * Math.PI * 2; const c = mesh(cone(0.05, 0.13, 1.1, 10), K.gold, 'gold'); c.position.set(Math.cos(a) * 0.21, 0.03, Math.sin(a) * 0.21); g.add(c); const j = mesh(ell(0.025, 0.025, 0.025), K.gloss, 'accent'); j.position.set(Math.cos(a) * 0.21, 0.17, Math.sin(a) * 0.21); g.add(j); }
      put(g, [0, 1, 0], { axis: UP, out: 0.02 });
    },
    halo: () => { const h = mesh(new THREE.TorusGeometry(0.28, 0.035, 14, 48), K.gold, 'gold', { shadow: false }); h.rotation.x = Math.PI / 2 - 0.25; h.position.set(0, box.max.y + 0.22, 0); holder.add(h); },
    bow: () => {
      const g = new THREE.Group();
      for (const sx of [-1, 1]) { const c = mesh(cone(0.1, 0.17, 1.6).rotateZ(sx * Math.PI / 2).scale(1, 1, 0.5), K.surf, spec.bowColor || 'accent'); c.position.x = -sx * 0.16; g.add(c); }
      g.add(mesh(ell(0.05, 0.05, 0.04), K.surf, spec.bowColor || 'accent'));
      put(g, [0.5, 0.85, 0.2], { out: 0.02 });
      g.rotateZ(-0.4);
    },
    glasses: () => {
      const g = new THREE.Group();
      for (const sx of [-1, 1]) { const r = mesh(new THREE.TorusGeometry(0.11 * es, 0.014, 10, 32), K.gloss, spec.glassesColor || '#2a2630'); r.position.x = sx * gap * 1.02; g.add(r); const lens = mesh(new THREE.CircleGeometry(0.11 * es, 32), K.glass, 'white', { shadow: false }); lens.position.x = sx * gap * 1.02; g.add(lens); }
      const br = mesh(new THREE.CylinderGeometry(0.01, 0.01, gap * 2 - 0.22 * es, 8), K.gloss, spec.glassesColor || '#2a2630'); br.rotation.z = Math.PI / 2; br.position.y = 0.03; g.add(br);
      put(g, [0, ey, 1], { out: faceLift(0.06) });
    },
    shades: () => {
      const g = new THREE.Group();
      for (const sx of [-1, 1]) { const l = mesh(ell(0.14, 0.1, 0.025), K.gloss, '#151218'); l.position.x = sx * gap; l.rotation.z = -sx * 0.12; g.add(l); }
      const br = mesh(new THREE.BoxGeometry(gap * 2 - 0.2, 0.025, 0.02), K.gloss, '#151218'); br.position.y = 0.04; g.add(br);
      put(g, [0, ey + 0.01, 1], { out: faceLift(0.04) });
    },
    flower: () => {
      const g = new THREE.Group();
      for (let i = 0; i < 5; i++) { const a = (i / 5) * Math.PI * 2; const p = mesh(ell(0.06, 0.06, 0.025), K.surf, spec.flowerColor || 'cheek'); p.position.set(Math.cos(a) * 0.065, Math.sin(a) * 0.065, 0); g.add(p); }
      g.add(mesh(ell(0.04, 0.04, 0.035), K.surf, 'gold'));
      put(g, [0.5, 0.82, 0.3], { out: 0.03 });
    },
    stem: () => {
      const g = new THREE.Group();
      g.add(mesh(new THREE.CylinderGeometry(0.025, 0.035, 0.16, 10).translate(0, 0.08, 0), K.surf, 'stem'));
      const l = mesh(ell(0.13, 0.04, 0.065).translate(0.13, 0, 0), K.surf, 'leaf'); l.position.y = 0.1; l.rotation.z = 0.45; g.add(l);
      put(g, [0, 1, 0], { axis: UP, out: -0.06 });
      g.rotateZ(-0.15);
    },
    cherry: () => {
      const g = new THREE.Group();
      g.add(mesh(ell(0.11, 0.1, 0.11), K.gloss, '#e0303f'));
      const st = mesh(new THREE.CylinderGeometry(0.012, 0.012, 0.18, 8).translate(0, 0.09, 0), K.surf, 'stem'); st.position.y = 0.06; st.rotation.z = -0.3; g.add(st);
      put(g, [0, 1, 0], { axis: UP, out: 0.06 });
    },
    seed: () => { const s = mesh(ell(0.2, 0.22, 0.09), K.gloss, spec.seedColor || '#8a5a36'); put(s, [0, -0.38, 1], { out: -0.01 }); },
    ring: () => { const r = mesh(new THREE.TorusGeometry(bodyW * 0.78, 0.07, 16, 80).scale(1, 1, 0.25), K.surf, 'accent'); r.rotation.set(Math.PI / 2 - 0.3, 0, 0.25); r.position.y = (box.max.y + box.min.y) / 2; holder.add(r); },
    sweat: () => { const s = mesh(cone(0.05, 0.09, 2, 16).rotateZ(Math.PI).translate(0, 0.08, 0), K.glass, '#8fd3ff', { shadow: false }); put(s, [0.75, 0.55, 0.6], { out: faceLift(0.03) }); s.quaternion.identity(); },
    shell: () => { const s = mesh(halfEll(bodyW * 0.48, bodyH * 0.45, 0.55).rotateX(-Math.PI / 2), K.surf, 'accent'); put(s, [0, 0.1, -1], { out: -0.2 }); s.quaternion.identity(); },
    bubble: () => { const b = mesh(ell(0.09, 0.09, 0.09), K.glass, '#ffffff', { shadow: false }); put(b, [0.45, -0.05, 1], { out: faceLift(0.07) }); },
    scarf: () => {
      const r = mesh(new THREE.TorusGeometry(bodyW * 0.42, 0.07, 14, 48), K.surf, spec.scarfColor || 'accent');
      r.rotation.x = Math.PI / 2; r.position.y = box.min.y + bodyH * 0.42; r.scale.set(1, 1.02, 1);
      holder.add(r);
      const tail = mesh(capsule(0.06, 0.18), K.surf, spec.scarfColor || 'accent'); tail.position.set(bodyW * 0.22, box.min.y + bodyH * 0.32, box.max.z * 0.8); tail.rotation.z = 0.2; holder.add(tail);
    },
    bandaid: () => { const b = mesh(new THREE.BoxGeometry(0.16, 0.06, 0.02), K.matte, '#f3c58f'); put(b, [-0.5, 0.45, 1], { out: faceLift(0.006), roll: 0.5 }); },
    badge: () => { const b = mesh(new THREE.CylinderGeometry(0.08, 0.08, 0.03, 24).rotateX(Math.PI / 2), K.gloss, 'accent'); put(b, [0.45, -0.4, 1], { out: faceLift(0.01) }); },
    screen: () => { const s = mesh(new THREE.BoxGeometry(bodyW * 0.62, bodyH * 0.38, 0.04), K.gloss, '#20242e'); put(s, [0, 0.08, 1], { out: -0.02 }); s.quaternion.identity(); },
  };
  for (const e of spec.extras || []) ex[e]?.();

  /* ---------- fur shells */
  if (K.shells.length) {
    for (const m of furry) {
      for (const sm of K.shells) {
        const s = new THREE.Mesh(m.geometry, sm);
        s.userData.shell = true;
        s.castShadow = false;
        s.receiveShadow = true;
        s.renderOrder = 1;
        m.add(s);
      }
    }
  }

  /* ---------- ground + framing */
  const bb = new THREE.Box3().setFromObject(holder);
  holder.position.y = -bb.min.y;
  const sizeV = bb.getSize(new THREE.Vector3());
  if (opts.ground !== false) {
    const shadow = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), K.shadow);
    shadow.rotation.x = -Math.PI / 2;
    shadow.position.y = 0.002;
    shadow.scale.set(sizeV.x * 1.25 + 0.3, sizeV.z * 1.25 + 0.4, 1);
    shadow.userData.ground = true;
    root.add(shadow);
  }

  // noFace: render the body only; the face is drawn in 2D on top (see face2d.js). Eye groups stay for faceAnchors().
  if (opts.noFace) for (const g of eyes) g.visible = false;

  const phase = (strHash(spec.id || 'a') % 1000) / 160;
  root.userData = {
    spec, style, mood: opts.mood || 'neutral',
    size: sizeV,
    center: new THREE.Vector3(0, sizeV.y / 2, 0),
    radius: Math.max(sizeV.x, sizeV.y, sizeV.z * 0.8) * 0.5,
    hop: -10,
    /** Idle motion: breathing squash, sway, blink, and an optional hop. */
    update(t, { sway = 1 } = {}) {
      const s = Math.sin(t * 2.1 + phase) * 0.022;
      let hy = 0, sq = 0;
      const ht = t - root.userData.hop;
      if (ht >= 0 && ht < 0.7) {
        const k = ht / 0.7;
        hy = Math.sin(k * Math.PI) * 0.28 * sizeV.y * 0.5;
        sq = k < 0.12 ? -0.1 * Math.sin((k / 0.12) * Math.PI) : 0.06 * Math.sin(k * Math.PI);
      }
      const st = pose.stretch || 0;
      anim.scale.set(1 - s * 0.6 - sq * 0.5 - st * 0.5, 1 + s + sq + st, 1 - s * 0.6 - sq * 0.5 - st * 0.5);
      anim.position.y = hy;
      anim.rotation.y = Math.sin(t * (pose.slow ? 0.35 : 0.7) + phase) * 0.24 * sway;
      anim.rotation.z = pose.tiltZ || 0;
      anim.rotation.x = pose.tiltX || 0;
      const bp = (t + phase * 3) % 4.2;
      const blink = !spec.noBlink && bp < 0.14 ? Math.max(0.08, Math.abs(Math.cos((bp / 0.14) * Math.PI))) : 1;
      for (const e of eyes) e.scale.y = e.scale.x * blink;
    },
    /** Pose the body from motion.js values (the same ones the 2D wall uses). */
    applyMotion(m) {
      const H = sizeV.y;
      anim.position.set(m.x * H, -m.y * H, 0);
      anim.rotation.set(0, (style === 'minimal' ? 0 : -0.22) + m.lx * 0.12 + (m.yaw || 0), -m.rot);
      anim.scale.set(m.sx, m.sy, m.sx);
    },
    /** Rest pose used for still images: slight three-quarter turn, eyes open. */
    still() {
      const st = pose.stretch || 0;
      anim.scale.set(1 - st * 0.5, 1 + st, 1 - st * 0.5);
      anim.position.y = 0;
      anim.rotation.set(pose.tiltX || 0, style === 'minimal' ? 0 : -0.22, pose.tiltZ || 0);
      for (const e of eyes) e.scale.y = e.scale.x;
    },
    /**
     * Where the eyes are on screen, for drawing the face in 2D on top of a body rendered without one.
     * Returns { e: [[x, y], [x, y]], d, tilt } in pixels of a `size` square render through `camera`.
     */
    faceAnchors(camera, size, h = size) {
      root.updateMatrixWorld(true);
      const px = (v) => { v.project(camera); return [(v.x + 1) / 2 * size, (1 - v.y) / 2 * h]; };
      const e = eyes.slice(0, 2).map((g) => px(g.parent.getWorldPosition(new THREE.Vector3())));
      if (e.length < 2) return null;
      e.sort((a, b) => a[0] - b[0]);
      return { e, d: Math.hypot(e[1][0] - e[0][0], e[1][1] - e[0][1]), tilt: spec.eyeTilt || 0 };
    },
    dispose() {
      root.traverse((o) => { if (o.geometry && !o.userData.shell) o.geometry.dispose(); });
    },
  };
  return root;
}
