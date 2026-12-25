// The old print uses the same face and hat as the woman on the porch.
// Reuse the two mismatched ears, blaze and muzzle from the grown dog's rig.
import { faceOfZina } from '../src/zina.js';
import { group, box, ell, milk, red, gold } from '../src/shapes.js';

export function memoryPortrait(scene, dog) {
  const p = group(scene);
  const ochre = 0xffaa18,
    rubber = 0x203745;
  const coat = group(p, -0.091, 0.042, -0.121);
  ell(coat, ochre, 0, -0.344, 0, 1.716, 1.523, 1.096);
  const head = faceOfZina(p);
  head.position.set(-0.161, 0.432, 0.019);
  for (const s of [-1, 1]) {
    const arm = group(coat, s * 0.667, -0.372, 0.21);
    arm.rotation.z = s * 0.396;
    ell(arm, gold, 0, 0, 0, 0.579, 1.104, 0.629);
  }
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
