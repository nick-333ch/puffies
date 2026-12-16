// Faces drawn in 2D, the way the OpenSES mascot draws them (@bible-strong/avatar-core, MIT):
// each eye is ONE thick stroke with round caps along a 3-point cubic curve. A vertical line reads as a
// bar, a bent line as a happy arch, a slanted line as sad. Every expression has the same structure,
// so eyes morph smoothly between them, and a blink is the line flattening for a moment.
//
// A path is 3 nodes of [x, y, inX, inY, outX, outY] (handles relative to the node), y pointing up,
// in face units. `wid` is the stroke width. Values below follow the library's expressions.

const P = (a) => a;
export const EXPR = {
  neutral: { wid: 0.13, path: P([0, -0.155, 0, 0, 0, 0.05167, 0, 0, 0, -0.05167, 0, 0.05167, 0, 0.155, 0, -0.05167, 0, 0]) },
  happy: { wid: 0.1305, path: P([0.16, -0.04, 0, 0, 0, 0.08837, 0, 0.12, 0.08837, 0, -0.08837, 0, -0.16, -0.04, 0, 0.08837, 0, 0]) },
  surprised: { wid: 0.21, path: P([0, -0.22, 0, 0, 0, 0.07333, 0, 0, 0, -0.07333, 0, 0.07333, 0, 0.22, 0, -0.07333, 0, 0]) },
  sad: { wid: 0.13, path: P([0.05634, -0.10595, 0, 0, -0.01878, 0.03532, 0, 0, 0.01878, -0.03532, -0.01878, 0.03532, -0.05634, 0.10595, 0.01878, -0.03532, 0, 0]) },
  sleepy: { wid: 0.13, path: P([-0.11, 0.025, 0, 0, 0.03667, -0.025, 0, -0.0125, -0.03667, 0, 0.03667, 0, 0.11, 0.025, -0.03667, -0.025, 0, 0]) },
  squint: { wid: 0.13, path: P([-0.12, 0, 0, 0, 0.04, 0, 0, 0, -0.04, 0, 0.04, 0, 0.12, 0, -0.04, 0, 0, 0]) },
};
// Angry: a short line slanting down toward the middle (mirrored per eye when drawn).
EXPR.angry = { wid: 0.14, path: P([-0.06, -0.08, 0, 0, 0.02, 0.027, 0, 0.02, -0.02, -0.027, 0.02, 0.027, 0.06, 0.12, -0.02, -0.027, 0, 0]) };

/**
 * A real blink: the eye keeps its angle and just gets shorter, down to a dot (the round caps stay).
 * Every y value of the path (nodes and handles) shrinks toward the eye's center.
 */
function blinkOf(e, k) {
  if (k <= 0) return e;
  const f = 1 - 0.92 * Math.min(1, k);
  return { wid: e.wid, path: e.path.map((v, i) => (i % 2 ? v * f : v)) };
}

/** Wide eyes (happy, sleepy) shrink to fit, so the two eyes never touch: each stays within `half` px of its center. */
function strokeEye(ctx, e, x, y, S, mirror, half) {
  const p = e.path, f = mirror ? -1 : 1;
  const reach = Math.max(Math.abs(p[0]), Math.abs(p[6]), Math.abs(p[12])) * S;
  const k = reach > 0 ? Math.min(1, Math.max(0.2, (half - (e.wid * S) / 2) / reach)) : 1;
  const X = (v) => x + v * S * k * f, Y = (v) => y - v * S * k;
  ctx.lineWidth = e.wid * S;
  ctx.beginPath();
  ctx.moveTo(X(p[0]), Y(p[1]));
  ctx.bezierCurveTo(X(p[0] + p[4]), Y(p[1] + p[5]), X(p[6] + p[2 + 6]), Y(p[7] + p[3 + 6]), X(p[6]), Y(p[7]));
  ctx.bezierCurveTo(X(p[6] + p[4 + 6]), Y(p[7] + p[5 + 6]), X(p[12] + p[2 + 12]), Y(p[13] + p[3 + 12]), X(p[12]), Y(p[13]));
  ctx.stroke();
}
function heart(ctx, x, y, s) {
  ctx.beginPath();
  ctx.moveTo(x, y + s * 0.75);
  ctx.bezierCurveTo(x - s * 1.25, y - s * 0.05, x - s * 0.65, y - s * 0.95, x, y - s * 0.35);
  ctx.bezierCurveTo(x + s * 0.65, y - s * 0.95, x + s * 1.25, y - s * 0.05, x, y + s * 0.75);
  ctx.fill();
}

/** The two eye shapes for a mood, given the current motion values. */
function eyesFor(mood, m) {
  const N = EXPR.neutral;
  switch (mood) {
    case 'happy': return [EXPR.happy, EXPR.happy];
    case 'surprised': { const e = blinkOf(EXPR.surprised, m.blink); return [e, e]; }
    // Peeking: the closed curve gives way to a short bar that opens a little, never a rotation.
    case 'sleepy': { const e = m.open < 0.06 ? EXPR.sleepy : blinkOf(N, 1 - m.open); return [e, e]; }
    case 'sad': { const e = blinkOf(EXPR.sad, m.blink); return [e, e]; }
    case 'angry': { const e = blinkOf(EXPR.angry, m.blink); return [e, e]; }
    // Wink: the right eye closes by getting shorter, then shows a small happy arch while shut.
    case 'wink': return [N, m.wink < 0.6 ? blinkOf(N, m.wink / 0.6) : EXPR.happy];
    case 'love': return null;
    default: { const e = blinkOf(N, m.blink); return [e, e]; }
  }
}

/**
 * Draw a face. `face` = { e: [[x, y], [x, y]] eye centers in px, d: px distance between them }. Eyes are always upright;
 * `m` = motion values (see motion.js), `color` = eye color.
 */
export function drawFace(ctx, face, mood, m, color) {
  const [[x1, y1], [x2, y2]] = face.e;
  const d = face.d;
  const S = d * 2.55 * m.eye;
  const ox = m.lx * d * 0.32, oy = m.ly * d * 0.22;
  // Turning (m.yaw): the eyes slide across the body, get narrower, and are gone once it has turned its back.
  // `face.turned` means the eye positions already include the turn (the 3D editor projects them).
  const yaw = m.yaw || 0, cs = Math.cos(yaw), sn = Math.sin(yaw);
  if (cs < 0.1) return;
  const cx = (x1 + x2) / 2;
  ctx.save();
  ctx.globalAlpha *= Math.min(1, (cs - 0.1) / 0.25);
  ctx.fillStyle = ctx.strokeStyle = color;
  ctx.lineCap = 'round';
  const eyes = eyesFor(mood, m);
  [[x1, y1], [x2, y2]].forEach(([x, y], i) => {
    const X = face.turned ? x : cx + (x - cx) * cs + sn * d * 1.8;
    ctx.save();
    ctx.translate(X + ox * cs, y + oy);
    ctx.scale(Math.max(0.35, cs), 1);
    if (!eyes) heart(ctx, 0, 0, d * 0.3 * m.eye);
    else strokeEye(ctx, eyes[i], 0, 0, S, (mood === 'angry' || mood === 'sad') && i === 0, d * 0.4);
    ctx.restore();
  });
  ctx.restore();
}

const BIT_COLORS = { heart: '#ff4d79', z: '#9aa0ad', tear: '#7cc4ff', puff: '#c9c6cf' };
/** Small extras around the head (hearts, z's, tears, puffs). Positions are in units of d from the face center. */
export function drawBits(ctx, face, bits) {
  if (!bits.length) return;
  ctx.save(); // font, alpha and fill changes stay in here
  const cx = (face.e[0][0] + face.e[1][0]) / 2, cy = (face.e[0][1] + face.e[1][1]) / 2, d = face.d;
  const base = ctx.globalAlpha; // bits fade with whatever they are drawn on
  for (const b of bits) {
    if (b.a <= 0.01) continue;
    ctx.globalAlpha = base * Math.min(1, b.a);
    ctx.fillStyle = BIT_COLORS[b.kind];
    const x = cx + b.x * d * 1.6, y = cy + b.y * d * 1.6, s = b.s * d * 0.32;
    if (b.kind === 'heart') heart(ctx, x, y, s);
    else if (b.kind === 'z') { ctx.font = `800 ${s * 2.6}px ui-rounded, system-ui, sans-serif`; ctx.fillText('z', x, y); }
    else if (b.kind === 'tear') { ctx.beginPath(); ctx.moveTo(x, y - s * 1.2); ctx.quadraticCurveTo(x + s, y + s * 0.2, x, y + s * 0.8); ctx.quadraticCurveTo(x - s, y + s * 0.2, x, y - s * 1.2); ctx.fill(); }
    else { ctx.beginPath(); ctx.arc(x, y, s, 0, Math.PI * 2); ctx.fill(); }
  }
  ctx.restore();
}
