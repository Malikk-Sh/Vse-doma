import { clamp, mix } from './math.js';

// One unit is about one metre. The ears sit just below the baker's belt.
export const DOG_SCALE = 0.534;
export const KEEPER_SCALE = 1.09;
export const TOWER_HEIGHT = 1.57;
export const tau = 2 * Math.PI;
export function smooth(t) {
  t = clamp(t, 0, 1);
  return t * t * (3 - 2 * t);
}

// Solve in the local sagittal plane. The front elbow and rear hock bend in
// opposite directions. A very small extension absorbs the longest strides.
export function legPose(front, side, phase, speed, raised, bodyLift) {
  const offset = (front ? side > 0 : side < 0) ? 0 : 0.5;
  const u = (phase / tau + offset) % 1;
  const flight = clamp((u - 0.39) / 0.61, 0, 1);
  const reach = u < 0.39 ? 1 - (2 * u) / 0.39 : 2 * smooth(flight) - 1;
  const lift = Math.sin(flight * Math.PI) ** 2;
  const ankleY = 0.09 + speed * lift * 0.197 + 0.288 * raised;
  const ankleZ =
    (front ? 0.029 : -0.062) + side * 0.044 * (1 - speed) + speed * reach * 0.364 + raised * 0.291;
  const hipY = 0.666 + bodyLift;
  const dy = ankleY - hipY;
  const dist = Math.hypot(dy, ankleZ);
  const bend = (front ? -1 : 1) * Math.sqrt(Math.max(0.003, (front ? 0.333 : 0.362) ** 2 - dist ** 2 / 4));
  return {
    hipY,
    ankleY,
    ankleZ,
    kneeY: (ankleY + hipY) * 0.5 + (bend * ankleZ) / dist,
    kneeZ: ankleZ * 0.5 - (bend * dy) / dist,
    pitch: speed * 0.48 * lift * Math.sin(tau * flight) + 0.61 * raised,
  };
}

export const styles = {
  bakery: { cadence: 0.86, stride: 0.34, lift: 0.17, roll: 0.098, bounce: 0.075, squash: 0.92 },
  kiosk: { cadence: 1.41, stride: 0.19, lift: 0.21, roll: 0.064, bounce: 0.117, squash: 0.77 },
  bath: { cadence: 0.77, stride: 0.39, lift: 0.199, roll: 0.13, bounce: 0.081, squash: 1.24 },
};

export const walking = (mode) => ['step', 'cross', 'approach', 'arrival'].includes(mode);
export const beat = (h) => h.gait * styles[h.id].cadence;

// A sinking heel, a planted sole and a high return are separate parts of
// the step. The diagonal pair is half a cycle behind.
export function bootPose(h, i) {
  if (!walking(h.mode)) return { reach: 0, up: 0, pitch: 0 };
  const cfg = styles[h.id],
    s = i === 1 || i === 2 ? 1 : -1;
  const angle = beat(h) + (s === 1 ? 0 : Math.PI);
  const lift = Math.max(0, Math.sin(angle));
  const leap = h.jump ? smooth(h.height) : 0;
  return {
    reach: mix(Math.cos(angle) * cfg.stride, (i % 2 ? 1 : -1) * 0.43, leap),
    up: lift * lift * cfg.lift + leap * 0.124,
    pitch: mix(Math.sin(2 * angle) * lift * 0.46, (i % 2 ? -1 : 1) * 0.51, leap),
  };
}

export function landing(h, delay = 0) {
  if (!Number.isFinite(h.landed) || h.landed < delay) return 0;
  const a = h.landed - delay;
  return a < 0.55 ? Math.sin(22 * a) * Math.exp(-7 * a) : 0;
}

// Drift up the bridge only when no house is waiting for input. A second
// crossing may overlap the first one, so track the last set of boots.
export function bridgeFollow(g) {
  if (g.phase === 'walk' || g.dog.x < -5.81) return 0;
  if (g.phase === 'signal') return 1 - smooth(g.age / 1.7);
  if (['port', 'sail', 'rescue', 'sailhome', 'arrival'].includes(g.phase)) return 0;
  if (g.phase === 'lookout') return 1;
  if (g.phase === 'back') return 1 - smooth(g.age / 2.5);
  if (['homeward', 'wake', 'reply', 'threshold', 'board', 'voyage', 'win'].includes(g.phase)) return 0;
  let t = 1;
  for (const h of g.houses) {
    if (h.mode === 'safe') continue;
    if (h.mode !== 'cross') return 0;
    t = Math.min(t, h.age / 2.5);
  }
  return smooth(t);
}

export function duskAmount(g) {
  if (g.phase === 'walk') return 0.764;
  if (['lookout', 'back', 'homeward', 'reply', 'threshold', 'board', 'voyage', 'win'].includes(g.phase))
    return 1;
  if (g.phase === 'bath') return 0.67 + 0.33 * smooth(g.age / 4);
  if (g.phase === 'signal') return 0.14 * smooth(g.age / 5.5);
  if (g.phase === 'port') {
    const p = g.port;
    return (
      0.14 +
      0.111 * (p.finished.filter(Boolean).length - (p.selected >= 0 ? 1 - smooth((g.time - p.stamp) / 2) : 0))
    );
  }
  if (g.phase === 'sail') return 0.584 + 0.086 * smooth(g.age / 7.6);
  return ['rescue', 'sailhome', 'arrival'].includes(g.phase) ? 0.67 : 0;
}
