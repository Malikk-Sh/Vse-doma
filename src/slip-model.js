import * as T from 'three';
import { group, shape, box, cyl, ring, ell, tube, bake, milk, ink, gold, red } from './shapes.js';
import { hullPanels } from './barge.js';
import { gull } from './cast.js';
import { villager } from './harbour-life.js';
import { launchPose } from './launch.js';
import { shipPoint } from './living-shore.js';

const sides = [-1, 1],
  tar = 0x552f2b,
  pine = 0xbd7141,
  brass = 0xf5a333,
  rope = 0xf3cb8b;
const axis = new T.Vector3(0, 1, 0),
  other = new T.Vector3();
export function spar(p, color, r) {
  const b = cyl(p, color, 0, 0, 0, r, r, 1, 7);
  return (a, v) => {
    const d = other.set(...v).sub(b.position.set(...a));
    b.scale.y = Math.max(0.001, d.length());
    b.position.addScaledVector(d, 0.5);
    b.quaternion.setFromUnitVectors(axis, d.normalize());
  };
}
function timberHull(boat) {
  hullPanels((c, v) => {
    const g = new T.BufferGeometry();
    g.setAttribute('position', new T.Float32BufferAttribute(v.flat(), 3));
    g.setIndex([0, 1, 2, 0, 2, 3]);
    g.computeVertexNormals();
    shape(boat, g, c);
  });
  tube(
    boat,
    pine,
    [
      [-0.25, 2.1, 0],
      [-0.17, 1.54, 0],
      [0.22, 1.04, 0],
      [1.08, 0.87, 0],
    ],
    0.064,
    8,
  );
  ring(boat, brass, -0.178, 1.551, 0, 0.142, 0.051);
  for (const s of sides) {
    for (const [x, y, z] of [
      [0.42, 1.77, 0.4],
      [5.92, 1.425, 0.86],
    ]) {
      cyl(boat, ink, x, y + 0.07, z * s, 0.046, 0.054, 0.21);
      box(boat, ink, x, y + 0.174, z * s, 0.28, 0.061, 0.092);
    }
    for (let j = 0; j < 4; j++) cyl(boat, tar, 2.43 + j * 0.864, 1.53, 0.985 * s, 0.026, 0.037, 0.394, 7);
    tube(
      boat,
      pine,
      [
        [2.41, 1.759, 1.026 * s],
        [3.52, 1.723, 1.135 * s],
        [5.04, 1.68, 1.034 * s],
      ],
      0.038,
      6,
    );
    for (const x of [3.1, 5.04]) {
      tube(
        boat,
        rope,
        [
          [x - 0.098, 1.72, s * 1.065],
          [x, 1.302, s * 1.196],
          [x, 1.03, s * 1.212],
        ],
        0.023,
        4,
      );
      ring(boat, ink, x, 0.849, s * 1.198, 0.221, 0.081);
    }
    for (let i = 0; i < 5; i++)
      ell(boat, brass, 0.55 + i * 0.205, 1.435 - i * 0.049, s * (0.554 + i * 0.102), 0.041, 0.051, 0.041);
  }
  // Short wheelhouse and lobster-coloured life ring. Leave the band unobstructed.
  box(boat, 0x437471, 3.98, 1.599, 0, 1.61, 0.453, 1.583);
  box(boat, 0xffd99d, 3.98, 1.943, 0, 1.563, 0.627, 1.513);
  for (const s of sides) {
    for (const a of sides) {
      box(boat, 0x234260, 3.98 + s * 0.787, 2.029, a * 0.334, 0.042, 0.376, 0.544);
      box(boat, 0x25445d, 3.98 + a * 0.349, 2.029, s * 0.765, 0.554, 0.368, 0.047);
      box(boat, 0x6da1a7, 3.87 + a * 0.349, 2.08, s * 0.794, 0.192, 0.208, 0.016).rotation.z = -0.307;
    }
  }
  box(boat, 0x733738, 3.94, 2.35, 0, 1.978, 0.168, 1.859, 0.036);
  cyl(boat, ink, 4.55, 2.735, 0, 0.144, 0.158, 0.661, 10);
  cyl(boat, red, 4.55, 2.978, 0, 0.164, 0.164, 0.202, 10);
  cyl(boat, milk, 4.55, 2.924, 0, 0.166, 0.166, 0.077, 10);
  cyl(boat, gold, 3.246, 2.517, 0, 0.076, 0.114, 0.28, 9);
  for (let i = 0; i < 8; i++) {
    ring(boat, i % 2 ? milk : red, 4.341, 1.896, 0.863, 0.267, 0.082, Math.PI * 0.25).rotation.z =
      i * Math.PI * 0.25;
  }
  for (let i = 0; i < 3; i++)
    ring(boat, rope, 5.68, 1.459 + 0.067 * i, 0.12, 0.343, 0.049).rotation.x = -Math.PI * 0.5;
  box(boat, 0x865137, 2.379, 1.492, 0, 0.596, 0.145, 1.388);
  bake(boat);
}
function gantry(g) {
  // The lower half of the launching cradle disappears into the inlet.
  for (let i = 0; i < 11; i++) {
    const x = 2.84 + i * 0.54,
      h = 0.42 - Math.max(0, x - 5.06) * 0.23;
    box(g, i % 2 ? tar : 0x784132, x, h - 0.115, 0, 0.23, 0.234, 2.58);
    if (i % 2 === 0) for (const s of sides) cyl(g, tar, x, h - 0.68, s * 1.05, 0.112, 0.145, 1.46, 7);
  }
  for (const s of sides) {
    box(g, pine, 3.888, 0.483, s * 0.655, 2.623, 0.178, 0.232);
    box(g, pine, 6.795, 0.109, s * 0.655, 3.331, 0.178, 0.235).rotation.z = -0.228;
    for (const x of [2.91, 4.9]) {
      box(g, tar, x, 0.435, s * 1.027, 0.255, 0.681, 0.19).rotation.x = -s * 0.413;
      box(g, brass, x, 0.754, s * 0.982, 0.313, 0.088, 0.228);
    }
  }
  box(g, tar, 3.782, 0.394, 1.619, 1.92, 0.201, 0.937);
  for (let i = 0; i < 6; i++)
    box(g, i % 2 ? pine : 0xbb793f, 3.003 + i * 0.309, 0.529, 1.67, 0.303, 0.124, 0.931);
  // Worn tarred posts and an eye for the spring line.
  cyl(g, tar, 5.243, 0.121, -1.337, 0.135, 0.199, 1.842, 9);
  cyl(g, milk, 5.243, 0.854, -1.337, 0.14, 0.146, 0.11, 9);
  ring(g, brass, 5.213, 0.732, -1.48, 0.117, 0.037);
  bake(g);
}
export function buildSlip(root, moving) {
  const p = shipPoint(0),
    cradle = group(root, p.x, 0, p.z),
    event = group(moving, p.x, 0, p.z);
  cradle.rotation.y = event.rotation.y = -Math.atan2(0.303, 0.953);
  gantry(cradle);
  const boat = group(event);
  timberHull(boat);
  const latch = group(event, 3.367, 0.814, 1.034);
  box(latch, 0xb35124, 0, 0.048, 0, 0.428, 0.344, 0.328);
  box(latch, gold, 0, 0.123, 0, 0.192, 0.277, 0.341);
  ring(latch, ink, 0, 0.14, 0.213, 0.096, 0.024);
  bake(latch);
  const marks = group(event);
  for (const s of sides)
    for (let i = 0; i < 2; i++) {
      const x = i ? 6.795 : 3.888;
      box(marks, 0x382f37, x, i ? 0.209 : 0.578, s * 0.655, i ? 3.311 : 2.527, 0.018, 0.137).rotation.z = i
        ? -0.228
        : 0;
      box(
        marks,
        0x91aea2,
        x,
        i ? 0.224 : 0.593,
        s * 0.655 + 0.015,
        i ? 0.856 : 1.393,
        0.014,
        0.025,
      ).rotation.z = i ? -0.228 : 0;
    }
  bake(marks);
  const line = [spar(event, rope, 0.027), spar(event, rope, 0.027)];
  const warden = villager(event, 'signal');
  warden.root.position.set(3.43, 0.596, 1.62);
  warden.root.scale.setScalar(0.851);
  const pet = gull(event);
  pet.root.scale.setScalar(0.857);
  const wash = group(event);
  for (let i = 0; i < 19; i++) {
    const a = i * 2.39;
    const o = ell(
      wash,
      i % 3 ? milk : 0x91e6db,
      Math.sin(a),
      0,
      Math.cos(a),
      0.21 + (i % 4) * 0.065,
      0.078,
      0.049,
    );
    o.rotation.y = a;
  }
  bake(wash);
  const froth = group(event);
  for (const s of sides)
    for (let i = 0; i < 13; i++)
      ell(
        froth,
        0xd4e8d9,
        0.61 + i * 0.404,
        0,
        s * (0.37 + 0.689 * Math.sin((i + 1) * 0.201)),
        0.13 + (i % 4) * 0.073,
        0.028,
        0.066,
      );
  bake(froth);
  return (g, t) => {
    const q = launchPose(g, t);
    boat.position.set(q.travel, q.y, 0);
    boat.rotation.x = q.roll;
    warden.update(t, Math.PI - 0.54 * q.free, q.free, 0, 1 - q.free);
    warden.root.rotation.x = -(0.41 * (1 - q.free));
    latch.position.set(3.367, 0.814 + q.free * 0.52, 1.034 + q.free * 0.245);
    latch.rotation.x = q.free * 1.77;
    marks.visible = q.travel > 0.43;
    const b = [q.travel + 0.42, q.y + 1.94, -0.4];
    const bend = [(b[0] + 5.243) * 0.5, Math.max(q.sea + 0.042, q.y + 0.7 - 0.39 * (1 - q.wet)), -1.76];
    line[0]([5.243, 0.943, -1.337], bend);
    line[1](bend, b);
    pet.root.position.set(q.gull.s, q.gull.y, q.gull.u);
    pet.root.rotation.y = -1.98 + 0.124 * Math.sin(2.14 * t);
    pet.flap(t, q.gull.wing > 0.04);
    wash.visible = q.wave > 0 && q.wave < 1;
    wash.position.set(9.6, q.sea + 0.08, 0);
    wash.scale.set(1.48 + q.wave * 2.3, 1 - q.wave, 0.88 + q.wave * 2.08);
    froth.visible = q.wet > 0;
    froth.position.set(q.travel, q.sea + 0.038, 0);
    froth.scale.z = 0.92 + 0.051 * Math.sin(t * 2.76);
  };
}
