import { elevation, onCoast } from './living-shore.js';
import { islandHeight, colony } from './rookery.js';
import { bankHeight } from './shore.js';
// The simulation moves entirely in X/Z. Only contacts with the deck sample this
// surface. Water, the buoy and the ferry have their own datum.
export const Z = 2.55;
export const RISE = 1.6;
export const NORTH = Z - 17;
export const TOE = Z - 5.2;
export const LIP = NORTH + 5.2;
export const HEIGHT = 3.1;
const uphill = (x, z) => z < -16.2 && (z <= -23.6 ? x > 6 && x < 49 : Math.abs(x - 27.5) < 3.55);
const gradeAt = (z) => Math.min(1, (-16.2 - z) / 7.4);
const shoulder = 1.2;
const grade = RISE / (TOE - LIP - shoulder);

function within(x, z) {
  // Include a little run-out for the rims of signal rings at the two piers.
  return x > 8 && x < 47 && z > NORTH - 9 && z < TOE;
}

// Integrate a trapezoidal grade: level tangents at each end, a constant
// pitch between the two quadratic easements. Rise is exact at both joints.
export function deck(x, z) {
  if (onCoast(x, z)) return elevation(x, z);
  if (colony(x, z)) return islandHeight(x, z);
  if ((x > 43 && x < 51 && z < -7.32 && z > -19.1) || (x > 4.84 && x < 11.23 && z < -12.1 && z > -21.67))
    return RISE;
  if (uphill(x, z)) {
    const u = gradeAt(z);
    return RISE + (HEIGHT - RISE) * u * u * (3 - 2 * u);
  }
  if (x >= -12.5 && x < 15.2 && z < -0.44 && z > -17.8) {
    const village = bankHeight(x, z);
    if (x <= 11 || z <= LIP) return village;
    const k = (15.2 - x) / 4.2;
    return village * k + deck(17, z) * (1 - k);
  }
  if (!within(x, z)) return 0;
  if (z <= LIP) return RISE;
  const a = TOE - z;
  const b = z - LIP;
  if (a < shoulder) return (grade * a * a) / (2 * shoulder);
  if (b < shoulder) return RISE - (grade * b * b) / (2 * shoulder);
  return grade * (a - shoulder * 0.5);
}
export function slope(x, z) {
  if (onCoast(x, z)) return (deck(x, z + 0.002) - deck(x, z - 0.002)) / 0.004;
  if (colony(x, z)) return (islandHeight(x, z + 0.002) - islandHeight(x, z - 0.002)) / 0.004;
  if (x >= -12.5 && x < 15.2 && z > -17.8) return (deck(x, z + 0.002) - deck(x, z - 0.002)) / 0.004;
  if (uphill(x, z)) {
    const u = gradeAt(z);
    return (-(HEIGHT - RISE) * 6 * u * (1 - u)) / 7.4;
  }
  return within(x, z) && z > LIP ? -grade * Math.min(1, (TOE - z) / shoulder, (z - LIP) / shoulder) : 0;
}
export function footing(d) {
  const dx = (deck(d.x + 0.005, d.z) - deck(d.x - 0.005, d.z)) / 0.01;
  const dz = slope(d.x, d.z);
  const pitch = dz ? -Math.atan(dz) : 0;
  const roll = Math.atan(dx * Math.cos(pitch));
  const y = deck(d.x, d.z),
    bearing = dx * Math.sin(d.yaw) + dz * Math.cos(d.yaw);
  const n = Math.hypot(dx, dz, 1);
  return {
    y,
    pitch,
    roll,
    normal: [-dx / n, 1 / n, -dz / n],
    climb: Math.atan(bearing) / Math.atan(grade),
    wind: Math.min(1, y / RISE),
  };
}

// A single little cutter tacks inside the basin between the two approaches.
// Its full hull and wake stay clear of both ramps and the skerry at (25,-3.18).
export function cutter(t) {
  const a = t * 0.152 + 1.3;
  return {
    x: 30.45 + 3.28 * Math.sin(a),
    z: -6.15 + 0.53 * Math.cos(a),
    yaw: Math.atan2(0.53 * Math.sin(a), 3.28 * Math.cos(a)),
  };
}

// Correct the small difference between the body's tangent plane and the
// curved joint beneath a paw. Signed displacement is along the deck normal.
export function pawCorrection(d, ground, side, along) {
  const c = Math.cos(ground.pitch),
    s = Math.sin(ground.pitch),
    r = ground.roll || 0;
  const u = side * Math.cos(d.yaw) + along * Math.sin(d.yaw);
  const v = along * Math.cos(d.yaw) - side * Math.sin(d.yaw);
  const x = d.x + u * Math.cos(r),
    z = d.z + v * c + u * Math.sin(r) * s;
  const h = ground.y + u * Math.sin(r) * c - v * s;
  const [nx, ny, nz] = ground.normal ?? [0, c, s];
  return (deck(x, z) - h) / (ny - slope(x, z) * nz + (nx * nx) / ny);
}
