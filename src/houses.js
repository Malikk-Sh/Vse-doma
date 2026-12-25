import { ink, milk, gold, group, ell, cyl, box, prism, ring, tube, shade, bake, glow } from './shapes.js';
import { beat, bootPose, landing, smooth, styles, walking } from './motion.js';
import { clamp } from './game.js';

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
  box(p, 0x743c31, 0, 0.633, z, 1.77, 0.91, 0.08, 0.04);
  box(p, 0x47283a, 0, 0.63, z + 0.044, 1.59, 0.77, 0.041);
  box(p, toast, 0, 0.285, z + 0.122, 1.844, 0.131, 0.339, 0.035);
  for (const x of [-0.54, 0, 0.54]) {
    ell(p, 0xf7932c, x, 0.419, z + 0.155, 0.48, 0.257, 0.311);
    for (const s of [-1, 1])
      ell(p, 0xffcb69, x + s * 0.06, 0.51, z + 0.195, 0.052, 0.065, 0.132).rotation.y = -0.3;
  }
  awning(p, 1.92, 1.14, z, 9, 0xeb6b24);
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
  awning(p, 1.298, 0.975, z, 1, milk);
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
    else windowFrame(side, 0, 0.79, 0, 0.728, 0.78, true);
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
      feet.push({ boot: bake(boot), shin, leg, fx });
    }
  const shadeMesh = shade(root, w + 0.28, d + 0.529);
  const paper = group(root, 0, 0.992, 1.21);
  if (id === 'bakery') {
    papers(paper, 0, 0, 0, 0.47);
    bake(paper);
  }
  const stack = id === 'bath' ? group(upper, 0.472, h + 1.018, -0.25) : group(upper, -0.65, h + 1.16, -0.4);
  // A lit window tells the player when the baker is home.
  const lamp = group(upper, 0, h + 0.179, z + 0.065);
  if (id === 'bakery') {
    box(lamp, 0xffdb71, 0, 0, 0.018, 0.295, 0.372, 0.012);
    glow(lamp, 0, 0.098, 0.15, 1.37);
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
    update(house, t, phase, age) {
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
      const lift = m === 'waiting' ? 0 : phase === 'herd' ? smooth(age / 0.51) : 1;
      const swing = walk ? Math.sin(cycle) : 0,
        recoil = landing(house);
      const crouch = style.squash * house.squash * (house.jump ? 1.39 : 1) + 0.194 * recoil;
      const rise = phase === 'herd' && age < 0.51 ? Math.sin(lift * Math.PI) * 0.196 : 0;
      const bob = walk ? style.bounce * swing * swing : 0.014 * Math.sin(t * style.cadence * 3.1);
      const stance = id === 'bakery' ? 0.411 : id === 'kiosk' ? -0.33 : -0.411;
      const facing = m === 'approach' ? 1 - smooth(a / 1.1) : m === 'cross' ? smooth((a - 1.42) / 1.08) : 1;
      root.position.set(house.x, 0, house.z);
      root.rotation.y = stance * facing + swing * 0.089;
      upper.position.y = 0.088 + 0.711 * lift + house.height + bob - crouch + rise;
      upper.rotation.z = walk
        ? swing * style.roll
        : m === 'bump'
          ? Math.sign(house.home) * 0.166 * Math.sin(a * 6)
          : Math.sin(2.8 * t * style.cadence) * 0.016;
      upper.rotation.x =
        house.jump && m === 'step' ? -0.202 * Math.sin((2 * Math.PI * a) / 0.62) : crouch * 0.289;
      upper.scale.y = 1 - crouch * 0.278;
      upper.scale.x = 1 + crouch * 0.116;
      lamp.visible = id === 'bakery' && lift > 0;
      towel.visible = id === 'bath' && ['queue', 'approach', 'cross', 'safe'].includes(m);
      towel.scale.y =
        m === 'queue'
          ? 0.01
          : m === 'approach'
            ? 0.01 + smooth(a / 0.34) * (0.99 + 0.147 * Math.sin(a * 12))
            : 1;
      towel.rotation.z = walk ? 0.093 * Math.sin(cycle - 0.6) : 0;
      if (id === 'kiosk') prop.rotation.y = 0.387 + 0.464 * Math.sin(2.2 * t) + swing * 0.61 + recoil;
      else {
        prop.rotation.z =
          0.082 * Math.sin(t * 2.7) + (walk ? Math.sin(cycle - 1) * 0.233 : 0) - recoil * 0.57;
        prop.rotation.x = house.height * 0.454 - crouch * 0.534;
      }
      feet.forEach(({ boot, shin, leg, fx }, i) => {
        leg.visible = lift > 0.036;
        if (!leg.visible) return;
        const { reach, up, pitch } = bootPose(house, i);
        const scale = Math.max(0.035, lift - Math.max(0, crouch - 0.14));
        const extent = 0.665 * lift + house.height + bob + rise - crouch + fx * upper.rotation.z * w * 0.34;
        const offset = fx * (crouch * 0.431 + 0.054);
        boot.scale.y = scale;
        boot.position.set(offset, house.height + up + Math.max(0, pitch * 0.23), reach);
        boot.rotation.x = pitch;
        const top = boot.position.y + 0.329 * scale;
        const dy = Math.max(0.022, extent + 0.198 - top);
        shin.position.set(offset * 0.5, top + dy * 0.5, reach * 0.5);
        shin.rotation.order = 'ZXY';
        shin.rotation.z = Math.atan2(offset, dy);
        shin.rotation.x = -Math.atan2(reach, Math.hypot(dy, offset));
        shin.scale.y = Math.hypot(dy, reach, offset);
      });
      shadeMesh.scale.set(
        ((w + 0.2) * 0.5) / (1 + house.height * 0.32),
        (d * 0.69) / (1 + house.height * 0.29),
        1,
      );
      paper.visible = m === 'bump' && a > 0.52 && a < 1.38 && id === 'bakery';
      paper.position.y = 1.09 + Math.sin((a - 0.52) * 3.76) * 0.273;
      paper.rotation.z = Math.sin(a * 11) * 0.19;
    },
  };
}
