import * as T from 'three';
import { bakerPose, exchange } from './market.js';
import { ink, milk, gold, group, ell, cyl, box, prism, ring, tube, shade, bake, glow } from './shapes.js';
import { beat, bootPose, landing, smooth, styles, walking } from './motion.js';
import { clamp, WINDUP, mix } from './game.js';

const shoe = 0x343645,
  sole = 0x17203e,
  toast = 0xbf6536;
const design = {
  bakery: {
    width: 2.12,
    depth: 1.52,
    height: 1.43,
    rise: 0.855,
    wall: 0xe6972f,
    roof: 0x336065,
    trim: 0x6a3d24,
  },
  kiosk: {
    width: 1.46,
    depth: 1.27,
    height: 1.12,
    rise: 0.42,
    wall: 0x67a299,
    roof: 0x426964,
    trim: 0x365450,
  },
  bath: { width: 2.06, depth: 1.55, height: 1.4, rise: 0.51, wall: 0xcb4431, roof: 0x61443a, trim: 0x863527 },
};
function windowFrame(p, x, y, z, w, h, lit = false) {
  box(p, 0x603827, x, y, z, w, h, 0.067, 0.022);
  box(p, lit ? 0xffdf77 : 0x234a63, x, y, z + 0.04, w - 0.115, h - 0.118, 0.06);
  box(p, 0x663827, x, y, z + 0.074, 0.032, h, 0.02);
  box(p, 0x663827, x, y, z + 0.074, w, 0.034, 0.02);
}
function awning(p, width, y, z, n, c) {
  for (let i = 0; i < n; i++) {
    const x = ((i - (n - 1) / 2) * width) / n,
      color = i % 2 ? milk : c;
    box(p, color, x, y, z + 0.179, width / n + 0.005, 0.095, 0.447, 0.014).rotation.x = 0.39;
    box(p, color, x, y - 0.119, z + 0.365, width / n + 0.002, 0.18, 0.082, 0.038);
  }
}
function bakery(p, z, h, upper) {
  box(p, 0x743c31, 0.387, 0.633, z, 1.173, 0.91, 0.08, 0.04);
  box(p, 0x47283a, 0.387, 0.63, z + 0.044, 1.062, 0.77, 0.041);
  box(p, toast, 0.387, 0.285, z + 0.122, 1.206, 0.131, 0.339, 0.035);
  for (const x of [0.127, 0.657]) {
    ell(p, 0xf7932c, x, 0.419, z + 0.155, 0.48, 0.257, 0.311);
    for (const s of [-1, 1])
      ell(p, 0xffcb69, x + s * 0.06, 0.51, z + 0.195, 0.052, 0.065, 0.132).rotation.y = -0.3;
  }
  box(p, 0x67332b, -0.614, 0.632, z, 0.809, 1.24, 0.074, 0.03);
  box(p, 0x332037, -0.614, 0.606, z + 0.062, 0.704, 1.18, 0.056);
  const canopy = group(p, 0.388, 0, 0);
  awning(canopy, 1.218, 1.14, z, 7, 0xeb6b24);
  windowFrame(p, 0, h + 0.179, z + 0.009, 0.412, 0.49, false);
  box(p, 0xbb5a2c, -0.65, h + 0.662, -0.4, 0.327, 0.87, 0.331, 0.025);
  box(p, 0xf5bd77, -0.65, h + 1.068, -0.4, 0.412, 0.153, 0.422, 0.021);
  box(p, 0x664334, -0.65, h + 1.148, -0.4, 0.252, 0.017, 0.24);
  // A hanging pretzel is readable even when the bakery walks off sideways.
  const brace = group(p, 1.019, 1.42, 0.52);
  box(brace, 0x553229, 0.288, 0, 0, 0.76, 0.072, 0.07);
  box(brace, 0xd7a24e, 0.665, 0, 0, 0.057, 0.121, 0.106);
  const hanger = group(upper, 1.475, 1.42, 0.52);
  box(hanger, ink, 0, -0.143, 0, 0.043, 0.297, 0.035);
  const pastry = group(hanger, 0, -0.457, 0);
  pastry.scale.setScalar(1.17);
  tube(
    pastry,
    0xe98129,
    [
      [-0.118, 0.139, 0],
      [0.208, -0.008, 0],
      [0, -0.146, 0],
      [-0.211, -0.014, 0],
      [-0.155, 0.155, 0],
      [0.124, -0.046, 0],
      [0.153, 0.143, 0],
      [-0.105, -0.032, 0],
    ],
    0.052,
    28,
  );
  for (const x of [-0.141, 0, 0.141])
    ell(pastry, 0xffe6a3, x, x ? -0.067 : -0.123, 0.041, 0.039, 0.037, 0.034);
  const float = group(p, -1.16, 0.65, 0.56);
  cyl(float, 0x684932, 0, 0.321, 0, 0.018, 0.018, 0.38);
  cyl(float, milk, 0, 0.031, 0, 0.065, 0.132, 0.247, 8);
  cyl(float, 0xe04525, 0, -0.179, 0, 0.132, 0.049, 0.17, 8);
  return bake(hanger);
}

function papers(p, x, y, z, w, tilt = 0) {
  const page = group(p, x, y, z);
  page.rotation.z = tilt;
  page.scale.setScalar(w);
  box(page, 0xffedcd, 0, 0, 0, 1, 1.22, 0.12);
  box(page, 0xb94630, 0, 0.366, 0.066, 0.84, 0.127, 0.027);
  box(page, 0x5c7e77, -0.195, 0.031, 0.066, 0.42, 0.297, 0.029);
  for (let i = 0; i < 5; i++) {
    const col = i < 2;
    box(page, 0x675959, col ? 0.246 : 0, 0.14 - i * 0.148, 0.066, col ? 0.311 : 0.78, 0.058, 0.027);
  }
}
function vane(upper, h) {
  const fish = group(upper, 0, h, 0.02);
  cyl(fish, 0xa86631, 0, -0.134, 0, 0.028, 0.026, 0.33);
  prism(
    fish,
    0xf3a234,
    [
      [-0.333, 0],
      [-0.153, 0.125],
      [0.111, 0.083],
      [0.218, 0],
      [0.103, -0.081],
      [-0.125, -0.099],
    ],
    0,
    0,
    0,
    0.062,
    0.007,
  );
  prism(
    fish,
    0xe97a30,
    [
      [0.146, 0.006],
      [0.35, 0.122],
      [0.314, 0],
      [0.37, -0.128],
    ],
    0,
    0,
    0,
    0.048,
    0.008,
  );
  for (const s of [-1, 1]) ell(fish, ink, -0.172, 0.028, 0.032 * s, 0.057, 0.058, 0.033);
  return bake(fish);
}

function booth(p, z) {
  box(p, 0x174557, 0, 0.546, z, 1.17, 0.77, 0.053, 0.025);

  for (const x of [-0.263, 0.263]) papers(p, x, 0.453, z + 0.105, 0.437, x * 0.238);
  box(p, 0xfbbc57, 0, 0.822, z + 0.039, 1.008, 0.126, 0.041);
  box(p, 0x03877e, 0, 0.18, z + 0.074, 1.32, 0.132, 0.229, 0.02);
}
function bath(p, z, h, upper) {
  for (let i = -5; i <= 5; i++)
    box(p, i % 2 ? 0xb1382b : 0xe75633, i * 0.184, 0.702, z - 0.003, 0.154, 1.355, 0.019);
  for (let i = 0; i < 8; i++) {
    const a = (i * Math.PI) / 4;
    ell(
      p,
      0xcd722e,
      -0.45 + Math.cos(a) * 0.292,
      0.772 + Math.sin(a) * 0.292,
      z + 0.123,
      0.046,
      0.046,
      0.028,
    );
  }
  box(p, 0x9a3e35, 0.445, 0.545, z, 0.71, 1.133, 0.06);
  box(p, 0xbf5235, 0.445, 0.527, z + 0.035, 0.563, 1.051, 0.045);
  ell(p, gold, 0.572, 0.544, z + 0.085, 0.089, 0.092, 0.084);
  ring(p, milk, -0.45, 0.772, z + 0.057, 0.289, 0.069);
  ell(p, 0xffbd36, -0.45, 0.772, z + 0.019, 0.55, 0.55, 0.069);
  box(p, 0x954225, -0.45, 0.772, z + 0.078, 0.03, 0.521, 0.02);
  box(p, 0x954225, -0.45, 0.772, z + 0.078, 0.541, 0.04, 0.021);
  box(p, 0xf99e3c, 0.446, 1.213, z + 0.021, 0.716, 0.334, 0.14, 0.037);
  for (const x of [0.258, 0.44, 0.62]) {
    tube(
      p,
      milk,
      [
        [x - 0.026, 1.114, z + 0.109],
        [x + 0.026, 1.192, z + 0.109],
        [x - 0.025, 1.281, z + 0.109],
      ],
      0.02,
      6,
    );
  }
  box(p, 0xdb3523, 0.472, h + 0.577, -0.25, 0.285, 0.729, 0.283, 0.02);
  box(p, 0xff6241, 0.472, h + 0.941, -0.25, 0.394, 0.153, 0.386, 0.017);
  box(p, 0x4d3025, 0.472, h + 1.021, -0.25, 0.25, 0.016, 0.25);
  box(p, 0x6a362d, 1.137, 1.172, 0.512, 0.337, 0.075, 0.09);
  const pail = group(upper, 1.265, 1.172, 0.512);
  ring(pail, 0x402934, 0, -0.234, 0, 0.243, 0.027, Math.PI);
  cyl(pail, 0xdd8138, 0, -0.439, 0, 0.259, 0.201, 0.424, 9);
  cyl(pail, 0x642c20, 0, -0.221, 0, 0.217, 0.217, 0.02, 9);
  for (const a of [-1, 1]) {
    const radius = 0.24 + a * 0.018;
    cyl(pail, 0x5e493e, 0, -0.441 + a * 0.137, 0, radius, radius, 0.06, 9);
  }
  const birch = group(pail, 0.045, -0.229, 0);
  birch.rotation.z = -0.466;
  cyl(birch, 0x6e3c2b, 0, 0.177, 0, 0.029, 0.035, 0.507, 6);
  for (let i = -2; i < 3; i++) {
    const leaf = ell(
      birch,
      i % 2 ? 0x77964d : 0x99ac49,
      i * 0.066,
      0.422 - Math.abs(i) * 0.041,
      0.051 * Math.sin(i * 2),
      0.129,
      0.341,
      0.149,
    );
    leaf.rotation.z = -0.245 * i;
  }
  return bake(pail);
}

function makePorch(upper, z) {
  const door = group(upper, -0.966, 0.018, z + 0.12);
  box(door, 0x377277, 0.351, 0.59, 0, 0.704, 1.18, 0.087, 0.023);
  windowFrame(door, 0.351, 0.809, 0.032, 0.528, 0.54);
  for (let i = 0; i < 3; ++i) box(door, 0x2a5459, 0.18 + i * 0.17, 0.28, 0.044, 0.028, 0.36, 0.02);
  ell(door, gold, 0.582, 0.485, 0.084, 0.116, 0.116, 0.108);
  bake(door);
  const tread = group(upper, -0.614, -0.013, z + 0.318);
  box(tread, 0x62382b, 0, 0, 0, 0.89, 0.129, 0.577, 0.019);
  box(tread, 0xea9d48, 0, 0.064, 0, 0.913, 0.062, 0.591, 0.017);
  box(tread, milk, 0, 0.019, 0.295, 0.827, 0.063, 0.033);
  for (const x of [-0.324, 0.324]) cyl(tread, ink, x, 0.099, 0.177, 0.027, 0.027, 0.012, 6);
  bake(tread);
  // Two little puffs of flour trace the downward accent even in silence.
  const flour = [-1, 1].map((s) => {
    const flecks = group(upper);
    for (let j = 0; j < 4; ++j)
      ell(
        flecks,
        milk,
        s * j * 0.107,
        0.06 + Math.sin(j * 3.93) * 0.07,
        j * 0.053,
        0.201 - j * 0.037,
        0.139 - j * 0.019,
        0.138,
      );
    return bake(flecks);
  });
  const glove = group(upper, 0.223, 0.702, z + 0.079);
  ell(glove, milk, 0.094, -0.033, 0.217, 0.214, 0.218, 0.61).rotation.y = 0.411;
  ell(glove, 0xffb06c, 0.226, -0.01, 0.539, 0.231, 0.247, 0.189);
  ell(glove, milk, 0.188, 0.086, 0.613, 0.172, 0.169, 0.157);
  bake(glove);
  return { door, tread, flour, glove };
}

// The shrinking chalk arc is attached to the addressed house. Its open
// end marks the remaining second-bark window, its tip the intended stride.
function windMark(root, radius) {
  const pivot = group(root, 0, 0.112, 0);
  const material = new T.MeshBasicMaterial({ color: 0xffedb0, side: T.DoubleSide });
  const pointer = new T.MeshBasicMaterial({
    color: 0xffedb0,
    transparent: true,
    depthTest: false,
    depthWrite: false,
  });
  const arc = new T.Mesh(new T.RingGeometry(radius - 0.05, radius, 64), material);
  arc.rotation.x = -Math.PI / 2;
  pivot.add(arc);
  const tip = group(pivot, 0, 0, radius + 0.126);
  for (const side of [-1, 1]) {
    const stroke = box(tip, pointer, 0.13 * side, 0, -0.08, 0.344, 0.022, 0.088);
    stroke.renderOrder = 2;
    stroke.castShadow = false;
    stroke.rotation.y = side * 0.595;
  }
  return (h) => {
    pivot.visible = h.mode === 'wind';
    if (!pivot.visible) return;
    pivot.rotation.y = Math.atan2(h.dx, h.dz) - root.rotation.y;
    const remaining = h.jump ? 1 : 1 - h.age / WINDUP;
    arc.rotation.z = Math.PI * (0.5 - remaining);
    arc.geometry.setDrawRange(0, 6 * Math.ceil(64 * remaining));
    tip.position.z = radius + 0.15 + 0.57 * smooth(h.age / WINDUP);
    material.color.setHex(h.jump ? 0xffb444 : 0xfff1ca);
    pointer.color.copy(material.color);
  };
}

export function makeHouse(scene, id) {
  const cfg = design[id],
    { width: w, depth: d, height: h, rise: r, wall, roof, trim } = cfg;
  const root = group(scene),
    upper = group(root),
    geometry = group(upper);
  root.scale.set(1.065, 1.14, 1.065);
  const z = d / 2;
  box(geometry, wall, 0, h / 2, 0, w, h, d, 0.045);
  prism(
    geometry,
    wall,
    [
      [-w / 2, 0],
      [0, r],
      [w / 2, 0],
    ],
    0,
    h - 0.028,
    0,
    d - 0.02,
  );
  const pitch = Math.atan2(r, w / 2);
  for (const s of [-1, 1]) {
    const len = Math.hypot(w * 0.5, r) + 0.24;
    const plank = box(geometry, roof, s * w * 0.277, h + r * 0.492, 0, len, 0.164, d + 0.359, 0.036);
    plank.rotation.z = -s * pitch;
    const side = group(geometry, s * (w * 0.5 + 0.002), 0, 0);
    side.rotation.y = (s * Math.PI) / 2;
    if (id === 'kiosk') papers(side, 0, 0.625, 0, 0.59);
    else windowFrame(side, 0, 0.79, 0, 0.728, 0.78, id !== 'bakery');
    for (const k of [-1, 1]) box(side, trim, k * (d / 2 - 0.055), h / 2, 0, 0.096, h, 0.052);
    for (let i = 1; i < 8; i++) box(side, trim, -d / 2 + (i * d) / 8, h / 2, 0.006, 0.009, h, 0.008);
    // Edge cap, ridge seams, lapped slate shingles.
    const roofer = group(geometry, s * w * 0.277, h + r * 0.492, 0);
    roofer.rotation.z = -s * pitch;
    const shade = id === 'bath' ? 0x835947 : id === 'kiosk' ? 0x50746a : 0x45646a;
    for (let i = 0; i < 5; i++) {
      const tx = (i - 2) * len * 0.2;
      for (let j = 0; j < 4; j++) {
        const tile = box(
          roofer,
          (i + j * 3) % 4 === 0 ? roof : shade,
          tx,
          0.085,
          (j - 1.5) * (d + 0.281) * 0.25,
          len * 0.21,
          0.031,
          (d + 0.272) * 0.25,
        );
        tile.rotation.z = s * 0.054;
      }
    }
    box(roofer, id === 'bath' ? 0xb97f55 : roof, 0, 0.013, (d + 0.37) * 0.5, len + 0.029, 0.18, 0.061, 0.013);
  }
  box(geometry, trim, 0, 0.041, 0, w + 0.022, 0.148, d + 0.04, 0.031);
  const peak = group(upper, 0, h + r + 0.16, 0.094);
  box(geometry, roof, 0, h + r + 0.067, 0, 0.176, 0.143, d + 0.427, 0.022);
  let prop;
  if (id === 'kiosk') {
    booth(geometry, z);
    box(geometry, 0x51736b, 0, h + r + 0.06, 0.02, 0.377, 0.264, 0.344, 0.02);
    cyl(geometry, 0x456664, 0, h + r + 0.296, 0.02, 0.038, 0.318, 0.24, 4).rotation.y = 0.785;
  }
  if (id === 'kiosk') prop = vane(upper, h + r + 0.661);
  if (id === 'bakery') prop = bakery(geometry, z, h, upper);
  if (id === 'bath') prop = bath(geometry, z, h, upper);
  bake(geometry);
  const shell = geometry.children[0];
  shell.material = shell.material.clone();
  shell.material.transparent = true;

  const feet = [];
  for (const fx of [-1, 1])
    for (const fz of [-1, 1]) {
      // The boot lifts independently of the telescopic wooden shin.
      const leg = group(root, fx * w * 0.34, 0, fz * d * 0.318);
      const shin = cyl(leg, 0xa96638, 0, 0, 0, 0.093, 0.083, 1, 7);
      const boot = group(leg);
      cyl(boot, shoe, 0, 0.252, 0, 0.165, 0.141, 0.359, 9);
      cyl(boot, id === 'bath' ? 0x7d3430 : 0x48475a, 0, 0.413, 0, 0.187, 0.178, 0.099, 9);
      cyl(boot, 0xb87a43, 0, 0.456, 0, 0.187, 0.183, 0.029, 9);
      box(boot, shoe, 0, 0.168, 0.104, 0.38, 0.28, 0.556, 0.11);
      box(boot, sole, 0, 0.048, 0.106, 0.4, 0.096, 0.585, 0.035);
      box(boot, 0xedaa54, fx * 0.17, 0.348, 0, 0.034, 0.099, 0.149);
      boot.rotation.y = 0.126 * fx;
      feet.push({ boot: bake(boot), shin, leg, fx, fz });
    }
  const shadeMesh = shade(root, w + 0.28, d + 0.529);
  const showWind = windMark(root, id === 'kiosk' ? 1.06 : 1.31);
  const porch = id === 'bakery' ? makePorch(upper, z) : null;
  const visor = group(upper, 0, 0.975, z);
  const paper = group(upper);
  if (id === 'kiosk') {
    awning(visor, 1.298, 0, 0, 1, milk);
    bake(visor);
  }
  if (id !== 'bath') {
    papers(paper, 0, 0, 0, 0.49);
    bake(paper);
  }
  const stack = id === 'bath' ? group(upper, 0.472, h + 1.018, -0.25) : group(upper, -0.65, h + 1.16, -0.4);
  // A lit window tells the player when the baker is home.
  const lamp = group(upper, 0, h + 0.179, z + 0.065);
  if (id === 'bakery') {
    box(lamp, 0xffdb71, 0, 0, 0.018, 0.295, 0.372, 0.012);
    glow(lamp, 0, 0.098, 0.15, 1.37);
  } else if (id === 'kiosk') {
    lamp.position.y -= 0.063;
    box(lamp, 0x634131, 0, 0, 0, 0.31, 0.312, 0.033, 0.015);
    box(lamp, 0xffdb71, 0, 0, 0.02, 0.238, 0.236, 0.021);
    glow(lamp, 0, 0.04, 0.143, 1.29);
  }
  // The bashful bathhouse draws a towel over the porthole on landing.
  const towel = group(upper, -0.45, 1.181, z + 0.167);
  if (id === 'bath') {
    box(towel, milk, 0, -0.416, 0, 0.735, 0.837, 0.078, 0.025);
    for (const sy of [-0.652, -0.727]) box(towel, 0x378592, 0, sy, 0.044, 0.737, 0.04, 0.021);
    for (let i = 0; i < 9; i++) box(towel, milk, -0.321 + i * 0.08, -0.864, 0.01, 0.036, 0.082, 0.041);
    bake(towel);
  }
  return {
    root,
    shell,
    stack,
    peak,
    update(house, t, phase, age, game) {
      if (!house) {
        root.visible = false;
        return;
      }
      root.visible = true;
      const a = house.age,
        m = house.mode,
        style = styles[id];
      const walk = walking(m),
        cycle = beat(house);
      const waiting = m === 'waiting';
      const closed = waiting && porch ? bakerPose(game) : null;
      const lift = closed?.lift ?? 1;
      const offer = exchange(house);
      // Waiting holds the entire bakery still except for the tread. The kiosk
      // already has its tenant, and keeps taking little impatient steps.
      const planted = m === 'safe' || (closed && !closed.lift);
      const impatient = waiting && id === 'kiosk';
      const swing = walk ? Math.sin(cycle) : impatient ? 0.34 * Math.sin(t * 11) : 0;
      const recoil = landing(house);
      const crouch = style.squash * house.squash * (house.jump ? 1.39 : 1) + 0.194 * landing(house, 0.034);
      const front = closed ? closed.toe * (1 - lift) : 0;
      const rise = Math.sin(lift * Math.PI) * 0.132 + front * 0.302;
      const bob = planted
        ? 0
        : walk || impatient
          ? style.bounce * swing * swing
          : 0.014 * Math.sin(t * style.cadence * 3.1);
      const stance = id === 'bakery' ? 0.411 : id === 'kiosk' ? -0.33 : -0.411;
      const facing = m === 'approach' ? 1 - smooth(a / 1.1) : m === 'cross' ? smooth((a - 1.42) / 1.08) : 1;
      root.position.set(house.x, 0, house.z);
      root.rotation.y = stance * facing + swing * 0.089;
      showWind(house);
      // The weight goes towards the intended step, even when pushing sideways.
      const pressure = m === 'wind' || m === 'step' ? house.squash : 0;
      const yaw = root.rotation.y;
      const right = pressure * (house.dx * Math.cos(yaw) - house.dz * Math.sin(yaw)) || 0;
      const forward = pressure * (house.dz * Math.cos(yaw) + house.dx * Math.sin(yaw)) || 0;
      upper.position.set(
        right * 0.392,
        0.088 + 0.711 * lift + house.height + bob - crouch + rise,
        forward * 0.392,
      );
      upper.rotation.z =
        (planted
          ? 0
          : walk || impatient
            ? swing * style.roll
            : m === 'bump'
              ? Math.sign(house.home) * 0.166 * Math.sin(a * 6)
              : Math.sin(2.8 * t * style.cadence) * 0.016) -
        right * 0.51;
      upper.rotation.x =
        house.jump && m === 'step'
          ? -0.202 * Math.sin((2 * Math.PI * a) / 0.62)
          : forward * 0.51 + Math.sin(lift * Math.PI) * 0.093;
      upper.scale.y = 1 - crouch * 0.278;
      upper.scale.x = 1 + crouch * 0.116;
      lamp.visible = id === 'kiosk' || (id === 'bakery' && (!closed || closed.lit > 0));
      lamp.scale.setScalar(closed?.lit ?? 1);
      if (porch) {
        const { door, tread, flour, glove } = porch;
        door.rotation.y = -1.62 * (closed?.door ?? 0);
        const knock = closed?.knock ?? 0;
        tread.position.y = -0.013 + 0.327 * knock;
        tread.rotation.x = -0.37 * knock;
        const dust = closed?.ripple ?? 0;
        flour.forEach((v, i) => {
          v.visible = dust > 0;
          const side = i ? 1 : -1;
          v.position.set(-0.614 + side * (0.32 + dust * 0.442), 0.166 * Math.sin(Math.PI * dust), z + 0.51);
          v.scale.setScalar(Math.sin(Math.PI * Math.sqrt(dust)));
        });
        glove.visible = offer.hand > 0;
        glove.scale.setScalar(1.17 * offer.hand);
      }
      visor.rotation.x = -offer.tip * 0.85;
      paper.visible =
        (id === 'kiosk' && offer.offer > 0.025) || (id === 'bakery' && m === 'bump' && a > 0.46 && a < 1.38);
      if (paper.visible) {
        if (id === 'kiosk') {
          paper.position.set(-0.143 * offer.offer, 0.53, z + 0.126 + 0.52 * offer.offer);
          paper.scale.setScalar(offer.offer);
          paper.rotation.z = 0.25 * offer.offer;
        } else {
          const arc = Math.sin(Math.PI * offer.flight);
          // The bakery faces the kiosk at a slight angle. Move in its local
          // coordinates from the kiosk window into the baker's hand.
          paper.position.set(
            mix(1.37, 0.53, offer.flight),
            0.664 + 0.537 * arc,
            mix(1.76, 1.496, offer.flight),
          );
          paper.rotation.z = -0.18 + 0.42 * arc;
          paper.scale.setScalar(1 - smooth((a - 1.11) / 0.22));
        }
      }
      towel.visible = id === 'bath' && ['queue', 'approach', 'cross', 'safe'].includes(m);
      towel.scale.y =
        m === 'queue'
          ? 0.01
          : m === 'approach'
            ? 0.01 + smooth(a / 0.34) * (0.99 + 0.147 * Math.sin(a * 12))
            : 1;
      towel.rotation.z = walk ? 0.093 * Math.sin(cycle - 0.6) : 0;
      const delayed = landing(house, 0.114);
      if (id === 'kiosk')
        prop.rotation.y = 0.387 + (planted ? 0 : 0.464 * Math.sin(2.2 * t)) + swing * 0.61 + delayed;
      else {
        prop.rotation.z =
          (planted ? 0 : 0.082 * Math.sin(t * 2.7)) +
          (walk ? Math.sin(cycle - 1) * 0.233 : 0) -
          delayed * 0.57;
        prop.rotation.x = house.height * 0.454 - crouch * 0.534;
      }
      feet.forEach(({ boot, shin, leg, fx, fz }, i) => {
        const lead = fz > 0 ? front : 0;
        const footLift = lift + lead * (fx < 0 ? 0.63 : 0.39);
        leg.visible = footLift > 0.036;
        if (!leg.visible) return;
        const { reach, up, pitch } = bootPose(house, i);
        const scale = Math.max(0.035, footLift - Math.max(0, crouch - 0.14) - 0.24 * recoil);
        const extent = 0.665 * lift + house.height + bob + rise - crouch + fx * upper.rotation.z * w * 0.34;
        const offset = fx * (crouch * 0.431 + 0.054);
        const toe = reach + lead * 0.538;
        const shuffle = impatient ? Math.max(0, swing * fx * fz) * 0.44 : 0;
        boot.scale.y = scale;
        boot.position.set(offset, house.height + up + Math.max(0, pitch * 0.23) + shuffle, toe);
        boot.rotation.x = pitch;
        const top = boot.position.y + 0.329 * scale;
        const dy = Math.max(0.022, extent + 0.198 - top);
        shin.position.set(offset * 0.5, top + dy * 0.5, toe * 0.5);
        shin.rotation.order = 'ZXY';
        shin.rotation.z = Math.atan2(offset, dy);
        shin.rotation.x = -Math.atan2(toe, Math.hypot(dy, offset));
        shin.scale.y = Math.hypot(dy, toe, offset);
      });
      shadeMesh.scale.set(
        ((w + 0.2) * 0.5) / (1 + house.height * 0.32),
        (d * 0.69) / (1 + house.height * 0.29),
        1,
      );
    },
  };
}
