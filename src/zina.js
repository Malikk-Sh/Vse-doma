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
    const b = group(torso, 0.234 * s, 0, 0);
    b.rotation.y = 0.18 * s;
    cyl(b, ink, 0, 0.402, 0, 0.128, 0.127, 0.421, 8);
    cyl(b, gold, 0, 0.317, 0, 0.164, 0.142, 0.365, 8);
    cyl(b, 0xdc6e19, 0, 0.45, 0, 0.184, 0.174, 0.071, 8);
    box(b, gold, 0, 0.141, 0.064, 0.304, 0.256, 0.518, 0.093);
    box(b, rubber, 0, 0.046, 0.069, 0.321, 0.092, 0.524, 0.028);
    const sleeve = group(torso, s * 0.438, 1.183, 0.02);
    sleeve.rotation.z = 0.268 * s;
    sleeve.rotation.x = s === 1 ? -0.908 : -0.13;
    ell(sleeve, ochre, 0, -0.099, 0, 0.311, 0.612, 0.362);
    cyl(sleeve, gold, 0, -0.339, 0, 0.155, 0.157, 0.081, 9);
    ell(sleeve, rubber, 0, -0.45, 0, 0.291, 0.316, 0.25);
    ell(sleeve, rubber, -s * 0.105, -0.431, 0.091, 0.119, 0.191, 0.147);
  }
  bake(torso);
  const broom = group(root, 0.558, 0.939, 0.397),
    brush = group(broom, 0, -0.871, 0);
  cyl(broom, 0xd39861, 0, 0.174, 0, 0.039, 0.037, 1.997, 8);
  cyl(broom, red, 0, 1.137, 0, 0.054, 0.054, 0.106, 9);
  box(brush, 0x96492b, 0, 0.053, 0, 0.65, 0.133, 0.154, 0.038);
  for (let i = -6; i <= 6; i++) {
    box(brush, i % 3 ? 0xc0cbb6 : milk, i * 0.054, -0.031, 0.02, 0.077, 0.107, 0.194, 0.022).rotation.z =
      0.066 * i;
  }
  bake(broom);
  return {
    root,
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
      const lean = (final ? 0.11 : waking ? 0.085 : 0) * Math.sin(t * 2.35);
      torso.rotation.x = 0.034 + lean;
      head.position.set(0, 1.731 + 0.012 * Math.sin(2.42 * t), 0.072 + lean * 0.53);
      head.rotation.x = (atDoor ? 0.18 : 0.289) + lean * 0.47;
      head.rotation.y =
        (atDoor ? 0.045 : 0.395) +
        0.211 * Math.sin(t * 1.1) +
        (waking || final ? 0 : 0.32 * smooth((g.dog.x + 27) / 4));
      head.rotation.z = -0.124 + 0.044 * Math.sin(t * 2.188);
      broom.visible = true;
      const beat = (knocks[g.phase] || []).reduce((v, k) => v + pulse(a, k - 0.227, 0.227), 0);
      const wipe = final ? pulse(a, 1.604, 2.38) : waking ? pulse(a, 1.64, 1.063) : 0;
      broom.rotation.z = -0.064 + 0.316 * wipe + 0.042 * Math.sin(t * 3);
      broom.rotation.x = -0.106 - 0.327 * wipe;
      broom.position.set(0.558 + 0.123 * wipe, 0.988 + 0.21 * beat - 0.113 * wipe, 0.397);
      if (atDoor) {
        const clear = clearMat(g);
        const lift = Math.sin(Math.PI * clear);
        root.position.x -= 0.11 * clear;
        root.rotation.y -= 0.36 * clear;
        broom.rotation.z = 0.59 - 1.07 * clear;
        broom.rotation.x = -0.49 + 0.59 * clear;
        broom.position.y = 0.87 + lift * 0.29 + clear * 0.11;
        head.rotation.x += 0.22 * (1 - clear);
        head.rotation.z -= 0.16 * lift;
      }
    },
  };
}
