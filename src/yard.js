import { yardOrigin, atYard, boom } from './living-shore.js';
import { mix } from './math.js';
import { smooth, tau } from './motion.js';
import { waiting, tickWaiting, waitingPose } from './waiting.js';

// Use local offsets from the shared centre of the hauling deck.
// The first bark is along the planks. The second runs across the grain.
export const crateStart = atYard(-2.95, -2.09);
export const craneMark = atYard(-0.94, -2.09);
export const foundation = atYard(3.52, -3.63);
const apron = { x: foundation.x, z: yardOrigin.z - 1.47 };
const turn = { x: foundation.x, z: yardOrigin.z + 2.43 };
export const dais = { x: yardOrigin.x - 1.2, z: turn.z };
const ground = {
  cargo: foundation,
  lifting: foundation,
  returning: foundation,
  rising: foundation,
  ready: apron,
  corner: turn,
  raising: dais,
  lit: dais,
};
const moves = {
  down: { from: foundation, to: apron, duration: 0.69, next: 'ready' },
  forward: { from: apron, to: turn, duration: 1.01, next: 'corner' },
  climb: { from: turn, to: dais, duration: 1.15, next: 'raising' },
};
const gap = (d, a) => Math.hypot(d.x - a.x, d.z - a.z);
const onMark = (d, a) => Math.abs(d.x - a.x) < 1.34 && Math.abs(d.z - a.z) < 1.14;

export function makeYard(stage = 'cargo') {
  if (typeof stage !== 'string' || !Object.hasOwn(ground, stage)) stage = 'cargo';
  return { ...ground[stage], id: 'cabin', stage, age: 0, miss: -10 };
}
export function yardMilestone(p) {
  // Save the last solid footing, never a dog inside a moving footprint.
  const s = p.yard.stage;
  if (s === 'climb') return 'corner';
  if (s === 'down' || s === 'forward') return 'ready';
  return s;
}
export function restoreYard(g, saved) {
  const p = g.port;
  // A pre-07 save containing a completed crane already earned its light.
  const y = (p.yard = makeYard(p.finished[2] ? 'lit' : saved === 'lit' ? 'cargo' : saved));
  if (y.stage === 'cargo') return;
  const lifting = y.stage === 'lifting';
  p.craneStart = lifting ? g.time : 0;
  Object.assign(p.crates[0], craneMark, { done: true, age: lifting ? 0 : 4 });
  p.watch = y.stage === 'returning' || lifting ? { start: g.time - 2, shut: null } : waiting(true);
  if (y.stage === 'rising') p.watch.shut = g.time;
}

export function cargoPose(g, index = 0) {
  const p = g.port,
    b = p.crates[index];
  const u = smooth(b.age / 0.41);
  const t = g.time - (p.craneStart ?? g.time);
  const lift = smooth((t - 0.49) / 0.74),
    haul = smooth((t - 1.14) / 1.19);
  const drop = smooth((t - 2.26) / 0.76);
  const x = mix(mix(b.from.x, b.x, u), yardOrigin.x - 2.9, haul);
  const z = mix(mix(b.from.z, b.z, u), yardOrigin.z - 4.15, haul);
  const y = 0.053 + 0.172 * Math.sin(u * Math.PI) + (lift - drop) * 2.26;
  const reel = smooth((t - 3.17) / 0.77);
  const missed = p.yard.stage === 'cargo' ? Math.sin(Math.PI * smooth((g.time - p.yard.miss) / 0.448)) : 0;
  return {
    x: x + 0.173 * missed,
    z,
    y,
    roll: 0.081 * Math.sin(2 * Math.PI * u) + 0.096 * Math.sin(haul * Math.PI) + 0.18 * missed,
    hook:
      !b.done || t < 0.41
        ? { ...craneMark, y: 2.36 - (b.done ? u * 0.597 : 0) }
        : { x: mix(x, boom.x, reel), y: mix(y + 1.71, 3.54, reel), z: mix(z, boom.z, reel) },
    line: p.craneStart != null && t >= 0.41 && t < 3.17,
  };
}
export function yardClear(g, x, z) {
  // During a step the retreating edge may temporarily overlap the dog.
  // Never block a move that increases the distance from that obstacle.
  const clear = (o, w, h) => {
    const dx = Math.abs(x - o.x),
      dz = Math.abs(z - o.z);
    return dx >= w || dz >= h || (dx >= Math.abs(g.dog.x - o.x) && dz >= Math.abs(g.dog.z - o.z));
  };
  if (!clear(g.port.yard, 1.29, 1.03) || !clear(dais, 1.56, 1.21)) return false;
  const box = cargoPose(g);
  return box.y > 1 || clear(box, 0.935, 0.935);
}

export function yardTarget(g) {
  const p = g.port,
    y = p.yard,
    d = g.dog;
  if (y.stage === 'cargo')
    return { at: p.crates[0], reach: 2.17, side: p.crates[0].x - d.x > Math.abs(d.z - crateStart.z) };
  if (y.stage === 'ready') return { at: y, reach: 3.3, side: y.z - d.z > Math.abs(y.x - d.x) };
  if (y.stage === 'corner') return { at: y, reach: 3.3, side: d.x - y.x > Math.abs(y.z - d.z) };
}
export function yardHint(g) {
  const t = yardTarget(g);
  if (!t) return '';
  const near = gap(g.dog, t.at) <= t.reach;
  if (g.port.yard.stage === 'cargo')
    return near && t.side
      ? 'Гавкни, чтобы сдвинуть ящик под крюк'
      : g.dog.x > t.at.x - 0.94
        ? 'Обойди ящик слева  ←'
        : 'Подойди к ящику  ' + (g.dog.z > t.at.z ? '↑' : '↓');
  if (g.port.yard.stage === 'ready')
    return near && t.side ? 'Гавкни вдоль следов  ↓' : 'Обеги сторожку. Встань сверху  ↑';
  return near && t.side ? 'Гавкни в сторону помоста  ←' : 'Зайди к сторожке справа  →';
}
function next(y, stage) {
  y.stage = stage;
  y.age = 0;
}
export function pushYard(g) {
  const p = g.port,
    y = p.yard;
  const t = yardTarget(g);
  if (!t || gap(g.dog, t.at) > t.reach) return;
  if (!t.side) {
    y.miss = g.time;
    y.dx = Math.sign(t.at.x - g.dog.x);
    y.dz = Math.sign(t.at.z - g.dog.z);
    g.emit(y.stage === 'cargo' ? 'crate' : 'foot', t.at);
    return;
  }
  if (y.stage === 'cargo') {
    Object.assign(t.at, craneMark, { age: 0, done: true });
    p.craneStart = g.time;
    next(y, 'lifting');
    g.emit('crate', crateStart);
  } else next(y, y.stage === 'ready' ? 'forward' : 'climb');
}

export function tickYard(g, dt) {
  const p = g.port,
    y = p.yard;
  if (p.finished[2]) return false;
  const a = (y.age += dt);
  if (y.stage === 'lifting') {
    if (a >= 0.48 && a - dt < 0.48) g.emit('rope', craneMark);
    if (a >= 1.04) next(y, 'returning');
  }
  const returning = y.stage === 'returning';
  tickWaiting(g, p.watch, y, gap(g.dog, yardOrigin) < 6.78, returning && y.age >= 1.97, dt);
  if (returning && p.watch.shut != null) next(y, 'rising');
  if (y.stage === 'rising' && waitingPose(p.watch, g.time).ready) next(y, 'down');
  const move = moves[y.stage];
  if (move) {
    const { from, to, duration } = move;
    const u = smooth((y.age / duration - 0.1) / 0.9);
    y.x = mix(from.x, to.x, u);
    y.z = mix(from.z, to.z, u);
    for (const f of [0.34, 0.68]) if (y.age >= duration * f && y.age - dt < duration * f) g.emit('foot', y);
    if (y.age >= duration) {
      next(y, move.next);
      g.emit('land', y);
    }
  }
  if (y.stage === 'raising' && y.age >= 0.55) {
    next(y, 'lit');
    return true;
  }
  return false;
}

// The same performance drives the live scene and the sprites. The sleeve
// catches for a beat on the latch before disappearing into the doorway.
export function yardPose(g) {
  const y = g.port.yard,
    stage = y.stage,
    a = y.age;
  const pose = waitingPose(g.port.watch, g.time);
  const move = moves[stage],
    u = move ? Math.min(1, a / move.duration) : 0;
  const stride = Math.sin(u * tau * 1.5);
  const ret = stage === 'returning';
  // The signalwoman hears the trumpet across the bay. Lower the glove,
  // turn towards the high road, then lift it as the crane answers.
  const call = stage === 'cargo' && g.port.survey?.job === 2 ? g.port.survey.age : 0;
  const facing = smooth((call - 0.39) / 0.47);
  const greet = 1 - smooth((call - 0.32) / 0.21) + smooth((call - 0.76) / 0.29);
  const hurry = ret ? smooth(a / 1.51) : pose.closed ? 1 : 0;
  const inside = ret ? smooth((a - 1.31) / 0.41) : pose.closed ? 1 : 0;
  const snag = ret ? smooth((a - 1.53) / 0.18) * (1 - smooth((a - 1.79) / 0.145)) : 0;
  const rock = Math.sin(Math.PI * smooth((g.time - y.miss) / 0.44));
  const lane = stage === 'climb' || stage === 'raising' || stage === 'lit';
  const height = stage === 'climb' ? smooth((u - 0.41) / 0.42) : lane ? 1 : 0;
  const down = stage === 'down' ? smooth(u) : onMark(y, foundation) ? 0 : 1;
  return {
    ...pose,
    ...y,
    stride,
    rock,
    floor: 0.135 * (1 - down) + 0.56 * height,
    hop: 0.107 * stride ** 2 + (stage === 'climb' ? 0.26 * Math.sin(u * Math.PI) : 0),
    turn: stage === 'corner' ? smooth(a / 0.39) : lane ? 1 : 0,
    open: (ret ? smooth((a - 0.99) / 0.39) : 0) * (1 - smooth((a - 1.72) / 0.25)) + snag * 0.16,
    snag,
    worker: {
      x: mix(yardOrigin.x - 2.66, foundation.x - 0.46, hurry),
      z: mix(yardOrigin.z - 3.26, foundation.z + 1.28, hurry) - 0.57 * inside,
      height: 0.164 * inside,
      yaw: (Math.PI / 2) * (hurry + inside) + 2.81 * facing,
      wave: 1.18 * greet * (1 - smooth(hurry / 0.23)),
      walk: ret && inside < 1 ? 1 : 0,
      visible: inside < 1,
    },
    flag: stage === 'raising' ? smooth(a / 0.55) : stage === 'lit' ? 1 : 0,
    landing: move || !pose.ready ? 0 : Math.sin(22 * a) * Math.exp(-7 * a),
  };
}
