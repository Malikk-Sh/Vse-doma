import { tickLaunch } from './launch.js';
import { boots, yardOrigin, shoreClear, onCoast, shorePath } from './living-shore.js';
import {
  nest,
  sleepSpot,
  flightState,
  tipClear,
  colony,
  lessonTarget,
  beginLesson,
  tickLesson,
  flightPose,
} from './rookery.js';
export { nest };
import { leaveSail } from './neighbours.js';
import { MARKET, JOIN, coastClear, eastern, sideWalk, beachObstacle } from './shore.js';
import {
  boardingSlide,
  makeTram,
  onLine,
  tramClear,
  tramBark,
  tramTarget,
  tramHint,
  tramTick,
} from './tram.js';
import { atTrumpet, callAcross, lookoutHint, watchShore } from './lookout.js';
import { Z } from './terrain.js';
import { mix } from './math.js';
import { smooth } from './motion.js';
import { waiting } from './waiting.js';
import {
  crateStart,
  craneMark,
  makeYard,
  pushYard,
  yardClear,
  yardHint,
  yardTarget,
  tickYard,
} from './yard.js';
export { cargoPose } from './yard.js';

export { Z };
export const INSPECT = 6.7,
  SAIL = 7.6,
  HOME = 9.6;
const point = (x, z) => ({ x, z: z + Z });
export const nodes = [
  { ...point(MARKET, 0), name: 'Рыночная площадь' },
  { ...point(17, 0), name: 'Рыбацкая слобода' },
  { ...point(17, -17), name: 'Ветряная коса', job: 0 },
  { ...point(38, -17), name: 'Три колокола', job: 1 },
  { ...yardOrigin, name: 'Старая верфь', job: 2 },
  { ...point(38, 17), name: 'Птичий остров', job: 3 },
  { ...point(38, 0), name: 'Паромная' },
  { ...point(61, 0), name: 'Банный мыс' },
];
export const links = [
  [0, 1],
  [1, 2],
  [2, 3],
  [3, 6],
  [1, 4],
  [4, 5],
  [5, 6],
  [1, 6],
];
export const vanes = [point(14, -19.45), point(14, -14.55), point(20, -14.55), point(20, -19.45)];
export const turns = [2, 1, 0, 1];
export const bells = [point(34.1, -17.5), point(38, -19.42), point(41.9, -17.5)];
export const patterns = [
  [0, 2],
  [1, 0, 2],
  [2, 0, 1, 0],
];
// The final call is an optional encore, never a condition for sailing.
export const requiredRounds = patterns.length - 1;
export const docks = [craneMark];
export const mooring = point(42.4, 0);
export const lost = [point(33.9, 14.5), point(36, 20.05), point(41.5, 20.5)];
export const distance = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);
const nearest = (a, items) => items.reduce((j, p, i) => (distance(a, p) < distance(a, items[j]) ? i : j), 0);
export const sector = (d) => nearest(d, nodes);
export const isPort = (g) =>
  ['signal', 'port', 'sail', 'rescue', 'sailhome'].includes(g.phase) || (g.phase === 'walk' && eastern(g));
export const onBoard = (g) => ['sail', 'sailhome'].includes(g.phase);

export function createPort() {
  return {
    finished: [false, false, false, false],
    selected: -1,
    descent: 0,
    survey: null,
    waypoint: null,
    flash: -1,
    flashTime: 0,
    rot: [turns[0], 0, turns[2], 3],
    turning: [0, 0, 0, 0],
    live: 1,
    round: 0,
    correct: 0,
    play: -1,
    listening: false,
    crates: [{ ...crateStart, from: crateStart, age: 1, done: false }],
    yard: makeYard(),
    tram: makeTram(),
    watch: waiting(),
    flight: flightState(),
    chicks: lost.map((p) => ({ ...p, found: false })),
    path: [],
    bath: { ...point(63.6, 0), id: 'bath', fromX: 63.6, fromZ: Z, age: 2, step: 0 },
    stamp: 0,
    news: '',
    toast: 0,
  };
}
export function passable(x, z, walk = false) {
  if ((z > 6.9 || z < -9.1) && beachObstacle(x, z)) return false;
  if (shoreClear(x, z)) return true;
  if (x > 0 && x < 22 && z > 7.69 && z < 14.5) return false;
  if (colony(x, z) && tipClear(x, z)) return true;
  if (sideWalk(x, z)) return true;
  if (z > 9.45 && z < 14.5 && x < 25) return false;
  if (x < 27.8 && z > -14.45 && z < 9.5 && (x < 10.85 || z > -6.21)) {
    if (coastClear(x, z)) return true;
    if (z > 6) return false;
    if (x < 15.4 || (x > 18.6 && (x < 21 || Math.abs(z - Z) > 1.56))) return false;
  }
  if (
    nodes
      .slice(2)
      .some((n) => n.job !== 2 && n.job !== 3 && Math.abs(x - n.x) <= 6.13 && Math.abs(z - n.z) <= 4.83)
  )
    return true;
  if (walk && x > 43 && x < 57 && Math.abs(z - Z) <= 1.44) return true;
  return links.some(([i, j]) => {
    if (!i || i === 4 || j === 4) return false;
    const a = nodes[i],
      b = nodes[j];
    if (a.x === b.x) return Math.abs(x - a.x) <= 1.6 && z >= Math.min(a.z, b.z) && z <= Math.max(a.z, b.z);
    return x >= a.x && x <= b.x && Math.abs(z - a.z) <= 1.56;
  });
}
const solids = [
  [12.94, Z - 4.414, 1.98, 1.37],
  [21.08, Z - 4.516, 1.663, 1.33],
  [12.19, Z - 21.64, 1.377, 1.148],
  [22.06, Z - 20.775, 1.453, 1.292],

  [41.925, Z - 4.48, 1.93, 1.439],
  [42, Z + 14.4, 1.03, 1.03],
  ...bells.map((b) => [b.x, Z - 21.464, 1.334, 0.741]),
];
function note(g, text, t = 2.2) {
  g.port.news = text;
  g.port.toast = t;
}
export function finish(g, j) {
  const p = g.port;
  if (p.finished[j]) return;
  p.finished[j] = true;
  if (j === 2) p.launchAt = g.time;
  if (j === 0) p.millStart = g.time;
  p.stamp = g.time;
  p.selected = j;
  p.listening = false;
  p.departure = 0;
  if (j !== 1) g.emit('bell', g.dog);
  if (p.finished.every(Boolean)) g.emit('horn', mooring);
  note(
    g,
    ['Мельница снова крутится!', 'Колокольня ответила!', 'Сторожка подняла флаг!', 'Все птенцы в гнезде!'][j],
    2.65,
  );
}
export function portMove(g, x, z, dt) {
  const d = g.dog,
    p = g.port;
  const len = Math.hypot(x, z);
  const step = (dt * 4.75) / Math.max(1, len);
  const bath = g.phase === 'rescue' ? cart(g) : null;
  const valid = (u, v) => {
    if (bath && distance({ x: u, z: v }, bath) < Math.min(1.38, distance(d, bath))) return false;
    // Slide past the main buildings without losing the dog behind a roof.
    if (u > 10 && solids.some(([cx, cz, w, h]) => Math.abs(u - cx) < w && Math.abs(v - cz) < h)) return false;
    if (v > 13 && u < 24 && !yardClear(g, u, v)) return false;
    if (u <= JOIN) return coastClear(u, v);
    if (v < -20 && sideWalk(u, v)) return true;
    if (v < -20 || (v < -16 && Math.abs(u - 27.5) < 3)) return tramClear(p.tram, u, v);
    return passable(u, v, g.phase === 'walk');
  };
  const x0 = d.x,
    z0 = d.z;
  const pieces = Math.max(1, Math.ceil((step * len) / 0.09));
  for (let k = 0; k < pieces; k++) {
    if (valid(d.x + (x * step) / pieces, d.z)) d.x += (x * step) / pieces;
    if (valid(d.x, d.z + (z * step) / pieces)) d.z += (z * step) / pieces;
    else if (onLine(d) && Math.abs(x) < 0.1) {
      const shift = boardingSlide(p.tram, d, z * step);
      if (shift && valid(d.x + shift, d.z)) d.x += shift;
    }
  }
  p.leadX = (p.leadX || 0) + ((d.x - x0) / (dt * 4.75) - (p.leadX || 0)) * (1 - Math.exp(-dt * 5.2));
  p.leadZ = (p.leadZ || 0) + ((d.z - z0) / (dt * 4.75) - (p.leadZ || 0)) * (1 - Math.exp(-dt * 4.2));
  const speed = distance(d, { x: x0, z: z0 }) / (dt * 4.75);
  if (g.phase === 'walk' && d.x <= JOIN) {
    d.x -= MARKET;
    p.east = false;
    for (const q of g.tracks) q.x -= MARKET;
  }
  d.speed += (speed - d.speed) * 0.27;
  d.gait += dt * 15 * d.speed;
  if (len > 0.01 || g.time - g.lastBark < 0.25) turn(d, len > 0.01 ? Math.atan2(x, z) : g.face);
}
function turn(d, yaw) {
  d.yaw += Math.atan2(Math.sin(yaw - d.yaw), Math.cos(yaw - d.yaw)) * 0.33;
}

function attract(g, obj) {
  const d = g.dog;
  g.face = Math.atan2(obj.x - d.x, obj.z - d.z);
}
function rotate(g, j) {
  const p = g.port;
  p.rot[j] = (p.rot[j] + 1) % 4;
  p.turning[j] += 0.24;
  p.live = 0;
  while (p.live < turns.length && p.rot[p.live] === turns[p.live]) p.live++;
  g.emit('latch', vanes[j]);
  if (p.live === turns.length) finish(g, 0);
}
function listen(p) {
  p.play = 0;
  p.flash = -1;
  p.correct = 0;
  p.listening = true;
}
function ringBell(g, i) {
  const p = g.port;
  if (p.finished[1] && !p.encore) {
    p.encore = true;
    listen(p);
    return;
  }
  if (i !== patterns[p.round][p.correct]) {
    note(g, 'Ещё раз. Следи за вспышками', 1.8);
    listen(p);
    return;
  }
  p.flash = i;
  p.flashTime = 0.51;
  g.emit('bell', bells[i], { tone: i });
  if (++p.correct === patterns[p.round].length) {
    p.correct = 0;
    p.round++;
    if (p.round === requiredRounds) finish(g, 1);
    else if (p.round === patterns.length) {
      p.encore = false;
      p.reply = g.time;
      g.emit('horn', buoy);
    } else {
      listen(p);
      p.play = -0.69;
      note(g, 'Верно! Слушай дальше', 1.34);
    }
  }
}

export const buoy = point(44.95, -19.2);
const crossing = [0, 1.01, 1.55];
function bathTarget(g) {
  const b = g.port.bath,
    d = g.dog;
  if (b.step === 2 || b.age < crossing[b.step]) return;
  const dx = d.x - b.x,
    dz = d.z - b.z;
  return {
    at: b,
    reach: 3.35,
    side: b.step === 0 ? dx >= 0.9 && Math.abs(dz) <= 2.21 : dz >= 0.9 && Math.abs(dx) <= 1.63,
  };
}
function bathHint(g) {
  const target = bathTarget(g);
  if (!target) return '';
  const b = target.at;
  if (!target.side) return b.step === 0 ? 'Обеги баню и встань справа  →' : 'Трап качнулся. Зайди снизу  ↓';
  if (distance(g.dog, b) > target.reach) return 'Ближе к бане';
  return b.step === 0 ? 'Лаем направь баню к трапу  ←' : 'Гавкни, чтобы выровнять заход  ↑';
}
function pushBath(g) {
  const b = g.port.bath;
  b.fromX = b.x;
  b.fromZ = b.z;
  b.step++;
  b.x = b.step === 1 ? 60.7 : 54.04;
  b.z = b.step === 1 ? Z + 0.83 : Z;
  b.age = 0;
}
function callChick(g, chick) {
  const p = g.port;
  chick.found = true;
  chick.follow = p.chicks.filter((c) => c.found).length;
  chick.since = g.time;
  g.emit('gull', chick);
}

// Share the actual receiver, range and side of approach with the hint,
// the bark ripple and the action. Silence in a demonstration is intentional.
export function portTarget(g) {
  if (onLine(g.dog)) return tramTarget(g);
  const horn = atTrumpet(g);
  if (horn) return horn;
  if (g.phase === 'rescue') return bathTarget(g);
  const lesson = lessonTarget(g);
  if (lesson) return lesson;
  if (g.phase !== 'port') return;
  const p = g.port,
    d = g.dog,
    n = nodes[sector(d)];
  if (n === nodes[6] && p.finished.every(Boolean)) return { at: mooring, reach: 2.43 };
  if (n.job === 1 && p.inTower && !p.listening && p.round < patterns.length) {
    const index = nearest(d, bells);
    return { at: bells[index], index, reach: 2.36 };
  }
  if (n.job === undefined || p.finished[n.job]) return;
  if (n.job === 0) {
    const index = nearest(d, vanes);
    return { at: vanes[index], index, reach: 1.92 };
  }
  if (n.job === 2) return yardTarget(g);
  if (n.job === 3) {
    const left = p.chicks.filter((c) => !c.found);
    if (left.length) return { at: left[nearest(d, left)], reach: 2.33 };
  }
}
export const hears = (g, target) => target && distance(g.dog, target.at) <= target.reach;
export function portBark(g) {
  const p = g.port,
    d = g.dog,
    t = portTarget(g);
  const close = hears(g, t);
  g.lastBark = g.time;
  g.face = d.yaw;
  p.range = close ? t.reach : 0;
  g.emit('bark', d, { range: p.range });
  if (!close && distance(d, boots) < 2.57) p.rattleAt = g.time;
  if (onLine(d)) {
    if (close) {
      attract(g, t.at);
      tramBark(g, t);
    }
    return;
  }
  if (!t) return;
  p.toast = 0;
  if (!close) {
    if (t.at === mooring) note(g, 'Гавкни у красного круга справа');
    if (p.waypoint == null && nodes[sector(d)].job === 1 && (!p.finished[1] || p.encore)) listen(p);
    return;
  }
  attract(g, t.at);
  if (t.lesson) return beginLesson(g, t.lesson);
  if (t.view != null) return callAcross(g, t.view);
  // Walking through the tower with a destination pinned is a through
  // journey. A deliberate call at a bell starts its demonstration.
  if (p.waypoint != null && p.inTower && !p.finished[1] && bells.includes(t.at)) {
    p.waypoint = null;
    listen(p);
    return;
  }
  // A local action always takes precedence over a previously pinned route.
  if (t.side !== false) p.waypoint = null;
  if (g.phase === 'rescue') {
    if (t.side) pushBath(g);
    return;
  }
  if (t.at === mooring) {
    p.from = { ...d };
    leaveSail(g);
    g.enter('sail');
    g.emit('horn', d);
    return;
  }
  switch (nodes[sector(d)].job) {
    case 0:
      rotate(g, t.index);
      break;
    case 1:
      ringBell(g, t.index);
      break;
    case 2:
      pushYard(g);
      break;
    case 3:
      callChick(g, t.at);
      break;
  }
}
export function ferry(g) {
  const a = g.age;
  if (g.phase === 'sail') return point(46.43 + 7.61 * smooth((a - 1.6) / 4.3), 0);
  if (g.phase === 'sailhome') {
    if (a < 4.4) return point(54.04 - 7.83 * smooth((a - 1.46) / 3.35), 0);
    return { x: 0, z: 13.21 - 6.426 * smooth((a - 4.4) / 3.4) };
  }
  return point(g.phase === 'rescue' ? 54.04 : 46.43, 0);
}
function ride(g, dt) {
  const d = g.dog,
    p = g.port,
    f = ferry(g),
    a = g.age,
    going = g.phase === 'sail';
  const fromX = d.x,
    fromZ = d.z;
  const board = smooth(a / 1.53);
  const leave = going ? smooth((a - 5.92) / 1.68) : smooth((a - 7.71) / 1.89);
  d.x = mix(mix(p.from.x, f.x + (going ? 0 : 1.54), board), going ? 57.5 : 1.42, leave);
  d.z = mix(mix(p.from.z, f.z + (going ? 0 : 0.91), board), Z, leave);
  d.height =
    0.43 * Math.sin(Math.PI * board) + 0.57 * Math.sin(Math.PI * leave) + 0.175 * board * (1 - leave);
  const moved = Math.hypot(d.x - fromX, d.z - fromZ);
  d.speed = board < 1 || leave > 0 ? Math.min(1, moved / (4 * dt)) : 0;
  d.gait += dt * 13 * d.speed;
  turn(d, going ? 1.57 : a < 4.4 ? -1.57 + 0.946 * smooth((a - 1.74) / 1.21) : a < 7.7 ? -0.33 : Math.PI);
  if (a >= 1.53 && a - dt < 1.53) g.emit('splash', d);
  if (a >= 2.04 && a - dt < 2.04) g.emit('rope', d);
  if (a >= 3.18 && a - dt < 3.18) g.emit('gull', d);
  if (a >= 6.38 && a - dt < 6.38) g.emit('splash', d);
  if (going && a >= SAIL) {
    g.enter('rescue');
    g.emit('bell', d);
  } else if (!going && a >= HOME) {
    g.bringBath();
  }
}

function updateBell(g, dt) {
  const p = g.port;
  const near = distance(g.dog, nodes[3]) <= 5.94;
  if (!near) {
    p.inTower = false;
    p.encore = false;
    p.listening = false;
    p.flash = -1;
    return;
  }
  if (!p.inTower) {
    if (!p.finished[1] && p.waypoint == null) listen(p);
    p.inTower = true;
  }
  if (p.listening) {
    const before = p.play;
    p.play += dt;
    const melody = patterns[p.round];
    for (let i = 0; i < melody.length; i++) {
      const cue = 0.827 + i * 0.974;
      if (before < cue && p.play >= cue) {
        p.flash = melody[i];
        p.flashTime = 0.624;
        g.emit('bell', bells[p.flash], { tone: p.flash });
      }
    }
    if (p.play > melody.length * 0.974 + 0.71) p.listening = false;
  }
}
function follow(g, dt) {
  const p = g.port,
    d = g.dog;
  if (!p.path.length || distance(p.path[0], d) > 0.108) {
    p.path.unshift({ x: d.x, z: d.z });
    p.path.length = Math.min(36, p.path.length);
  }
  for (const [i, c] of p.chicks.entries()) {
    if (!c.found) continue;
    const end = p.finished[3];
    const target = end ? sleepSpot(i) : p.path[Math.min(c.follow * 8, p.path.length - 1)];
    const dx = target.x - c.x,
      dz = target.z - c.z,
      r = Math.hypot(dx, dz);
    if (r > 0.043) c.yaw = Math.atan2(dx, dz);
    const step = Math.min(1, (dt * 6.2) / Math.max(0.41, r));
    c.walk = r > 0.18;
    c.x += dx * step;
    c.z += dz * step;
  }
  if (!p.finished[3] && p.chicks.every((c) => c.found) && distance(d, nest) < 2.06) finish(g, 3);
}

export function portTick(g, x, z, dt) {
  const p = g.port;
  if (!isPort(g)) return false;
  p.toast = Math.max(0, p.toast - dt);
  if (g.phase === 'signal') {
    g.dog.speed = 0;
    if (g.age >= 0.83 && g.age - dt < 0.83) g.emit('horn', g.dog);
    if (g.age >= 4.21 && g.age - dt < 4.21) g.emit('gull', g.dog);
    if (g.age >= INSPECT) g.enter('port');
    return true;
  }
  if (onBoard(g)) {
    ride(g, dt);
    return true;
  }
  if (g.phase === 'rescue') {
    const b = p.bath;
    const prev = b.age;
    b.age += dt;
    const duration = crossing[b.step];
    if (b.step && prev < duration && b.age >= duration) {
      if (b.step === 2) {
        g.emit('wetFoot', b);
        p.from = { ...g.dog };
        p.toast = 0;
        g.enter('sailhome');
        return true;
      }
      g.emit('land', b);
      g.emit('rope', b);
    }
    if (b.step && b.age < duration && Math.floor(b.age * 3.1) !== Math.floor(prev * 3.1))
      g.emit('foot', { id: 'bath', ...cart(g) });
  }
  if (p.selected >= 0 && g.time - p.stamp > 0.31 && (Math.hypot(x, z) > 0.1 || p.departure > 0))
    p.departure = Math.min(1, p.departure + dt * 2.7);
  watchShore(g, x, z, dt);
  if (g.folk.letter === 2 && g.time - g.folk.mark < 0.34 && Math.hypot(x, z) < 0.06 && !g.folk.dropped) {
    const yaw = g.dog.yaw;
    portMove(g, 0, 0.42, dt);
    g.dog.yaw = yaw;
    turn(g.dog, Math.PI);
  } else portMove(g, x, z, dt);
  tramTick(g, dt);
  // Follow the landing a little farther ahead on the descent. Holding
  // still keeps the last composition, in particular on a touch release.
  if (Math.abs(z) > 0.12) p.descent += ((z > 0 ? 1 : 0) - p.descent) * (1 - Math.exp(-dt * 3.4));
  if (p.waypoint != null && (p.finished[p.waypoint] || distance(g.dog, nodes[p.waypoint + 2]) < 6.78))
    p.waypoint = null;
  for (let i = 0; i < 4; i++) p.turning[i] = Math.max(0, p.turning[i] - dt);
  for (const box of p.crates) box.age += dt;
  if ((p.flashTime -= dt) <= 0) p.flash = -1;
  if (g.phase === 'port') {
    updateBell(g, dt);
    if (tickYard(g, dt)) finish(g, 2);
  }
  tickLaunch(g, dt);
  follow(g, dt);
  tickLesson(g, dt);
  if (p.flight.phase !== 'rest' && Math.hypot(x, z) < 0.025 && g.time - g.lastBark > 0.25) {
    const bird = flightPose(g);
    if (bird && distance(g.dog, p.flight.call) < 2.7)
      turn(g.dog, Math.atan2(bird.x - g.dog.x, bird.z - g.dog.z));
  }
  return true;
}
export function cart(g) {
  const p = g.port,
    b = p.bath;
  if (g.phase === 'sailhome') {
    const f = ferry(g),
      u = smooth((g.age - 8.032) / 1.568);
    return {
      x: f.x - (g.age < 4.4 ? 0.64 : 0),
      z: mix(f.z, 4.5, u),
      height: 0.184 * (1 - u),
      mode: 'approach',
      gait: g.age * 11,
    };
  }
  const u = b.step ? Math.min(1, b.age / crossing[b.step]) : 1;
  const board = b.step === 2;
  const progress = smooth(board ? (u - 0.12) / 0.88 : u);
  return {
    x: mix(b.fromX, b.x, progress),
    z: mix(b.fromZ, b.z, board ? smooth(u / 0.42) : progress),
    height: (board ? 0.17 * progress : 0) + 0.16 * Math.sin(u * Math.PI) ** 2,
    squash: !board && b.step ? Math.sin(Math.PI * smooth((b.age - 0.77) / 0.6)) * 0.23 : 0,
    mode: u < 1 ? 'step' : 'idle',
    gait: b.age * 13,
  };
}
export function gangway(g) {
  const b = g.port.bath;
  if (b.step !== 1) return 0;
  const a = Math.max(0, b.age - 0.72);
  return 0.25 * Math.sin(9 * a) * Math.exp(-1.39 * a) + 0.069 * smooth(a / 0.41);
}

// Route across the connected piers. Each edge has a visible line of
// painted planks. The hint is for the next junction, not a straight swim.
export function route(g) {
  const p = g.port,
    d = g.dog,
    i = sector(d);
  const goal = p.waypoint;
  const queue = [[i]],
    seen = new Set([i]);
  while (queue.length) {
    const path = queue.shift(),
      k = path.at(-1),
      v = nodes[k];
    if (goal != null && !p.finished[goal]) {
      if (v.job === goal) return path;
    } else if ((v.job !== undefined && !p.finished[v.job]) || (k === 6 && p.finished.every(Boolean)))
      return path;
    for (const link of links) {
      if (!link.includes(k)) continue;
      const j = link[0] === k ? link[1] : link[0];
      if (!seen.has(j)) {
        seen.add(j);
        queue.push([...path, j]);
      }
    }
  }
  return [i];
}
function arrow(dx, dz) {
  return Math.abs(dx) > Math.abs(dz) ? (dx > 0 ? '→' : '←') : dz > 0 ? '↓' : '↑';
}
export function portHint(g) {
  if (!isPort(g)) return null;
  const p = g.port,
    d = g.dog;
  if (onLine(d)) return tramHint(g);
  if (!p.survey && !p.waypoint && d.z < -13.4 && Math.abs(d.x - 27.5) < 1.07) return 'К трамваю  ↑';
  if (p.toast > 0) return p.news;
  const hint = lookoutHint(g);
  if (hint !== undefined) return hint;
  if (g.phase === 'signal')
    return g.age < 1.23 || g.age > 6.18
      ? ''
      : g.age < 4.26
        ? 'Паром ждёт четыре огня'
        : 'Баня осталась за проливом';
  if (onBoard(g)) return '';
  if (g.phase === 'rescue') return bathHint(g);
  const target = portTarget(g),
    close = hears(g, target);
  if (p.waypoint == null && p.finished[1] && p.inTower && p.round < patterns.length && g.phase === 'port') {
    if (p.encore)
      return p.listening ? 'Послушай ещё раз' : 'На бис  ·  ' + p.correct + ' / ' + patterns[p.round].length;
    if (close) return 'Ещё один рисунок? Гавкни у колокола';
  }
  if (onCoast(d.x, d.z) && d.z > 6.36) {
    const path = route(g);
    if (path[0] === 4 && d.z >= 21.36 && distance(d, yardOrigin) < 6.78 && !p.finished[2]) return yardHint(g);
    const inbound = !p.finished[2] || ((p.waypoint === 3 || !p.finished[3]) && d.z < 21);
    const east = d.x > 16 && d.z > 18;
    let to = east ? (p.finished[2] ? 5 : 4) : inbound ? 4 : 1;
    let from = east ? (to === 5 ? 4 : 5) : to === 4 ? 1 : 4;
    if (d.z >= 21.1 && d.x <= 16 && p.finished[2]) {
      from = 4;
      to = path[1] === 5 ? 5 : 1;
    }
    const points = shorePath(d, from, to);
    if (points.length) {
      const [x, z] = points[0],
        dx = x - d.x,
        dz = z - d.z;
      const way =
        Math.abs(dx) < Math.abs(dz) * 0.44 || Math.abs(dz) < Math.abs(dx) * 0.44
          ? arrow(dx, dz)
          : dz > 0
            ? dx > 0
              ? '↘'
              : '↙'
            : dx > 0
              ? '↗'
              : '↖';
      return nodes[to].name + '  ' + way;
    }
  }
  if (d.x < 11.15 && d.z > -14.45 && d.z < 8) {
    if (d.x < JOIN && d.z < -2.9) return 'К открытой калитке  ↓';
    if (d.x < JOIN) return '↑ Через сад     Вдоль воды →';
    if (d.z < 0.3 && d.x < -6.8 && d.z > -8.9) return 'По садовой тропе  ↑';
    if (d.z < 0.3 && d.x > 3.1) return 'К эллингу  ↓';
    return d.z < -4.2 ? 'К слободе через сады  →' : 'Рыбацкая слобода  →';
  }
  if (g.phase === 'walk') return sector(d) === 0 ? '←  К площади' : nodes[sector(d)].name;
  const path = route(g),
    n = nodes[path[0]];
  if (path[0] === 0) {
    if (Math.abs(d.z - Z) > 1.55) return d.z < Z ? 'Вниз к правому мостку  ↓' : 'Чуть выше к мосткам  ↑';
    return p.finished.some(Boolean) ? 'К парому через слободу  →' : 'Зажги четыре огня в порту  →';
  }
  if (path.length > 1) {
    const to = nodes[path[1]];
    const horizontal = n.z === to.z;
    const align = horizontal ? n.z - d.z : n.x - d.x;
    if (path[0] === 1 && Math.abs(align) > 1.54) {
      if (!horizontal) return (to.z < Z ? 'К мельнице' : 'К верфи') + '  ' + arrow(align, 0);
      return d.z < Z ? 'Ниже, к парому  ↓' : 'Выше, к парому  ↑';
    }
    if (Math.abs(align) > 1.54)
      return 'К середине причала  ' + (horizontal ? arrow(0, align) : arrow(align, 0));
    return nodes[path.at(-1)].name + '  ' + arrow(to.x - d.x, to.z - d.z);
  }
  if (distance(n, d) > 6.78) return n.name + '  ' + arrow(n.x - d.x, n.z - d.z);
  if (n.job === 0) {
    const v = vanes[p.live];
    return close && target.at === v
      ? 'Гавкай, чтобы повернуть стрелку'
      : 'Веди свет по дорожке  ' + arrow(v.x - d.x, v.z - d.z);
  }
  if (n.job === 1) {
    if (!p.inTower) return 'Подбеги к колоколам';
    if (p.listening) return 'Запомни порядок вспышек';
    return (
      (close ? 'Повтори лаем  ·  ' : 'Подойди к колоколу  ·  ') + p.correct + ' / ' + patterns[p.round].length
    );
  }
  if (n.job === 2) return yardHint(g);
  if (n.job === 3) {
    const count = p.chicks.filter((c) => c.found).length;
    return count === 3
      ? 'Отведи птенцов к гнезду  ' + arrow(nest.x - d.x, nest.z - d.z)
      : (close ? 'Гавкни у птенца  ·  ' : 'Подбеги к птенцу  ·  ') + count + ' / 3';
  }
  return close ? 'Гавкни, чтобы отплыть' : 'Паром готов  →';
}
