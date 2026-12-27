import * as T from 'three';
import { box, cyl, ell, group, ring, tube, ink, milk, red, gold, bake, shade } from './shapes.js';
import { smooth } from './motion.js';
import { pulse, knocks, clearMat } from './story.js';
const ochre = 0xffaa18,
  skin = 0xeaa071,
  hair = 0xd4cac0,
  rubber = 0x203745;
export function faceOfZina(p) {
  const head = group(p);
  head.rotation.z = -0.131;
  head.rotation.y = 0.266;
  ell(head, 0xd58421, 0, 0.027, -0.123, 1.233, 1.311, 0.895);
  ell(head, skin, 0, -0.047, 0.18, 0.957, 0.933, 0.719);
  ell(head, hair, 0, 0.286, 0.037, 1.047, 0.571, 0.773);
  for (const s of [-1, 1]) {
    ell(head, hair, s * 0.412, 0.114, 0.268, 0.192, 0.492, 0.28).rotation.z = s * 0.235;
    ell(head, 0xea7751, s * 0.257, -0.17, 0.469, 0.155, 0.091, 0.042).rotation.y = s * 0.398;
    const eye = group(head, s * 0.183, -0.052, 0.547);
    eye.rotation.y = s * 0.265;
    ring(eye, 0x614033, 0, 0.008, 0, 0.139, 0.014);
    tube(
      eye,
      ink,
      [
        [-0.067, 0.01, -0.023],
        [0, 0.044, -0.023],
        [0.069, 0.023, -0.023],
      ],
      0.013,
      8,
    );
    ell(head, hair, s * 0.188, 0.127, 0.507, 0.169, 0.058, 0.048).rotation.z = s * 0.175;
  }
  tube(
    head,
    0x614033,
    [
      [-0.051, -0.039, 0.592],
      [0, -0.001, 0.599],
      [0.051, -0.039, 0.592],
    ],
    0.013,
    5,
  );
  ell(head, 0xec8456, 0, -0.125, 0.557, 0.213, 0.159, 0.178);
  tube(
    head,
    0x8c4035,
    [
      [-0.133, -0.218, 0.487],
      [-0.046, -0.258, 0.499],
      [0.059, -0.261, 0.498],
      [0.122, -0.225, 0.49],
    ],
    0.016,
    10,
  );
  for (let i = 0; i < 5; i++) {
    const bang = ell(
      head,
      i % 2 ? milk : hair,
      (i - 2) * 0.133,
      0.273 + 0.042 * Math.sin(i),
      0.369,
      0.32,
      0.334,
      0.185,
    );
    bang.rotation.z = -0.535;
  }
  cyl(head, ochre, 0, 0.41, 0.035, 0.416, 0.549, 0.408, 12);
  ell(head, gold, 0, 0.288, 0.127, 1.298, 0.162, 1.138);
  cyl(head, 0xdb7414, 0, 0.375, 0.036, 0.492, 0.542, 0.094, 12);
  return head;
}
export function zina(parent) {
  const root = group(parent),
    torso = group(root),
    head = bake(faceOfZina(root));
  head.scale.setScalar(0.707);
  shade(root, 0.95, 0.73, 0.027);
  cyl(torso, ochre, 0, 0.932, 0, 0.403, 0.545, 0.812, 10);
  cyl(torso, 0xc45c1f, 0, 0.546, 0, 0.536, 0.555, 0.077, 10);
  ell(torso, ochre, 0, 1.255, 0, 0.931, 0.514, 0.764);
  ell(torso, red, 0, 1.391, 0.02, 0.912, 0.243, 0.81);
  box(torso, red, -0.202, 1.208, 0.401, 0.161, 0.397, 0.09, 0.024).rotation.z = -0.43;
  for (let j = 0; j < 3; j++) ell(torso, ink, 0, 0.775 + 0.191 * j, 0.507 - 0.032 * j, 0.076, 0.077, 0.055);
  for (const s of [-1, 1]) {
    const b = group(root, 0.269 * s, 0, 0.081 * s);
    b.rotation.y = 0.18 * s;
    cyl(b, ink, 0, 0.402, 0, 0.128, 0.127, 0.421, 8);
    cyl(b, gold, 0, 0.317, 0, 0.164, 0.142, 0.365, 8);
    cyl(b, 0xdc6e19, 0, 0.45, 0, 0.184, 0.174, 0.071, 8);
    box(b, gold, 0, 0.141, 0.064, 0.304, 0.256, 0.518, 0.093);
    box(b, rubber, 0, 0.046, 0.069, 0.321, 0.092, 0.524, 0.028);
    bake(b);
  }
  bake(torso);
  const broom = group(root),
    brush = group(root);
  cyl(broom, 0xd39861, 0, 0.953, 0, 0.041, 0.039, 1.906, 9);
  cyl(broom, red, 0, 1.87, 0, 0.055, 0.055, 0.123, 9);
  box(brush, 0x96492b, 0, 0.053, 0, 0.65, 0.133, 0.154, 0.038);
  for (let i = -6; i <= 6; i++) {
    box(brush, i % 3 ? 0xc0cbb6 : milk, i * 0.054, -0.031, 0.02, 0.077, 0.107, 0.194, 0.022).rotation.z =
      0.066 * i;
  }
  bake(broom);
  bake(brush);
  const up = new T.Vector3(0, 1, 0),
    dir = new T.Vector3(),
    v = new T.Vector3();
  const arms = [-1, 1].map((s) => {
    const upper = cyl(root, ochre, 0, 0, 0, 0.151, 0.175, 1, 9);
    const lower = cyl(root, gold, 0, 0, 0, 0.13, 0.149, 1, 9);
    const cuff = ell(root, ochre, 0, 0, 0, 0.302, 0.29, 0.298);
    const hand = group(root);
    ell(hand, rubber, 0, 0, 0, 0.286, 0.276, 0.243);
    ell(hand, ink, -s * 0.079, 0.021, 0.081, 0.144, 0.171, 0.144);
    bake(hand);
    return { s, upper, lower, cuff, hand, shoulder: new T.Vector3(), elbow: cuff.position };
  });
  function bone(piece, a, b) {
    piece.position.lerpVectors(a, b, 0.5);
    v.subVectors(b, a);
    piece.scale.y = v.length() + 0.045;
    piece.quaternion.setFromUnitVectors(up, v.normalize());
  }
  return {
    root,
    broom,
    brush,
    arms,
    update(g, t) {
      const final = g.phase === 'win',
        a = g.age;
      const waking = g.phase === 'wake',
        atDoor = ['threshold', 'reply', 'board'].includes(g.phase);
      root.visible = !['homeward', 'voyage', 'back', 'lookout'].includes(g.phase);
      root.scale.setScalar(atDoor ? 0.866 : 1);
      root.position.set(
        final ? -1.021 : atDoor ? -0.657 : -1.898,
        final ? 0.018 : 0,
        final ? -2.527 : atDoor ? -1.681 : 0.889,
      );
      root.rotation.y = final ? 0.365 : atDoor ? 0.485 : 0.31;
      const clear = atDoor ? clearMat(g) : 0;
      const beat = (knocks[g.phase] || []).reduce((v, k) => v + pulse(a, k - 0.227, 0.227), 0);
      const nearby = 1 - smooth((Math.hypot(g.dog.x + 28.9, g.dog.z - 1.42) - 0.89) / 1.57);
      const watch = atDoor ? 1 : final ? 0.63 : Math.max(nearby, waking ? 1 - smooth((a - 1.73) / 0.62) : 0);
      const swing = Math.sin(t * 2.83 - 0.79) * (1 - 0.82 * watch);
      const lift = Math.sin(Math.PI * clear) * 0.24 + 0.148 * beat;
      root.position.x -= 0.11 * clear;
      root.rotation.y -= 0.36 * clear;
      torso.rotation.set(0.073 + 0.084 * (1 - watch) + 0.031 * swing, 0.147 * swing, -0.062 * swing);
      torso.position.set(0.103 * swing, -0.034 * (1 - watch) - 0.017 * beat, 0);
      head.position.set(
        0.169 * swing,
        1.733 + torso.position.y + 0.016 * Math.sin(t * 2.42),
        0.173 - 0.11 * watch,
      );
      head.rotation.set(
        0.32 - 0.21 * watch + 0.085 * beat,
        0.22 + 0.38 * watch + 0.174 * swing,
        -0.089 + 0.053 * Math.sin(t * 2.2),
      );
      brush.position.set(
        0.36 + 0.51 * swing - 0.95 * clear - 0.31 * nearby,
        0.091 + lift,
        0.951 + 0.146 * swing - 0.18 * watch,
      );
      brush.rotation.y = 0.27 * swing + 0.46 * clear;
      broom.position.copy(brush.position);
      dir.set(-0.565 + 0.099 * swing + 0.49 * clear, 1.53, -0.351 - 0.15 * swing).normalize();
      broom.quaternion.setFromUnitVectors(up, dir);
      for (const { s, upper, lower, hand, shoulder, elbow } of arms) {
        hand.position.copy(brush.position).addScaledVector(dir, s < 0 ? 1.352 : 0.819);
        shoulder
          .set(0.379 * s, 1.246, 0.041)
          .applyQuaternion(torso.quaternion)
          .add(torso.position);
        elbow.lerpVectors(shoulder, hand.position, 0.49);
        elbow.x += s * 0.171;
        elbow.z -= 0.051;
        elbow.y -= 0.182 + 0.056 * s * swing;
        bone(upper, shoulder, elbow);
        bone(lower, elbow, hand.position);
      }
    },
  };
}
