import { ink, milk, gold, group, ell, cyl, box, prism, ring, tube, shade, bake, glow } from './shapes.js';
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
function bakery(p, z, h) {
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
  box(brace, 0x56372e, 0.456, -0.143, 0, 0.033, 0.297, 0.035);
  const pastry = group(brace, 0.456, -0.427, 0);
  tube(
    pastry,
    0xcd7133,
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
    0.045,
    24,
  );
}
function papers(p, x, y, z, w) {
  box(p, 0xffe6be, x, y, z, w, w * 1.16, 0.112, 0.012);
  for (let i = 0; i < 3; i++)
    box(p, 0xb88370, x, y + w * (0.29 - i * 0.25), z + 0.061, w * 0.73, 0.031, 0.016);
}
function booth(p, z) {
  box(p, 0x174557, 0, 0.546, z, 1.17, 0.77, 0.053, 0.025);
  awning(p, 1.298, 0.975, z, 1, milk);
  for (const x of [-0.245, 0.245]) papers(p, x, 0.405, z + 0.082, 0.373);
  box(p, 0x03877e, 0, 0.18, z + 0.074, 1.32, 0.132, 0.229, 0.02);
}
function bath(p, z, h) {
  box(p, 0x9a3e35, 0.445, 0.545, z, 0.71, 1.133, 0.06);
  box(p, 0xbf5235, 0.445, 0.527, z + 0.035, 0.563, 1.051, 0.045);
  ell(p, gold, 0.572, 0.544, z + 0.085, 0.089, 0.092, 0.084);
  ring(p, milk, -0.45, 0.772, z + 0.057, 0.289, 0.069);
  ell(p, 0x195775, -0.45, 0.772, z + 0.019, 0.55, 0.55, 0.069);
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
}

export function makeHouse(scene, id) {
  const cfg = design[id],
    { width: w, depth: d, height: h, rise: r, wall, roof, trim } = cfg;
  const root = group(scene),
    upper = group(root),
    geometry = group(upper);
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
  if (id === 'kiosk') {
    booth(geometry, z);
    box(geometry, 0x51736b, 0, h + r + 0.06, 0.02, 0.377, 0.264, 0.344, 0.02);
    cyl(geometry, 0x456664, 0, h + r + 0.296, 0.02, 0.038, 0.318, 0.24, 4).rotation.y = 0.785;
  }
  if (id === 'bakery') bakery(geometry, z, h);
  if (id === 'bath') bath(geometry, z, h);
  bake(geometry);
  const shell = geometry.children[0];
  shell.material = shell.material.clone();
  shell.material.transparent = true;

  const feet = [];
  for (const fx of [-1, 1])
    for (const fz of [-1, 1]) {
      const joint = group(root, fx * w * 0.34, 0.669, fz * d * 0.318);
      cyl(joint, 0x945436, 0, -0.157, 0, 0.099, 0.085, 0.464, 9);
      cyl(joint, shoe, 0, -0.424, 0, 0.166, 0.146, 0.34);
      cyl(joint, 0x494959, 0, -0.249, 0, 0.18, 0.18, 0.06);
      box(joint, shoe, 0, -0.501, 0.09, 0.38, 0.28, 0.544, 0.128);
      box(joint, sole, 0, -0.607, 0.09, 0.4, 0.09, 0.55, 0.04);
      bake(joint);
      feet.push(joint);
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
    update(house, t, phase, age) {
      if (!house) {
        root.visible = false;
        return;
      }
      root.visible = true;
      const a = house.age,
        m = house.mode,
        k = id === 'kiosk' ? 1.5 : 1;
      const walk = ['cross', 'approach', 'step', 'arrival'].includes(m);
      const lift = m === 'waiting' ? 0 : phase === 'herd' ? clamp(age / 0.51, 0, 1) : 1;
      lamp.visible = id === 'bakery' && lift > 0;
      towel.visible = id === 'bath' && ['queue', 'approach', 'cross', 'safe'].includes(m);
      towel.scale.y = m === 'queue' ? 0.01 : m === 'approach' ? clamp(a / 0.34, 0.01, 1) : 1;
      towel.rotation.z = walk ? 0.084 * Math.sin(t * 10) : 0;
      const side = id === 'bath' ? -1 : 1;
      const y = 0.088 + 0.711 * lift;
      const stride = walk ? Math.sin(house.gait) * 0.55 : 0;
      const bounce = walk ? Math.abs(stride) * 0.129 : Math.sin(3 * t * k) * 0.015;
      const rise = age < 0.51 && phase === 'herd' ? Math.sin(lift * Math.PI) * 0.2 : 0;
      root.position.set(house.x, 0, house.z);
      root.rotation.y =
        (m === 'cross' ? 0 : side * (id === 'kiosk' ? -0.33 : 0.411)) + (walk ? stride * 0.11 : 0);
      upper.position.y = y + house.height + bounce - house.squash + rise;
      upper.rotation.z = walk
        ? stride * 0.14
        : m === 'bump'
          ? side * 0.129 * Math.sin(a * 6)
          : Math.sin(2.8 * t * k) * 0.014;
      upper.rotation.x = house.jump ? -0.085 : 0;
      upper.scale.y = 1 - house.squash * 0.29;
      feet.forEach((f, i) => {
        const leg = (i === 1 || i === 2 ? 1 : -1) * stride;
        f.visible = lift > 0.03;
        f.scale.y = Math.max(0.055, lift * 1.21 - house.squash * 1.44);
        f.position.y = 0.799 * lift + house.height + rise - house.squash;
        f.rotation.x = -leg;
        f.rotation.z = (i < 2 ? -1 : 1) * (0.082 + house.squash);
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
