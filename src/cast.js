import { mix } from './math.js';
import { pawCorrection, LIP, TOE } from './terrain.js';
import { bakerPose } from './market.js';
import { DOG_SCALE, KEEPER_SCALE } from './motion.js';
import { legPose, smooth } from './motion.js';
import * as T from 'three';
import {
  ink,
  black,
  milk,
  gold,
  group,
  ell,
  cyl,
  box,
  prism,
  ring,
  tube,
  shade,
  bake,
  shape,
} from './shapes.js';

// Tapered cross-sections along the local forward axis; visible facets carry the paint.
function loft(p, c, sections, n = 9) {
  const pos = [],
    index = [];
  sections.forEach(([z, y, w, h], j) => {
    for (let i = 0; i < n; i++) {
      const a = (i * Math.PI * 2) / n;
      pos.push(Math.cos(a) * w, y + Math.sin(a) * h, z);
      if (!j) continue;
      const b = j * n + i,
        f = j * n + ((i + 1) % n);
      index.push(b - n, f - n, f, b - n, f, b);
    }
  });
  const g = new T.BufferGeometry();
  g.setAttribute('position', new T.Float32BufferAttribute(pos, 3));
  g.setIndex(index);
  g.computeVertexNormals();
  return shape(p, g, c);
}
export function makeDog(scene) {
  const root = group(scene),
    body = group(root),
    belly = group(body);
  const fur = 0x30313e,
    cream = 0xfff0ce,
    vest = 0xfa4420;
  loft(belly, fur, [
    [-0.64, 0.58, 0, 0],
    [-0.508, 0.65, 0.25, 0.24],
    [-0.35, 0.67, 0.27, 0.25],
    [0.221, 0.68, 0.26, 0.25],
    [0.464, 0.73, 0.265, 0.338],
    [0.586, 0.871, 0.224, 0.205],
    [0.65, 0.88, 0, 0],
  ]);
  loft(belly, cream, [
    [0.359, 0.676, 0, 0],
    [0.46, 0.68, 0.165, 0.269],
    [0.57, 0.79, 0.162, 0.302],
    [0.725, 0.91, 0.089, 0.129],
    [0.769, 0.945, 0, 0],
  ]);
  for (let i = 0; i < 5; i++) {
    const a = prism(
      belly,
      cream,
      [
        [-0.052, 0.07],
        [0.032, -0.165],
        [0.086, 0.072],
      ],
      (i - 2) * 0.059,
      0.665 - Math.abs(i - 2) * 0.016,
      0.583,
      0.072,
      0,
    );
    a.rotation.x = -0.26;
    a.rotation.z = (i - 2) * 0.24;
  }
  loft(
    belly,
    vest,
    [
      [-0.426, 0.693, 0.198, 0.19],
      [-0.384, 0.695, 0.309, 0.311],
      [-0.266, 0.695, 0.32, 0.322],
      [0.241, 0.71, 0.312, 0.326],
      [0.371, 0.709, 0.31, 0.303],
      [0.398, 0.72, 0.249, 0.265],
    ],
    12,
  );
  loft(
    belly,
    0xffebbd,
    [
      [-0.073, 0.701, 0.323, 0.334],
      [0.08, 0.706, 0.322, 0.337],
    ],
    12,
  );
  ring(belly, gold, 0, 1.08, -0.061, 0.069, 0.021).rotation.y = Math.PI / 2;
  // Leather edging, the lifting handle and the brass attachment for the lead.
  for (const z of [-0.365, 0.355]) {
    const rim = z < 0 ? 0x923022 : 0x9f3921;
    loft(
      belly,
      rim,
      [
        [z - 0.024, 0.705, 0.313, 0.316],
        [z + 0.023, 0.705, 0.315, 0.32],
      ],
      12,
    );
  }
  for (const sign of [-1, 1]) {
    box(belly, 0x4a2d32, sign * 0.313, 0.65, 0.002, 0.052, 0.176, 0.172, 0.028);
    box(belly, 0xf5bd5f, sign * 0.34, 0.65, 0.002, 0.022, 0.107, 0.099, 0.009);
    box(belly, 0x752f23, sign * 0.355, 0.653, 0.002, 0.009, 0.057, 0.063);
    for (let i = 0; i < 5; i++)
      box(belly, 0xff9451, sign * 0.307, 0.776, -0.292 + i * 0.047, 0.016, 0.013, 0.024);
    tube(
      belly,
      0xf1713a,
      [
        [sign * 0.26, 0.83, -0.35],
        [sign * 0.287, 0.842, 0],
        [sign * 0.255, 0.845, 0.354],
      ],
      0.012,
    );
  }
  tube(
    belly,
    0x712929,
    [
      [0, 0.991, -0.294],
      [0, 1.08, -0.24],
      [0, 1.09, -0.09],
      [0, 1.024, -0.032],
    ],
    0.027,
  );
  // Wedges on the neck and flank break up the silhouette.
  ell(belly, fur, 0, 0.98, 0.44, 0.468, 0.626, 0.482);
  for (const s of [-1, 1]) {
    for (let i = 0; i < 4; i++) {
      const hair = cyl(
        belly,
        i === 1 ? 0x3e3a40 : fur,
        s * (0.184 + 0.021 * i),
        0.704 + 0.089 * i,
        0.48,
        0.097,
        0,
        0.342,
        5,
      );
      hair.rotation.x = 0.45;
      hair.rotation.z = s * 0.48;
    }
  }
  bake(belly);
  const tail = group(body, 0, 0.653, -0.465);

  // A fan of tapering locks instead of a sphere on the end of the tail.
  loft(tail, fur, [
    [-0.823, 0.405, 0.047, 0.067],
    [-0.752, 0.365, 0.124, 0.163],
    [-0.605, 0.244, 0.191, 0.221],
    [-0.475, 0.131, 0.171, 0.189],
    [-0.289, 0.046, 0.128, 0.139],
    [-0.074, 0.042, 0.087, 0.109],
    [0.07, 0.009, 0.126, 0.112],
  ]);
  for (let k = 0; k < 6; k++) {
    const s = k % 2 ? 1 : -1,
      u = Math.floor(k / 2);
    const tuft = cyl(
      tail,
      k < 2 ? 0x403944 : fur,
      s * (0.087 + u * 0.021),
      0.09 + 0.055 * u,
      -0.375 - 0.092 * u,
      0,
      0.116,
      0.341,
      4,
    );
    tuft.rotation.x = -1.98 + 0.38 * u;
    tuft.rotation.z = -s * 0.28;
  }
  loft(tail, cream, [
    [-0.846, 0.501, 0, 0],
    [-0.812, 0.526, 0.082, 0.135],
    [-0.73, 0.516, 0.145, 0.186],
    [-0.592, 0.594, 0.132, 0.153],
    [-0.46, 0.699, 0.067, 0.078],
    [-0.388, 0.76, 0, 0],
  ]);
  for (let k = 0; k < 6; k++) {
    const s = k % 2 ? 1 : -1,
      u = Math.floor(k / 2);
    const tuft = cyl(
      tail,
      k === 4 ? 0xffdda9 : cream,
      s * (0.061 + 0.028 * u),
      0.573 + 0.024 * u,
      -0.726 + 0.034 * u,
      0,
      0.078,
      0.33 + 0.028 * u,
      4,
    );
    tuft.rotation.x = 0.36 + 0.282 * u;
    tuft.rotation.z = -s * 0.19;
  }
  bake(tail);
  const legs = [];
  for (const front of [false, true])
    for (const side of [-1, 1]) {
      const hip = group(root, side * 0.163, 0, front ? 0.36 : -0.37);
      const upper = group(hip),
        lower = group(hip),
        foot = group(hip);
      cyl(upper, fur, 0, -0.17, 0, front ? 0.1 : 0.139, front ? 0.069 : 0.082, 0.364, 8);
      ell(upper, fur, 0, -0.056, 0, front ? 0.209 : 0.254, 0.352, front ? 0.217 : 0.363);
      cyl(upper, fur, 0, -0.262, -0.06, 0.08, 0, 0.217, 4).rotation.x = 0.64;
      cyl(lower, fur, 0, -0.046, 0, 0.076, 0.068, 0.142, 7);
      cyl(lower, cream, 0, -0.206, 0, 0.068, 0.074, 0.263, 8);
      cyl(lower, cream, 0, -0.105, 0.043, 0, 0.036, 0.153, 5).rotation.x = 0.31;
      ell(foot, cream, 0, 0, 0.032, 0.192, 0.177, 0.235);
      for (let k = -1; k <= 1; k++)
        ell(foot, cream, k * 0.054, -0.031, 0.109 - 0.019 * Math.abs(k), 0.081, 0.115, 0.126);
      legs.push({ front, side, upper: bake(upper), lower: bake(lower), foot: bake(foot) });
    }
  // The bones point down their local Y axis.
  function place(bone, y, z, toY, toZ) {
    bone.position.y = y;
    bone.position.z = z;
    bone.rotation.x = Math.atan2(z - toZ, y - toY);
    bone.scale.y = Math.hypot(toY - y, toZ - z) / 0.34;
  }
  const head = group(body, 0, 1.176, 0.564),
    skull = group(head);
  loft(
    skull,
    fur,
    [
      [-0.314, 0, 0, 0],
      [-0.25, 0, 0.18, 0.208],
      [-0.11, 0.02, 0.26, 0.286],
      [0.071, 0.023, 0.274, 0.264],
      [0.213, 0.002, 0.209, 0.191],
      [0.308, -0.048, 0.104, 0.133],
      [0.355, -0.073, 0, 0],
    ],
    10,
  );
  loft(
    skull,
    cream,
    [
      [0.046, -0.108, 0, 0],
      [0.125, -0.109, 0.206, 0.143],
      [0.225, -0.113, 0.193, 0.142],
      [0.409, -0.072, 0.125, 0.104],
      [0.53, -0.039, 0.083, 0.076],
      [0.553, -0.037, 0, 0],
    ],
    10,
  );
  ell(skull, 0x211e21, 0, 0.007, 0.528, 0.165, 0.135, 0.145);
  ell(skull, 0xffead3, -0.022, 0.051, 0.576, 0.05, 0.024, 0.036);
  for (const s of [-1, 1]) {
    const tuft = cyl(skull, fur, s * 0.207, -0.047, -0.095, 0, 0.101, 0.34, 4);
    tuft.rotation.x = -1.85;
    tuft.rotation.z = -s * 0.66;
  }
  // A narrow white blaze continues up the bridge of the nose.
  loft(skull, cream, [
    [0.114, 0.264, 0, 0],
    [0.18, 0.187, 0.041, 0.039],
    [0.243, 0.108, 0.032, 0.056],
    [0.31, 0.048, 0.042, 0.05],
    [0.427, -0.003, 0.061, 0.041],
    [0.49, 0, 0, 0],
  ]);
  for (const s of [-1, 1]) {
    for (let i = 0; i < 3; i++) {
      ell(
        skull,
        0x785040,
        s * (0.152 - 0.013 * i),
        -0.078 - (i % 2) * 0.027,
        0.325 + 0.035 * i,
        0.021,
        0.022,
        0.022,
      );
    }
    const brow = ell(skull, 0xcba376, s * 0.173, 0.156, 0.145, 0.087, 0.031, 0.051);
    brow.rotation.z = -s * 0.236;
  }
  bake(skull);
  const eyes = [];
  for (const s of [-1, 1]) {
    const eye = group(head, s * 0.163, 0.071, 0.193);
    eye.rotation.y = s * 0.55;
    ell(eye, 0xffe6bc, 0, 0, 0, 0.127, 0.139, 0.069);
    ell(eye, 0x231e21, -0.013 * s, 0.003, 0.041, 0.084, 0.106, 0.046);
    ell(eye, 0xffffff, -0.013 * s + 0.009, 0.032, 0.063, 0.031, 0.034, 0.022);
    eyes.push(bake(eye));
  }
  const ear = group(head, -0.155, 0.171, 0),
    flop = group(head, 0.155, 0.171, -0.051);
  prism(
    ear,
    fur,
    [
      [-0.138, -0.106],
      [-0.126, 0.223],
      [-0.095, 0.242],
      [0.101, -0.008],
    ],
    0,
    0,
    0,
    0.092,
    0.012,
  );
  prism(
    ear,
    0x523f42,
    [
      [-0.093, -0.012],
      [-0.092, 0.166],
      [0.023, 0.014],
    ],
    0,
    0,
    0.062,
    0.01,
    0,
  );
  ear.rotation.x = -0.41;
  bake(ear);
  prism(
    flop,
    fur,
    [
      [-0.077, -0.054],
      [0.048, 0.161],
      [0.164, 0.128],
      [0.235, -0.104],
      [0.21, -0.195],
      [0.084, -0.139],
    ],
    0,
    0,
    0,
    0.097,
    0.022,
  );
  flop.rotation.y = 0.95;
  bake(flop);
  const mouth = group(head, 0, -0.174, 0.315);
  ell(mouth, 0x411c26, 0, 0, 0, 0.232, 0.124, 0.23);
  ell(mouth, 0xed8069, 0, -0.036, 0.078, 0.117, 0.086, 0.173);
  ell(mouth, cream, 0, -0.061, 0.014, 0.206, 0.054, 0.244);
  bake(mouth);
  const shadow = shade(root, 0.779, 1.286);
  root.scale.setScalar(DOG_SCALE);
  return {
    root,
    head,
    update(d, t, since, pose, acting = {}) {
      const { rest = 0, nap = 0, flinch = 0, paw = 0, notice = 0, glance = 0 } = acting;
      const { y = 0, pitch = 0, climb = 0, wind = 0 } = acting.ground || {};
      root.position.set(d.x, y + (d.height || 0), d.z);
      // World-space deck tilt first, then the dog's bearing in its tangent plane.
      // All four feet and the contact shadow inherit the same orientation.
      root.rotation.set(pitch, d.yaw, acting.ground?.roll || 0, 'XZY');
      head.scale.setScalar(1.039);
      const low = acting.crouch || 0;
      const run = d.speed * (1 - 0.38 * low),
        stride = d.gait * 1.396,
        wave = Math.sin(stride),
        bark = Math.max(0, 1 - since / 0.34);

      const alert = (t + 0.91) % 5.8;
      const listen = pose * smooth(alert / 0.42) * (1 - smooth((alert - 2.02) / 0.61));
      const inhale = Math.sin(3.1 * t);
      const lift = run * (0.086 * Math.abs(wave) - 0.006) + 0.009 * inhale + 0.043 * bark;
      body.position.y = lift - 0.329 * rest;
      body.rotation.x = 0.032 * run - 0.131 * bark - 0.032 * listen;
      body.rotation.z = 0.047 * wave * run + 0.041 * listen;
      tail.rotation.y =
        -0.68 * rest + (1 - 0.84 * nap) * Math.sin(t * 6.37) * (0.268 + 0.27 * run + 0.19 * listen);
      tail.rotation.x = 0.092 * Math.sin(t * 3.1) - 0.474 * run + 0.134 * bark + 0.026 * inhale;
      head.rotation.x = -0.097 - (0.11 + 0.056 * Math.sin(2 * t)) * (1 - run) - 0.29 * bark - 0.114 * listen;
      head.rotation.y = pose * 0.1 + 0.136 * Math.sin(1.73 * t) * (1 - run) - listen * 0.112;
      head.rotation.z = listen * 0.144 + pose * Math.sin(t * 1.7) * 0.043;
      head.position.y = 1.169 + 0.036 * bark + 0.012 * inhale - 0.292 * rest + 0.111 * flinch;
      head.position.z = 0.564 + 0.122 * rest;
      head.rotation.x += 0.299 * rest - 0.14 * flinch;
      head.rotation.z -= 0.16 * rest;
      const idle = (1 - run) * (1 - rest) * (1 - bark) * (1 - pose);
      const cycle = (t + 3.06) % 9.38;
      const sniff = idle * (1 - notice) * smooth((cycle - 2.8) / 0.52) * (1 - smooth((cycle - 4.1) / 0.49));
      head.rotation.x += sniff * (0.759 + 0.093 * Math.cos(t * 17)) - 0.34 * notice;
      head.position.y -= sniff * 0.383;
      body.rotation.x += 0.18 * sniff;
      head.rotation.z += 0.175 * notice + 0.14 * idle * Math.sin(t * 0.943);
      head.rotation.y += idle * 0.349 * Math.sin(0.93 * t) + glance * (1 - run * 0.45);
      tail.rotation.y += 0.39 * notice * Math.sin(13 * t);

      const twitch = Math.max(Math.cos(t * 2.7), 0) ** 12 * Math.sin(27 * t);
      flop.rotation.z = -0.131 + run * wave * 0.374 - bark * 0.56 + twitch * 0.128;
      ear.rotation.z =
        0.097 + 0.52 * nap - 0.46 * flinch + wave * run * 0.119 + 0.166 * listen + twitch * 0.24;
      const cocked = acting.alertEar || 0;
      ear.rotation.y = -0.93 * cocked;
      ear.rotation.x = -0.41 + 0.52 * cocked;
      flop.rotation.z += 0.95 * cocked;
      head.rotation.z -= 0.28 * cocked;
      if (wind || pitch) {
        const gust = wind * (0.64 + 0.23 * Math.sin(t * 4.3) + 0.13 * Math.sin(t * 13.8));
        head.rotation.x += climb * 0.148;
        head.position.z += climb * run * 0.055;
        body.rotation.x -= climb * run * 0.029;
        tail.rotation.x += (0.14 * climb - 0.12 * gust) * run;
        flop.rotation.z -= 0.44 * gust;
        flop.rotation.x = -0.35 * gust;
        ear.rotation.z += 0.17 * gust;
      } else flop.rotation.x = 0;
      body.position.y -= 0.318 * low;
      head.position.y -= 0.27 * low;
      head.position.z += 0.124 * low;
      head.rotation.x = mix(head.rotation.x, 0.156, low);
      ear.rotation.x -= 0.93 * low;
      flop.rotation.z -= 0.8 * low;
      tail.rotation.x += 0.56 * low;
      for (const leg of legs) {
        const { front, side, upper, lower, foot } = leg;
        const showPaw = front && side > 0 ? Math.max(listen, acting.hesitate || 0) * (1 - run) : 0;
        const p = legPose(front, side, stride, run, showPaw, lift);
        if (
          acting.ground &&
          ((d.x > -12 && d.x < 15.5 && d.z < 0.7) ||
            (d.z > LIP - 0.56 && d.z < TOE + 0.56) ||
            (d.z < -15.64 && d.z > -24.16 && Math.abs(d.x - 27.5) < 3.1))
        ) {
          const along = (front ? 0.36 : -0.37) + p.ankleZ + 0.032;
          const adjustment =
            pawCorrection(d, acting.ground, side * 0.163 * DOG_SCALE, along * DOG_SCALE) / DOG_SCALE;
          p.ankleY += adjustment;
          p.kneeY += 0.5 * adjustment;
        }
        p.hipY -= 0.285 * low;
        p.kneeY -= 0.112 * low;
        p.kneeZ += (front ? -0.11 : 0.14) * low;
        // Fold the rear hocks underneath him, with the forepaws stretched out on the rug.
        if (rest) {
          const raised = front ? Math.max(0, paw * side) : 0;
          p.hipY -= rest * 0.33;
          p.kneeY += (0.134 + raised * 0.094 - p.kneeY) * rest;
          p.kneeZ += ((front ? 0.105 : 0.192) - p.kneeZ) * rest;
          p.ankleY += 0.178 * raised * rest;
          p.ankleZ += ((front ? 0.433 : -0.114) + side * 0.054 - p.ankleZ) * rest;
          p.pitch += raised * 0.527;
        }
        place(upper, p.hipY, 0, p.kneeY, p.kneeZ);
        place(lower, p.kneeY, p.kneeZ, p.ankleY, p.ankleZ);
        foot.position.set(0, p.ankleY, p.ankleZ);
        foot.rotation.x = p.pitch;
      }
      const blink = (t + 1.12) % 3.81;
      for (const eye of eyes)
        eye.scale.y = 0.055 + (1 - nap) * 0.945 * smooth(Math.abs(blink - 0.079) / 0.078);
      mouth.scale.y = 0.44 - 0.32 * rest + bark * 1.16 + run * 0.48 + 0.09 * (inhale + 1);
      mouth.rotation.x = 0.16 + 0.18 * bark;
      shadow.scale.x = 0.369;
    },
  };
}

export function makeBaker(scene) {
  const root = group(scene),
    torso = group(root),
    skin = 0xffb06c,
    apron = 0xffecc8,
    hair = 0x683328;
  ell(torso, 0x414364, 0, 0.45, 0, 0.65, 0.46, 0.54);
  ell(torso, apron, 0, 0.68, 0, 0.75, 0.66, 0.61);
  const face = group(root),
    arms = [],
    hat = group(scene);
  cyl(hat, milk, 0, 0.083, 0, 0.302, 0.28, 0.238, 12);
  for (const s of [-1, 0, 1]) ell(hat, 0xfffcf3, s * 0.21, 0.276 - 0.068 * Math.abs(s), 0, 0.41, 0.388, 0.57);
  bake(hat);
  ell(face, skin, 0, 1.22, 0, 0.82, 0.79, 0.78);
  ell(face, hair, 0, 1.24, -0.163, 0.84, 0.42, 0.55);
  ell(face, 0x682b31, 0, 1.039, 0.327, 0.258, 0.21, 0.128);
  for (const s of [-1, 1]) {
    ell(face, skin, s * 0.39, 1.19, 0, 0.16, 0.205, 0.152);
    const arm = group(root, 0.33 * s, 0.86, 0.06);
    ell(arm, apron, 0, -0.091, 0, 0.266, 0.351, 0.28);
    ell(arm, skin, 0, -0.344, 0.1, 0.181, 0.422, 0.216).rotation.x = -0.44;
    ell(arm, skin, 0, -0.52, 0.184, 0.236, 0.214, 0.241);
    arms.push(bake(arm));
    ell(face, milk, s * 0.107, 1.335, 0.33, 0.15, 0.207, 0.106);
    ell(face, ink, s * 0.097, 1.363, 0.375, 0.069, 0.092, 0.04);
    ell(face, hair, s * 0.132, 1.165, 0.376, 0.345, 0.148, 0.154).rotation.z = s * 0.275;
    ell(face, hair, s * 0.14, 1.458, 0.294, 0.179, 0.047, 0.067).rotation.z = -s * 0.2;
  }
  ell(face, 0xf77446, 0, 1.245, 0.424, 0.261, 0.227, 0.249);
  bake(face);
  face.children[0].position.y = -1.148;
  face.position.y = 1.148;
  bake(torso);
  shade(root, 0.83, 0.68);
  const shoes = [-0.14, 0.14].map((x) => {
    const foot = group(root, x, 0.39, 0);
    cyl(foot, 0x394263, 0, -0.124, 0, 0.11, 0.095, 0.267);
    ell(foot, ink, 0, -0.296, 0.035, 0.23, 0.197, 0.327);
    return bake(foot);
  });
  root.scale.setScalar(KEEPER_SCALE);
  return {
    root,
    hat,
    update(g, t) {
      const p = bakerPose(g);
      hat.visible = (g.phase === 'call' || g.phase === 'return') && p.visible;
      hat.position.set(p.hatX, p.hatY + 0.17 * p.jolt, p.hatZ);
      hat.rotation.set(p.tilt, 0, -p.tilt);
      root.visible = (g.phase === 'return' || g.phase === 'call') && p.visible;
      root.position.set(p.x, p.jolt * 0.194, p.z);
      root.rotation.y = p.yaw;
      face.rotation.set(
        -p.look * 0.263 + 0.44 * p.grab + 0.49 * p.duck,
        p.look * 0.38,
        0.073 * p.stop * Math.sin(t * 4),
      );
      face.position.z = p.dash * 0.129 + 0.24 * p.duck;
      face.position.y = 1.148 + 0.053 * p.dash - 0.169 * p.duck + 0.017 * p.stop * Math.sin(t * 5);
      arms.forEach((v, i) => {
        const side = i ? 1 : -1;
        v.rotation.x =
          -0.55 - (i ? 1.76 : 1.27) * p.reach - 1.85 * p.grab + side * Math.sin(t * 13) * p.dash * 0.57;
        v.rotation.z = side * (0.28 + 0.58 * p.stop * (1 - p.stride) - 0.44 * p.grab);
      });
      torso.rotation.z = Math.sin(t * 8) * 0.047 - p.jolt * 0.21;
      torso.rotation.x = -0.24 * p.jolt + 0.422 * p.duck + 0.19 * p.dash;
      const pace = Math.sin(t * 14.1) * (0.11 + 0.97 * p.dash + 0.94 * Math.sin(Math.PI * p.stride));
      torso.position.y = Math.abs(pace) * 0.068 - 0.19 * p.duck;
      shoes[0].rotation.x = pace * 0.62;
      shoes[1].rotation.x = -shoes[0].rotation.x;
    },
  };
}

export function gull(scene, chef = false, young = false) {
  const root = group(scene),
    bob = group(root);
  root.scale.setScalar(0.715);
  ell(bob, milk, 0, 0.253, 0, 0.448, 0.46, 0.7);
  ell(bob, milk, 0, 0.474, 0.213, 0.422, 0.434, 0.41);
  box(bob, 0xe68c22, 0, 0.435, 0.449, 0.178, 0.095, 0.238, 0.044);
  if (chef) {
    cyl(bob, milk, 0, 0.728, 0.213, 0.185, 0.166, 0.22);
    for (let i = -1; i < 2; i++)
      ell(bob, 0xffffff, 0.131 * i, 0.855 - Math.abs(i) * 0.033, 0.21, 0.265, 0.255, 0.353);
  }
  if (young) {
    cyl(bob, 0x126e7a, 0, 0.367, 0.145, 0.215, 0.246, 0.089, 12);
    for (const s of [-1, 1])
      box(bob, 0x1b8c89, s * 0.059, 0.321, -0.265, 0.093, 0.041, 0.333).rotation.y = -s * 0.195;
    ell(bob, milk, 0, 0.677, 0.13, 0.087, 0.147, 0.162).rotation.x = 0.64;
  }
  const wings = [];
  for (const s of [-1, 1]) {
    ell(bob, black, s * 0.113, 0.506, 0.382, 0.059, 0.089, 0.059);
    box(bob, gold, s * 0.09, 0.03, 0.107, 0.116, 0.066, 0.213, 0.03);
    const wing = group(root, s * 0.154, 0.31, 0);
    ell(wing, 0xc0c1db, 0.217 * s, 0, -0.079, 0.6, 0.112, 0.31);
    ell(wing, 0x485072, 0.477 * s, 0, -0.14, 0.186, 0.08, 0.221);
    wings.push(bake(wing));
  }
  bake(bob);
  return {
    root,
    flap(t, flying, glide = 0) {
      wings.forEach((w, i) => {
        if (young) w.scale.x = 1 + 0.396 * glide;
        w.rotation.z =
          (i ? 1 : -1) * (flying ? Math.sin(t * 14) * (0.79 - 0.438 * glide) + 0.215 * glide : -1.22);
      });
    },
  };
}
