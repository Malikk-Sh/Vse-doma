import { Box3, Frustum, Matrix4 } from 'three';
import { group, bake, box, cyl, ell, ring, ink, red, milk, gold, glow, shade } from './shapes.js';
import { deck, HEIGHT } from './terrain.js';
import { track, stops, sill, tramPose, houseFoot } from './tram.js';
import { villager } from './harbour-life.js';
import { smooth } from './motion.js';

const dark = 0x39263a,
  teal = 0x18616a,
  rail = 0x455064,
  trim = 0xf5c67b,
  plank = 0xc87c4e,
  oxide = 0x962d26,
  cedar = 0x874631,
  tile = 0xd44726;
const sides = [-1, 1];
const face = (p, c, x, y, z, r, d = 0.07, n = 16) => {
  const k = cyl(p, c, x, y, z, r, r, d, n);
  k.rotation.x = Math.PI / 2;
  return k;
};
function bar(p, c, x, y, z, u, v, width = 0.08, depth = width) {
  const b = box(p, c, (x + u) / 2, (y + v) / 2, z, Math.hypot(u - x, v - y), width, depth);
  b.rotation.z = Math.atan2(v - y, u - x);
  return b;
}
function fir(p, x, y, z, h) {
  cyl(p, dark, x, y + h * 0.19, z, 0.09, 0.13, h * 0.36, 6);
  for (let i = 0; i < 3; i++)
    cyl(
      p,
      [0x174548, 0x236058, 0x427364][i],
      x,
      y + h * (0.37 + 0.196 * i),
      z,
      0.016,
      h * (0.252 - 0.053 * i),
      h * 0.53,
      7,
    );
}
function lamp(p, x, y, z) {
  cyl(p, ink, x, y + 1.01, z, 0.057, 0.12, 2.1, 7);
  cyl(p, gold, x, y + 1.85, z, 0.19, 0.15, 0.13, 8);
  cyl(p, 0xffe6a3, x, y + 2.16, z, 0.201, 0.18, 0.54, 8);
  cyl(p, teal, x, y + 2.529, z, 0.075, 0.366, 0.25, 8);
}
function rosette(p, x, y, z, r, side) {
  face(p, dark, x, y, z, r);
  face(p, milk, x, y, z + 0.046, r * 0.87);
  for (let j = 0; j < 12; j++) {
    const a = (j * Math.PI) / 6;
    box(
      p,
      dark,
      x + 0.69 * r * Math.sin(a),
      y + 0.69 * r * Math.cos(a),
      z + 0.089,
      0.037,
      r * 0.19,
      0.027,
    ).rotation.z = -a;
  }
  bar(p, ink, x, y, z + 0.118, x + side * r * 0.38, y + r * 0.18, 0.074);
  bar(p, oxide, x, y, z + 0.156, x - 0.13 * r, y + 0.64 * r, 0.048);
  face(p, gold, x, y, z + 0.19, 0.072);
}
function nine(p, x, y, z, s) {
  const n = group(p, x, y, z);
  n.scale.setScalar(s);
  box(n, ink, 0, 0, 0, 0.77, 0.94, 0.096, 0.06);
  ring(n, milk, 0, 0.13, 0.06, 0.17, 0.061);
  bar(n, milk, 0.16, 0.073, 0.06, -0.071, -0.31, 0.119);
}
function arrow(p, x, z, side, y = 0.04) {
  const root = group(p, x, y, z);
  root.rotation.y = (side * Math.PI) / 2;
  for (const i of sides) box(root, milk, i * 0.123, 0, 0.111, 0.115, 0.041, 0.396).rotation.y = -i * 0.785;
  box(root, milk, 0, 0, -0.116, 0.123, 0.039, 0.41);
}
function ramp(p) {
  const k = group(p, 27.5, -HEIGHT, 0);
  for (let i = 0; i < 20; i++) {
    const z = -16.21 - 0.35 * i;
    const a = deck(27.5, z + 0.175),
      b = deck(27.5, z - 0.175);
    const slat = group(k, 0, (a + b) * 0.5, z);
    slat.rotation.x = Math.atan2(b - a, 0.35);
    box(slat, i % 4 ? plank : 0xd08b53, 0, -0.112, 0, 3.8, 0.224, 0.348 + (b - a) * 0.16);
    for (const s of sides) {
      box(slat, teal, 1.8 * s, -0.23, 0, 0.21, 0.51, 0.37);
      box(slat, trim, s * 1.39, 0.012, 0, 0.051, 0.021, 0.35);
      box(slat, dark, 1.61 * s, 0.01, -0.04, 0.053, 0.027, 0.059);
      if (i % 4 === 0) {
        cyl(k, teal, s * 1.79, (a + b) * 0.5 + 0.25, z, 0.1, 0.132, 0.87, 7);
        cyl(k, gold, s * 1.79, (a + b) * 0.5 + 0.67, z, 0.121, 0.121, 0.11, 7);
      }
    }
    if (i === 2 || i === 12) arrow(slat, 0, 0, 2, 0.022);
  }
  for (const s of sides) {
    for (let j = 0; j < 5; j++)
      fir(k, s * (2.85 + 0.22 * Math.sin(j)), 0.16, -18.34 - j * 1.15, 3.44 + Math.sin(j * 4.8 + s) * 1.01);
    lamp(k, s * 2.99, HEIGHT, -23.12);
    box(k, cedar, s * 2.18, 2.89, -24.12, 2.09, 0.39, 2.02);
    box(k, trim, s * 2.18, 3.075, -24.85, 2.11, 0.062, 0.21);
    for (let j = 0; j < 3; j++) box(k, rail, s * (1.55 + j * 0.61), 1.25, -24.14, 0.28, 3.1, 0.42);
  }
  box(k, plank, 0, HEIGHT - 0.162, -24, 3.8, 0.322, 1.85);
  cyl(k, rail, -1.7, 2.72, -16.57, 0.065, 0.09, 2.42);
  box(k, teal, -1.7, 3.49, -16.57, 1.035, 1.055, 0.165, 0.074);
  box(k, milk, -1.7, 3.71, -16.47, 0.69, 0.129, 0.072);
  box(k, milk, -1.7, 3.435, -16.47, 0.152, 0.59, 0.071);
}
function viaduct(p) {
  const k = group(p, 27.5, 0, track);
  for (let i = 0; i < 75; i++) {
    const x = (i - 37) * 0.5;
    box(k, cedar, x, -0.59, 0, 0.29, 0.16, 2.13);
    if (i % 5 === 2) {
      for (const a of sides) bar(k, teal, x, -1.52, 0.83, x + a * 1.26, -0.77, 0.16, 0.14);
    }
  }
  for (const s of sides) {
    box(k, teal, 0, -0.89, s * 0.82, 37.52, 0.492, 0.19);
    box(k, trim, 0, -0.68, s * 0.95, 37.67, 0.09, 0.082);
    box(k, ink, 0, -0.48, s * 0.57, 37.45, 0.17, 0.15);
    box(k, 0x99949a, 0, -0.386, s * 0.57, 37.45, 0.043, 0.194);
  }
  for (let i = -3; i <= 3; i++) {
    const x = i * 5;
    box(k, 0x49405a, x, -2.61, 0, 1.25, 2.74, 1.58);
    box(k, rail, x, -1.4, 0, 1.95, 0.49, 2.11);
    for (const s of sides) bar(k, teal, x, -2.45, 0.82, x + s * 1.77, -1.08, 0.291, 0.21);
  }
  for (const x of [-18.16, -8, 8, 18.16]) {
    cyl(k, rail, x, 1.45, -1.12, 0.071, 0.129, 4.24, 8);
    box(k, rail, x, 3.56, -0.56, 0.116, 0.124, 1.41);
    cyl(k, gold, x, 3.72, -1.12, 0.157, 0.157, 0.13, 8);
  }
  box(k, dark, 0, 3.47, -0.17, 36.4, 0.035, 0.038);
}
function platform(p, s) {
  const k = group(p, stops[s], 0, track - 0.92);
  box(k, 0x544755, 0, -2.23, -5.3, 9.97, 3.82, 10.66);
  for (let j = 0; j < 22; j++) {
    const z = -0.257 - j * 0.485;
    box(k, j % 3 === 0 ? 0xc88658 : 0xb97852, 0, -0.157, z, 10.11, 0.31, 0.473);
    for (const i of sides) {
      box(k, cedar, i * 4.94, 0.054, z, 0.29, 0.18, 0.484);
      if (j % 3 === 0) {
        cyl(k, teal, i * 4.89, 0.44, z, 0.097, 0.118, 0.96, 8);
        cyl(k, milk, i * 4.89, 0.925, z, 0.118, 0.139, 0.11, 8);
        if (j < 18) fir(k, i * (5.72 - 0.3 * Math.cos(j)), -1.43, z, 3.71 + 1.06 * Math.sin(j + i));
      }
    }
  }
  box(k, trim, 0, 0, -0.29, 10.14, 0.056, 0.182);
  for (const i of sides) {
    lamp(k, i * 4.4, 0, -1.46);
    box(k, teal, i * 4.89, 0.77, -5, 0.073, 0.093, 10.42);
    box(k, rail, i * 3, -0.67, 0, 4, 0.63, 0.17);
    box(k, 0xc88849, i * 2, 0.013, -0.67, 1.48, 0.03, 0.45);
    for (let j = 0; j < 4; j++)
      box(k, ink, i * (1.49 + j * 0.36), 0.036, -0.67, 0.145, 0.026, 0.467).rotation.y = -0.23 * i;
  }
  for (let j = 0; j < 4; j++) arrow(k, 0, -1 - j * 0.97, 2);
  if (s === 0) {
    box(k, 0x9a694b, 0, 0.017, -8.81, 6.12, 0.047, 3.6);
    for (const i of sides)
      for (let j = 0; j < 5; j++)
        box(k, 0x887077, 2.89 * i, 0.105, -6.49 - j * 0.88, 0.45, 0.18, 0.832, 0.042);
  }
}
// Layered, walk-up houses. Details are kept on the approach side.
function street(p, x, distant = false) {
  for (let i = -3; i <= 3; i++) {
    const h = 4.72 + 2.26 * Math.cos(i * 4.57 + x);
    const k = group(p, x + i * 3.54, 0, -40.2 - 1.42 * Math.cos(i * 3.7));
    const col = [0xb96840, 0x438784, 0xda9b4a, 0x9e4441][(i + 5) % 4];
    box(k, rail, 0, -2.14, 0, 3.6, 4.39, 4.18);
    box(k, col, 0, h * 0.5, 0, 3.48, h, 3.64);
    if (!distant) {
      // Waterline, patched stonework and kitchen balconies above the tide.
      const side = i < 0 ? -1 : 1;
      for (let n = 0; n < 3; n++) {
        const low = -2.56 + (n === 1 ? 0.37 : 0.16 * Math.cos(i + n));
        const u = (n - 1) * 1.13;
        cyl(
          k,
          [0x564f62, 0x645568, 0x726070][n],
          u,
          low,
          2.073,
          0.85,
          1.22,
          2.97 + 0.54 * Math.sin(i * 1.7 + n),
          6,
        );
        if (n !== 1) cyl(k, 0x757b3e, u, low + 1.62, 2.19, 0.67, 0.85, 0.23, 6);
      }
      for (const a of sides) {
        box(k, 0x693b39, a * 1.611, h * 0.5, 1.841, 0.134, h, 0.161);
        if (i % 2 !== 0) {
          box(k, teal, 0.776 * a, 1.017, 2.114, 1.23, 0.227, 0.54);
          for (let q = 0; q < 4; q++) {
            const u = 0.766 * a + (q - 1.5) * 0.24;
            cyl(k, 0x738a44, u, 1.247, 2.129, 0.129, 0.072, 0.287, 6);
            cyl(k, q % 2 ? milk : red, u, 1.402 + 0.08 * Math.sin(i + q), 2.164, 0.127, 0.067, 0.185, 6);
          }
        }
      }
      if (i % 2 === 0) {
        box(k, cedar, 0, 0.613, 2.16, 3.225, 0.17, 0.731);
        for (let j = 0; j < 8; j++) box(k, teal, -1.47 + 0.42 * j, 1.037, 2.493, 0.063, 0.76, 0.062);
        box(k, teal, 0, 1.416, 2.49, 3.12, 0.107, 0.101);
        if (h > 4) {
          bar(k, ink, -1.6, 2.629, 2.29, 1.6, 2.49, 0.044);
          for (const [j, color] of [milk, tile, 0xe89b34, milk].entries()) {
            const cloth = group(k, -1.09 + j * 0.724, 2.597 - j * 0.032, 2.293);
            cloth.rotation.z = Math.sin(j + i) * 0.1;
            box(cloth, color, 0, -0.331, 0, 0.539, 0.694, 0.071);
            box(cloth, teal, 0, -0.557, 0.039, 0.54, 0.092, 0.03);
            for (const a of sides) box(cloth, trim, a * 0.19, 0.043, 0.057, 0.044, 0.162, 0.065);
          }
        }
      }
      if (Math.abs(i) === 3) fir(k, side * 1.717, -1, 2.65, 4.103);
    }
    box(k, i % 2 ? teal : oxide, 0, h + 0.25, 0, 3.73, 0.69, 3.81).rotation.x = 0.19;
    box(k, dark, 1.05, h + 0.77, 0.17, 0.58, 1.04, 0.56);
    for (let j = 0; j < 3; j++)
      for (const u of sides) {
        const y = 1.27 + j * 2;
        if (y > h - 0.5) continue;
        if (distant) {
          box(k, (i + j + u) % 3 ? 0xffc162 : 0x406879, 0.77 * u, y, 1.92, 0.74, 1.22, 0.06);
          continue;
        }
        box(k, ink, 0.77 * u, y, 1.851, 0.93, 1.37, 0.11);
        box(k, (i + j + u) % 3 ? 0xffc162 : 0x406879, 0.77 * u, y, 1.92, 0.687, 1.19, 0.06);
        box(k, ink, 0.77 * u, y + 0.21, 1.98, 0.75, 0.066, 0.059);
        box(k, trim, 0.77 * u, y - 0.717, 1.96, 1.066, 0.136, 0.29);
      }
  }
}
// A wooded island closes the sightline between the two stepped streets.
function inlet(p) {
  const k = group(p, 27.5, -HEIGHT, -42.33);
  for (let i = 0; i < 8; i++) {
    const h = 1.42 + 0.71 * Math.sin(1.59 * i) + 0.86 * Math.cos(0.8 * i);
    const u = (i - 3.5) * 1.36,
      z = 1.1 * Math.cos(i * 1.172);
    cyl(k, 0x63627b, u, h * 0.5 - 0.24, z, 1.349, 2.075, h + 1.23, 7);
    cyl(k, 0x727d55, u, h + 0.38, z, 1.164, 1.368, 0.261, 7);
    fir(k, u, h + 0.43, z, 1.59 + 0.92 * (1 + Math.cos(i * 2.7)));
  }
  // Pale mirrored strips between the shore and the piers.
  for (let i = 0; i < 11; i++)
    box(k, 0xaac6c2, Math.cos(i * 2.1) * 3.94, 0.691, 4.5 + Math.sin(i * 3.54) * 1.46, 1.64, 0.01, 0.069);
}
function carriage(p) {
  const body = group(p);
  box(body, ink, 0, -0.285, 0, 5.51, 0.49, 1.67, 0.09);
  for (let i = 0; i < 17; i++)
    box(body, i % 4 ? plank : 0xe49954, (i - 8) * 0.326, -0.056, 0, 0.315, 0.11, 1.88);
  for (const s of sides) {
    const x = 2.39 * s;
    box(body, red, x, 0.335, 0, 0.92, 1.21, 1.94, 0.118);
    box(body, oxide, s * 2.68, -0.168, 0, 0.53, 0.27, 2.09, 0.088);
    box(body, trim, s * 2.445, 0.865, 0, 0.821, 0.17, 2.007);
    for (const z of [-0.89, 0.9]) {
      box(body, trim, x, 1.985, z, 0.929, 0.39, 0.183);
      for (const a of sides) box(body, trim, x + a * 0.382, 1.377, z, 0.105, 1.1, 0.147);
      box(body, red, x, 2.23, z, 1.174, 0.208, 0.206);
      box(body, gold, s * 1.954, 1.047, z, 0.072, 1.949, 0.069);
      box(body, oxide, s * 1.61, 0.156, z, 0.657, 0.347, 0.107);
    }
    box(body, teal, x, 2.355, 0, 1.29, 0.214, 2.21, 0.117);
    box(body, dark, 2.83 * s, 0.452, 0, 0.114, 0.51, 0.677, 0.04);
    cyl(body, 0xffe4a5, 2.92 * s, 0.452, 0, 0.187, 0.184, 0.128).rotation.z = Math.PI / 2;
    face(body, gold, x, 0.47, 0.984, 0.239);
    face(body, 0xffebb2, x, 0.47, 1.036, 0.164);
    box(body, dark, 2.84 * s, -0.131, 0, 0.37, 0.186, 1.361);
    for (const z of [-0.574, 0.574]) face(body, dark, s * 1.88, -0.202, z, 0.202, 0.16);
    for (const a of sides) {
      box(body, gold, x + 0.333 * a, 0.484, 1.004, 0.056, 0.658, 0.038);
      box(body, oxide, x + 0.349 * a, 0.39, 1.043, 0.038, 0.351, 0.023);
      for (const z of [-0.675, -0.334, 0, 0.334, 0.675])
        box(body, 0x297073, x + 0.033 * a, 2.472, z, 1.299, 0.042, 0.083);
    }
    for (let j = 0; j < 3; j++) box(body, ink, 2.857 * s, 0.397, -0.174 + j * 0.171, 0.059, 0.4, 0.06);
    box(body, cedar, x, 1.118, -0.271, 0.652, 0.089, 0.821);
    cyl(body, gold, x, 1.212, -0.169, 0.167, 0.168, 0.143);
    box(body, dark, x, 1.31, -0.157, 0.421, 0.047, 0.061).rotation.y = -0.63 * s;
    box(body, trim, 2.444 * s, 1.058, 0.935, 0.867, 0.047, 0.097);
    nine(body, x, 2.093, 1.052, 0.62);
  }
  // The central bay has no near wall or roof. The far roof beam
  // supports the collector while the boarding lanes stay in silhouette.
  box(body, teal, 0, 2.32, -0.87, 4.56, 0.25, 0.264);
  box(body, trim, 0, 2.139, -0.861, 4.4, 0.154, 0.205);
  box(body, red, 0, 2.49, -0.692, 1.44, 0.197, 0.67);
  for (const s of sides) {
    bar(body, rail, 0, 2.52, -0.401, s * 0.66, 3.01, 0.056);
    bar(body, rail, s * 0.66, 3.01, -0.401, 0, 3.441, 0.056);
  }
  box(body, dark, 0, 3.436, -0.276, 0.61, 0.077, 0.44);
  box(body, red, 0, -0.19, 0.941, 5.36, 0.391, 0.089);
  box(body, trim, 0, -0.039, 0.98, 5.11, 0.061, 0.084);
  for (const a of sides) {
    box(body, ink, a * 1.752, -0.369, 1.003, 0.46, 0.172, 0.074);
    face(body, gold, a * 1.752, -0.359, 1.057, 0.069);
    box(body, teal, a * 1.62, 0.092, -0.869, 0.624, 0.247, 0.097);
    bar(body, trim, a * 1.92, 0.76, -0.88, a * 1.28, 0.76, 0.048);
    box(body, trim, a * 1.28, 0.454, -0.88, 0.047, 0.677, 0.053);
    bar(body, teal, a * 1.94, 1.716, -0.894, a * 1.473, 2.162, 0.094);
    for (let j = 0; j < 2; j++) {
      box(body, cedar, a * (1.17 - 0.53 * j), 2.02, -0.867, 0.05, 0.22, 0.059);
      ring(body, gold, a * (1.17 - 0.53 * j), 1.792, -0.865, 0.124, 0.029);
    }
  }
  for (let i = 0; i < 12; i++) face(body, gold, (i - 5.5) * 0.394, -0.193, 0.999, 0.025, 0.038, 6);
  bake(body);
  const pads = sides.map((s) => {
    const pad = group(p, s * 1.444, 0, 0);
    box(pad, dark, 0, 0.026, 0, 1.015, 0.057, 1.52, 0.061);
    box(pad, s < 0 ? oxide : teal, 0, 0.057, 0, 0.941, 0.055, 1.38);
    arrow(pad, 0, 0, s, 0.106);
    bake(pad);
    return pad;
  });
  const lamps = sides.map((s) => glow(p, s * 2.39, 0.54, 1.157, 1.18));
  return { pads, lamps };
}
function shed(p) {
  const k = group(p, stops[2], 0, -35.31);
  box(k, 0x337579, 0, 1.98, 0, 8.35, 4.14, 0.42);
  box(k, teal, 0, 4, 0.45, 8.83, 0.26, 1.76);
  for (const side of sides) {
    const x = side * 3.86;
    box(k, oxide, x, 1.91, 2.1, 0.36, 3.98, 4.17);
    box(k, teal, x, 3.94, 2.1, 0.85, 0.39, 4.52);
    for (const z of [0.22, 4.09]) {
      box(k, ink, x, 1.92, z, 0.47, 4.11, 0.43);
      for (let j = 0; j < 4; j++) box(k, trim, x, 0.47 + j * 0.216, z, 0.49, 0.11, 0.45);
      box(k, teal, x, 3.88, z, 0.93, 0.32, 0.646);
    }
    for (let i = 0; i < 2; i++) {
      const u = side * (1.64 + i * 1.41);
      box(k, ink, u, 2.32, 0.241, 1.22, 2.63, 0.19);
      for (const a of sides)
        for (let j = 0; j < 3; j++)
          box(k, j === 2 ? 0xffd789 : 0xffae51, u + a * 0.276, 1.59 + 0.782 * j, 0.352, 0.472, 0.697, 0.06);
    }
    box(k, ink, side * 3.24, 0.586, 2.34, 0.88, 0.92, 3.413);
    box(k, cedar, side * 3.24, 1.114, 2.34, 1.059, 0.161, 3.58);
    for (let j = 0; j < 3; j++) {
      cyl(k, j === 0 ? red : rail, side * 3.3, 1.38, 1.36 + j * 0.62, 0.18, 0.18, 0.401, 10);
      cyl(k, trim, side * 3.3, 1.57, 1.36 + j * 0.62, 0.192, 0.192, 0.065, 10);
    }
    box(k, teal, side * 1.91, 4.15, 0.88, 4.28, 0.19, 1.797).rotation.z = -side * 0.074;
    box(k, ink, side * 0.782, 0.021, 1.997, 0.172, 0.051, 3.97);
    box(k, gold, side * 0.782, 0.054, 1.997, 0.041, 0.018, 3.97);
  }
  rosette(k, 0, 2.78, 0.41, 0.918, -1);
  box(k, cedar, 0, 0.652, 0.879, 5.51, 0.196, 0.703);
  for (const x of [-2.49, -0.41, 2.34]) box(k, dark, x, 0.35, 0.88, 0.102, 0.7, 0.54);
  // Spare wheel, enamel oil can and two spanners on the service wall.
  for (const x of [-2.151, -1.47]) {
    ring(k, dark, x, 0.716, 1.488, 0.63, 0.104);
    face(k, gold, x, 0.716, 1.478, 0.137);
    for (let i = 0; i < 4; i++)
      box(k, rail, x, 0.716, 1.477, 0.086, 1.197, 0.084).rotation.z = (i * Math.PI) / 4;
  }
  box(k, red, 0.19, 1.027, 0.894, 0.63, 0.582, 0.39, 0.042);
  box(k, trim, 0.19, 1.131, 0.894, 0.65, 0.062, 0.409);
  for (const a of sides) bar(k, ink, 0.19, 1.55, 0.88, 0.19 + a * 0.213, 1.31, 0.062);
  for (let i = 0; i < 2; i++) {
    const k2 = group(k, -3.636, 2.19, 1.37 + i * 0.67);
    k2.rotation.y = Math.PI / 2;
    ring(k2, trim, 0, 0.29, 0, 0.119, 0.047);
    box(k2, trim, 0, -0.077, 0, 0.079, 0.625, 0.092);
  }
}
function kitchen(root) {
  const house = group(root, stops[0], HEIGHT, sill.z - 1.6);
  const cabin = group(house),
    room = group(cabin);
  box(room, cedar, 0, 0.18, 0, 5.92, 0.337, 3.05);
  box(room, teal, 0, 1.85, -1.37, 5.72, 3.12, 0.28);
  for (let j = 0; j < 17; j++) {
    box(room, j % 2 ? 0xdc944c : 0xedaf66, j * 0.332 - 2.65, 1.87, -1.203, 0.325, 2.96, 0.073);
  }
  box(room, cedar, 0, 1.23, -1.103, 5.39, 0.104, 0.207);
  for (let i = 0; i < 6; i++) box(room, i % 2 ? trim : oxide, 0, 0.36, 1.22 - 0.355 * i, 4.49, 0.051, 0.324);
  for (const a of sides) {
    const x = a * 2.762;
    box(room, teal, x, 1.796, 0, 0.27, 3.35, 3.04);
    box(room, trim, x, 1.79, 1.512, 0.326, 3.24, 0.193);
    box(room, teal, a * 1.42, 3.757, 0.02, 3.49, 0.24, 3.28).rotation.z = -a * 0.341;
    box(room, oxide, a * 1.42, 3.94, 0.04, 3.536, 0.186, 3.44).rotation.z = -a * 0.341;
    box(room, trim, a * 1.429, 3.777, 1.795, 3.46, 0.17, 0.13).rotation.z = -a * 0.341;
    for (let j = 0; j < 6; j++)
      box(room, tile, a * 1.42, 4.066, -1.54 + j * 0.58, 3.533, 0.084, 0.144).rotation.z = -a * 0.341;
    box(room, tile, x, 3.302, 1.58, 0.548, 0.291, 0.237);
    box(room, oxide, x, 0.63, 1.54, 0.48, 0.523, 0.26);
    // Window panes with gathered gingham curtains.
    const u = a * 1.83;
    box(room, cedar, u, 2.223, -1.131, 1.163, 1.54, 0.19);
    for (const j of sides)
      for (const b of sides)
        box(room, 0x427b86, u + j * 0.245, 2.223 + b * 0.35, -1.013, 0.418, 0.607, 0.071);
    for (const j of sides) {
      box(room, tile, u + j * 0.477, 2.31, -0.954, 0.239, 1.46, 0.137).rotation.z = -j * 0.125;
      box(room, milk, u + j * 0.44, 2.08, -0.881, 0.26, 0.092, 0.091);
    }
    box(room, trim, u, 1.49, -0.937, 1.37, 0.092, 0.451);
    box(room, cedar, a * 1.128, 0.656, -0.135, 0.3, 0.616, 0.329);
    box(room, teal, a * 1.128, 0.934, -0.135, 0.67, 0.119, 0.694, 0.043);
  }
  box(room, oxide, 1.93, 4.27, -0.88, 0.647, 1.52, 0.62);
  box(room, cedar, 1.93, 5.02, -0.88, 0.88, 0.253, 0.86);
  // A matching railway clock hangs over the dresser at home.
  rosette(room, -2.116, 2.26, -0.37, 0.371, -1);
  // The child has drawn the same cream windows and red livery.
  const drawing = group(room, -0.649, 1.987, -1.041);
  drawing.rotation.z = 0.094;
  box(drawing, milk, 0, 0, 0, 0.949, 0.787, 0.042);
  box(drawing, tile, 0, -0.119, 0.038, 0.686, 0.349, 0.017);
  for (let j = -1; j < 2; j++) box(drawing, 0x849eae, j * 0.214, -0.036, 0.058, 0.17, 0.122, 0.022);
  for (const s of sides) face(drawing, ink, 0.218 * s, -0.279, 0.061, 0.064, 0.021, 7);
  bar(drawing, ink, -0.22, 0.026, 0.067, 0.054, 0.269, 0.028, 0.022);
  face(drawing, red, 0, 0.361, 0.036, 0.051, 0.041, 6);
  // Milk jug, a small round table with two distinct cups and saucers.
  cyl(room, cedar, 0, 0.76, 0.596, 0.116, 0.266, 0.84);
  cyl(room, cedar, 0, 1.168, 0.596, 0.783, 0.748, 0.153, 16);
  cyl(room, milk, 0, 1.259, 0.596, 0.761, 0.786, 0.077, 16);
  for (const a of sides) {
    const c = a < 0 ? teal : red;
    cyl(room, c, a * 0.415, 1.309, 0.813, 0.256, 0.238, 0.038);
    cyl(room, c, a * 0.415, 1.465, 0.813, 0.162, 0.126, 0.286);
    cyl(room, milk, a * 0.415, 1.607, 0.813, 0.171, 0.171, 0.057);
    cyl(room, cedar, a * 0.415, 1.639, 0.813, 0.132, 0.132, 0.008);
    ring(room, c, a * 0.585, 1.492, 0.818, 0.089, 0.031);
  }
  ell(room, red, 0, 1.475, 0.301, 0.415, 0.434, 0.426);
  cyl(room, milk, 0, 1.694, 0.301, 0.139, 0.191, 0.102);
  box(room, ink, 0, 3.763, 0.42, 0.042, 1.19, 0.049);
  cyl(room, red, 0, 3.039, 0.414, 0.117, 0.444, 0.359);
  ell(room, 0xffdc81, 0, 2.859, 0.414, 0.431, 0.378, 0.419);
  for (let i = 0; i < 4; i++) {
    box(room, teal, -2.262, 0.51 + i * 0.269, -0.222, 0.592, 0.189, 1.002);
    box(room, gold, -2.262, 0.51 + i * 0.269, 0.305, 0.132, 0.085, 0.113);
  }
  cyl(room, cedar, 2.086, 0.966, -0.237, 0.289, 0.199, 1.17);
  cyl(room, teal, 2.086, 1.529, -0.237, 0.15, 0.321, 0.38);
  ell(room, 0xffda73, 2.086, 1.362, -0.237, 0.36, 0.25, 0.36);
  bake(room);
  const light = glow(cabin, 0, 2.68, 0.754, 4.22);
  const tread = group(house, 0, 0, 1.683);
  box(tread, cedar, 0, 0.113, 0, 2.08, 0.214, 0.576, 0.051);
  box(tread, trim, 0, 0.215, 0, 2.09, 0.049, 0.595);
  for (const a of sides) box(tread, dark, a * 0.817, 0.116, 0.287, 0.132, 0.146, 0.039);
  bake(tread);
  const feet = [];
  for (const a of sides)
    for (const b of sides) {
      const k = group(house, a * 1.85, 0, b * 0.958);
      cyl(k, oxide, 0, 0.614, 0, 0.307, 0.232, 0.542);
      cyl(k, gold, 0, 0.507, 0, 0.308, 0.304, 0.096);
      box(k, ink, 0, 0.255, -0.115, 0.764, 0.402, 1.013, 0.138);
      box(k, dark, 0, 0.102, -0.115, 0.779, 0.153, 1.084, 0.055);
      feet.push({ boot: bake(k), a, b });
    }
  const steam = Array.from({ length: 6 }, () => ell(cabin, milk, 0, 0, 0, 0.079, 0.223, 0.09));
  const child = villager(cabin, 'child');
  const shadow = shade(house, 5.9, 3.5, 0.082);
  return { house, cabin, light, tread, feet, steam, child, shadow };
}
function lampInHand(person) {
  const arm = person.arms[0];
  const k = group(arm, 0, -0.652, 0);
  ring(k, dark, 0, -0.117, 0, 0.137, 0.037);
  cyl(k, oxide, 0, -0.291, 0, 0.167, 0.264, 0.141);
  cyl(k, 0xffe6a3, 0, -0.524, 0, 0.18, 0.18, 0.336);
  cyl(k, oxide, 0, -0.731, 0, 0.261, 0.2, 0.11);
  bake(k);
  glow(k, 0, -0.491, 0.155, 1.389);
  return k;
}

export function buildTram(scene) {
  const root = group(scene);
  const fixed = group(root, 0, HEIGHT);
  for (const build of [ramp, viaduct, inlet]) {
    const section = group(fixed);
    build(section);
    bake(section);
  }
  const blocks = [0, 2].map((i) => {
    const land = group(root, 0, HEIGHT);
    const row = group(land),
      platformGroup = group(land);
    street(row, stops[i]);
    bake(row);
    platform(platformGroup, i);
    if (i === 2) shed(platformGroup);
    bake(platformGroup);
    return land;
  });
  const car = group(root, 0, HEIGHT, track);
  const { pads, lamps } = carriage(car);
  const { house, cabin, light, tread, feet, steam, child, shadow } = kitchen(root);
  const person = villager(root, 'driver'),
    lantern = lampInHand(person);
  // A sphere around a long viaduct covers most of the old port.
  // Test each static section with its tight bounds before the shadow pass.
  const frustum = new Frustum(),
    matrix = new Matrix4();
  const bounds = [...fixed.children, ...blocks.flatMap((k) => k.children)].map((k) => [
    k,
    new Box3().setFromObject(k).expandByScalar(0.6),
  ]);
  function cull(camera) {
    camera.updateMatrixWorld();
    frustum.setFromProjectionMatrix(
      matrix.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse),
    );
    for (const [section, b] of bounds) section.visible = frustum.intersectsBox(b);
  }
  function update(g, time) {
    const t = g.port.tram,
      pose = tramPose(t, time);
    const { w, z, sway, driver, moving, kitchen: inside, yaw, travel } = pose;
    const wave = smooth((27 + g.dog.z) / -2.4);
    house.position.z = z;
    const lift = w.lift * 0.77;
    cabin.position.y = lift + 0.079 * Math.abs(sway);
    cabin.rotation.z = sway * 0.043;
    light.material.opacity = 0.19 + 0.57 * w.lit;
    child.root.position.set(-1.112, 0.386, 0.106);
    child.update(time, 0.657 + 0.53 * w.lit, w.closed ? 0.22 : wave, 0, w.lit * 0.699);
    tread.position.y = w.knock * 0.176 + lift * 0.84;
    tread.rotation.x = w.knock * -0.23;
    for (const { boot, a, b } of feet) {
      const foot = houseFoot(pose.phase, travel, a * b);
      boot.visible = w.toe > 0;
      boot.position.y = -0.45 * (1 - w.toe) + foot.up;
      boot.position.z = 0.94 * b + foot.z;
      boot.rotation.x = foot.pitch;
      boot.scale.y = Math.max(0.02, w.toe);
    }
    steam.forEach((v, i) => {
      const u = (time * 0.74 + i * 0.334) % 1;
      const s = i < 3 ? -1 : 1;
      v.visible = s < 0 || w.lit > 0.2;
      v.position.set(s * 0.415 + 0.071 * Math.sin(u * 6 + i), 1.73 + u * 0.677, 0.813);
      v.scale.set(0.071 * (1 - u), 0.157 * (1 - u), 0.069 * (1 - u));
    });
    const sitting = inside && !moving;
    const aboard = t.story === 'aboard' || (t.story === 'called' && !moving && t.age > 1.3);
    const step = inside ? smooth((-driver.z - 31.97) / 1.07) * (0.37 + cabin.position.y) : 0;
    person.root.position.set(driver.x, HEIGHT + step + (aboard ? pose.rock * (driver.x - t.x) : 0), driver.z);
    const beckon = t.story === 'waiting' && t.stop === 2 ? wave : 0;
    person.update(time, yaw, beckon, moving ? 1 : 0, sitting ? 0.85 : aboard ? 0.19 : 0.36);
    lantern.rotation.x = -person.arms[0].rotation.x;
    lantern.rotation.z = -person.arms[0].rotation.z;
    lantern.visible = !sitting;
    // Cull the two articulated residents when the entire street is behind the camera.
    person.root.visible = g.dog.z < -7 || g.phase === 'signal';
    house.visible = g.dog.z < -7 || g.phase === 'signal';
    person.root.rotation.z = sitting ? sway * 0.043 : aboard ? pose.rock * 1.8 : 0;
    car.position.x = t.x;
    car.rotation.z = pose.rock;
    sides.forEach((s, i) => {
      pads[i].visible = t.stop + s >= 0 && t.stop + s <= 2;
      pads[i].position.y = Math.abs(g.dog.z - track) < 0.68 && (g.dog.x - t.x) * s > 0.83 ? -0.054 : 0;
      lamps[i].material.opacity =
        t.dest === null ? 0.47 + 0.227 * Math.sin(time * 3) : t.dir === s ? 1.14 : 0.16;
    });
  }
  return {
    root,
    cull,
    car,
    pads,
    lamps,
    fixed,
    blocks,
    house,
    cabin,
    child,
    person,
    lantern,
    feet,
    steam,
    tread,
    light,
    shadow,
    update,
  };
}

// From the orchard the line is in fog, beyond the shadow map. Keep the
// actual roofline, wire and moving carriage, without instantiating the
// driver, kitchen interior and station props until the ridge approach.
export function tramVista(scene) {
  const root = group(scene, 0, HEIGHT);
  const city = group(root),
    car = group(root, 0, 0, track);
  for (const i of [0, 2]) {
    const x = stops[i];
    street(city, x, true);
    box(city, rail, x, -2.04, track - 6.22, 10.1, 4.07, 10.6);
    box(city, plank, x, 0, track - 6.22, 10.1, 0.06, 10.6);
    box(city, trim, x, 0.01, track - 1.21, 10.14, 0.1, 0.19);
    for (const s of sides) {
      const railX = x + s * 4.89;
      box(city, teal, railX, 0.77, track - 6, 0.09, 0.09, 10.42);
      lamp(city, x + s * 4.4, 0, track - 2.38);
      for (let j = 0; j < 5; j++) {
        box(city, teal, railX, 0.45, track - 1.177 - 2.42 * j, 0.15, 0.93, 0.15);
        const h = 3.71 + 1.06 * Math.sin(j * 3 + s);
        cyl(
          city,
          teal,
          x + s * (5.72 - 0.3 * Math.cos(j * 3)),
          h * 0.5 - 1.43,
          track - 1.177 - 1.455 * j,
          0.01,
          0.95,
          h,
          5,
        );
      }
    }
  }
  box(city, teal, stops[2], 2, -34.86, 8.83, 4.2, 1.76);
  const house = group(city, stops[0], 0, sill.z - 1.6);
  box(house, plank, 0, 1.75, -1.32, 5.72, 3.27, 0.28);
  box(house, tile, 0, 3.12, 0.42, 0.64, 0.46, 0.64);
  box(house, gold, 0, 2.85, 0.42, 0.47, 0.16, 0.45);
  box(house, cedar, 0, 1.17, 0.59, 1.52, 0.24, 1.52);
  box(house, oxide, 1.93, 4.27, -0.88, 0.647, 1.52, 0.62);
  for (const s of sides) {
    box(house, teal, 2.76 * s, 1.79, 0, 0.28, 3.35, 3.04);
    box(house, tile, 1.42 * s, 4.01, 0, 3.536, 0.26, 3.44).rotation.z = -s * 0.341;
    box(house, trim, 1.429 * s, 3.78, 1.79, 3.46, 0.17, 0.13).rotation.z = -s * 0.341;
    box(house, teal, 1.83 * s, 2.22, -1.05, 1.16, 1.54, 0.19);
    box(house, tile, 2.24 * s, 2.22, -0.91, 0.29, 1.55, 0.11);
  }
  const span = group(city, stops[1], 0, track);
  box(span, teal, 0, -0.81, 0, 37.52, 0.57, 2);
  for (const s of sides) box(span, rail, 0, -0.46, 0.57 * s, 37.52, 0.18, 0.16);
  box(span, dark, 0, 3.47, -0.17, 36.4, 0.035, 0.038);
  for (const x of [-18.16, -8, 8, 18.16]) box(span, rail, x, 1.45, -1.12, 0.141, 4.24, 0.14);
  for (let i = -3; i <= 3; i++) box(span, rail, i * 5, -2.61, 0, 1.25, 3.26, 1.58);
  box(car, red, 0, -0.19, 0, 5.51, 0.49, 1.88);
  box(car, trim, 0, 2.14, -0.86, 4.4, 0.154, 0.205);
  box(car, teal, 0, 2.32, -0.87, 4.56, 0.25, 0.26);
  for (const s of sides) {
    box(car, red, 2.39 * s, 0.335, 0, 0.92, 1.21, 1.94);
    box(car, trim, 2.39 * s, 0.865, 0, 0.93, 0.17, 2);
    box(car, trim, 2.39 * s, 1.985, 0, 0.93, 0.41, 1.94);
    for (const a of sides) box(car, trim, 2.39 * s + a * 0.38, 1.37, 0.9, 0.11, 1.1, 0.15);
    box(car, gold, 2.39 * s, 0.47, 0.99, 0.35, 0.35, 0.11);
    box(car, ink, 2.39 * s, 2.09, 1.03, 0.46, 0.56, 0.06);
    for (const u of [0.64, 1.17]) {
      box(car, cedar, u * s, 2, -0.87, 0.053, 0.28, 0.062);
      face(car, gold, u * s, 1.79, -0.86, 0.134, 0.04, 6);
    }
    box(car, teal, 2.39 * s, 2.355, 0, 1.29, 0.22, 2.21);
    bar(car, rail, 0, 2.52, -0.401, s * 0.66, 3.01, 0.056);
    bar(car, rail, s * 0.66, 3.01, -0.401, 0, 3.441, 0.056);
  }
  for (const part of [city, car]) {
    const mesh = bake(part).children[0];
    mesh.castShadow = mesh.receiveShadow = false;
  }
  return { root, car };
}
