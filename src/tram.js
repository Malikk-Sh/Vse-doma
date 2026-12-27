import { smooth } from './motion.js';
import { mix } from './math.js';
import { waiting, tickWaiting, waitingPose } from './waiting.js';

export const stops = [12.5, 27.5, 42.5];
export const track = -25.8;
export const sill = { x: stops[0], z: -32.25 };
export const bench = { x: stops[2] + 1.48, z: -33.35 };
export const onLine = (d) => d.z < -21 || (d.z < -16 && Math.abs(d.x - stops[1]) <= 1.65);
const aboard = (d) => Math.abs(d.z - track) <= 0.63;
const visiting = (t) => t.story === 'called' || t.story === 'homebound';

export function makeTram() {
  return {
    x: stops[1],
    stop: 1,
    dest: null,
    speed: 0,
    since: 4,
    dir: 0,
    story: 'waiting',
    age: 0,
    watch: waiting(),
    seen: false,
  };
}

// Only the south platform has an exit to the ridge. At the two end
// stations the car itself is the bridge to the other side of the tracks.
export function tramClear(t, x, z) {
  const dx = Math.abs(x - t.x);
  if (t.dest !== null || Math.abs(z - track) <= 0.63) return dx <= 1.94 && Math.abs(z - track) <= 0.63;
  if (z > track) {
    if (z < track + 0.97) return t.stop === 1 && dx < 1.17;
    return Math.abs(x - stops[1]) <= (z < -22.83 ? 2.85 : 1.56);
  }
  if (t.stop === 1 || dx > 4.42) return false;
  if (z > track - 0.97) return dx < 1.17;
  if (dx > 3.97 && Math.abs(z + 28.18) < 0.54) return false;
  if (t.stop === 0) return z >= -31.83;
  // In the shed the side benches bound an open service aisle.
  return (
    z >= -34.36 &&
    (z >= -30.96 || (dx < 2.77 && (t.story !== 'waiting' || Math.hypot(x - bench.x, z - bench.z) > 0.65)))
  );
}

// A straight drag near a jamb slides along the bevel into the door.
// Never steer the dog during a ride or against horizontal input.
export function boardingSlide(t, d, dz) {
  if (!dz || t.dest !== null) return 0;
  const r = (d.z - track) * (t.stop === 1 ? 1 : -1);
  const entering = r > 0.63 && r < 1.12 && dz * (t.stop === 1 ? 1 : -1) < 0;
  const leaving = r > 0.49 && r <= 0.63 && dz * (t.stop === 1 ? 1 : -1) > 0;
  const ramp = t.stop === 1 && d.z < -22.82 && d.z > -22.96 && dz > 0;
  if ((entering || leaving || ramp) && Math.abs(d.x - t.x) < 2.06) return Math.sign(t.x - d.x) * Math.abs(dz);
  return 0;
}
function switchSide(d, t) {
  const x = d.x - t.x;
  return x < -0.83 && t.stop > 0 ? -1 : x > 0.83 && t.stop < 2 ? 1 : 0;
}
const canSkip = (t) => t.dest === 1 && Math.abs(t.x - stops[1]) > 4.6;
export function tramTarget(g) {
  const d = g.dog,
    t = g.port.tram;
  if (visiting(t)) return;
  if (aboard(d)) {
    const dir = switchSide(d, t);
    if (!dir || (t.dest !== null && !canSkip(t))) return;
    return { at: { x: t.x + dir * 1.65, z: track }, dir, reach: 1.13 };
  }
  if (t.dest !== null || d.z > track) return;
  if (t.stop === 2 && t.story === 'waiting') return { at: bench, reach: 2.55 };
  if (t.stop === 0 && t.story !== 'safe' && t.story !== 'moving') return { at: sill, reach: 2.76 };
}
function stage(t, name) {
  t.story = name;
  t.age = 0;
}
export function tramBark(g, target) {
  const t = g.port.tram;
  if (target.dir) {
    const express = t.dest !== null;
    t.dir = target.dir;
    t.dest = express ? 1 + t.dir : t.stop + t.dir;
    if (!express) t.since = 0;
    g.emit(express ? 'through' : 'dispatch', g.dog, { dir: t.dir });
  } else if (target.at === bench) {
    stage(t, 'called');
    g.emit('hinge', bench);
  } else if (t.story === 'aboard') {
    stage(t, 'homebound');
    g.emit('hinge', { x: t.x, z: track });
  } else if (t.story === 'tea' && waitingPose(t.watch, g.time).ready) {
    stage(t, 'moving');
    g.emit('hinge', sill);
  } else if (t.story === 'waiting' && t.watch.start !== null && g.time - t.watch.start > 1.3) {
    // The empty seat answers with the same two knocks, never a step.
    t.watch = waiting();
  }
}

function roll(g, t, dt) {
  if (t.since < 0.24) return;
  const left = Math.abs(stops[t.dest] - t.x),
    a = 7.6;
  t.speed = Math.min(6.6, t.speed + a * dt, Math.sqrt(2 * a * left));
  const dx = t.dir * Math.min(t.speed * dt, left);
  const seam = Math.floor((t.x - stops[0]) / 2.5 + 0.5);
  t.x += dx;
  g.dog.x += dx;
  // A family of gulls following the dog rides in the open saloon too.
  if (!g.port.finished[3]) for (const chick of g.port.chicks) if (chick.found) chick.x += dx;
  for (const point of g.port.path) {
    point.x = Math.max(t.x - 1.6, Math.min(t.x + 1.6, point.x + dx));
    point.z = track - 0.43;
  }
  if (Math.floor((t.x - stops[0]) / 2.5 + 0.5) !== seam)
    g.emit('rail', g.dog, { speed: t.speed, dir: t.dir });
  if (left <= Math.abs(dx) + 0.00001) {
    t.stop = t.dest;
    t.dest = null;
    t.since = 0;
    t.speed = 0;
    t.x = stops[t.stop];
    g.emit('brake', g.dog, { dir: t.dir });
  }
}
export function tramTick(g, dt) {
  const t = g.port.tram;
  t.age += dt;
  t.since += dt;
  if (t.dest !== null) roll(g, t, dt);
  if (
    visiting(t) &&
    t.age > 0.2 &&
    t.age < 2.32 &&
    Math.floor((t.age - 0.2) * 4) !== Math.floor((t.age - 0.2 - dt) * 4)
  ) {
    g.emit('boots', tramPose(t, g.time).driver);
  }
  const near = t.stop === 0 && g.dog.z < -28.35 && Math.abs(g.dog.x - sill.x) < 3.55;
  if (near) t.seen = true;
  if (t.story === 'called' && t.age >= 2.62) {
    stage(t, 'aboard');
    g.emit('latch', { x: t.x, z: track });
  } else if (t.story === 'homebound' && t.age >= 2.52) stage(t, 'tea');
  tickWaiting(g, t.watch, sill, near, t.story === 'tea', dt);
  if (t.story === 'moving') {
    if (Math.floor(stepAt(t.age)) > Math.floor(stepAt(t.age - dt)))
      g.emit('foot', { x: sill.x, z: tramPose(t, g.time).z, id: 'kitchen' });
    if (t.age >= 2.26) {
      stage(t, 'safe');
      g.emit('safe', { ...sill, id: 'kitchen' });
      g.emit('punch', sill);
    }
  }
}
// The body eases into a constant speed and then settles. Each diagonal
// pair covers a short stride and a long one in opposite order. Its heel
// stays fixed on a plank during the entire stance half of each cycle.
const stepAt = (age) => Math.max(0, Math.min(4, (age - 0.18) / 0.5));
const runout = 2.75;
export function houseFoot(phase, travel, side) {
  const mark =
    side > 0 ? (smooth(phase) + 2 * smooth(phase - 2)) / 3 : (2 * smooth(phase - 1) + smooth(phase - 3)) / 3;
  const swing = Math.max(0, side * Math.sin(phase * Math.PI));
  return {
    z: runout * (travel - mark),
    up: 0.319 * swing * swing,
    pitch: 0.26 * swing * Math.cos(phase * Math.PI),
  };
}
export function tramPose(t, time) {
  const w = waitingPose(t.watch, time);
  const phase = t.story === 'safe' ? 4 : t.story === 'moving' ? stepAt(t.age) : 0;
  const travel = phase < 1 ? (phase * phase) / 6 : phase < 3 ? (phase - 0.5) / 3 : 1 - (4 - phase) ** 2 / 6;
  const sway = Math.sin(phase * Math.PI);
  const leaving = t.story === 'called',
    returning = t.story === 'homebound';
  const path = leaving ? smooth((t.age - 0.24) / 2.29) : returning ? smooth((t.age - 0.1) / 2.38) : 1;
  const kitchen = (returning && path > 0) || ['tea', 'moving', 'safe'].includes(t.story);
  const z = sill.z - 1.6 - runout * travel;
  const seat = t.x + 0.69;
  const driver =
    t.story === 'waiting'
      ? bench
      : leaving
        ? { x: mix(bench.x, seat, smooth((path - 0.36) / 0.64)), z: mix(bench.z, track - 0.39, path) }
        : kitchen
          ? {
              x: mix(seat, sill.x + 0.97, smooth(path * 2.15)) + 0.38 * Math.sin(path * Math.PI),
              z: mix(track - 0.39, z + 0.34, path),
            }
          : { x: seat, z: track - 0.39 };
  const moving = visiting(t) && path > 0 && path < 1;
  return {
    w,
    z,
    travel,
    phase,
    sway,
    driver,
    moving,
    kitchen,
    yaw: moving
      ? leaving
        ? -0.33
        : Math.PI - 0.21
      : kitchen
        ? -0.98
        : t.story === 'waiting'
          ? -0.52
          : -0.54,

    rock:
      t.speed * 0.0019 * Math.sin(t.x * 5) + t.dir * 0.028 * Math.sin(t.since * 15) * Math.exp(-t.since * 4),
  };
}

export function tramHint(g) {
  const d = g.dog,
    t = g.port.tram;
  const dx = d.x - t.x;
  const middle = Math.abs(dx) < 1.17;
  if (visiting(t)) return '';
  if (t.dest !== null)
    return canSkip(t) && switchSide(d, t)
      ? 'Ещё лай на педали — без остановки'
      : t.dest === 1
        ? 'У порта выход вниз  ↓'
        : '';
  if (aboard(d)) {
    const dir = switchSide(d, t);
    if (dir)
      return t.stop === 1
        ? dir < 0
          ? '←  Гавкни — к дому'
          : 'Гавкни — в депо  →'
        : dir < 0
          ? '←  Гавкни — к порту'
          : 'Гавкни — к порту  →';
    if (t.stop === 1)
      return t.story === 'aboard'
        ? '←  С пассажиром к левой педали'
        : t.story === 'safe'
          ? 'В порт  ↓'
          : '←  Дом   ·   К педалям   ·   Депо  →';
    if (t.stop === 2 && t.story === 'waiting') return middle ? 'Выйди к депо  ↑' : 'К середине вагона';
    if (t.stop === 0 && ['aboard', 'tea'].includes(t.story))
      return middle ? 'К крыльцу  ↑' : 'К середине вагона';
    if (t.stop === 0 && !t.seen) return middle ? 'Выйди к дому  ↑' : 'К середине вагона';
    return t.stop === 0 ? 'К правой педали  →' : '←  К левой педали';
  }
  if (d.z > track)
    return d.z > -21.8 ? 'К трамваю  ↑' : middle ? 'В вагон  ↑   ·   В порт  ↓' : 'К середине вагона';
  const target = tramTarget(g);
  if (target && Math.hypot(d.x - target.at.x, d.z - target.at.z) <= target.reach) {
    if (target.at === bench) return 'Позови вагоновожатого';
    if (t.story === 'waiting') return 'За вагоновожатым — в депо  →';
    return t.story === 'tea'
      ? waitingPose(t.watch, g.time).ready
        ? 'Теперь позови дом'
        : ''
      : 'Позови пассажира к дому';
  }
  if (t.stop === 2 && t.story === 'waiting') return 'К фонарю в депо  ↑';
  if (t.story === 'moving' || (t.story === 'safe' && t.age < 2.3)) return '';
  if (t.stop === 0 && (!t.seen || t.story === 'aboard' || t.story === 'tea')) return 'К крыльцу  ↑';
  return middle ? 'В вагон  ↓' : 'К середине платформы';
}

// A reload during a trip returns to the departure platform, with the
// passenger. A save made after walking back down keeps only the story.
export function tramMark(g) {
  const t = g.port.tram;
  const story = { called: 'waiting', homebound: 'aboard', moving: 'tea' }[t.story] ?? t.story;
  const at = onLine(g.dog) ? t.stop : null;
  if (at !== null || story !== 'waiting' || t.seen) return { story, at, seen: t.seen };
}
export function restoreTram(g, v) {
  if (!v || !['waiting', 'aboard', 'tea', 'safe'].includes(v.story)) return;
  const t = g.port.tram;
  t.story = v.story;
  t.age = 5;
  t.seen = !!v.seen;
  t.watch = waiting(['tea', 'safe'].includes(t.story));
  if (g.phase === 'port' && [0, 1, 2].includes(v.at)) {
    t.stop = v.at;
    t.x = stops[t.stop];
    Object.assign(g.dog, { x: t.x, z: track, yaw: t.stop === 1 ? 0 : Math.PI });
  }
}
