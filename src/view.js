import * as T from 'three';
import { coastline } from './coast.js';
import { makeDog, makeBaker, gull } from './cast.js';
import { makeHouse } from './houses.js';
import { milk, ell, group, shape, glow, bake } from './shapes.js';
import { RANGE, clamp, mix } from './game.js';

const smooth = (v) => {
  v = clamp(v, 0, 1);
  return v * v * (3 - 2 * v);
};
const seaDay = new T.Color(0xffffff),
  seaDusk = new T.Color(0xc0a1c9);
const sunDay = new T.Color(0xffdeae),
  sunDusk = new T.Color(0xffa464);
const fillDay = new T.Color(0xb1c3e8),
  fillDusk = new T.Color(0xc4b2eb);

export function createView(canvas) {
  const renderer = new T.WebGLRenderer({
    canvas,
    antialias: true,
    alpha: false,
    powerPreference: 'high-performance',
  });
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = T.PCFShadowMap;
  const scene = new T.Scene(),
    camera = new T.OrthographicCamera(-8, 8, 4.5, -4.5, 0.1, 95);
  scene.background = new T.Color(0x839bb0);
  const sun = new T.DirectionalLight(0xffefd7, 3.8);
  sun.position.set(7, 10, 1.7);
  sun.castShadow = true;
  sun.shadow.mapSize.set(1024, 1024);
  sun.shadow.normalBias = 0.018;
  sun.shadow.bias = -0.00032;
  Object.assign(sun.shadow.camera, { left: -10, right: 10, bottom: -11, top: 11, near: 0.5, far: 44 });
  sun.shadow.camera.updateProjectionMatrix();
  const sky = new T.HemisphereLight(0xfffaff, 0xe4c6de, 1.69);
  scene.add(sun, sky);
  const bounce = new T.DirectionalLight(0xffdfad, 1.4);
  bounce.position.set(1, 1, 6);
  scene.add(bounce);
  const coast = coastline(scene),
    dog = makeDog(scene),
    baker = makeBaker(scene);
  const bird = gull(scene, true),
    observer = gull(scene),
    perch = new T.Vector3(-4.8, 0.805, -4.25);
  observer.root.position.set(4.861, 0.793, 4.831);
  const buildings = ['bakery', 'kiosk', 'bath'].map((id) => makeHouse(scene, id));
  const beacon = glow(scene, 3.8, 3.92, -11.67, 3.85);
  for (const s of [-1, 1]) {
    glow(scene, s * 1.994, 1.42, -3.56, 1.42);
    glow(scene, s * 1.934, 1.42, -8.593, 1.42);
  }
  const puff = Array.from({ length: 5 }, () => ell(scene, 0xffefd6, 0, 0, 0, 0.298, 0.292, 0.301));
  puff.forEach((m) => {
    m.castShadow = false;
  });
  const waves = Array.from({ length: 5 }, () => {
    const material = new T.MeshBasicMaterial({
      color: 0xffffde,
      side: T.DoubleSide,
      transparent: true,
      depthWrite: false,
    });
    const mesh = shape(scene, new T.RingGeometry(0.977, 1, 80), material);
    mesh.castShadow = false;
    mesh.visible = false;
    mesh.rotation.x = -Math.PI * 0.5;
    return mesh;
  });
  const drops = Array.from({ length: 30 }, () => ell(scene, milk, 0, 0, 0, 0.082, 0.141, 0.083));
  drops.forEach((m) => {
    m.castShadow = false;
    m.visible = false;
  });
  const chimney = new T.Vector3();
  const prints = group(scene);
  for (const s of [-1, 1]) {
    const foot = group(prints, s * 0.235, 0.034, s * 0.155);
    foot.rotation.y = -s * 0.18;
    ell(foot, milk, 0, 0, 0.112, 0.314, 0.013, 0.254);
    for (let i = 0; i < 4; i++)
      ell(foot, milk, (i - 1.5) * 0.117, 0, -0.116 + Math.abs(i - 1.5) * 0.06, 0.1, 0.014, 0.137);
  }
  bake(prints);
  const mark = prints.children[0];
  mark.material = new T.MeshBasicMaterial({ transparent: true, depthWrite: false, color: 0xfff9d1 });
  mark.castShadow = false;
  let splash = 0,
    ripple = 0;
  let aspect, portrait, renderWidth, renderHeight;
  const barkMarks = group(scene);
  for (const s of [-1, 1]) {
    const ray = shape(
      barkMarks,
      new T.ConeGeometry(0.053, 0.277, 5),
      new T.MeshBasicMaterial({ color: 0xfff2c6 }),
      0.118,
      s * 0.089,
      0,
    );
    ray.rotation.z = Math.PI / 2 + s * 0.36;
    ray.castShadow = false;
  }
  function resize() {
    const w = canvas.clientWidth,
      h = canvas.clientHeight;
    if (w === renderWidth && h === renderHeight) return;
    renderWidth = w;
    renderHeight = h;
    aspect = w / h;
    portrait = aspect < 1.04;
    const dpr = Math.min(window.devicePixelRatio || 1, 2, Math.sqrt(2300000 / (w * h)));
    renderer.setPixelRatio(dpr);
    renderer.setSize(w, h, false);
  }
  function onEvent(e, t) {
    if (e.type === 'bark') {
      const m = waves[ripple++ % waves.length];
      m.position.set(e.x, 0.055, e.z);
      m.userData.start = t;
      m.visible = true;
    }
    if (['land', 'safe'].includes(e.type)) {
      for (let i = 0; i < 9; i++) {
        const d = drops[splash++ % drops.length],
          a = i * 2.399;
        d.visible = true;
        d.userData = {
          x: e.x,
          z: e.z,
          start: t,
          vx: Math.cos(a),
          vz: Math.sin(a),
          s: (i % 4) * 0.154 + 0.72,
        };
      }
    }
  }
  function render(g, title, t, zoom) {
    resize();
    const d = g.dog;
    const spot = g.guide;
    prints.visible = !!spot && Math.hypot(d.x - spot.x, d.z - spot.z) > 0.96;
    if (prints.visible) {
      prints.position.set(spot.x, 0, spot.z);
      mark.material.opacity = 0.68 + 0.28 * Math.sin(t * 4);
    }
    const win = g.phase === 'win' ? smooth(g.age / 2.1) : 0;
    const dusk =
      g.phase === 'win'
        ? 1
        : g.phase === 'bath'
          ? 0.67 + 0.33 * smooth(g.age / 4)
          : g.phase === 'arrival'
            ? 0.67 * smooth(g.age / 1.35)
            : 0;
    beacon.material.opacity = 0.52 + 0.28 * dusk + 0.2 * Math.cos(t * 2.7);
    coast.horizon.visible = coast.light.visible = dusk > 0;
    coast.horizon.material.opacity = dusk;
    coast.light.material.opacity = dusk;
    coast.light.position.x = -0.95 + Math.sin(t * 1.41) * 0.089;
    coast.ocean.color.copy(seaDay).lerp(seaDusk, dusk);
    sun.color.copy(sunDay).lerp(sunDusk, dusk);
    sky.color.copy(fillDay).lerp(fillDusk, dusk);
    coast.water.position.x = Math.sin(t * 0.68) * 0.136;
    coast.ocean.map.offset.set(-t * 0.006, Math.sin(0.36 * t) * 0.007);
    coast.rope.visible = ['arrival', 'bath'].includes(g.phase);
    coast.rope.scale.x = g.phase === 'arrival' ? Math.max(0.001, smooth(g.age / 0.56)) : 1;
    const widening = g.phase === 'bath' ? smooth(g.age / 0.64) : 0;
    const viewHeight = Math.max(8.69 + 0.86 * widening, 13.47 / aspect);
    const h = mix(
      portrait ? Math.max(9.4, 8.52 / aspect) : Math.max(5.52, 9.72 / aspect),
      mix(viewHeight, Math.max(8.91, 13.33 / aspect), win),
      zoom,
    );
    camera.top = h / 2;
    camera.bottom = -h / 2;
    camera.left = (-h * aspect) / 2;
    camera.right = (h * aspect) / 2;
    const pitch = mix(0.36, 0.592, zoom) - 0.297 * win;
    const targetX = mix(portrait ? -2.29 : -4.76, 0, zoom);
    const targetZ = mix(1.82, -0.445, zoom) - 11.08 * win - 0.31 * widening;
    const targetY = mix(portrait ? 1.55 : 1.14, 0.258, zoom) + 1.236 * win;
    camera.position.set(targetX, targetY + Math.sin(pitch) * 34, targetZ + Math.cos(pitch) * 34);
    camera.lookAt(targetX, targetY, targetZ);
    camera.updateProjectionMatrix();
    dog.root.scale.setScalar(mix(1.377, 1.038, zoom));
    const pose = -1.137 + Math.sin(t * 0.82) * 0.095;
    const turn = Math.atan2(Math.sin(d.yaw - pose), Math.cos(d.yaw - pose));
    dog.update(
      zoom < 1
        ? {
            ...d,
            x: mix(portrait ? -2.8 : -3.514, d.x, zoom),
            z: mix(3.26, d.z, zoom),
            yaw: pose + turn * zoom,
          }
        : d,
      t,
      g.time - g.lastBark,
      1 - zoom,
    );
    baker.update(g, t);
    if (title) baker.root.visible = false;
    buildings.forEach((v, i) => {
      const h = g.houses[i];
      v.update(h, t, g.phase, g.age);
      if (!h) return;
      const hidden =
        !title && !win && h.z > d.z && h.z - d.z < 3.03 && Math.abs(h.x - d.x) < (i === 1 ? 1.14 : 1.41);
      v.shell.material.opacity = hidden ? 0.34 : 1;
    });
    const b = g.houses[0],
      flap = g.phase === 'call' || g.phase === 'return';
    const high = flap ? (g.phase === 'return' ? smooth(g.age / 1.15) : 0) : 1;
    bird.root.position.set(
      mix(-0.31 + Math.sin(t * 2.6) * 0.34, b.x, high),
      mix(
        1.6 + 0.113 * Math.cos(t * 4.3),
        b.height + 2.625 + (b.mode === 'waiting' ? 0 : Math.min(g.age / 0.51, 1) * 0.706),
        high,
      ),
      mix(1.24 + 0.268 * Math.sin(t * 2), b.z + 0.1, high),
    );
    bird.root.rotation.y = -0.63;
    bird.flap(t, flap && !title);
    bird.root.position.lerp(perch, 1 - zoom);
    observer.flap(t, false);
    observer.root.rotation.y = -0.741 + 0.34 * Math.sin(1.94 * t);
    const smoking = g.houses[2] ? buildings[2] : buildings[0];
    const origin = smoking.stack.getWorldPosition(chimney);
    puff.forEach((m, i) => {
      const v = (t * 0.48 + i * 0.2) % 1;
      m.position.set(origin.x - 0.88 * v, origin.y + v * 1.05, origin.z - 0.18 * v);
      const size = 0.185 * Math.sin(Math.PI * Math.pow(v, 0.85));
      m.scale.set(size * 1.28, size * 0.91, size);
    });
    const barkAge = g.time - g.lastBark;
    barkMarks.visible = barkAge < 0.41;
    if (barkMarks.visible) {
      let side = Math.sin(d.yaw) >= 0 ? 1 : -1;
      barkMarks.position.set(d.x + side * 0.68, 1.49, d.z + 0.08);
      barkMarks.quaternion.copy(camera.quaternion);
      barkMarks.scale.set(side * 1.14, 1.18, 1);
    }
    for (const m of waves) {
      if (!m.visible) continue;
      const v = (g.time - m.userData.start) / 0.53;
      if (v < 0 || v >= 1) {
        m.visible = false;
        continue;
      }
      m.scale.setScalar(0.52 + (RANGE - 0.52) * Math.min(1, v * 1.41));
      m.material.opacity = 1 - smooth((v - 0.52) * 2.1);
    }
    for (const m of drops) {
      if (!m.visible) continue;
      const q = m.userData,
        v = (g.time - q.start) / 0.49;
      if (v < 0 || v >= 1) {
        m.visible = false;
        continue;
      }
      m.position.set(
        q.x + q.vx * (0.58 + v * q.s),
        0.04 + Math.sin(Math.PI * v) * q.s * 0.53,
        q.z + q.vz * (0.52 + v * q.s),
      );
      const size = 0.063 * (1 - v * 0.8);
      m.scale.set(size, size * 1.42, size);
    }
    renderer.render(scene, camera);
  }
  return { render, onEvent };
}
