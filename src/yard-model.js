import { group, bake, box, cyl, ell, prism, ring, shade, glow, milk, ink, gold, red } from './shapes.js';
import { villager } from './harbour-life.js';
import { foundation, dais, yardPose } from './yard.js';
import { smooth } from './motion.js';

const cedar = 0xb75933,
  dark = 0x592f2f,
  pine = 0x214f54;
const sides = [-1, 1];

// Scuffed boards keep a trace of the route even after the watch house has left.
export function stageYard(deck) {
  function platform(pos, w, h, d) {
    const p = group(deck, pos.x, 0, pos.z);
    box(p, dark, 0, (h - 0.08) / 2, 0, w, h - 0.08, d);
    for (let i = 0; i < 8; i++)
      box(p, i % 2 ? 0xb47448 : 0xd08b4d, ((i - 3.5) * w) / 8, h - 0.042, 0, w / 8 - 0.015, 0.084, d + 0.05);
    for (const s of sides) {
      box(p, 0xf2bc62, 0, h - 0.065, (s * d) / 2, w + 0.08, 0.086, 0.093);
      for (const a of sides)
        cyl(p, ink, a * (w / 2 - 0.117), h / 2, s * (d / 2 - 0.072), 0.088, 0.114, h + 0.035, 7);
    }
    return p;
  }
  platform(foundation, 2.38, 0.135, 1.88);
  const post = platform(dais, 2.66, 0.56, 2.18);
  for (let i = -2; i <= 2; i++)
    box(post, milk, i * 0.396, 0.216, 1.105, 0.139, 0.312, 0.04).rotation.z = -0.42;
  function sole(x, z, turn, side, floor = 0) {
    const p = group(deck, x, floor + 0.015, z);
    p.rotation.y = turn + side * 0.16;
    box(p, 0x854127, 0, 0, -0.212, 0.326, 0.012, 0.16);
    box(p, 0x965130, 0, 0, 0.026, 0.354, 0.012, 0.211);
    cyl(p, 0x965130, 0, 0, 0.128, 0.18, 0.18, 0.015, 8);
    for (let j = 0; j < 2; j++) box(p, 0xe6a367, 0, 0.01, -0.018 + j * 0.071, 0.339, 0.005, 0.024);
  }
  for (const s of sides) {
    sole(20.52 + 0.58 * s, 19.51 + 0.282 * s, 0, s);
    sole(20.52 + 0.58 * s, 21.14 + 0.282 * s, 0, s);
    sole(19.42 + 0.26 * s, 21.98 + 0.49 * s, -Math.PI / 2, s);
    sole(18.14 + 0.26 * s, 21.98 + 0.49 * s, -Math.PI / 2, s);
    sole(dais.x + 0.26 * s, 21.98 + 0.49 * s, -Math.PI / 2, s, 0.56);
  }
}

// The ferry acknowledges the yellow/blue check at the window with the same flag.
export function signalFlag(parent) {
  const f = group(parent);
  for (let i = 0; i < 3; i++) {
    const v = group(f, (i + 0.5) * 0.298, 0.062 * Math.sin(i * 2.7), 0.058 * Math.sin(i * 2));
    v.rotation.z = i === 1 ? -0.22 : 0.058;
    for (const s of sides)
      box(v, s > 0 === (i % 2 === 0) ? 0xffcf2e : 0x15508a, 0, s * 0.135, 0, 0.326, 0.277, 0.056);
  }
  box(f, milk, 0, 0, 0, 0.057, 0.581, 0.067);
  return bake(f);
}

function shell(body) {
  const walls = group(body);
  box(walls, dark, 0, 0.038, 0, 2.22, 0.133, 1.57, 0.026);
  for (let j = 0; j < 8; j++) {
    box(walls, [0xcc6240, 0xd66a3c, 0xcf5730][j % 3], 0, 0.168 + j * 0.182, 0, 2.057, 0.18, 1.418);
  }
  for (const a of sides) {
    for (const b of sides) box(walls, dark, a * 0.991, 0.779, b * 0.681, 0.127, 1.495, 0.129);
    const roof = group(walls, a * 0.601, 1.891, 0);
    roof.rotation.z = -a * 0.567;
    box(roof, pine, 0, 0, 0, 1.482, 0.159, 1.839);
    for (let j = -2; j <= 2; j++)
      box(roof, j % 2 ? 0x2d7371 : 0x266865, 0, 0.092, j * 0.341, 1.43, 0.051, 0.33);
    box(roof, 0x22404b, 0, 0, 0.935, 1.506, 0.19, 0.096);
    box(roof, 0xf9cd84, 0, 0.025, 0.995, 1.49, 0.051, 0.04);
  }
  prism(
    walls,
    cedar,
    [
      [-1.061, 0],
      [1.061, 0],
      [0, 0.692],
    ],
    0,
    1.467,
    0.037,
    1.375,
    0,
  );
  box(walls, pine, 0, 2.335, 0, 0.182, 0.148, 1.979, 0.019);
  cyl(walls, ink, -0.73, 2.12, -0.363, 0.143, 0.17, 0.644, 8);
  cyl(walls, cedar, -0.73, 2.438, -0.363, 0.21, 0.21, 0.111, 8);
  // One hinged leaf, one shuttered window, one brass ship's bell.
  box(walls, dark, -0.48, 0.746, 0.742, 0.888, 1.437, 0.106);
  box(walls, 0x282131, -0.48, 0.73, 0.798, 0.769, 1.332, 0.042);
  box(walls, dark, 0.489, 0.945, 0.749, 0.847, 0.866, 0.095);
  box(walls, 0x224559, 0.489, 0.945, 0.792, 0.758, 0.739, 0.064);
  box(walls, 0xf3b263, 0.489, 0.476, 0.832, 0.936, 0.11, 0.203);
  box(walls, 0xf3b263, 0.489, 1.408, 0.839, 0.916, 0.105, 0.211);
  for (const a of sides) box(walls, milk, 0.489 + a * 0.399, 0.94, 0.829, 0.064, 0.827, 0.07);
  ring(walls, gold, 0, 1.759, 0.773, 0.196, 0.035);
  cyl(walls, ink, 0, 1.755, 0.791, 0.178, 0.178, 0.085, 12).rotation.x = Math.PI / 2;
  bake(walls);
  const door = group(body, -0.872, 0.068, 0.846);
  for (let i = 0; i < 4; i++)
    box(door, i % 2 ? 0x235368 : 0x255e73, 0.095 + i * 0.19, 0.659, 0, 0.184, 1.305, 0.084);
  box(door, 0xf8c780, 0.379, 0.891, 0.056, 0.564, 0.467, 0.04);
  box(door, pine, 0.379, 0.891, 0.079, 0.447, 0.359, 0.025);
  ell(door, gold, 0.628, 0.513, 0.075, 0.117, 0.127, 0.123);
  bake(door);
  const tread = group(body, -0.48, 0, 1.041);
  box(tread, dark, 0, 0, 0, 0.903, 0.134, 0.557, 0.019);
  box(tread, 0xea9d48, 0, 0.068, 0, 0.922, 0.062, 0.561, 0.017);
  box(tread, milk, 0, 0.01, 0.287, 0.826, 0.067, 0.033);
  for (const x of [-0.329, 0.329]) cyl(tread, ink, x, 0.104, 0.18, 0.025, 0.025, 0.014, 6);
  bake(tread);
  const light = group(body, 0.489, 0.947, 0.841);
  for (const a of sides)
    for (const b of sides) box(light, 0xffdb71, a * 0.181, b * 0.178, 0, 0.318, 0.314, 0.03);
  bake(light);
  const lamp = glow(light, 0, 0.061, 0.099, 2.12);
  const sleeve = group(body, -0.069, 0.673, 0.925);
  box(sleeve, 0x225673, 0, 0, 0.094, 0.18, 0.19, 0.253);
  ell(sleeve, gold, 0.048, -0.086, 0.291, 0.247, 0.322, 0.265);
  bake(sleeve);
  return { door, tread, light, lamp, sleeve };
}

function signal(body) {
  const arm = group(body, 0.571, 0.805, 0.928);
  cyl(arm, 0x255677, 0.297, 0, 0, 0.127, 0.113, 0.62, 8).rotation.z = Math.PI / 2;
  cyl(arm, milk, 0.526, 0, 0, 0.137, 0.137, 0.069, 8).rotation.z = Math.PI / 2;
  ell(arm, 0xffce22, 0.681, 0.021, 0, 0.39, 0.357, 0.387);
  ell(arm, gold, 0.613, 0.141, 0.064, 0.191, 0.266, 0.218);
  bake(arm);
  const pole = group(arm, 0.691, 0, 0.033);
  cyl(pole, 0x7d4830, 0, 0.482, 0, 0.038, 0.045, 1.59, 8);
  ell(pole, milk, 0, 1.283, 0, 0.108, 0.122, 0.114);
  bake(pole);
  const flag = signalFlag(pole);
  flag.position.y = 0.924;
  const lamp = glow(body, 0, 1.769, 0.899, 1.938);
  const beacon = cyl(body, 0xffea70, 0, 1.755, 0.865, 0.145, 0.145, 0.044, 12);
  beacon.rotation.x = Math.PI / 2;
  return { arm, pole, flag, lamp, beacon };
}

function legs(root) {
  const feet = [];
  for (const side of sides)
    for (const front of sides) {
      const shoe = group(root);
      cyl(shoe, 0x30374c, 0, 0.274, 0, 0.166, 0.144, 0.363, 8);
      cyl(shoe, 0xefaf49, 0, 0.433, 0, 0.187, 0.178, 0.087, 8);
      box(shoe, 0x283049, 0, 0.18, 0.109, 0.409, 0.288, 0.556, 0.097);
      box(shoe, ink, 0, 0.049, 0.109, 0.423, 0.099, 0.612, 0.027);
      cyl(shoe, cedar, 0, 0.601, 0, 0.091, 0.091, 0.311, 7);
      feet.push({ side, front, shoe: bake(shoe) });
    }
  return feet;
}

// Rendering poses are shared with tools/atlas.js. Neither the worker nor
// the cabin is baked into the pier since they move independently in play.
export function yardModel(parent) {
  const root = group(parent),
    body = group(root);
  const parts = shell(body),
    signalRig = signal(body),
    boots = legs(root);
  const worker = villager(parent, 'signal');
  const shadow = shade(root, 2.51, 1.79, 0.035);
  const response = ring(parent, milk, 0, 0, 0, 1, 0.028);
  response.rotation.x = -Math.PI / 2;
  response.castShadow = false;
  // Project a soft cutaway on the dog only. Fading the entire building hid
  // its pivot and boot direction precisely when they were needed most.
  const centre = root.position.clone();
  const fades = new Map();
  root.traverse((o) => {
    if (!o.isMesh || o === shadow) return;
    const m = o.material;
    if (!fades.has(m)) {
      const copy = m.clone();
      copy.transparent = true;
      copy.onBeforeCompile = (shader) => {
        shader.uniforms.cutaway = { value: centre };
        shader.fragmentShader =
          'uniform vec3 cutaway;\n' +
          shader.fragmentShader.replace(
            '#include <opaque_fragment>',
            `if (opacity < 1.) {
            vec3 eye = -(viewMatrix * vec4(cutaway, 1.)).xyz;
            vec2 delta = eye.xy * vViewPosition.z / max(.1,eye.z) - vViewPosition.xy;
            diffuseColor.a = mix(opacity, 1., smoothstep(.44, 1.24, length(delta * vec2(.93, 1.14))));
          }
          #include <opaque_fragment>`,
          );
      };
      fades.set(m, copy);
    }
    o.material = fades.get(m);
  });
  function animate(q, t, fade = 0) {
    const { turn, stride, rock, lift, hop, landing } = q;
    for (const mat of fades.values()) mat.opacity = 1 - 0.975 * fade;
    root.position.set(q.x, q.floor, q.z);
    root.rotation.y = -0.062 - 0.38 * turn;
    body.position.set(
      0.109 * rock * (q.dx || 0),
      0.097 + 0.621 * lift + hop - 0.127 * landing - 0.109 * rock,
      0.11 * rock * (q.dz || 0),
    );
    body.rotation.z = 0.095 * stride - 0.117 * rock * (q.dx || 0) - 0.048 * landing;
    body.rotation.x = 0.066 * rock * (q.dz || 0) + 0.079 * landing;
    parts.door.rotation.y = -1.52 * q.open;
    parts.tread.position.y = 0.29 * q.knock;
    parts.tread.rotation.x = 0.48 * q.knock + 1.05 * lift;
    parts.tread.position.z = 1.041 - 0.197 * lift;
    parts.light.visible = q.lit > 0;
    parts.lamp.material.opacity = q.lit * (1 - fade);
    parts.sleeve.visible = q.snag > 0;
    parts.sleeve.scale.setScalar(q.snag);
    response.visible = q.ripple > 0;
    if (response.visible) {
      response.position.set(q.x - 0.54, q.floor + 0.044, q.z + 1.02);
      response.scale.setScalar(0.28 + 0.88 * q.ripple);
    }
    for (const { side, front, shoe } of boots) {
      const size = side === 1 && front === 1 ? Math.max(q.toe * 0.59, lift) : lift;
      const swing = side * front * stride;
      const reach = 0.305 * swing;
      shoe.visible = size > 0.03;
      shoe.scale.y = size;
      shoe.position.set(
        side * 0.672 - reach * turn,
        Math.max(0, swing) * 0.207 + hop * 0.41,
        front * 0.42 + (1 - turn) * reach + 0.163 * (q.toe - lift),
      );
      shoe.rotation.set(-0.35 * swing, -turn * 1.14 + 0.137 * side, 0.226 * turn * swing, 'YXZ');
    }
    const { arm, flag, pole, lamp, beacon } = signalRig;
    arm.visible = q.flag > 0;
    arm.scale.setScalar(smooth(q.flag * 2));
    arm.rotation.z = -0.75 + 1.179 * q.flag + 0.087 * Math.sin(5.35 * t);
    pole.rotation.z = -arm.rotation.z - 0.4 + 0.157 * Math.sin(t * 5.35);
    flag.rotation.y = 0.382 * Math.sin(t * 6.79);
    beacon.visible = lamp.visible = q.stage === 'lit';
    lamp.material.opacity = (1.34 + 0.3 * Math.cos(t * 3)) * (1 - fade);
    const w = q.worker;
    worker.root.visible = w.visible;
    if (w.visible) {
      worker.update(t, w.yaw, w.wave, w.walk);
      worker.root.position.set(w.x, w.height, w.z);
      worker.root.rotation.x = q.stage === 'returning' && w.yaw > 1.8 ? 0.41 : 0;
    }
  }
  function update(g, t) {
    const q = yardPose(g),
      d = g.dog;
    const fade =
      (1 - smooth((Math.abs(d.x - q.x) - 0.836) / 0.686)) *
      smooth((q.z - d.z) / 0.52) *
      (1 - smooth((q.z - d.z - 3.23) / 1.83));
    centre.set(d.x, 0.46, d.z);
    animate(q, t, fade);
  }
  return { root, worker, animate, update };
}
