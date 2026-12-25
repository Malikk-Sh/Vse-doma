import * as T from 'three';
import { ink, black, milk, gold, group, ell, cyl, box, prism, ring, shade, bake, shape } from './shapes.js';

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
  const fur = 0x343338,
    cream = 0xffecc9,
    vest = 0xed4824;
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
    0xffdb9c,
    [
      [-0.073, 0.701, 0.323, 0.334],
      [0.08, 0.706, 0.322, 0.337],
    ],
    12,
  );
  ring(belly, gold, 0, 1.08, -0.061, 0.069, 0.021).rotation.y = Math.PI / 2;
  bake(belly);
  const tail = group(body, 0, 0.674, -0.485);
  tail.scale.set(1.05, 1.22, 1.46);
  loft(tail, fur, [
    [-0.497, 0.367, 0.09, 0.11],
    [-0.429, 0.228, 0.153, 0.197],
    [-0.314, 0.14, 0.164, 0.19],
    [-0.155, 0.044, 0.116, 0.118],
    [0.05, 0, 0.07, 0.07],
  ]);
  loft(tail, cream, [
    [-0.569, 0.388, 0, 0],
    [-0.521, 0.422, 0.112, 0.137],
    [-0.446, 0.454, 0.136, 0.14],
    [-0.359, 0.519, 0.102, 0.107],
    [-0.23, 0.62, 0, 0],
  ]);
  for (let i = 0; i < 3; i++) {
    const tuft = cyl(tail, cream, 0, 0.5 - i * 0.029, -0.49 + i * 0.043, 0, 0.075, 0.246, 5);
    tuft.rotation.x = 0.73;
    tuft.rotation.z = (i - 1) * 0.349;
  }
  bake(tail);
  const legs = [];
  for (const z of [-0.36, 0.355])
    for (const x of [-0.159, 0.159]) {
      const leg = group(body, x, 0.593, z);
      ell(leg, fur, 0, -0.077, 0, 0.198, 0.374, z < 0 ? 0.298 : 0.206);
      cyl(leg, fur, 0, -0.224, 0, 0.088, 0.062, 0.27, 7).rotation.x = z < 0 ? 0.28 : 0;
      cyl(leg, cream, 0, -0.395, z < 0 ? -0.029 : 0, 0.076, 0.084, 0.257, 8).rotation.x = z < 0 ? -0.27 : 0;
      ell(leg, cream, 0, -0.513, 0.044, 0.192, 0.172, 0.252);
      legs.push(bake(leg));
    }
  const head = group(body, 0, 1.061, 0.546),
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
      [0.392, -0.075, 0.125, 0.099],
      [0.488, -0.041, 0.083, 0.071],
      [0.509, -0.037, 0, 0],
    ],
    10,
  );
  ell(skull, 0x211e21, 0, 0.007, 0.475, 0.165, 0.135, 0.145);
  ell(skull, 0xffead3, -0.022, 0.051, 0.523, 0.05, 0.024, 0.036);
  for (const s of [-1, 1]) {
    const tuft = cyl(skull, fur, s * 0.207, -0.047, -0.095, 0, 0.101, 0.34, 4);
    tuft.rotation.x = -1.85;
    tuft.rotation.z = -s * 0.66;
  }
  bake(skull);
  const eyes = [];
  for (const s of [-1, 1]) {
    const eye = group(head, s * 0.162, 0.086, 0.205);
    eye.rotation.y = s * 0.48;
    ell(eye, 0xffe6bc, 0, 0, 0, 0.148, 0.137, 0.075);
    ell(eye, 0x231e21, -0.013 * s, 0.003, 0.041, 0.09, 0.111, 0.048);
    ell(eye, 0xffffff, -0.013 * s + 0.009, 0.032, 0.063, 0.043, 0.039, 0.024);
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
      [0.023, 0.113],
      [0.17, 0.085],
      [0.266, -0.117],
      [0.21, -0.195],
      [0.084, -0.139],
    ],
    0,
    0,
    0,
    0.097,
    0.022,
  );
  flop.rotation.y = 0.35;
  bake(flop);
  const mouth = group(head, 0, -0.184, 0.312);
  ell(mouth, 0x411c26, 0, 0, 0, 0.232, 0.124, 0.23);
  ell(mouth, 0xed8069, 0, -0.036, 0.078, 0.117, 0.086, 0.173);
  bake(mouth);
  const shadow = shade(root, 0.779, 1.286);
  root.scale.setScalar(1.03);
  return {
    root,
    update(d, t, since, pose) {
      root.position.set(d.x, 0, d.z);
      root.rotation.y = d.yaw;
      head.scale.setScalar(1.085);
      const run = d.speed,
        wave = Math.sin(d.gait),
        bark = Math.max(0, 1 - since / 0.34);
      body.position.y = run * Math.abs(wave) * 0.071 + Math.sin(4 * t) * 0.009;
      body.rotation.x = run * 0.062 - bark * 0.094;
      tail.rotation.y = Math.sin(t * 7) * 0.441;
      tail.rotation.x = 0.153 * Math.sin(t * 5.7);
      head.rotation.x = -0.06 - (0.18 + Math.sin(t * 2.7) * 0.057) * (1 - run) - bark * 0.39;
      head.rotation.y = pose * 0.26 + Math.sin(t * 2.1) * 0.165 * (1 - run);
      head.rotation.z = pose * Math.sin(t * 1.7) * 0.071;
      head.position.y = 1.061 + bark * 0.065;
      flop.rotation.z = -0.109 + run * wave * 0.34 - bark * 0.46;
      ear.rotation.z = 0.116 + wave * run * 0.1;
      legs.forEach((v, i) => {
        v.rotation.x = wave * (i === 0 || i === 3 ? 1 : -1) * run * 0.61;
      });
      for (const eye of eyes) eye.scale.y = (t + 1.12) % 3.81 < 0.11 ? 0.05 : 1;
      mouth.scale.y = 0.35 + bark * 1.25 + run * 0.48;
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
  ell(torso, skin, 0, 1.22, 0, 0.82, 0.79, 0.78);
  ell(torso, hair, 0, 1.24, -0.163, 0.84, 0.42, 0.55);
  ell(torso, 0x682b31, 0, 1.039, 0.327, 0.258, 0.21, 0.128);
  for (const s of [-1, 1]) {
    ell(torso, skin, s * 0.39, 1.19, 0, 0.16, 0.205, 0.152);
    ell(torso, apron, s * 0.33, 0.79, 0.06, 0.24, 0.31, 0.27);
    ell(torso, skin, s * 0.442, 0.9, 0.248, 0.18, 0.21, 0.445).rotation.x = -0.61;
    ell(torso, skin, s * 0.455, 1.026, 0.409, 0.198, 0.208, 0.212);
    ell(torso, milk, s * 0.107, 1.335, 0.33, 0.15, 0.207, 0.106);
    ell(torso, ink, s * 0.097, 1.363, 0.375, 0.069, 0.092, 0.04);
    ell(torso, hair, s * 0.132, 1.165, 0.376, 0.345, 0.148, 0.154).rotation.z = s * 0.275;
    ell(torso, hair, s * 0.14, 1.458, 0.294, 0.179, 0.047, 0.067).rotation.z = -s * 0.2;
  }
  ell(torso, 0xf77446, 0, 1.245, 0.424, 0.261, 0.227, 0.249);
  bake(torso);
  shade(root, 0.83, 0.68);
  const shoes = [-0.14, 0.14].map((x) => {
    const foot = group(root, x, 0.39, 0);
    cyl(foot, 0x394263, 0, -0.124, 0, 0.11, 0.095, 0.267);
    ell(foot, ink, 0, -0.296, 0.035, 0.23, 0.197, 0.327);
    return bake(foot);
  });
  root.scale.setScalar(0.91);
  return {
    root,
    update(g, t) {
      const returning = g.phase === 'return';
      root.visible = returning || g.phase === 'call';
      root.position.set(g.baker.x, 0, g.baker.z);
      root.rotation.y = returning ? Math.PI : 1.04 + Math.cos(t * 2.6) * 0.16;
      torso.position.y = Math.abs(Math.sin(t * 8)) * 0.068;
      shoes[0].rotation.x = Math.sin(t * 8) * 0.62;
      shoes[1].rotation.x = -shoes[0].rotation.x;
    },
  };
}

export function gull(scene, chef = false) {
  const root = group(scene),
    bob = group(root);
  ell(bob, milk, 0, 0.253, 0, 0.448, 0.46, 0.7);
  ell(bob, milk, 0, 0.474, 0.213, 0.422, 0.434, 0.41);
  box(bob, 0xe68c22, 0, 0.435, 0.449, 0.178, 0.095, 0.238, 0.044);
  if (chef) {
    cyl(bob, milk, 0, 0.728, 0.213, 0.185, 0.166, 0.22);
    for (let i = -1; i < 2; i++)
      ell(bob, 0xffffff, 0.131 * i, 0.855 - Math.abs(i) * 0.033, 0.21, 0.265, 0.255, 0.353);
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
    flap(t, flying) {
      wings.forEach((w, i) => (w.rotation.z = (i ? 1 : -1) * (flying ? Math.sin(t * 14) * 0.79 : -1.22)));
    },
  };
}
