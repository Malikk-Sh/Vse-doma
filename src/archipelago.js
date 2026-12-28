import { spits, sideWalk, beachObstacle } from './shore.js';
import { buildBank, fringes } from './bank.js';
import { nets } from './harbour-life.js';
import { placeBird } from './flock.js';
import { trumpets, replyLight, viewAcross } from './lookout.js';
import { buildRidge, windSigns } from './ridge.js';
import { deck, RISE } from './terrain.js';
import { chickHop } from './reactions.js';
import {
  group,
  cutaway,
  bake,
  ell,
  box,
  cyl,
  tube,
  prism,
  ring,
  shade,
  glow,
  red,
  gold,
  ink,
  milk,
} from './shapes.js';
import { gull } from './cast.js';
import { yardModel, signalFlag, stageYard } from './yard-model.js';
import {
  buoy as bellBuoy,
  gangway,
  links,
  nodes,
  vanes,
  bells,
  docks,
  nest,
  mooring,
  ferry,
  onBoard,
  Z,
  cargoPose,
} from './port.js';
import { smooth, tau } from './motion.js';
import { mix } from './math.js';

const tar = 0x493040,
  teak = 0x994832,
  sand = 0xe8a452,
  jade = 0x217177,
  spruce = 0x20515a;
const sides = [-1, 1];
const roofs = [0xe45531, 0x307e81, 0xdd8a41];
function buoy(p, x, y, z, r) {
  ring(p, 0xf14b2d, x, y, z, r, r * 0.244);
  for (let i = 0; i < 4; i++) {
    const a = (i * Math.PI) / 2 + 0.63;
    ring(p, milk, x, y, z, r, r * 0.265, 0.366).rotation.z = a;
  }
}
function post(p, x, z, h = 0.58) {
  cyl(p, tar, x, h * 0.5 - 0.28, z, 0.126, 0.159, h + 0.56, 7);
  cyl(p, milk, x, h - 0.14, z, 0.14, 0.14, 0.115, 7);
  cyl(p, teak, x, h, z, 0.128, 0.139, 0.11, 7);
}
function shrubs(p, x, z, s) {
  const bush = group(p, x, 0, z);
  bush.scale.setScalar(s);
  for (let i = 0; i < 6; i++)
    ell(
      bush,
      [0x777135, 0xb59636, 0x4f7449][i % 3],
      0.38 * Math.cos(i),
      0.22,
      0.29 * Math.sin(i),
      0.72,
      0.69 + 0.26 * Math.cos(i),
      0.62,
    );
  for (let i = 0; i < 5; i++)
    cyl(
      bush,
      i % 2 ? milk : gold,
      0.61 * Math.cos(i),
      0.62 + 0.222 * Math.cos(i),
      0.48 * Math.sin(i),
      0.08,
      0.111,
      0.27,
      5,
    );
}
function spruceTree(p, x, z, h) {
  cyl(p, tar, x, h * 0.4, z, 0.087, 0.15, h * 0.79, 6);
  for (let i = 0; i < 3; i++)
    cyl(
      p,
      [0x224c52, 0x2a6263, 0x49775d][i],
      x,
      h * (0.42 + 0.2 * i),
      z,
      0.015,
      h * (0.257 - 0.047 * i),
      h * 0.46,
      7,
    );
}
function house(p, x, z, w, h, color, roof) {
  const k = group(p, x, 0, z);
  const dark = 0x4d353d;
  // Narrow baked footing remains visible outside the moving PCF square.
  box(k, 0x774838, -0.089, 0.007, 0.063, w + 0.291, 0.021, w * 0.66 + 0.22);
  box(k, color, 0, h * 0.5, 0, w, h, w * 0.66);
  for (const side of sides) {
    box(k, dark, side * (w * 0.5 - 0.046), h * 0.5, w * 0.33, 0.117, h, 0.105);
    box(k, roof, side * w * 0.287, h + 0.23 * w, 0, w * 0.739, 0.156, w * 0.82).rotation.z = -side * 0.685;
    box(k, dark, side * w * 0.287, h + 0.23 * w, w * 0.427, w * 0.754, 0.19, 0.09).rotation.z = -side * 0.685;
    box(k, dark, 0.228 * w * side, h * 0.57, 0.34 * w, 0.56, 0.81, 0.091);
    box(k, 0xffcb76, 0.228 * w * side, h * 0.57, 0.34 * w + 0.05, 0.45, 0.69, 0.067);
    box(k, dark, 0.228 * w * side, h * 0.57, 0.34 * w + 0.11, 0.06, 0.7, 0.04);
  }
  prism(
    k,
    color,
    [
      [-w * 0.5, 0],
      [w * 0.5, 0],
      [0, w * 0.461],
    ],
    0,
    h,
    w * 0.34,
    0.11,
    0,
  );
  box(k, tar, 0, h * 0.169, 0.35 * w, w + 0.06, 0.106, 0.08);
  cyl(k, teak, w * 0.32, h + 0.41 * w, -0.24 * w, 0.19, 0.216, 0.79, 6);
}
function flags(p, x, z, w, h) {
  for (const a of [-1, 1]) post(p, x + (a * w) / 2, z, h);
  tube(
    p,
    tar,
    [
      [x - w / 2, h, z],
      [x, h - 0.44, z],
      [x + w / 2, h, z],
    ],
    0.028,
  );
  for (let i = 0; i < 11; i++) {
    const u = (i + 0.5) / 11;
    prism(
      p,
      [red, milk, gold, jade][i % 4],
      [
        [-0.194, 0],
        [0.194, 0],
        [0, -0.441],
      ],
      x + (u - 0.5) * w,
      h - 1.76 * u * (1 - u),
      z,
      0.047,
      0,
    );
  }
}
function base(n, i, parent) {
  const p = group(parent, n.x, deck(n.x, n.z), n.z);
  if (i === 1) return p;
  const table = [
    [0xc1794a, 0xb87042, 0xc58254],
    [0xd0a76e, 0xc8a06a, 0xd3a877],
    [0xc78252, 0xbc7544, 0xc47a54],
    [0xab6648, 0xbd7d57, 0xb67550],
    [0xd8b364, 0xd4aa6e, 0xdabe7d],
    [0xad6d50, 0x9f6448, 0xb87552],
    [0xb07552, 0xad6d50, 0xc28559],
  ][i - 1];
  box(p, 0x544052, 0, -0.52, 0, 13.19, 0.86, 10.64, 0.285);
  for (let k = 0; k < 26; k++) {
    const x = -6.25 + 0.5 * k;
    box(p, table[(k * 7 + Math.floor(k / 5)) % 3], x, -0.097, 0, 0.49, 0.185, 10.47);
    const v = ((k * 13) % 9) - 4;
    if (i !== 5) box(p, tar, x, -0.004, v, 0.478, 0.009, 0.019);
    for (const a of sides) {
      cyl(p, 0x794735, x, 0.008, 4.809 * a, 0.033, 0.036, 0.012, 5);
      if (k % 2 === 1) box(p, i === 5 ? 0xb18757 : teak, x - 0.238, -0.172, 5.25 * a, 0.957, 0.347, 0.15);
    }
  }
  for (const s of sides)
    for (const e of sides) {
      // Keep the entire corner clear of beach approaches, including the
      // shrubs at the end of the rope and the bench under the striped awning.
      if (
        sideWalk(n.x + 6.43 * s, n.z + 3.75 * e) ||
        sideWalk(n.x + 5.96 * s, n.z + 4.89 * e) ||
        beachObstacle(n.x + 5.96 * s, n.z + 4.89 * e)
      )
        continue;
      for (const a of [2.26, 4.86]) post(p, 6.43 * s, e * a);
      tube(
        p,
        tar,
        [
          [6.43 * s, 0.52, e * 2.26],
          [6.43 * s, 0.282, e * 3.59],
          [6.43 * s, 0.52, e * 4.86],
        ],
        0.041,
      );
      shrubs(p, s * 5.96, 4.89 * e, 0.88);
    }
  if (i !== 5)
    for (let k = -2; k <= 2; k += 4) {
      if (sideWalk(n.x + k * 2, n.z + 5.37)) continue;
      ring(p, ink, k * 2, -0.168, 5.371, 0.296, 0.092);
      box(p, milk, k * 2, 0.056, 5.184, 0.086, 0.128, 0.46);
    }
  return p;
}
function bridge(p, i, j) {
  const a = nodes[i],
    b = nodes[j],
    long = a.x === b.x;
  const dx = b.x - a.x,
    dz = b.z - a.z;
  const k = group(p, (a.x + b.x) * 0.5, 0, (a.z + b.z) * 0.5);
  if (!long) k.rotation.y = Math.PI / 2;
  const size = Math.hypot(dx, dz) - (long ? 10.3 : 13) + (!i ? 0.56 : 0);
  const count = Math.ceil(size / 0.42),
    step = size / count;
  const floor = (z) => (long ? deck(a.x, k.position.z + z) : deck(k.position.x, a.z));
  const incline = floor(-size / 2) !== floor(size / 2);
  if (!incline) k.position.y = floor(0);
  const rise = (z) => (incline ? floor(z) : 0);
  for (let n = 0; n < count; n++) {
    const z = (n + 0.5 - count / 2) * step;
    const start = rise(z - step / 2),
      end = rise(z + step / 2);
    // Rotate around the top surface of the timber, not its centre.
    const plank = group(k, 0, (start + end) / 2, z);
    plank.rotation.x = Math.atan2(start - end, step);
    const length = Math.hypot(step, end - start);
    box(plank, n % 4 ? 0xbb774c : 0xdb9355, 0.025 * Math.sin(n * 2), -0.089, 0, 3.719, 0.178, length - 0.014);
    for (const s of sides) {
      box(plank, n % 3 ? milk : gold, s * 1.417, 0.014, 0, 0.108, 0.023, 0.276);
      if (incline) {
        box(plank, tar, s * 1.814, -0.29, 0, 0.195, 0.38, length + 0.018);
        box(plank, 0x6a4940, s * 1.22, 0.004, 0.092, 0.053, 0.015, 0.05);
      }
    }
  }
  for (const s of sides) {
    const x = s * 1.814;
    if (!incline) box(k, tar, x, -0.29, 0, 0.195, 0.38, size);
    if (i === 2 && j === 3 && s === 1) continue;
    // The ramps onto the new ferry beach open on the southern rail.

    const spans = Math.ceil(size / 2.5),
      gap = (size - 0.34) / spans;
    for (let b = 0; b <= spans; b++) {
      const z = (b - spans / 2) * gap;
      if (i === 1 && j === 2 && b === spans) continue;
      if (i === 1 && j === 6 && ((s === 1 && b === 0) || (s === -1 && b >= spans - 1))) continue;
      const foot = group(k, x, rise(z), z);
      post(foot, 0, 0, 0.64);
      if (incline && b > 0 && b < spans) {
        cyl(foot, tar, 0, -1.23, 0, 0.136, 0.181, 2.1, 7);
        cyl(foot, 0x296067, 0, -rise(z) - 0.39, 0, 0.177, 0.183, 0.32, 7);
      }
      if (b && !(i === 1 && j === 6 && s === 1 && b === 1))
        tube(
          k,
          0x78403a,
          [
            [x, rise(z) + 0.58, z],
            [x, rise(z - gap * 0.5) + 0.386, z - gap * 0.5],
            [x, rise(z - gap) + 0.58, z - gap],
          ],
          0.042,
          5,
        );
    }
  }
}
function mill(p, moving) {
  const k = group(p, 5.06, 0, -3.775);
  cyl(k, milk, 0, 1.88, 0, 0.84, 1.37, 3.86, 9);
  cyl(k, teak, 0, 0.274, 0, 1.358, 1.41, 0.736, 9);
  cyl(k, red, 0, 4.445, 0, 0.012, 1.338, 1.63, 9);
  cyl(k, tar, 0, 3.697, 0, 1.38, 1.38, 0.22, 9);
  cyl(k, teak, 0, 2.127, 0, 1.23, 1.23, 0.128, 9);
  for (let i = 0; i < 9; i++) {
    const a = (i * tau) / 9;
    box(k, spruce, 1.016 * Math.sin(a), 2.63, 1.016 * Math.cos(a), 0.324, 0.686, 0.108).rotation.y = a;
  }
  ell(k, gold, 0, 5.261, 0, 0.289, 0.339, 0.289);
  const rotor = group(moving, 22.06, 3.67, nodes[2].z - 2.416);
  for (let i = 0; i < 4; i++) {
    const arm = group(rotor);
    arm.rotation.z = (i * Math.PI) / 2;
    box(arm, tar, 0, 1.38, 0, 0.123, 2.78, 0.154);
    box(arm, milk, 0.362, 1.879, 0, 0.638, 1.823, 0.088);
    box(arm, red, 0.36, 2.539, 0.056, 0.644, 0.281, 0.067);
    for (let j = 0; j < 4; j++) box(arm, teak, 0.33, 1.068 + j * 0.336, 0.061, 0.656, 0.049, 0.043);
  }
  cyl(rotor, gold, 0, 0, 0.053, 0.269, 0.292, 0.59).rotation.x = Math.PI / 2;
  house(p, -4.801, -4.641, 2.21, 1.96, 0xf4bc6c, jade);
  spruceTree(p, -5.631, -2.066, 3.704);
  return bake(rotor);
}
function arch(p, moving, pos, i) {
  const col = roofs[i];
  const k = group(p, pos.x - 38, 0, -4.464);
  for (const s of sides) {
    box(k, teak, s * 1.053, 1.652, 0, 0.268, 3.31, 0.479);
    box(k, tar, s * 1.053, 0.312, 0, 0.449, 0.62, 0.586);
    box(k, tar, s * 0.862, 2.481, 0, 0.148, 1.011, 0.209).rotation.z = s * 0.654;
    box(k, col, s * 0.681, 3.492, 0, 1.69, 0.216, 1.416).rotation.z = -s * 0.58;
  }
  prism(
    k,
    sand,
    [
      [-1.21, 0],
      [1.21, 0],
      [0, 0.847],
    ],
    0,
    3.068,
    0,
    0.818,
    0,
  );
  box(k, tar, 0, 3.032, 0, 2.775, 0.274, 0.99);
  const b = group(moving, pos.x, 2.88, nodes[3].z - 4.371);
  cyl(b, 0x925332, 0, -0.423, 0, 0.092, 0.17, 0.912);
  cyl(b, 0xc68830, 0, -1.152, 0, 0.359, 0.629, 0.968);
  cyl(b, gold, 0, -1.616, 0, 0.638, 0.781, 0.318);
  cyl(b, 0x9b4726, 0, -1.568, 0, 0.662, 0.691, 0.068);
  ell(b, tar, 0, -1.872, 0, 0.316, 0.48, 0.316);
  const disc = group(p, pos.x - 38, 0, pos.z - nodes[3].z + 0.69);
  cyl(disc, tar, 0, 0.016, 0, 1.237, 1.232, 0.026, 24);
  cyl(disc, col, 0, 0.041, 0, 1.148, 1.171, 0.033, 24);
  for (let j = 0; j <= i; j++) box(disc, milk, (j - i * 0.5) * 0.371, 0.066, 0, 0.184, 0.023, 1.018);
  return bake(b);
}
function shipyard(k) {
  // Yellow ladder on the seaward face of the crane. The bottom rail
  // disappears under the same tide that is rising at the square.
  for (const s of sides) box(k, tar, s * 0.78 - 4.12, -0.23, -5.51, 0.18, 1.56, 0.19);
  for (let i = 0; i < 5; i++)
    box(k, i === 1 ? red : gold, -4.12, -0.455 + 0.181 * i, -5.587, 1.71, 0.098, 0.113);
  box(k, spruce, -5.169, 4.58, -4.331, 1.14, 0.763, 0.11);
  for (const a of [-1, 1]) box(k, milk, -5.169 + 0.291 * a, 4.58, -4.4, 0.046, 0.733, 0.036);
  cyl(k, gold, -5.169, 5.47, -3.74, 0.19, 0.176, 0.411, 9);
  cyl(k, milk, -5.169, 5.49, -3.74, 0.192, 0.192, 0.214, 9);
  const crane = group(k, -5.169, 0, -3.74);
  cyl(crane, tar, 0, 0.474, 0, 0.77, 0.94, 1.14, 8);
  for (const s of sides) {
    box(crane, 0xe68c24, 0.423 * s, 2.269, 0, 0.27, 3.52, 0.68).rotation.z = 0.095 * s;
    box(crane, teak, 0, 2.57, 0, 0.176, 2.846, 0.277).rotation.z = s * 0.254;
  }
  box(crane, tar, 0, 3.93, 0, 1.634, 0.283, 1.383);
  box(crane, gold, 0, 4.48, 0, 1.362, 1.353, 1.16);
  box(crane, spruce, 0, 4.581, 0.589, 1.142, 0.763, 0.11);
  box(crane, red, -0.166, 5.18, 0, 1.885, 0.178, 1.477);
  box(crane, 0xe18b21, 2.04, 4.212, 0, 4.796, 0.413, 0.363).rotation.z = 0.387;
  tube(
    crane,
    ink,
    [
      [0, 5.32, 0],
      [2.11, 5.228, 0],
      [4.239, 5.191, 0],
    ],
    0.04,
  );
  stageYard(group(k, -nodes[4].x, 0, -nodes[4].z));
  for (const s of sides) {
    for (let i = 0; i < 3; i++)
      ring(k, ink, 5.91 * s, 0.129 + 0.169 * i, s < 0 ? 2.98 : 4.02, 0.302, 0.091).rotation.x = Math.PI / 2;
  }
  for (const v of docks) {
    const q = group(k, v.x - 17, 0.024, v.z - nodes[4].z);
    box(q, ink, 0, 0, 0, 1.84, 0.041, 1.84);
    for (let i = -2; i <= 2; i++) box(q, gold, i * 0.305, 0.024, 0, 0.144, 0.017, 1.65).rotation.y = 0.165;
  }
}
function crate(p) {
  const root = group(p);
  box(root, tar, 0, 0.69, 0, 1.356, 1.347, 1.32);
  for (let i = -2; i <= 2; i++) {
    box(root, sand, i * 0.244, 0.701, 0.656, 0.231, 1.24, 0.088);
    box(root, sand, i * 0.244, 1.354, 0, 0.231, 0.067, 1.286);
  }
  for (const s of sides) {
    box(root, teak, 0.655 * s, 0.692, 0, 0.107, 1.337, 1.411);
    box(root, 0xfbc671, 0, 0.687 + s * 0.566, 0.735, 1.433, 0.161, 0.155);
    box(root, spruce, 0.385 * s, 1.415, 0, 0.128, 0.071, 1.432);
    box(root, teak, 0, 0.719, 0.737, 0.126, 1.643, 0.119).rotation.z = s * 0.835;
  }
  return bake(root);
}
function boat(p) {
  const f = group(p);
  box(f, 0x854031, 0, -0.183, 0, 4.747, 0.556, 3.016, 0.26);
  box(f, 0x267481, 0, -0.014, 0, 4.766, 0.316, 3.166, 0.134);
  box(f, milk, 0, 0.104, 0, 4.811, 0.098, 3.177, 0.066);
  for (let i = -6; i <= 6; i++) box(f, i % 2 ? sand : 0xd08b4e, i * 0.36, 0.139, 0, 0.351, 0.07, 2.973);
  for (const side of sides) {
    for (const a of [-1, 0, 1]) post(f, 1.959 * a, 1.464 * side, 0.61);
    box(f, teak, 0, 0.557, 1.461 * side, 4.221, 0.105, 0.139);
    for (const a of sides) ring(f, ink, 1.609 * side, 0.041, 1.634 * a, 0.27, 0.078);
  }
  buoy(f, 0.41, 0.348, 1.672, 0.325);
  box(f, tar, -1.835, 1.41, -1.358, 0.083, 2.92, 0.1);
  prism(
    f,
    red,
    [
      [-1.235, 0.163],
      [0, 0.336],
      [0, -0.36],
    ],
    -1.837,
    2.561,
    -1.359,
    0.08,
    0,
  );
  ell(f, gold, -1.835, 2.959, -1.358, 0.192, 0.192, 0.192);
  return bake(f);
}
function fishing(k, terrace, smokehouse) {
  house(terrace, -4.063, -4.413, 3.244, 2.495, 0xffac55, red);
  house(smokehouse, 4.077, -4.516, 2.66, 1.841, jade, spruce);
  // A blackened lintel, a curing rack and a basket of alder offcuts
  // distinguish the smokehouse when coming down from the orchard.
  box(smokehouse, tar, 4.075, 0.895, -3.589, 0.816, 1.77, 0.106);
  box(smokehouse, 0x964827, 4.075, 0.831, -3.514, 0.708, 1.608, 0.087);
  for (const s of [-1, 1]) box(smokehouse, teak, 4.075 + s * 0.25, 0.84, -3.451, 0.049, 1.599, 0.052);
  ell(smokehouse, gold, 4.256, 0.676, -3.399, 0.103, 0.119, 0.122);
  box(smokehouse, 0x4a2d28, 4.077, 1.88, -3.43, 2.77, 0.149, 0.27);
  box(smokehouse, teak, 4.077, 1.799, -3.34, 2.74, 0.06, 0.2);
  for (const s of [-1, 1])
    for (let i = 0; i < 3; i++) {
      const x = 4.077 + s * (0.57 + i * 0.259);
      const y = 1.398 - 0.061 * Math.sin(5.3 * x);
      cyl(smokehouse, tar, x, 1.62, -3.31, 0.011, 0.011, 0.29, 5);
      ell(smokehouse, i % 2 ? 0xb96932 : 0xe9a249, x, y, -3.31, 0.171, 0.46, 0.115);
      ell(smokehouse, ink, x + 0.03, y - 0.11, -3.25, 0.04, 0.044, 0.024);
    }
  for (let i = 0; i < 10; i++) {
    const x = 2.999 + 0.21 * (i % 3);
    const stick = box(
      smokehouse,
      i % 3 ? teak : sand,
      x,
      0.085 + Math.floor(i / 3) * 0.125,
      -3.269,
      0.207,
      0.142,
      0.562,
    );
    stick.rotation.y = 0.048 * Math.sin(i * 4);
  }
  nets(smokehouse, 5.51, -4.41, Math.PI / 2);
  flags(terrace, -3.96, -2.899, 4.278, 2.2);
  // The actual catch and its moving lid live in harbour-life. A low
  // trestle supports the neighbouring crates, leaving room for the seller.
  for (const x of [-5.64, -3.04]) {
    box(terrace, tar, x, 0.26, -2.98, 0.094, 0.64, 0.1);
    box(terrace, teak, x, 0.44, -2.91, 0.13, 0.105, 0.48);
  }
  box(terrace, teak, -4.34, 0.47, -2.95, 2.77, 0.11, 0.164);
  for (const s of sides)
    for (let j = 0; j < 3; j++) {
      const x = (2.94 + j * 0.637) * s;
      cyl(k, teak, x, 0.37, 4.406, 0.35, 0.331, 0.814, 8);
      cyl(k, tar, x, 0.55, 4.406, 0.364, 0.364, 0.13, 8);
      cyl(k, sand, x, 0.75, 4.406, 0.364, 0.364, 0.117, 8);
    }
}
function reef(k) {
  for (let i = 0; i < 15; i++) {
    const v = i * 2.399;
    const x = Math.sin(v) * 4.142,
      z = 5.84 + Math.cos(v) * 0.27;
    if (sideWalk(38 + x, 19.55 + z) || Math.abs(x) < 2.57 || x > 0) continue;
    const stone = cyl(
      k,
      i % 2 ? 0x777082 : 0x514f68,
      x,
      -0.46,
      z,
      0.53,
      0.968,
      1.285 + 0.553 * Math.sin(v),
      6,
    );
    stone.rotation.z = 0.257 * Math.sin(v * 4);
  }
  // The cut between the stands leaves a clear sight line from the north.
  for (const [x, z, h] of [
    [2.24, -4.73, 2.4],
    [2.67, -4.92, 1.56],
    [5.49, -4.41, 2.12],
    [6.02, -4.9, 3.54],
    [5.9, -3.84, 1.64],
  ])
    spruceTree(k, x, z, h);
  const basket = group(k, nest.x - 38, 0, nest.z - nodes[5].z);
  for (let i = 0; i < 3; i++)
    ring(basket, i === 1 ? sand : teak, 0, 0.156 + 0.159 * i, 0, 0.864 + 0.068 * i, 0.152).rotation.x =
      Math.PI / 2;
  for (let i = 0; i < 13; i++) {
    const a = (tau * i) / 13;
    box(basket, sand, 0.997 * Math.sin(a), 0.381, 0.997 * Math.cos(a), 0.074, 0.604, 0.087).rotation.z =
      Math.sin(a) * 0.488;
  }
}
function landing(k, back) {
  house(k, 3.925, -4.48, 3.17, 2.43, jade, red);
  for (let i = 0; i < 4; i++) {
    const x = 2.519 + 0.874 * i;
    box(k, tar, x, 3.21, -2.928, 0.738, 0.872, 0.354);
    cyl(k, 0x6a7283, x, 3.21, -2.673, 0.268, 0.268, 0.48, 10).rotation.x = Math.PI / 2;
  }
  flags(k, -4.128, -3.11, 3.824, 2.93);
  post(k, mooring.x - 38, -1.513, 1.964);
  buoy(k, mooring.x - 38, 1.21, -1.313, 0.581);
  for (let i = 0; i < 3; i++)
    for (const s of sides)
      box(k, milk, 2.484 + i * 0.973, 0.029, s * 0.188, 0.666, 0.036, 0.099).rotation.y = s * 0.624;
  bridge(back, 6, 7);
}
function cape(k) {
  for (let i = 0; i < 8; i++) {
    const x = i - 5.22;
    spruceTree(k, x, -4.9 + 0.3 * Math.cos(i), 2.173 + 1.613 * Math.cos(i * 2));
  }
  flags(k, 3.111, -3.957, 5.135, 2.663);
  for (let i = 0; i < 4; i++) {
    const towel = group(k, 1.714 + i * 0.964, 1.67, -3.852);
    towel.rotation.z = Math.cos(i * 3) * 0.131;
    box(towel, i % 2 ? jade : milk, 0, 0, 0, 0.796, 1.283, 0.041);
    for (const e of sides) box(towel, i % 2 ? milk : red, 0, 0.478 * e, 0.036, 0.798, 0.143, 0.032);
  }
  for (const s of sides) {
    for (let i = 0; i < 4; i++) shrubs(k, (2.25 + i * 0.882) * s, 4.66, 0.814 + 0.247 * Math.cos(i));
  }
  for (let i = -1; i <= 1; i++)
    for (const s of sides)
      box(k, 0xffdd95, -3.71 + 1.14 * i, 0.017, s * 0.21, 0.696, 0.027, 0.142).rotation.y = -s * 0.69;
}
function skyline(k) {
  const north = group(k),
    south = group(k),
    middle = group(k),
    east = group(k);
  // Unreachable skerries and rows of painted warehouses break up the horizon.
  for (const [x, z, r] of [
    [11, -46, 3.6],
    [24, -47, 4.12],
    [33, -48, 5.1],
    [47, -46, 3.42],
    [56, -12, 4.9],
    [69, -11, 5.184],
    [74, -4, 3.6],
    [26, 12.98, 1.69],
    [47, 11, 2.45],
    [25, -3.18, 0.83],
    [8, 15, 2.163],
    [50, 23, 2.72],
    [56, 18, 4.1],
    [31, 32, 4.3],
    [6, 32, 4.94],
    [14, 38, 6.32],
    [25, 34, 3.74],
    [42, 42, 6.88],
    [51, 35, 4.86],
  ]) {
    const cluster = z >= 28 ? south : x >= 47 ? east : z < -13 ? north : middle;
    const islet = group(cluster, x, -0.217, z);
    cyl(islet, 0x555568, 0, 0, 0, r * 0.849, r, 0.926, 9);
    cyl(islet, 0x8e914c, 0, 0.373, 0, r * 0.736, r * 0.884, 0.513, 9);
    for (let i = 0; i < 5; i++) {
      const a = i * 2.378;
      const rock = cyl(
        islet,
        i % 2 ? 0x68677b : 0x777381,
        r * Math.cos(a),
        0.031,
        r * Math.sin(a),
        0.34,
        0.864,
        1.31,
        6,
      );
      rock.rotation.z = 0.167 * Math.cos(a);
    }
    for (let i = -1; i <= 1; i++) spruceTree(islet, r * 0.424 * i, 0, r * (0.835 + 0.29 * Math.sin(x + i)));
    if (r > 3)
      house(islet, 0.04, r * 0.34, 2.23, r * 0.58, [0xffb451, 0x399291, 0xe96835][x % 3], roofs[(x + 1) % 3]);
  }
  for (const band of [north, south, middle, east]) bake(band);
}
function windrose(k, moving) {
  const arms = [],
    flows = [];
  const path = [{ x: 11.42, z: vanes[0].z }, ...vanes, { x: 22, z: vanes.at(-1).z }];
  for (let i = 0; i < 5; i++) {
    const a = path[i],
      b = path[i + 1];
    const p = group(k, (a.x + b.x) * 0.5, 0.015, (a.z + b.z) * 0.5);
    const length = Math.hypot(a.x - b.x, a.z - b.z);
    if (a.x === b.x) p.rotation.y = Math.PI / 2;
    box(p, tar, 0, 0, 0, length, 0.043, 0.384);
    const f = group(moving, p.position.x, 0.053, p.position.z);
    f.rotation.y = p.rotation.y;
    box(f, 0xffcd38, 0, 0, 0, length, 0.036, 0.257);
    box(f, milk, 0, 0.02, 0, length, 0.022, 0.097);
    flows.push(bake(f));
  }
  for (const v of vanes) {
    cyl(k, tar, v.x, 0.047, v.z, 1.128, 1.188, 0.089, 24);
    cyl(k, spruce, v.x, 0.097, v.z, 1.036, 1.055, 0.052, 24);
    const x = group(moving, v.x, 0.154, v.z);
    box(x, milk, 0, 0, 0.23, 0.265, 0.059, 0.967);
    for (const s of sides) box(x, milk, s * 0.275, 0, -0.384, 0.915, 0.064, 0.235).rotation.y = -s * 0.814;
    arms.push(bake(x));
  }
  return { arms, flows };
}
export function archipelago(scene) {
  const root = group(scene),
    land = group(root),
    moving = group(root),
    back = group(root);
  for (const [i, j] of links) if (i) bridge(land, i, j);
  const plots = nodes.map((n, i) => (i ? base(n, i, land) : null));
  buildRidge(land, plots, spruceTree);
  const flutter = windSigns(land, moving);
  const screens = [],
    centre = root.position.clone();
  function foreground(k, rearOnly = false) {
    const mesh = bake(k).children[0];
    const solid = mesh.material,
      faded = cutaway(solid, centre, 1.81);
    mesh.geometry.computeBoundingBox();
    mesh.updateWorldMatrix(true, false);
    const box = mesh.geometry.boundingBox.clone().applyMatrix4(mesh.matrixWorld);
    screens.push({ mesh, solid, faded, box, rearOnly });
  }
  const terrace = group(root, 17, 0, 2.55),
    smokehouse = group(root, 17, 0, 2.55);
  fishing(plots[1], terrace, smokehouse);
  foreground(terrace);
  foreground(smokehouse);
  const high = group(moving, 0, RISE);
  const horns = trumpets.map((h) => glow(high, h.x, 0.86, h.z - 0.51, 1.67));
  const craneLamp = glow(moving, 11.831, 5.49, 15.48, 5.85);
  const nestLamp = glow(moving, nest.x, 1, nest.z - 0.54, 3.13);
  const rotor = mill(plots[2], high);
  const chimes = bells.map((pos, i) => arch(plots[3], high, pos, i));
  const halos = bells.map((v) => glow(high, v.x, 1.47, nodes[3].z - 3.52, 5.61));
  const pools = bells.map((v) => glow(high, v.x, 0.239, v.z + 0.836, 3.23));
  shipyard(plots[4]);
  reef(plots[5]);
  landing(plots[6], back);
  cape(plots[7]);
  // Keep the distant silhouettes out of the bridge shadow batch.
  skyline(root);
  const { arms, flows } = windrose(group(land, 0, RISE), high);
  const guide = glow(high, 0, 0.26, 0, 3.58);
  const lights = Array.from({ length: 4 }, (_, i) =>
    glow(moving, 40.519 + 0.874 * i, 3.211, Z - 2.36, 2.629),
  );
  const call = glow(moving, mooring.x, 1.289, Z - 1.16, 4.2);
  const ferryboat = boat(moving);
  // Distant white stripe, catching the low sun as the ferry casts off.
  const farewell = group(moving);
  box(farewell, milk, 0, 0, 0, 0.794, 0.137, 0.252);
  cyl(farewell, tar, -0.14, 0.47, 0, 0.016, 0.027, 0.91, 6);
  prism(
    farewell,
    red,
    [
      [0, 0],
      [0.578, 0],
      [0, 0.737],
    ],
    -0.124,
    0.121,
    0,
    0.051,
    0,
  );
  box(farewell, milk, 0.078, 0.326, 0.032, 0.402, 0.104, 0.022);
  bake(farewell);
  const flag = signalFlag(moving);
  const plank = group(moving, 55.96, 0.184, Z);
  for (let i = 0; i < 7; i++) box(plank, i % 2 ? sand : teak, i * 0.25, 0, 0, 0.246, 0.109, 2.03);
  for (const side of sides) box(plank, milk, 0.75, 0.067, 0.877 * side, 1.72, 0.033, 0.117);
  bake(plank);
  const yard = yardModel(moving);
  const hook = ring(moving, tar, 0, 0, 0, 0.209, 0.062, 5.18);
  const answer = group(moving);
  cyl(answer, red, 0, 0.179, 0, 0.208, 0.412, 0.559, 9);
  cyl(answer, milk, 0, 0.332, 0, 0.279, 0.309, 0.126, 9);
  cyl(answer, ink, 0, 0.601, 0, 0.049, 0.048, 0.464, 6);
  ell(answer, gold, 0, 0.858, 0, 0.237, 0.223, 0.223);
  bake(answer);
  const reply = glow(moving, bellBuoy.x, 0.8, bellBuoy.z, 3.98);
  const wind = Array.from({ length: 6 }, (_, i) => {
    const k = group(moving);
    for (let n = 0; n < 3; n++)
      ell(k, n === 0 ? 0xfed884 : milk, 0.097 * n, 0, 0.199 * n, 0.614 - 0.118 * n, 0.037, 0.059);
    const crest = bake(k);
    crest.children[0].castShadow = false;
    return crest;
  });
  const froth = sides.flatMap((s) =>
    Array.from({ length: 4 }, () => ell(moving, milk, 0, 0, 0, 1, 0.041, 0.19)),
  );
  const lines = docks.map(() => cyl(moving, tar, 0, 0, 0, 0.027, 0.027, 1, 6));
  const cargo = docks.map(() => crate(moving)),
    freight = docks.map(() => glow(moving, 0, 1.505, 0, 3.03));
  const flock = Array.from({ length: 3 }, () => gull(moving));
  const mum = gull(moving);
  mum.root.position.set(nest.x, 0.42, nest.z);
  mum.root.scale.setScalar(1.145);
  const flying = Array.from({ length: 4 }, () => gull(moving));
  const shadeSpots = flock.map(() => shade(moving, 0.74, 0.5, 0.058));
  bake(back);
  // Bake per pier. WebGL skips piers that fall outside the camera frustum.
  for (const k of plots.slice(1)) bake(k);
  const shore = group(land);
  for (const k of [...land.children]) if (!plots.includes(k) && k !== shore) shore.attach(k);
  bake(shore);
  const bank = buildBank(root, moving, house, spruceTree, foreground);
  fringes(
    root,
    spits.filter((q) => !q.west),
  );

  // Compare a short section of the sight line against pre-baked bounds.
  // Leave the shadow and foundations intact. An opaque draw is restored
  // outside the alley and on every atlas render. No per-triangle raycasts.
  // Flying gulls keep their world path. Soften just the foreground
  // pass across the player, never the perched or puzzle birds.
  const flybys = flying.map(({ root }) => {
    const parts = [];
    root.traverse((m) => {
      if (!m.isMesh || m.material.transparent) return;
      const solid = m.material,
        faded = solid.clone();
      faded.transparent = true;
      parts.push({ m, solid, faded });
    });
    return { root, parts };
  });
  function sightline(camera, dog) {
    if (dog) centre.set(dog.x, dog.y + 0.41, dog.z);
    for (const { root, parts } of flybys) {
      const p = root.position;
      let visibility = 1;
      if (dog && p.y > dog.y + 1 && camera.y > p.y) {
        const u = (p.y - dog.y - 0.39) / (camera.y - dog.y - 0.39);
        const gap = Math.hypot(p.x - mix(dog.x, camera.x, u), p.z - mix(dog.z, camera.z, u));
        visibility = smooth((gap - 0.82) / 1.27);
      }
      for (const { m, solid, faded } of parts) {
        faded.opacity = 0.083 + visibility * 0.917;
        m.material = visibility === 1 ? solid : faded;
      }
    }
    for (const { mesh, solid, faded, box, rearOnly } of screens) {
      const { min, max } = box;
      let gap = Infinity;
      if (dog && dog.z < (rearOnly ? min.z + 0.46 : max.z + 0.12) && dog.z > min.z - 9.5) {
        const dx = camera.x - dog.x,
          dy = camera.y - dog.y - 0.4,
          dz = Math.max(0.001, camera.z - dog.z);
        for (let i = 0; i < 13; i++) {
          const z = min.z + ((max.z - min.z) * i) / 12;
          const u = (z - dog.z) / dz;
          if (u < 0 || u > 1) continue;
          const x = dog.x + dx * u,
            y = dog.y + 0.4 + dy * u;
          gap = Math.min(gap, Math.max(min.x - x, x - max.x, y - max.y, 0.32 - z + dog.z));
        }
      }
      const visibility = smooth((gap - 0.08) / 0.82);
      mesh.material = visibility === 1 ? solid : faded;
      faded.opacity = 0.068 + visibility * 0.932;
    }
  }
  function update(g, t, x, z, width) {
    const p = g.port;
    flutter(t);
    bank(g, t);
    yard.update(g, t);
    const across = viewAcross(g);
    for (const [i, h] of horns.entries()) {
      h.visible = Math.abs(g.dog.x - 27.5) < 9 && g.dog.z < -9 && !across;
      h.material.opacity = 0.77 + 0.37 * Math.sin(t * 4.92 + i * 3.14);
    }
    const nod = replyLight(g, 3);
    for (const [o, w] of [
      [craneLamp, replyLight(g, 2)],
      [nestLamp, nod],
    ]) {
      o.visible = w > 0;
      o.material.opacity = w * (o === craneLamp ? 2.16 : 1.04);
    }
    plank.visible = g.phase === 'rescue' || (g.phase === 'sail' && g.age > 5.85);
    plank.rotation.z = -0.091 + gangway(g);
    const beat = g.time - (p.reply ?? -10);
    answer.position.set(bellBuoy.x, g.water * 0.513 - 0.52 + 0.086 * Math.sin(t * 4.12), bellBuoy.z);
    answer.rotation.z = 0.123 * Math.cos(4.39 * t);
    reply.visible = beat < 1.46;
    reply.material.opacity = 1.77 * Math.sin(beat * 9.15) ** 2;
    wind.forEach((v, i) => {
      const u = (t * (0.392 + 0.066 * p.live) + i * 0.419) % 1;
      const out = i >= 3;
      v.visible = out ? p.finished[0] : p.live > 0;
      v.position.set(
        out ? 23.83 + 3.46 * u : 8.29 + 2.01 * u,
        g.water * 0.513 - 0.48,
        vanes[0].z + 0.79 * ((i % 3) - 1) + 0.14 * Math.sin(i + 3 * t),
      );
      v.scale.x = Math.sin(u * Math.PI) * (0.88 + p.live * 0.14);
    });
    back.visible = g.phase === 'walk';
    const spin = p.finished[0] ? Math.max(0, g.time - p.millStart) : 0;
    rotor.rotation.z = -(0.72 + t * 0.023 + spin * 2.7);
    arms.forEach((v, i) => {
      v.rotation.y = -Math.PI * 0.5 * (p.rot[i] - smooth(p.turning[i] / 0.24));
    });
    flows.forEach((v, i) => (v.visible = i <= p.live));
    guide.visible = p.live < 4;
    if (guide.visible) {
      const n = vanes[p.live];
      guide.position.set(n.x, 0.29, n.z);
      guide.material.opacity = 0.88 + 0.35 * Math.cos(4.4 * t);
    }
    lights.forEach((v, i) => (v.visible = p.finished[i]));
    call.visible = p.finished.every(Boolean) && g.phase === 'port';
    chimes.forEach((v, i) => {
      const win = g.time - p.stamp - i * 0.31;
      const cheer = p.selected === 1 && win > 0 && win < 2.367;
      const lit = p.flash === i || cheer;
      v.rotation.z = lit ? 0.58 * Math.sin((cheer ? win : p.flashTime) * 11) : 0.022 * Math.cos(t * 2 + i);
      halos[i].visible = pools[i].visible = lit;
      halos[i].material.opacity = 2.15;
      pools[i].material.opacity = 2.06;
    });
    p.crates.forEach((v, i) => {
      const pose = cargoPose(g, i),
        { x, z, y } = pose;
      cargo[i].position.set(x, y, z);
      cargo[i].rotation.z = pose.roll;
      freight[i].position.set(x, y + 1.62, z);
      freight[i].visible = pose.line && v.age < 1.16;
      const line = lines[i];
      const end = pose.hook;
      hook.position.set(end.x, end.y, end.z);
      hook.rotation.z = 0.148 * Math.cos(t * 2.6);
      line.position.set(16.07, 5.19, 15.81);
      const delta = hook.position.clone().sub(line.position);
      delta.y += 0.199;
      line.scale.y = delta.length();
      line.position.addScaledVector(delta, 0.5);
      line.quaternion.setFromUnitVectors(line.up, delta.normalize());
    });
    mum.root.position.y = 0.42 + nod * 0.48;
    mum.flap(t, nod > 0.01 || (p.selected === 3 && g.time - p.stamp < 2.6));
    mum.root.rotation.y = (across === 3 ? 3.26 : -0.699) + 0.286 * Math.sin(1.83 * t);
    p.chicks.forEach((c, i) => {
      const bird = flock[i],
        jump = Math.max(0, Math.sin((c.walk ? 12 : 3.58) * t + i * 2.17));
      const hop = chickHop(g, c, i);
      const ground = deck(c.x, c.z);
      bird.root.position.set(c.x, ground + (c.walk ? 0.295 : 0.186) * jump + hop, c.z);
      bird.root.scale.setScalar(p.finished[3] ? 0.686 : 0.788);
      bird.root.rotation.y = c.yaw ?? 0.68 * Math.cos(t + i);
      bird.flap(t + i, c.walk || hop > 0.044 || jump > 0.59);
      shadeSpots[i].position.set(c.x, ground + 0.03, c.z);
    });
    flying.forEach((bird, i) => placeBird(bird, t, i));
    const pos = ferry(g);
    ferryboat.visible = g.phase !== 'walk';
    farewell.visible = g.phase === 'sail' && g.folk.letter === 5 && g.age < 4.64;
    if (farewell.visible) {
      farewell.position.set(44.43 - 0.45 * g.age, g.water * 0.513 - 0.468 + 0.054 * Math.sin(t * 5), 0.38);
      farewell.rotation.z = 0.137 * Math.sin(t * 3.6);
      farewell.scale.setScalar(1 - smooth((g.age - 3.21) / 1.43));
    }
    ferryboat.position.set(pos.x, 0.016 * Math.sin(t * 3.627), pos.z);
    ferryboat.rotation.z = 0.013 * Math.sin(t * 3.3);
    flag.visible = ferryboat.visible && p.finished[2];
    flag.position.set(pos.x - 1.837, 1.966 + ferryboat.position.y, pos.z - 1.36);
    flag.rotation.y = 0.264 * Math.sin(5.3 * t);
    flag.rotation.z = 0.073 * Math.sin(3.77 * t);
    froth.forEach((v, i) => {
      v.visible = onBoard(g);
      if (!v.visible) return;
      const s = i < 4 ? -1 : 1;
      const a = (t * 1.23 + i * 0.25) % 1,
        late = g.phase === 'sailhome' && g.age >= 4.4;
      v.position.set(
        pos.x + (late ? 1.77 * s : (g.phase === 'sail' ? 1 : -1) * (0.87 - 3.91 * a)),
        g.water * 0.513 - 0.52,
        pos.z + (late ? 1.31 + a * 1.627 : s * (1.74 + 0.434 * a)),
      );
      v.scale.x = 0.92 * Math.sin(a * Math.PI);
      v.rotation.y = late ? Math.PI / 2 : s * 0.184;
    });
  }
  return {
    root,
    land,
    moving,
    back,
    update,
    sightline,
    screens,
    rotor,
    chimes,
    cargo,
    ferryboat,
    flying,
    mum,
    flock,
    yard,
    flag,
    plank,
    answer,
  };
}
