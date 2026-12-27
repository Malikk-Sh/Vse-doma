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
  if (uphill(x, z)) {
    const u = gradeAt(z);
    return RISE + (HEIGHT - RISE) * u * u * (3 - 2 * u);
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
  if (uphill(x, z)) {
    const u = gradeAt(z);
    return (-(HEIGHT - RISE) * 6 * u * (1 - u)) / 7.4;
  }
  return within(x, z) && z > LIP ? -grade * Math.min(1, (TOE - z) / shoulder, (z - LIP) / shoulder) : 0;
}
export function footing(d) {
  const pitch = Math.atan(Math.abs(slope(d.x, d.z)));
  const y = deck(d.x, d.z);
  return { y, pitch, climb: (-Math.cos(d.yaw) * pitch) / Math.atan(grade), wind: Math.min(1, y / RISE) };
}

// A single little cutter tacks inside the basin between the two approaches.
// Its full hull and wake stay clear of both ramps and the skerry at (25,-3.18).
export function cutter(t) {
  const a = t * 0.152 + 1.3;
  return {
    x: 27.5 + 5.96 * Math.sin(a),
    z: -6.15 + 0.63 * Math.cos(a),
    yaw: Math.atan2(0.63 * Math.sin(a), 5.96 * Math.cos(a)),
  };
}

// Correct the small difference between the body's tangent plane and the
// curved joint beneath a paw. Signed displacement is along the deck normal.
export function pawCorrection(d, ground, side, along) {
  const local = along * Math.cos(d.yaw) - side * Math.sin(d.yaw);
  const c = Math.cos(ground.pitch),
    s = Math.sin(ground.pitch);
  const z = d.z + local * c;
  return (deck(d.x, z) - ground.y + local * s) / (c - slope(d.x, z) * s);
}
