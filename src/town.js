import { MARKET, eastern, shoreName, sideWalk, beachObstacle } from './shore.js';
import { onCoast, inChannel } from './living-shore.js';
import { viewAcross } from './lookout.js';
import { nodes, sector, passable } from './port.js';
import { clamp, mix } from './math.js';
import { smooth } from './motion.js';

export const STATION = -27,
  YARD = -13.8,
  MARK = 2.65;
export const TICK = 1.19,
  FLASH = 3 * TICK,
  LENS = 1.48 * TICK;
export const PORCH = { x: STATION, z: 0.74 },
  CAMERA = { x: YARD, z: -0.28 };
export const bridges = [
  { left: -22.05, right: -18.96, z: 2.41, width: 3.72 },
  { left: -8.63, right: -5.81, z: 2.41, width: 3.72 },
  { left: -8.63, right: -5.81, z: -1.64, width: 2.54, shortcut: true },
];
const dist = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);
export const openLane = (g) =>
  g.houses[0].mode === 'safe' || (g.houses[0].mode === 'cross' && g.houses[0].age > 0.42);
export const onPorch = (d) => dist(d, PORCH) < 1.86;
export const nearCamera = (d) => dist(d, CAMERA) < 1.89;
export const isWest = (d) => d.x < -5.81;

// Clip each axis independently so dragging diagonally along a wall lets
// Buksir slide onto a walkway. Rails end just inside the landing.
export function walkable(x, z, open) {
  if (z > 4.25) return !!sideWalk(x, z, true) && !beachObstacle(x, z, true);
  if (x < -32.12 || x > 5.81 || z < -3.55) return false;
  if (x >= -5.81) return !(x > 1.97 && x < 4.98 && z < -2.04);
  if (x <= -22.05) return z >= 0.36;
  if (x >= -18.96 && x <= -8.63) {
    // The bakery cart ends left of the open alley. Leave room for the
    // muzzle in front of the flour bags, without closing the photo booth.
    if (x >= -10.74) return z >= -2.55;
    if (Math.abs(x - YARD) < 1.26) return z >= 0.018;
    return z >= 0.34;
  }
  return bridges.some(
    (b) => x >= b.left && x <= b.right && (!b.shortcut || open) && Math.abs(z - b.z) <= b.width / 2 - 0.276,
  );
}
export function confine(g, prevX, prevZ) {
  const d = g.dog;
  if (g.phase === 'walk' && d.x > 5.81 && passable(d.x + MARKET, d.z, true)) {
    d.x += MARKET;
    g.port.east = true;
    for (const q of g.tracks) q.x += MARKET;
    return;
  }
  d.x = clamp(d.x, -33.28, 5.81);
  d.z = clamp(d.z, -3.55, d.x < -6.31 ? 9.5 : 4.25);
  if (g.timer !== null) {
    d.x = clamp(d.x, YARD - 3.1, YARD + 3.1);
    d.z = Math.max(0.018, d.z);
  }
  if (g.phase === 'bath' && ['queue', 'approach'].includes(g.houses[2].mode)) d.x = Math.max(-5.81, d.x);
  const lane = openLane(g);
  if (!walkable(d.x, prevZ, lane)) d.x = prevX;
  if (!walkable(d.x, d.z, lane)) d.z = prevZ;
}

export function travelX(g) {
  const x = g.dog.x;
  if (g.trail || g.phase === 'lookout') return 0;
  if (['reply', 'threshold', 'board', 'voyage', 'win'].includes(g.phase)) return STATION;
  if (x < YARD) return mix(STATION, YARD, smooth((x - STATION - 1.42) / (YARD - STATION - 2.84)));
  return mix(YARD, 0, smooth((x - YARD - 1.65) / (-YARD - 6.1)));
}

export function district(g) {
  const q = sideWalk(g.dog.x, g.dog.z, !eastern(g));
  if (q) return q.name;
  if (g.dog.z < -21) {
    const t = g.port.tram;
    return t.dest !== null
      ? 'Последний рейс'
      : ['Дом с двумя чашками', 'Верхняя улица', 'Трамвайное депо'][t.stop];
  }
  const seen = viewAcross(g);
  if (seen) return nodes[seen + 2].name;
  if (g.dog.x > 23.59 && g.dog.x < 31.4 && g.dog.z < -12) return 'Каменный гребень';
  // The workshop and the new yard are south of the old market lanes.
  // Never infer their names from longitude alone.
  const { x, z } = g.dog;
  if (eastern(g) && onCoast(x, z)) {
    if (z < 8) return nodes[1].name;
    if (x > 16.64 && z > 18) return inChannel(x, z) ? 'Протока' : 'Отмель';
    if (z > 18.8) return nodes[4].name;
    if (x < 12.35) return 'Двор плотника';
    return 'Стапель';
  }
  if (eastern(g) && g.dog.x < 12 && g.dog.z > -14.45) return shoreName(g.dog);
  if (g.dog.x > 7) return nodes[sector(g.dog)].name;
  return g.dog.x < -20.48
    ? 'Спасательная станция'
    : g.dog.x < -7.24
      ? 'Двор за булочной'
      : 'Рыночная площадь';
}

export function townHint(g) {
  const d = g.dog;
  const tap = g.keyboard ? 'Пробел' : 'Коснись экрана';
  if (g.card)
    return g.card.age > 0.56 ? (g.keyboard ? 'Пробел, чтобы продолжить' : 'Коснись, чтобы продолжить') : '';
  if (g.timer !== null) {
    if (g.timer >= LENS) return g.keyboard ? 'Пробел — гавкнуть в кадре' : 'Коснись, чтобы гавкнуть в кадре';
    if (dist(d, { x: YARD, z: MARK }) < 0.74) return 'Замри… Или гавкни!';
    return 'Успей на белый крестик!';
  }
  if (d.x <= -22.05) {
    if (
      onPorch(d) &&
      (!g.viewed || (g.photo && !g.delivered)) &&
      (g.age > 4.5 || g.photo || d.z < 1.88 || g.phase === 'walk')
    )
      return g.keyboard ? 'Пробел — гавкнуть у двери' : 'Коснись, чтобы гавкнуть у двери';
    if (d.z < 0.83 && d.x > -23.22) return 'Чуть ниже — мостки к булочной';
    if (g.phase === 'walk') return 'К фотоавтомату →';
    return g.keyboard ? 'Стрелками беги вправо к пекарю →' : 'Веди пальцем вправо к пекарю →';
  }
  if (d.x < -18.96) return Math.sin(d.yaw) < 0 ? '← На станцию' : 'Во двор →';
  if (d.x <= -8.63) {
    if (nearCamera(d)) return tap + (g.photo ? ', чтобы переснять' : ', чтобы запустить фотоавтомат');
    if (d.x > -10.78 && d.z < 0)
      return openLane(g) ? 'На площадь через калитку →' : 'Калитка откроется, когда уйдёт булочная';
    if (g.photo && !g.delivered) return 'Твой снимок на двери станции ←';
    if (Math.abs(d.x - YARD) < 2.57 && !g.photo && (d.speed < 0.1 || Math.cos(d.yaw) < -0.5))
      return 'Подбеги к объективу ↑';
    if (d.z < 0.84) return 'Спустись чуть ниже к мосткам';
    return g.phase === 'walk' ? '← Станция    ·    Площадь →' : '← Станция    ·    К пекарю →';
  }
  if (isWest(d)) return '← Двор    ·    Площадь →';
  if (d.x < -4.58 && d.z < -0.554 && !openLane(g) && d.z > -2.79)
    return 'За калиткой двор. Сначала проводи булочную';
  if (g.phase === 'walk') return '←  Во двор    ·    В порт  →';
  return null;
}

export function exploreBark(g) {
  if (g.card) {
    if (g.card.age > 0.25) g.card = null;
    return true;
  }
  if (!isWest(g.dog)) return false;
  g.lastBark = g.time;
  g.emit('bark', g.dog);
  g.face = g.dog.yaw;
  if (g.timer !== null) {
    g.face = Math.PI;
    g.shyUntil = g.time + 1.24;
  } else if (nearCamera(g.dog)) {
    g.face = Math.atan2(YARD - g.dog.x, CAMERA.z - g.dog.z);
    g.timer = 0;
    g.shyUntil = -1;
    g.emit('click', CAMERA);
  } else if (onPorch(g.dog)) {
    g.face = Math.atan2(STATION - g.dog.x, -0.77 - g.dog.z);
    g.card = { type: 'memory', age: 0 };
    g.delivered = !!g.photo;
    g.viewed = true;
  }
  return true;
}

// The viewfinder and the final print consume the same frozen pose. No
// access to a device camera, recording API or server. Only pose values are saved.
export function portrait(g) {
  const d = g.dog;
  const bark = g.time - g.lastBark < 0.41;
  const facing = Math.abs(d.x - YARD) < 1 && d.speed < 0.14;
  const yaw = facing || bark ? 0 : Math.PI - d.yaw;
  const direction = ((Math.round((yaw * 4) / Math.PI) % 8) + 8) % 8;
  const seagull = g.time >= g.shyUntil;
  return {
    x: d.x - YARD,
    z: d.z,
    direction,
    bark,
    seagull,
    gait: d.speed > 0.15 ? (Math.sin(d.gait) > 0 ? 1 : 2) : 0,
    time: g.timer,
  };
}

export function tickPhoto(g, dt) {
  if (g.card) {
    g.card.age += dt;
    return;
  }
  if (g.timer === null) return;
  const last = Math.floor(g.timer / TICK);
  g.timer += dt;
  if (g.timer >= FLASH - 1e-8) {
    g.timer = FLASH;
    g.photo = portrait(g);
    g.delivered = false;
    g.card = { type: 'print', age: 0 };
    g.emit('shutter', CAMERA);
    g.timer = null;
  } else if (last !== Math.floor(g.timer / TICK)) g.emit('click', CAMERA);
}

// Wet marks turn white for the next few steps after a run through spilled flour.
export function leaveTracks(g) {
  const d = g.dog;
  while (g.tracks.length && g.time - g.tracks[0].born > 3.25) g.tracks.shift();
  if (!eastern(g) && d.x > YARD - 4.394 && d.x < YARD - 2.792 && d.z < 0.922) g.flour = 14;
  if (
    (d.x > -4.46 && g.flour === 0 && !eastern(g)) ||
    ['sail', 'sailhome'].includes(g.phase) ||
    g.trail ||
    g.card ||
    d.speed < 0.18
  )
    return;
  const last = g.tracks[g.tracks.length - 1];
  if (last && Math.hypot(last.x - d.x, last.z - d.z) < 0.421) return;
  const side = last ? -last.side : 1;
  g.tracks.push({ x: d.x, z: d.z, yaw: d.yaw, born: g.time, side, white: g.flour > 0 });
  g.flour = Math.max(0, g.flour - 1);
  if (g.tracks.length > 26) g.tracks.shift();
}
