// The home page: an endless 2D wall of mascots. No three.js here: each body is a pre-rendered image
// (no face), and the face and the mood's motion are drawn live in 2D (face2d.js, motion.js).
// Tile (col, row) shows list[(col + row * shift) mod n], so mascots repeat forever in every direction.
// three.js (studio.js) loads only when someone recolors everything, opens a mascot, or has saved edits.


import { STYLES } from './styles.js';
import { MOODS, MOOD_NAMES } from './moods.js';
import { $, PALETTES, state, byId, look, bakedUrl, facesUrl } from './shared.js';
import { motion, hop, hash } from './motion.js';
import { drawFace, drawBits } from './face2d.js';
import { cubeIcon, cubeButton } from './cubes.js';

const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
// Eye positions per finish, as fractions of the image (written by tools/bake.html).
const faces = {};
function facesFor(style) {
  if (!faces[style]) { faces[style] = {}; fetch(facesUrl(style)).then((r) => r.json()).then((f) => { Object.assign(faces[style], f); dirty = true; }).catch(() => {}); }
  return faces[style];
}

const wall = $('#wall');
const ctx = wall.getContext('2d');
let TILE = 260, GAP = 36, P = 296, RADIUS = 30, dpr = 1;
const view = { x: 0, y: 0, vx: 0, vy: 0 };
let dirty = true;
let hovered = null; // { col, row, id, t }
let openCell = null; // the tile that was clicked open: it grows in place and pushes its neighbors aside
const editorEl = $('#editor'), panelEl = document.querySelector('#editor .panel');
const pointer = { x: -1, y: -1, in: false };

/* ---------------------------------------------------------------- images */
// key -> { img, ready }. Baked looks come from ./baked/<style>/<id>.webp; anything else is rendered by the studio.
const images = new Map();
let studio = null;
let studioLoading = null;
function loadStudio() {
  if (!studioLoading) {
    studioLoading = import('./studio.js').then((s) => {
      studio = s;
      s.hooks.changed = () => { dirty = true; };
      return s;
    });
  }
  return studioLoading;
}
let renderQueue = [];
function imageFor(id) {
  const L = look(id);
  let e = images.get(L.key);
  if (e) return e;
  e = { img: null, ready: false, face: null, style: L.style, eye: L.colors.eye };
  images.set(L.key, e);
  if (L.baked) {
    const img = new Image();
    img.decoding = 'async';
    img.onload = () => { e.ready = true; dirty = true; };
    img.onerror = () => { renderQueue.push([id, L, e]); loadStudio(); };
    img.src = bakedUrl(id, L.style);
    e.img = img;
  } else {
    renderQueue.push([id, L, e]);
    loadStudio();
  }
  return e;
}
function pumpRenders() {
  if (!studio || !renderQueue.length) return;
  const t = performance.now();
  while (renderQueue.length && performance.now() - t < 12) {
    const [id, L, e] = renderQueue.shift();
    if (look(id).key !== L.key) continue;
    const size = Math.round(TILE * dpr);
    const r = studio.snapshot(id, size, L, { noFace: true });
    e.img = r.canvas;
    e.face = { e: r.face.e.map(([x, y]) => [x / size, y / size]), d: r.face.d / size, tilt: r.face.tilt };
    e.ready = true;
    dirty = true;
  }
}

/* ---------------------------------------------------------------- layout */
const mod = (a, n) => ((a % n) + n) % n;
function idAt(col, row) {
  const n = state.list.length;
  if (!n) return null;
  const shift = n > 6 ? Math.round(n * 0.382) : 1;
  return state.list[mod(col + row * shift, n)];
}
/** With "All moods", tiles mix the 8 emotions. */
function moodAt(col, row, id) {
  if (state.mood !== 'mixed') return state.mood;
  return MOOD_NAMES[mod(col * 3 + row * 5 + (col >> 2), MOOD_NAMES.length)];
}
function layout() {
  const short = Math.min(innerWidth, innerHeight);
  TILE = Math.round(Math.max(170, Math.min(300, short / 3.2)));
  GAP = Math.round(TILE * 0.06);
  RADIUS = Math.round(TILE * 0.12);
  P = TILE + GAP;
  dpr = Math.min(devicePixelRatio || 1, 2);
  wall.width = Math.round(innerWidth * dpr);
  wall.height = Math.round(innerHeight * dpr);
  dirty = true;
}
layout();
view.x = -GAP * 1.2;
view.y = -GAP * 1.2 - 56;
addEventListener('resize', layout);

function hitTest(x, y) {
  const wx = x + view.x, wy = y + view.y;
  const col = Math.floor(wx / P), row = Math.floor(wy / P);
  if (wx - col * P > TILE || wy - row * P > TILE) return null;
  const id = idAt(col, row);
  return id ? { col, row, id } : null;
}

/* ---------------------------------------------------------------- input */
let drag = null;
wall.addEventListener('pointerdown', (e) => {
  wall.setPointerCapture(e.pointerId);
  drag = { x: e.clientX, y: e.clientY, sx: e.clientX, sy: e.clientY, t: performance.now(), moved: false };
  view.vx = view.vy = 0;
});
wall.addEventListener('pointermove', (e) => {
  pointer.x = e.clientX; pointer.y = e.clientY; pointer.in = true;
  if (drag) {
    const dx = e.clientX - drag.x, dy = e.clientY - drag.y;
    const now = performance.now(), dt = Math.max(1, now - drag.t);
    view.x -= dx; view.y -= dy;
    view.vx = (-dx / dt) * 16; view.vy = (-dy / dt) * 16;
    drag.x = e.clientX; drag.y = e.clientY; drag.t = now;
    if (Math.hypot(e.clientX - drag.sx, e.clientY - drag.sy) > 6) { drag.moved = true; wall.classList.add('dragging'); }
  }
  dirty = true;
});
wall.addEventListener('pointerup', (e) => {
  if (drag && !drag.moved) {
    const hit = hitTest(e.clientX, e.clientY);
    if (hit) {
      openCell = { col: hit.col, row: hit.row };
      const rect = { left: hit.col * P - view.x, top: hit.row * P - view.y, width: TILE, height: TILE };
      loadStudio().then((s) => s.openEditor(hit.id, moodAt(hit.col, hit.row, hit.id), rect));
    }
  }
  if (drag && performance.now() - drag.t > 80) view.vx = view.vy = 0;
  drag = null;
  wall.classList.remove('dragging');
});
wall.addEventListener('pointerleave', () => { pointer.in = false; dirty = true; });
addEventListener('wheel', (e) => {
  if (state.open || e.target.closest?.('.bar')) return;
  e.preventDefault();
  const k = e.deltaMode === 1 ? 32 : 1;
  view.x += (e.shiftKey && !e.deltaX ? e.deltaY : e.deltaX) * k;
  view.y += (e.shiftKey && !e.deltaX ? 0 : e.deltaY) * k;
  view.vx = view.vy = 0;
  dirty = true;
}, { passive: false });
addEventListener('keydown', (e) => {
  if (state.open || e.target.matches?.('input, select')) return;
  const v = P / 12;
  if (e.key === 'ArrowRight') view.vx = v;
  if (e.key === 'ArrowLeft') view.vx = -v;
  if (e.key === 'ArrowDown') view.vy = v;
  if (e.key === 'ArrowUp') view.vy = -v;
});

/* ---------------------------------------------------------------- draw */
function roundRect(x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function draw(now) {
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  ctx.fillStyle = '#ececee';
  ctx.fillRect(0, 0, innerWidth, innerHeight);
  if (!state.list.length) return false;
  const c0 = Math.floor(view.x / P), c1 = Math.floor((view.x + innerWidth) / P);
  const r0 = Math.floor(view.y / P), r1 = Math.floor((view.y + innerHeight) / P);
  ctx.font = `600 ${Math.round(TILE * 0.052)}px ui-rounded, "SF Pro Rounded", system-ui, sans-serif`;
  let animating = false;
  // An open tile is a real card (the editor) growing over its own spot. Everything left of it slides left,
  // right of it slides right, above goes up and below goes down, by exactly how far the card has grown.
  let push = null;
  if (state.open && openCell && !editorEl.hidden) {
    const p = panelEl.getBoundingClientRect();
    const tx = openCell.col * P - view.x, ty = openCell.row * P - view.y;
    push = { l: p.left - tx, r: p.right - tx - TILE, u: p.top - ty, d: p.bottom - ty - TILE };
    animating = true;
  }
  for (let row = r0; row <= r1; row++) {
    for (let col = c0; col <= c1; col++) {
      const id = idAt(col, row);
      let x = col * P - view.x, y = row * P - view.y;
      if (push) {
        if (col === openCell.col && row === openCell.row) continue;
        x += col > openCell.col ? push.r : col < openCell.col ? push.l : 0;
        y += row > openCell.row ? push.d : row < openCell.row ? push.u : 0;
      }
      ctx.fillStyle = '#ffffff';
      roundRect(x, y, TILE, TILE, RADIUS);
      ctx.fill();
      const mood = moodAt(col, row, id);
      const e = imageFor(id);
      if (e.ready) {
        const f = e.face || facesFor(e.style)[id];
        const seed = (hash(col, row) * 1e6) | 0;
        const t = now / 1000;
        const m = still ? motion(mood, 0, seed) : motion(mood, t, seed);
        if (still) { m.yaw = 0; m.x = 0; }
        // Hover or a fresh tile: a little hop on top of the mood.
        const h = hovered && hovered.col === col && hovered.row === row ? hop((now - hovered.t) / 1000) : null;
        if (h) { m.y += h.y; m.sx *= h.sx; m.sy *= h.sy; }
        // Pivot at the bottom center of the body so squash and lean feel grounded.
        const px = x + TILE / 2, py = y + TILE * 0.8;
        ctx.save();
        ctx.translate(px + m.x * TILE, py + m.y * TILE);
        ctx.rotate(m.rot);
        ctx.scale(m.sx, m.sy);
        // Turning: a flat picture can't rotate, so the body narrows (it has depth, so never to nothing) and
        // flips once it shows its back. The face slides and hides to match (see drawFace).
        const cs = Math.cos(m.yaw), turnW = (cs < 0 ? -1 : 1) * Math.hypot(cs, 0.62 * Math.sin(m.yaw));
        ctx.scale(turnW, 1);
        ctx.translate(-px, -py);
        ctx.drawImage(e.img, x, y, TILE, TILE);
        ctx.translate(px, py); ctx.scale(1 / turnW, 1); ctx.translate(-px, -py); // the face handles the turn itself
        if (f) {
          const face = { e: f.e.map(([fx, fy]) => [x + fx * TILE, y + fy * TILE]), d: f.d * TILE, tilt: f.tilt };
          drawFace(ctx, face, mood, m, e.eye);
          ctx.restore();
          drawBits(ctx, { ...face, e: face.e.map(([ex, ey]) => [ex + m.x * TILE, ey + m.y * TILE]) }, m.bits);
        } else ctx.restore();
        if (!still) animating = true;
      }
    }
  }
  return animating;
}

function tick(now) {
  if (!drag && (Math.abs(view.vx) > 0.05 || Math.abs(view.vy) > 0.05)) {
    view.x += view.vx; view.y += view.vy;
    view.vx *= 0.94; view.vy *= 0.94;
    dirty = true;
  }
  const hit = !state.open && pointer.in && !drag ? hitTest(pointer.x, pointer.y) : null;
  if (!hit) { if (hovered) dirty = true; hovered = null; }
  else if (!hovered || hovered.col !== hit.col || hovered.row !== hit.row) { hovered = { ...hit, t: now }; dirty = true; }
  pumpRenders();
  if (dirty || state.open) dirty = draw(now); // stays dirty only while something animates
  requestAnimationFrame(tick);
}
requestAnimationFrame(tick);

/* ---------------------------------------------------------------- settings */
function renderStyles() {
  const box = $('#styleChips');
  box.innerHTML = '';
  for (const [k, s] of Object.entries(STYLES)) {
    box.append(cubeButton(cubeIcon(k, 'neutral'), s.label, s.note, state.style === k, () => { state.style = k; renderStyles(); renderMoods(); dirty = true; }));
  }
}
function renderMoods() {
  const box = $('#moodChips');
  box.innerHTML = '';
  const all = document.createElement('span');
  all.className = 'all';
  box.append(cubeButton(all, 'All', 'All emotions, mixed', state.mood === 'mixed', () => { state.mood = 'mixed'; renderMoods(); dirty = true; }));
  for (const k of MOOD_NAMES) {
    box.append(cubeButton(cubeIcon(state.style, k), MOODS[k].label, MOODS[k].label, state.mood === k, () => { state.mood = k; renderMoods(); dirty = true; }));
  }
}
function renderTheme() {
  const box = $('#themeSwatches');
  box.innerHTML = '';
  const none = document.createElement('button');
  none.className = 'none';
  none.title = 'Original colors';
  none.setAttribute('aria-pressed', !state.theme);
  none.onclick = () => { state.theme = null; renderTheme(); dirty = true; };
  box.append(none);
  for (const p of PALETTES.slice(0, 7)) {
    const b = document.createElement('button');
    b.style.background = `radial-gradient(circle at 38% 45%, ${p[1]} 0 9%, transparent 10%), radial-gradient(circle at 62% 45%, ${p[1]} 0 9%, transparent 10%), ${p[0]}`;
    b.title = 'Recolor everything (renders in 3D)';
    b.setAttribute('aria-pressed', state.theme === p);
    b.onclick = () => { state.theme = p; renderTheme(); dirty = true; };
    box.append(b);
  }
}
renderStyles(); renderMoods(); renderTheme();

const fromHash = location.hash.slice(1);
if (byId[fromHash]) loadStudio().then((s) => s.openEditor(fromHash));
