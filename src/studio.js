// The 3D studio: three.js renderer, live snapshots for recolored mascots, and the editor.
// The wall imports this lazily, so three.js only loads when someone recolors or opens a mascot.

import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { createMascot, STYLES } from './mascot.js';
import { rng } from './noise.js';
import { $, PALETTES, state, save, byId, look } from './shared.js';
import { createStage, TILE_ZOOM } from './stage.js';
import { MOODS } from './moods.js';
import { motion, hop } from './motion.js';
import { drawFace, drawBits } from './face2d.js';
import { cubeIcon, cubeButton } from './cubes.js';

const STYLE_DOT = { minimal: '#4361ee', clay: '#e9a77d', fur: '#c8a27a' };
const COLOR_KEYS = [['body', 'Body'], ['eye', 'Eyes'], ['accent', 'Dot']];
export const hooks = { changed: () => {} };
let running = false;
let edMood = 'neutral';
let clock = 0;
const t0 = performance.now();

const { renderer, scene, stageGroup, cam, frameCamera } = createStage($('#gl'));
const canvas = renderer.domElement;

/** Render one mascot, still, into a new transparent square canvas. */
export function snapshot(id, size, L = look(id), { noFace = false } = {}) {
  resize();
  const pr = renderer.getPixelRatio();
  const css = size / pr;
  const m = createMascot(byId[id], { style: L.style, colors: L.colors, detail: size > 600 ? 'high' : 'low', ground: false, noFace });
  m.userData.still();
  frameCamera(cam, m, 1, 0.84);
  renderer.setScissorTest(true);
  renderer.setViewport(0, 0, css, css);
  renderer.setScissor(0, 0, css, css);
  renderer.clear();
  stageGroup.add(m);
  renderer.render(scene, cam);
  const face = noFace ? m.userData.faceAnchors(cam, size) : null;
  stageGroup.remove(m);
  const out = document.createElement('canvas');
  out.width = out.height = size;
  out.getContext('2d').drawImage(canvas, 0, canvas.height - size, size, size, 0, 0, size, size);
  renderer.setScissorTest(false);
  renderer.clear();
  m.userData.dispose();
  return noFace ? { canvas: out, face } : out;
}

function chip(label, pressed, onClick, extra = '') {
  const b = document.createElement('button');
  b.className = 'chip';
  b.innerHTML = extra + `<span>${label}</span>`;
  b.setAttribute('aria-pressed', pressed);
  b.addEventListener('click', onClick);
  return b;
}

/* ------------------------------------------------------------------ editor */
const editor = $('#editor');
const stage = $('#stage');
const edCam = new THREE.PerspectiveCamera(28, 1, 0.05, 50);
const orbit = new OrbitControls(edCam, stage);
orbit.enableDamping = true;
orbit.enablePan = false;
orbit.minDistance = 2;
orbit.maxDistance = 14;
let edMascot = null;
let edDirty = true;
let orbitTouched = false;
orbit.addEventListener('start', () => { orbitTouched = true; });
stage.addEventListener('click', (e) => { if ((e.target === stage || e.target === canvas) && edMascot) hopAt = clock; });
let hopAt = -10, edEye = '#ffffff', edMotion = null;
const faceCanvas = $('#face');
const fctx = faceCanvas.getContext('2d');
/** The face is drawn in 2D over the 3D body, exactly like on the wall, at the eyes' projected positions. */
function drawEditorFace(rect) {
  const dpr = Math.min(devicePixelRatio || 1, 2);
  const w = Math.round(rect.width * dpr), h = Math.round(rect.height * dpr);
  if (faceCanvas.width !== w || faceCanvas.height !== h) { faceCanvas.width = w; faceCanvas.height = h; }
  Object.assign(faceCanvas.style, { left: rect.left + 'px', top: rect.top + 'px', width: rect.width + 'px', height: rect.height + 'px' });
  fctx.setTransform(1, 0, 0, 1, 0, 0);
  fctx.clearRect(0, 0, w, h);
  const f = edMascot.userData.faceAnchors(edCam, w, h);
  if (!f || !edMotion) return;
  f.turned = true; // the 3D body is really rotated, so the eye positions already include the turn
  drawFace(fctx, f, edMood, edMotion, edEye);
  drawBits(fctx, f, edMotion.bits);
}

const panel = editor.querySelector('.panel');
const dock = editor.querySelector('.dock');
const GROW = { duration: 460, easing: 'cubic-bezier(.3,.9,.3,1)' };
let fromRect = null, growAt = -1, growDir = 1;
const calm = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
/**
 * The card really changes size (no scaling), from the tile's box to the full page. The stage is the whole card at
 * first, so the mascot starts exactly where it was in the tile, then grows and rises as the options slide in below.
 */
function grow(dir) {
  const r = fromRect, g = getComputedStyle(panel);
  const tile = { left: r.left + 'px', top: r.top + 'px', right: innerWidth - r.left - r.width + 'px', bottom: innerHeight - r.top - r.height + 'px', borderRadius: Math.round(r.width * 0.14) + 'px' };
  const full = { left: g.left, top: g.top, right: g.right, bottom: g.bottom, borderRadius: g.borderTopLeftRadius };
  const d = getComputedStyle(dock);
  const shut = { maxHeight: '0px', paddingTop: '0px', paddingBottom: '0px', opacity: 0 };
  const open = { maxHeight: dock.scrollHeight + 'px', paddingTop: d.paddingTop, paddingBottom: d.paddingBottom, opacity: 1 };
  const o = { ...GROW, direction: dir > 0 ? 'normal' : 'reverse', fill: 'both' };
  growAt = performance.now(); growDir = dir;
  const anims = [
    panel.animate([tile, full], o),
    dock.animate([shut, open], o),
    ...[...editor.querySelectorAll('.close, .nav, .hint')].map((el) => el.animate([{ opacity: 0 }, { opacity: 0, offset: 0.5 }, { opacity: 1 }], o)),
  ];
  return anims[0].finished.then(() => anims.forEach((x) => x.cancel()));
}
/** 0 = still a tile, 1 = fully open. Used to ease the mascot's size in step with the card. */
function grown() {
  if (growAt < 0) return 1;
  const k = Math.min(1, (performance.now() - growAt) / GROW.duration);
  return growDir > 0 ? k : 1 - k;
}
/** `rect` is the clicked tile's box on screen: the card grows out of it. */
export function openEditor(id, mood, rect) {
  const wasOpen = !!state.open;
  state.open = id;
  if (mood) edMood = mood;
  if (!wasOpen) fromRect = rect || null;
  running || (running = true, requestAnimationFrame(frame));
  editor.hidden = false;
  if (!wasOpen && fromRect && !calm()) grow(1).then(() => { growAt = -1; });
  history.replaceState(null, '', '#' + id);
  edDirty = true;
  orbitTouched = false;
  buildEditorUI();
}
function closeEditor() {
  if (!state.open) return;
  // Shrink back into the tile it came from, then hide.
  if (fromRect && !calm() && !closeEditor.busy) {
    closeEditor.busy = true;
    orbitTouched = false; // back to the front view the tile shows
    grow(-1).then(() => { closeEditor.busy = false; fromRect = null; growAt = -1; closeEditor(); });
    return;
  }
  state.open = null;
  editor.hidden = true;
  history.replaceState(null, '', location.pathname);
  if (edMascot) { edMascot.userData.dispose(); edMascot = null; }
  renderer.setScissorTest(false);
  renderer.clear();
  hooks.changed();
}
editor.querySelectorAll('[data-close]').forEach((b) => b.addEventListener('click', closeEditor));
addEventListener('keydown', (e) => {
  if (!state.open) return;
  if (e.key === 'Escape') closeEditor();
  if (e.key === 'ArrowRight') step(1);
  if (e.key === 'ArrowLeft') step(-1);
});
function step(d) {
  const ids = state.list;
  const i = ids.indexOf(state.open);
  openEditor(ids[(i + d + ids.length) % ids.length]);
}
$('#prev').onclick = () => step(-1);
$('#next').onclick = () => step(1);

function edit(id, patch) {
  const e = (state.edits[id] = state.edits[id] || {});
  if (patch.style) e.style = patch.style;
  if (patch.colors) e.colors = { ...(e.colors || {}), ...patch.colors };
  save();
  edDirty = true;
  hooks.changed();
}

function buildEditorUI() {
  const id = state.open, m = byId[id], L = look(id);
  $('#edName').textContent = m.name;
  $('#edNum').textContent = '#' + String(m.index + 1).padStart(3, '0');
  $('#edCat').textContent = `${m.category} · ${m.body.shape} shape`;

  // Same cube buttons as the home bar: finish, then emotion (drawn in the current finish).
  const st = $('#edStyles');
  st.innerHTML = '';
  for (const [k, sdef] of Object.entries(STYLES)) {
    st.append(cubeButton(cubeIcon(k, 'neutral'), sdef.label, sdef.note, L.style === k, () => { edit(id, { style: k }); buildEditorUI(); }));
  }
  const mb = $('#edMoods');
  mb.innerHTML = '';
  for (const [k, md] of Object.entries(MOODS)) {
    mb.append(cubeButton(cubeIcon(L.style, k), md.label, md.label, edMood === k, () => { edMood = k; edDirty = true; buildEditorUI(); }));
  }

  const cb = $('#edColors');
  cb.innerHTML = '';
  for (const [k, label] of COLOR_KEYS) {
    const lab = document.createElement('label');
    lab.className = 'cube';
    const inp = document.createElement('input');
    inp.type = 'color';
    inp.value = '#' + new THREE.Color(L.colors[k]).getHexString();
    inp.addEventListener('input', () => edit(id, { colors: { [k]: inp.value } }));
    const text = document.createElement('small');
    text.textContent = label;
    lab.append(inp, text);
    cb.append(lab);
  }
  const pb = $('#edPalettes');
  pb.innerHTML = '';
  for (const p of PALETTES) {
    const b = document.createElement('button');
    b.style.background = `radial-gradient(circle at 38% 45%, ${p[1]} 0 9%, transparent 10%), radial-gradient(circle at 62% 45%, ${p[1]} 0 9%, transparent 10%), ${p[0]}`;
    b.title = 'Use this palette';
    b.onclick = () => { edit(id, { colors: { body: p[0], eye: p[1], accent: p[2], belly: p[0] } }); buildEditorUI(); };
    pb.append(b);
  }
  const o = { style: L.style, mood: edMood, colors: L.colors };
  $('#edCode').textContent =
`import { createMascot } from './src/mascot.js';
import { CATALOG } from './src/catalog.js';

const spec = CATALOG.find((m) => m.id === '${id}');
const mascot = createMascot(spec, ${JSON.stringify(o, null, 2)});
// mood: ${Object.keys(MOODS).join(' | ')}
scene.add(mascot);
// in your loop: mascot.userData.update(seconds);`;
}

$('#codeToggle').onclick = (e) => {
  const box = $('#codeBox');
  box.hidden = !box.hidden;
  e.currentTarget.setAttribute('aria-expanded', !box.hidden);
};
$('#edShuffle').onclick = () => {
  const r = rng((Math.random() * 1e9) | 0);
  const h = r();
  const hsl = (dh, s, l) => '#' + new THREE.Color().setHSL((h + dh + 1) % 1, s, l).getHexString();
  const light = r() < 0.4;
  const body = hsl(0, 0.6 + r() * 0.3, light ? 0.8 + r() * 0.1 : 0.5 + r() * 0.12);
  edit(state.open, { colors: { body, belly: body, eye: light ? '#1f1a24' : '#ffffff', accent: hsl(0.33 + r() * 0.34, 0.75, 0.55) } });
  buildEditorUI();
};
$('#edReset').onclick = () => { delete state.edits[state.open]; save(); edDirty = true; hooks.changed(); buildEditorUI(); };

function download(name, blob) {
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob);
  a.download = name;
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 2000);
}
let pendingPng = false;
$('#dlPng').onclick = () => { pendingPng = true; };
$('#dlJson').onclick = () => {
  const m = byId[state.open], L = look(state.open);
  const { index, ...spec } = m;
  download(`${m.id}-${edMood}.json`, new Blob([JSON.stringify({ ...spec, style: L.style, mood: edMood, colors: L.colors }, null, 2)], { type: 'application/json' }));
};
$('#dlGlb').onclick = async () => {
  const { GLTFExporter } = await import('three/addons/exporters/GLTFExporter.js');
  const m = byId[state.open], L = look(state.open);
  const obj = createMascot(m, { style: L.style, colors: L.colors, mood: edMood, detail: 'high', ground: false });
  obj.traverse((o) => { if (o.userData.shell || o.userData.ground) o.visible = false; });
  new GLTFExporter().parse(obj, (glb) => { download(`${m.id}-${edMood}-${L.style}.glb`, new Blob([glb], { type: 'model/gltf-binary' })); obj.userData.dispose(); }, (err) => alert('Export failed: ' + err.message), { binary: true, onlyVisible: true });
};
$('#copyCode').onclick = async () => { await navigator.clipboard.writeText($('#edCode').textContent); $('#copyCode').textContent = 'Copied'; setTimeout(() => ($('#copyCode').textContent = 'Copy'), 1200); };

function exportPng() {
  const m = byId[state.open], L = look(state.open);
  const size = 1600;
  const prev = renderer.getSize(new THREE.Vector2());
  const pr = renderer.getPixelRatio();
  renderer.setPixelRatio(1);
  renderer.setSize(size, size, false);
  renderer.setScissorTest(false);
  renderer.setViewport(0, 0, size, size);
  renderer.clear();
  const c = edCam.clone();
  c.aspect = 1; c.updateProjectionMatrix();
  stageGroup.add(edMascot);
  renderer.render(scene, c);
  // The face is 2D, so draw it onto the export too.
  const out = document.createElement('canvas');
  out.width = out.height = size;
  const o = out.getContext('2d');
  o.drawImage(canvas, 0, 0, size, size, 0, 0, size, size);
  const f = edMascot.userData.faceAnchors(c, size);
  if (f && edMotion) { drawFace(o, f, edMood, edMotion, edEye); drawBits(o, f, edMotion.bits); }
  stageGroup.remove(edMascot);
  const url = out.toDataURL('image/png');
  renderer.setPixelRatio(pr);
  renderer.setSize(prev.x, prev.y, false);
  fetch(url).then((r) => r.blob()).then((b) => download(`${m.id}-${edMood}-${L.style}.png`, b));
}


/* -------------------------------------------------------------------- loop */
function resize() {
  const w = innerWidth, h = innerHeight;
  if (canvas.width !== Math.floor(w * renderer.getPixelRatio()) || canvas.height !== Math.floor(h * renderer.getPixelRatio())) renderer.setSize(w, h, false);
}

function frame() {
  if (!state.open) { running = false; return; }
  clock = (performance.now() - t0) / 1000;
  resize();
  renderer.setScissorTest(false);
  renderer.clear();
  renderer.setScissorTest(true);
  if (edDirty || !edMascot) {
    if (edMascot) edMascot.userData.dispose();
    const L = look(state.open);
    edMascot = createMascot(byId[state.open], { style: L.style, colors: L.colors, detail: 'high', ground: false, noFace: true });
    edEye = L.colors.eye;
    hopAt = growAt < 0 ? clock - 0.05 : -10; // no hop while the card is growing
    if (!orbitTouched) {
      frameCamera(edCam, edMascot, 1);
      orbit.target.set(0, edMascot.userData.center.y * 0.96, 0);
    }
    edDirty = false;
  }
  const rect = stage.getBoundingClientRect();
  const aspect = rect.width / rect.height;
  if (!orbitTouched) frameCamera(edCam, edMascot, aspect, TILE_ZOOM + (0.92 - TILE_ZOOM) * grown());
  else { edCam.aspect = aspect; edCam.updateProjectionMatrix(); }
  orbit.update();
  const mo = motion(edMood, clock, 7);
  const h = hop(clock - hopAt);
  if (h) { mo.y += h.y; mo.sx *= h.sx; mo.sy *= h.sy; }
  edMascot.userData.applyMotion(mo);
  edMotion = mo;
  if (pendingPng) { pendingPng = false; exportPng(); renderer.setScissorTest(true); }
  renderer.setViewport(rect.left, innerHeight - rect.bottom, rect.width, rect.height);
  renderer.setScissor(rect.left, innerHeight - rect.bottom, rect.width, rect.height);
  stageGroup.add(edMascot);
  renderer.render(scene, edCam);
  drawEditorFace(rect);
  stageGroup.remove(edMascot);
  requestAnimationFrame(frame);
}
