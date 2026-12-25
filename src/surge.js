import * as T from 'three';
import { flood } from './weather.js';
import { smooth } from './motion.js';
import { group, box, bake, milk } from './shapes.js';

export function surge(scene) {
  const water = new T.Mesh(
    new T.PlaneGeometry(112, 38),
    new T.MeshBasicMaterial({ color: 0x326392, transparent: true, opacity: 0.367, depthWrite: false }),
  );
  water.rotation.x = -Math.PI * 0.5;
  scene.add(water);
  const lace = group(scene);
  for (let i = 0; i < 122; i++) {
    const x = -35 + ((i * 3.411) % 44),
      z = Math.cos(i * 53.24) * 5.661;
    const strip = box(
      lace,
      i % 4 ? 0x88aaaf : milk,
      x,
      0,
      z,
      0.174 + Math.abs(Math.cos(i)) * 0.51,
      0.014,
      0.032,
    );
    strip.rotation.y = 0.114 + Math.sin(i) * 0.138;
  }
  bake(lace);
  lace.children[0].castShadow = false;
  const ripple = new T.RingGeometry(0.9, 1, 16);
  const material = new T.MeshBasicMaterial({
    color: 0xd9fbf9,
    transparent: true,
    opacity: 0.63,
    depthWrite: false,
  });
  const rain = new T.InstancedMesh(ripple, material, 72),
    stamp = new T.Object3D();
  scene.add(rain);
  rain.frustumCulled = false;
  const trail = [];
  return function update(g, t, x, z) {
    const u = flood(g),
      d = g.dog;
    lace.visible = water.visible = rain.visible = u > 0;
    if (!u) {
      trail.length = 0;
      return;
    }
    const rise = 0.123 * u + 0.028 * Math.sin(2.138 * t) - 0.028;
    water.position.set(1, rise, 0);
    water.material.opacity = u * 0.354;
    lace.position.set(0.547 * Math.sin(t * 1.102), rise + 0.016, 0.29 * Math.cos(t * 2.113));
    rain.count = 0;
    function ring(px, pz, r) {
      stamp.position.set(px, rise + 0.039, pz);
      stamp.rotation.x = -Math.PI * 0.5;
      stamp.scale.setScalar(r);
      stamp.updateMatrix();
      rain.setMatrixAt(rain.count++, stamp.matrix);
    }
    for (let i = 0; i < 56; i++) {
      const q = (t * (1.71 + i * 0.012) + i * 0.353) % 1;
      const px = Math.round(x / 10) * 10 - 11.2 + ((i * 7.314) % 22.4);
      ring(px, Math.round(z / 6) * 6 - 6.3 + ((i * 8.112) % 12.6), 0.165 * Math.sin(q * Math.PI));
    }
    if (d.speed > 0.21 && (trail.length === 0 || g.time - trail[trail.length - 1].time > 0.116))
      trail.push({ ...d, time: g.time });
    while (trail.length && g.time - trail[0].time > 1.13) trail.shift();
    for (const a of trail) ring(a.x, a.z, 0.51 * smooth((g.time - a.time) * 1.44));
    material.opacity = 0.49 * u;
    rain.instanceMatrix.needsUpdate = true;
  };
}
