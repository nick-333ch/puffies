// State shared by the light wall and the 3D studio. No three.js here.

import { CATALOG } from './catalog.js';
import { DEFAULT_COLORS } from './styles.js';

export const $ = (s) => document.querySelector(s);

// [body, eyes, dot]
export const PALETTES = [
  ['#4361ee', '#ffffff', '#10b981'], ['#ff6b6b', '#ffffff', '#ffd23f'], ['#ffd23f', '#1f1a24', '#ff6b6b'], ['#2ec4b6', '#ffffff', '#ffd23f'],
  ['#c8b6ff', '#1f1a24', '#ff8fab'], ['#ff9f1c', '#ffffff', '#4361ee'], ['#2b2d42', '#ffffff', '#10b981'], ['#ff8fab', '#ffffff', '#ffd23f'],
  ['#8ac926', '#ffffff', '#ff9f1c'], ['#f8f9fa', '#1f1a24', '#ff6b6b'], ['#4cc9f0', '#ffffff', '#ff8fab'], ['#7b2cbf', '#ffffff', '#4cc9f0'],
];

const KEY = 'puffies:edits:v2';
export const state = { style: 'minimal', mood: 'mixed', cat: 'All', q: '', theme: null, edits: JSON.parse(localStorage.getItem(KEY) || '{}'), open: null, list: CATALOG.map((m) => m.id) };
export const save = () => localStorage.setItem(KEY, JSON.stringify(state.edits));
export const byId = Object.fromEntries(CATALOG.map((m, i) => [m.id, { ...m, index: i }]));

/**
 * What a mascot looks like right now: the page finish (clay by default), the theme, then the user's own edits.
 * `baked` is true when a pre-rendered image exists for exactly this look.
 */
export function look(id) {
  const m = byId[id];
  const e = state.edits[id] || {};
  const colors = { ...DEFAULT_COLORS, ...m.colors };
  if (state.theme) Object.assign(colors, { body: state.theme[0], eye: state.theme[1], accent: state.theme[2], belly: state.theme[0] });
  Object.assign(colors, e.colors || {});
  const style = e.style || state.style;
  // Bodies are baked once per finish (no face); faces and motion are drawn live in 2D.
  return { style, colors, key: id + ':' + style + JSON.stringify(colors), baked: !state.theme && !e.colors };
}

/** Pre-rendered image for a mascot in a finish (see tools/bake.html). */
export const bakedUrl = (id, style) => `./baked/${style}/${id}.webp`;
export const facesUrl = (style) => `./baked/${style}/faces.json`;
export const BAKE_SIZE = 512;
