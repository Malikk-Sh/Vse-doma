// The island is a continuous piece of land with two arms around an inlet.
// Path radii are for the centre of the dog. The mesh adds a dry lip beyond.
import { clearance, spits, beachObstacle } from './shore.js';
import { smooth } from './motion.js';
import { mix } from './math.js';

export const nest = { x: 42, z: 16.95 };
export const tip = { x: 50.81, z: 19.88 };
export const pole = { x: 51.83, z: 18.39 };
export const northPath = [
  [43.4, 18.42, 1.44],
  [45.61, 16.75, 1.29],
  [48.17, 16.31, 1.21],
  [50.32, 17.42, 1.23],
  [tip.x, tip.z, 1.64],
];
export const southPath = [
  [43.31, 22.07, 1.61],
  [46.9, 23.36, 1.44],
  [49.14, 22.84, 1.31],
  [tip.x, tip.z, 1.64],
];
const shoal = spits.find((s) => s.name === 'Птичья отмель');
export const islandPaths = [northPath, southPath, shoal.path];
export const colony = (x, z) => x > 30.8 && x < 53.7 && z > 13.82 && z < 30.51;
export function islandEdge(x, z) {
  const u = Math.abs(x - 38) - 5.89,
    v = Math.abs(z - 19.55) - 4.59;
  const centre = Math.hypot(Math.max(0, u), Math.max(0, v)) + Math.min(0, Math.max(u, v)) - 0.24;
  return Math.min(centre, clearance(islandPaths, x, z));
}
export function islandHeight(x, z) {
  const high = smooth((x - 43.54) / 6.43);
  const dune =
    smooth((x - 39.77) / 1.93) *
    smooth((45.53 - x) / 2.82) *
    smooth((20.22 - z) / 2.63) *
    smooth((z - 13.84) / 2.26);
  return high * (0.74 + 0.63 * smooth((22.93 - z) / 5.7)) + 0.374 * dune;
}
export function tipClear(x, z) {
  return Math.hypot(x - pole.x, z - pole.z) > 0.51 && islandEdge(x, z) <= 0;
}
// The middle chick sits on the rim, visible at the side of the mother.
export const sleepSpot = (i) =>
  i === 1 ? { x: nest.x + 0.752, z: nest.z + 0.468 } : { x: nest.x - 1.67 + i * 1.644, z: nest.z + 0.639 };
const near = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);
// End the lesson only at a bridge. Retain the full crescent beach.
const flyingZone = ({ x, z }) => colony(x, z) && tipClear(x, z) && !beachObstacle(x, z);
const home = sleepSpot(2);
export const flightState = () => ({
  phase: 'rest',
  age: 0,
  path: [],
  won: false,
  stride: 0.24,
  goal: null,
  call: null,
  duration: 0,
});
const local = (g) => (g.phase === 'port' || (g.phase === 'walk' && g.port.east)) && g.port.finished[3];
export function lessonTarget(g) {
  if (!local(g)) return;
  const f = g.port.flight,
    d = g.dog;
  if (f.phase === 'rest' && near(d, nest) <= 2.65) return { at: nest, reach: 2.65, lesson: 'invite' };
  if (f.phase === 'drawing' && near(d, tip) <= 1.53) return { at: tip, reach: 1.53, lesson: 'release' };
}
export function lessonHint(g) {
  if (!local(g)) return null;
  const f = g.port.flight,
    d = g.dog;
  if (f.phase === 'soaring' || f.phase === 'perch' || f.phase === 'return') {
    if (near(d, tip) > 4.4) return null;
    return f.phase === 'soaring' && f.age < 1.65 ? 'Полетел!' : '';
  }
  if (f.phase === 'drawing') {
    if (near(d, tip) <= 1.53) return 'Гавкни — позови малыша';
    if (d.x < 41 && d.z < 17.99) return 'Обеги гнездо к флюгеру ↘';
    if (d.x < 43.52) return 'Покажи путь к флюгеру →';
    if (d.z < 18.41) return d.x < 49.2 ? 'По гребню к флюгеру →' : 'К белому перу ↓';
    if (d.z > 21.59) return d.x < 48.55 ? 'Вдоль лагуны →' : 'К белому перу ↗';
    if (d.x < 46) return 'Обеги лагуну сверху или снизу';
    return 'К белому перу →';
  }
  if (g.port.toast > 1.45) return null;
  if (d.x < 44.1 && near(d, nest) <= 2.65)
    return f.won ? 'Ещё полёт? Гавкни у гнезда' : 'Гавкни — научи малыша летать';
  return null;
}
export function islandHint(g) {
  const d = g.dog;
  if (!['port', 'walk'].includes(g.phase) || d.x < 44.1 || d.z < 14 || d.z > 24.4 || g.port.toast > 0)
    return null;
  // Aim for the next shoulder, keeping the diagonal off the inner waterline.
  const low = d.z > 20;
  const z = low ? (d.x > 48 ? 22.82 : 23.2) : d.x > 49 ? 17.12 : 16.56;
  const dz = z - d.z;
  const vertical =
    Math.abs(dz) > 0.48 &&
    ((d.x < 49.87 && d.z > 18 && d.z < 22) || (d.x - Math.abs(dz) < 48.58 && d.x > 49));
  const arrow = Math.abs(dz) < 0.48 ? '←' : dz > 0 ? (vertical ? '↓' : '↙') : vertical ? '↑' : '↖';
  return arrow + (low ? ' По нижней тропе к гнезду' : ' По гребню к гнезду');
}
function record(f, d, force = false) {
  const a = f.path.at(-1),
    dist = a ? near(a, d) : 0;
  if (a && dist < (force ? 0.03 : f.stride)) return;
  f.path.push({ x: d.x, z: d.z, s: (a?.s || 0) + dist });
  // Long drawings are thinned in place, keeping both ends and stationing.
  if (f.path.length > 96) {
    f.path = f.path.filter((v, i) => !(i % 2));
    f.stride *= 2;
  }
}
export function beginLesson(g, action) {
  const f = g.port.flight;
  g.port.toast = 0;
  if (action === 'invite') {
    Object.assign(f, flightState(), { won: f.won, phase: 'drawing' });
    record(f, home);
    record(f, g.dog, true);
    g.emit('fledge', home, { call: 'invite' });
  } else {
    record(f, g.dog, true);
    f.phase = 'soaring';
    f.age = 0;
    f.duration = Math.min(5.15, 1.53 + f.path.at(-1).s * 0.139);
    f.call = { x: g.dog.x, z: g.dog.z };
    // Prefer a broadside landing. Near the outer edge turn inwards,
    // leaving a shoulder's width of dry ground on all sides.
    for (const angle of [-1.4, -1.89, 1.38, 1.95, 0, Math.PI]) {
      const x = f.call.x + 1.123 * Math.sin(angle),
        z = f.call.z + 1.123 * Math.cos(angle);
      if (tipClear(x, z) && islandEdge(x, z) < -0.068) {
        f.goal = { x, z, yaw: Math.atan2(f.call.x - x, f.call.z - z) };
        break;
      }
    }
    // A changed shoreline can remove a candidate. The painted tip is
    // always dry and never overlaps the support of the windsock.
    f.goal ??= { ...tip, yaw: Math.atan2(f.call.x - tip.x, f.call.z - tip.z) };
    g.emit('fledge', home, { call: 'push' });
  }
}

// Arc length instead of elapsed time. Stops and the frame rate of the
// phone cannot stall the bird. Round the corners, not the takeoff point.
function along(path, s) {
  if (s <= 0) return path[0];
  const i = path.findIndex((q) => q.s >= s);
  if (i < 1) return path.at(-1);
  const a = path[i - 1],
    b = path[i],
    u = (s - a.s) / (b.s - a.s);
  return { x: mix(a.x, b.x, u), z: mix(a.z, b.z, u) };
}
function glide(path, s) {
  const a = along(path, s - 0.45),
    b = along(path, s),
    c = along(path, s + 0.45);
  return {
    x: (a.x + 2 * b.x + c.x) / 4,
    z: (a.z + 2 * b.z + c.z) / 4,
    yaw: Math.atan2(c.x - a.x, c.z - a.z),
  };
}
export function tickLesson(g, dt) {
  const f = g.port.flight;
  if (f.phase === 'rest') return;
  f.age += dt;
  if (f.phase === 'drawing') {
    if (!flyingZone(g.dog) || !local(g)) {
      Object.assign(f, flightState(), { won: f.won });
      return;
    }
    record(f, g.dog);
    return;
  }
  if (f.phase === 'soaring') {
    const u = f.age / f.duration;
    if (u >= 1) {
      f.phase = 'perch';
      f.age = 0;
      f.won = true;
      g.emit('fledge', f.call, { call: 'land' });
    } else if (Math.floor(f.age / 0.49) > Math.floor((f.age - dt) / 0.49)) {
      g.emit('fledge', flightPose(g), { call: 'wing' });
    }
  } else if (f.phase === 'perch' && f.age > 2.65) {
    f.phase = 'return';
    f.age = 0;
    g.emit('fledge', home, { call: 'mum' });
  } else if (f.phase === 'return' && f.age > 2.31) Object.assign(f, flightState(), { won: true });
}
export function flightPose(g) {
  const f = g.port.flight;
  if (!f.call || !['soaring', 'return', 'perch'].includes(f.phase)) return null;
  const outbound = f.phase === 'soaring';
  const u = outbound ? f.age / f.duration : f.phase === 'perch' ? 0 : f.age / 2.31;
  const k = smooth(u),
    arc = Math.sin(Math.PI * u);
  const end = f.path.at(-1);
  // A small lateral step keeps the beak clear of the collar on landing.
  const goal = f.goal;
  const pos = outbound
    ? glide(f.path, k * end.s)
    : {
        x: mix(goal.x, home.x, k),
        z: mix(goal.z, home.z, k) + 1.54 * arc,
        yaw: f.phase === 'perch' ? goal.yaw : -1.85 + 1.24 * Math.cos(u * Math.PI),
      };
  if (outbound) {
    const land = smooth((u - 0.77) / 0.23),
      lift = smooth(u / 0.15);
    pos.x = mix(home.x, mix(pos.x, goal.x, land), lift);
    pos.z = mix(home.z, mix(pos.z, goal.z, land), lift);
    const waitingYaw = Math.atan2(f.call.x - home.x, f.call.z - home.z);
    const curl = waitingYaw - pos.yaw;
    pos.yaw += Math.atan2(Math.sin(curl), Math.cos(curl)) * (1 - smooth(u / 0.15));
    pos.yaw += Math.atan2(Math.sin(goal.yaw - pos.yaw), Math.cos(goal.yaw - pos.yaw)) * land;
  }
  // Unfold towards the lagoon before the first downstroke back.
  if (f.phase === 'return') {
    const a = goal.yaw - pos.yaw;
    pos.yaw += Math.atan2(Math.sin(a), Math.cos(a)) * (1 - smooth(u / 0.15));
    pos.yaw = mix(pos.yaw, -1.049, smooth((u - 0.83) / 0.17));
  }
  const altitude = arc * (outbound ? 2.16 : 2.53) + 0.67 * smooth((1.54 - near(pos, nest)) / 0.45);
  const surface = islandHeight(pos.x, pos.z);
  // The return crosses open water, keeping an even flight line above it.
  const y = outbound
    ? surface + altitude
    : mix(islandHeight(goal.x, goal.z), islandHeight(home.x, home.z), k) + altitude;
  return {
    ...pos,
    y,
    arc,
    progress: outbound ? k : 1,
    roll: arc * (0.26 * Math.sin(10 * u) - 0.12),
    pitch: -0.32 * arc * Math.cos(Math.PI * u),
  };
}
export function chickPose(g, i, t) {
  const b = g.port.chicks[i],
    f = g.port.flight;
  if (i === 2 && f.phase !== 'rest') {
    const pos = flightPose(g);
    if (pos)
      return {
        ...pos,
        air: f.phase !== 'perch',
        hop: f.phase === 'perch' ? 0.16 * Math.max(0, Math.sin(f.age * 8)) : 0,
      };
  }
  const waiting = i === 2 && f.phase === 'drawing';
  const rim = g.port.finished[3] ? smooth((1.57 - near(b, nest)) / 0.419) * 0.542 : 0;
  const settled = g.port.finished[3] && !b.walk;
  const yaw = waiting
    ? Math.atan2(g.dog.x - b.x, g.dog.z - b.z)
    : settled
      ? (i === 0 ? 1.06 : i === 1 ? -0.3 : -1.049) + 0.31 * Math.sin(t * 2.7 + i)
      : (b.yaw ?? 0.68 * Math.cos(t + i));
  const jump = Math.max(0, Math.sin((b.walk ? 12 : waiting ? 7.3 : 3.58) * t + i * 2.17));
  return {
    x: b.x,
    z: b.z,
    yaw,
    hop: rim + (b.walk ? 0.295 : waiting ? 0.31 : 0.145) * jump,
    air: b.walk || jump > 0.61,
  };
}
export function windSock(t, g) {
  const lift =
    g.port.flight.phase === 'soaring' ? Math.sin((Math.PI * g.port.flight.age) / g.port.flight.duration) : 0;
  return {
    x: pole.x,
    y: islandHeight(pole.x, pole.z) + 2.82,
    z: pole.z,
    yaw: 0.24 * Math.sin(t * 1.72),
    pitch: -0.28 + 0.11 * Math.cos(3.43 * t) + 0.47 * lift,
  };
}
export function trailProgress(g) {
  const f = g.port.flight;
  return f.phase === 'drawing' ? 0 : f.phase === 'soaring' ? smooth(f.age / f.duration) : 1;
}

// Store a compact drawing, never a camera or a timer. If the tab closes
// in midair the player can call again from the last safe footprint.
export function flightMark(g) {
  const f = g.port.flight;
  if (g.phase !== 'port' || !g.port.finished[3] || !['drawing', 'soaring'].includes(f.phase)) return;
  const path = f.path.map((q) => [q.x, q.z]);
  if (f.phase === 'drawing' && near(g.dog, f.path.at(-1)) > 0.01) {
    if (path.length === 96) path.splice(-2, 1);
    path.push([g.dog.x, g.dog.z]);
  }
  return path;
}
export function restoreDrawing(g, data) {
  if (
    g.phase !== 'port' ||
    !g.port.finished[3] ||
    !Array.isArray(data) ||
    data.length < 2 ||
    data.length > 96
  )
    return;
  const path = [];
  for (const pt of data) {
    if (!Array.isArray(pt) || pt.length !== 2 || !pt.every(Number.isFinite)) return;
    const [x, z] = pt,
      d = { x, z };
    if (!flyingZone(d) || !tipClear(x, z) || (Math.abs(x - nest.x) < 1.03 && Math.abs(z - nest.z) < 1.03))
      return;
    const prev = path.at(-1),
      gap = prev ? near(prev, d) : 0;
    if (prev ? gap < 0.001 : near(home, d) > 0.01) return;
    path.push({ ...d, s: (prev?.s || 0) + gap });
  }
  g.port.flight.phase = 'drawing';
  g.port.flight.path = path;
  const { x, z } = path.at(-1);
  Object.assign(g.dog, { x, z, yaw: 1.57 });
}
