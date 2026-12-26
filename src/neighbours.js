import { clamp, mix } from './math.js';
import { smooth } from './motion.js';

// A child's letter and an anxious cat both travel beside the player.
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
    miss: -10,
    delivered: -10,
    cat: 0,
    kit: { ...ledge, yaw: -0.89, pace: 0, speed: 0 },
    last: -10,
  };
}
export function tidePhase(g) {
  // A moving crest reaches the next buoy every 2.8 seconds. The high
  // half of the wave is forgiving, including on low-refresh devices.
  return ((g.time + g.folk.letter * 0.396) % 2.8) / 2.8;
}
export function ready(g) {
  return tidePhase(g) > 0.29 && tidePhase(g) < 0.76;
}
const anchors = [22.396, ...floats.map((x) => x - 0.337), 32.626];
export function letterPose(g) {
  const f = g.folk,
    n = f.letter;
  const u = smooth((g.time - f.mark) / 1.31);
  const rise = Math.sin(Math.PI * u);
  const x = mix(anchors[Math.max(0, n - 1)], anchors[n], u);
  const held = n === 0 ? 1 : n === 1 ? 1 - u : n === 5 ? u : 0;
  const water = -0.516 + g.water * 0.513;
  const y =
    mix(water, n === 5 ? 1.012 : 0.716, held) + 0.596 * rise + 0.043 * Math.sin(5.2 * g.time) * (1 - held);
  return {
    x,
    z: mix(-1.578, n === 5 ? 1.137 : 1.174, held),
    y,
    roll: 0.087 * Math.sin(4.22 * g.time) + 0.32 * rise,
    held,
  };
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
  if (g.phase === 'port') {
    if (!f.letter && near(d, maya) < 2.13) {
      woof(g, maya);
      f.mark = g.time;
      f.letter = 1;
      g.emit('splash', maya);
      return true;
    }
    if (f.letter > 0 && f.letter < 5 && d.x > 21.13 && d.x < 33.51 && Math.abs(d.z - 1.6) < 3.15) {
      const x = floats[f.letter - 1];
      woof(g, { x, z: 0.155 });
      if (g.time - f.mark < 1.24 || Math.abs(x - d.x) > 1.73) return true;
      if (!ready(g)) {
        f.miss = g.time;
        return true;
      }
      f.letter++;
      f.mark = g.time;
      g.emit('splash', d);
      return true;
    }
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
  if (g.phase === 'port') {
    if (f.letter === 0 && near(d, maya) < 2.13) return 'Мая зовёт. Гавкни у красного паруса';
    if (f.letter === 5 && g.time - f.delivered < 3 && f.delivered > 0) return 'Папа получил письмо!';
    if (f.letter > 0 && f.letter < 5 && d.x > 21.13 && d.x < 33.51 && Math.abs(d.z - 1.6) < 3.15) {
      const dx = floats[f.letter - 1] - d.x;
      if (g.time - f.mark < 1.24)
        return f.letter === 1 ? 'Письмо для папы. Беги вдоль мостка' : 'На следующую волну  →';
      if (Math.abs(dx) > 1.73) return (dx < 0 ? '←  ' : '') + 'Ближе к кораблику' + (dx > 0 ? '  →' : '');
      return ready(g)
        ? 'Сейчас! Гавкни в парус'
        : g.time - f.miss < 1.42
          ? 'Подожди, пока буй загорится'
          : 'Дождись огонька на буе';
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
