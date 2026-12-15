// The Puffies catalog: 100 mascots. Each entry is plain data, so you can copy one and tweak it.
//
// body:    { shape, w, h, d, flat }   shapes live in shapes.js
// colors:  { body, accent, belly, eye, cheek }
// eyes:    dot | oval | big | sparkle | happy | sleepy | line | wink | angry | star | heart | x | spiral | cyclops | frog | mixed | none
// mouth:   smile | bigsmile | cat | o | flat | wavy | grin | teeth | tongue | fang | buck | beak | duckbill | snout | none
// ears:    cat | fox | bat | bear | mouse | koala | bunny | floppy | sheep | round | antenna | antenna1 | horns | devil | unicorn
//          sprout | leaf | tuft | leafcrown | gills | fins | none  (a string or a list)
// pattern: belly | mask | muzzle | face | twotone | cap | bottom | gradient | stripes | bands | spots | topspots | ribbon | band | belt | sides | back
// extras:  see `ex` in mascot.js

const c = (body, accent, belly, eye = '#1f1a24', cheek = '#ff8fab') => ({ body, accent, belly, eye, cheek });

const M = (id, name, category, style, shape, colors, face = {}, more = {}) => ({
  id,
  name,
  category,
  style,
  body: typeof shape === 'string' ? { shape } : shape,
  colors,
  ...face,
  ...more,
});

export const CATALOG = [
  // ---------------------------------------------------------------- Animals
  M('mochi-cat', 'Mochi Cat', 'Animals', 'clay', 'mochi', c('#fbe9d6', '#f2a15f', '#fffaf3'), { eyes: 'dot', mouth: 'cat', ears: 'cat' }, { pattern: ['cap'], extras: ['cheeks', 'whiskers', 'paws'] }),
  M('bao-bear', 'Bao Bear', 'Animals', 'fur', 'round', c('#b07a52', '#6b4430', '#f1d7b8'), { eyes: 'dot', mouth: 'smile', ears: 'bear' }, { pattern: ['muzzle', 'belly'], extras: ['nose', 'arms', 'feet'], colorsNote: 'muzzle uses accent' }),
  M('pip-bunny', 'Pip', 'Animals', 'plush', 'egg', c('#ffd6e3', '#ff9fbd', '#fff3f7'), { eyes: 'dot', mouth: 'buck', ears: 'bunny' }, { pattern: ['belly'], extras: ['cheeks', 'pinknose', 'tail', 'feet'], floppyEar: true }),
  M('hoppy', 'Hoppy', 'Animals', 'puffy', 'wide', c('#8fd16a', '#4f9a3c', '#e9f7c9'), { eyes: 'frog', mouth: 'bigsmile', ears: 'none' }, { pattern: ['belly'], extras: ['cheeks', 'feet'] }),
  M('oinky', 'Oinky', 'Animals', 'vinyl', 'round', c('#ffb3c6', '#ff8aa8', '#ffd9e3'), { eyes: 'dot', mouth: 'snout', ears: 'cat', earColor: 'accent' }, { extras: ['cheeks', 'feet', 'longtail'], mouthY: -0.08 }),
  M('chirp', 'Chirp', 'Animals', 'fur', 'egg', c('#ffd84d', '#ffb02e', '#fff2b0'), { eyes: 'dot', mouth: 'beak', ears: 'tuft' }, { pattern: ['belly'], extras: ['wings', 'feet', 'cheeks'], mouthY: 0.0 }),
  M('hoot', 'Hoot', 'Animals', 'plush', 'egg', c('#9b7a5c', '#6e543f', '#f0dcc0'), { eyes: 'big', mouth: 'beak', ears: 'horns', hornColor: 'body' }, { pattern: ['belly'], extras: ['wings', 'feet', 'glasses'], eyeGap: 0.33, eyeY: 0.2, mouthY: 0.02, beakColor: '#ffb347' }),
  M('kit-fox', 'Kit', 'Animals', 'fur', 'round', c('#ff8f4a', '#3a2a2a', '#fff4e8'), { eyes: 'dot', mouth: 'cat', ears: 'fox', innerColor: 'belly' }, { pattern: ['mask'], extras: ['nose', 'foxtail', 'paws'] }),
  M('bamboo', 'Bamboo', 'Animals', 'fur', 'round', c('#f8f7f2', '#25222a', '#ffffff'), { eyes: 'dot', mouth: 'smile', ears: 'bear', earColor: 'accent', innerColor: 'accent' }, { extras: ['patches', 'nose', 'arms', 'feet'], eyeSize: 0.9 }),
  M('waddle', 'Waddle', 'Animals', 'vinyl', 'tall', c('#2f3a5f', '#ff9f3a', '#fbfbfb'), { eyes: 'dot', mouth: 'beak', ears: 'none' }, { pattern: ['face', 'belly'], extras: ['wings', 'feet', 'cheeks'], wingColor: 'body', mouthY: 0.0, beakColor: '#ff9f3a' }),
  M('squeak', 'Squeak', 'Animals', 'clay', 'pear', c('#c9c4cf', '#a49dab', '#f3eef5'), { eyes: 'dot', mouth: 'cat', ears: 'mouse' }, { pattern: ['belly'], extras: ['pinknose', 'whiskers', 'longtail', 'cheeks'] }),
  M('biscuit', 'Biscuit', 'Animals', 'fur', 'bean', c('#e0b27a', '#8a5a36', '#fff0d9'), { eyes: 'dot', mouth: 'tongue', ears: 'floppy', earColor: 'accent' }, { pattern: ['mask'], extras: ['nose', 'arms', 'feet', 'tail'] }),
  M('gumleaf', 'Gumleaf', 'Animals', 'plush', 'round', c('#9fa7b3', '#6f7783', '#eef0f3'), { eyes: 'sleepy', mouth: 'smile', ears: 'koala' }, { pattern: ['belly'], extras: ['bignose', 'arms', 'cheeks'] }),
  M('nibbles', 'Nibbles', 'Animals', 'fur', 'wide', c('#f3a65a', '#ffffff', '#fff6ea'), { eyes: 'dot', mouth: 'buck', ears: 'round' }, { pattern: ['mask', 'bottom'], extras: ['pinknose', 'cheeks', 'paws'] }),
  M('blubber', 'Blubber', 'Animals', 'soft', 'loaf', c('#a9b9c9', '#7f93a8', '#e8eef4'), { eyes: 'dot', mouth: 'cat', ears: 'none' }, { pattern: ['belly'], extras: ['nose', 'whiskers', 'fins', 'cheeks'] }),
  M('inky', 'Inky', 'Animals', 'jelly', 'bell', c('#b48cff', '#7c4dff', '#efe4ff'), { eyes: 'big', mouth: 'o', ears: 'none' }, { extras: ['tentacles', 'cheeks', 'freckles'], freckleColor: 'belly', body: { shape: 'bell', flat: 0.1 } }),
  M('axel', 'Axel', 'Animals', 'jelly', 'wide', c('#ffb6d5', '#ff6fa8', '#fff0f6'), { eyes: 'dot', mouth: 'bigsmile', ears: 'gills' }, { extras: ['cheeks', 'paws', 'longtail'] }),
  M('tiggy', 'Tiggy', 'Animals', 'fur', 'round', c('#ff9a3d', '#2c2122', '#fff7ec'), { eyes: 'dot', mouth: 'cat', ears: 'cat', innerColor: 'belly' }, { pattern: ['stripes', 'mask'], extras: ['pinknose', 'whiskers', 'paws'] }),
  M('moo', 'Moo', 'Animals', 'clay', 'wide', c('#fbfaf7', '#2b2630', '#ffc7d1'), { eyes: 'dot', mouth: 'snout', ears: 'horns', hornColor: '#f6e7c8' }, { pattern: ['spots'], spotCount: 22, snoutColor: 'belly', extras: ['cheeks', 'feet'], mouthY: -0.12 }),
  M('bleat', 'Bleat', 'Animals', 'fur', 'puff', c('#fbf8f1', '#3b3340', '#3b3340'), { eyes: 'dot', mouth: 'cat', ears: 'sheep', earColor: 'accent' }, { pattern: ['face'], extras: ['cheeks', 'feet'], eyeY: 0.06, mouthY: -0.16 }),
  M('quack', 'Quack', 'Animals', 'puffy', 'round', c('#ffe36e', '#ff9b2f', '#fff6c8'), { eyes: 'dot', mouth: 'duckbill', ears: 'tuft' }, { extras: ['wings', 'feet', 'cheeks'], wingColor: 'body', mouthY: -0.06, beakColor: '#ff9b2f' }),
  M('rascal', 'Rascal', 'Animals', 'fur', 'round', c('#9a9aa3', '#2d2b33', '#f2f2f4'), { eyes: 'dot', mouth: 'cat', ears: 'cat', innerColor: 'accent' }, { pattern: ['mask'], extras: ['patches', 'nose', 'longtail', 'paws'] }),
  M('rex', 'Rex', 'Animals', 'vinyl', 'tall', c('#7ed46b', '#3f8f45', '#e6f8c8'), { eyes: 'dot', mouth: 'fang', ears: 'none' }, { pattern: ['belly'], extras: ['spikes', 'arms', 'feet', 'longtail'] }),
  M('splash', 'Splash', 'Animals', 'soft', 'loaf', c('#6fb6ff', '#3e7fd6', '#eaf5ff'), { eyes: 'dot', mouth: 'smile', ears: 'none' }, { pattern: ['belly'], extras: ['fins', 'cheeks', 'bubble'] }),
  M('chomp', 'Chomp', 'Animals', 'vinyl', 'drop', c('#8aa6c1', '#5f7d99', '#f4f8fb'), { eyes: 'dot', mouth: 'grin', ears: 'none' }, { pattern: ['belly'], extras: ['fin', 'fins'] }),
  M('batty', 'Batty', 'Animals', 'plush', 'round', c('#6c5a8e', '#463a63', '#d8cdea'), { eyes: 'big', mouth: 'fang', ears: 'bat', innerColor: 'belly' }, { extras: ['batwings', 'cheeks', 'feet'] }),
  M('hedgy', 'Hedgy', 'Animals', 'fur', 'pear', c('#7a5a45', '#4f3a2d', '#f3dcc0'), { eyes: 'dot', mouth: 'cat', ears: 'round' }, { pattern: ['mask'], extras: ['nose', 'paws', 'cheeks'] }),
  M('leo', 'Leo', 'Animals', 'fur', 'round', c('#ffcd5c', '#d9822b', '#fff1c7'), { eyes: 'dot', mouth: 'cat', ears: 'round' }, { pattern: ['muzzle'], extras: ['mane', 'nose', 'crown', 'paws'], colors2: true }),
  M('bongo', 'Bongo', 'Animals', 'clay', 'round', c('#9b6a4a', '#f3cfa6', '#f3cfa6'), { eyes: 'dot', mouth: 'bigsmile', ears: 'mouse', innerColor: 'belly' }, { pattern: ['mask'], extras: ['nose', 'arms', 'longtail'] }),
  M('buzzy', 'Buzzy', 'Animals', 'puffy', 'egg', c('#ffd33d', '#2a2430', '#fff3b8'), { eyes: 'big', mouth: 'smile', ears: 'antenna' }, { pattern: ['bands'], extras: ['fairywings', 'cheeks'] }),
  M('dotty', 'Dotty', 'Animals', 'vinyl', 'dome', c('#ff4b55', '#25212b', '#25212b'), { eyes: 'dot', mouth: 'smile', ears: 'antenna' }, { pattern: ['spots'], extras: ['cheeks'], spotCount: 9, eyeY: 0.1 }),
  M('sparkle-uni', 'Sparkle', 'Animals', 'puffy', 'round', c('#fff7fb', '#c9a7ff', '#ffe1f0'), { eyes: 'sparkle', mouth: 'smile', ears: 'unicorn' }, { extras: ['cheeks', 'mane', 'feet'], maneColor: 'accent', eyeY: 0.1 }),
  M('ember', 'Ember', 'Animals', 'clay', 'pear', c('#ff6b4a', '#ffc04a', '#ffe0b8'), { eyes: 'big', mouth: 'fang', ears: 'horns' }, { pattern: ['belly'], extras: ['batwings', 'spikes', 'longtail', 'feet'], wingColor: 'accent' }),
  M('ottie', 'Ottie', 'Animals', 'fur', 'bean', c('#9a6a48', '#6e4a34', '#f3dcc3'), { eyes: 'dot', mouth: 'cat', ears: 'round' }, { pattern: ['mask'], extras: ['nose', 'whiskers', 'paws'] }),
  M('fawn', 'Fawn', 'Animals', 'plush', 'egg', c('#d89a63', '#fff3e4', '#fff3e4'), { eyes: 'big', mouth: 'smile', ears: 'cat', innerColor: 'belly' }, { pattern: ['spots', 'belly'], extras: ['nose', 'tail', 'feet'], spotCount: 14 }),
  M('lolo', 'Lolo', 'Animals', 'fur', 'tall', c('#f5ead6', '#c9a27a', '#fffaf0'), { eyes: 'sleepy', mouth: 'cat', ears: 'bunny' }, { extras: ['tuft-skip', 'cheeks', 'feet', 'scarf'], scarfColor: '#ff7aa2' }),
  M('frost', 'Frost', 'Animals', 'fur', 'round', c('#f4f8fb', '#bcd3e6', '#ffffff'), { eyes: 'dot', mouth: 'smile', ears: 'bear' }, { extras: ['nose', 'arms', 'feet', 'scarf'], scarfColor: '#5aa7ff' }),
  M('rusty', 'Rusty', 'Animals', 'fur', 'round', c('#d9672e', '#4a2a22', '#fff5ea'), { eyes: 'dot', mouth: 'cat', ears: 'cat', innerColor: 'belly' }, { pattern: ['mask'], extras: ['nose', 'foxtail', 'paws'], tailColor: 'body' }),
  M('pugsy', 'Pugsy', 'Animals', 'plush', 'wide', c('#e9cfa8', '#4a3a36', '#f7e6cc'), { eyes: 'big', mouth: 'tongue', ears: 'floppy', earColor: 'accent' }, { pattern: ['muzzle'], extras: ['nose', 'paws', 'tail'] }),
  M('tweet', 'Tweet', 'Animals', 'clay', 'round', c('#6cc3ff', '#ffb84d', '#e9f7ff'), { eyes: 'dot', mouth: 'beak', ears: 'tuft' }, { pattern: ['belly'], extras: ['wings', 'feet', 'cheeks'], wingColor: 'body', tuftColor: 'body', mouthY: 0.0, beakColor: '#ffb84d' }),
  M('shelby', 'Shelby', 'Animals', 'clay', 'round', c('#a5d67a', '#7a5638', '#eaf6d5'), { eyes: 'dot', mouth: 'smile', ears: 'none' }, { extras: ['shell', 'paws', 'cheeks'] }),
  M('purrito', 'Purrito', 'Animals', 'soft', 'loaf', c('#5a5560', '#f5f2ee', '#f5f2ee'), { eyes: 'happy', mouth: 'cat', ears: 'cat' }, { pattern: ['muzzle', 'bottom'], extras: ['pinknose', 'whiskers', 'longtail'] }),

  // ------------------------------------------------------------------- Food
  M('mochi', 'Mochi', 'Food', 'soft', 'mochi', c('#fff8f2', '#ffd0dc', '#ffffff'), { eyes: 'happy', mouth: 'smile' }, { extras: ['cheeks'] }),
  M('dumpy', 'Dumpy', 'Food', 'clay', 'dome', c('#f8ecd8', '#e8d3b2', '#fff8ec'), { eyes: 'dot', mouth: 'smile', ears: 'tuft', tuftColor: 'body' }, { extras: ['cheeks'] }),
  M('onigiri', 'Onigiri', 'Food', 'clay', 'tri', c('#fbfaf6', '#1f3a2e', '#ffffff'), { eyes: 'happy', mouth: 'smile' }, { pattern: ['band'], extras: ['cheeks'] }),
  M('peachy', 'Peachy', 'Food', 'puffy', 'heart', c('#ffb38a', '#ff7f8f', '#ffe0c8'), { eyes: 'dot', mouth: 'smile' }, { pattern: ['gradient'], extras: ['stem', 'cheeks'], body: { shape: 'round' } }),
  M('applo', 'Applo', 'Food', 'vinyl', 'round', c('#ff4d5e', '#c8243a', '#ffd6db'), { eyes: 'dot', mouth: 'smile' }, { extras: ['stem', 'cheeks'] }),
  M('sunny-egg', 'Sunny', 'Food', 'soft', 'egg', c('#fffaf0', '#ffc93c', '#ffffff'), { eyes: 'sleepy', mouth: 'smile' }, { extras: ['cheeks', 'feet'], feetColor: 'accent' }),
  M('berry', 'Berry', 'Food', 'clay', 'drop', c('#ff4560', '#ffe066', '#ffd0d8'), { eyes: 'dot', mouth: 'smile', ears: 'leafcrown' }, { extras: ['freckles', 'cheeks'], freckleColor: 'accent', freckleCount: 40, body: { shape: 'drop', flip: true } }),
  M('avo', 'Avo', 'Food', 'clay', 'pear', c('#5a8f3a', '#d8e88a', '#d8e88a'), { eyes: 'dot', mouth: 'smile' }, { pattern: ['mask-skip', 'belly'], extras: ['seed', 'cheeks', 'arms'], body: { shape: 'pear', flat: 0.25 }, eyeY: 0.3, mouthY: 0.15 }),
  M('flan', 'Flan', 'Food', 'jelly', 'can', c('#ffd25e', '#a0522d', '#fff1c0'), { eyes: 'happy', mouth: 'cat' }, { pattern: ['twotone'], extras: ['cherry', 'cheeks'], capOffset: -0.25 }),
  M('toasty', 'Toasty', 'Food', 'soft', 'cube', c('#f3d29b', '#b9773d', '#fff0d0'), { eyes: 'dot', mouth: 'smile' }, { pattern: ['cap'], extras: ['cheeks', 'arms', 'feet'], feetColor: 'accent' }),
  M('marsh', 'Marsh', 'Food', 'soft', 'can', c('#fff5f8', '#ffd3e0', '#ffffff'), { eyes: 'happy', mouth: 'o' }, { extras: ['cheeks'] }),
  M('scoop', 'Scoop', 'Food', 'puffy', 'round', c('#ffb7d0', '#fff3e6', '#ffffff'), { eyes: 'happy', mouth: 'tongue' }, { extras: ['drips', 'cherry', 'cheeks'] }),
  M('gummy', 'Gummy', 'Food', 'jelly', 'bear-skip', c('#7ee081', '#3bb54a', '#d9ffd6'), { eyes: 'dot', mouth: 'smile', ears: 'round' }, { extras: ['arms', 'feet', 'cheeks'], body: { shape: 'pear' } }),
  M('zesty', 'Zesty', 'Food', 'vinyl', 'egg', c('#ffe14d', '#f5b800', '#fff7c2'), { eyes: 'wink', mouth: 'bigsmile' }, { extras: ['leaf-skip', 'stem', 'cheeks'], body: { shape: 'egg', w: 1.1, h: 0.95 } }),
  M('brock', 'Brock', 'Food', 'clay', 'puff', c('#4caf50', '#a5d66a', '#c8e6a0'), { eyes: 'dot', mouth: 'smile' }, { extras: ['cheeks', 'arms'], pattern: ['bottom'], body: { shape: 'puff' } }),
  M('shroom', 'Shroom', 'Food', 'clay', 'mushroom', c('#fff3e3', '#ff4f4f', '#ffffff'), { eyes: 'dot', mouth: 'smile' }, { pattern: ['cap', 'topspots'], extras: ['cheeks'], eyeY: -0.12, mouthY: -0.32, eyeGap: 0.26, capOffset: 0.02 }),
  M('perry', 'Perry', 'Food', 'soft', 'pear', c('#c8e05a', '#8bb03a', '#f2f8c8'), { eyes: 'dot', mouth: 'smile' }, { extras: ['stem', 'cheeks'] }),
  M('tofu', 'Tofu', 'Food', 'soft', 'cube', c('#fbf9f2', '#e9e2cf', '#ffffff'), { eyes: 'line', mouth: 'cat' }, { extras: ['cheeks'] }),
  M('chip', 'Chip', 'Food', 'clay', 'mochi', c('#d8a26b', '#5a3a26', '#f3d0a5'), { eyes: 'dot', mouth: 'bigsmile' }, { pattern: ['spots'], spotCount: 14, extras: ['cheeks'] }),
  M('jellybean', 'Jelly Bean', 'Food', 'jelly', 'bean', c('#ff7ab6', '#ff3d8b', '#ffd3e8'), { eyes: 'happy', mouth: 'smile' }, { extras: ['cheeks', 'arms'], body: { shape: 'bean', w: 1.1 } }),
  M('cupcake', 'Cupcake', 'Food', 'puffy', 'dome', c('#ffd1e8', '#b6845a', '#fff0f8'), { eyes: 'big', mouth: 'smile' }, { pattern: ['bottom'], extras: ['cherry', 'freckles', 'cheeks'], freckleColor: '#7ad1ff', eyeY: 0.22, mouthY: 0.05 }),
  M('boba', 'Boba', 'Food', 'jelly', 'pill', c('#e7c9a9', '#3a2a28', '#fff2e2'), { eyes: 'dot', mouth: 'smile' }, { extras: ['freckles', 'cheeks'], freckleColor: 'accent', freckleCount: 30 }),

  // ----------------------------------------------------------------- Nature
  M('nimbus', 'Nimbus', 'Nature', 'puffy', 'cloud', c('#ffffff', '#d7e7ff', '#ffffff'), { eyes: 'sleepy', mouth: 'smile' }, { extras: ['cheeks'] }),
  M('drizzle', 'Drizzle', 'Nature', 'puffy', 'cloud', c('#a7b4c6', '#6d7d94', '#e2e8f0'), { eyes: 'dot', mouth: 'o' }, { extras: ['sweat', 'cheeks'] }),
  M('fluff', 'Fluff', 'Nature', 'fur', 'puff', c('#fdfdff', '#cfe3ff', '#ffffff'), { eyes: 'happy', mouth: 'smile' }, { extras: ['cheeks'] }),
  M('twinkle', 'Twinkle', 'Nature', 'vinyl', 'star', c('#ffd63d', '#ff9f1c', '#fff4b8'), { eyes: 'happy', mouth: 'smile' }, { extras: ['cheeks'] }),
  M('sol', 'Sol', 'Nature', 'puffy', 'round', c('#ffb627', '#ff7b00', '#ffe08a'), { eyes: 'none', mouth: 'bigsmile' }, { extras: ['rays', 'shades', 'cheeks'] }),
  M('luna', 'Luna', 'Nature', 'clay', 'moon', c('#fff1b8', '#e6cf7a', '#fffbe6'), { eyes: 'sleepy', mouth: 'smile' }, { extras: ['nightcap', 'cheeks'], hatColor: '#7a8cff', eyeGap: 0.18, face: 0.85 }),
  M('droplet', 'Droplet', 'Nature', 'jelly', 'drop', c('#7ec8ff', '#3a9bff', '#e2f4ff'), { eyes: 'big', mouth: 'smile' }, { extras: ['cheeks'] }),
  M('flicker', 'Flicker', 'Nature', 'jelly', 'flame', c('#ff5a2e', '#ffd040', '#fff3a0'), { eyes: 'dot', mouth: 'bigsmile' }, { pattern: ['gradient'], extras: ['cheeks'], colorsFlip: true }),
  M('sprouty', 'Sprouty', 'Nature', 'clay', 'round', c('#b5e07a', '#6fb33f', '#eaf7d0'), { eyes: 'dot', mouth: 'smile', ears: 'sprout' }, { extras: ['cheeks', 'feet'] }),
  M('spiky', 'Spiky', 'Nature', 'clay', 'peanut', c('#5fb36a', '#fff6d0', '#a9dd8f'), { eyes: 'dot', mouth: 'smile' }, { extras: ['freckles', 'flower', 'arms'], freckleColor: 'accent', flowerColor: '#ff6fa8' }),
  M('pebble', 'Pebble', 'Nature', 'clay', 'blob', c('#a7a2a0', '#7d7774', '#d6d2cf'), { eyes: 'sleepy', mouth: 'flat' }, { extras: ['cheeks'] }),
  M('flurry', 'Flurry', 'Nature', 'soft', 'peanut', c('#f7fbff', '#ff8a3d', '#ffffff'), { eyes: 'dot', mouth: 'smile' }, { extras: ['carrot', 'scarf', 'beanie', 'cheeks'], scarfColor: '#e8414f', hatColor: '#3a6fd8' }),
  M('orbit', 'Orbit', 'Nature', 'vinyl', 'round', c('#9b7bff', '#ffc75a', '#e4dcff'), { eyes: 'sparkle', mouth: 'smile' }, { extras: ['ring', 'cheeks', 'freckles'], freckleColor: 'belly' }),
  M('gem', 'Gem', 'Nature', 'jelly', 'gem', c('#6be3ff', '#2bb7e8', '#e6fbff'), { eyes: 'dot', mouth: 'smile' }, { extras: ['cheeks'], eyeY: 0.0, mouthY: -0.2, body: { shape: 'gem', flat: 0 } }),
  M('petal', 'Petal', 'Nature', 'soft', 'round', c('#ffe066', '#ff8fb8', '#fff6c8'), { eyes: 'happy', mouth: 'smile' }, { extras: ['petals', 'cheeks'], body: { shape: 'round', d: 0.7 } }),
  M('acorn', 'Acorn', 'Nature', 'clay', 'egg', c('#d69a5a', '#7a5032', '#f3d2a8'), { eyes: 'dot', mouth: 'smile' }, { pattern: ['cap'], extras: ['stem-skip', 'cheeks'], capOffset: 0.15 }),
  M('blossom', 'Blossom', 'Nature', 'puffy', 'blossom', c('#ffb3d1', '#ff6fa8', '#fff0f6'), { eyes: 'happy', mouth: 'smile' }, { extras: ['cheeks'] }),
  M('clover', 'Clover', 'Nature', 'clay', 'flower', c('#6dd36d', '#3f9a3f', '#dfffd6'), { eyes: 'dot', mouth: 'cat' }, { extras: ['cheeks'] }),

  // --------------------------------------------------------------- Monsters
  M('blobby', 'Blobby', 'Monsters', 'jelly', 'blob', c('#8cf26a', '#3fbf3f', '#e4ffd6'), { eyes: 'cyclops', mouth: 'fang' }, { extras: ['cheeks'] }),
  M('gloop', 'Gloop', 'Monsters', 'jelly', 'dome', c('#c58bff', '#8f4dff', '#f2e4ff'), { eyes: 'big', mouth: 'tongue' }, { extras: ['drips', 'freckles'], freckleColor: 'belly' }),
  M('fuzz', 'Fuzz', 'Monsters', 'fur', 'round', c('#5aa9ff', '#ffe08a', '#d6ebff'), { eyes: 'mixed', mouth: 'teeth', ears: 'horns' }, { extras: ['arms', 'feet'], feetColor: 'body' }),
  M('grumble', 'Grumble', 'Monsters', 'clay', 'wide', c('#ff6b6b', '#ffe3a8', '#ffd0d0'), { eyes: 'angry', mouth: 'fang', ears: 'horns' }, { extras: ['mustache', 'arms', 'feet'], feetColor: 'body' }),
  M('boo', 'Boo', 'Monsters', 'soft', 'ghost', c('#ffffff', '#e6ecff', '#ffffff'), { eyes: 'oval', mouth: 'o' }, { extras: ['cheeks', 'wave'], body: { shape: 'ghost', flat: 0 } }),
  M('spook', 'Spook', 'Monsters', 'jelly', 'ghost', c('#b9a7ff', '#7c5cff', '#efeaff'), { eyes: 'oval', mouth: 'tongue' }, { extras: ['cheeks', 'arms'], body: { shape: 'ghost', flat: 0 } }),
  M('zib', 'Zib', 'Monsters', 'vinyl', 'bean', c('#8df07c', '#4fc24f', '#e2ffd6'), { eyes: 'oval', mouth: 'smile', ears: 'antenna' }, { extras: ['arms', 'cheeks'], eyeSize: 1.5, eyeGap: 0.32 }),
  M('zorp', 'Zorp', 'Monsters', 'puffy', 'round', c('#c48bff', '#ff74c8', '#f2e2ff'), { eyes: 'cyclops', mouth: 'wavy', ears: 'antenna1' }, { extras: ['feet', 'freckles'], freckleColor: 'accent' }),
  M('yeti', 'Yeti', 'Monsters', 'fur', 'tall', c('#f3f6fa', '#9fb4c8', '#cfe0ef'), { eyes: 'dot', mouth: 'teeth', ears: 'horns', hornColor: '#bfa6ff' }, { pattern: ['mask'], extras: ['arms', 'feet'], feetColor: 'belly' }),
  M('impy', 'Impy', 'Monsters', 'vinyl', 'round', c('#ff4d4d', '#2a1f28', '#ffb0b0'), { eyes: 'big', mouth: 'fang', ears: 'devil' }, { extras: ['longtail', 'batwings', 'cheeks'] }),
  M('mumble', 'Mumble', 'Monsters', 'fur', 'round', c('#ff9ecb', '#ff5fa8', '#ffe0ef'), { eyes: 'sleepy', mouth: 'flat', ears: 'antenna' }, { extras: ['feet', 'arms'], feetColor: 'body' }),
  M('chompers', 'Chompers', 'Monsters', 'clay', 'wide', c('#6fd18c', '#2f8f5a', '#e4ffe8'), { eyes: 'big', mouth: 'teeth' }, { extras: ['spikes', 'arms', 'feet'], eyeSize: 1.15 }),
  M('wisp', 'Wisp', 'Monsters', 'jelly', 'flame', c('#b8f0ff', '#7fd6ff', '#ffffff'), { eyes: 'sleepy', mouth: 'smile' }, { extras: ['halo', 'cheeks'] }),
  M('nugget', 'Nugget', 'Monsters', 'fur', 'round', c('#ffae5c', '#ff7a2e', '#ffe2c2'), { eyes: 'big', mouth: 'smile' }, { extras: ['feet'], feetColor: 'accent', eyeSize: 1.2, body: { shape: 'round', w: 0.85, h: 0.85, d: 0.85 } }),
  M('scruff', 'Scruff', 'Monsters', 'fur', 'cube', c('#8e8a99', '#5a5566', '#d2cfd9'), { eyes: 'x', mouth: 'wavy', ears: 'horns' }, { extras: ['feet', 'bandaid'], feetColor: 'body' }),
  M('dizzy', 'Dizzy', 'Monsters', 'puffy', 'blob', c('#7ef0d2', '#2fc6a2', '#ddfff5'), { eyes: 'spiral', mouth: 'wavy' }, { extras: ['sweat', 'feet'] }),

  // ----------------------------------------------------------------- Shapes
  M('cubby', 'Cubby', 'Shapes', 'puffy', 'cube', c('#4361ee', '#2d47c4', '#dfe5ff', '#ffffff'), { eyes: 'oval', mouth: 'none' }, { eyeGap: 0.22 }),
  M('starla', 'Starla', 'Shapes', 'clay', 'sparkle', c('#ffcf4a', '#ff9f1c', '#fff2b0'), { eyes: 'dot', mouth: 'smile' }, { extras: ['cheeks'], face: 0.9 }),
  M('burst', 'Burst', 'Shapes', 'vinyl', 'burst', c('#ff7a45', '#d94b1c', '#ffd8c4'), { eyes: 'happy', mouth: 'bigsmile' }, { extras: ['cheeks'] }),
  M('lovey', 'Lovey', 'Shapes', 'puffy', 'heart', c('#ff5c8a', '#ff2e6c', '#ffd0de'), { eyes: 'heart', mouth: 'smile' }, { extras: ['cheeks'], cheek: '#ffffff' }),
  M('hexie', 'Hexie', 'Shapes', 'soft', 'hex', c('#ffd166', '#f4a300', '#fff3c4'), { eyes: 'dot', mouth: 'cat' }, { extras: ['cheeks', 'feet'] }),
  M('pillow', 'Pillow', 'Shapes', 'plush', 'mochi', c('#c9b8ff', '#8f7bff', '#efeaff'), { eyes: 'sleepy', mouth: 'o' }, { extras: ['nightcap', 'cheeks'], hatColor: 'accent' }),
  M('pip-pill', 'Pill', 'Shapes', 'vinyl', 'pill', c('#ff6f91', '#ffffff', '#ffd1dc'), { eyes: 'dot', mouth: 'smile' }, { pattern: ['bottom-skip', 'twotone'], extras: ['arms', 'cheeks'], capOffset: -0.12 }),
  M('trio', 'Trio', 'Shapes', 'clay', 'tri', c('#7bdff2', '#3aa6c4', '#e6fbff'), { eyes: 'star', mouth: 'smile' }, { extras: ['cheeks', 'feet'] }),
  M('bloop', 'Bloop', 'Shapes', 'soft', 'round', c('#8ec5ff', '#4b8fe8', '#e8f3ff'), { eyes: 'dot', mouth: 'smile' }, { extras: ['cheeks', 'wave'] }),
  M('bell', 'Ding', 'Shapes', 'vinyl', 'bell', c('#ffcc33', '#e0a100', '#fff1b3'), { eyes: 'happy', mouth: 'o' }, { extras: ['bow', 'cheeks'], bowColor: '#e8414f' }),
  M('peanut', 'Nutty', 'Shapes', 'clay', 'peanut', c('#e7b98a', '#c08a5a', '#f7dcbc'), { eyes: 'dot', mouth: 'smile' }, { extras: ['arms', 'cheeks'] }),
  M('loafy', 'Loafy', 'Shapes', 'plush', 'loaf', c('#ffe2a8', '#e0a050', '#fff4da'), { eyes: 'happy', mouth: 'cat' }, { pattern: ['cap'], extras: ['cheeks'] }),

  // ----------------------------------------------------------------- Things
  M('bolt', 'Bolt', 'Things', 'vinyl', 'cube', c('#b8c2cc', '#ff5a5f', '#e6ebf0', '#7df9ff'), { eyes: 'oval', mouth: 'flat', ears: 'antenna1' }, { extras: ['screen', 'arms', 'feet', 'badge'], eyeY: 0.12, feetColor: 'body' }),
  M('lucky', 'Lucky', 'Things', 'vinyl', 'cube', c('#fbfbfb', '#e8414f', '#ffffff'), { eyes: 'dot', mouth: 'smile' }, { pattern: ['spots'], spotCount: 16, extras: ['cheeks'] }),
  M('glim', 'Glim', 'Things', 'jelly', 'pear', c('#fff2a0', '#9aa3ad', '#ffffff'), { eyes: 'happy', mouth: 'smile' }, { pattern: ['bottom'], extras: ['cheeks'], body: { shape: 'pear', flip: true } }),
  M('presto', 'Presto', 'Things', 'vinyl', 'cube', c('#ff5a6e', '#ffd23f', '#ffe0e5'), { eyes: 'dot', mouth: 'bigsmile' }, { pattern: ['ribbon'], extras: ['bow', 'cheeks'], bowColor: 'accent' }),
  M('bounce', 'Bounce', 'Things', 'puffy', 'round', c('#ff8a3d', '#7a3a14', '#ffd2b0'), { eyes: 'big', mouth: 'bigsmile' }, { pattern: ['belt'], extras: ['cheeks', 'feet'] }),
  M('party', 'Party', 'Things', 'clay', 'round', c('#7ad1ff', '#ff5fa8', '#e6f6ff'), { eyes: 'happy', mouth: 'grin' }, { extras: ['hat', 'freckles', 'cheeks'], freckleColor: '#ffd23f', freckleCount: 30 }),
  M('canny', 'Canny', 'Things', 'vinyl', 'can', c('#e8414f', '#ffffff', '#ffd0d4'), { eyes: 'dot', mouth: 'smile' }, { pattern: ['belt'], extras: ['cheeks', 'arms'] }),
  M('teacup', 'Sippy', 'Things', 'soft', 'dome', c('#a8e6cf', '#ffffff', '#e8fff5'), { eyes: 'sleepy', mouth: 'smile' }, { pattern: ['belt'], extras: ['cheeks', 'flower'] }),
  M('beep', 'Beep', 'Things', 'puffy', 'can', c('#9ae6b4', '#2f855a', '#e6fff0', '#1f2f26'), { eyes: 'oval', mouth: 'flat', ears: 'antenna' }, { extras: ['arms', 'feet', 'badge'], feetColor: 'accent' }),
];

// Clean up helper flags that are only notes, and make sure ids are unique.
const seen = new Set();
for (const m of CATALOG) {
  if (seen.has(m.id)) throw new Error('Duplicate id ' + m.id);
  seen.add(m.id);
  if (m.extras) m.extras = m.extras.filter((e) => !e.endsWith('-skip'));
  if (m.pattern) m.pattern = [].concat(m.pattern).filter((e) => !e.endsWith('-skip'));
  if (!m.body?.shape || m.body.shape.endsWith('-skip')) m.body = { ...(m.body || {}), shape: 'round' };
}

export const CATEGORIES = [...new Set(CATALOG.map((m) => m.category))];
