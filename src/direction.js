import { mix } from './math.js';
import { smooth } from './motion.js';
import { STATION } from './town.js';
import { WAKE, VOYAGE, knocks, doorway } from './story.js';

// The first and last views of the doorstep share the same lens and axis.
// Width is a safe frame for portrait, height is the landscape crop.
export function direct(g, aspect, base) {
  const a = g.age,
    p = g.phase;
  const shot = (x, y, z, pitch, yaw, width, height) => ({
    x,
    y,
    z,
    pitch,
    yaw,
    h: Math.max(height, width / aspect),
  });
  function dolly(to, k) {
    for (const axis in base) base[axis] = mix(base[axis], to[axis], k);
    return base;
  }
  const low = shot(STATION - 0.34, 1.107, 0.688, 0.292, 0.147, 4.94, 3.907);
  if (p === 'wake') {
    const dollyOut = smooth((a - 3.68) / (WAKE - 3.68));
    low.x -= 0.207 * (1 - smooth(a / 2.5));
    return dolly(low, 1 - dollyOut);
  }
  if (p === 'lookout') {
    const listen = smooth((a - 1.812) / 1.021);
    return dolly(shot(-0.624, 1.126, -9.443, 0.244, 0.268, 6.617, 4.823), listen);
  }
  if (p === 'back')
    return dolly(shot(-0.624, 1.126, -9.443, 0.244, 0.268, 6.617, 4.823), 1 - smooth(a / 1.76));
  if (doorway(g)) {
    if (p === 'board') {
      return blendShots(
        low,
        shot(STATION, 1.682, -0.516, 0.277, -0.176, 8.48, 5.677),
        smooth((a - 0.68) / 2.42),
      );
    }
    const progress = p === 'reply' ? smooth(a / 2.38) : 1;
    return dolly(low, progress);
  }
  if (p === 'voyage') {
    if (a < 3.06) {
      const u = smooth(a / 3.06);
      return shot(
        STATION - 0.744 * u,
        1.682 + 0.136 * u,
        -0.516 - 3.947 * u,
        0.277 - (aspect < 1 ? 0.04 : 0.159) * u,
        -0.176 - 0.193 * u,
        8.48 + 3.51 * u,
        5.677 + 1.328 * u,
      );
    }
    const u = smooth((a - 3.06) / (VOYAGE - 3.06));
    return shot(
      -6.46 + 2.31 * u,
      1.499,
      -9.73,
      aspect < 1 ? 0.328 : 0.19,
      -0.107,
      26.31 - 6.21 * u,
      13.69 - 2.2 * u,
    );
  }
  if (p === 'win') {
    const rock = 0.039 * Math.sin(a * 2.503);
    return shot(STATION - (aspect > 1 ? 0.99 : 0), 1.136 + rock, -2.14, 0.161, 0.08, 4.472, 4.26);
  }
  return base;
}
function blendShots(from, to, t) {
  for (const axis in from) from[axis] = mix(from[axis], to[axis], t);
  return from;
}
export function cameraMask(g) {
  const a = g.age;
  if (g.phase === 'wake') return 1 - smooth(a / 0.37);
  if (g.phase === 'voyage') return smooth((a - VOYAGE + 0.457) / 0.453);
  if (g.phase === 'win') return 1 - smooth(a / 0.454);
  return 0;
}
export function answer(g) {
  const pair = knocks[g.phase] || [];
  return pair.map((k) => g.age - k).filter((age) => age >= 0 && age < 0.768);
}
