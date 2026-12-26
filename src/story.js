import { clamp, mix } from './math.js';
import { smooth } from './motion.js';
import { STATION, PORCH } from './town.js';

// Timings are in simulation seconds. No DOM timeouts: pause, restart and
// the two renderers all see the same side of each cut and each knock.
export const WAKE = 5.85,
  LOOKOUT = 4.1,
  BACK = 3.08,
  REPLY = 3.28,
  BOARD = 3.1,
  VOYAGE = 6.35;
export const knocks = { wake: [1.14, 1.57], lookout: [2.51, 2.94], reply: [0.67, 1.1], win: [1.04, 1.47] };
export const doorway = (g) => ['reply', 'threshold', 'board'].includes(g.phase);
export const afterBridge = (g) =>
  ['homeward', 'reply', 'threshold', 'board', 'voyage', 'win'].includes(g.phase);
export const locked = (g) =>
  ['signal', 'sail', 'sailhome', 'wake', 'lookout', 'back', 'reply', 'board', 'voyage', 'win'].includes(
    g.phase,
  );
export const closeToDoor = (d) => Math.hypot(d.x - STATION, d.z - PORCH.z) < 3.05;
export const pulse = (t, at, width) => {
  const q = (t - at) / width;
  return q < 0 || q > 1 ? 0 : Math.sin(q * Math.PI) ** 2;
};

export function doorPose(g) {
  const age = g.age,
    phase = g.phase;
  const open =
    phase === 'reply'
      ? smooth((age - 1.42) / 1.44)
      : phase === 'threshold'
        ? 1
        : phase === 'board'
          ? 1 - smooth((age - 0.9) / 1.24)
          : 0;
  const lit = phase === 'board' ? smooth((age - 0.12) / 0.41) : ['voyage', 'win'].includes(phase) ? 1 : 0;
  const lift = phase === 'board' ? smooth((age - 2.22) / 0.88) : phase === 'voyage' ? 1 : 0;
  const beat = phase === 'reply' ? knocks.reply.reduce((v, k) => v + pulse(age, k - 0.23, 0.23), 0) : 0;
  return { open, lit, lift, beat };
}
export function storyHint(g) {
  if (g.phase === 'threshold') {
    if (g.age < 3.6) return '';
    if (Math.abs(g.dog.x - STATION) > 0.73)
      return g.dog.x > STATION ? '← К полосатому коврику' : 'К полосатому коврику →';
    return g.keyboard ? 'Коврик за порогом  ↑' : 'Веди пальцем к коврику  ↑';
  }
  if (locked(g)) return '';
  if (g.phase !== 'homeward' || g.timer !== null || g.card) return null;
  const d = g.dog;
  if (closeToDoor(d)) return g.keyboard ? 'Пробел — позови станцию' : 'Коснись, чтобы позвать станцию';
  if (d.x < STATION) return 'К двери станции  →';
  if (d.x > -16.8 && d.x < -11 && d.z < 1.6) return null;
  if (d.x <= STATION + 2.301 && d.z > 3.027) return 'К двери станции  ↑';
  if ((d.x > -6 && d.z < 0.84) || (d.x < -8.62 && d.x > -19 && d.z < 0.84)) return 'Вниз к мосткам  ↓';
  return '←  К спасательной станции';
}

export function startDay(g) {
  Object.assign(g.dog, { x: STATION, z: 2.55, yaw: 1.06, speed: 0 });
  g.enter('call');
}
export function callStation(g) {
  if (g.phase !== 'homeward' || !closeToDoor(g.dog) || g.card) return false;
  g.lastBark = g.time;
  g.emit('bark', g.dog);
  g.from = { ...g.dog };
  g.enter('reply');
  return true;
}
function turn(d, yaw, factor = 0.18) {
  d.yaw += Math.atan2(Math.sin(yaw - d.yaw), Math.cos(yaw - d.yaw)) * factor;
}
function place(d, x, z, dt, look) {
  const dist = Math.hypot(x - d.x, z - d.z);
  if (look !== undefined || dist > 0.0001) turn(d, look ?? Math.atan2(x - d.x, z - d.z));
  d.speed += (Math.min(1, dist / (dt * 3.2)) - d.speed) * 0.27;
  d.gait += dist * 3.23;
  d.x = x;
  d.z = z;
}
function cues(g, dt) {
  const hit = (k) => g.age >= k && g.age - dt < k;
  const p = g.phase;
  for (const k of knocks[p] ?? []) if (hit(k)) g.emit('knock', PORCH, { distant: p === 'lookout' });
  if (p === 'wake' && hit(2.94)) g.emit('horn', PORCH);
  if (p === 'reply' && hit(1.48)) g.emit('hinge', PORCH);
  if (p === 'board') {
    if (hit(0.21)) g.emit('creak', PORCH);
    if (hit(2.13)) g.emit('latch', PORCH);
  }
  if (p === 'voyage') {
    for (let n = 0; n < 7; n++) if (hit(0.68 + n * 0.796)) g.emit('stride', PORCH);
  }
}

// A neutral frame after the door opens is required. Holding a direction
// through the cut or repeatedly barking must never take the last step.
function threshold(g, x, z, dt) {
  const d = g.dog;
  if (!g.released) {
    if (Math.hypot(x, z) < 0.1) g.released = true;
    return;
  }
  const scale = (dt * 2.52) / Math.max(1, Math.hypot(x, z));
  const dx = d.x - STATION;
  const forward = z < -0.08;
  let offset = clamp(dx + x * scale, -1.61, 1.61);
  if (forward && Math.abs(dx) < 1.07 && Math.abs(x) < 0.48) offset *= 0.91;
  if (d.z < 0.34) offset = clamp(offset, -0.49, 0.49);
  const next = clamp(d.z + z * scale, Math.abs(offset) < 0.53 ? -1.04 : 0.34, 3.13);
  place(d, STATION + offset, next, dt, forward ? Math.PI : undefined);
  if (!x && !z && g.time - g.lastBark < 0.31) turn(d, Math.PI);
  if (forward && next < -0.933) {
    g.from = { ...d };
    g.enter('board');
  }
}

export function stepStory(g, x, z, dt) {
  const d = g.dog,
    a = g.age;
  cues(g, dt);
  switch (g.phase) {
    case 'wake': {
      const scoot = smooth((a - 1.68) / 0.62),
        wake = smooth((a - 3.13) / 1.22);
      d.x = STATION - 0.275 * scoot + 0.275 * wake;
      d.z = 0.93 + 0.723 * scoot + 0.897 * wake;
      d.yaw = -0.924 + 1.984 * wake;
      if (a >= WAKE) startDay(g);
      return true;
    }
    case 'lookout':
      g.followHome();
      // A late turn of the shoulders follows the ear and the eyes.
      if (a > knocks.lookout[0]) d.yaw = listening(a).yaw;
      if (a >= LOOKOUT) {
        g.trail = null;
        g.enter('back');
      }
      return true;
    case 'back': {
      const z = mix(-8.97, 2.55, smooth(a / BACK));
      place(d, 0, z, dt, a > BACK - 0.38 ? -1.57 : 0);
      if (a >= BACK) g.enter('homeward');
      return true;
    }
    case 'reply': {
      const f = smooth((a - 1.14) / 1.65);
      place(d, mix(g.from.x, STATION, f), mix(g.from.z, 2.35, f), dt, Math.atan2(STATION - d.x, -0.74 - d.z));
      if (a >= REPLY) {
        g.released = false;
        g.enter('threshold');
      }
      return true;
    }
    case 'threshold':
      threshold(g, x, z, dt);
      return true;
    case 'board': {
      const f = smooth(a / 0.947);
      place(
        d,
        mix(g.from.x, 0.268 + STATION, f),
        mix(g.from.z, -2.36, f),
        dt,
        Math.PI + 0.51 * smooth((a - 0.34) / 0.55),
      );
      if (a >= BOARD) g.enter('voyage');
      return true;
    }
    case 'voyage':
      if (a >= VOYAGE) {
        g.enter('win');
        Object.assign(d, { x: STATION + 0.765, z: -2.23, yaw: -0.91, speed: 0 });
      }
      return true;
    case 'win':
      return true;
    default:
      return false;
  }
}

// The water follows progress, never a countdown. A player can wait at
// the sill indefinitely. Its last rise starts after Buksir steps inside.
export function highWater(g) {
  if (g.phase === 'walk') return 0.36;
  if (afterBridge(g)) return 1;
  return Math.min(
    0.95,
    g.houses.filter((h) => h.mode === 'safe').length * 0.29 + g.port.finished.filter(Boolean).length * 0.059,
  );
}

export function acting(g) {
  const a = g.age;
  if (g.phase === 'wake')
    return {
      rest: 1 - smooth((a - 3.07) / 0.76),
      nap: 1 - smooth((a - 2.82) / 0.32),
      flinch: 0.71 * pulse(a, 1.13, 0.37) + pulse(a, 1.57, 0.412) + pulse(a, 2.92, 0.66),
    };
  if (g.phase === 'win')
    return {
      rest: 1,
      nap: 0.95 - 0.55 * pulse(a, 1.35, 2.75),
      flinch: 0.46 * pulse(a, 1.45, 0.62),
      paw: pulse(a, 1.52, 1.1) - pulse(a, 2.48, 1.15),
    };
  if (g.phase === 'lookout') return listening(a);
  if (g.phase === 'reply')
    return {
      flinch: knocks.reply.reduce((v, k) => v + pulse(a, k, 0.39), 0),
      hesitate: pulse(a, 2.48, 0.79),
    };
  if (g.phase === 'threshold') return { notice: 0.87 };
  return {};
}

// The first motion is a single ear. On the second knock the front paws
// turn towards the planks. A neutral body yaw points down the bridge (+Z).
export function listening(age) {
  const t = age - knocks.lookout[0];
  const turn = smooth((t - 0.4) / 0.49);
  return {
    alertEar: smooth(t / 0.12) * (1 - 0.65 * smooth((t - 0.63) / 0.5)),
    glance: -0.94 * smooth((t - 0.15) / 0.31) + 0.84 * turn,
    yaw: 0.35 - 0.71 * turn,
    notice: smooth((t - 0.12) / 0.22) * (1 - 0.81 * turn),
    hesitate: pulse(t, 0.29, 0.73),
  };
}

// Zina clears the patched end of the mat just as Buksir lifts his paw.
export const clearMat = (g) =>
  g.phase === 'reply'
    ? smooth((g.age - 2.53) / 0.67)
    : g.phase === 'threshold' || g.phase === 'board'
      ? 1
      : 0;
