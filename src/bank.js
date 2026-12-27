import * as T from 'three';
import {
  box,
  shape,
  group,
  bake,
  cyl,
  ell,
  ring,
  tube,
  prism,
  glow,
  milk,
  gold,
  red,
  ink,
} from './shapes.js';
import { deck, footing } from './terrain.js';
import { gate, roads, clearance, clothesline, shed } from './shore.js';
import { smooth } from './motion.js';
const dark = 0x613735,
  wood = 0xb36335,
  sun = 0xe09b50,
  blue = 0x125760,
  teal = 0x238686;
const grey = [0x756678, 0x897788, 0x685e70, 0x857787];
const rock = new T.DodecahedronGeometry(1, 0),
  sides = [-1, 1];
function lump(p, c, x, y, z, r, h, d, a = 0) {
  const m = shape(p, rock, c, x, y, z);
  m.scale.set(r, h, d);
  m.rotation.set(0.09 * Math.sin(x * 5), a, 0.094 * Math.sin(z * 3));
  return m;
}
function lamp(p, x, z) {
  const k = group(p, x, deck(x, z), z);
  box(k, dark, 0, 1.05, 0, 0.135, 2.1, 0.135);
  box(k, wood, 0.25, 1.92, 0, 0.88, 0.12, 0.17);
  box(k, ink, 0.5, 1.76, 0, 0.037, 0.24, 0.051);
  box(k, 0xffdb70, 0.5, 1.49, 0, 0.26, 0.35, 0.29);
  for (const a of sides)
    for (const b of sides) box(k, dark, 0.5 + 0.13 * a, 1.49, 0.14 * b, 0.03, 0.38, 0.034);
  cyl(k, ink, 0.5, 1.71, 0, 0.057, 0.27, 0.15, 4).rotation.y = 0.785;
  box(k, ink, 0.5, 1.28, 0, 0.33, 0.06, 0.33);
}
function picket(k, x, z, h = 1) {
  box(k, dark, x, h * 0.5 - 0.25, z, 0.21, h + 0.5, 0.24);
  box(k, sun, x, h - 0.035, z, 0.24, 0.075, 0.265);
  box(k, 0xf5c985, x, h - 0.23, z, 0.224, 0.098, 0.253);
}
function appleTree(p, x, z, a) {
  const k = group(p, x, deck(x, z), z);
  cyl(k, 0x724033, 0, 0.89, 0, 0.112, 0.228, 2, 7).rotation.z = a * 0.09;
  for (const s of sides) {
    cyl(k, wood, 0.35 * s, 1.74, 0, 0.086, 0.129, 1.36, 6).rotation.z = -s * 0.69;
    lump(k, s < 0 ? 0x567136 : 0x829039, 0.62 * s, 2.41, 0.2, 1.03, 1.02, 1.1, a);
  }
  lump(k, 0x94a639, 0, 3.15, -0.13, 1.17, 1.04, 1.13);
  for (let i = 0; i < 18; i++) {
    const u = i * 2.39,
      y = 2.05 + (i % 6) * 0.28;
    lump(k, i % 4 ? 0xf65927 : 0xfab132, Math.sin(u) * 1.21, y, Math.cos(u) * 1.07, 0.139, 0.138, 0.143, u);
  }
}
function garden(p) {
  const k = group(p, gate.x, 0, gate.z);
  for (const s of sides) {
    picket(k, 0, s * 1.48, 1.39);
    const leaf = group(k, 0, 0.03, 1.48 * s);
    leaf.rotation.y = 0.046 * s;
    for (let j = 0; j < 6; j++) {
      const h = 1.09 + 0.18 * Math.sin(j * 0.57);
      box(leaf, j % 2 ? 0x207378 : 0x318d89, 0.119 + j * 0.154, h * 0.42, 0, 0.147, h * 0.84, 0.096);
    }
    for (const v of [0.25, 0.77]) box(leaf, dark, 0.56, v, -s * 0.058, 1.1, 0.086, 0.052);
  }
  appleTree(p, -10.77, -4.55, -1);
  appleTree(p, -8.13, 0.14, 1);
  for (let i = 0; i < 10; i++) {
    const x = -9.2 + i * 0.875,
      z = 0.49 + 0.46 * Math.sin(i * 0.68);
    for (let j = 0; j < 2; j++) lump(p, grey[(j + i) % 4], x, 0.06 + 0.36 * j, z, 0.76, 0.383, 0.51, i * 3);
    lump(p, 0x95a646, x, 0.71, z, 0.79, 0.226, 0.59, i);
  }
  lamp(p, -8.25, 0.78);
  lamp(p, 2.43, 0.22);
}
function jetty(p) {
  const k = group(p, -1.05, 0, 3.2);
  k.rotation.y = 0.265;
  for (let i = 0; i < 15; i++) {
    const x = (i - 7) * 0.352;
    box(k, i % 3 ? 0xc27a40 : 0xd08b4f, x, -0.093, 0, 0.34, 0.177, 3.72 + 0.1 * Math.sin(i));
    for (const s of sides) cyl(k, 0x814231, x, 0.002, s * 1.52, 0.032, 0.031, 0.011, 5);
  }
  for (const s of sides) {
    for (let i = -1; i <= 1; i++) picket(k, i * 2.42, 1.795 * s, 0.67);
    for (let j = -1; j < 1; j++)
      tube(
        k,
        0xffd18c,
        [
          [2.42 * j, 0.47, s * 1.8],
          [2.42 * j + 1.21, 0.23, s * 1.8],
          [2.42 * (j + 1), 0.47, s * 1.8],
        ],
        0.033,
        7,
      );
  }
}
function shelter(p) {
  const k = group(p, shed.x, 0, shed.z);
  for (const s of sides) {
    for (const z of [-1.32, 0.19]) {
      box(k, dark, s * 1.84, 1.43, z, 0.16, 2.86, 0.18);
      box(k, wood, s * 1.52, 2.28, z, 0.136, 0.91, 0.14).rotation.z = -s * 0.79;
    }
    box(k, 0x244d56, 0, 2.99, -0.5 + s * 0.74, 4.35, 0.17, 1.67).rotation.x = 0.441 * s;
    box(k, wood, 0, 2.76, -0.5 + s * 1.48, 4.48, 0.142, 0.156);
    box(k, dark, 0, 2.62, s * 0.88 - 0.52, 4.14, 0.2, 0.125);
  }
  for (let i = -6; i <= 6; i++) {
    box(k, i % 2 ? 0x844338 : 0x914932, i * 0.277, 1.33, -1.42, 0.27, 2.66, 0.102);
  }
  // Looped fishing net, drying floats and the striped edge of the roof.
  for (let i = -5; i <= 5; i++) {
    const x = 0.26 * i;
    tube(
      k,
      0xf2bc72,
      [
        [x, 2.66, -0.48],
        [x + 0.11, 2.18, -0.34],
        [x, 1.51 + 0.52 * (x * x), -0.45],
      ],
      0.018,
      5,
    );
  }
  for (let j = 0; j < 4; j++)
    tube(
      k,
      0xf3b568,
      [
        [-1.42, 2.57, -0.44],
        [0, 2.36 - j * 0.25, -0.36],
        [1.42, 2.57, -0.44],
      ],
      0.021,
      8,
    );
  for (const x of [-1.64, 1.64]) {
    ell(k, milk, x, 1.98, -0.38, 0.22, 0.46, 0.22);
    cyl(k, red, x, 2, -0.38, 0.116, 0.112, 0.094);
  }
  for (let i = 0; i < 7; i++) box(k, i % 2 ? milk : red, (i - 3) * 0.51, 2.72, 0.99, 0.505, 0.133, 0.029);
  // Keel up. The rim rests on timber blocks with a real crawl space below it.
  const hull = group(k, 0, 0, 0.09);
  for (const s of sides) box(hull, dark, s * 1.26, 0.449, 0, 0.34, 0.898, 1.24);
  for (let j = -4; j <= 4; j++) {
    const x = j * 0.35,
      q = (j / 4) ** 2,
      w = 1.56 - 0.7 * q;
    const base = 0.923 + 0.067 * q;
    box(hull, sun, x, base, 0, 0.355, 0.108, w);
    box(hull, 0x117278, x, base + 0.164, 0, 0.355, 0.247, w - 0.088);
    box(hull, 0xffe6b5, x, base + 0.309, 0, 0.355, 0.093, w - 0.21);
    box(hull, 0x207378, x, base + 0.445, 0, 0.355, 0.236, w - 0.39);
    box(hull, 0x284854, x, base + 0.58, 0, 0.355, 0.092, w - 0.699);
  }
  box(hull, wood, 0, 1.604, 0, 3.24, 0.104, 0.12);
}
function sign(p, x, z) {
  const k = group(p, x, 0, z);
  picket(k, 0, 0, 2.04);
  box(k, wood, 0.53, 1.81, 0, 1.41, 0.15, 0.142);
  for (const a of [0.39, 0.87]) box(k, dark, a, 1.54, 0, 0.026, 0.55, 0.033);
  ell(k, blue, 0.56, 1.32, 0, 1.3, 0.693, 0.14);
  ell(k, milk, 0.55, 1.34, 0.073, 0.68, 0.283, 0.042);
  ell(k, ink, 0.74, 1.36, 0.1, 0.049, 0.054, 0.03);
  prism(
    k,
    milk,
    [
      [0.13, 1.18],
      [0.13, 1.5],
      [0.36, 1.34],
    ],
    0,
    0,
    0.082,
    0.026,
    0,
  );
}
function inlet(x, z) {
  const along = (x + 1.05) * 0.965 - (z - 3.2) * 0.262;
  return Math.abs(along) < 2.06 && z > 1.17 - 0.26 * (x + 1.05);
}
// Sample the same signed path distance as collision. Build one indexed
// painted terrain mesh. The outer ring of vertices drops below low tide.
function land(p, rand) {
  const geom = new T.BufferGeometry(),
    pts = [],
    rgb = [],
    idx = [],
    lookup = new Map();
  const color = new T.Color(),
    cols = 126;
  for (let j = 0; j <= 73; j++)
    for (let i = 0; i <= cols; i++) {
      const x = -12.63 + 0.32 * i,
        z = -14.97 + j * 0.333;
      const d = clearance(roads, x, z);
      const middle = x > -9.41 && x < 10.33 && z > -10.91 && z < 2.77;
      const blocks = x > 10.23 && x < 23.06 && z > -3.83 && z < 4.15;
      const edge = middle || blocks ? Math.min(d, 0.895) : d;
      if (edge > 1.14 || inlet(x, z)) continue;
      const stop = i === 0 || i === cols || j === 0;
      if (
        (z < -4.18 && x > 15 && x < 19) ||
        (z < -5.15 && x > 19.12) ||
        (x > 23.33 && z < 4.4 && x > 25.4) ||
        (x > 14.86 && x < 19.1 && z > 7.72)
      )
        continue;
      let rise = deck(x, z);
      if (edge > 0.23) rise += smooth((edge - 0.23) / 0.68) * (0.19 + 0.067 * rand());
      if (edge > 0.9 && !middle && !blocks) rise -= smooth((edge - 0.9) / 0.24) * (rise + 1.4);
      const stone = d < -0.177 || (blocks && z > -0.84);
      color.setHex(stone ? (d < -0.76 ? 0xd89860 : 0xc78750) : d < 0.054 ? 0xb49b48 : 0x8c993e);
      color.multiplyScalar(0.922 + rand() * 0.153);
      if (Math.abs(z - 2.55) < 2.06 && x > 22) rise -= 0.041;
      if (x > 15 && x < 19 && (z < -2.52 || z > 7.5)) rise -= 0.032;
      if (stop) rise -= 0.03;
      const m = i + j * (cols + 1),
        k = pts.length / 3;
      lookup.set(m, k);
      pts.push(x, rise - 0.022, z);
      rgb.push(...color.toArray());
      const a = lookup.get(m - 1),
        b = lookup.get(m - cols - 1),
        c = lookup.get(m - cols - 2);
      if (c != null && a != null) idx.push(c, a, k);
      if (c != null && b != null) idx.push(c, k, b);
    }
  geom.setIndex(idx);
  for (const [name, v] of [
    ['position', pts],
    ['color', rgb],
  ])
    geom.setAttribute(name, new T.Float32BufferAttribute(v, 3));
  geom.computeVertexNormals();
  shape(p, geom, milk);
  for (let i = 0; i < 1000; i++) {
    const x = -12.1 + rand() * 39,
      z = -14.5 + rand() * 23;
    const d = clearance(roads, x, z);
    if (
      (x > 15 && x < 19 && z < -3.83) ||
      (x > 23.38 && z < 4.55) ||
      d > 0.96 ||
      inlet(x, z) ||
      (x > 15.05 && x < 18.98 && z < -2.58)
    )
      continue;
    const y = deck(x, z),
      a = rand() * 6.2;
    if (d < -0.34) {
      if (rand() > 0.36 || (x > 23 && z < 4.56)) continue;
      const r = 0.115 + rand() * 0.38;
      const tile = cyl(
        p,
        [0xab7260, 0xeaab73, 0xbd8161, 0x936a61, 0xd18c59][i % 5],
        x,
        y - 0.026,
        z,
        r,
        0.95 * r,
        0.042,
        6,
      );
      const f = footing({ x, z, yaw: a });
      tile.rotation.set(f.pitch, a, f.roll, 'XZY');
      tile.scale.z = 0.59 + rand() * 0.33;
    } else if (d > 0.24) {
      const r = rand() * 0.35;
      lump(
        p,
        i % 4 ? [0x7a893d, 0x95a537, 0x748e49][i % 3] : grey[i % 4],
        x,
        y + 0.12,
        z,
        r + 0.23,
        0.12 + r,
        r + 0.26,
        a,
      );
      if (i % 3 === 0) {
        for (let j = 0; j < 3; j++) {
          const u = x + j * 0.124;
          cyl(p, 0x586730, u, y + 0.37, z, 0.02, 0.025, 0.5, 4);
          lump(
            p,
            [gold, milk, red][i % 3 === 0 ? (i % 5) % 3 : 1],
            u,
            y + 0.59 + j * 0.06,
            z,
            0.093,
            0.162,
            0.083,
          );
        }
      }
    }
  }
}
export function buildBank(parent, moving, house, spruce) {
  let seed = 3617;
  const rand = () => (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296;
  const terrain = group(parent),
    village = group(parent);
  land(terrain, rand);
  bake(terrain);
  garden(village);
  jetty(village);
  shelter(village);
  sign(village, 10.45, 1.06);
  for (const [x, z, r] of [
    [-11, -7, 4.1],
    [-9.5, -11, 5.45],
    [-7, -13, 3.33],
    [2.43, -13.7, 5.92],
    [6.79, -11.52, 3.66],
    [0.2, -4, 3.38],
    [-4.67, -4.95, 2.73],
  ]) {
    const k = group(village, x, deck(x, z), z);
    lump(k, 0x899244, 0, -0.52, 0, 1.56, 0.76, 1.37);
    spruce(k, 0, 0, r);
  }
  for (const [x, z, w, c, roof, turn] of [
    [-5.48, -4.29, 2.69, 0xf7b957, 0xb13429, 0.22],
    [-1.07, -14.53, 3.65, 0xee7e39, blue, -0.32],
    [0.41, -2.14, 3.22, 0x197275, 0x2d3e51, -0.189],
    [7.54, -5.27, 1.76, 0xc26233, 0x2c5a5f, 0.12],
  ]) {
    const k = group(village, x, deck(x, z), z);
    k.rotation.y = turn;
    box(k, 0x76513e, -0.063, -0.032, 0.04, w + 0.27, 0.082, w * 0.66 + 0.22);
    house(k, 0, 0, w, 0.74 * w, c, roof);
    box(k, 0x7c4027, 0, -0.35, 0, w, 0.76, w * 0.66);
    box(k, dark, 0, 0.62, 0.34 * w, 0.71, 1.28, 0.092);
    box(k, blue, 0, 0.59, 0.34 * w + 0.056, 0.6, 1.21, 0.048);
    box(k, 0xffcb70, 0, 0.837, 0.34 * w + 0.092, 0.43, 0.423, 0.052);
  }
  for (let j = 0; j < 7; j++) {
    const x = 22.94 + 0.55 * j,
      z = 7.49 + 0.21 * Math.sin(j * 0.77);
    picket(village, x, z, 0.59);
  }
  for (const [x, z] of [
    [-12.47, -3.36],
    [10.61, -2.59],
    [24.6, 4.42],
    [-4.6, -7.29],
  ])
    lamp(village, x, z);
  for (let i = 0; i < 19; i++) {
    const x = -8.12 + i * 1.27,
      z = 5.96 + 0.48 * Math.sin(i * 1.28);
    if ((x > -4.1 && x < 2.1) || x > 10.3) continue;
    lump(village, grey[i % 4], x, -0.539, z, 0.6, 0.388 + 0.64 * rand(), 0.69, i);
  }
  for (const x of [-4.84, 2.06]) picket(village, x, 4.81, 0.8);
  bake(village);
  const wash = group(parent);
  const linen = [];
  for (const a of sides) picket(wash, -2.48 + a * 2.91, -8.32, 4.67);
  tube(
    wash,
    dark,
    [
      [-5.37, 4.58, -8.32],
      [-2.48, 4.28, -8.32],
      [0.43, 4.58, -8.32],
    ],
    0.026,
  );
  bake(wash);
  for (let i = 0; i < 4; i++) {
    const x = -4.53 + 1.37 * i;
    const k = group(moving, x, 4.28 + 0.03 * (x + 2.48) ** 2, -8.32);
    for (let a = 0; a < 6; a++)
      box(
        k,
        i === 2 ? 0xf7c355 : milk,
        (a - 2.5) * 0.198,
        -0.69,
        Math.cos(a * 2.4) * 0.06,
        0.212,
        1.38,
        0.093,
      ).rotation.y = 0.4 * Math.sin(a * 2.4);
    for (const s of sides) box(k, wood, s * 0.49, -0.02, 0.08, 0.055, 0.17, 0.062);
    bake(k);
    linen.push(k);
  }
  // Let the gust run along the clothesline before it reaches the vane.
  const vane = group(moving, 0.43, 4.99, -8.32);
  cyl(wash, ink, 0.43, 4.84, -8.32, 0.031, 0.034, 0.56, 6);
  box(vane, ink, 0, 0, 0, 1.01, 0.058, 0.053);
  prism(
    vane,
    red,
    [
      [-0.55, 0],
      [-0.21, -0.135],
      [-0.21, 0.135],
    ],
    0,
    0,
    0,
    0.054,
    0,
  );
  box(vane, gold, 0.42, 0, 0, 0.23, 0.22, 0.053);
  bake(vane);
  const lights = [
    [-7.75, 0.78],
    [2.93, 0.22],
    [11.11, -2.59],
  ].map(([x, z]) => glow(moving, x, deck(x, z) + 1.48, z, 1.49));
  return (g, t) => {
    const gust = clothesline(g.dog, t, 0).gust;
    vane.rotation.y = 0.62 + gust * 1.23 + 0.36 * Math.sin(2.56 * t - 1.42);
    linen.forEach((v, i) => {
      const cloth = clothesline(g.dog, t, i);
      v.rotation.x = cloth.lift;
      v.rotation.z = cloth.sway;
    });
    for (const l of lights) l.material.opacity = 0.52 + 0.17 * Math.sin(t * 2.3);
  };
}

// A clipped, irregular bank around each landing, merging into the older
// quay below the deck line. Edges roll down into the water at low tide.
export function fringes(parent, sites) {
  const bank = group(parent);
  for (const q of sites) {
    const k = group(bank, 0, q.y || 0);
    const pts = [],
      idx = [],
      rgb = [],
      color = new T.Color();
    const dx = (q.right - q.left) / 32,
      dz = (q.bottom - q.top) / 27;
    for (let j = 0; j <= 27; j++)
      for (let i = 0; i <= 32; i++) {
        const x = q.left + dx * i,
          z = q.top + dz * j;
        const d = clearance([q.path], x, z);
        const v = i + j * 33;
        const r = 0.5 + 0.5 * Math.sin(i * 28.5 + j * 18.724);
        const lip = smooth((d - 0.08) / 0.55);
        pts.push(x, -0.034 + 0.14 * lip - (1.4 + (q.y || 0)) * smooth((d - 0.36) / 0.47), z);
        color.setHex(d < -0.19 ? (q.west ? 0xdb995c : 0xc69463) : q.y ? 0x9ca143 : 0x9a914a);
        color.multiplyScalar(0.927 + r * 0.128);
        rgb.push(...color.toArray());
        if (i && j && d < 1.38) idx.push(v - 34, v - 1, v, v - 34, v, v - 33);
      }
    const geo = new T.BufferGeometry();
    geo.setIndex(idx);
    geo.setAttribute('position', new T.Float32BufferAttribute(pts, 3));
    geo.setAttribute('color', new T.Float32BufferAttribute(rgb, 3));
    geo.computeVertexNormals();
    shape(k, geo, milk);
    for (let j = 0; j < 68; j++) {
      const x = q.left + 0.5 * (q.right - q.left) * (1 + Math.sin(j * 3.47)),
        z = q.top + 0.5 * (q.bottom - q.top) * (1 + Math.cos(j * 2.612));
      const d = clearance([q.path], x, z);
      if (d > 0.34 && d < 0.82) lump(k, grey[j % 4], x, -0.32, z, 0.44, 0.69, 0.54, j);
      if (d < -0.42) cyl(k, j % 3 ? 0xb17952 : 0xe7ae78, x, -0.036, z, 0.19, 0.21, 0.03, 6).scale.z = 0.54;
    }
    const [x, z, r] = q.path[2],
      a = group(k, x, 0, z + r + 0.023);
    if (q.name === 'Проявочная') {
      for (const s of sides) picket(a, 1.54 * s, 0, 1.62);
      tube(
        a,
        dark,
        [
          [-1.53, 1.48, 0],
          [0, 1.39, 0],
          [1.53, 1.48, 0],
        ],
        0.021,
      );
      for (let i = 0; i < 5; i++) {
        const n = group(a, i * 0.57 - 1.11, 1.39, 0.076);
        n.rotation.z = 0.182 * Math.cos(i);
        box(n, milk, 0, -0.31, 0, 0.49, 0.59, 0.049);
        box(n, i % 2 ? teal : 0x884953, 0, -0.27, 0.036, 0.394, 0.364, 0.023);
        ell(n, gold, -0.086, -0.21, 0.06, 0.098, 0.098, 0.018);
        box(n, wood, 0, 0, 0.011, 0.04, 0.16, 0.084);
      }
    } else if (q.name === 'Навес у парома') {
      for (const s of sides) picket(a, s * 1.5, 0, 2.24);
      for (let i = -4; i <= 4; i++)
        box(a, i % 2 ? 0xc55334 : milk, 0.414 * i, 2.26, 0, 0.416, 0.094, 1.86).rotation.x = 0.12;
      box(a, wood, 0, 0.52, 0, 2.91, 0.132, 0.52);
    } else if (q.name === 'Медная коса' || q.name === 'Птичья отмель') {
      for (const s of sides) {
        for (let j = 0; j < 3; j++)
          lump(a, j % 2 ? wood : sun, s * (1 + j * 0.21), 0.124 - 0.081 * j, 0, 0.44, 0.195, 0.339, j);
        for (let j = 0; j < 3; j++) ell(a, milk, s * (1.09 + j * 0.138), 0.346, 0.01, 0.147, 0.21, 0.135);
      }
    } else if (q.name === 'Станционный пляж' || q.name === 'Горячий ключ') {
      for (const s of sides) {
        picket(a, s * 1.17, 0, 0.94);
        ring(a, s < 0 ? red : gold, s * 1.17, 0.617, 0.13, 0.246, 0.076);
      }
      for (let j = 0; j < 3; j++) box(a, 0xd99054, 0, 0.075 + j * 0.121, 0, 1.91, 0.094, 0.341);
    } else {
      for (let j = 0; j < 4; j++) {
        const b = j * 0.63 - 0.95;
        cyl(a, j % 2 ? wood : sun, b, 0.357, 0, 0.325, 0.28, 0.753, 9);
        for (const y of [0.133, 0.591]) cyl(a, dark, b, y, 0, 0.316, 0.311, 0.083);
        cyl(a, q.y ? gold : ink, b, 0.757, 0, 0.29, 0.298, 0.078);
      }
    }
    bake(k);
    if (k.children[0]) k.children[0].geometry.computeBoundingSphere();
  }
}
