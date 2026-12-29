import { workshop } from './workshop.js';
import { gust } from './launch.js';
import { buildSlip } from './slip-model.js';
import { group, box, cyl, bake, milk, ink, ell, prism, red, gold, tube } from './shapes.js';
import { shoreline } from './bank.js';
import { clearance } from './shore.js';
import { roads, elevation, shoreDistance, yardFloor, channel } from './living-shore.js';
import { smooth } from './motion.js';
function land(p) {
  const ground = group(p);
  shoreline(ground, -1, 4.43, 0.282, 0.264, 107, 110, (x, z, i, j) => {
    const n = 0.098 * Math.sin(2.2 * x - 0.5 * z) + 0.045 * Math.sin(z * 4.8 - x);
    const path = clearance(roads, x, z);
    const bluff = Math.hypot((x - 8.26) * 0.88, (z - 12.14) * 1.01) - 5.13;
    const workshop = Math.max(1 - x, x - 12, 6.51 - z, z - 14.14);
    const ridge = Math.max(8 - x, x - 16.77, 8.35 - z, z - 14.9);
    const margin = Math.min(
      shoreDistance(x, z) - 0.63,
      bluff,
      workshop,
      ridge,
      Math.max(6 - x, x - 11.92, 4.84 - z, z - 9),
    );
    const edge = Math.max(margin + n, 4.48 + 1.94 * smooth((x - 10.77) / 1.83) - z);
    const y = elevation(x, z);
    const rim = smooth((path + 0.065) / 0.47);
    const fade = 1 - smooth((z - 6.49) / 1.07);
    const floor = yardFloor(x, z);
    const apron = smooth((0.26 - floor) / 0.23);
    const sand = x > 12.85 && z > 10.23 && floor > 0.34;
    const tint =
      floor < 0.33
        ? 0xb98251
        : sand && edge > -0.79
          ? 0x996c58
          : sand
            ? 0xd69c67
            : path < -0.49
              ? 0xd89a5c
              : path < -0.21
                ? 0xc68a50
                : 0x86964c;
    return [
      edge,
      y -
        0.014 -
        (sand ? 0.174 * smooth((edge + 0.56) / 0.56) : 0) +
        0.07 * rim * (1 - apron) -
        fade * 0.086 -
        0.133 * apron,
      tint,
      0.99 + 0.051 * Math.sin(i * 12 + j),
    ];
  });
  bake(ground);
}
const timber = 0x613632,
  pine = 0xad6039,
  rock = 0x726374,
  hemp = 0xd4a263,
  sides = [-1, 1];
function hut(root, foreground, x, z, w, h, d, yaw, paint, roof) {
  const shed = group(root, x, elevation(x, z), z);
  shed.rotation.y = yaw;
  const e = d * 0.5;
  box(shed, 0x563338, 0, h * 0.5 - 0.377, 0, w, h + 0.75, d);
  for (let i = 0; i < 9; i++) {
    const y = ((i + 0.52) * h) / 9;
    box(shed, i % 3 ? paint : pine, 0, y, 0, w + 0.041, h / 9 - 0.008, d + 0.045);
  }
  for (const s of sides) {
    box(shed, timber, s * w * 0.476, h / 2, 0, 0.097, h + 0.22, d + 0.155);
    const p = group(shed, s * (w + 0.63) * 0.25, h + w * 0.155, 0);
    p.rotation.z = -s * 0.536;
    box(p, timber, 0, -0.093, 0, (w + 0.67) * 0.59, 0.138, d + 0.672);
    for (let j = 0; j < 6; j++) {
      const a = ((j - 2.5) * (d + 0.694)) / 6;
      box(p, j % 3 ? roof : 0x295759, 0, 0.054, a, (w + 0.67) * 0.59, 0.162, (d + 0.7) / 6 - 0.01);
    }
    box(p, hemp, 0, -0.063, e + 0.339, (w + 0.68) * 0.59, 0.087, 0.07);
    const door = s * 0.22 * w;
    if (s < 0) {
      box(shed, timber, door, h * 0.36, e + 0.05, 0.948, h * 0.74, 0.093);
      for (let i = 0; i < 5; i++)
        box(
          shed,
          i % 2 ? 0x1d5158 : 0x267075,
          door + (i - 2) * 0.154,
          h * 0.338,
          e + 0.12,
          0.152,
          h * 0.657,
          0.08,
        );
      box(shed, pine, door, h * 0.312, e + 0.185, 0.081, h * 0.58, 0.045).rotation.z = 0.423;
      ell(shed, gold, door - 0.27, h * 0.32, e + 0.201, 0.092, 0.093, 0.074);
      box(shed, timber, door, 0.021, e + 0.213, 0.913, 0.163, 0.515);
    } else {
      box(shed, timber, door, h * 0.53, e + 0.063, w * 0.374, 0.953, 0.082);
      box(shed, 0xffbc58, door, h * 0.53, e + 0.113, w * 0.312, 0.742, 0.027);
      for (const a of [-1, 0, 1])
        box(shed, hemp, door + a * w * 0.141, h * 0.53, e + 0.131, 0.048, 0.783, 0.037);
      box(shed, hemp, door, h * 0.53, e + 0.144, w * 0.31, 0.051, 0.035);
      box(shed, pine, door, h * 0.53 - 0.417, e + 0.137, w * 0.407, 0.079, 0.256);
    }
  }
  prism(
    shed,
    paint,
    [
      [-w * 0.49, 0],
      [w * 0.49, 0],
      [0, w * 0.294],
    ],
    0,
    h - 0.065,
    0,
    d,
    0.0,
  );
  box(shed, timber, 0, h + w * 0.302, 0, 0.209, 0.132, d + 0.761);
  if (w > 2.65) {
    box(shed, timber, -w * 0.269, h + 0.285, -0.494, 0.327, 1.446, 0.339);
    box(shed, 0x914233, -w * 0.269, h + 0.98, -0.494, 0.434, 0.166, 0.437);
  }
  foreground(shed);
}
function wicket(root, foreground) {
  for (const s of sides) {
    const x = 8.28 + s * 1.87,
      z = 14.07 - s * 0.78,
      p = group(root, x, elevation(x, z), z);
    p.rotation.y = 0.394;
    box(p, timber, 0, 0.935, 0, 0.206, 2.403, 0.213);
    box(p, pine, 0, 2.08, 0, 0.276, 0.134, 0.278);
    for (let i = 0; i < 3; i++) box(p, hemp, 0, 1.69 + i * 0.062, 0, 0.217, 0.048, 0.217);
    const gate = group(p);
    gate.rotation.y = s * 0.386;
    for (let i = 0; i < 5; i++) {
      const dz = 0.171 + i * 0.182;
      box(gate, i % 2 ? 0x277875 : 0x226665, 0, 0.692, -dz, 0.109, 1.134 + 0.086 * Math.cos(i * 1.57), 0.168);
    }
    for (const a of sides) box(gate, pine, -s * 0.075, 0.718 + a * 0.392, -0.5, 0.075, 0.098, 0.985);
    box(gate, pine, -s * 0.074, 0.718, -0.53, 0.081, 0.099, 1.121).rotation.x = 0.776;
    if (s < 0) {
      box(p, timber, 0.268, 1.987, 0, 0.563, 0.078, 0.109);
      cyl(p, ink, 0.421, 1.857, 0, 0.031, 0.023, 0.276);
      box(p, 0xffce68, 0.421, 1.59, 0, 0.243, 0.37, 0.242);
      cyl(p, ink, 0.422, 1.817, 0, 0.102, 0.236, 0.119, 6);
      cyl(p, ink, 0.422, 1.38, 0, 0.162, 0.178, 0.081, 6);
    }
    foreground(p);
  }
}
function village(root, foreground, moving) {
  hut(root, foreground, 8.8, 6.36, 3.239, 2.392, 2.19, -0.08, 0xb64c2e, 0x174854);
  hut(root, foreground, 2.48, 7.99, 2.61, 2.18, 1.83, 0.24, 0x267570, 0x20444a);
  hut(root, foreground, 12.24, 11.67, 1.964, 1.187, 1.43, 2.91, 0x963c2b, 0x244651);
  wicket(root, foreground);
  const join = group(root);
  for (let i = 0; i < 2; i++) {
    const p = group(join, 11.046 + i * 0.431, 0, 6.387 + 0.157 * i);
    p.position.y = elevation(p.position.x, p.position.z);
    cyl(p, timber, 0, 0.23, 0, 0.292, 0.302, 0.77, 9);
    cyl(p, 0x9c5030, 0, 0.47, 0, 0.301, 0.317, 0.243, 9);
    cyl(p, ink, 0, 0.299, 0, 0.314, 0.332, 0.094, 9);
    cyl(p, hemp, 0, 0.625, 0, 0.311, 0.329, 0.119, 9);
  }
  for (const s of sides) {
    const x = 8.81 + s * 2.821,
      z = 6.9;
    for (let j = 0; j < 3; j++) {
      const v = box(join, pine, x, elevation(x, z) + 0.097 + 0.138 * j, z, 0.284, 0.133, 1.423);
      v.rotation.y = 0.12 * s;
    }
  }
  for (const [x, z, r] of [
    [3.91, 7.14, 0.47],
    [4.735, 7.2, 0.29],
    [1.726, 9.45, 0.57],
    [10.938, 7.05, 0.338],
    [7.336, 16.18, 0.478],
  ]) {
    const y = elevation(x, z);
    cyl(join, timber, x, y + 0.31, z, 0.084 * r, 0.112 * r, 1.33 * r, 7);
    for (let i = 0; i < 3; i++)
      cyl(
        join,
        [0x153d3f, 0x205445, 0x307052][i],
        x,
        y + r * (1.106 + i * 0.666),
        z,
        0,
        (0.797 - i * 0.145) * r,
        r * 1.742,
        7,
      );
  }
  bake(join);
  const pennants = group(moving, 6.41, elevation(6.41, 14.85) + 2.16, 14.85);
  for (let i = 0; i < 6; i++)
    box(
      pennants,
      i === 1 ? milk : 0xde5624,
      -0.08 - i * 0.149,
      -0.161,
      0.029 * Math.sin(i),
      0.155,
      0.29 - i * 0.025,
      0.045,
    );
  bake(pennants);
  return (t) => {
    pennants.rotation.set(gust(t) * 0.235, 0.41 * gust(t, 0.4), -0.094 + gust(t, 0.92) * 0.172);
  };
}
function stones(root) {
  const p = group(root);
  // Drystone spine between the lanes and a stair cut into the slope.
  for (let i = 0; i < 6; i++) {
    const z = 8.48 + 0.419 * i;
    for (let j = 0; j < 3; j++) {
      const h = 0.145 + j * 0.174 + 0.021 * i;
      box(
        p,
        j === 2 ? 0xc19469 : i % 2 ? 0x79616b : rock,
        16.86 - 0.074 * j,
        h - 0.159,
        z,
        0.604,
        0.338,
        0.409,
        0.046,
      );
    }
  }
  for (let i = 0; i < 13; i++) {
    const x = 9.866 + 0.376 * i,
      z = 16.763 - 0.213 * i;
    const h = elevation(x, z);
    const f = group(p, x, h - 0.115, z);
    f.rotation.y = 0.507;
    box(f, i % 2 ? 0xb59279 : 0xc39c7c, 0, -0.039, 0, 0.441, 0.31, 1.84);
    box(f, 0x9b775e, 0.197, -0.074, 0, 0.074, 0.164, 1.854);
    if (i % 3 === 0 && i >= 3 && i <= 9) box(f, timber, 0, 0.133, -1.036, 0.136, 0.882, 0.154);
    if (i >= 3 && i < 9)
      box(
        f,
        hemp,
        0.197,
        0.519 + 0.5 * (elevation(x + 0.376, z - 0.213) - h),
        -1.036,
        0.547,
        0.093,
        0.094,
      ).rotation.z = Math.atan2(elevation(x + 0.376, z - 0.213) - h, 0.433);
  }
  for (let i = 0; i < 8; i++) {
    const z = 10.93 + i * 0.39,
      x = 13.247 + 0.048 * Math.sin(z * 1.35);
    for (let j = 0; j < 3; j++)
      box(p, (i + j) % 3 ? rock : 0x917479, x - 0.106 * j, 0.166 * j + 0.068, z, 0.399, 0.241, 0.414);
  }
  for (const [x, z, n] of [
    [6.05, 16.32, 6],
    [9.3, 17.74, 4],
    [12.38, 17.583, 4],
    [19.71, 12.14, 3],
    [15.979, 9.43, 2],
    [13.17, 12.29, 3],
    [3.91, 14.16, 5],
    [2.21, 13.858, 4],
    [19.58, 22.128, 4],
    [21.612, 25.946, 6],
    [24.218, 21.504, 4],
    [24.69, 25.393, 2],
    [27.44, 23.74, 3],
    [28.791, 20.06, 2],
    [15.847, 17.441, 3],
    [16.727, 7.546, 2],
  ]) {
    for (let i = 0; i < n; i++) {
      const a = i * 2.399,
        r = 0.16 + 0.134 * (i % 3);
      const u = x + Math.sin(a) * 0.219 * i,
        v = z + Math.cos(a) * 0.156 * i;
      if (clearance(roads, u, v) < -0.07 || yardFloor(u, v) < 0.19) continue;
      const y = elevation(u, v);
      cyl(p, i % 2 ? rock : 0x5c5369, u, y - 0.097, v, r * 0.67, r * 1.281, r * 1.671 + 0.23, 6).rotation.y =
        a;
      if (i % 2 === 1) {
        for (let j = -1; j < 2; j++)
          box(p, 0x778236, u + 0.08 * j, y + 0.067, v + 0.25, 0.065, 0.593, 0.081).rotation.z = j * 0.41;
      }
    }
  }
  for (let i = 0; i < 349; i++) {
    const a = i * 2.399,
      x = 1.6 + 24.57 * ((i * 0.7337) % 1),
      z = 7.8 + 20.75 * ((i * 0.6619) % 1);
    const gap = clearance(roads, x, z);
    if (gap > 0.388 || gap < -0.93 || yardFloor(x, z) < 0.116) continue;
    const r = 0.079 + 0.047 * Math.sin(a),
      y = elevation(x, z);
    if (gap > 0.034 && x < 12) {
      for (let j = -1; j <= 1; j++)
        box(p, 0x7d842c, x + j * 0.085, y + 0.085, z, 0.064, 0.441, 0.064).rotation.z = -j * 0.597;
    } else {
      cyl(p, i % 3 ? 0x9c725e : 0xf7cb84, x, y + 0.004, z, r, 1.08 * r, 0.054, 6).rotation.y = a;
    }
  }
  bake(p);
}
function channelWork(root) {
  const [a, b] = channel,
    p = group(root, (a[0] + b[0]) / 2, 0, (a[1] + b[1]) / 2);
  p.rotation.y = Math.atan2(a[1] - b[1], b[0] - a[0]);
  for (const s of sides) {
    box(p, timber, 0, -0.294, s * 1.351, 0.63 + 5.366, 0.285, 0.215);
    for (let j = 0; j < 4; j++) {
      const x = -2.79 + j * 1.86,
        z = s * 1.624;
      cyl(p, timber, x, -0.179, z, 0.092, 0.133, 1.979, 7);
      cyl(p, j === 0 || j === 3 ? red : hemp, x, 0.652, z, 0.105, 0.114, 0.286, 8);
      cyl(p, milk, x, 0.672, z, 0.108, 0.11, 0.103, 8);
      if (j < 3)
        tube(
          p,
          hemp,
          [
            [x, 0.532, z],
            [x + 0.93, 0.391, z],
            [x + 1.86, 0.532, z],
          ],
          0.031,
          6,
        );
    }
  }
  for (let i = 0; i < 17; i++) {
    const x = (i - 8) * 0.354;
    box(p, i % 4 ? 0xb67342 : pine, x, -0.108, 0, 0.345, 0.216, 3.54);
    for (const s of sides) cyl(p, ink, x, 0.004, s * 1.406, 0.026, 0.026, 0.014, 5);
  }
  bake(p);
  const floor = group(root, 10, 0, 26);
  for (let i = 0; i < 28; i++) {
    const x = (i - 13.5) * 0.466 + 0.28;
    box(floor, [0xb07455, 0xaa6843, 0xb8784b, 0xb1724a][i % 4], x, -0.102, 0, 0.458, 0.203, 9.52);
    for (const s of sides) cyl(floor, 0x633936, x, 0.006, s * 4.52, 0.027, 0.027, 0.018, 6);
  }
  for (const s of sides) box(floor, timber, 0.262, -0.244, s * 4.516, 13.086, 0.283, 0.192);
  for (let i = 0; i < 20; i++)
    box(
      floor,
      i % 3 ? 0x8b5231 : 0xdb9354,
      -2.588 + (i % 5) * 0.322,
      0.008,
      -1.741 - 0.147 * (i % 7),
      0.657,
      0.012,
      0.021,
    ).rotation.y = Math.sin(i) * 0.135;
  bake(floor);
}
export function buildShore(root, moving, foreground) {
  land(root);
  stones(root);
  channelWork(root);
  const flags = village(root, foreground, moving),
    work = workshop(root, moving, foreground),
    slip = buildSlip(root, moving);
  return (g, t) => {
    flags(t);
    slip(g, t);
    work(g, t);
  };
}
