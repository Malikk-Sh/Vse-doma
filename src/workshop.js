import { box, cyl, ell, group, ring, tube, bake, gold, milk, red, ink } from './shapes.js';
import { carpenter, boots, elevation } from './living-shore.js';
import { benchPose, bootSwing, gust } from './launch.js';
import { villager } from './harbour-life.js';
import { spar } from './slip-model.js';

const sides = [-1, 1],
  tar = 0x5c3231,
  hemp = 0xe7bd7a,
  pine = 0xc98042,
  sea = 0x137269;
function rigging(root, moving, foreground) {
  const up = elevation(carpenter.x, carpenter.z),
    p = group(root, carpenter.x, up, carpenter.z);
  const shop = group(moving, carpenter.x, up, carpenter.z);
  // The derrick stands over the joiner's bench. Both hanging ends run
  // over the same pair of sheaves. A small lag is taken up in the line.
  for (const x of [0.67, 2.24]) {
    box(p, tar, x, 1.31, 0.53, 0.144, 2.984, 0.161);
    box(p, pine, x, 2.34, 0.53, 0.112, 0.724, 0.129).rotation.z = x > 1 ? 0.68 : -0.68;
    cyl(p, ink, x, 2.592, 0.398, 0.157, 0.157, 0.18, 9).rotation.x = Math.PI * 0.5;
    ring(p, hemp, x, 2.59, 0.269, 0.126, 0.024);
    box(p, pine, x, 0.31, 0.842, 0.127, 0.732, 0.17).rotation.x = -0.465;
    box(p, pine, x, 0.31, 0.29, 0.127, 0.732, 0.17).rotation.x = 0.465;
  }
  box(p, tar, 1.292, 2.782, 0.53, 2.937, 0.154, 0.189);
  box(p, hemp, 1.39, 2.725, 0.3, 1.741, 0.043, 0.039);
  box(p, 0xc9793e, 1.37, 0.681, 0.637, 1.945, 0.162, 0.868);
  for (let i = 0; i < 5; i++) box(p, i % 2 ? tar : pine, 1.09 + i * 0.257, 0.777, 0.793, 0.228, 0.066, 0.358);
  for (let i = 0; i < 23; i++) {
    const a = i * 2.39,
      x = 1.27 + 0.817 * Math.sin(a),
      z = -0.241 - 0.19 * Math.cos(a * 1.41);
    box(p, i % 2 ? hemp : pine, x, 0.041, z, 0.137, 0.025, 0.053).rotation.y = a;
  }
  foreground(p);
  const hoist = group(shop, 1.82, 1, 0.284);
  box(hoist, 0xa35933, 0, 0, 0, 1.04, 0.332, 0.33);
  for (const s of sides) {
    box(hoist, ink, s * 0.346, 0, 0, 0.082, 0.35, 0.36);
    cyl(hoist, hemp, s * 0.213, 0.36, 0, 0.024, 0.024, 0.596, 6).rotation.z = s * 0.65;
  }
  bake(hoist);
  const hand = villager(shop, 'fish');
  hand.root.scale.setScalar(0.91);
  hand.arms.forEach((a) => (a.visible = false));
  const arms = sides.map(() => [
    spar(shop, sea, 0.124),
    spar(shop, sea, 0.112),
    ell(shop, 0xffbd79, 0, 0, 0, 0.211, 0.242, 0.224),
  ]);
  const upLine = spar(shop, hemp, 0.027),
    downLine = spar(shop, hemp, 0.027),
    tail = spar(shop, hemp, 0.026);
  const hook = [0.54, 2.596, 0.302];
  return (g) => {
    const { haul, rise, glance, facing, sway } = benchPose(g);
    const lean = 0.168 - 0.252 * haul;
    hand.root.rotation.y = 1.32;
    hand.torso.rotation.x = lean;
    hand.torso.position.x = -0.69 * Math.sin(lean);
    hand.head.rotation.x = -0.14 + 0.327 * haul;
    hand.head.rotation.y =
      glance * Math.max(-1.39, Math.min(1.39, Math.atan2(Math.sin(facing - 1.32), Math.cos(facing - 1.32))));
    const grip = [0.47 - 0.121 * haul, 1.481 - 0.587 * haul, 0.243];
    upLine(hook, grip);
    tail(grip, [0.57, 0.087, 0.26 + sway]);
    for (const [i, s] of sides.entries()) {
      const [a, b, palm] = arms[i],
        y = grip[1] + 0.109 * s;
      const elbow = [0.207 - 0.108 * haul, 1.141 - 0.32 * haul + 0.112 * s, 0.12 - 0.287 * s - 0.046 * haul];
      const end = [grip[0] + ((hook[0] - grip[0]) * (y - grip[1])) / (hook[1] - grip[1]), y, grip[2]];
      a([0.065 + 0.41 * lean, 1.11 + 0.048 * s * haul, -s * 0.235], elbow);
      b(elbow, end);
      palm.position.set(...end);
    }
    hoist.position.set(1.87 + sway, 1 + 0.527 * rise, 0.31);
    hoist.rotation.z = -sway;
    downLine([2.112, 2.59, 0.296], [1.87 + sway, 1.53 + 0.527 * rise, 0.31]);
  };
}
function onPeg(root, moving, foreground) {
  const h = elevation(boots.x, boots.z);
  const p = group(root, boots.x, h, boots.z);
  for (const s of sides) box(p, tar, s * 0.491, 0.889, 0, 0.094, 2.43, 0.123);
  box(p, pine, 0, 1.96, 0, 1.517, 0.117, 0.127);
  foreground(p);
  const pair = sides.map((s) => {
    const a = group(moving, boots.x + s * 0.221, h + 1.93, boots.z);
    tube(
      a,
      hemp,
      [
        [0, 0, 0],
        [0.084, -0.116, 0],
        [0, -0.344, 0],
      ],
      0.02,
      6,
    );
    cyl(a, gold, 0, -0.577, 0, 0.199, 0.158, 0.518, 9);
    cyl(a, tar, 0, -0.41, 0, 0.204, 0.198, 0.065, 9);
    ell(a, gold, 0, -0.772, -0.091, 0.378, 0.235, 0.534);
    box(a, ink, 0, -0.891, -0.09, 0.364, 0.074, 0.524, 0.028);
    return bake(a);
  });
  return (g) =>
    pair.forEach((v, i) => {
      v.rotation.z = bootSwing(g, i) + 0.031 * gust(g.time, i);
      v.rotation.x = gust(g.time, i + 0.47) * 0.067;
    });
}
function hangingNet(moving) {
  const p = group(moving, 7.42, 5.274, 7.477);
  p.scale.set(0.73, 0.754, 1);
  for (let j = 0; j <= 5; j++) {
    const pts = [];
    for (let i = 0; i <= 10; i++)
      pts.push([0.214 * i, 0.021 - 0.139 * j - Math.sin(i * 0.314) * 0.277, Math.sin(0.73 * i) * 0.036]);
    tube(p, j ? 0xb4804c : hemp, pts, j ? 0.013 : 0.027, 10);
  }
  for (let i = 0; i <= 10; i++) {
    const y = -Math.sin(i * 0.314) * 0.277;
    cyl(p, 0xd39858, 0.214 * i, y - 0.327, 0, 0.014, 0.014, 0.734, 5);
    if (i % 2 === 0) ell(p, i % 4 ? milk : red, 0.214 * i, y, 0, 0.144, 0.186, 0.126);
  }
  bake(p);
  return (t) => (p.rotation.x = gust(t, 0.78) * 0.299);
}
export function workshop(root, moving, foreground) {
  const lift = rigging(root, moving, foreground),
    kick = onPeg(root, moving, foreground),
    cloth = hangingNet(moving);
  return (g, t) => {
    lift(g);
    kick(g);
    cloth(t);
  };
}
