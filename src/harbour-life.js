import * as T from 'three';
import { mix } from './math.js';
import { MARKET } from './shore.js';
import { placeBird } from './flock.js';
import { cutter, RISE, NORTH } from './terrain.js';
import {
  sellerSpot,
  sellerWave,
  fishStall,
  gullFlight,
  fishLeap,
  buoyLift,
  featherDrift,
} from './reactions.js';
import {
  group,
  bake,
  ell,
  cyl,
  box,
  prism,
  ring,
  tube,
  shade,
  glow,
  red,
  gold,
  milk,
  ink,
} from './shapes.js';
import {
  captain,
  floats,
  buoy,
  catPose,
  steps,
  toyPose,
  sailPose,
  mayaPose,
  tidePhase,
  seaWeather,
} from './neighbours.js';
import { smooth, tau } from './motion.js';
import { gull } from './cast.js';

const boot = 0x332333,
  teal = 0x276479,
  brick = 0xc04225,
  bread = 0xe99942,
  walnut = 0x743c26,
  cap = 0x213451,
  pea = 0x4c7549,
  skin = 0xffbc8c;
const sides = [-1, 1];
const jade = 0x368883;

// The sleeves, head and knees are separate joints. Nothing is stretched
// to suggest height; adults share the same scale throughout town.
export function villager(parent, role) {
  const driver = role === 'driver',
    kid = role === 'maya' || role === 'child',
    skipper = role === 'captain' || driver,
    fish = role === 'fish',
    signal = role === 'signal';
  const coat = driver
    ? 0x14546a
    : role === 'child'
      ? 0xec941c
      : kid
        ? red
        : skipper
          ? cap
          : signal
            ? 0x285e78
            : fish
              ? jade
              : 0xe98723;
  const root = group(parent),
    torso = group(root),
    body = group(torso),
    head = group(torso, 0, 1.479, 0.026);
  const shoes = [],
    arms = [];
  root.scale.setScalar(kid ? 0.686 : skipper ? 1.046 : 0.957);
  shade(root, 0.833, 0.519);
  cyl(body, coat, 0, 0.941, 0, 0.315, 0.398, 0.782, 10);
  cyl(body, kid ? milk : walnut, 0, 0.624, 0, 0.402, 0.411, 0.052, 10);
  for (let i = 0; i < 3; i++) ell(body, gold, 0.04, 0.79 + i * 0.164, 0.362 - i * 0.021, 0.052, 0.057, 0.058);
  cyl(body, driver ? red : kid ? milk : skipper ? gold : red, 0, 1.33, 0, 0.334, 0.347, 0.129, 11);
  const hair = skipper ? 0xeed4b4 : 0x632f24;
  ell(head, skin, 0, 0.14, 0.044, 0.795, 0.751, 0.733);
  ell(head, hair, 0, 0.204, -0.079, 0.832, 0.783, 0.586);
  ell(head, 0xe7784c, 0, 0.091, 0.406, 0.163, 0.149, 0.143);
  ell(head, 0x672c2e, 0, -0.013, 0.366, 0.113, 0.054, 0.035);
  if (skipper) {
    cyl(head, driver ? 0x165773 : milk, 0, 0.556, 0, 0.515, 0.396, 0.238, 12);
    cyl(head, cap, 0, 0.423, 0, 0.436, 0.416, 0.107);
    ell(head, ink, 0, 0.377, 0.329, 0.84, 0.087, 0.518);
    ell(head, gold, 0, 0.536, 0.461, 0.127, 0.144, 0.048);
    ell(head, hair, 0, -0.135, 0.199, 0.636, 0.321, 0.33);
  } else {
    ell(head, fish || signal || (kid && role === 'child') ? red : gold, 0, 0.461, -0.067, 0.93, 0.613, 0.862);
    cyl(head, fish || signal || role === 'child' ? brick : bread, 0, 0.394, 0, 0.491, 0.496, 0.147);
    ell(head, milk, 0, 0.819, -0.039, 0.213, 0.212, 0.211);
  }
  for (const s of sides) {
    if (kid || signal) ell(head, hair, 0.372 * s, -0.035, -0.146, 0.24, 0.511, 0.256).rotation.z = s * 0.37;
    ell(head, ink, s * 0.159, 0.154, 0.375, 0.072, 0.097, 0.06);
    ell(head, 0xeb794d, s * 0.254, 0.048, 0.311, 0.094, 0.069, 0.059);
    if (skipper) ell(head, hair, s * 0.117, 0.039, 0.41, 0.299, 0.113, 0.116).rotation.z = s * 0.187;
    const leg = group(root, s * 0.167, 0.664, 0);
    cyl(leg, cap, 0, -0.239, 0, 0.155, 0.132, 0.423, 9);
    cyl(leg, kid ? gold : boot, 0, -0.46, 0, 0.157, 0.14, 0.321, 9);
    box(leg, boot, 0, -0.598, 0.087, 0.276, 0.149, 0.405, 0.055);
    shoes.push(bake(leg));
    const arm = group(torso, s * 0.351, 1.228, 0);
    cyl(arm, coat, 0, -0.231, 0, 0.149, 0.128, 0.537, 9);
    cyl(arm, milk, 0, -0.44, 0, 0.138, 0.139, 0.066, 9);
    if (signal) {
      cyl(arm, gold, 0, -0.484, 0, 0.19, 0.157, 0.144, 9);
      ell(arm, 0xffd024, 0, -0.676, 0, 0.367, 0.49, 0.354);
      ell(arm, 0xffdc4f, -s * 0.157, -0.606, 0.053, 0.188, 0.265, 0.238);
    } else ell(arm, skipper ? walnut : skin, 0, -0.565, 0, 0.238, 0.275, 0.252);
    arms.push(bake(arm));
  }
  bake(head);
  bake(body);
  return {
    root,
    arms,
    hold(p, release) {
      root.rotation.y = p.yaw;
      torso.rotation.x = p.bend;
      torso.position.set(0, 0.664 * (p.knee - Math.cos(p.bend)), -0.664 * Math.sin(p.bend));
      body.position.y = p.bob;
      head.position.y = 1.479 + p.bob;
      head.rotation.x = 0.216 + 0.112 * p.reach - 0.252 * release;
      for (const [i, s] of sides.entries()) {
        const foot = shoes[i],
          a = arms[i];
        foot.scale.y = p.knee;
        foot.position.y = 0.664 * p.knee;
        a.position.y = 1.228 + p.bob;
        if (!i || !release) a.rotation.set(p.arm, 0, -0.098 * s);
        else
          a.rotation.set(
            mix(p.arm, -1.88, release),
            0,
            mix(-0.098, 1.44 + 0.19 * Math.sin(6 * p.bob), release),
          );
      }
    },
    update(t, yaw, wave, walk = 0, work = 0) {
      const gait = Math.sin(t * 7.71) * walk;
      root.rotation.y = yaw + 0.054 * Math.sin(t * 1.508);
      const bounce = Math.abs(gait) * 0.064 + 0.016 * Math.sin(t * 2.849);
      body.position.y = bounce;
      head.position.y = 1.479 + bounce;
      head.rotation.set(
        0.144 + 0.125 * work,
        0.294 * Math.sin(1.069 * t),
        0.067 * Math.sin(t * 2.213) - 0.119 * wave,
      );
      for (const [i, s] of sides.entries()) {
        const a = arms[i],
          up = i === 1 ? wave : 0;
        a.rotation.set(
          0.159 - s * 0.44 * gait + 0.05 * Math.cos(t * 2.134) - 1.343 * work - 0.69 * up,
          0,
          s * (0.184 + up * ((signal ? 1.75 : 1.986) + 0.36 * Math.sin(8.156 * t))),
        );
        a.position.y = 1.228 + bounce;
        shoes[i].rotation.x = s * 0.532 * gait;
      }
    },
  };
}

function kitten(parent) {
  const root = group(parent),
    body = group(root),
    head = group(root, 0, 0.453, 0.234),
    tail = group(root, 0, 0.31, -0.282);
  const ginger = 0xe8792c,
    tabby = 0x9b3d19;
  shade(root, 0.448, 0.698);
  ell(body, ginger, 0, 0.291, 0, 0.373, 0.38, 0.737);
  ell(body, milk, 0, 0.294, 0.206, 0.297, 0.326, 0.383);
  for (let j = 0; j < 3; j++) ell(body, tabby, 0, 0.418, -0.183 + 0.104 * j, 0.289, 0.13, 0.057);
  ell(head, ginger, 0, 0.059, 0, 0.474, 0.38, 0.394);
  const paws = [];
  for (const a of sides) {
    prism(
      head,
      ginger,
      [
        [-0.093, 0],
        [0.093, 0],
        [0.071 * a, 0.179],
      ],
      a * 0.134,
      0.175,
      0.026,
      0.097,
      0.012,
    );
    ell(head, milk, a * 0.057, 0.002, 0.172, 0.139, 0.098, 0.072);
    ell(head, ink, a * 0.1, 0.081, 0.167, 0.046, 0.069, 0.04);
    for (const b of sides) {
      const foot = group(root, 0.107 * a, 0.31, 0.173 * b);
      cyl(foot, ginger, 0, -0.136, 0, 0.078, 0.059, 0.241, 7);
      ell(foot, milk, 0, -0.254, 0.017, 0.127, 0.11, 0.157);
      paws.push(bake(foot));
    }
  }
  ell(head, tabby, 0, 0.033, 0.211, 0.052, 0.044, 0.033);
  tube(
    tail,
    ginger,
    [
      [0, 0, 0],
      [0, 0.186, -0.187],
      [0, 0.426, -0.201],
      [0.114, 0.563, -0.18],
    ],
    0.044,
  );
  ell(tail, milk, 0.122, 0.555, -0.184, 0.138, 0.137, 0.109);
  bake(body);
  bake(head);
  bake(tail);
  root.scale.setScalar(0.873);
  return {
    root,
    update(t, pace, speed, rest = false) {
      const wave = Math.sin(pace) * speed;
      tail.rotation.set(rest ? -1.31 : -0.239 + 0.21 * Math.sin(t * 3), 0, 0.41 * Math.sin(t * 4.11));
      head.rotation.set(
        0.137 + 0.133 * Math.sin(t * 1.42),
        0.236 * Math.sin(t * 2.42),
        0.139 * Math.sin(t * 2.716),
      );
      body.position.y = 0.036 * Math.abs(wave) - 0.079 * rest;
      head.position.y = 0.449 + 0.027 * Math.abs(wave) - 0.129 * rest;
      paws.forEach((v, i) => {
        v.rotation.x = rest ? 1.04 : 0.576 * wave * (i === 0 || i === 3 ? -1 : 1);
      });
    },
  };
}
function toy(parent) {
  const boat = group(parent);
  prism(
    boat,
    milk,
    [
      [-0.51, 0.144],
      [0.47, 0.144],
      [0.286, -0.053],
      [-0.293, -0.053],
    ],
    0,
    0,
    0,
    0.289,
    0.023,
  );
  box(boat, jade, 0, 0.061, 0.17, 0.687, 0.048, 0.04);
  cyl(boat, walnut, -0.113, 0.52, 0, 0.025, 0.031, 0.89, 6);
  box(boat, red, -0.105, 0.874, 0, 0.171, 0.098, 0.064);
  return bake(boat);
}
function baskets(p, x, z) {
  const k = group(p, x, 0, z);
  for (let j = 0; j < 2; j++) {
    const crate = group(k, j * 0.973, 0, -j * 0.126);
    crate.rotation.y = j * 0.319 - 0.173;
    for (let i = 0; i < 3; i++)
      box(crate, i % 2 ? walnut : bread, 0, 0.056 + i * 0.143, 0, 0.928, 0.151, 0.8);
    box(crate, boot, 0, 0.42, 0, 0.794, 0.085, 0.671);
    for (const side of sides) box(crate, walnut, side * 0.428, 0.451, 0, 0.074, 0.114, 0.798);
    for (let i = 0; i < 5; i++) {
      const a = group(crate, -0.335 + i * 0.156, 0.517, 0.011);
      a.rotation.z = -0.233;
      ell(a, i % 2 ? 0x729ea2 : milk, 0, 0, 0.096, 0.159, 0.18, 0.587);
      ell(a, ink, 0, 0.047, 0.318, 0.04, 0.051, 0.041);
      prism(
        a,
        teal,
        [
          [-0.09, 0],
          [0.09, 0],
          [0, -0.19],
        ],
        0,
        0.198,
        -0.224,
        0.09,
        0.006,
      );
    }
  }
}
export function nets(k, x, z, yaw = 0) {
  const net = group(k, x, 0, z);
  net.rotation.y = yaw;
  for (const s of sides) {
    cyl(net, walnut, s * 1.324, 0.943, 0, 0.066, 0.081, 1.92, 7);
    cyl(net, milk, s * 1.324, 1.683, 0, 0.085, 0.089, 0.111, 7);
  }
  for (let i = 0; i < 5; i++) {
    const y = 1.571 - i * 0.187;
    tube(
      net,
      0xd39858,
      [
        [-1.32, y, 0],
        [0, y - 0.326, 0.171],
        [1.32, y, 0],
      ],
      0.016,
      6,
    );
  }
  for (let i = -6; i <= 6; i++) {
    const y = 1.298 + i * i * 0.008;
    box(net, 0xb87b4b, i * 0.202, y - 0.405, 0.165 - i * i * 0.004, 0.032, 0.875, 0.033);
    if (i % 2 === 0) ell(net, i % 4 ? red : milk, i * 0.202, y, 0.167 - i * i * 0.004, 0.153, 0.149, 0.145);
  }
}
function pots(k, x, z, n = 4) {
  for (let i = 0; i < n; i++) {
    const u = group(k, x + i * 0.59, -0.016, z + 0.111 * Math.sin(i * 2));
    cyl(u, i % 2 ? teal : brick, 0, 0.194, 0, 0.26, 0.18, 0.372, 8);
    cyl(u, bread, 0, 0.372, 0, 0.283, 0.284, 0.068, 8);
    for (let a = -2; a <= 2; a++) {
      const stalk = group(u, 0, 0.392, 0);
      stalk.rotation.z = 0.401 * a;
      stalk.rotation.y = a * 1.386;
      ell(stalk, pea, 0, 0.213, 0, 0.111, 0.562, 0.147);
      ell(stalk, [milk, red, gold][i % 3], 0, 0.517, 0, 0.14, 0.18, 0.124);
    }
  }
}
function board(k, x, z) {
  const pole = group(k, x, 0.013, z);
  cyl(pole, walnut, 0, 0.783, 0, 0.071, 0.084, 1.67, 8);
  for (const a of sides) {
    const plank = group(pole, 0.188 * a, 1.249 + 0.175 * a, 0);
    plank.scale.x = a;
    prism(
      plank,
      a > 0 ? red : jade,
      [
        [-0.562, -0.137],
        [0.359, -0.137],
        [0.547, 0],
        [0.359, 0.137],
        [-0.562, 0.137],
      ],
      0,
      0,
      0.091,
      0.079,
      0,
    );
    box(plank, milk, 0.027, 0, 0.139, 0.5, 0.047, 0.041);
  }
}
function districtProps(root) {
  const patches = [];
  const make = (x) => {
    const p = group(root, x, 0, 0);
    patches.push(p);
    return p;
  };
  const west = make(-27);
  nets(west, -4.278, -0.438, -0.267);
  pots(west, 4.31, -0.39, 2);
  const court = make(-13.8);
  pots(court, -3.08, -0.477, 2);
  pots(court, 1.568, -0.452, 1);
  const square = make(0);
  baskets(square, 5.37, -3.941);
  pots(square, -4.691, 4.784, 3);
  const fish = make(17);
  baskets(fish, -5.27, -0.274);
  baskets(fish, 3.951, -0.371);
  const ledge = steps.shelf;
  box(fish, bread, ledge.x - 17, ledge.y - 0.04, ledge.z, 0.712, 0.08, 0.548);
  pots(fish, -5.953, 5.54, 3);
  board(fish, -4.137, 5.95);
  const mill = make(17);
  mill.position.set(17, RISE, NORTH);
  // Rows of bundled grain are kept off the optical circuit.
  for (const s of sides)
    for (let i = 0; i < 4; i++) {
      const b = group(mill, 5.525 * s, 0.007, 2.218 + i * 0.692);
      b.rotation.z = (i - 2) * 0.107;
      cyl(b, bread, 0, 0.339, 0, 0.208, 0.318, 0.683, 7);
      cyl(b, walnut, 0, 0.467, 0, 0.236, 0.241, 0.077, 7);
      for (let j = -2; j <= 2; j++)
        cyl(
          b,
          gold,
          0.101 * j,
          0.793,
          -0.074 * Math.abs(j),
          0.116,
          0.053,
          0.54 + 0.149 * Math.cos(j),
          5,
        ).rotation.z = -0.199 * j;
    }
  pots(mill, -4.793, 4.891, 4);
  pots(mill, 2.258, 4.789, 4);
  const bells = make(38);
  bells.position.set(38, RISE, NORTH);
  for (const a of sides) {
    pots(bells, 3.562 * a - 0.854, 4.721, 4);
    for (let i = 0; i < 3; i++) cyl(bells, bread, a * 5.94, 0.256, 1.544 + 0.419 * i, 0.197, 0.193, 0.54, 9);
  }
  const ferry = make(38);
  board(ferry, -2.84, -0.451);
  pots(group(ferry, -5.57, 0.557, 7.64), -0.55, 0, 3);
  nets(ferry, 4.76, 7.414, 0);
  const yard = make(17);
  yard.position.z = 19.55;
  for (let i = 0; i < 6; i++)
    box(yard, i % 2 ? bread : walnut, -1.37, 0.081 + 0.122 * i, 4.836, 2.993, 0.117, 0.448).rotation.y =
      0.093 * Math.cos(i);
  for (let i = 0; i < 4; i++)
    ring(yard, i % 2 ? teal : bread, 2.45, 0.121 + i * 0.115, 4.837, 0.412, 0.067).rotation.x = Math.PI / 2;
  const birds = make(38);
  birds.position.z = 19.55;
  for (let i = 0; i < 42; i++) {
    const a = i * 2.402,
      x = Math.cos(a) * 5.611,
      z = Math.sin(a) * 4.651;
    if (z < -2 && Math.abs(x) < 2.5) continue;
    const stone = ell(birds, i % 3 ? 0xffebb2 : 0xb67358, x, 0.046, z, 0.257, 0.081, 0.163);
    stone.rotation.y = i;
    if (i % 4 === 0 && z < -1.65)
      for (let k = -1; k <= 1; k++)
        cyl(birds, pea, x + 0.085 * k, 0.191, z, 0.012, 0.057, 0.566, 5).rotation.z = -0.39 * k;
  }
  const bath = make(61);
  for (const s of sides)
    for (let n = 0; n < 3; n++)
      cyl(
        bath,
        n === 1 ? walnut : bread,
        -4.74,
        0.244 + 0.174 * n,
        s > 0 ? 6.583 : -0.34,
        0.619,
        0.572,
        0.183,
        12,
      );
  for (const p of patches) bake(p);
  return { court, west, square };
}
function schooner(parent, i) {
  const ship = group(parent),
    hull = group(ship);
  prism(
    hull,
    i % 2 ? teal : brick,
    [
      [-2.51, 0.645],
      [2.6, 0.686],
      [1.714, -0.286],
      [-1.81, -0.281],
    ],
    0,
    0,
    0,
    1.435,
    0.056,
  );
  box(hull, milk, 0, 0.481, 0, 4.611, 0.107, 1.482);
  for (let j = 0; j < 2; j++) {
    const mast = group(hull, j * 1.846 - 1.17, 0.617, 0);
    const h = 3.463 - j * 0.659;
    cyl(mast, walnut, 0, h / 2, 0, 0.046, 0.09, h, 8);
    prism(
      mast,
      i === 2 ? bread : milk,
      [
        [0.064, 0.21],
        [1.667, 0.325],
        [0.089, h - 0.375],
      ],
      0,
      0,
      0,
      0.06,
      0.02,
    );
    prism(
      mast,
      red,
      [
        [0, h],
        [0, h - 0.42],
        [-0.89, h - 0.268],
      ],
      0,
      0,
      0,
      0.044,
      0,
    );
    box(mast, i === 2 ? milk : red, 0.691, 0.563, 0, 1.281, 0.119, 0.122);
  }
  bake(hull);
  return ship;
}
// A second shore behind the piers gives low-angle shots real depth.
function farShore(parent) {
  const far = group(parent);
  for (let j = 0; j < 17; j++) {
    const x = -47 + 8.54 * j,
      z = (x > 4 && x < 51 ? -48 : -28) - 7.051 * Math.cos(j * 0.713);
    const islet = group(far, x, -0.4, z);
    const h = 1.168 + 1.481 * (1 + Math.cos(j * 2.52));
    cyl(islet, j % 3 ? 0x3f536b : 0x555574, 0, 0, 0, 3.911, 6.17, h, 7);
    cyl(islet, 0x44615d, 0, h * 0.452, 0, 3.688, 4.212, 0.653, 8);
    for (let i = -2; i <= 2; i++) {
      const tree = group(islet, i * 1.334, h * 0.5, Math.abs(i) * 0.67);
      const hh = 2.284 + 1.37 * Math.cos(j + i);
      cyl(tree, i % 2 ? 0x244960 : 0x375661, 0, hh * 0.51, 0, 0.031, 0.74, hh, 6);
    }
    if (j % 3 !== 0) {
      const steeple = group(islet, 0, h * 0.49, 1.121);
      const H = 2.986 + Math.sin(j) * 1.138;
      box(steeple, j % 2 ? 0xbc7949 : 0xeead70, 0, H * 0.5, 0, 2.184, H, 1.717);
      cyl(steeple, 0x51364a, 0, H + 0.95, 0, 0.041, 1.93, 2.022, 4).rotation.y = 0.785;
      for (const s of sides)
        for (let k = 0; k < 2; k++)
          box(steeple, 0xffcb71, s * 0.497, 0.757 + k * 0.811, 0.87, 0.29, 0.514, 0.082);
    }
  }
  bake(far);
  return far;
}
function bunting(parent, x, z, w, y) {
  const p = group(parent, x, 0, z),
    line = group(p);
  for (const s of sides) cyl(line, walnut, w * 0.5 * s, y * 0.46, 0, 0.048, 0.095, y * 1.125, 7);
  tube(
    line,
    boot,
    [
      [-w * 0.5, y, 0],
      [0, y - 0.61, 0],
      [w * 0.5, y, 0],
    ],
    0.023,
  );
  bake(line);
  const stream = group(p);
  for (let i = 0; i < 14; i++) {
    const k = (i + 0.47) / 14;
    prism(
      stream,
      [gold, red, milk, teal][i % 4],
      [
        [-0.17, 0],
        [0.17, 0],
        [0.064, -0.453],
      ],
      (k - 0.5) * w,
      -2.44 * k * (1 - k),
      0,
      0.031,
      0,
    );
  }
  stream.position.y = y;
  return bake(stream);
}
function ribbon(parent) {
  const k = group(parent);
  for (let i = 0; i < 5; i++) {
    const a = group(k);
    a.rotation.z = (i - 2) * 0.586;
    box(a, i % 2 ? milk : gold, 0, 0.357, 0, 0.046, 0.228, 0.043);
  }
  return bake(k);
}

function shoal(parent) {
  const leap = group(parent);
  const fish = group(leap);
  ell(fish, 0xffefa0, 0, 0.018, 0, 0.63, 0.29, 0.26);
  ell(fish, 0xec7952, 0.033, -0.051, 0, 0.537, 0.227, 0.263);
  for (const sign of sides) {
    ell(fish, ink, 0.188, 0.011, 0.111 * sign, 0.072, 0.081, 0.053);
    ell(fish, 0xf38038, -0.337, 0.076 * sign, 0, 0.286, 0.132, 0.11).rotation.z = -sign * 0.654;
  }
  bake(fish);
  const spray = group(leap);
  const drops = [0, 1, 2].map(() => ell(spray, milk, 0, 0, 0, 1, 1, 1));
  const wave = ring(spray, 0xc3faef, 0, 0, 0, 1, 0.046);
  wave.rotation.x = Math.PI / 2;
  wave.castShadow = false;
  wave.material = wave.material.clone();
  wave.material.transparent = true;
  wave.material.depthWrite = false;
  return (g) => {
    const p = fishLeap(g);
    leap.visible = !!p;
    if (!p) return;
    fish.visible = p.air;
    fish.position.set(p.x, p.y, p.z);
    fish.rotation.z = p.tilt;
    spray.position.set(p.splashX, p.surface, p.z);
    wave.visible = p.ripple < 1;
    wave.material.opacity = 1 - smooth(p.ripple);
    wave.scale.setScalar(0.15 + 0.77 * p.ripple);
    p.drops.forEach(({ x, y, r }, i) => {
      const drop = drops[i];
      drop.visible = r > 0;
      drop.position.set(x, y, 0.118);
      drop.scale.set(2 * r, 2.8 * r, 2 * r);
    });
  };
}

export function harbourLife(scene) {
  const props = group(scene),
    moving = group(scene),
    distance = group(scene);
  const { court, west, square } = districtProps(props);
  farShore(distance);
  const child = villager(moving, 'maya'),
    dad = villager(moving, 'captain'),
    seller = villager(moving, 'fish'),
    porter = villager(moving, 'porter');
  const cat = kitten(moving),
    paper = toy(moving);
  const fabric = group(moving);
  prism(
    fabric,
    red,
    [
      [0, 0],
      [0.654, 0],
      [0, 0.766],
    ],
    0,
    0,
    0,
    0.045,
    0.009,
  );
  prism(
    fabric,
    milk,
    [
      [0, 0.127],
      [0.571, 0.08],
      [0.467, 0.215],
      [0, 0.26],
    ],
    0,
    0,
    0.036,
    0.012,
    0,
  );
  bake(fabric);
  // Depth-test cloth against the dog after his hidden-pixel hatch, avoiding
  // a flash of gold over the stripe when he lowers his muzzle.
  fabric.renderOrder = 6;
  const thread = cyl(moving, 0xffe6bc, 0, 0, 0, 0.012, 0.012, 1, 5);
  const line = new T.Vector3(),
    up = new T.Vector3(0, 1, 0);
  const pennant = group(dad.arms[1], 0, -0.55, 0);
  cyl(pennant, walnut, 0, -0.22, 0, 0.022, 0.023, 1.04, 6);
  box(pennant, red, -0.231, -0.566, 0, 0.471, 0.314, 0.043);
  box(pennant, milk, -0.231, -0.578, 0.026, 0.478, 0.078, 0.016);
  bake(pennant);
  const take = gull(moving);
  const lid = group(moving);
  box(lid, teal, 0, 0, 0, 2.073, 0.091, 0.851);
  for (const s of [-1, 0, 1]) box(lid, milk, s * 0.612, 0.049, 0, 0.081, 0.013, 0.68);
  bake(lid);
  const boots = group(moving);
  for (const s of sides) {
    cyl(boots, gold, s * 0.14, 0.213, 0, 0.116, 0.094, 0.405, 9);
    box(boots, gold, s * 0.14, 0.098, 0.08, 0.23, 0.186, 0.344, 0.045);
    cyl(boots, ink, s * 0.14, 0.413, 0, 0.089, 0.092, 0.012, 8);
    box(boots, boot, s * 0.14, 0.024, 0.08, 0.236, 0.043, 0.363);
  }
  bake(boots);
  const tether = cyl(moving, 0xde984c, 0, 0, 0, 0.026, 0.026, 1, 6);
  const wet = group(moving, steps.ground.x, 0.002, steps.ground.z);
  for (const s of sides) ell(wet, 0x765844, s * 0.14, 0, 0.08, 0.227, 0.014, 0.36);
  bake(wet);
  const basin = group(moving);
  cyl(basin, teal, 0, 0.094, 0, 0.353, 0.27, 0.198, 12);
  cyl(basin, 0x71a1ad, 0, 0.199, 0, 0.308, 0.32, 0.018, 12);
  ring(basin, milk, 0, 0.198, 0, 0.344, 0.024).rotation.x = 1.57;
  bake(basin);
  const boats = [0, 1, 2].map((i) => schooner(distance, i));
  const laundry = [
    bunting(moving, 16.91, -19.871, 6.663, 2.913),
    bunting(moving, 37.97, -19.886, 11.771, 4.622),
    bunting(moving, -13.212, -3.884, 9.23, 4.173),
  ];
  for (const flags of laundry.slice(0, 2)) flags.parent.position.y = RISE;
  const signals = [child, cat].map(() => ribbon(moving));
  const buoys = floats.map((_, i) => {
    const { x, z } = buoy(i);
    const p = group(moving, x, 0, z);
    cyl(p, red, 0, 0, 0, 0.196, 0.301, 0.348, 8);
    cyl(p, milk, 0, 0.215, 0, 0.147, 0.207, 0.142, 8);
    cyl(p, teal, 0, 0.359, 0, 0.087, 0.139, 0.174, 8);
    bake(p);
    return { root: p, lamp: glow(p, 0, 0.484, 0.133, 1.759) };
  });
  const feather = group(moving);
  ell(feather, milk, 0.08, 0, 0, 0.432, 0.17, 0.086);
  ell(feather, 0x7087aa, 0.231, 0.018, 0, 0.168, 0.121, 0.084);
  box(feather, 0xecbb81, -0.024, -0.024, 0.039, 0.468, 0.028, 0.024);
  bake(feather);
  const fish = shoal(moving);
  const postGull = gull(moving);
  const lateBirds = [0, 1, 2].map(() => gull(moving));
  const parade = [toy(moving)];
  const breadbox = group(moving);
  box(breadbox, walnut, 0, 0.119, 0, 0.717, 0.247, 0.611);
  for (let i = -1; i <= 1; i++) ell(breadbox, bread, 0.195 * i, 0.285, 0, 0.159, 0.133, 0.617);
  bake(breadbox);
  const glints = [];
  for (const a of [-27, -13.8, 0, 17, 38, 61]) {
    const sh = group(moving, a, 0, 0);
    for (let j = 0; j < 23; j++) {
      const z = (j % 2 ? 1 : -1) * (6.43 + 4.19 * Math.sin(j * 1.354) ** 2);
      box(
        sh,
        j % 3 ? 0xa9d7c9 : milk,
        -7 + j * 0.677,
        0,
        z + (a > 10 ? 2.55 : 0),
        0.187 + 0.762 * Math.cos(j) ** 2,
        0.014,
        0.042,
      ).rotation.y = 0.177 * Math.sin(j);
    }
    glints.push(bake(sh));
  }
  function update(g, t, x, z, w, title, offset = 0, mouth) {
    props.position.x = offset - MARKET;
    court.position.x = -13.8 + MARKET;
    west.position.x = -27 + MARKET;
    square.position.x = MARKET;
    const f = g.folk,
      d = g.dog;
    const rain = seaWeather(g);
    const close = (u, v, r = 4) => Math.abs(x - u) < w * 0.5 + r && Math.abs(z - v) < 22;
    const final = g.phase === 'win',
      leaving = g.phase === 'voyage',
      wide = leaving && g.age > 3.06;
    props.visible = !final;
    court.visible = !wide;
    west.visible = !wide;
    moving.visible = !title;
    distance.visible = !final;
    const plume = featherDrift(g);
    feather.visible = !!plume;
    if (plume) {
      feather.position.set(plume.x, plume.y, plume.z);
      feather.rotation.z = plume.tilt;
      feather.scale.setScalar(plume.size);
    }
    fish(g);
    postGull.root.visible = !offset && close(-12.16, 4.92, 3) && !wide && !final;
    if (postGull.root.visible) {
      const a = gullFlight(g);
      postGull.root.position.set(a.x, a.y, a.z);
      postGull.root.rotation.y = a.yaw + 0.15 * Math.cos(2.1 * t);
      postGull.flap(g.time * 1.37, a.flap);
    }
    const local = !!offset && !wide;
    const count = g.port.finished.filter(Boolean).length;
    boots.visible = basin.visible = local;
    boots.position.copy(count < 2 ? steps.ground : steps.shelf);
    const afloat = count === 4;
    basin.position.set(
      11.04 + (afloat ? 0.46 * Math.sin(t) : 0),
      afloat ? -0.527 + 0.513 * g.water + 0.038 * Math.sin(t * 3.21) : -0.021,
      afloat ? 7.46 : 4.84,
    );
    basin.rotation.z = afloat ? 0.17 * Math.cos(t * 2.7) : 0;
    wet.visible = local && count >= 2;
    tether.visible = local && afloat;
    if (tether.visible) {
      line.set(10.83, 0.08, 5.55);
      tether.position.lerpVectors(line, basin.position, 0.5);
      line.sub(basin.position);
      tether.scale.y = line.length();
      tether.quaternion.setFromUnitVectors(up, line.normalize());
    }
    const t0 = g.time - f.mark;
    child.root.visible = local;
    const childAt = mayaPose(g);
    const wave = f.letter === 5 ? smooth((t0 - 1.28) / 0.66) : 0;
    child.root.position.set(childAt.x, 0, childAt.z);
    child.update(t, childAt.yaw, wave, childAt.walk, 1);
    child.hold(childAt, wave);
    dad.root.visible = local;
    dad.root.position.set(captain.x, 0, captain.z);
    const salute = f.letter === 5 ? smooth((t0 - 0.71) / 0.82) : 0;
    dad.update(t, -0.826, salute, 0, 1 - salute);
    pennant.visible = salute > 0.2;
    const pose = toyPose(g, childAt),
      sail = sailPose(g, mouth, pose);
    paper.visible = fabric.visible = local && !(g.phase === 'sail' && f.letter === 5);
    paper.position.set(pose.x, pose.y, pose.z);
    paper.rotation.set(0, pose.yaw, pose.roll, 'YXZ');
    paper.scale.setScalar(0.85);
    fabric.position.set(sail.x, sail.y, sail.z);
    fabric.rotation.set(sail.tilt, sail.yaw, sail.angle, 'YXZ');
    fabric.scale.setScalar(sail.k);
    thread.visible = local && pose.launch > 0.09;
    if (thread.visible) {
      line.copy(childAt.grip);
      thread.position.lerpVectors(line, paper.position, 0.5);
      line.sub(paper.position);
      thread.scale.y = line.length();
      thread.quaternion.setFromUnitVectors(up, line.normalize());
    }
    const { swipe, cover, visitor } = fishStall(g);
    lid.visible = local && cover > 0.001;
    lid.position.set(12.21, 0.677 + 0.29 * (1 - cover), -0.328 - 0.405 * (1 - cover));
    lid.rotation.x = -1.42 * (1 - cover);
    take.root.visible = local && visitor != null;
    if (take.root.visible) {
      take.root.position.set(visitor.x, visitor.y, visitor.z);
      take.root.rotation.y = visitor.yaw;
      take.flap(t, visitor.flap);
    }
    buoys.forEach(({ root, lamp }, i) => {
      root.visible = local;
      lamp.visible = false;
      root.position.y =
        -0.468 + 0.513 * g.water + buoyLift(g, i) + 0.064 * Math.sin(tidePhase(g) * tau - 1.66 + i * 0.027);
    });
    const morning = ['call', 'herd', 'return', 'walk'].includes(g.phase);
    seller.root.visible = local && close(15, 0, 8) && !wide;
    seller.root.position.set(sellerSpot.x, 0, sellerSpot.z);
    const hello = Math.max(sellerWave(g), Math.sin(Math.PI * smooth(swipe / 1.34)));
    seller.update(
      t,
      0.711 + hello * (Math.tanh(d.x - sellerSpot.x) - 0.711),
      Math.max(hello, 0.44 * nearby(d, sellerSpot, 4)),
      0,
      (1 - hello) * (0.58 + 0.413 * Math.sin(t * 2.103)),
    );
    porter.root.visible = !offset && close(-12, 0, 5) && morning;
    const cycle = t * 0.541;
    const s = Math.sin(cycle);
    const speed = smooth(Math.abs(Math.cos(cycle)) / 0.42);
    porter.root.position.set(-12.702 + 2.269 * s, 0, 0.417);
    porter.update(t, 1.431 * Math.tanh(5.1 * Math.cos(cycle)), 0, speed, 1.11);
    breadbox.visible = porter.root.visible;
    breadbox.position.set(
      porter.root.position.x + 0.51 * Math.sin(porter.root.rotation.y),
      0.882 + 0.03 * Math.abs(Math.sin(t * 7.71)),
      0.417 + 0.51 * Math.cos(porter.root.rotation.y),
    );
    breadbox.rotation.y = porter.root.rotation.y;
    const kit = catPose(g, t);
    const arriving = g.phase === 'reply' && f.cat === 4;
    cat.root.visible = final
      ? f.cat === 4
      : arriving ||
        g.phase === 'homeward' ||
        ((morning || g.phase === 'port' || g.phase === 'bath') && close(f.cat ? kit.x : 5 + offset, 0));
    if (final) cat.root.position.set(-29.358, 1.155, -3.296);
    else cat.root.position.set(kit.x, kit.y, kit.z);
    cat.root.rotation.y = final ? 0.783 : kit.yaw;
    cat.update(
      t,
      kit.pace,
      kit.speed,
      final || (f.cat === 4 && !arriving) || (!f.cat && g.phase !== 'homeward'),
    );
    signals[0].visible = g.phase === 'port' && !f.letter && local;
    signals[1].visible = g.phase === 'homeward' && !f.cat;
    for (const [i, target] of [child, cat].entries()) {
      signals[i].position.copy(target.root.position);
      signals[i].position.y = (i ? 0.764 : 1.602) + 0.075 * Math.sin(5.478 * t);
      signals[i].rotation.y = 0.067 * Math.sin(t);
    }
    laundry.forEach((v, i) => {
      v.parent.visible = !final && !wide && (i === 2 ? !offset : !!offset);
      v.rotation.x = 0.232 + (0.19 + rain * 0.287) * Math.sin(3.2 * t + i);
      v.rotation.z = 0.023 * Math.sin(1.724 * t + i);
    });
    boats.forEach((b, i) => {
      b.position.set(
        0,
        -0.515 + 0.513 * g.water + 0.087 * Math.sin(2.44 * t + i),
        [-13.73, -6.61, -6.387][i],
      );
      // Keep the taller boats off the lighthouse island and its causeway.
      if (i === 0) b.position.x = -46 + ((t * 0.728 + 24) % 33);

      if (i === 2) b.position.x = 45 + ((t * 0.68 + 5) % 31);
      b.rotation.set(
        0.053 * Math.sin(t + i),
        0.064 + 0.133 * Math.cos(t * 0.26 + i),
        (0.073 + rain * 0.056) * Math.sin(t * 1.775 + i),
      );
      if (i === 1) {
        const boat = cutter(t);
        b.position.x = boat.x;
        b.position.z = boat.z;
        b.rotation.y = boat.yaw;
      }
      b.scale.setScalar(i === 1 ? 0.554 : 0.824);
    });
    glints.forEach((v, i) => {
      v.visible = !final;
      v.position.y = -0.478 + 0.513 * g.water + 0.02 * Math.cos(t * 2 + i);
      v.position.x =
        (i < 3 ? offset : offset - MARKET) + [-27, -13.8, 0, 17, 38, 61][i] + 0.584 * Math.sin(t * 0.864 + i);
      v.scale.x = 1 + 0.088 * Math.sin(i + t * 2);
    });
    lateBirds.forEach((b, i) => {
      b.root.visible = leaving || g.phase === 'lookout' || g.phase === 'back' || g.phase === 'homeward';
      placeBird(b, t, i + 4);
    });
    parade.forEach((v, i) => {
      v.visible = leaving && f.letter === 5;
      v.position.set(
        -22.314 + i * 1.419 + g.age * 2.245,
        0.113 + 0.102 * Math.cos(3.28 * t + i),
        -4.379 + 1.048 * Math.sin(i * 1.527),
      );
      v.rotation.z = 0.23 * Math.sin(t * 2.583 + i);
      if (v.visible) {
        fabric.visible = true;
        fabric.position.copy(v.position);
        fabric.position.y += 0.14;
        fabric.rotation.set(0, 0, v.rotation.z);
        fabric.scale.setScalar(0.741);
      }
      v.scale.setScalar(0.741);
    });
  }
  return {
    props,
    moving,
    distance,
    update,
    boats,
    models: [child, dad, seller, porter, cat],
    paper,
    breadbox,
  };
}
function nearby(d, p, r) {
  return 1 - smooth(Math.hypot(d.x - p.x, d.z - p.z) / r);
}
