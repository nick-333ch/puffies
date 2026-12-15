// The Puffies catalog: 50 minimal mascots, each a clearly different, hand-designed shape in its own color.
// Like OpenSES's Sesi: one soft shape, one color, two simple eyes, sometimes a small dot. Nothing else.
//
// Every entry is plain data. Copy one and change it:
//   { id, name, category, style, body: { shape, outline: true }, colors: { body, eye, accent }, eyes, extras }
// body.shape names an outline in outlines.js (round, cube, cloud, ghost, cat, bunny, crown ...).
// eyes:   bar (default, Sesi-style) | pill | round | tiny | bean | tall | line;  look: [x, y] shift
// extras: dot (a small ball, like Sesi's status dot) | none
// ears:   round | antenna1 (rarely)
// The detailed set (ears, mouths, patterns, accessories) lives in catalog-detailed.js.

const W = '#ffffff', D = '#1f1a24';

// One mascot per designed outline (see outlines.js): [name, outline, color, look, options].
// Every silhouette is clearly its own thing; colors are solid and all different; eyes are white bars like Sesi's.
const SET = [
  ['Bo', 'round', '#3b82f6'], ['Pek', 'cube', '#4361ee'], ['Nimbus', 'cloud', '#38bdf8'], ['Boo', 'ghost', '#8b5cf6'],
  ['Drip', 'drop', '#1e40af'], ['Coco', 'heart', '#e11d48'], ['Tiko', 'star', '#f59e0b'], ['Zap', 'spark', '#d97757'],
  ['Sol', 'burst', '#f97316'], ['Posy', 'flower', '#ec4899'], ['Lucky', 'clover', '#22c55e'], ['Tri', 'tri', '#14b8a6'],
  ['Kiki', 'hex', '#8b6a4a'], ['Gum', 'gumdrop', '#d946ef'], ['Pip', 'pill', '#ef4444'], ['Loaf', 'loaf', '#c2854a'],
  ['Suki', 'mushroom', '#e84045', { eyeY: -0.5 }], ['Bean', 'bean', '#65a30d'], ['Dia', 'diamond', '#06b6d4'],
  ['Vee', 'shield', '#475569'], ['Molar', 'tooth', '#0ea5e9', { eyeY: 0.25 }], ['Miso', 'cat', '#1f1a24'], ['Bun', 'bunny', '#f472b6'],
  ['Kuma', 'bear', '#92400e'], ['Rex', 'crown', '#eab308'], ['Ember', 'flame', '#ff5a1f'], ['Plus', 'plus', '#10b981'],
  ['Fig', 'leaf', '#16a34a'], ['Lolo', 'blob', '#a855f7'], ['Frost', 'snowman', '#0f766e'],
  ['Finn', 'fish', '#ff8a3d'], ['Gourdy', 'pumpkin', '#c2410c'], ['Pio', 'chick', '#ffb703'], ['Ribbit', 'frog', '#4ade80'],
  ['Foxy', 'fox', '#ea580c'], ['Buddy', 'dog', '#b08968'], ['Inky', 'octopus', '#4c1d95'], ['Flutter', 'butterfly', '#c026d3'],
  ['Pom', 'apple', '#dc2626'], ['Zest', 'lemon', '#d4c312'], ['Scoop', 'icecream', '#fb7185'], ['Muffin', 'cupcake', '#be185d'],
  ['Pop', 'popsicle', '#0891b2'], ['Toffee', 'candy', '#7e22ce'], ['Bolt', 'robot', '#5b7c99'], ['Zoom', 'rocket', '#b91c1c'],
  ['Nook', 'house', '#a16207'], ['Idea', 'bulb', '#84cc16'], ['Chat', 'bubble', '#57534e'], ['Spruce', 'pine', '#166534'],
];
const KIND = { fish: 'Animals', pumpkin: 'Food', chick: 'Animals', frog: 'Animals', fox: 'Animals', dog: 'Animals', octopus: 'Animals', butterfly: 'Animals', apple: 'Food', lemon: 'Food', icecream: 'Food', cupcake: 'Food', popsicle: 'Food', candy: 'Food', robot: 'Things', rocket: 'Things', house: 'Things', bulb: 'Things', bubble: 'Things', pine: 'Things', cat: 'Animals', bunny: 'Animals', bear: 'Animals', ghost: 'Characters', snowman: 'Characters', tooth: 'Characters', mushroom: 'Characters', crown: 'Characters' };
// Each mascot looks a little to one side, so the set feels alive. Eyes stay upright.
const LOOKS = [[0.06, 0.02], [-0.07, 0.03], [0.09, -0.05], [-0.05, -0.04], [0.02, 0.07], [0.1, 0.01], [-0.09, -0.01]];

export const CATALOG = SET.map(([name, shape, color, o = {}], k) => ({
  id: name.toLowerCase(),
  name,
  category: KIND[shape] || 'Shapes',
  style: 'minimal',
  body: { shape, outline: true },
  colors: { body: color, eye: W, accent: W, belly: color, cheek: W },
  eyes: 'bar',
  look: LOOKS[k % LOOKS.length],
  mouth: 'none',
  ears: 'none',
  extras: [],
  face: 1.55,
  ...o, // eyeY / eyeGap only when a shape needs its own; otherwise they follow the outline's room
}));

// Sesi's cousin keeps the OpenSES look on purpose: indigo cube, white pill eyes, green dot.
const pek = CATALOG.find((m) => m.id === 'pek');
Object.assign(pek, { extras: ['dot'], dotAt: [0.56, 0.56, 0.62], look: [0.05, 0.02] });
pek.colors.accent = pek.colors.cheek = '#10b981';

export const CATEGORIES = [...new Set(CATALOG.map((m) => m.category))];
