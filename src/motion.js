// How each emotion moves. One pure function drives both the 2D wall and the 3D editor, so a mascot
// feels the same everywhere. Ideas from the OpenSES mascot: quick eased glances that overshoot a
// little and then hold, a blink as a glance starts, slow breathing, and nothing on a constant loop.
//
// motion(mood, t, seed) returns, all unitless:
//   x, y      body offset as a fraction of body height (y < 0 is up)
//   rot       lean in radians (positive leans right)
//   yaw       turn around the vertical axis in radians (0 faces you, PI shows the back)
//   sx, sy    squash and stretch
//   lx, ly    where the eyes look, -1..1
//   blink     0 open .. 1 closed (both eyes)
//   wink      0 open .. 1 closed (right eye only)
//   open      how open "closed-eye" moods are, 0..1 (sleepy peeking)
//   eye       eye size multiplier (heart beats, startle)
//   brow      0..1 how strongly brows show (angry, sad)
//   bits      little extras: [{ kind: 'heart' | 'z' | 'tear' | 'puff', x, y, a, s }] in face units

/** Deterministic 0..1 random from two integers. */
export function hash(a, b) {
  let h = (Math.imul(a | 0, 374761393) + Math.imul(b | 0, 668265263)) | 0;
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
}
const clamp01 = (v) => Math.max(0, Math.min(1, v));
const lerp = (a, b, k) => a + (b - a) * k;
const easeInOut = (k) => (k < 0.5 ? 2 * k * k : 1 - (-2 * k + 2) ** 2 / 2);
const easeOutBack = (k, s = 1.6) => 1 + (s + 1) * (k - 1) ** 3 + s * (k - 1) ** 2;
/** A 0..1..0 bump of length `dur` starting at `start`. */
const bump = (t, start, dur) => { const k = (t - start) / dur; return k < 0 || k > 1 ? 0 : Math.sin(k * Math.PI); };
const breathe = (t, period, amp) => Math.sin((t / period) * Math.PI * 2) * amp;

/**
 * Glances: every few seconds the eyes jump to a new spot (eased, with a small overshoot), the body
 * leans after them, and the mascot usually blinks as the glance starts. Every third glance comes home.
 */
function glances(t, seed, { every = 2.6, amp = [1, 0.5], snap = 0.32 } = {}) {
  const L = every * (0.8 + 0.5 * hash(seed, 1));
  const tt = t + hash(seed, 2) * L;
  const i = Math.floor(tt / L), local = tt - i * L;
  const at = (k) => (mod3(k + seed) === 0 ? [0, 0] : [(hash(seed, k * 7) * 2 - 1) * amp[0], (hash(seed, k * 7 + 3) * 2 - 1) * amp[1]]);
  const a = at(i - 1), b = at(i);
  const e = easeOutBack(clamp01(local / snap));
  let blink = hash(seed, i * 5 + 1) < 0.75 ? bump(local, 0, 0.16) : 0;
  if (hash(seed, i * 5 + 2) < 0.25) blink = Math.max(blink, bump(local, 0.22, 0.15)); // double blink now and then
  if (hash(seed, i * 5 + 3) < 0.35) blink = Math.max(blink, bump(local, L * 0.62, 0.16));
  return { lx: lerp(a[0], b[0], e), ly: lerp(a[1], b[1], e), blink, local, i, L, moving: local < snap };
}
const mod3 = (v) => ((v % 3) + 3) % 3;

/** A full turn (0 .. 2 PI) that takes `dur` seconds, starting at `start`; 0 before, 0 after. */
const spin = (c, start, dur) => { const k = (c - start) / dur; return k <= 0 || k >= 1 ? 0 : easeInOut(k) * Math.PI * 2; };
/** Turn to `angle`, hold, and come back: eased in over `inT`, held for `hold`, eased out over `inT`. */
const turnTo = (c, start, angle, inT, hold) => {
  const k = c - start;
  if (k <= 0 || k >= inT * 2 + hold) return 0;
  return angle * (k < inT ? easeInOut(k / inT) : k < inT + hold ? 1 : 1 - easeInOut((k - inT - hold) / inT));
};

const REST = { x: 0, y: 0, rot: 0, yaw: 0, sx: 1, sy: 1, lx: 0, ly: 0, blink: 0, wink: 0, open: 0, eye: 1, brow: 0, bits: [] };

export function motion(mood, t, seed = 1) {
  const m = { ...REST, bits: [] };
  const b = breathe(t + seed % 7, 3.6, 0.014);
  switch (mood) {
    case 'happy': {
      // Bouncy little hops with squash on landing, swaying side to side; eyes smiling and glancing.
      const P = 0.62 + 0.12 * hash(seed, 4);
      const ph = ((t + hash(seed, 5) * P) / P) % 1;
      const air = Math.sin(ph * Math.PI);
      const land = Math.max(0, 1 - Math.min(ph, 1 - ph) * 7);
      m.y = -air * 0.075;
      m.sy = 1 + air * 0.05 - land * 0.09;
      m.sx = 1 - air * 0.03 + land * 0.08;
      m.rot = Math.sin(((t + hash(seed, 6)) / P) * Math.PI) * 0.07;
      m.lx = Math.sin(t * 1.3 + seed) * 0.4;
      // It hops from side to side, facing where it goes, and every few seconds does a full happy spin in the air.
      const w = t * 0.8 + seed;
      m.x = Math.sin(w) * 0.07;
      m.yaw = Math.cos(w) * 0.45;
      const S = 5.5 + hash(seed, 30) * 3;
      const sc = (t + hash(seed, 31) * S) % S;
      const sp = spin(sc, 0, 0.75);
      if (sp) { m.yaw = sp; m.y -= bump(sc, 0, 0.75) * 0.07; m.sy += bump(sc, 0, 0.75) * 0.05; }
      break;
    }
    case 'love': {
      // Floating and swaying dreamily; heart eyes beat like a heart; small hearts rise.
      m.y = Math.sin(t * 1.7 + seed) * 0.025 - 0.01;
      m.rot = Math.sin(t * 0.9 + seed) * 0.09;
      m.sx = 1 - b * 0.6; m.sy = 1 + b;
      // Sways shyly from side to side, turning a little away and back.
      m.x = Math.sin(t * 0.9 + seed) * 0.04;
      m.yaw = Math.sin(t * 0.9 + seed + 0.6) * 0.4;
      const beat = (t + hash(seed, 7)) % 1.05;
      m.eye = 1 + Math.exp(-(((beat - 0.08) / 0.06) ** 2)) * 0.22 + Math.exp(-(((beat - 0.3) / 0.07) ** 2)) * 0.14;
      for (let k = 0; k < 3; k++) {
        const p = ((t * 0.42 + k / 3 + hash(seed, 8)) % 1);
        m.bits.push({ kind: 'heart', x: (k - 1) * 0.55 + Math.sin(p * 6 + k) * 0.12, y: -1.1 - p * 1.3, a: Math.sin(p * Math.PI), s: 0.55 + 0.35 * p });
      }
      break;
    }
    case 'surprised': {
      // Startle: a quick jump and stretch, eyes pop wide and dart, then a slow settle. Repeats with pauses.
      const C = 3.4 + hash(seed, 9) * 1.2;
      const c = (t + hash(seed, 10) * C) % C;
      const up = c < 0.14 ? easeOutBack(c / 0.14, 2.2) : Math.max(0, 1 - easeInOut(clamp01((c - 0.9) / 0.7)));
      m.y = -up * 0.08;
      m.sy = 1 + up * 0.08 - bump(c, 0, 0.1) * 0.08;
      m.sx = 1 - up * 0.05;
      m.eye = 1 + up * 0.18 + bump(c, 0.05, 0.2) * 0.12;
      m.lx = c > 0.2 && c < 1.4 ? (hash(seed, Math.floor(t * 7)) * 2 - 1) * 0.55 : 0;
      m.ly = -up * 0.2;
      m.blink = c > 1.8 ? bump(c, 2.2, 0.15) : 0;
      // After the jump it whips left, then right, looking for what startled it.
      const side = hash(seed, Math.floor((t + hash(seed, 10) * C) / C)) < 0.5 ? 1 : -1;
      m.yaw = side * (turnTo(c, 0.3, 0.75, 0.14, 0.3) - turnTo(c, 0.95, 0.75, 0.14, 0.3));
      m.x = -side * bump(c, 0, 0.5) * 0.03;
      break;
    }
    case 'sleepy': {
      // Slow deep breaths, head drooping and nodding; eyes closed, now and then peeking open; z's drift up.
      const deep = breathe(t + seed, 4.2, 1);
      m.sy = 1 + deep * 0.045;
      m.sx = 1 - deep * 0.03;
      const nodC = 6 + hash(seed, 11) * 3;
      const nod = bump((t + hash(seed, 12) * nodC) % nodC, 0, 1.4);
      m.rot = -0.1 + Math.sin(t * 0.5 + seed) * 0.04 - nod * 0.06;
      m.y = 0.012 + nod * 0.02;
      const peekC = 7 + hash(seed, 13) * 4;
      m.open = bump((t + hash(seed, 14) * peekC) % peekC, 0, 1.2) * 0.45;
      for (let k = 0; k < 2; k++) {
        const p = ((t * 0.3 + k / 2 + hash(seed, 15)) % 1);
        m.bits.push({ kind: 'z', x: 0.55 + p * 0.5, y: -0.9 - p * 1.1, a: Math.sin(p * Math.PI), s: 0.5 + p * 0.6 });
      }
      break;
    }
    case 'sad': {
      // Slumped and heavy, swaying slowly; a sigh every few seconds; eyes look down; a tear now and then.
      const C = 5 + hash(seed, 16) * 2;
      const c = (t + hash(seed, 17) * C) % C;
      const sigh = bump(c, 0.2, 1.6);
      m.sy = 0.955 - sigh * 0.035 + b * 0.5;
      m.sx = 1.03 + sigh * 0.02;
      m.y = 0.015;
      m.rot = Math.sin(t * 0.7 + seed) * 0.04;
      m.lx = Math.sin(t * 0.45 + seed) * 0.35;
      m.ly = 0.55 + sigh * 0.2;
      m.blink = bump(c, 2.6, 0.3);
      // Slowly turns away, as if it would rather not be seen, then comes back.
      const away = hash(seed, 32) < 0.5 ? 1 : -1;
      m.yaw = away * turnTo(c, 1.8, 0.85, 0.9, 1.1);
      m.x = away * turnTo(c, 1.8, 0.03, 0.9, 1.1);
      m.brow = 1;
      const tear = (c - 1.2) / 2.2;
      if (tear > 0 && tear < 1) m.bits.push({ kind: 'tear', x: -0.5, y: 0.35 + tear * 0.9, a: Math.sin(tear * Math.PI), s: 0.6 });
      break;
    }
    case 'angry': {
      // Trembling with tension, leaning in; a huff every couple of seconds with steam puffs; glaring.
      m.x = (hash(seed, Math.floor(t * 28)) - 0.5) * 0.012;
      const C = 1.9 + hash(seed, 18) * 0.8;
      const c = (t + hash(seed, 19) * C) % C;
      const huff = bump(c, 0, 0.35);
      m.sy = 0.97 - huff * 0.06;
      m.sx = 1.02 + huff * 0.07;
      m.y = 0.01;
      m.rot = Math.sin(t * 0.8 + seed) * 0.03;
      m.lx = Math.sin(t * 0.6 + seed) * 0.15;
      m.eye = 1 - huff * 0.1;
      // Stomps back and forth, facing the way it walks, and snaps around at each end.
      const W = 3.2 + hash(seed, 33) * 1.2;
      const wp = ((t + hash(seed, 34) * W) % W) / W; // 0..1 over one there-and-back
      const tri = wp < 0.5 ? wp * 4 - 1 : 3 - wp * 4; // -1..1..-1
      const dir = wp < 0.5 ? 1 : -1;
      const flip = Math.min(1, Math.min(wp % 0.5, 0.5 - (wp % 0.5)) * 14); // 0 right at the ends
      m.x += tri * 0.075;
      m.yaw = dir * 0.6 * flip;
      m.y += Math.abs(Math.sin(wp * Math.PI * 12)) * -0.012; // stomp
      m.brow = 1;
      if (c < 0.9) for (const s of [-1, 1]) {
        const p = c / 0.9;
        m.bits.push({ kind: 'puff', x: s * (1.05 + p * 0.35), y: -0.85 - p * 0.45, a: Math.sin(p * Math.PI), s: 0.45 + p * 0.5 });
      }
      break;
    }
    case 'wink': {
      // A playful lean, then a wink with a little hop; eyes glance sideways.
      const C = 2.4 + hash(seed, 20) * 1.2;
      const c = (t + hash(seed, 21) * C) % C;
      m.wink = c > 0.5 && c < 1.15 ? Math.sin(clamp01((c - 0.5) / 0.65) * Math.PI) ** 0.4 : 0;
      const hop = bump(c, 0.5, 0.32);
      m.y = -hop * 0.035;
      m.sy = 1 + hop * 0.03 + b;
      m.sx = 1 - hop * 0.02 - b * 0.6;
      m.rot = 0.08 + Math.sin(t * 1.1 + seed) * 0.03 + hop * 0.05;
      m.lx = 0.35;
      // Stands half turned away, then swings round to you for the wink.
      const facing = c > 0.3 && c < 1.5 ? easeInOut(clamp01(Math.min(c - 0.3, 1.5 - c) / 0.25)) : 0;
      m.yaw = -0.55 * (1 - facing);
      break;
    }
    default: {
      // Neutral idle: breathing, glancing around with a lean, blinking as glances start.
      const g = glances(t, seed);
      m.lx = g.lx; m.ly = g.ly; m.blink = g.blink;
      m.rot = g.lx * 0.05;
      m.x = g.lx * 0.012;
      // The body turns toward what it looks at; now and then it turns right around to look behind.
      m.yaw = g.lx * 0.4;
      const B = 11 + hash(seed, 35) * 8;
      const bc = (t + hash(seed, 36) * B) % B;
      const back = turnTo(bc, 0, Math.PI, 0.45, 0.9);
      if (back) { m.yaw = back * (hash(seed, 37) < 0.5 ? 1 : -1); m.blink = 0; }
      m.sx = 1 - b * 0.6; m.sy = 1 + b;
      if (g.moving) { const k = bump(g.local, 0, 0.32); m.sy -= k * 0.02; m.sx += k * 0.015; }
    }
  }
  return m;
}

/** A short reaction for hover or click: a hop with squash, played on top of any mood. */
export function hop(t) {
  if (t < 0 || t > 0.6) return null;
  const k = t / 0.6;
  const sq = k < 0.15 ? -0.08 * Math.sin((k / 0.15) * Math.PI) : 0.05 * Math.sin(k * Math.PI);
  return { y: -Math.sin(k * Math.PI) * 0.07, sx: 1 - sq * 0.6, sy: 1 + sq };
}
