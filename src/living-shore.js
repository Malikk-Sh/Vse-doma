import { smooth } from './motion.js';
import { mix } from './math.js';
import { clearance } from './shore.js';

// Survey in harbour metres. Path radii are usable ground, not rails.
export const yardOrigin = { x: 10, z: 26 };
export const atYard = (x, z) => ({ x: yardOrigin.x + x, z: yardOrigin.z + z });
export const boom = atYard(-0.93, -3.74);
export const beacon = atYard(-5.169, -3.74);
const fork = [
  [17, 2.55, 1.52],
  [16.9, 6.45, 1.79],
];
const common = [
  [10, 21.5, 1.96],
  [10, 26, 2.2],
];
export const terrace = [
  ...fork,
  [15.26, 8.52, 1.28],
  [11.52, 9.21, 1.49],
  [7.9, 9.04, 1.64],
  [5.41, 10.66, 1.62],
  [5.5, 13.41, 1.69],
  [8.43, 14.67, 1.49],
  [9.63, 16.9, 1.58],
  [9.1, 19.5, 1.54],
  ...common,
];
export const slipway = [
  ...fork,
  [18.51, 8.53, 1.33],
  [19.1, 10.38, 1.47],
  [18.06, 11.86, 1.4],
  [15.91, 12.42, 1.36],
  [15.03, 14.17, 1.16],
  [14.67, 16.58, 1.32],
  [13.28, 18.43, 1.54],
  [11.62, 19.63, 1.39],
  ...common,
];
export const stairs = [terrace[8], [11.48, 15.77, 1.11], [13.34, 14.64, 1.09], slipway[6]];
export const nook = [terrace[5], [3.56, 11.48, 1.22], [2.43, 12.58, 1.04]];
export const carpenter = { x: 6.713, z: 11.069 };
export const boots = { x: 1.488, z: 12.41 };
export const causeway = [
  common[1],
  [15.83, 26, 2.08],
  [18.77, 25.15, 1.97],
  [21.21, 23.89, 1.78],
  [24.05, 23.46, 1.58],
  [26.15, 22.64, 1.43],
  [30.63, 19.55, 1.31],
  [31.17, 19.55, 1.44],
  [34, 19.55, 1.44],
  [38, 19.55, 1.5],
];
export const roads = [terrace, slipway, stairs, nook, causeway];
export const channel = [causeway[5], causeway[6]];
export const yardFloor = (x, z) => Math.max(3.91 - x, x - 16.64, 21.36 - z, z - 30.61);
const dry = [terrace.slice(1), slipway.slice(1), stairs, nook, causeway.slice(0, 6)];
export function shoreDistance(x, z) {
  return Math.min(clearance(dry, x, z), yardFloor(x, z));
}
export function elevation(x, z) {
  // Meet the fish market with a horizontal tangent. The plateau grows
  // only behind the sheds, clear of the playable edge at z=6.
  const rise =
    mix(smooth((z - 6) / 3.08), 1, smooth((12.07 - x) / 3.0)) * smooth((z - 4.1) / 2.12) * smooth(x / 1.82);
  const wall = smooth((16.82 - x - 0.42 * Math.max(0, z - 9)) / 6.94);
  const steps = smooth((14.51 - x + 0.32 * (z - 14.35)) / 5.77);
  const ramp = 1 - smooth((z - 14.83) / 6.44);
  const dry = 2.38 * rise * ramp * mix(wall, steps, smooth((z - 10) / 3.16));
  const sand = smooth((z - 7.9) / 3.15) * smooth((21.35 - z) / 3.3) * smooth((x - 11.9) / 2.3);
  return dry + 0.018 * sand * smooth((21 - x) / 3);
}
export const onCoast = (x, z) => x > 0 && x < 31.91 && z > 6 && (z > 12.02 || x < 22.02);
export const bySlip = (x, z) => (x - 13.53) * 0.953 + (z - 13.72) * 0.303;
export const acrossSlip = (x, z) => (z - 13.72) * 0.953 - (x - 13.53) * 0.303;
export const shipPoint = (s, t = 0) => ({
  x: 13.53 + 0.953 * s - 0.303 * t,
  z: 13.72 + 0.303 * s + 0.953 * t,
});
export const underBow = (x, z) =>
  smooth((2.44 - bySlip(x, z)) / 0.63) *
  smooth((bySlip(x, z) + 1.08) / 1.13) *
  smooth((2.16 - Math.abs(acrossSlip(x, z))) / 1.11);
export const inChannel = (x, z) => x > 25.87 && x < 31.44 && z > 17.42 && z < 24.36;
export function shoreClear(x, z) {
  if (!onCoast(x, z)) return false;
  if (Math.abs(x - 8.8) < 1.86 && z < 7.91 && z > 5) return false;
  if (Math.abs(x - 16.87) < 0.36 && z > 8.38 && z < 11.63) return false;
  if (Math.abs(x - 12.31) < 1.24 && Math.abs(z - 11.79) < 1.02) return false;
  if (Math.abs(x - beacon.x) < 1.17 && Math.abs(z - beacon.z) < 1.14) return false;
  if (Math.hypot(x - carpenter.x, z - carpenter.z) < 0.73 || (x > 7.12 && x < 9.21 && z > 10.69 && z < 12.33))
    return false;
  if (Math.hypot(x - 6.41, z - 14.85) < 0.37 || Math.hypot(x - 10.15, z - 13.29) < 0.37) return false;
  if (x > 10.23 && x < 13.02 && Math.abs(z - (16.763 - (0.213 / 0.376) * (x - 9.866) - 1.19)) < 0.192)
    return false;
  if (Math.abs(x - boots.x) < 0.68 && Math.abs(z - boots.z) < 0.56) return false;
  if (
    x > 12.8 &&
    x < 22 &&
    z > 11.29 &&
    z < 19.22 &&
    bySlip(x, z) > 2.17 &&
    Math.abs(acrossSlip(x, z)) < 1.38
  )
    return false;
  return (
    shoreDistance(x, z) <= 0 || clearance([channel], x, z) <= 0 || (x > 30.45 && Math.abs(z - 19.55) < 1.45)
  );
}
export function pathBetween(i, j, high = false) {
  if (i === j || j == null || (i !== 4 && j !== 4)) return null;
  const road = i === 5 || j === 5 ? causeway : high ? terrace : slipway;
  return i === 1 || j === 5 ? road : road.slice().reverse();
}

// Project a point onto the usable polyline. Clipped ends avoid turning
// back to the last vertex and oscillating on a district boundary.
export function ahead(d, lane) {
  let best = Infinity,
    at = 0;
  for (let i = 1; i < lane.length; i++) {
    const [x, z] = lane[i - 1],
      dx = lane[i][0] - x,
      dz = lane[i][1] - z;
    const t = Math.max(0, Math.min(1, ((d.x - x) * dx + (d.z - z) * dz) / (dx * dx + dz * dz)));
    const gap = Math.hypot(d.x - x - dx * t, d.z - z - dz * t);
    if (gap < best) {
      best = gap;
      at = i - (t < 0.01 ? 1 : 0);
    }
  }
  while (at < lane.length - 1 && Math.hypot(d.x - lane[at][0], d.z - lane[at][1]) < 0.85) at++;
  return { gap: best, points: lane.slice(at) };
}
export function shorePath(d, i, j) {
  const low = pathBetween(i, j);
  if (!low) return [];
  if (i === 5 || j === 5) return ahead(d, low).points;
  if (d.x < 4.64 && d.z > 9.2 && d.z < 15.2) {
    const exit = ahead(d, nook.slice().reverse()).points;
    return [...exit, ...ahead({ x: nook[0][0], z: nook[0][1] }, pathBetween(i, j, true)).points];
  }
  if (d.z > 13 && d.z < 18 && d.x > 10.9 && d.x < 13.73) {
    const lane = j === 4 ? stairs.slice().reverse() : stairs;
    const [x, z] = lane.at(-1);
    return [...ahead(d, lane).points, ...ahead({ x, z }, pathBetween(i, j, j === 4)).points];
  }
  const main = ahead(d, low),
    other = ahead(d, pathBetween(i, j, true));
  return (other.gap < main.gap ? other : main).points;
}
