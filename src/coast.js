import { gate, MARKET } from './shore.js';
import { cord } from './passage.js';
import { TOWER_HEIGHT } from './motion.js';
import { tide } from './tide.js';
import * as T from 'three';
import { ink, milk, red, gold, group, ell, cyl, box, shape, ring, tube, bake } from './shapes.js';

import { paintQuay, paintSea, paintSunset, paintShimmer } from './paint.js';
function trap(scene, x, z, yaw) {
  const net = group(scene, x, 0.032, z);
  net.rotation.y = yaw;
  const wood = 0xb17b4b;
  box(net, 0x263e47, 0, 0.172, 0, 0.606, 0.329, 0.89);
  const beam = cyl(net, 0x324952, 0, 0.298, 0, 0.301, 0.301, 0.899, 10);
  beam.rotation.x = Math.PI / 2;
  for (let i = 0; i < 5; i++) {
    const a = -0.444 + i * 0.222;
    ring(net, wood, 0, 0.29, a, 0.312, 0.032, Math.PI);
    for (const dir of [-1, 1]) box(net, wood, 0.316 * dir, 0.148, a, 0.047, 0.296, 0.057);
  }
  for (const a of [-0.32, -0.15, 0, 0.15, 0.32])
    box(net, 0xba8a5a, a, 0.315 + Math.sqrt(0.32 * 0.32 - a * a), 0, 0.053, 0.04, 0.961);
  box(net, 0x604536, 0, 0.04, 0, 0.738, 0.098, 1.023);
}

function lamp(p, x, z) {
  const post = group(p, x, 0, z);
  cyl(post, 0x793f38, 0, 0.91, 0, 0.068, 0.103, 1.88);
  box(post, 0x9a583b, 0.226, 1.77, 0, 0.741, 0.094, 0.127, 0.02);
  cyl(post, ink, 0.464, 1.597, 0, 0.021, 0.022, 0.286);
  box(post, 0xffdb5d, 0.464, 1.292, 0, 0.251, 0.38, 0.258, 0.018);
  cyl(post, ink, 0.464, 1.53, 0, 0.078, 0.27, 0.15, 4).rotation.y = Math.PI / 4;
  box(post, ink, 0.464, 1.104, 0, 0.307, 0.055, 0.302);
  for (const a of [-1, 1])
    for (const b of [-1, 1]) box(post, ink, 0.464 + a * 0.121, 1.286, b * 0.123, 0.024, 0.386, 0.024);
  post.rotation.y = x < 0 ? Math.PI : 0;
}
export function bollard(p, x, y, z, h = 0.77) {
  cyl(p, 0x744736, x, y + h / 2 - 0.155, z, 0.164, 0.196, h + 0.31);
  cyl(p, 0xe68c47, x, y + h, z, 0.172, 0.177, 0.056);
  cyl(p, 0xffd69a, x, y + h * 0.702, z, 0.189, 0.19, 0.114);
}
function barrier(p, x, z, u, v, count) {
  for (let i = 0; i <= count; i++) {
    const a = x + i * u,
      b = z + i * v;
    bollard(p, a, 0, b);
    if (i > 0)
      tube(
        p,
        0xffd79c,
        [
          [a - u, 0.569, b - v],
          [a - u / 2, 0.339, b - v / 2],
          [a, 0.569, b],
        ],
        0.045,
      );
  }
}
export function buoy(p, x, y, z) {
  ring(p, red, x, y, z, 0.292, 0.089);
  for (let i = 0; i < 4; i++)
    ring(p, milk, x, y, z, 0.292, 0.091, 0.636).rotation.z = (i * Math.PI) / 2 + 0.451;
}
function market(p, sign) {
  const stall = group(p, sign * 3.54, 0, -3.32);
  stall.rotation.y = -sign * 0.19;
  for (let i = 0; i < 8; i++)
    box(stall, i % 2 ? 0xa56543 : 0xb7714d, 0, -0.119, -0.949 + i * 0.27, 2.978, 0.188, 0.261, 0.017);
  for (const side of [-1, 1]) cyl(stall, 0x744736, side * 1.282, -0.454, 0.833, 0.108, 0.13, 0.877);
  box(stall, 0x9a543b, 0, 0.37, 0, 2.4, 0.781, 1.225, 0.07);
  box(stall, 0xcb7041, 0, 0.81, 0.04, 2.474, 0.121, 1.328, 0.021);
  for (const s of [-1, 1]) box(stall, 0x8e4e36, s * 1.072, 1.11, -0.458, 0.1, 2.134, 0.115);
  for (let i = -4; i <= 4; i++) {
    const c = i % 2 ? milk : sign < 0 ? red : 0x168f9b;
    box(stall, c, i * 0.295, 1.991, 0, 0.297, 0.133, 1.758, 0.021).rotation.x = 0.272;
    box(stall, c, i * 0.295, 1.645, 0.823, 0.296, 0.22, 0.102, 0.049);
  }
  for (const s of [-1, 0, 1]) {
    box(stall, 0xa25431, 0.716 * s, 0.951, 0.19, 0.633, 0.212, 0.707, 0.014);
    for (const a of [-1, 1])
      for (const b of [-1, 1])
        ell(
          stall,
          s ? 0xff8222 : 0xbada46,
          0.707 * s + a * 0.141,
          1.075,
          0.194 + b * 0.14,
          0.271,
          0.267,
          0.266,
        );
  }
  buoy(stall, -0.57, 0.452, 0.62);
}
function tower(p) {
  const root = group(p, 3.8, 0, -12.355);
  root.scale.set(1.231, TOWER_HEIGHT, 1.231);
  for (let i = 0; i < 5; i++) {
    const a = group(root);
    a.rotation.y = -1.52 + i * 0.277;
    box(a, ink, 0, 1.3 + i * 0.357, 0.864 - 0.041 * i, 0.17, 0.252, 0.063);
    box(a, gold, 0, 1.3 + i * 0.357, 0.888 - 0.041 * i, 0.108, 0.186, 0.047);
  }
  for (let i = 0; i < 4; i++)
    cyl(root, i % 2 ? red : milk, 0, i * 0.8 + 0.4, 0, 0.915 - i * 0.099, 1.014 - i * 0.099, 0.8, 14);
  cyl(root, ink, 0, 3.284, 0, 0.864, 0.773, 0.18);
  cyl(root, 0xffdc66, 0, 3.717, 0, 0.568, 0.571, 0.76);
  cyl(root, ink, 0, 4.307, 0, 0.087, 0.871, 0.542);
  cyl(root, ink, 0, 4.765, 0, 0.033, 0.033, 0.518);
  for (const i of [-1, 1]) box(root, 0x284362, i * 0.49, 3.702, 0.241, 0.077, 0.736, 0.094);
  box(root, 0x21425c, 0, 0.597, 0.955, 0.738, 1.21, 0.161, 0.037);
  for (let i = -2; i <= 2; i++)
    box(root, i % 2 ? 0x395b65 : 0x446876, i * 0.125, 0.591, 1.041, 0.118, 1.132, 0.051);
  box(root, 0xd18c58, 0, 1.201, 0.983, 0.912, 0.101, 0.277);
  ell(root, gold, 0.191, 0.565, 1.115, 0.091, 0.094, 0.084);
  for (const height of [3.39, 3.813]) ring(root, ink, 0, height, 0, 0.815, 0.027).rotation.x = Math.PI / 2;
  for (let i = 0; i < 10; i++) {
    const a = (2 * Math.PI * i) / 10;
    cyl(root, ink, Math.cos(a) * 0.815, 3.611, Math.sin(a) * 0.815, 0.024, 0.024, 0.411, 6);
  }
  for (const i of [-1, 1]) {
    const slit = group(root, i * 0.659, 1.39, 0.621);
    slit.rotation.y = i * 0.844;
    box(slit, ink, 0, 0, 0, 0.176, 0.327, 0.062);
    box(slit, 0xffbb4e, 0, 0, 0.039, 0.096, 0.244, 0.034);
  }
  ring(root, 0xe29d4d, 0, 2.117, 0.841, 0.191, 0.046);
  ell(root, 0xffd877, 0, 2.117, 0.846, 0.318, 0.314, 0.065);
  ell(root, ink, 0, 2.119, 0.808, 0.333, 0.432, 0.091);
}

function bunting(world, scene) {
  const flags = group(scene);
  for (const s of [-1, 1]) {
    cyl(world, 0x805039, s * 6.442, 1.249, -4.25, 0.04, 0.063, 1.338);
    ell(world, 0xf6b44d, 6.442 * s, 1.938, -4.25, 0.143, 0.122, 0.143);
    const line = (u) => [s * (1.53 + 4.912 * u), 1.793 + 0.081 * u - 1.727 * u * (1 - u), -3.8 - 0.45 * u];
    tube(
      world,
      0x663e35,
      Array.from({ length: 7 }, (_, i) => line(i / 6)),
      0.017,
      11,
    );
    for (let i = 1; i < 9; i++) {
      const u = (i + 0.17) / 9.82,
        [x, y, z] = line(u);
      const pennant = group(flags, x, y, z);
      pennant.rotation.z = (s * (-1.649 + 3.45 * u)) / 4.912;
      const fabric = [0xf1ad37, 0x1e8c89, 0xe9482c, milk][(i + (s > 0 ? 1 : 0)) % 4];
      const triangle = new T.BufferGeometry();
      triangle.setAttribute(
        'position',
        new T.Float32BufferAttribute([-0.143, 0, 0, -0.139, -0.358, 0.034, 0.143, 0, 0], 3),
      );
      triangle.computeVertexNormals();
      shape(pennant, triangle, fabric);
    }
  }
  bake(flags);
  const mesh = flags.children[0],
    attr = mesh.geometry.attributes.position,
    rest = attr.array.slice();
  mesh.castShadow = false;
  return (t) => {
    for (let i = 1; i < attr.count; i += 3) {
      const x = rest[i * 3],
        phase = t * 4.141 + x * 1.713;
      const wind = 0.061 * Math.cos(phase) + 0.087 * Math.sin(0.53 * phase);
      attr.setXYZ(
        i,
        x + wind,
        rest[i * 3 + 1] + 0.045 * Math.sin(phase),
        rest[i * 3 + 2] + 0.167 * Math.sin(phase + 2.25),
      );
    }
    attr.needsUpdate = true;
  };
}

export function coastline(scene) {
  const world = group(scene);
  const rocks = [];
  let seed = 2983;
  const rand = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  const choice = (a) => a[Math.floor(rand() * a.length)];
  // Layered flat silhouettes in the shallows counter the sharp silhouettes on land.
  const ocean = new T.MeshBasicMaterial({ map: paintSea() });
  // The wide shots see past the painted sky on three sides and down onto
  // the sea behind it. Feather the actual mesh, outside the clamped UVs.
  const sky = new T.PlaneGeometry(36, 16, 12, 12);
  const uv = sky.attributes.uv;
  const tint = [];
  for (let i = 0; i < uv.count; i++) {
    // Narrow the bottom row to 1/3 m, keeping the sun's rim in focus.
    const u = uv.getX(i),
      v = uv.getY(i) ** 2;
    uv.setY(i, v);
    sky.attributes.position.setY(i, 16 * (v - 0.5));
    const side = T.MathUtils.smoothstep(Math.min(u, 1 - u), 0, 0.25);
    const top = 1 - T.MathUtils.smoothstep(v, 0.35, 0.9);
    tint.push(1, 1, 1, v === 0 ? 0 : side * top);
  }
  sky.setAttribute('color', new T.Float32BufferAttribute(tint, 4));
  const horizon = shape(
    scene,
    sky,
    new T.MeshBasicMaterial({ map: paintSunset(), vertexColors: true, transparent: true, depthWrite: false }),
    0,
    7.44,
    -20.3,
  );
  const light = shape(
    scene,
    new T.PlaneGeometry(19, 9),
    new T.MeshBasicMaterial({ map: paintShimmer(), transparent: true, depthWrite: false }),
    -0.95,
    -0.517,
    -15.8,
  );
  light.rotation.x = -Math.PI * 0.5;
  horizon.scale.set(4, 3, 1);
  const sunset = horizon.material.map;
  sunset.wrapS = sunset.wrapT = T.ClampToEdgeWrapping;
  sunset.repeat.set(4, 3);
  sunset.offset.x = -1.5;
  horizon.castShadow = light.castShadow = false;
  horizon.renderOrder = light.renderOrder = -2;
  const sea = shape(scene, new T.PlaneGeometry(200, 150), ocean, 0, -0.565, 0);
  // The oblique flyover looks well past x=100 on very wide or tall phones.
  sea.scale.set(3, 3, 1);
  ocean.map.repeat.multiplyScalar(3);
  sea.rotation.x = -Math.PI * 0.5;
  sea.castShadow = false;
  const skerries = group(scene);
  function rock(x, z, r) {
    if ((x < -6.8 && z > -4.92 && z < 7.79) || (x > 5.7 && z < 5.34)) return;
    if (z > 5.3 && ((x < -6 && z < 9.91) || Math.hypot(x + 5.01, z - 8.27) < 1.64 + r)) return;
    rocks.push({ x, z, r });
    ell(skerries, 0x407991, x, -0.526, z, r * 2.35, 0.064, r * 2.228);
    const o = shape(
      skerries,
      new T.DodecahedronGeometry(r, 0),
      choice([0x5b6376, 0x757983, 0x697190]),
      x,
      -0.47,
      z,
    );
    o.scale.y = 0.61;
    o.rotation.y = rand() * 6;
    if (r > 0.76) {
      const lichen = shape(
        skerries,
        new T.DodecahedronGeometry(r * 0.63),
        0xa08d52,
        x - 0.06,
        -0.47 + r * 0.446,
        z + 0.039,
      );
      lichen.scale.y = 0.238;
      lichen.rotation.y = o.rotation.y;
      lichen.rotation.z = 0.137;
    }
  }
  for (let i = 0; i < 43; i++) {
    const x = (rand() - 0.5) * 34,
      z = rand() * 29 - 18;
    if ((Math.abs(x) > 8 || (Math.abs(x) > 2.57 && z < -5.6) || z > 6.05) && Math.abs(z + 9) > 1)
      rock(x, z, 0.274 + rand() * 0.773);
  }
  for (let i = 0; i < 41; i++) {
    const x = -36 + 30 * rand(),
      z = i % 3 ? -5.723 - rand() * 6.488 : 6.698 + rand() * 5.277;
    if (x < -10) rock(x, z, 0.277 + rand() * 0.969);
  }
  box(world, 0x857894, 0, -0.555, 0.36, 13.7, 0.798, 9.81, 0.21);
  box(world, 0x757885, 0, -0.171, 0.36, 13.5, 0.32, 9.65, 0.09);
  const quay = shape(
    scene,
    new T.PlaneGeometry(13.415, 9.51),
    new T.MeshLambertMaterial({ map: paintQuay() }),
    0,
    0.001,
    0.36,
  );
  quay.rotation.x = -Math.PI * 0.5;
  quay.castShadow = false;
  rock(-4.44, -5.75, 0.932);
  rock(-3.52, -5.63, 0.468);
  rock(5.87, -5.9, 0.682);
  rock(6.7, -5.74, 0.44);
  rock(-5.84, 5.86, 0.749);
  rock(5.541, 5.844, 1);
  trap(world, -5.712, -2.678, -0.7);
  trap(world, -4.966, -3.499, -0.79);

  const end = group(world, 0, 0, -11.64);
  box(end, 0x635876, 0, -0.737, -0.18, 13.44, 1.25, 6.418, 0.42);
  // Broken basalt escarpment, starting below the turf on both sides of the bridge.
  for (const s of [-1, 1])
    for (let i = 0; i < 9; i++) {
      const x = s * (1.627 + i * 0.593);
      const z = 2.921 + 0.126 * Math.sin(i * 2.1);
      const face = cyl(
        end,
        [0x716681, 0x525872, 0x7d7184, 0x4e5e71][i % 4],
        x,
        -0.418,
        z,
        0.412,
        0.764,
        0.862,
        6,
      );
      face.rotation.z = s * 0.275 * Math.cos(i);
      face.rotation.y = i;
      const tuft = cyl(end, i % 2 ? 0x9faa55 : 0xb6ab54, x, 0.022, z, 0.39, 0.453, 0.103, 6);
      tuft.rotation.y = i;
      if (i > 4 && i % 2) rock(x + 0.196 * s, z - 10.882, 0.37 + 0.12 * Math.cos(x));
    }
  box(end, 0x9c9b43, 0, -0.17, 0, 13.22, 0.338, 6.221, 0.221);
  box(end, 0xca9e73, 0, -0.099, 0.774, 8.48, 0.21, 4.771, 0.061);
  for (let i = 0; i < 23; i++) {
    const x = rand() * 11 - 5.5;
    const z = Math.abs(x) > 4.78 ? rand() * 4 - 2 : -1.7 - rand();
    const r = rand() * 0.726 + 0.465;
    ell(end, choice([0x617553, 0xad9631, 0x416962]), x, 0.198, z, r * 1.57, r * 1.779, r * 1.6);
  }
  for (const [x, z, height] of [
    [-5.31, -13.21, 2.77],
    [-4.67, -12.735, 2.114],
    [-5.936, -12.97, 1.48],
    [5.41, -12.828, 1.993],
    [6, -13.657, 2.48],
  ]) {
    const fir = group(world, x, 0.035, z);
    fir.rotation.z = 0.133 + 0.096 * Math.sin(13 * x);
    cyl(fir, 0x633e38, 0, height * 0.22, 0, 0.064, 0.104, height * 0.441, 6);
    for (let i = 0; i < 3; i++) {
      const crown = cyl(
        fir,
        [0x235157, 0x34615c, 0x447268][i],
        0,
        height * (0.487 + 0.16 * i),
        0,
        0.012,
        (0.255 - 0.042 * i) * height,
        height * 0.501,
        7,
      );
      crown.rotation.y = i * 3;
    }
  }
  tower(world);
  for (const s of [-1, 1]) {
    for (let k = 0; k < 8; k++) {
      const x = s * (4.68 + 0.473 * (k % 5)),
        z = -9.16 - 0.641 * k;
      const stone = shape(
        world,
        new T.DodecahedronGeometry(0.476 + 0.128 * (k % 4), 0),
        [0x675575, 0x775f67, 0x806970][k % 3],
        x,
        -0.21,
        z,
      );
      stone.rotation.y = k * 0.76;
      stone.scale.y = 0.664;
    }
    for (let k = 0; k < 24; k++) {
      const grass = cyl(
        world,
        [0xa79554, 0xeccd73, 0x6a7950][k % 3],
        s * (4.59 + 0.544 * Math.sin(k * 7.59)),
        0.203,
        -9.41 - 0.181 * k,
        0,
        0.06,
        0.36 + 0.113 * (k % 4),
        4,
      );
      grass.rotation.z = 0.377 * Math.cos(k);
    }
  }
  for (let i = 0; i < 19; i++) {
    const x = i * 0.697 - 6.264;
    box(world, 0x9d8b98, x, -0.237, 5.095, 0.679, 0.554, 0.342, 0.032);
    if (Math.abs(x) > 1.27) box(world, 0xb6a3a2, x, -0.203, -4.315, 0.679, 0.5, 0.347, 0.031);
  }
  // Chalk dashes across the square marks the point of automatic boarding.
  for (let i = -11; i <= 11; i++) box(world, 0xe3c7a2, i * 0.544, 0.006, -1.55, 0.211, 0.014, 0.049, 0.006);
  for (let i = 0; i < 87; i++) {
    const x = rand() * 12.548 - 6.274,
      z = rand() * 8.37 - 3.98;
    if (Math.abs(z + 1.55) < 0.341) continue;
    box(
      world,
      choice([0xb3a99b, 0x9a8f80, 0x988d8b]),
      x,
      0.003,
      z,
      0.113 + rand() * 0.272,
      0.009,
      0.055 + rand() * 0.061,
    );
  }
  for (const s of [-1, 1]) {
    barrier(world, 3.2 * s, -4.25, 1.62 * s, 0, 2);
    if (s > 0) {
      barrier(world, cord.x, -4.25, 0, 1.15, 1);
      for (const z of cord.ends) bollard(world, cord.x, 0, z, 1.08);
      tube(
        world,
        0xffdb94,
        [
          [cord.x, cord.top, cord.ends[0]],
          [cord.x, cord.sag, 2.55],
          [cord.x, cord.top, cord.ends[1]],
        ],
        cord.radius,
      );
    } else barrier(world, -6.45, -4.25, 0, 0.952, 1);
    barrier(world, s > 0 ? 5.45 : -6.45, 4.831, s < 0 ? 1.983 : -1.22, 0, 2);
    if (s > 0) market(world, s);
    lamp(world, s * 1.53, -3.8);
    lamp(world, s * 1.47, -8.833);
    for (let i = 0; i < 4; i++) bollard(world, s * 1.219, -0.1, -4.763 - i * 1.098, 0.606);
    box(world, 0x763e36, s * 0.901, -0.342, -6.544, 0.237, 0.427, 4.667);
    for (let i = 0; i < 8; i++) {
      const x = s * (4.78 + rand() * 1.9),
        z = (s < 0 ? 4.491 : 3.838) + rand() * (s < 0 ? 0.29 : 0.828);
      ell(world, choice([0x657247, 0xa39241, 0x687a48]), x, 0.234, z, 0.789, 0.578 + rand() * 0.563, 0.714);
      ell(world, choice([milk, gold, red]), x, 0.59, z + 0.16, 0.167, 0.177, 0.178);
    }
  }
  for (let i = 0; i < 15; i++)
    box(world, i % 3 === 0 ? 0xc5713f : 0xd79461, 0, -0.081, -4.308 - i * 0.303, 2.416, 0.164, 0.296, 0.026);
  for (const z of [-5.064, -5.606]) {
    for (const dir of [-1, 1])
      box(world, 0xffe6aa, dir * 0.249, 0.006, z, 0.573, 0.018, 0.083).rotation.y = -dir * 0.48;
  }
  for (let j = 0; j < 68; j++) {
    const x = (j % 2 ? 1 : -1) * (4.93 + rand() * 1.36),
      z = (x < 0 ? 4.418 : 3.639) + rand() * (x < 0 ? 0.492 : 1.295);
    const tuft = cyl(
      world,
      choice([0xb4a64f, 0xe3b752, 0x948844]),
      x,
      0.42,
      z,
      0,
      0.09,
      0.38 + rand() * 0.65,
      4,
    );
    tuft.rotation.z = rand() - 0.5;
  }
  const wind = bunting(world, scene);
  const surf = tide(scene, rocks);
  bake(skerries);
  bake(world);
  const rope = group(scene);
  tube(
    rope,
    0xc78239,
    [
      [-6.3, 0.14, -1.52],
      [-2, 0.08, -1.44],
      [2, 0.08, -1.41],
      [6.3, 0.14, -1.52],
    ],
    0.091,
  );
  for (let i = 0; i < 3; i++)
    ring(rope, 0xffd57f, 2.966, 0.131 + i * 0.14, -1.452, 0.374 - i * 0.036, 0.079).rotation.x = Math.PI / 2;
  for (let i = -17; i <= 17; i++)
    box(rope, 0xffdb90, i * 0.341, 0.127, -1.429, 0.088, 0.129, 0.15, 0.02).rotation.z = -0.42;
  bake(rope);
  return {
    rope,
    world,
    quay,
    ocean,
    horizon,
    light,
    update(t, dusk, water = 0, inside = false) {
      const rise = 0.513 * water;
      sea.position.y = -0.565 + rise;
      light.position.y = -0.517 + rise;
      wind(t);
      surf(t, dusk, rise, inside);
    },
  };
}
