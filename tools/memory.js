// The old print exists only inside the booth and the wooden door frame.
// Reuse the two mismatched ears, blaze and muzzle from the grown dog's rig.
import { group, box, ell, cyl, tube, ring, ink, milk, red, gold } from '../src/shapes.js';

export function memoryPortrait(scene, dog) {
  const p = group(scene);
  const ochre = 0xffaa18,
    skin = 0xeaa071,
    hair = 0xd4cac0,
    rubber = 0x203745;
  const coat = group(p, -0.091, 0.042, -0.121);
  ell(coat, ochre, 0, -0.344, 0, 1.716, 1.523, 1.096);
  const head = group(p, -0.161, 0.432, 0.019);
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
    const arm = group(coat, s * 0.667, -0.372, 0.21);
    arm.rotation.z = s * 0.396;
    ell(arm, gold, 0, 0, 0, 0.579, 1.104, 0.629);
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
  // Arms folded around the same striped rug that sits on the step.
  const bundle = group(p, 0.249, -0.492, 0.731);
  bundle.rotation.z = 0.139;
  ell(bundle, milk, 0, -0.124, -0.01, 1.237, 0.941, 0.782);
  for (let i = -4; i <= 4; i++) {
    const x = 0.119 * i;
    const z = 0.396 * Math.sqrt(1 - (x / 0.605) ** 2);
    const roll = box(bundle, i % 2 ? 0xf9df9e : 0xd19242, x, -0.084, z, 0.141, 0.656, 0.077, 0.029);
    roll.rotation.y = x * 1.72;
  }
  const patch = group(bundle, 0.145, -0.113, 0.451);
  patch.rotation.z = -0.227;
  box(patch, red, 0, 0, 0, 0.267, 0.218, 0.019);
  for (let i = -2; i <= 2; i++)
    for (const s of [-1, 1]) box(patch, milk, i * 0.048, s * 0.083, 0.016, 0.027, 0.014, 0.006);
  const pup = dog.head;
  bundle.add(pup);
  pup.scale.setScalar(1.175);
  pup.position.set(0.102, 0.389, 0.19);
  pup.rotation.set(-0.056, -0.476, 0.171);
  for (const s of [-1, 1]) {
    ell(bundle, milk, s * 0.187, 0.22, 0.426, 0.184, 0.146, 0.209);
    const hand = group(p, s * 0.572 + 0.113, -0.69, 1.048);
    hand.rotation.z = s * 0.841;
    ell(hand, rubber, 0, 0, 0, 0.335, 0.516, 0.259);
    ell(hand, rubber, -s * 0.133, 0.113, 0, 0.125, 0.253, 0.161);
  }
  return p;
}
