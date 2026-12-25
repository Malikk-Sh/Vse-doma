import * as T from 'three';
import { bake, box, cyl, glow, group, ink, milk, prism, red, ring } from './shapes.js';
import { tau } from './motion.js';

// One indexed mesh for all the broken crests, including their reflections.
// Each stroke has two banks. The centre moves with the surge while the width
// changes independently, leaving the outline of each stone irregular.
function strokes(scene, opacity) {
  const pos = [],
    rgb = [],
    index = [],
    curves = [];
  const geom = new T.BufferGeometry();
  const mesh = new T.Mesh(
    geom,
    new T.MeshBasicMaterial({
      vertexColors: true,
      transparent: true,
      depthWrite: false,
      side: T.DoubleSide,
      opacity,
    }),
  );
  mesh.frustumCulled = false;
  scene.add(mesh);
  const col = new T.Color();
  function add(color, y, size, n, drift, point) {
    const base = pos.length / 3,
      seed = base * 18.464;
    col.setHex(color);
    for (let i = 0; i <= n; i++) {
      const u = i / n,
        a = base + i * 2;
      const [x, z, nx, nz] = point(u);
      const f = Math.sin(Math.PI * u);
      const halfWidth = size * f * (0.78 + 0.22 * Math.sin(71 * u + seed));
      curves.push({ x, z, nx, nz, halfWidth, drift, phase: seed + u * 3.1 });
      pos.push(x, y, z, x, y, z);
      rgb.push(col.r, col.g, col.b, col.r, col.g, col.b);
      if (i) index.push(a - 2, a - 1, a, a, a - 1, a + 1);
    }
  }
  function finish() {
    const coords = new T.Float32BufferAttribute(pos, 3).setUsage(T.DynamicDrawUsage);
    geom.setAttribute('position', coords);
    geom.setAttribute('color', new T.Float32BufferAttribute(rgb, 3));
    geom.setIndex(index);
    return (t, alpha = 1, rise = 0) => {
      mesh.position.y = rise;
      mesh.visible = alpha > 0.002;
      if (!mesh.visible) return;
      mesh.material.opacity = opacity * alpha;
      for (let i = 0; i < curves.length; i++) {
        const { x, z, nx, nz, halfWidth, drift, phase } = curves[i];
        const rise = Math.sin(t * 1.67 + phase);
        const w = halfWidth * (0.84 + 0.48 * Math.sin(2.82 * t + phase * 1.13));
        const l = drift * rise - w,
          r = l + 2 * w;
        const k = i * 6;
        coords.array[k] = x + nx * l;
        coords.array[k + 2] = z + nz * l;
        coords.array[k + 3] = x + nx * r;
        coords.array[k + 5] = z + nz * r;
      }
      coords.needsUpdate = true;
    };
  }
  return { add, finish };
}
function skiff(scene) {
  const boat = group(scene, -7.496, -0.54, 6.228);
  const hull = [
    [-0.41, 1.31],
    [-0.532, 0.481],
    [-0.451, -0.733],
    [-0.274, -1.23],
    [0.016, -1.71],
    [0.274, -1.23],
    [0.451, -0.733],
    [0.532, 0.481],
    [0.41, 1.31],
  ];
  for (const [color, y, thick, scale] of [
    [0x823939, -0.067, 0.32, 0.88],
    [red, 0.151, 0.22, 1],
    [milk, 0.292, 0.107, 1.04],
    [0x674240, 0.361, 0.056, 0.897],
  ]) {
    const skin = prism(boat, color, hull, 0, y, 0, thick, 0.019);
    skin.rotation.x = Math.PI / 2;
    skin.scale.set(scale, scale, 1);
  }
  for (const z of [-0.792, 0.144, 0.92])
    box(boat, 0xd78c4a, 0, 0.427, z, 0.966 - z * z * 0.128, 0.054, 0.237, 0.013);
  const paddle = group(boat, -0.188, 0.455, 0.196);
  paddle.rotation.y = 0.27;
  cyl(paddle, 0xffcb76, 0, 0.043, 0, 0.028, 0.034, 1.81, 7).rotation.x = Math.PI / 2;
  box(paddle, 0xefb366, 0, 0.048, 0.848, 0.163, 0.04, 0.504, 0.019);
  cyl(boat, ink, 0, 0.676, -1.238, 0.034, 0.052, 0.63);
  cyl(boat, 0xffc445, 0, 0.976, -1.238, 0.105, 0.103, 0.188, 6);
  cyl(boat, ink, 0, 1.106, -1.238, 0.058, 0.133, 0.091, 6);
  ring(boat, 0xf6b869, 0.08, 0.496, 0.915, 0.155, 0.035).rotation.x = Math.PI / 2;
  bake(boat);
  glow(boat, 0, 1.003, -1.105, 1.18);
  return boat;
}
export function tide(scene, rocks) {
  const foam = strokes(scene, 0.76),
    lights = strokes(scene, 0.818);
  let seed = 28841;
  const rand = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  for (const { x, z, r } of rocks) {
    const a = rand() * tau;
    for (let j = 0; j < 4; j++) {
      const start = a + j * 1.57,
        span = 0.95 + rand() * 0.946;
      const radius = r + rand() * 0.107 + 0.034;
      foam.add(j % 2 ? 0xa2d3d4 : 0xf9eed6, -0.463, 0.098, 7, 0.077, (u) => {
        const angle = start + u * span,
          nx = Math.cos(angle),
          nz = Math.sin(angle);
        const rho = radius + 0.103 * rand();
        return [x + rho * nx, z + rho * nz * 0.94, nx, nz];
      });
    }
  }
  for (const [x, z, dx, dz] of [
    [-6.843, -4.58, 0, 9.8],
    [6.843, -4.58, 0, 9.8],
    [-6.85, 5.397, 13.7, 0],
    [-6.85, -4.623, 13.7, 0],
    [-6.85, -8.311, 13.7, 0],
  ]) {
    for (let j = 0; j < 12; j++) {
      const k = (j + 0.21 * rand()) / 12,
        nx = dz ? Math.sign(x) : 0,
        nz = dx ? (z < 0 && z > -6 ? -1 : 1) : 0;
      foam.add(j % 3 ? 0x9ed9d1 : 0xefecdc, -0.453, 0.079, 6, 0.093, (u) => {
        const f = k + u * 0.104,
          off = 0.047 + rand() * 0.116;
        return [x + f * dx + off * nx, z + f * dz + off * nz, nx, nz];
      });
    }
  }
  for (let i = 0; i < 179; i++) {
    const x = (rand() - 0.5) * 33,
      z = rand() * 29 - 17;
    if (Math.abs(x) < 6.57 && ((z > -4.46 && z < 5.24) || (z < -8.58 && z > -14.74))) continue;
    const len = 0.21 + rand() * 1.297;
    foam.add([0x4c9aab, 0xa0c9d4, 0x84b9b8][i % 3], -0.486, rand() * 0.036 + 0.019, 5, 0.075, (u) => [
      x + u * len,
      z + rand() * 0.065 - u * 0.174,
      0,
      1,
    ]);
  }
  for (const s of [-1, 1]) {
    for (let i = 0; i < 54; i++) {
      const x = s * (1.964 + (rand() - 0.5) * 0.873),
        z = -8.556 + rand() * 4.1;
      const len = 0.08 + rand() * 0.564;
      lights.add(i % 3 ? 0xff994a : 0xffee8e, -0.433, rand() * 0.063 + 0.019, 4, 0.087, (u) => [
        x + (u - 0.5) * len,
        z + rand() * 0.043,
        0.19,
        1,
      ]);
    }
  }
  for (let i = 0; i < 172; i++) {
    const x = -8 - 29 * rand(),
      z = (i % 2 ? 1 : -1) * (5.109 + rand() * 10.652);
    const len = 0.223 + rand() * 1.34;
    foam.add(i % 3 ? 0x84b9b8 : 0xe6e1d6, -0.482, 0.015 + rand() * 0.036, 5, 0.078, (u) => [
      x + len * u,
      z + rand() * 0.088 - u * 0.124,
      0,
      1,
    ]);
  }
  for (const x of [-27, -13.8]) {
    for (let i = 0; i < 34; i++) {
      const left = x - 5.73 + rand() * 11.344,
        depth = 5.162 + rand() * 0.32;
      foam.add(i % 3 ? 0xffddb9 : 0xe9f9f8, -0.491, 0.024 + rand() * 0.048, 6, 0.138, (u) => [
        left + u * (0.21 + rand() * 0.517),
        depth + rand() * 0.048,
        0,
        1,
      ]);
    }
  }
  const boat = skiff(scene);
  const wash = foam.finish(),
    shimmer = lights.finish();
  return (time, dusk, rise = 0, inside = false) => {
    boat.visible = !inside;
    wash(time, inside ? 0 : 1 - 0.28 * dusk, rise);
    shimmer(time, inside ? 0 : 0.36 + 0.64 * dusk, rise);
    boat.position.y = rise - 0.523 + 0.071 * Math.sin(time * 1.58);
    boat.rotation.set(
      0.058 * Math.sin(time * 1.116),
      -0.209 + 0.065 * Math.sin(time * 0.728),
      0.083 * Math.cos(time * 1.733),
    );
  };
}
