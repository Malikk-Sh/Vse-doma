import { mix } from './math.js';
import { smooth } from './motion.js';
import { KNOCKS, tickWaiting, waitingPose } from './waiting.js';

// The call belongs to the baker's patch of pavement. His animation never
// moves the interaction target, even on the last centimetre of bark range.
export const BAKER = { x: -1.55, z: 1.55 };
const threshold = { id: 'bakery', x: -1.89, z: 1.22 };
const RETURN_TIME = 0.67;
function sinceCall(g) {
  if (g.phase !== 'return' || g.bakery.start === null) return -1;
  return Math.min(g.age, g.time - g.bakery.start - KNOCKS[1]);
}

export function tickBakery(g, dt) {
  const b = g.bakery;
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
  const sway = Math.sin(g.time * 2.6) * 0.32;
  // After listening at the door, look back for the dog. A call early in
  // the turn takes the baker straight inside without an extra flourish.
  const glance = smooth((walk - 1.14) / 0.46) * (1 - smooth(a / 0.23));
  return {
    ...pose,
    turn: pose.turn * (1 - glance * 0.72),
    x: mix(g.baker.x + 0.32 + sway, threshold.x - 0.19 * duck, stride),
    z: mix(g.baker.z + 0.26, 0.73, duck),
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
