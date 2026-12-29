import { fringes } from './bank.js';
import { spits } from './shore.js';
import { ticket } from './ticket.js';
import { zina } from './zina.js';
import { afterBridge, doorPose } from './story.js';
import * as T from 'three';
import {
  group,
  box,
  ell,
  cyl,
  ring,
  prism,
  tube,
  bake,
  ink,
  red,
  milk,
  gold,
  glow,
  shape,
} from './shapes.js';
import { STATION, YARD, MARK, bridges, TICK, openLane } from './town.js';
import { smooth } from './motion.js';
import { gull } from './cast.js';
import { bollard, buoy } from './coast.js';

const blue = 0x235671,
  dark = 0x24364e,
  trim = 0xe6bc7e,
  timber = 0x915237,
  brass = 0xe29d3e;
const pair = [-1, 1];
const face = (p, c, x, y, z, r, d = 0.061, n = 16) => {
  const o = cyl(p, c, x, y, z, r, r, d, n);
  o.rotation.x = Math.PI / 2;
  return o;
};

function flowerBox(p, x, z) {
  const pot = group(p, x, 0, z);
  cyl(pot, 0xb25635, 0, 0.252, 0, 0.315, 0.216, 0.502, 9);
  cyl(pot, 0xe68c59, 0, 0.486, 0, 0.345, 0.33, 0.109, 9);
  for (let i = 0; i < 8; i++) {
    const a = i * 2.39,
      b = 0.35 * Math.cos(a);
    const stem = cyl(pot, i % 2 ? 0x668651 : 0x939b45, b, 0.671, 0.29 * Math.sin(a), 0.02, 0.105, 0.645, 5);
    stem.rotation.z = -b * 1.95;
    if (i % 3)
      ell(
        pot,
        i % 2 ? milk : gold,
        b * 1.11,
        0.907 + 0.12 * Math.sin(a),
        0.291 * Math.sin(a),
        0.169,
        0.168,
        0.168,
      );
  }
}

function pier(p, wood) {
  box(p, dark, 0, -0.52, 0.23, 11.63, 0.823, 9.718, 0.136);
  if (wood) {
    for (let i = 0; i < 24; i++) {
      const z = 4.846 - i * 0.402;
      const split = Math.sin(i * 3.732) * 3.94;
      for (const s of pair) {
        const w = 5.81 - s * split;
        box(
          p,
          [0xab7456, 0xc18962, 0x966049, 0xb47b50][(i + (s + 1)) % 4],
          split + (s * w) / 2,
          -0.067,
          z,
          w - 0.016,
          0.129,
          0.39,
        );
      }
      if (i < 14)
        for (const x of [-4.56, -1.944, 1.944, 4.56]) cyl(p, 0x60443d, x, 0.004, z, 0.029, 0.03, 0.008, 5);
      for (let j = 0; j < 5; j++)
        box(
          p,
          j % 2 ? 0xc8895a : 0x815647,
          4.93 * Math.sin(52 * i + j * 4.953),
          0.003,
          z + 0.115 * Math.sin(j * 84 + i),
          0.34 + 0.218 * Math.sin(i + j),
          0.006,
          0.019,
        );
    }
  } else {
    box(p, 0x856961, 0, -0.081, 0.23, 11.657, 0.138, 9.723);
    for (let j = 0; j < 20; j++)
      for (let i = 0; i < 14; i++) {
        const color = [0xb17b65, 0xaf8066, 0xd39872, 0xc7896e, 0xbd856c, 0xb77f60][
          (i * i + 3 * j + i * j + 1) % 6
        ];
        box(
          p,
          color,
          (i - 6.5) * 0.826 + 0.09 * ((j % 3) - 1),
          -0.031,
          4.828 - 0.481 * j,
          0.804,
          0.062,
          0.46,
        );
      }
  }
  for (const s of pair) {
    for (let i = 0; i <= 3; i++) {
      const a = s * (5.505 - i * 1.29);
      bollard(p, a, -0.039, 4.919, 0.675);
      if (i)
        tube(
          p,
          trim,
          [
            [a, 0.433, 4.93],
            [a + s * 0.645, 0.272, 4.946],
            [a + s * 1.29, 0.433, 4.93],
          ],
          0.031,
          6,
        );
    }
    for (let k = 0; k < 4; k++) {
      const stone = shape(
        p,
        new T.DodecahedronGeometry(0.446 + 0.145 * (k % 3)),
        [0x5d6980, 0x77718b, 0x516374][k % 3],
        s * (2.82 + 0.717 * k),
        -0.331,
        5.25 + 0.188 * Math.sin(k * 57),
      );
      stone.scale.y = 0.74;
      stone.rotation.y = k * 2.8;
    }
  }
}

function plankBridge(p, x0, x1, z, width) {
  const span = x1 - x0;
  const n = Math.ceil(span / 0.316);
  for (let i = 0; i < n; i++)
    box(
      p,
      i % 3 ? 0xd29355 : 0xb67143,
      x0 + ((i + 0.5) * span) / n,
      -0.09,
      z,
      span / n - 0.013,
      0.181,
      width,
    );
  for (const s of pair) {
    const edge = z + s * width * 0.49;
    box(p, timber, (x0 + x1) / 2, -0.216, edge, span, 0.353, 0.145);
    for (const x of [x0, x1]) bollard(p, x, -0.047, edge, 0.651);
    tube(
      p,
      trim,
      [
        [x0, 0.404, edge],
        [(x0 + x1) / 2, 0.212, edge],
        [x1, 0.404, edge],
      ],
      0.039,
      7,
    );
    for (const k of pair)
      box(p, milk, (x0 + x1) / 2 + 0.34 * k, 0.025, z + 0.19 * s, 0.414, 0.027, 0.063).rotation.y =
        s * k * 0.624;
  }
}

function roof(p, x, y, z, w, r, d, paint) {
  const eave = group(p, x, y, z);
  prism(
    eave,
    paint,
    [
      [-w * 0.485, 0],
      [0, r],
      [w * 0.485, 0],
    ],
    0,
    0,
    0,
    d - 0.47,
    0,
  );
  for (const s of pair) {
    const pitch = group(eave, (s * w) / 4, r / 2, 0);
    pitch.rotation.z = -s * Math.atan2(r, w / 2);
    const length = Math.hypot(w / 2, r);
    box(pitch, dark, 0, 0, 0, length + 0.072, 0.132, d);
    for (let i = 0; i < 6; i++)
      for (let j = 0; j < 5; j++)
        box(
          pitch,
          [0x25516a, 0x34617a, 0x2d475e, 0x2e5a65][(i * i + 3 * j + i) % 4],
          ((i - 2.5) * length) / 6,
          0.081,
          ((j - 2) * d) / 5,
          length * 0.169,
          0.061,
          d * 0.197,
        ).rotation.z = s * 0.054;
    box(pitch, trim, 0, 0, d * 0.5, length + 0.066, 0.166, 0.123);
  }
  box(eave, 0x733e32, 0, r + 0.04, 0, 0.198, 0.183, d + 0.169);
}

function glass(p, x, y, z, w, h) {
  box(p, timber, x, y, z, w + 0.167, h + 0.16, 0.114);
  box(p, 0xffbb4a, x, y, z + 0.065, w, h, 0.069);
  box(p, trim, x, y, z + 0.126, w + 0.023, 0.055, 0.05);
  for (const s of pair) box(p, trim, x + (s * w) / 6, y, z + 0.121, 0.057, h, 0.056);
  box(p, trim, x, y - h / 2 - 0.121, z + 0.115, w + 0.334, 0.102, 0.28);
}
function waypost(p, x, z, s, icon) {
  const sign = group(p, x, 0, z);
  cyl(sign, 0x71442d, 0, 0.819, 0, 0.071, 0.089, 1.669, 7);
  const plank = group(sign, 0, 1.252, 0);
  plank.scale.x = s;
  prism(
    plank,
    0x183f4e,
    [
      [-0.58, -0.288],
      [0.319, -0.288],
      [0.657, 0],
      [0.319, 0.288],
      [-0.58, 0.288],
    ],
    0,
    0,
    0,
    0.108,
    0.012,
  );
  for (const d of pair) box(plank, milk, 0.346, d * 0.084, 0.066, 0.245, 0.054, 0.03).rotation.z = -d * 0.752;
  if (icon === 'bread') {
    ell(plank, 0xffad39, -0.163, 0, 0.078, 0.602, 0.271, 0.063).rotation.z = 0.39;
    for (let i = -1; i < 2; i++)
      box(plank, milk, -0.154 + i * 0.118, 0.05 + i * 0.039, 0.109, 0.04, 0.14, 0.017).rotation.z = 0.21;
  } else if (icon === 'life') {
    ring(plank, red, -0.166, 0, 0.082, 0.177, 0.059);
    for (let i = 0; i < 4; i++)
      ring(plank, milk, -0.166, 0, 0.082, 0.177, 0.061, 0.551).rotation.z = (i * Math.PI) / 2;
  } else {
    box(plank, milk, -0.14, 0, 0.078, 0.524, 0.306, 0.05, 0.024);
    box(plank, milk, -0.262, 0.18, 0.079, 0.173, 0.076, 0.044);
    face(plank, dark, -0.132, 0, 0.115, 0.116, 0.034);
  }
}

function rescueStation(root) {
  const p = group(root);
  pier(p, true);
  const house = group(root),
    shell = group(house),
    cabin = group(shell, 0, 0, -0.643);
  // Real opening: the dog, light and mat have to pass the same sill.
  for (const s of pair) {
    box(cabin, blue, s * 3.732, 1.42, -1.751, 0.163, 2.833, 3.407);
    for (let i = 0; i < 15; i++)
      box(
        cabin,
        [0x2d6783, 0x275972, 0x34677d][i % 3],
        s * 2.412,
        0.104 + i * 0.192,
        -0.016,
        2.768,
        0.184,
        0.131,
      );
  }
  box(cabin, blue, 0, 2.685, -0.016, 2.114, 0.378, 0.132);
  roof(cabin, 0, 2.86, -1.482, 8.246, 1.558, 3.994, blue);
  for (const x of [-3.759, -1.273, 1.273, 3.759]) box(cabin, trim, x, 1.416, 0.056, 0.139, 2.819, 0.135);
  box(cabin, trim, 0, 2.821, 0.048, 7.75, 0.156, 0.118);
  for (const s of pair) box(cabin, timber, 1.055 * s, 1.269, 0.084, 0.144, 2.565, 0.135);
  box(cabin, timber, 0, 2.543, 0.083, 2.247, 0.157, 0.155);
  const hinge = group(shell, 1.011, 0, -0.446);
  const door = group(hinge, -1.011, 0, -0.197);
  for (let i = -4; i <= 4; i++)
    box(door, i % 2 ? 0x255272 : 0x2c5e74, i * 0.217, 1.26, 0.158, 0.211, 2.398, 0.086);
  glass(door, 0, 1.944, 0.223, 1.45, 0.703);
  face(door, brass, -0.733, 0.896, 0.239, 0.094, 0.148);
  for (const y of [0.365, 1.258]) box(door, ink, 0.87, y, 0.228, 0.366, 0.076, 0.082);
  bake(door);
  const rug = group(house),
    step = group(house);
  box(step, 0x542e26, 0, 0.053, -0.179, 2.199, 0.099, 0.654, 0.044);
  box(step, 0xc17a40, 0, 0.122, -0.179, 2.155, 0.069, 0.616, 0.026);
  for (const s of pair) box(step, 0xffdb91, s * 0.894, 0.163, -0.184, 0.101, 0.027, 0.591);
  bake(step);
  box(rug, 0x723f34, 0, 0.016, 0.773, 2.578, 0.039, 1.713);
  for (let i = -4; i <= 4; i++)
    box(rug, i % 2 ? 0xf9df9e : 0xd19242, i * 0.276, 0.041, 0.777, 0.275, 0.032, 1.578);
  for (let i = -12; i <= 12; i++) box(rug, 0xffdca1, i * 0.099, 0.044, 1.605, 0.052, 0.017, 0.155);
  const patch = group(rug, 0.672, 0.071, 1.059);
  patch.rotation.y = 0.173;
  box(patch, red, 0, 0, 0, 0.511, 0.022, 0.406);
  for (let i = 0; i < 5; i++)
    for (const s of pair) box(patch, milk, (i - 2) * 0.091, 0.02, s * 0.156, 0.046, 0.017, 0.021);
  bake(rug);
  // A round gable window, signal lamp, oars and a real flotation ring.
  ring(cabin, trim, 0, 3.429, 0.334, 0.392, 0.078);
  face(cabin, 0xffca53, 0, 3.429, 0.308, 0.389);
  box(cabin, timber, 0, 3.429, 0.372, 0.042, 0.731, 0.051);
  box(cabin, timber, 0, 3.429, 0.382, 0.731, 0.054, 0.051);
  box(cabin, timber, -1.359, 2.644, 0.269, 0.139, 0.114, 0.61);
  cyl(cabin, ink, -1.359, 2.393, 0.523, 0.024, 0.024, 0.401);
  const bulb = cyl(
    shell,
    new T.MeshBasicMaterial({ color: 0x493c3c }),
    -1.359,
    2.088,
    -0.12,
    0.139,
    0.168,
    0.381,
    7,
  );
  cyl(cabin, dark, -1.359, 2.322, 0.523, 0.094, 0.253, 0.163, 7);
  cyl(cabin, ink, -1.359, 1.861, 0.523, 0.188, 0.18, 0.077, 7);
  const life = group(cabin, -2.62, 1.884, 0.194);
  life.scale.setScalar(1.671);
  buoy(life, 0, 0, 0);
  for (const s of pair) {
    const oar = group(cabin, -2.677, 1.439, 0.07);
    oar.rotation.z = s * 0.663;
    cyl(oar, 0xf1ad60, 0, 0, 0, 0.042, 0.056, 2.69, 7);
    box(oar, 0xd98b47, 0, -1.01, 0, 0.238, 0.613, 0.075, 0.031);
    box(oar, milk, 0, -1.243, 0, 0.244, 0.082, 0.08);
  }
  glass(cabin, 2.522, 1.922, 0.097, 1.678, 0.993);
  for (const x of [1.617, 3.453]) box(cabin, timber, x, 0.265, 0.426, 0.122, 0.53, 0.416);
  box(cabin, 0xbe7444, 2.51, 0.546, 0.426, 2.19, 0.132, 0.687, 0.025);
  for (const x of [2.043, 2.444]) {
    cyl(cabin, 0xffac20, x, 0.957, 0.443, 0.169, 0.138, 0.627, 9);
    cyl(cabin, 0xf9911a, x, 1.225, 0.443, 0.18, 0.178, 0.098, 9);
    cyl(cabin, 0x663b29, x, 1.286, 0.443, 0.137, 0.142, 0.03, 9);
    box(cabin, gold, x, 0.763, 0.593, 0.31, 0.272, 0.498, 0.087);
    box(cabin, 0x5c4235, x, 0.653, 0.593, 0.315, 0.079, 0.507, 0.035);
  }
  for (let i = 0; i < 4; i++)
    ring(cabin, trim, 3.124, 0.627 + i * 0.072, 0.441, 0.246, 0.045).rotation.x = Math.PI / 2;
  box(cabin, 0xa75239, 2.796, 3.525, -1.779, 0.538, 1.379, 0.535);
  box(cabin, 0xe7a46d, 2.796, 4.193, -1.779, 0.669, 0.163, 0.676);
  for (const s of pair) flowerBox(p, s * 3.826, 0.05);
  for (let k = 0; k < 3; k++) {
    const pot = group(p, -4.756 + 0.41 * Math.sin(k * 3.79), 0, -1.301 * k);
    cyl(pot, timber, 0, 0.521, 0, 0.512, 0.501, 1.029, 9);
    for (const y of [0.192, 0.804]) cyl(pot, dark, 0, y, 0, 0.534, 0.517, 0.089, 9);
  }
  for (let i = 0; i < 5; i++) bollard(p, -5.529, 0, 4.736 - i * 1.43);
  waypost(p, 4.96, -0.35, 1, 'bread');
  bake(p);
  shell.remove(hinge, bulb);
  bake(shell);
  shell.add(hinge, bulb);
  const halo = glow(shell, -1.35, 2.061, 0.186, 2.53);
  glow(shell, 0, 3.428, -0.201, 1.451);
  glow(shell, 2.539, 1.855, -0.246, 2.214);
  const room = cabinInterior(house),
    person = zina(house);
  // A dry outline on the planks is all that remains of the morning mat.
  const print = group(p);
  for (let i = 0; i < 4; i++) {
    box(print, i % 2 ? 0x996145 : 0xa3694d, 0, 0.013, 0.424 + i * 0.402, 2.55, 0.008, 0.38);
    box(print, 0xc98d5d, 0.81 - i * 0.37, 0.02, 0.46 + i * 0.402, 0.46, 0.004, 0.012);
  }
  bake(print);
  const boots = stationBoots(house);
  const gradient = document.createElement('canvas');
  gradient.width = gradient.height = 128;
  const paint = gradient.getContext('2d');
  const beam = paint.createLinearGradient(0, 0, 0, 128);
  beam.addColorStop(0, '#ffb255');
  beam.addColorStop(0.59, '#ffb255b0');
  beam.addColorStop(1, '#ffb25500');
  paint.fillStyle = beam;
  paint.beginPath();
  paint.moveTo(29, 0);
  paint.lineTo(99, 0);
  paint.lineTo(128, 128);
  paint.lineTo(0, 128);
  paint.fill();
  const spill = shape(
    house,
    new T.PlaneGeometry(3.622, 3.396),
    new T.MeshBasicMaterial({
      map: new T.CanvasTexture(gradient),
      transparent: true,
      opacity: 0,
      depthWrite: false,
      blending: T.AdditiveBlending,
    }),
    0,
    0.083,
    1.235,
  );
  spill.rotation.x = -Math.PI * 0.5;
  spill.castShadow = false;
  const light = new T.PointLight(0xffbd66, 0, 5.9, 1.65);
  light.position.set(0.56, 2.004, -2.14);
  house.add(light);
  return {
    house,
    hinge,
    person,
    room,
    step,
    rug,
    update(g, t) {
      const { open, lit, lift, beat } = doorPose(g);
      const final = g.phase === 'win',
        onWay = g.phase === 'voyage',
        a = g.age;
      p.visible = !final;
      print.visible = afterBridge(g) && !onWay;
      shell.visible = !final;
      room.visible = final || open > 0;
      room.userData.floor.visible = final;
      step.visible = !final;
      step.position.y = beat * 0.279 + lift * 0.16;
      step.rotation.x = beat * 0.443 + lift * 1.472;
      step.position.z = -lift * 0.22;
      hinge.rotation.y = -1.51 * open;
      rug.position.set(
        final ? 0.58 : 0,
        afterBridge(g) ? 0.058 : 0,
        final ? -2.91 : afterBridge(g) ? -2.013 : 0,
      );
      rug.rotation.y = final ? -0.17 : 0;
      bulb.material.color.setHex(lit > 0.04 ? 0xfff2af : 0x433239);
      halo.material.opacity = lit;
      spill.material.opacity = 0.424 * open;
      light.intensity = final ? 3.4 : open * 5.36;
      person.update(g, t);
      if (g.phase === 'board' && a > 2.066) person.root.visible = false;
      const side = onWay && a >= 3.06;
      const run = onWay ? Math.max(0, a - 0.342) : 0;
      const stride = ((a - 0.68) * Math.PI) / 0.796;
      const shift = onWay ? Math.sin(stride) * smooth(a / 0.32) : 0;
      house.position.set(
        side ? 12.42 + (a - 3.06) * 1.954 : 0,
        1.046 * lift + 0.113 * shift * shift - (side ? 0.204 : 0),
        side ? -8.26 : -run * 1.93,
      );
      house.rotation.set(0, side ? 1.077 : run * 0.146, -0.046 * shift);
      house.scale.setScalar(side ? 0.777 : 1);
      boots.forEach(({ boot, side, front, foam }) => {
        const phase = stride + (side === front ? 0 : Math.PI);
        const swing = onWay ? Math.sin(phase) * smooth(a / 0.32) : 0;
        boot.visible = lift > 0.002;
        boot.position.set(
          side * 2.827,
          -1.067 * lift + 0.56 * Math.max(0, swing) ** 2,
          -2.321 +
            front * 1.249 +
            (onWay ? (a < 3.06 ? 1 : -1) * 0.798 * Math.cos(phase) * smooth(a / 0.32) : 0),
        );
        boot.rotation.x = -0.257 * swing;
        // The boot stops at the waterline. The crown of spray spreads
        // along the surface after the heel strike, even as the heel lifts.
        const cycle = (((phase + Math.PI) % (Math.PI * 2)) + Math.PI * 2) % (Math.PI * 2);
        foam.visible =
          onWay && a > 1 && cycle < 2.32 && (a > 3.06 || house.position.z + boot.position.z < -4.46);
        if (foam.visible) {
          const u = cycle / 2.32;
          foam.position.set(boot.position.x, -1.052 + 0.046 * shift * boot.position.x, boot.position.z);
          foam.scale.set(0.63 + u, Math.sin(Math.PI * u) * (0.876 - 0.66 * u) + 0.015, 0.82 + u);
        }
      });
    },
  };
}

function cameraBooth(p) {
  const o = group(p, 0, 0, -0.771);
  box(o, 0x96422b, 0, 1.175, 0, 2.733, 2.365, 1.086, 0.066);
  for (const s of pair) {
    box(o, 0xe39c49, s * 1.299, 1.13, 0.572, 0.146, 2.205, 0.141);
    box(o, 0xcf4836, s * 1.127, 1.145, 0.584, 0.208, 2.202, 0.136);
  }
  box(o, 0x225364, 0, 1.365, 0.569, 1.936, 1.523, 0.086);
  for (let i = 0; i < 6; i++)
    box(o, i % 2 ? 0xa23737 : 0xc44035, (i - 2.5) * 0.406, 0.357, 0.561, 0.404, 0.652, 0.086);
  box(o, brass, 0, 0.687, 0.668, 0.952, 0.314, 0.087, 0.013);
  box(o, dark, 0, 0.682, 0.725, 0.736, 0.109, 0.016);
  for (const [z, r, c] of [
    [0.648, 0.493, dark],
    [0.714, 0.432, brass],
    [0.774, 0.353, ink],
    [0.828, 0.244, 0x225576],
    [0.879, 0.14, ink],
  ])
    face(o, c, 0, 1.436, z, r, 0.092, 16);
  ell(o, milk, -0.12, 1.574, 0.896, 0.116, 0.112, 0.022);
  // Scalloped canopy and the three bulbs of the mechanical shutter.
  for (let i = -5; i <= 5; i++) {
    const c = i % 2 ? 0xd33c30 : milk;
    box(o, c, i * 0.272, 2.493, 0.281, 0.271, 0.131, 1.462).rotation.x = 0.17;
    box(o, c, i * 0.272, 2.296, 1.007, 0.268, 0.181, 0.07, 0.029);
  }
  for (let i = -1; i <= 1; i++) face(o, ink, i * 0.467, 2.031, 0.803, 0.165);
  for (const s of pair) box(p, milk, 0, 0.016, MARK, 1.489, 0.029, 0.156).rotation.y = s * 0.715;
  for (const s of pair)
    for (const d of pair) {
      box(p, trim, s * 0.946, 0.016, MARK + d * 0.69, 0.386, 0.024, 0.059);
      box(p, trim, s * 1.107, 0.018, MARK + d * 0.54, 0.054, 0.032, 0.335);
    }
}
function bakeryCourt(root) {
  const p = group(root);
  pier(p, false);
  const arch = group(p, 0, 0, -1.286);
  box(arch, 0x6a393a, 0, 1.58, -1.659, 8.225, 3.126, 2.285);
  for (const s of pair) {
    box(arch, 0xbd593a, 2.943 * s, 1.474, -0.648, 2.083, 2.954, 1.666);
    for (let j = 0; j < 10; j++)
      for (let i = 0; i < 3; i++) {
        box(
          arch,
          [0xbf593b, 0xd9754b, 0xcc6c47, 0xcc6644][(i + j * 3) % 4],
          s * (2.277 + i * 0.676 + 0.105 * (j % 2)),
          j * 0.287 + 0.171,
          0.21,
          0.65,
          0.274,
          0.1,
        );
      }
    box(arch, 0xdca366, 1.963 * s, 1.226, 0.229, 0.378, 2.451, 0.441);
    for (const y of [0.196, 2.31]) box(arch, trim, 1.963 * s, y, 0.302, 0.565, 0.311, 0.602, 0.025);
    glass(arch, 3.033 * s, 1.772, 0.27, 1.166, 1.093);
    box(arch, trim, s * 3.108, 2.919, -0.724, 2.274, 0.179, 2.667);
    roof(arch, 3.091 * s, 3.012, -0.826, 2.617, 0.662, 2.922, 0xb55d42);
  }
  for (let i = 0; i < 15; i++) {
    const a = ((i + 0.5) * Math.PI) / 15;
    const stone = box(
      arch,
      i === 7 ? milk : i % 2 ? 0xd9a062 : 0xf8c481,
      Math.cos(a) * 1.99,
      2.421 + 1.567 * Math.sin(a),
      0.019,
      0.464,
      0.389,
      i === 7 ? 1.426 : 1.04,
      0.031,
    );
    stone.rotation.z = a;
  }
  for (let i = 0; i < 5; i++) {
    const x = -4.474 + 0.541 * (i % 3);
    const sack = group(p, x, 0, -0.57 - 0.546 * Math.floor(i / 3));
    cyl(sack, 0xecc88d, 0, 0.431, 0, 0.266, 0.316, 0.842, 9);
    cyl(sack, 0xffddb5, 0, 0.879, 0, 0.087, 0.271, 0.132, 9);
    cyl(sack, 0x995639, 0, 0.932, 0, 0.107, 0.099, 0.063, 9);
    cyl(sack, 0xf5c793, 0, 1.018, 0, 0.176, 0.077, 0.124, 7);
    cyl(sack, 0x3e7182, 0, 0.433, 0, 0.302, 0.308, 0.085, 9);
  }
  for (let i = 0; i < 18; i++)
    ell(
      p,
      0xf0cd91,
      -3.69 + 0.566 * Math.sin(2.46 * i),
      0.014,
      0.464 + 0.32 * Math.cos(i * 13.712),
      0.277,
      0.026,
      0.188,
    );
  for (let i = 0; i < 8; i++) {
    const x = -3.174 + 0.378 * i,
      z = 0.734 + 0.233 * Math.sin(6.567 * i) + (i % 2 ? 0.134 : -0.105);
    ell(p, milk, x, 0.016, z, 0.171, 0.021, 0.14);
    for (let j = -1; j < 2; j++) ell(p, milk, x + 0.105, 0.015, z + j * 0.079, 0.08, 0.019, 0.055);
  }
  // Bread cart, wheel spokes, crust scoring and a tin watering can.
  const cart = group(p, 2.34, 0, -0.682);
  cart.rotation.y = -0.091;
  cart.scale.setScalar(0.74);
  for (const x of [-0.518, 0.518]) {
    ring(cart, ink, x, 0.329, 0.51, 0.297, 0.046);
    for (let i = 0; i < 4; i++) box(cart, trim, x, 0.329, 0.51, 0.041, 0.533, 0.057).rotation.z = i * 0.785;
    face(cart, timber, x, 0.329, 0.565, 0.078);
  }
  box(cart, timber, 0, 0.751, 0, 1.721, 0.454, 0.887, 0.031);
  for (let i = 0; i < 6; i++) {
    const loaf = group(cart, (i - 2.5) * 0.243, 0.973, 0.069);
    loaf.rotation.z = 0.203 * Math.sin(i * 2);
    loaf.rotation.x = -0.342;
    ell(loaf, 0xe98d39, 0, 0.202, 0, 0.239, 1.083, 0.279);
    for (const y of [0.081, 0.235, 0.391])
      ell(loaf, 0xffdb7a, 0, y, 0.128, 0.173, 0.055, 0.041).rotation.z = 0.364;
  }
  flowerBox(p, -1.9, -0.47);
  waypost(p, -4.855, -0.323, -1, 'life');
  waypost(p, 5.83, 0.431, 1, 'bread');
  cameraBooth(p);
  bake(p);
  for (const s of pair) glow(root, s * 3.03, 1.738, -0.571, 1.521);
  const lamps = [];
  for (let i = -1; i <= 1; i++) {
    const bulb = face(
      root,
      new T.MeshBasicMaterial({ color: 0xffba57 }),
      i * 0.467,
      2.031,
      0.097,
      0.119,
      0.047,
    );
    const halo = glow(root, i * 0.467, 2.031, 0.236, 0.92);
    lamps.push({ bulb, halo });
  }
  return lamps;
}

function bunting(root) {
  const line = group(root);
  for (const x of [-5.296, 5.296]) cyl(line, timber, x, 1.532, -2.899, 0.051, 0.07, 3.166, 7);
  for (const s of pair) {
    tube(
      line,
      0x5d4141,
      [
        [s * 5.29, 3.037, -2.895],
        [s * 3.68, 2.709, -1.029],
        [s * 2.235, 3.189, -0.73],
      ],
      0.028,
    );
    for (let i = 0; i < 4; i++) {
      const x = s * (2.528 + i * 0.639);
      const cloth = group(line, x, 2.667 + 0.111 * (i - 1.6) ** 2, -0.714 - i * 0.391);
      cloth.rotation.y = 0.416 * s;
      box(cloth, i === 2 ? 0xeead44 : milk, 0, -0.248, 0, 0.469, 0.596, 0.039);
      box(cloth, i === 2 ? red : blue, 0, -0.447, 0.024, 0.469, 0.087, 0.024);
      for (const a of pair) box(cloth, timber, a * 0.169, 0.018, 0.036, 0.034, 0.168, 0.051);
    }
  }
  bake(line);
  return line;
}

export function makeVillage(scene) {
  const west = group(scene),
    station = group(west, STATION, 0, 0),
    yard = group(west, YARD, 0, 0);
  fringes(
    west,
    spits.filter((q) => q.west),
  );
  const home = rescueStation(station);
  const lamps = bakeryCourt(yard);
  // A striped gauge by the photo booth. Its three old flood marks disappear
  // under the tide on the return trip. A yellow float rides the same post.
  const gauge = group(yard, -2.21, 0, 5.42);
  box(gauge, dark, 0, 0.055, 0, 0.29, 1.9, 0.21, 0.032);
  box(gauge, gold, 0, 1, 0, 0.325, 0.083, 0.27);
  for (let i = 0; i < 9; i++) {
    box(gauge, i % 2 ? red : milk, 0, 0.82 - 0.159 * i, 0.105, 0.21, 0.16, 0.015);
    box(gauge, ink, -0.072, 0.83 - 0.159 * i, 0.12, 0.09, 0.02, 0.01);
  }
  bake(gauge);
  const float = group(gauge);
  ring(float, gold, 0, 0, 0, 0.247, 0.073).rotation.x = Math.PI / 2;
  bake(float);
  const rig = bunting(yard);
  const roads = group(west);
  // The station (including the path of its first step) faces open water.
  // Keep the headland behind the north edge of the square and the high lane.
  const headland = group(west);
  for (let i = 0; i < 17; i++) {
    const x = -21.52 + i * 0.88;
    const z = -6.68 - 0.27 * Math.sin(i * 0.68) - 0.22 * Math.cos(i * 0.92);
    const cliff = shape(headland, new T.DodecahedronGeometry(1, 0), i % 2 ? 0x796b7b : 0x846f72, x, -0.43, z);
    cliff.scale.set(1.47, 1.12, 2.71);
    ell(headland, i % 3 ? 0x91a047 : 0x858f42, x, 0.32, z, 2.89, 1.14, 4.99);
    if (i % 3 === 0 || i === 16) {
      cyl(headland, dark, x, 1.35, z, 0.101, 0.144, 1.69, 6);
      for (let n = 0; n < 3; n++)
        cyl(
          headland,
          [0x234f48, 0x366857, 0x4c7554][n],
          x,
          2.08 + n * 0.689,
          z,
          0,
          1.15 - n * 0.247,
          2.08,
          7,
        );
    }
  }
  bake(headland);
  for (const b of bridges) if (!b.shortcut) plankBridge(roads, b.left - 0.159, b.right + 0.138, b.z, b.width);
  waypost(roads, -5.982, 0.076, -1, 'camera');
  // The short passage opens once the bakery reaches the bridge.
  const span = bridges[2];
  plankBridge(roads, span.left, span.right - 0.118, span.z, span.width);
  bake(roads);
  const gate = group(west, span.left + 0.317, 0, span.z);
  for (let i = 0; i < 10; i++)
    box(gate, i % 2 ? 0xa14a33 : 0xc35a38, 0, 0.47, (i - 4.5) * 0.218, 0.142, 0.933, 0.207);
  for (const y of [0.24, 0.689]) box(gate, trim, 0, y, 0, 0.21, 0.127, 2.416);
  bake(gate);
  const gullModel = gull(yard);
  const anchored = group(station, 4.121, 0, -2.311);
  cyl(anchored, dark, 0, 2.135, 0, 0.043, 0.074, 4.323, 7);
  ell(anchored, gold, 0, 4.342, 0, 0.131, 0.138, 0.136);
  const sock = group(anchored, 0, 4.151, 0);
  for (let i = 0; i < 6; i++) {
    const band = cyl(
      sock,
      i % 2 ? milk : red,
      -i * 0.227,
      0,
      0,
      0.291 - i * 0.032,
      0.263 - i * 0.032,
      0.239,
      8,
    );
    band.rotation.z = -Math.PI * 0.5;
  }
  bake(sock);
  const roofBird = gull(station);
  roofBird.root.position.set(-2.44, 3.624, -1.43);
  roofBird.root.rotation.y = 0.648;
  const label = group(yard, 0, 3.077, -0.63);
  const board = document.createElement('canvas');
  board.width = 512;
  board.height = 132;
  const ctx = board.getContext('2d');
  ctx.fillStyle = '#153e49';
  ctx.fillRect(0, 0, 512, 132);
  ctx.lineWidth = 7;
  ctx.strokeStyle = '#ebb65b';
  ctx.strokeRect(4, 4, 504, 124);
  ctx.fillStyle = '#ffeab4';
  ctx.font = '900 96px sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('Ф О Т О', 256, 73);
  const map = new T.CanvasTexture(board);
  map.colorSpace = T.SRGBColorSpace;
  shape(label, new T.PlaneGeometry(2.68, 0.677), new T.MeshBasicMaterial({ map }));
  const card = group(home.hinge, -0.819, 1.053, 0.176);
  card.rotation.z = -0.106;
  box(card, milk, 0, 0, 0, 0.728, 0.829, 0.029);
  const paper = new T.MeshBasicMaterial({ color: 0xffffff });
  const print = shape(card, new T.PlaneGeometry(0.646, 0.646), paper, 0, 0.045, 0.02);
  print.castShadow = false;
  card.visible = false;
  const stubMap = new T.CanvasTexture(ticket());
  stubMap.colorSpace = T.SRGBColorSpace;
  const stub = shape(
    home.room,
    new T.PlaneGeometry(0.771, 0.36),
    new T.MeshBasicMaterial({ map: stubMap, alphaTest: 0.49 }),
    1.514,
    0.852,
    -3.78,
  );
  stub.rotation.z = 0.116;
  stub.visible = stub.castShadow = false;
  const feather = group(home.room, 2.117, 1.396, -3.36);
  feather.rotation.z = -0.29;
  cyl(feather, gold, 0, -0.073, 0, 0.008, 0.019, 0.864, 7);
  for (const s of [-1, 1])
    for (let i = 0; i < 6; i++) {
      const w = [0.042, 0.061, 0.071, 0.068, 0.053, 0.024][i];
      ell(
        feather,
        i > 3 ? 0x424e6b : milk,
        s * w * 0.77,
        -0.172 + 0.091 * i,
        -0.012,
        w * 1.38,
        0.215,
        0.059,
      ).rotation.z = -0.477 * s;
    }
  bake(feather);
  feather.visible = false;
  let lastPrint;
  return {
    west,
    home,
    card,
    gate,
    lamps,
    gullModel,
    update(g, t, offset, photo) {
      west.visible = true;

      station.visible = offset < -9;
      if (station.visible) home.update(g, t);
      const wide = g.phase === 'voyage' && g.age >= 3.06;
      roads.visible = gate.visible = !wide;
      headland.visible = !wide && g.phase !== 'win';
      anchored.visible = g.phase !== 'win';
      if (wide) station.visible = true;
      feather.visible = g.phase === 'win' && g.port.flight.won;
      stub.visible = g.phase === 'win' && g.port.tram.story === 'safe';
      if (g.phase === 'win') {
        home.room.add(card);
        card.position.set(1.54, 1.551, -3.825);
        card.scale.setScalar(1.36);
      } else if (card.parent !== home.hinge) {
        home.hinge.add(card);
        card.position.set(-0.819, 1.053, 0.176);
        card.scale.setScalar(1);
      }
      roofBird.root.visible = !['voyage', 'win'].includes(g.phase);

      yard.visible = offset < 1 && !wide;
      float.position.y = -0.474 + g.water * 0.61 + Math.sin(2.138 * t) * 0.031;
      float.rotation.z = Math.cos(2.138 * t) * 0.065;
      rig.rotation.x = 0.021 * Math.sin(t * 2.62);
      gate.scale.y = openLane(g)
        ? 0.002
        : g.houses[0].mode === 'cross'
          ? 1 - 0.998 * smooth(g.houses[0].age / 0.42)
          : 1;
      sock.rotation.z = 0.169 + 0.183 * Math.sin(t * 2.63);
      sock.rotation.y = 0.373 * Math.sin(t * 1.733);
      roofBird.flap(t, g.card?.type === 'memory' && g.card.age < 0.711);
      roofBird.root.rotation.y = 0.58 + 0.27 * Math.sin(1.826 * t);
      const a = g.timer;
      const perched = a === null ? 0 : smooth((a - 0.238) / 1.871);
      const shy = g.time < g.shyUntil;
      gullModel.root.position.set(
        -1.6 + perched * 2.617 - 1.383 * Math.sin(Math.PI * perched),
        3.627 -
          perched * 2.968 +
          Math.sin(perched * 3.14159) * 0.13 +
          0.084 * Math.sin(t * 5) +
          (shy ? 1.244 : 0),
        -0.631 + perched * 3.32,
      );
      gullModel.root.rotation.y = 0.33 - perched * 3.12;
      gullModel.flap(t, perched > 0.014 || shy);
      lamps.forEach(({ bulb, halo }, i) => {
        const on = a !== null && a >= TICK * i;
        bulb.material.color.setHex(on ? 0xffffa7 : 0x976041);
        halo.visible = on;
      });
      card.visible = !!photo;
      const negative = g.photo || photo;
      if (card.visible && lastPrint !== negative) {
        if (!paper.map) {
          paper.map = new T.CanvasTexture(photo);
          paper.map.colorSpace = T.SRGBColorSpace;
          paper.needsUpdate = true;
        }
        paper.map.image = photo;
        paper.map.needsUpdate = true;
        lastPrint = negative;
      }
    },
  };
}

// The two close-ups look through a real doorway. At the end we remove
// the front wall and reveal the same room from the other side of the sill.
function cabinInterior(parent) {
  const room = group(parent),
    wooden = group(room),
    floor = group(room);
  room.userData.floor = floor;
  for (let j = 0; j < 38; j++) {
    box(
      wooden,
      [0x803c2b, 0x96462d, 0x9b4e34, 0xbd6540][j % 4],
      0,
      0.109 + j * 0.223,
      -4.034,
      24,
      0.217,
      0.138,
    );
    box(floor, [0xb46238, 0xc5824f, 0xbb6f3a][j % 3], 0, -0.045, -3.93 + j * 0.308, 24, 0.177, 0.305);
  }
  box(floor, 0x743c2e, 0, -0.061, 32, 28, 0.148, 56);
  for (const x of [-3.47, -1.996, 0.78, 2.377, 3.54])
    box(wooden, 0x653021, x, 1.634, -3.873, 0.164, 3.583, 0.188);
  for (const y of [0.143, 2.63, 3.32]) box(wooden, 0x693424, 0, y, -3.811, 24, 0.184, 0.198);
  const window = group(wooden, -0.556, 1.749, -3.788);
  face(window, 0xff9836, 0, 0, 0, 0.891);
  ring(window, 0x522d36, 0, 0, 0.055, 0.864, 0.119);
  ring(window, brass, 0, 0, 0.141, 0.857, 0.055);
  for (let i = 0; i < 12; i++)
    ell(
      window,
      0xffcd6b,
      Math.sin((i * Math.PI) / 6) * 0.871,
      Math.cos((i * Math.PI) / 6) * 0.871,
      0.173,
      0.077,
      0.077,
      0.061,
    );
  for (const r of [0, Math.PI / 2]) box(window, timber, 0, 0, 0.172, 0.074, 1.739, 0.065).rotation.z = r;
  for (let i = 0; i < 4; i++) box(wooden, 0x552d2b, 2.236, 0.273 + i * 0.107, -3.49, 2.58, 0.071, 0.556);
  box(wooden, 0xa45631, 2.21, 0.723, -3.434, 2.813, 0.147, 0.808, 0.038);
  for (const x of [1.124, 3.277]) box(wooden, timber, x, 0.384, -3.29, 0.138, 0.562, 0.142);
  for (let i = 0; i < 5; i++)
    ring(wooden, trim, 2.052, 0.842 + 0.068 * i, -3.32, 0.224, 0.042).rotation.x = Math.PI / 2;
  const lamp = group(wooden, 2.79, 1.284, -3.377);
  cyl(lamp, 0xffe399, 0, 0, 0, 0.17, 0.225, 0.621, 10);
  for (const s of [-1, 1]) cyl(lamp, dark, 0, s * 0.318, 0, 0.158, 0.266, 0.149, 10);
  ring(lamp, ink, 0, 0.289, 0, 0.264, 0.021);
  cyl(wooden, blue, -2.337, 0.615, -3.311, 0.52, 0.509, 1.144, 12);
  for (const y of [0.184, 0.916]) cyl(wooden, ink, -2.337, y, -3.311, 0.532, 0.532, 0.088);
  buoy(wooden, -2.513, 1.959, -3.643);
  bake(floor);
  bake(wooden);
  glow(room, -0.61, 1.872, -3.367, 3.831);
  glow(room, 2.79, 1.291, -3.072, 2.722);
  return room;
}
function stationBoots(house) {
  const boots = [];
  for (const side of pair)
    for (const front of pair) {
      const boot = group(house);
      cyl(boot, 0x233d58, 0, 0.882, 0, 0.336, 0.292, 1.071, 10);
      cyl(boot, brass, 0, 0.539, 0, 0.419, 0.406, 0.63, 10);
      cyl(boot, 0xd35825, 0, 0.792, 0, 0.438, 0.453, 0.184, 10);
      box(boot, gold, 0, 0.287, 0.179, 0.823, 0.488, 1.224, 0.162);
      box(boot, dark, 0, 0.096, 0.192, 0.868, 0.188, 1.272, 0.079);
      bake(boot);
      const foam = group(house);
      for (let i = 0; i < 18; i++) {
        const angle = (Math.PI * i) / 9;
        const x = Math.sin(angle) * 0.72,
          z = Math.cos(angle) * 0.834;
        ell(foam, i % 3 ? 0xffdda7 : 0xfffbe0, x, 0.031, z, 0.268, 0.108, 0.238);
        if (i % 2)
          ell(foam, milk, x * 1.12, 0.267 + Math.cos(i) * 0.138, z * 1.13, 0.094, 0.268, 0.132).rotation.z =
            -x;
      }
      bake(foam);
      foam.children[0].castShadow = false;
      boots.push({ boot, side, front, foam });
    }
  return boots;
}
