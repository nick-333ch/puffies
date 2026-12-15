// Eight emotions for every mascot, kept minimal: mostly the eyes, plus a tiny mouth or brows where the feeling needs it.
// Pure data (no three.js), so the light wall can use the labels too.

export const MOODS = {
  neutral: { label: 'Neutral', emoji: '•_•' },
  happy: { label: 'Happy', emoji: '^_^' },
  love: { label: 'Love', emoji: '♥_♥' },
  surprised: { label: 'Surprised', emoji: 'O_O' },
  sleepy: { label: 'Sleepy', emoji: '–_–' },
  sad: { label: 'Sad', emoji: 'T_T' },
  angry: { label: 'Angry', emoji: '>_<' },
  wink: { label: 'Wink', emoji: '•_^' },
};
export const MOOD_NAMES = Object.keys(MOODS);

/** Return a copy of a catalog entry with the mood's face and pose applied. */
export function applyMood(spec, mood = 'neutral') {
  if (!mood || mood === 'neutral') return spec;
  // Bold bar eyes (the Sesi look) get bold mood eyes to match.
  const k = spec.eyes === 'bar' ? 1.8 : 1;
  spec = { ...spec, restEyes: spec.eyes, moodScale: k, eyeSize: (spec.eyeSize ?? 1) * k };
  const ey = spec.eyeY ?? 0.1;
  const mouthY = ey - (k > 1 ? 0.33 : 0.22);
  const closed = { noBlink: true };
  switch (mood) {
    case 'happy': return { ...spec, ...closed, eyes: 'happy', pose: { hop: 1 } };
    case 'love': return { ...spec, ...closed, eyes: 'heart', eyeSize: (spec.eyeSize ?? 1) * 1.2 };
    case 'surprised': return { ...spec, eyes: 'round', eyeSize: (spec.eyeSize ?? 1) * 1.25, mouth: 'o', mouthY, pose: { stretch: 0.04 } };
    case 'sleepy': return { ...spec, ...closed, eyes: 'sleepy', pose: { tiltZ: 0.13, stretch: -0.04, slow: true } };
    case 'sad': return { ...spec, eyes: 'sadpill', mouth: 'frown', mouthY, pose: { tiltX: 0.12, stretch: -0.02 } };
    case 'angry': return { ...spec, eyes: 'madpill', pose: { stretch: -0.03 } };
    case 'wink': return { ...spec, eyes: 'winkpill', pose: { tiltZ: -0.09 } };
    default: return spec;
  }
}
