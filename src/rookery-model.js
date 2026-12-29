import * as T from 'three';
import { group, bake, box, cyl, shape, ell, ring, tube, glow, red, gold, milk, ink } from './shapes.js';
import { shoreline } from './bank.js';
import { clearance } from './shore.js';
import { footing } from './terrain.js';
import {
  islandEdge,
  islandHeight,
  islandPaths,
  nest,
  pole,
  tip,
  trailProgress,
  windSock,
} from './rookery.js';

const basalt = [0x65576c, 0x806578, 0x786877, 0x937765];
const pebble = new T.DodecahedronGeometry(1, 0);
function stone(p, c, x, y, z, w, h, d) {
  const b = shape(p, pebble, c, x, y, z);
  b.rotation.set(0.16 * Math.sin(x * 3), x + z, 0.09 * Math.sin(z * 1.35));
  b.scale.set(w, h, d);
  return b;
}
const tracks = [
  [
    [30.7, 19.55, 1.73],
    [33.5, 19.8, 1.33],
    [37.34, 19.4, 1.54],
    [40.73, 19.11, 1.56],
    ...islandPaths[0].map(([x, z, r]) => [x, z, r * 0.65]),
  ],
  [
    [38, 13.4, 1.76],
    [37.7, 16.76, 1.21],
    [37.34, 19.4, 1.54],
    [37.92, 23.5, 1.48],
    ...islandPaths[2].map(([x, z, r]) => [x, z, r * 0.73]),
  ],
  [
    [33.9, 17.05, 1.33],
    [34.14, 19.24, 0.88],
    [36, 22.6, 1.17],
    [38.52, 22.62, 0.86],
    [41.5, 23.05, 1.19],
    [43.31, 22.07, 1.34],
    ...islandPaths[1].slice(1).map(([x, z, r]) => [x, z, r * 0.68]),
  ],
  [
    [37.89, 18.75, 1.1],
    [41.3, 16.94, 1.3],
    [42, 16.95, 1.13],
    [41.75, 19.6, 1.12],
    [41.26, 22.88, 1.19],
  ],
];
function tuft(p, x, z, i, size) {
  const k = group(p, x, islandHeight(x, z) - 0.057, z);
  k.rotation.y = 0.35 * Math.cos(x * 3.1);
  k.scale.setScalar(size);
  for (const side of [-1, 0, 1]) {
    const h = 0.29 + 0.139 * Math.cos(3.28 * side + i);
    cyl(k, side ? 0x587539 : 0x90973a, side * 0.084, h * 0.52, 0, 0.012, 0.046, h + 0.056, 4).rotation.z =
      -0.49 * side - 0.22;
    if (i % 3 === 0)
      stone(k, i % 2 ? 0xff906a : 0xffe6ad, 0.18 * side + 0.05, h + 0.013, 0, 0.092, 0.068, 0.083);
  }
}
function spit(p, tree) {
  // One clipped mesh connects both ends of the old beach. Swells in
  // the turf stop before the two bridge joints so the boards sit flush.
  shoreline(p, 30, 12.6, 0.295, 0.295, 82, 62, (x, z, i, j) => {
    const n = 0.099 * Math.sin(x * 2.9 - z * 1.65) + 0.076 * Math.sin(z * 4.74 + x * 1.31);
    const v = islandEdge(x, z),
      path = clearance(tracks, x, z) + n;
    const joint = (x < 31.6 && Math.abs(z - 19.55) < 2) || (z < 14.47 && Math.abs(x - 38) < 2);
    const edge = v - (joint ? 0.83 : 0.598) + n;
    const surface =
      path < -0.19
        ? z > 25
          ? 0xe1ac6d
          : 0xd59956
        : path < 0.055
          ? 0xd4a656
          : path < 0.32
            ? 0xb7a04a
            : v < 0
              ? 0x90973e
              : 0x838436;
    return [
      edge,
      islandHeight(x, z) - (joint ? 0.047 : 0.012),
      surface,
      0.955 + 0.076 * Math.sin(i * 2.51 + j * 3.64),
    ];
  });
  for (const [x, z, h] of [
    [33.06, 14.49, 2.52],
    [33.86, 14.45, 1.68],
    [35.45, 14.42, 3.35],
    [40.52, 14.45, 2.71],
    [41.21, 14.44, 1.62],
    [43.07, 14.48, 2.02],
  ]) {
    tree(group(p, x, islandHeight(x, z) - 0.12, z), 0, 0, h);
  }
  for (let i = 0; i < 1300; i++) {
    const x = 42.2 + 11.5 * Math.sin(i * 3.4167),
      z = 21.99 + 8.64 * Math.cos(i * 1.718);
    const v = islandEdge(x, z);
    if ((x < 32.28 && Math.abs(z - 19.55) < 2.32) || (z < 14.8 && Math.abs(x - 38) < 2.32)) continue;
    if (v > 0.56 && v < 0.998 && (i % 2 || z < 15.2)) {
      const h = islandHeight(x, z),
        r = 0.35 + 0.17 * Math.sin(i * 2.97);
      stone(p, basalt[i % 4], x, 0.35 * h - 0.423, z, r * 1.26, h * 0.65 + 0.36 + r * 0.59, r);
    }
    if (v < 0.38 && v > -0.64 && clearance(tracks, x, z) > 0.18 && i % 4 !== 1)
      tuft(p, x, z, i, v < 0 ? 0.69 : 1.04);
    if (v < -0.18 && v > -3.62 && i % 6 === 1) {
      const c = clearance(tracks, x, z) > 0.01 ? 0xfdd8a0 : 0xb47c50;
      stone(p, c, x, islandHeight(x, z) - 0.019, z, 0.101 + 0.062 * Math.abs(Math.sin(i)), 0.057, 0.082);
    }
  }
  // Fan shells and three-toed tracks on the damp sand.
  for (const [x, z] of [
    [34.2, 15.77],
    [35.63, 20.23],
    [39.34, 22.58],
    [42.69, 21.92],
    [40.07, 15.27],
    [45.84, 17.73],
    [48.17, 23.74],
    [38.1, 26.67],
    [42.58, 27.28],
  ]) {
    const k = group(p, x, islandHeight(x, z) + 0.014, z);
    const a = footing({ x, z, yaw: 0 });
    k.rotation.set(a.pitch, 0, a.roll);
    k.rotateY(x);
    for (let i = -2; i <= 2; i++)
      stone(
        k,
        i % 2 ? 0xf2bc87 : milk,
        0.053 * i,
        0.012,
        0.02 * Math.abs(i),
        0.047,
        0.048,
        0.142,
      ).rotation.y = -0.28 * i;
    for (let i = 1; i <= 5; i++) {
      const step = group(k, i % 2 ? 0.28 : 0.41, 0.002, 0.25 * i);
      for (let j = -1; j < 2; j++)
        box(step, 0xb07445, 0.035 * j, 0, 0, 0.026, 0.008, 0.111).rotation.y = 0.657 * j;
    }
  }
  // Salvaged spars stay beyond the playable lip.
  for (const [x, z, a] of [
    [31.59, 16.3, 1.56],
    [34.4, 24.69, -0.08],
    [47.34, 14.84, 0.13],
    [46.9, 25.094, 0.222],
  ]) {
    const k = group(p, x, islandHeight(x, z), z);
    k.rotation.y = a;
    const beam = cyl(k, 0xb46839, 0, 0.099, 0, 0.115, 0.163, 1.79, 7);
    beam.rotation.z = 1.508;
    for (let j = -1; j < 2; j++)
      cyl(k, 0xffcb76, j * 0.078 - 0.311, 0.074, 0, 0.155, 0.155, 0.061, 9).rotation.z = 1.508;
    cyl(k, 0x874631, -0.23, 0.31, 0, 0.041, 0.087, 0.41, 7).rotation.z = -0.49;
    ring(k, red, 0.41, 0.202, 0, 0.295, 0.073).rotation.x = 1.24;
    for (const i of [-1, 1]) box(k, milk, 0.41 + i * 0.306, 0.202, 0, 0.159, 0.133, 0.137);
  }
  // The little clutch on the old beach still leaves the footpath free.
  for (const s of [-1, 1]) {
    const x = 40.24 + s * 0.91,
      z = 29.18;
    stone(p, basalt[s + 1], x, -0.21, z, 0.94, 0.46, 0.74);
    ring(p, 0xc3813e, x, 0.197, z, 0.41, 0.094).rotation.x = Math.PI / 2;
    for (let i = -1; i < 2; i++)
      stone(p, milk, x + 0.18 * i, 0.304, z + 0.077 * Math.cos(i * 3), 0.119, 0.155, 0.132);
  }
}
function weave(p) {
  const k = group(p, nest.x, islandHeight(nest.x, nest.z), nest.z);
  cyl(k, 0x703529, 0, 0.138, 0, 0.86, 0.744, 0.411, 14);
  for (let i = 0; i < 4; i++) {
    const hoop = ring(
      k,
      [0x9a4c26, 0xcd8035, 0xb0642e, 0xe29d44][i],
      0,
      0.066 + 0.119 * i,
      0,
      0.781 + 0.037 * i,
      0.112,
    );
    hoop.rotation.x = Math.PI / 2 + Math.cos(i * 3.38) * 0.035;
  }
  for (let i = 0; i < 28; i++) {
    const a = (i * Math.PI) / 14,
      b = group(k, 0.942 * Math.sin(a), 0.299, 0.942 * Math.cos(a));
    b.rotation.y = a;
    if (!(i % 2)) box(b, 0x8c4c2b, 0, -0.023, 0, 0.062, 0.479, 0.054).rotation.x = 0.296;
    const straw = box(
      b,
      i % 3 ? 0xffcb69 : 0xa3552e,
      0,
      0.186 + 0.056 * Math.sin(i * 2.53),
      0,
      0.41,
      0.054,
      0.083,
    );
    straw.rotation.z = 0.32 * Math.sin(i * 2.1);
    straw.rotation.y = 0.298 * Math.cos(i * 4.1);
  }
}
// A split vane painted across the sloping turf. Transform each stroke
// separately, keeping both ends just above the ground.
function feather(p) {
  const k = group(p, tip.x, islandHeight(tip.x, tip.z) + 0.032, tip.z);
  const { pitch, roll } = footing({ ...tip, yaw: 0 });
  k.rotation.set(pitch, 0, roll);
  const v = group(k);
  v.rotation.y = 0.74;
  cyl(v, milk, 0, 0, 0, 0.031, 0.042, 1.42, 6).rotation.x = Math.PI / 2;
  for (const s of [-1, 1])
    for (let i = 0; i < 5; i++) {
      const w = [0.167, 0.241, 0.26, 0.226, 0.122][i];
      const q = ell(v, i === 4 ? 0x4c5376 : milk, s * w * 0.67, 0, 0.286 - i * 0.171, w, 0.055, 0.345);
      q.rotation.y = -s * 0.69;
    }
}
function windPost(p, moving) {
  const k = group(p, pole.x, islandHeight(pole.x, pole.z), pole.z);
  cyl(k, 0x77412c, 0, 1.39, 0, 0.055, 0.092, 2.96, 9);
  cyl(k, ink, 0, 0.13, 0, 0.148, 0.182, 0.34, 8);
  for (let i = 0; i < 3; i++) cyl(k, i === 1 ? red : milk, 0, 2.13 + i * 0.213, 0, 0.074, 0.078, 0.213, 9);
  ell(k, gold, 0, 2.96, 0, 0.247, 0.257, 0.244);
  const wind = group(moving);
  for (const a of [-1, 1])
    tube(
      wind,
      ink,
      [
        [0, 0, 0],
        [0.28, a * 0.177, 0],
        [0.465, a * 0.333, 0],
      ],
      0.016,
      4,
    );
  for (let i = 0; i < 5; i++) {
    const r = 0.332 - i * 0.042;
    cyl(wind, i % 2 ? milk : red, 0.621 + i * 0.31, 0, 0, r - 0.042, r, 0.311, 10).rotation.z = -Math.PI / 2;
  }
  return bake(wind);
}
function pawTrail(moving) {
  const k = new T.Group();
  ell(k, milk, 0, 0, -0.028, 0.137, 0.018, 0.112);
  for (const s of [-1, 0, 1]) ell(k, milk, s * 0.059, 0, 0.071 - 0.019 * s * s, 0.046, 0.017, 0.06);
  const mesh = bake(k).children[0];
  const marks = new T.InstancedMesh(mesh.geometry, new T.MeshBasicMaterial({ color: 0xffeb9c }), 96);
  marks.frustumCulled = false;
  moving.add(marks);
  const stamp = new T.Object3D();
  let end,
    skip = -1;
  return (g) => {
    const path = g.port.flight.path,
      u = trailProgress(g);
    marks.visible = u < 1;
    if (!marks.visible) return;
    const last = path.at(-1);
    let first = 1;
    while (first < path.length && path[first].s < last.s * u) first++;
    if (last === end && first === skip) return;
    end = last;
    skip = first;
    marks.count = 0;
    for (let i = first; i < path.length; i++) {
      const { x, z } = path[i],
        a = path[i - 1];
      const { pitch, roll, y } = footing({ x, z, yaw: 0 });
      stamp.position.set(x, y + 0.027, z);
      stamp.rotation.set(pitch, 0, roll);
      stamp.rotateY(Math.atan2(x - a.x, z - a.z));
      stamp.translateX(i % 2 ? 0.076 : -0.076);
      stamp.updateMatrix();
      marks.setMatrixAt(marks.count++, stamp.matrix);
    }
    marks.instanceMatrix.needsUpdate = true;
  };
}
export function rookeryModel(root, moving, tree) {
  const land = group(root);
  spit(land, tree);
  weave(land);
  feather(land);
  const wind = windPost(land, moving);
  bake(land);
  const trail = pawTrail(moving);
  const light = glow(moving, tip.x, islandHeight(tip.x, tip.z) + 0.25, tip.z, 2.45);
  return (g, t) => {
    const w = windSock(t, g);
    wind.position.set(w.x, w.y, w.z);
    wind.rotation.set(0, w.yaw, w.pitch, 'YXZ');
    trail(g);
    light.visible = g.port.flight.phase === 'drawing';
    light.material.opacity = 0.58 + 0.24 * Math.cos(4.4 * t);
  };
}
