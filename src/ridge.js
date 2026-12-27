import * as T from 'three';
import { flyPennant, pennants, panels } from './pennants.js';
import { trumpets } from './lookout.js';
import { group, cyl, box, prism, milk, gold } from './shapes.js';
import { RISE, NORTH } from './terrain.js';

// Basalt outcrops in three bands. Local zero on each outcrop is deck level;
// the wet, dark foot extends well below low water.
const slate = [0x67586a, 0x796577, 0x665969, 0x796977, 0x595568];
const moss = [0x949036, 0x798243, 0x9a943b];
function crag(p, x, z, r, top, i, green = false) {
  const k = group(p, x, 0, z);
  k.rotation.y = i * 1.74;
  const base = -RISE - 1.11,
    h = top - base;
  const face = cyl(k, slate[i % slate.length], 0, top - h / 2, 0, r * 0.77, r * 1.14, h, 6);
  face.rotation.z = 0.116 * Math.sin(i * 1.47);
  cyl(k, 0x414458, 0, base + 0.43, 0, r * 1.12, r * 1.3, 0.87, 6);
  if (green) {
    cyl(k, moss[i % 3], 0, top, 0.01, r * 0.65, r * 0.83, 0.185, 6);
    for (let n = -2; n <= 2; n++) {
      cyl(
        k,
        n % 2 ? 0xb2a431 : 0x747532,
        r * 0.219 + 0.083 * n,
        top + 0.141,
        0.29,
        0.012,
        0.06,
        0.52 + 0.16 * Math.cos(i + n),
        4,
      ).rotation.z = -0.42 * n;
    }
  }
}
function cliffs(p, east) {
  box(p, 0x524957, 0, -1.68, 0, 12.76, 2.08, 10.22);
  for (const s of [-1, 1]) {
    for (let i = 0; i < 6; i++) {
      const n = i + (east ? 5 : 0) + (s === 1 ? 2 : 0);
      const x = s * (2.61 + i * 0.72);
      crag(
        p,
        x,
        4.92 + 0.19 * Math.sin(n * 2.7),
        0.76 + 0.35 * Math.cos(n) ** 2,
        -0.24 - 0.43 * Math.sin(n * 3.82) ** 2,
        n,
        i !== 1 && i !== 2,
      );
      if (i === 2 || i === 5) crag(p, x, 5.73, 0.63, -1.21 - 0.44 * Math.cos(n), n + 3);
    }
    for (let i = 0; i < 7; i++) {
      const n = i + (s === 1 ? 2 : 0);
      crag(p, s * 6.14, 4.27 - i * 1.45, 0.97, -0.35 - 0.59 * Math.cos(n * 4.12) ** 2, n, i === 1 || i === 4);
    }
    // Brass pins on the iron straps beneath the rim of the pier.
    for (const x of [2.41, 5.43]) {
      box(p, 0x443144, x * s, -0.68, 5.361, 0.138, 1.42, 0.156);
      box(p, gold, x * s, -0.237, 5.449, 0.081, 0.079, 0.047);
    }
  }
  for (let n = 0; n < 6; n++) crag(p, -5.27 + n * 2.1, -4.94, 1.47, -0.39, n);
}

export function buildRidge(land, plots, fir) {
  cliffs(plots[2], false);
  cliffs(plots[3], true);
  trumpets.forEach((at) => speakingHorn(land, at));
  const spine = group(land, 27.5, RISE, NORTH);
  // A low sea arch joins the ledges. The footpath follows its broken crown.
  prism(
    spine,
    0x5c5360,
    [
      [-4.16, -2.62],
      [-4.16, -0.21],
      [4.16, -0.21],
      [4.16, -2.62],
      [1.37, -2.62],
      [1.32, -1.42],
      [0.91, -0.97],
      [0.28, -0.77],
      [-0.52, -0.83],
      [-1.14, -1.12],
      [-1.52, -1.81],
      [-1.52, -2.62],
    ],
    0,
    0,
    0.17,
    3.98,
    0,
  );
  for (const side of [-1, 1]) {
    for (let i = 0; i < 4; i++) {
      const x = side * (2.14 + 0.59 * i);
      crag(spine, x, 1.75 + 0.28 * Math.sin(i + side), 0.85, -0.37 - 0.169 * Math.sin(i * 4.2), i + 2, true);
      if (i % 2) crag(spine, x - 0.23, 2.27, 0.64, -1.27 + 0.33 * Math.sin(i), i + 5);
    }
  }
  const stand = [
    [-3.39, 2.09],
    [-2.54, 3.31],
    [-1.41, 1.96],
    [0.67, 1.49],
    [1.92, 2.78],
    [2.67, 4.14],
    [3.58, 2.23],
  ];
  for (const [i, [x, h]] of stand.entries()) {
    const z = -2.46 + 0.33 * Math.sin(i * 2.3);
    crag(spine, x, z, 1.34, 0.04, i, true);
    const tree = group(spine, x, 0.117, z);
    fir(tree, 0, 0, h);
    tree.rotation.z = -0.067 - 0.049 * Math.sin(i);
  }
  // Old work boots cross the pale centre of the trail.
  for (let i = 0; i < 11; i++) {
    const step = group(spine, -3.36 + i * 0.658, 0.009, -0.52 + 0.22 * (i % 2) + 0.22 * Math.sin(i * 0.68));
    step.rotation.y = 0.22 * Math.cos(i * 0.68) + (i % 2 ? 0.14 : -0.14);
    box(step, 0x87523b, 0, 0, 0, 0.182, 0.008, 0.153);
    box(step, 0x87523b, -0.151, 0, 0, 0.077, 0.008, 0.136);
    for (let n = -1; n <= 1; n++) box(step, 0xb87a45, 0.049 * n, 0.005, 0, 0.015, 0.004, 0.119);
  }
}

function speakingHorn(p, at) {
  const sign = at.job === 2 ? -1 : 1;
  const k = group(p, at.x, RISE, at.z);
  const brass = 0xed9130,
    dark = 0x584039,
    color = sign === -1 ? 0xc24724 : 0x187577;
  // Enameled stanchion, brass mouthpiece, flared bell with a rolled edge.
  cyl(k, dark, 0, 0.088, 0, 0.24, 0.31, 0.22, 8);
  cyl(k, color, 0, 0.431, 0, 0.126, 0.184, 0.593, 9);
  cyl(k, milk, 0, 0.46, 0, 0.151, 0.166, 0.11, 9);
  const pipe = group(k, 0, 0.788, 0);
  pipe.rotation.y = sign * 0.33;
  pipe.rotation.x = -0.19;
  const tube = (c, z, a, b, h) => {
    cyl(pipe, c, 0, 0, z, a, b, h, 14).rotation.x = Math.PI / 2;
  };
  tube(brass, -0.026, 0.144, 0.146, 0.792);
  tube(gold, -0.379, 0.121, 0.22, 0.182);
  tube(dark, -0.477, 0.16, 0.154, 0.019);
  tube(color, 0.343, 0.383, 0.119, 0.486);
  tube(gold, 0.585, 0.422, 0.422, 0.11);
  tube(0x73312b, 0.65, 0.346, 0.346, 0.042);
  tube(dark, 0.683, 0.23, 0.23, 0.03);
  // Matching enamel inlays point towards the receivers beyond the rail.
  for (const s of [-1, 1]) {
    const stripe = box(k, milk, 0.279 * s, 0.025, -0.914, 0.69, 0.026, 0.13);
    stripe.rotation.y = s * 0.52;
  }
}

// Both cloth strips share a tiny buffer, one shadow caster and one draw.
export function windSigns(land, moving) {
  for (const { x, y, z } of pennants) {
    cyl(land, 0x563439, x, y - 0.41, z, 0.043, 0.063, 1.28, 7);
    cyl(land, gold, x, y + 0.237, z, 0.073, 0.079, 0.086, 8);
  }
  const geo = new T.BufferGeometry();
  const length = pennants.length * panels * 6;
  const coords = new T.BufferAttribute(new Float32Array(length * 3), 3);
  const colors = new T.BufferAttribute(new Float32Array(length * 3), 3);
  geo.setAttribute('position', coords);
  geo.setAttribute('color', colors);
  const cloth = new T.Mesh(
    geo,
    new T.MeshLambertMaterial({ vertexColors: true, side: T.DoubleSide, flatShading: true }),
  );
  moving.add(cloth);
  cloth.castShadow = true;
  const tint = new T.Color();
  let idx = 0;
  function quad(x, y, z, h, a, b, c, k, color) {
    coords.setXYZ(idx, x, y + h, z);
    coords.setXYZ(idx + 1, x, y - h, z);
    coords.setXYZ(idx + 2, a, b - k, c);
    coords.setXYZ(idx + 3, x, y + h, z);
    coords.setXYZ(idx + 4, a, b - k, c);
    coords.setXYZ(idx + 5, a, b + k, c);
    if (!colors.version) {
      tint.setHex(color);
      for (let j = idx; j < idx + 6; j++) colors.setXYZ(j, tint.r, tint.g, tint.b);
    }
    idx += 6;
  }
  return (time) => {
    idx = 0;
    for (const flag of pennants) flyPennant(flag, time, quad);
    coords.needsUpdate = true;
    if (!colors.version) colors.needsUpdate = true;
  };
}
