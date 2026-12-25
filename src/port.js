import { mix } from './math.js';
import { smooth } from './motion.js';

export const Z = 2.55,
  INSPECT = 6.7,
  SAIL = 7.6,
  HOME = 9.6;
const point = (x, z) => ({ x, z: z + Z });
export const nodes = [
  { ...point(0, 0), name: 'Рыночная площадь' },
  { ...point(17, 0), name: 'Рыбацкая слобода' },
  { ...point(17, -17), name: 'Ветряная коса', job: 0 },
  { ...point(38, -17), name: 'Три колокола', job: 1 },
  { ...point(17, 17), name: 'Старая верфь', job: 2 },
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
export const docks = [point(16, 19), point(18, 19)];
export const nest = point(42, 14.4),
  mooring = point(42.4, 0);
export const lost = [point(33.9, 14.5), point(36, 20.05), point(41.5, 20.5)];
export const distance = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);
const nearest = (a, items) => items.reduce((j, p, i) => (distance(a, p) < distance(a, items[j]) ? i : j), 0);
export const sector = (d) => nearest(d, nodes);
export const isPort = (g) =>
  ['signal', 'port', 'sail', 'rescue', 'sailhome'].includes(g.phase) ||
  (g.phase === 'walk' && g.dog.x > 5.81);
export const onBoard = (g) => ['sail', 'sailhome'].includes(g.phase);

export function createPort() {
  return {
    finished: [false, false, false, false],
    selected: -1,
    flash: -1,
    flashTime: 0,
    rot: [0, 2, 2, 3],
    turning: [0, 0, 0, 0],
    live: 0,
    round: 0,
    correct: 0,
    play: -1,
    listening: false,
    crates: [point(14, 15), point(20, 15)].map((p) => ({ ...p, from: p, age: 1, done: false })),
    chicks: lost.map((p) => ({ ...p, found: false })),
    path: [],
    bath: { ...point(63.6, 0), fromX: 63.6, age: 1 },
    stamp: 0,
    news: '',
    toast: 0,
  };
}
export function passable(x, z, walk = false) {
  if (x <= 5.81) return false;
  if (nodes.slice(1).some((n) => Math.abs(x - n.x) <= 6.13 && Math.abs(z - n.z) <= 4.83)) return true;
  if (walk && x > 43 && x < 57 && Math.abs(z - Z) <= 1.44) return true;
  return links.some(([i, j]) => {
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
  [11.83, Z + 13.26, 1.1, 1.02],
  [21.896, Z + 12.436, 1.57, 1.1],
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
  p.finished[j] = true;
  if (j === 0) p.millStart = g.time;
  p.stamp = g.time;
  p.selected = j;
  p.listening = false;
  p.departure = 0;
  if (j !== 1) g.emit('bell', g.dog);
  if (p.finished.every(Boolean)) g.emit('horn', mooring);
  note(
    g,
    ['Мельница снова крутится!', 'Колокольня ответила!', 'Груз принят!', 'Все птенцы в гнезде!'][j],
    2.65,
  );
}
export function portMove(g, x, z, dt) {
  const d = g.dog,
    p = g.port;
  const len = Math.hypot(x, z);
  const step = (dt * 4.75) / Math.max(1, len);
  const valid = (u, v) => {
    if (g.phase === 'rescue' && distance({ x: u, z: v }, { x: p.bath.x, z: Z }) < 1.38) return false;
    // Slide past the main buildings without losing the dog behind a roof.
    if (u > 10 && solids.some(([cx, cz, w, h]) => Math.abs(u - cx) < w && Math.abs(v - cz) < h)) return false;
    if (
      !p.finished[2] &&
      g.phase === 'port' &&
      p.crates.some((o) => Math.abs(u - o.x) < 0.935 && Math.abs(v - o.z) < 0.935)
    )
      return false;
    if (g.phase === 'port' && u <= 5.81) return u >= -5.81 && v >= -3.55 && v <= 4.25;
    if (g.phase === 'walk' && u <= 5.81) return v >= -3.55 && v <= 4.25;
    return passable(u, v, g.phase === 'walk');
  };
  const x0 = d.x,
    z0 = d.z;
  if (valid(d.x + x * step, d.z)) d.x += x * step;
  if (valid(d.x, d.z + z * step)) d.z += z * step;
  const speed = distance(d, { x: x0, z: z0 }) / (dt * 4.75);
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
function rotate(g) {
  const p = g.port,
    d = g.dog,
    j = nearest(d, vanes);
  if (distance(d, vanes[j]) > 1.92) return note(g, 'Ближе к стрелке на настиле');
  attract(g, vanes[j]);
  p.rot[j] = (p.rot[j] + 1) % 4;
  p.turning[j] += 0.24;
  p.live = 0;
  while (p.live < 4 && p.rot[p.live] === turns[p.live]) p.live++;
  g.emit('latch', vanes[j]);
  if (p.live === 4) finish(g, 0);
}
function listen(p) {
  p.play = 0;
  p.flash = -1;
  p.correct = 0;
  p.listening = true;
}
function ringBell(g) {
  const p = g.port,
    d = g.dog;
  if (p.listening) return;
  const i = nearest(d, bells);
  if (distance(d, bells[i]) > 2.36) {
    listen(p);
    return;
  }
  attract(g, bells[i]);
  if (i !== patterns[p.round][p.correct]) {
    note(g, 'Ещё раз. Следи за вспышками', 1.8);
    listen(p);
    return;
  }
  p.flash = i;
  p.flashTime = 0.51;
  g.emit('bell', bells[i]);
  if (++p.correct === patterns[p.round].length) {
    if (++p.round === patterns.length) finish(g, 1);
    else {
      listen(p);
      p.play = -0.69;
      note(g, 'Верно! Слушай дальше', 1.34);
    }
  }
}
function push(g) {
  const p = g.port,
    d = g.dog;
  const c = p.crates.filter((b) => !b.done).sort((a, b) => distance(a, d) - distance(b, d))[0];
  if (!c || distance(c, d) > 2.17) return note(g, 'Гавкни рядом с ящиком');
  if (c.age < 0.41) return;
  const dx = c.x - d.x,
    dz = c.z - d.z;
  if (Math.hypot(dx, dz) < 0.44) return note(g, 'Отступи на шаг от ящика');
  const horiz = Math.abs(dx) > Math.abs(dz);
  const dest = { x: c.x + (horiz ? 2 * Math.sign(dx) : 0), z: c.z + (horiz ? 0 : 2 * Math.sign(dz)) };
  attract(g, c);
  if (
    Math.abs(dest.x - 17) > 3.01 ||
    Math.abs(dest.z - Z - 17) > 2.01 ||
    p.crates.some((o) => o !== c && distance(o, dest) < 1)
  ) {
    return note(g, 'Зайди с другой стороны');
  }
  c.from = { x: c.x, z: c.z };
  Object.assign(c, dest);
  c.age = 0;
  c.done = docks.some((o) => distance(o, c) < 0.05);
  g.emit(c.done ? 'rope' : 'land', c);
  if (p.crates.every((o) => o.done)) {
    p.craneStart = g.time;
    finish(g, 2);
  }
}
function callChick(g) {
  const p = g.port,
    d = g.dog;
  const chick = p.chicks.find((c) => !c.found && distance(d, c) < 2.33);
  if (!chick)
    return note(
      g,
      p.chicks.every((c) => c.found) ? 'Подведи их к большой чайке' : 'Подойди к птенцу и гавкни',
    );
  chick.found = true;
  chick.follow = p.chicks.filter((c) => c.found).length;
  chick.since = g.time;
  attract(g, chick);
  g.emit('gull', chick);
}
export function portBark(g) {
  const p = g.port,
    d = g.dog;
  g.lastBark = g.time;
  g.face = d.yaw;
  g.emit('bark', d);
  if (g.phase === 'walk') return;
  if (g.phase === 'rescue') {
    const b = p.bath;
    if (b.age < 0.64) return;
    attract(g, b);
    if (distance(d, b) > 3.35) return note(g, 'Подбеги к бане поближе');
    if (d.x - b.x < 0.9 || Math.abs(d.z - Z) > 2.21) return note(g, 'Зайди справа, чтобы гнать баню влево');
    b.fromX = b.x;
    b.x -= 2.2;
    b.age = 0;
    return;
  }
  const n = nodes[sector(d)];
  if (n === nodes[6] && p.finished.every(Boolean)) {
    if (distance(d, mooring) > 2.43) return note(g, 'Гавкни у красного круга справа');
    p.from = { ...d };
    p.toast = 0;
    g.enter('sail');
    g.emit('horn', d);
    return;
  }
  if (n.job === undefined || p.finished[n.job]) return;
  p.toast = 0;
  [rotate, ringBell, push, callChick][n.job](g);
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
    p.listening = false;
    p.flash = -1;
    return;
  }
  if (!p.inTower) {
    listen(p);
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
        g.emit('bell', bells[p.flash]);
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
    const target = end
      ? { x: nest.x - 1.67 + i * 1.644, z: nest.z + (i === 1 ? -1.137 : 0.639) }
      : p.path[Math.min(c.follow * 8, p.path.length - 1)];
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
    if (prev < 0.63 && b.age >= 0.63) {
      g.emit('land', b);
      if (b.x < 55.1) {
        p.from = { ...g.dog };
        p.toast = 0;
        g.enter('sailhome');
        return true;
      }
    }
  }
  if (p.selected >= 0 && g.time - p.stamp > 0.31 && (Math.hypot(x, z) > 0.1 || p.departure > 0))
    p.departure = Math.min(1, p.departure + dt * 2.7);
  portMove(g, x, z, dt);
  for (let i = 0; i < 4; i++) p.turning[i] = Math.max(0, p.turning[i] - dt);
  for (const box of p.crates) box.age += dt;
  if ((p.flashTime -= dt) <= 0) p.flash = -1;
  if (!p.finished[1]) updateBell(g, dt);
  follow(g, dt);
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
  const u = smooth(b.age / 0.632);
  return {
    x: mix(b.fromX, b.x, u),
    z: Z,
    height: 0.59 * Math.sin(u * Math.PI),
    mode: u < 1 ? 'step' : 'idle',
    gait: b.age * 11,
  };
}

// Route across the connected piers. Each edge has a visible line of
// painted planks. The hint is for the next junction, not a straight swim.
export function route(g) {
  const p = g.port,
    d = g.dog,
    i = sector(d);
  const queue = [[i]],
    seen = new Set([i]);
  while (queue.length) {
    const path = queue.shift(),
      k = path.at(-1),
      v = nodes[k];
    if ((v.job !== undefined && !p.finished[v.job]) || (k === 6 && p.finished.every(Boolean))) return path;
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
  if (p.toast > 0) return p.news;
  if (g.phase === 'signal')
    return g.age < 1.23 || g.age > 6.18
      ? ''
      : g.age < 4.26
        ? 'Паром ждёт четыре огня'
        : 'Баня осталась за проливом';
  if (onBoard(g)) return '';
  if (g.phase === 'rescue') {
    const b = p.bath;
    if (b.age < 0.61) return '';
    if (d.x - b.x < 0.9) return 'Обеги баню и встань справа  →';
    if (distance(d, b) > 3.35) return 'Ближе к бане';
    return 'Лаем загони баню на паром  ←';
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
    if (Math.abs(align) > 1.54)
      return 'К середине причала  ' + (horizontal ? arrow(0, align) : arrow(align, 0));
    return nodes[path.at(-1)].name + '  ' + arrow(to.x - d.x, to.z - d.z);
  }
  if (distance(n, d) > 6.78) return n.name + '  ' + arrow(n.x - d.x, n.z - d.z);
  if (n.job === 0) {
    const v = vanes[p.live];
    return distance(v, d) < 1.92
      ? 'Гавкай, чтобы повернуть стрелку'
      : 'Веди свет по дорожке  ' + arrow(v.x - d.x, v.z - d.z);
  }
  if (n.job === 1) {
    if (!p.inTower) return 'Подбеги к колоколам';
    if (p.listening) return 'Запомни порядок вспышек';
    return 'Повтори лаем у колоколов  ·  ' + p.correct + ' / ' + patterns[p.round].length;
  }
  if (n.job === 2) return 'Лаем сдвинь ящики на полосатые метки';
  if (n.job === 3) {
    const count = p.chicks.filter((c) => c.found).length;
    return count === 3
      ? 'Отведи птенцов к гнезду  ' + arrow(nest.x - d.x, nest.z - d.z)
      : 'Позови птенцов по одному  ·  ' + count + ' / 3';
  }
  return distance(d, mooring) < 2.43 ? 'Гавкни, чтобы отплыть' : 'Паром готов  →';
}

// One shared rig for both renderers. The crane takes its load to the hook
// only after the two placement tests have succeeded.
export function cargoPose(g, index) {
  const b = g.port.crates[index],
    u = smooth(b.age / 0.41);
  const time = g.time - (g.port.craneStart ?? g.time);
  const lift = smooth((time - 0.54) / 0.84),
    haul = smooth((time - 1.21) / 1.53);
  const drop = smooth((time - 2.65) / 0.64);
  return {
    x: mix(mix(b.from.x, b.x, u), 16.061, haul),
    z: mix(mix(b.from.z, b.z, u), 15.81, haul),
    y: 0.053 + 0.26 * Math.sin(u * Math.PI) + (lift - drop) * 2.247 + index * haul * 1.487,
    roll: 0.081 * Math.sin(2 * Math.PI * u) + 0.096 * Math.sin(haul * Math.PI),
    line: g.port.finished[2] && time < 3.52,
  };
}
