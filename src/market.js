import { mix } from './math.js';
import { smooth } from './motion.js';
import { KNOCKS, tickWaiting, waitingPose } from './waiting.js';

// The doorway remains in range during the entire chase.
export const BAKER = { x: -1.55, z: 1.55 };
const threshold = { id: 'bakery', x: -1.89, z: 1.22 };
const RETURN_TIME = 0.67;
function sinceCall(g) {
  if (g.phase !== 'return' || g.bakery.start === null) return -1;
  return Math.min(g.age, g.time - g.bakery.start - KNOCKS[1]);
}

export function tickBakery(g, dt) {
  const b = g.bakery;
  if (b.chase == null && g.dog.x >= -8.67) b.chase = g.time;
  const nearby = g.dog.x >= -5.81 && g.dog.x < 2;
  tickWaiting(g, b, threshold, nearby || g.phase === 'return', sinceCall(g) >= RETURN_TIME, dt);
  if (b.shut === null) return false;
  const age = g.time - b.shut;
  if (age >= 0.36 && age - dt < 0.36) g.emit('foot', g.houses[0]);
  if (age >= 0.59 && age - dt < 0.59) {
    g.houses[0].landed = 0;
    g.emit('land', g.houses[0]);
  }
  return waitingPose(b, g.time).ready;
}

export function bakerPose(g) {
  const pose = waitingPose(g.bakery, g.time);
  const a = sinceCall(g);
  const stride = smooth((a - 0.12) / 0.45);
  const duck = smooth((a - 0.29) / 0.27);
  const walk = g.bakery.start === null ? 0 : g.time - g.bakery.start;
  const jolt = Math.sin(Math.PI * smooth((walk - KNOCKS[1]) / 0.33));
  // Freeze the chase at the accepted bark. Even the earliest possible
  // request includes a visible lift, drop, catch and a return through the door.
  const chase = g.bakery.chase ?? g.bakery.start ?? g.time;
  const calling = g.phase === 'return';
  const elapsed = Math.max(0, g.time - chase);
  const accepted = calling ? Math.max(0, elapsed - g.age) : elapsed;
  const age = calling ? Math.min(elapsed, Math.max(0.55, accepted)) : elapsed;
  const swipe = smooth((age - 0.11) / 0.34);
  const look = smooth((age - 0.14) / 0.19);
  const pursue = smooth((age - 0.46) / 1.29);
  const reach = Math.sin(Math.PI * smooth((age - 0.74) / 0.93));
  const stop = smooth((age - 1.53) / 0.29);
  const drop = calling ? smooth((g.age - Math.max(0, 0.37 - accepted)) / 0.255) : 0;
  const fix = calling ? smooth((g.age - Math.max(0.26, 0.64 - accepted)) / 0.211) : 0;
  const dash = Math.sin(Math.PI * pursue);
  const back = smooth((a - 0.035) / 0.52);
  const x = mix(-1.68 + 2.42 * pursue - 0.113 * stop, -1.89, back);
  const z = mix(1.38 + 0.51 * dash + 0.264 * pursue, 0.76, duck);
  const rise = Math.sin(Math.PI * drop);
  const gullX =
    mix(-2.01, -1.48, smooth(age / 0.17)) + (1.13 * swipe + 1.67 * pursue) * (1 - 0.46 * drop) + drop * 1.12;
  const gullY =
    2.03 -
    0.44 * Math.sin(Math.PI * smooth(age / 0.32)) +
    0.48 * swipe -
    0.493 * reach +
    0.17 * Math.sin(age * 5.36) * stop +
    0.36 * drop;
  const hatX = mix(x, gullX - 0.666, swipe * (1 - drop));
  const hatY = mix(1.64, gullY - 0.124, swipe * (1 - drop)) + 0.34 * rise - 0.265 * (drop - fix);
  return {
    ...pose,
    x,
    z,
    dash,
    reach: reach * (1 - drop),
    look: look * (1 - drop),
    stop,
    hatX,
    hatY,
    hatZ: mix(z + 0.04, 1.45 + 1.06 * swipe, swipe * (1 - drop)) + 0.175 * (drop - fix),
    tilt: -0.36 * swipe * (1 - drop) + 0.236 * reach + 0.51 * rise + 0.34 * (drop - fix),
    gullX,
    gullY,
    swipe: swipe * (1 - drop),
    gullZ: 1.45 + 1.06 * swipe,
    grab: drop - fix,
    yaw: 0.15 + 0.99 * smooth((age - 0.29) / 0.42) - 0.67 * stop - 2.67 * back,
    jolt,
    stride,
    duck,
    door: pose.closed ? 0 : 1 - smooth((a - RETURN_TIME + 0.15) / 0.15),
    visible: !pose.closed && duck < 0.98,
  };
}

// A single folded paper pops out of the lit kiosk. During a tie it sails
// across both shop fronts into a floury hand, then the kiosk tips its awning.
export function exchange(h) {
  const a = h.age;
  const bump = h.mode === 'bump';
  const offer = h.mode === 'waiting' ? Math.sin(Math.PI * smooth((a % 2.81) / 0.95)) : 0;
  if (!bump) return { offer, tip: 0, flight: 0, hand: 0 };
  return {
    offer: 0,
    tip: Math.sin(Math.PI * smooth((a - 1.01) / 0.78)),
    flight: smooth((a - 0.46) / 0.57),
    hand: smooth((a - 0.68) / 0.23) * (1 - smooth((a - 1.07) / 0.31)),
  };
}

// Canvas reuses joint poses from tools/atlas.js. The door goes through
// one half-open exposure so the latch is visibly before the window.
export function bakeryFrame(p) {
  if (p.lift > 0.85) return 0;
  if (p.lift > 0.16) return 10;
  if (p.toe > 0.21) return 9;
  if (p.lit > 0) return 8;
  if (p.closed) return 7;
  if (p.door < 0.85) return 6;
  return p.knock > 0.35 ? 5 : 3;
}
