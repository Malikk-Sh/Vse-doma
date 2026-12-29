import { eastern } from './shore.js';
import { deck } from './terrain.js';
import { smooth, tau } from './motion.js';
import { near, buoy, floats } from './neighbours.js';
import { closeToDoor } from './story.js';
import { nearCamera, YARD } from './town.js';
import { KNOCKS } from './waiting.js';

export const sellerSpot = { x: 14.708, z: -0.099 };
const post = { x: YARD + 1.635, z: 4.919, y: 0.665 };
// Open water with enough clearance for the whole arc, including at high tide.
// In particular, keep the north/south walkways at 17 and 38 clear.
// Keep the two map origins separate. A world-space shoal on one
// side can lie directly under a cottage in the other coordinate system.
const sites = (points) => points.map(([x, z]) => ({ x, z }));
export const shoals = {
  west: sites([
    [-30, 10.96],
    [-23.07, 6.82],
    [-20.47, 6.4],
    [-3.63, 6.48],
    [2.41, 6.91],
  ]),
  east: sites([
    [-20.47, 6.4],
    [-13.43, 6.3],
    [-1.28, 7.69],
    [2.41, 6.91],
    [4.73, 6.23],
    [1.36, 16.03],
    [23.18, 11.18],
    [25.4, 9.52],
    [32.54, 12.58],
    [41.39, 9.13],
    [49.5, 5.42],
    [63, 14],
    [13.46, -7.76],
    [20.41, -6.77],
    [27.5, -8.17],
    [34.5, -6.77],
    [41.4, -6.77],
    [19.3, 29.5],
    [28.5, 25.69],
    [41.59, 32.16],
  ]),
};

function occupied(g) {
  const p = g.port;
  const knocking = (w) => w.start != null && g.time - w.start < KNOCKS[1] + 0.41;
  return (
    !['call', 'herd', 'homeward', 'port', 'walk'].includes(g.phase) ||
    g.trail ||
    g.card ||
    g.timer !== null ||
    closeToDoor(g.dog) ||
    knocking(g.bakery) ||
    knocking(p.watch) ||
    (g.phase === 'port' &&
      ((p.inTower && (!p.finished[1] || p.encore)) ||
        p.listening ||
        (p.selected >= 0 && g.time - p.stamp < 3.55) ||
        (g.dog.x > 20 &&
          g.dog.x < 34 &&
          Math.abs(g.dog.z - 1.6) < 4.12 &&
          g.folk.letter &&
          (g.folk.letter < 5 || g.time - g.folk.mark < 3.9)) ||
        !['cargo', 'ready', 'corner', 'lit'].includes(p.yard.stage)))
  );
}

// One local answer per pause. The bark still reaches its gameplay target even
// during the cooldown. Echoes never enter the event stream or a checkpoint.
export function answerBark(g, detail, reach) {
  const d = g.dog;
  if (g.port?.rattleAt === g.time || detail?.range || occupied(g) || nearCamera(d) || g.canCallBaker) return;
  if (
    g.phase === 'herd' &&
    g.houses.some(
      (h) => ['step', 'bump', 'wind'].includes(h.mode) || (h.mode === 'idle' && near(h, d) <= reach),
    )
  )
    return;
  if (g.reaction && g.time - g.reaction.start < 3.2) return;
  const answer = (kind, at = d) => {
    g.reaction = { kind, x: at.x, z: at.z, start: g.time, phase: g.phase };
  };
  if (g.phase !== 'port' && d.x <= -8.63 && near(d, post) < 5.36) return answer('gull');
  if (near(d, sellerSpot) < 5.05) return answer('seller');
  if (g.port.chicks.some((c) => near(d, c) < 5.44)) return answer('chicks');
  if (floats.some((_, i) => near(d, buoy(i)) < 4.67)) return answer('buoys');
  const spot = (eastern(g) ? shoals.east : shoals.west).reduce((a, b) => (near(d, b) < near(d, a) ? b : a));
  if (near(d, spot) < 5.46) return answer('fish', spot);
  // A stray plume skitters along otherwise empty boards. Capture the origin
  // on the simulation tick so it doesn't follow a running dog.
  answer('feather', { x: d.x + 0.79 * Math.sin(d.yaw), z: d.z + 0.79 * Math.cos(d.yaw) });
}

function age(g, kind) {
  const r = g.reaction;
  if (r?.kind !== kind || r.phase !== g.phase || g.time - r.start > 1.82 || occupied(g)) return -1;
  return g.time - r.start;
}

// One approach per save. A bark can startle the gull earlier, but the
// seller gets the basket over the catch even when the dog stays quiet.
export function fishStall(g) {
  const swipe = g.folk.coverAt == null ? -2 : g.time - g.folk.coverAt;
  const alert = g.reaction?.kind === 'seller' && g.reaction.start >= g.folk.coverAt;
  const start = alert ? Math.min(1.45, g.reaction.start - g.folk.coverAt) : 1.45;
  const cover = smooth((swipe - start + 0.17) / 0.37);
  if (swipe < 0 || swipe > start + 1.55) return { swipe, cover };
  const creep = smooth(Math.min(swipe, start) / 1.52);
  const hop = smooth((swipe - start) / 0.51),
    rise = smooth((swipe - start - 0.31) / 1.24);
  return {
    swipe,
    cover,
    visitor: {
      x: 12.4 + creep * 0.9 - 0.578 * hop - 2.6 * rise,
      y: 0.662 + 0.031 * Math.sin(13 * swipe) + 0.14 * Math.sin(Math.PI * hop) + rise * 3.24,
      z: 0.137 + 0.25 * hop - 0.217 * rise,
      yaw: 1.55 - 3.1 * rise,
      flap: swipe > start,
    },
  };
}
export function sellerWave(g) {
  const t = age(g, 'seller');
  return smooth((t - 0.19) / 0.26) * (1 - smooth((t - 1.14) / 0.46));
}

export function chickHop(g, chick, i) {
  const t = age(g, 'chicks');
  if (t < 0 || near(g.reaction, chick) > 5.7) return 0;
  const u = (t - 0.15 - i * 0.091) / 0.605;
  return Math.max(0, 4 * u * (1 - u)) * 0.62;
}

export function buoyLift(g, i) {
  const t = age(g, 'buoys');
  if (t < 0) return 0;
  const r = near(g.reaction, buoy(i));
  const u = Math.max(0, t - 0.08 - r * 0.072);
  return Math.sin(13 * u) * Math.exp(-3.59 * u) * 0.46 * (1 - smooth(r / 7.5));
}

export function gullFlight(g) {
  const u = Math.min(1, Math.max(0, (age(g, 'gull') - 0.138) / 1.49));
  const f = Math.sin(Math.PI * u);
  return {
    x: post.x + f * (1.24 + 0.34 * Math.cos(Math.PI * u)),
    y: post.y + f * (1.86 + 0.131 * Math.sin(tau * u * 3)),
    z: post.z + 0.78 * Math.sin(tau * u) * f,
    yaw: -0.83 + 2.19 * Math.sin(tau * u),
    flap: u > 0 && u < 1,
  };
}

export function featherDrift(g) {
  const u = (age(g, 'feather') - 0.096) / 1.37;
  if (u <= 0 || u >= 1) return;
  const gust = Math.sin(tau * u * 1.65);
  const x = g.reaction.x + 1.22 * u + 0.28 * gust,
    z = g.reaction.z - 0.57 * u;
  return {
    x,
    z,
    y: deck(x, z) + 0.056 + Math.sin(Math.PI * u ** 0.77) * (0.83 - 0.154 * gust),
    tilt: 0.38 + 0.86 * gust,
    size: smooth(u * 7) * (1 - smooth((u - 0.73) / 0.27)),
  };
}

export function fishLeap(g) {
  const t = age(g, 'fish') - 0.16;
  if (t < 0 || t >= 1.31) return;
  const { x, z } = g.reaction;
  // A higher breach beside the two western footbridges clears the foreground rail.
  const height = x < -5.81 ? 6.24 : 4.69;
  const u = t / 0.72;
  const hit = t >= 0.72;
  const splash = hit ? t - 0.72 : t;
  const surface = -0.516 + g.water * 0.513;
  return {
    x: x + 1.76 * (u - 0.5),
    z,
    y: surface + height * u * (1 - u),
    tilt: Math.atan2(height * (1 - 2 * u), 1.76),
    air: !hit,
    splashX: x + (hit ? 0.88 : -0.88),
    surface,
    ripple: Math.min(1, splash / 0.59),
    drops: [-1, 0, 1].map((i) => {
      const v = splash / (0.405 + 0.077 * i);
      return { x: i * 0.56 * v, y: (2.47 - i * i * 0.68) * v * (1 - v), r: 0.081 * (1 - smooth(v)) };
    }),
  };
}
