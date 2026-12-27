import { deck } from './terrain.js';
import { cloth, eastern } from './shore.js';
import { clamp, mix } from './math.js';
import { smooth } from './motion.js';

// Four stable states. 0 unseen, 1 caught, 2 carried, 5 returned.
// The two legacy endpoint values remain meaningful in older saves.
// The main crossing stays open if Buksir leaves either errand unfinished.
export const maya = { x: 22, z: 0.92 },
  captain = { x: 33.33, z: 0.86 };
export const floats = [24.416, 26.26, 28.73, 31.12];
export const ledge = { x: 5.24, z: -0.445 };
export const buoy = (i) => ({ x: floats[i] + 0.389, z: -0.547 });
export const stops = [-5.31, -18.48, -25.87];
export const ashore = [-9.16, -22.67];
export const near = (d, a) => Math.hypot(d.x - a.x, d.z - a.z);

export function neighbours() {
  return {
    letter: 0,
    mark: -10,
    lostAt: -10,
    dropped: false,
    delivered: -10,
    cat: 0,
    kit: { ...ledge, yaw: -0.89, pace: 0, speed: 0 },
    last: -10,
  };
}
export function tidePhase(g) {
  return (g.time % 2.8) / 2.8;
}
const inStreet = (g) => g.phase === 'port' || (g.phase === 'walk' && eastern(g));
export const sailTarget = (g) => (g.folk.dropped ? { x: 39.34, z: 3.37 } : cloth);
export function canTug(g) {
  const f = g.folk,
    d = g.dog;
  return inStreet(g) && f.letter === 1 && near(d, sailTarget(g)) < (f.dropped ? 1.32 : 0.93);
}
// The boat and the loose sail are separate props. Only one triangle is ever
// in flight or in Buksir's mouth. When he barks it rests between his paws.
// Maya brings her mast to the hauling slip, then runs back along the
// street to the quiet water. The landing is always the hand-off point.
export const slip = { x: 9.54, z: 1.04 };
export function mayaPose(g) {
  const f = g.folk;
  if (!f.letter && g.dog.x < 14.4) return { ...slip, walk: 0, reach: 0 };
  if (!f.slip || f.letter === 5) return { ...maya, walk: 0, reach: 0 };
  const a = g.time - f.lostAt;
  const u = smooth((a - 1.94) / 3.06),
    walk = Math.sin(Math.PI * u);
  const reach = smooth((a - 0.34) / 0.48) * (1 - smooth((a - 1.36) / 0.49));
  return { x: mix(slip.x, maya.x, u) - 0.393 * reach, z: mix(slip.z, maya.z, u) + 0.537 * walk, walk, reach };
}
export function toyPose(g) {
  const f = g.folk;
  const happy = f.letter === 5;
  const launch = happy ? smooth((g.time - f.mark - 0.72) / 1.59) : 0;
  const child = mayaPose(g);
  const water = -0.519 + 0.513 * g.water + 0.047 * Math.sin(4.2 * g.time);
  return {
    x: mix(child.x + 0.311, 26.39 + 0.32 * Math.sin(g.time * 1.04), launch),
    y: mix(0.746 - 0.433 * child.reach, water, launch) + 0.23 * Math.sin(Math.PI * launch),
    z: mix(child.z + 0.349, -1.618 + 0.21 * Math.sin(g.time * 0.82), launch),
    launch,
    roll: 0.056 * Math.sin(5.1 * g.time),
  };
}
export function sailPose(g) {
  const f = g.folk,
    d = g.dog,
    age = g.time - f.mark;
  const toy = toyPose(g),
    at = sailTarget(g);
  const hold = f.letter === 2;
  const tug = hold ? smooth(age / 0.435) : 1;
  const bark = hold ? 1 - smooth((g.time - g.lastBark - 0.135) / 0.18) : 0;
  const height = deck(d.x, d.z);
  const fly = f.letter === 1 ? smooth((g.time - f.lostAt) / (f.slip ? 0.61 : 1.31)) : 0;
  let x = toy.x - 0.02,
    y = toy.y + 0.164,
    z = toy.z + 0.021,
    angle = 0,
    k = 0.85;
  if (f.letter === 1) {
    x = mix(x, at.x, fly);
    y = mix(y, 0.115, fly) + Math.sin(fly * Math.PI) * (f.slip ? 0.93 : 2.48);
    z = mix(z, at.z, fly) + Math.sin(fly * Math.PI) * 0.68;
    angle = -1.047 * fly + 0.141 * Math.sin(g.time * 7.6) * fly;
    k += 0.37 * fly;
  } else if (hold) {
    const down =
      (1 - bark) * (0.43 - 0.25 * smooth((1.56 - d.z) / 0.91) * smooth((1.89 - Math.abs(d.x - 7.43)) / 0.88));
    x = mix(at.x, d.x + 0.48 * Math.sin(d.yaw), tug);
    z = mix(at.z, d.z + 0.48 * Math.cos(d.yaw), tug);
    y = mix(0.11, height + 0.079 + down, tug) + 0.136 * Math.sin(Math.PI * tug);
    angle = -1.04 - 0.62 * tug + 0.121 * Math.sin(d.gait);
    k = mix(1.13, 0.633, tug);
  } else if (f.letter === 5 && f.hand) {
    const u = smooth(age / 0.626);
    x = mix(f.hand.x, x, u);
    y = mix(0.37, y, u) + 0.28 * Math.sin(Math.PI * u);
    z = mix(f.hand.z, z, u);
    angle = -1.454 * (1 - u);
  }
  return { x, y, z, angle, k, hold, bark };
}
export function leaveSail(g) {
  const f = g.folk;
  if (f.letter === 2) {
    f.letter = 1;
    f.dropped = true;
    f.lostAt = -10;
  }
}
export function catPose(g) {
  const f = g.folk,
    k = f.kit;
  // The kitten clears the gaps left by the two submerged planks.
  const jump = Math.max(0, ...[-7.17, -20.56].map((x) => 1 - ((k.x - x) / 1.334) ** 2));
  if (f.cat === 4 && g.phase === 'reply') {
    const u = smooth((g.age - 1.727) / 1.507);
    return {
      x: mix(k.x, -26.828, u),
      z: mix(k.z, -1.972, u),
      yaw: -2.925,
      y: 0.19 * u + 0.241 * Math.sin(u * Math.PI),
      speed: Math.sin(u * Math.PI),
      pace: u * 24,
    };
  }
  return { ...k, y: 0.468 * jump };
}
function woof(g, to) {
  g.lastBark = g.time;
  g.face = Math.atan2(to.x - g.dog.x, to.z - g.dog.z);
  g.emit('bark', g.dog, { range: to === maya ? 2.13 : g.phase === 'port' ? 0 : 2.24 });
}
export function help(g) {
  if (g.timer !== null || g.card) return false;
  const d = g.dog,
    f = g.folk;
  if (canTug(g)) {
    const at = sailTarget(g);
    woof(g, at);
    f.mark = g.time;
    f.letter = 2;
    g.emit('rope', at);
    return true;
  }
  if (g.phase === 'homeward') {
    if (f.cat === 0 && near(d, ledge) < 2.24) {
      woof(g, ledge);
      f.cat = 1;
      f.last = g.time;
      return true;
    }
    if ((f.cat === 1 || f.cat === 2) && d.x >= ashore[f.cat - 1] - 2.86 && d.x > -24.01) {
      const boundary = ashore[f.cat - 1];
      if (d.x > stops[f.cat - 1] + 1.72) return false;
      woof(g, f.kit);
      if (d.x <= boundary + 0.13 && Math.abs(d.z - 2.41) < 1.9) {
        f.cat++;
        f.last = g.time;
      }
      return true;
    }
  }
  return false;
}
export function neighboursTick(g, dt) {
  const f = g.folk,
    d = g.dog;
  if (inStreet(g)) {
    if (!f.letter) {
      const first = near(d, cloth) < 1.76 || (d.z < 0.3 && near(d, cloth) < 3.15);
      const here = near(d, slip) < 4.82;
      if (first || here || near(d, maya) < 4.16) {
        f.slip = here && !first;
        f.letter = 1;
        f.lostAt = first ? -10 : g.time;
        if (!first) g.emit('gull', here ? slip : maya);
      }
    }
    if (f.letter === 2 && near(d, maya) < 1.9) {
      f.letter = 5;
      f.hand = { x: d.x, z: d.z };
      f.mark = g.time;
      f.dropped = false;
      g.emit('latch', maya);
    }
    if (Math.hypot(d.x - 14.71, d.z + 0.1) < 4.8 && f.coverAt == null) f.coverAt = g.time;
  }
  if (f.letter === 5 && f.delivered < 0 && g.time - f.mark >= 1.26) {
    f.delivered = g.time;
    g.emit('bell', captain);
  }
  const k = f.kit;
  if (f.cat < 1 || (g.phase !== 'homeward' && !(g.phase === 'reply' && f.cat >= 3))) return;
  // Follow down the middle of the two planked bridges. A call from
  // dry land gives him courage to cross. He never follows over water.
  const dest = stops[Math.min(2, f.cat - 1)];
  const goal = f.cat >= 3 ? dest : Math.max(dest, d.x + 1.1);
  const tx = Math.min(goal, k.x);
  const tz = 2.41;
  const dx = tx - k.x,
    dz = tz - k.z,
    r = Math.hypot(dx, dz);
  const v = Math.min(1, (dt * 5.92) / Math.max(0.26, r));
  k.speed += ((r > 0.114 ? 1 : 0) - k.speed) * 0.27;
  k.pace += dt * 16 * k.speed;
  k.x += dx * v;
  k.z += dz * v;
  if (r > 0.03) k.yaw = Math.atan2(dx, dz);
  else k.yaw = -0.564;
  if (f.cat === 3 && (k.x < -24.086 || g.phase === 'reply')) {
    f.cat = 4;
    f.last = g.time;
    g.emit('latch', k);
  }
}
export function neighbourHint(g) {
  const f = g.folk,
    d = g.dog;
  if (g.card || g.timer !== null) return null;
  if (inStreet(g)) {
    if (f.letter === 5 && g.time - f.mark < 2.77) return 'Мая поймала ветер!';
    if (f.letter === 2 && d.x < 25 && d.z > -4 && d.z < 7)
      return d.x < 22 ? 'Отнеси парус Мае  →' : '←  К Мае';
    if (canTug(g)) return g.dog.speed < 0.21 ? 'Ухвати край' : '';
    if (f.letter === 1 && f.dropped && d.x > 33 && Math.abs(d.z - 2.55) < 5) return 'Парус на сухом причале';
    if (f.letter === 1 && !f.dropped) {
      if (g.time - f.lostAt < 1.53) return '';
      if (near(d, maya) < 3.15) return '←  Мая потеряла парус';
      if (near(d, cloth) < 3.19 && d.speed < 0.12) return 'Загляни под лодку';
    }
  }
  if (g.phase === 'homeward') {
    if (!f.cat && near(d, ledge) < 2.24) return 'Позови рыжего котёнка';
    if (!f.cat && d.x > -0.96 && d.z > 0.44) return '←  К станции    ·    Котёнок  →';
    if (f.cat > 0 && f.cat < 3) {
      if (d.x <= -24.01) return null;
      const i = f.cat - 1;
      if (d.x < ashore[i] - 2.86) return 'Вернись к котёнку  →';
      if (d.x <= ashore[i] + 0.13 && Math.abs(d.z - 2.41) < 1.9) return 'Гавкни с берега. Он боится воды';
      if (Math.abs(d.z - 2.41) > 1.78) return d.z < 2.41 ? 'К нижнему мостку  ↓' : 'К мостку  ↑';
      return '←  Перебеги мост и позови котёнка';
    }
    if (f.cat >= 3 && d.x > -24.24) return '←  Веди его к станции';
  }
  return null;
}
export function seaWeather(g) {
  const p = g.phase;
  if (p === 'walk' || p === 'win') return 0;
  if (p === 'voyage') return 1 - smooth((g.age - 0.13) / 3.78);
  if (['homeward', 'reply', 'threshold', 'board', 'back', 'lookout'].includes(p)) return 1;
  if (['arrival', 'bath'].includes(p)) return 0.88;
  if (p === 'sailhome') return 0.58 + 0.3 * smooth(g.age / 9.6);
  if (p === 'rescue') return 0.58;
  if (p === 'sail') return 0.32 + 0.26 * smooth(g.age / 7.6);
  if (p === 'port') {
    const f = g.port;
    const tasks = f.finished.filter(Boolean).length;
    return 0.08 * clamp(tasks - (f.selected >= 0 ? 1 - smooth((g.time - f.stamp) / 3.2) : 0), 0, 4);
  }
  return 0;
}
