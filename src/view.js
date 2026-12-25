import { isPort, cart } from './port.js';
import { archipelago } from './archipelago.js';
import { direct, answer } from './direction.js';
import { acting, doorway } from './story.js';
import { makeVillage } from './village.js';
import { travelX, STATION } from './town.js';
import * as T from 'three';
import { coastline } from './coast.js';
import { makeDog, makeBaker, gull } from './cast.js';
import { makeHouse } from './houses.js';
import { milk, ell, group, shape, glow, bake } from './shapes.js';
import { RANGE, clamp, mix } from './game.js';

import { bridgeFollow, duskAmount, landing, smooth } from './motion.js';
const seaDay = new T.Color(0xffffff),
  seaDusk = new T.Color(0xaaa1da);
const sunDay = new T.Color(0xffdeaa),
  sunDusk = new T.Color(0xffad6a);
const fillDay = new T.Color(0xb6cff7),
  fillDusk = new T.Color(0xbfa7ec);

export function createView(canvas, capture = false) {
  const renderer = new T.WebGLRenderer({
    canvas,
    antialias: true,
    alpha: capture,
    preserveDrawingBuffer: capture,
    powerPreference: 'high-performance',
  });
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = T.PCFShadowMap;
  const scene = new T.Scene(),
    camera = new T.OrthographicCamera(-8, 8, 4.5, -4.5, 0.1, 95);
  scene.background = new T.Color(0x65577f);
  scene.fog = new T.Fog(0x86a2b7, 33.2, 51);
  const sun = new T.DirectionalLight(0xffefd7, 3.8);
  sun.position.set(7.7, 9.18, -3.27);
  sun.castShadow = true;
  sun.shadow.mapSize.set(1024, 1024);
  sun.shadow.normalBias = 0.018;
  sun.shadow.bias = -0.00032;
  Object.assign(sun.shadow.camera, { left: -10, right: 10, bottom: -11, top: 11, near: 0.5, far: 44 });
  sun.shadow.camera.updateProjectionMatrix();
  const sky = new T.HemisphereLight(0xfffaff, 0xe4c6de, 1.69);
  scene.add(sun, sky);
  const bounce = new T.DirectionalLight(0xffe6ca, 1.375);
  bounce.position.set(1, 1, 6);
  scene.add(bounce);
  scene.add(sun.target);
  const village = makeVillage(scene);
  let east;
  const coast = coastline(scene),
    dog = makeDog(scene),
    baker = makeBaker(scene);
  const bird = gull(scene, true),
    observer = gull(scene),
    ridge = new T.Vector3(),
    perch = new T.Vector3(-5.71, 0.642, -2.668);
  observer.root.position.set(4.861, 0.793, 4.831);
  const buildings = ['bakery', 'kiosk', 'bath'].map((id) => makeHouse(scene, id));
  const beacon = glow(scene, 3.8, 3.86, -11.44, 4.03);
  // A soft revolving shaft cut from the lamp, without costly volumetric fog.
  const lantern = group(scene, 3.8, 3.74, -12.355);
  const beamGeo = new T.CylinderGeometry(0.13, 1.26, 12.4, 12, 1, true);
  const beamColor = [];
  const point = beamGeo.attributes.position;
  for (let i = 0; i < point.count; i++) {
    const q = (point.getY(i) + 6.2) / 12.4;
    beamColor.push(q, 0.765 * q, 0.378 * q);
  }
  beamGeo.setAttribute('color', new T.Float32BufferAttribute(beamColor, 3));
  const beam = shape(
    lantern,
    beamGeo,
    new T.MeshBasicMaterial({
      vertexColors: true,
      transparent: true,
      blending: T.AdditiveBlending,
      depthWrite: false,
      side: T.DoubleSide,
    }),
    0,
    -0.496,
    6.18,
  );
  beam.rotation.x = -Math.PI * 0.5 + 0.08;
  beam.castShadow = false;
  for (const s of [-1, 1]) {
    glow(scene, s * 1.994, 1.42, -3.56, 1.42);
    glow(scene, s * 1.934, 1.42, -8.593, 1.42);
  }
  const puff = Array.from({ length: 7 }, () => shape(scene, new T.DodecahedronGeometry(1), 0xfff0d7));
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
  const echoes = Array.from({ length: 2 }, () => {
    const band = shape(
      scene,
      new T.RingGeometry(0.963, 1, 80),
      new T.MeshBasicMaterial({ color: 0xffe6a8, transparent: true, side: T.DoubleSide, depthWrite: false }),
    );
    band.rotation.x = -Math.PI * 0.5;
    band.castShadow = false;
    return band;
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
  // One draw call for every wet or floury pawprint on the quay.
  const pad = group(scene);
  ell(pad, milk, 0, 0, -0.045, 0.187, 0.013, 0.162);
  for (let i = 0; i < 4; i++)
    ell(pad, milk, (i - 1.5) * 0.064, 0, 0.089 - Math.abs(i - 1.5) * 0.043, 0.056, 0.013, 0.078);
  bake(pad);
  scene.remove(pad);
  const trail = new T.InstancedMesh(
    pad.children[0].geometry,
    new T.MeshBasicMaterial({ transparent: true, opacity: 0.63, depthWrite: false }),
    26,
  );
  const stamp = new T.Object3D(),
    wet = new T.Color(0x482f38),
    flour = new T.Color(0xffefd1);
  trail.frustumCulled = false;
  scene.add(trail);
  function tracks(g) {
    trail.count = g.tracks.length;
    trail.visible = trail.count > 0;
    for (let i = 0; i < trail.count; i++) {
      const q = g.tracks[i],
        s = 0.93 * (1 - smooth((g.time - q.born - 1.644) / 1.603));
      stamp.position.set(
        q.x + Math.cos(q.yaw) * q.side * 0.137,
        0.093,
        q.z - Math.sin(q.yaw) * q.side * 0.137,
      );
      stamp.rotation.y = q.yaw;
      stamp.scale.setScalar(s);
      stamp.updateMatrix();
      trail.setMatrixAt(i, stamp.matrix);
      trail.setColorAt(i, q.white ? flour : wet);
    }
    if (trail.visible) {
      trail.instanceMatrix.needsUpdate = true;
      trail.instanceColor.needsUpdate = true;
    }
  }
  let splash = 0,
    ripple = 0;
  let aspect, portrait, renderWidth, renderHeight;
  const barkMarks = group(scene);
  for (const s of [-1, 0, 1]) {
    const ray = shape(
      barkMarks,
      new T.ConeGeometry(0.047, s ? 0.25 : 0.334, 5),
      new T.MeshBasicMaterial({ color: 0xfff2c6 }),
      s ? 0.126 : 0.186,
      s * 0.136,
      0,
    );
    ray.rotation.z = Math.PI / 2 + s * 0.49;
    ray.castShadow = false;
  }
  function resize() {
    const w = canvas.clientWidth,
      h = canvas.clientHeight;
    if (w === renderWidth && h === renderHeight) return;
    renderWidth = w;
    renderHeight = h;
    aspect = w / h;
    portrait = aspect <= 1;
    const dpr = Math.min(window.devicePixelRatio || 1, 2, Math.sqrt(2300000 / (w * h)));
    renderer.setPixelRatio(dpr);
    renderer.setSize(w, h, false);
  }
  function onEvent(e, t) {
    if (e.type === 'bark') {
      const m = waves[ripple++ % waves.length];
      m.position.set(e.x, 0.106, e.z);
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
  function render(g, title, t, zoom, photo) {
    resize();
    const d = g.dog;
    tracks(g);
    const spot = g.guide;
    prints.visible = !!spot && Math.hypot(d.x - spot.x, d.z - spot.z) > 0.96;
    if (prints.visible) {
      prints.position.set(spot.x, 0, spot.z);
      mark.material.opacity = 0.68 + 0.28 * Math.sin(t * 4);
    }
    const win = g.phase === 'lookout' ? smooth(g.age / 2.1) : 0;
    const sailing = g.phase === 'voyage' && g.age >= 3.06;
    const inside = g.phase === 'win';
    const intro = g.phase === 'wake';
    const dusk = duskAmount(g);
    const follow = bridgeFollow(g);
    const center = travelX(g);
    const west = smooth(-center / 10.64);
    village.update(g, t, center, photo);
    const focus = sailing ? -10 : mix(center, 0, win);
    sun.target.position.set(focus, 0, 0);
    sun.position.set(focus + 7.7 - dusk * 3, 9.18 - 2.85 * dusk, -3.27 - 3.77 * dusk);
    sun.intensity = 4.22 + 0.79 * dusk;
    bounce.color.setRGB(1, 0.79 - 0.19 * dusk, 0.663 - 0.221 * dusk);
    sky.intensity = 1.6 - 0.127 * dusk;
    lantern.rotation.y = t * 0.853;
    const beamFacing = Math.cos(lantern.rotation.y);
    beam.visible = dusk > 0;
    beam.material.opacity = 0.145 * dusk * (1 - 0.66 * beamFacing ** 8);
    beacon.material.opacity = 0.46 + 0.227 * dusk + 0.882 * dusk * Math.max(0, beamFacing) ** 14;
    coast.horizon.visible = coast.light.visible = dusk > 0;
    coast.horizon.material.opacity = dusk;
    coast.light.material.opacity = dusk;
    coast.light.position.x = -0.95 + Math.sin(t * 1.41) * 0.089;
    coast.ocean.color.copy(seaDay).lerp(seaDusk, dusk);
    sun.color.copy(sunDay).lerp(sunDusk, dusk);
    sky.color.copy(fillDay).lerp(fillDusk, dusk);
    coast.horizon.position.x = sailing ? -5 : center;
    coast.horizon.position.y = 23.44 + g.water * 0.51;
    coast.light.position.x += coast.horizon.position.x;
    coast.update(t, dusk, g.water, inside);
    if (inside) {
      sky.intensity = 2.14;
      bounce.intensity = 2.73;
    } else bounce.intensity = 1.375;
    coast.ocean.map.offset.set(-t * 0.006, Math.sin(0.36 * t) * 0.007);
    coast.rope.visible = ['arrival', 'bath'].includes(g.phase);
    coast.rope.scale.x = g.phase === 'arrival' ? Math.max(0.001, smooth(g.age / 0.56)) : 1;
    const widening = g.phase === 'lookout' ? 1 : g.phase === 'bath' ? smooth(g.age / 0.64) : 0;
    const viewHeight = Math.max(8.69 + 0.86 * widening + 0.93 * west, (13.47 - west * 0.973) / aspect);
    const height = mix(
      portrait ? Math.max(9.4, 5.94 / aspect) : Math.max(5.48, 9.2 / aspect),
      mix(viewHeight, Math.max(8.91, 13.33 / aspect), win),
      zoom,
    );
    const shot = {
      h: height,
      pitch: mix(portrait ? 0.341 : 0.286, 0.592, zoom) - 0.293 * win,
      yaw: 0.385 * (1 - zoom),
      x: mix(STATION + (portrait ? -0.326 : -2.152), center, zoom),
      z: mix(2.396, -0.445, zoom) - 0.31 * widening - 4.26 * follow - 6.51 * win,
      y: mix(portrait ? 1.727 : 1.279, 0.258 + 0.961 * west, zoom) + 0.942 * win,
    };
    const { x: targetX, y: targetY, z: targetZ, pitch, yaw, h } = title ? shot : direct(g, aspect, shot);

    const port = isPort(g);
    if (port || targetX > -6 || capture) {
      east ??= archipelago(scene);
      east.root.visible = true;
      east.update(g, t, targetX, targetZ, h * aspect);
    } else if (east) east.root.visible = false;
    if (port) {
      sun.target.position.set(targetX, 0, targetZ);
      sun.position.set(targetX + 7.7 - dusk * 3, 9.18 - 2.85 * dusk, targetZ - 3.27 - 3.77 * dusk);
      coast.horizon.position.x = targetX;
      coast.light.position.x = targetX - 1;
    }
    coast.horizon.position.z = targetX > 7 ? -34 : -20.3;
    coast.light.position.z = targetX > 7 ? -29 : -15.8;
    camera.top = h / 2;
    camera.bottom = -h / 2;
    camera.left = (-h * aspect) / 2;
    camera.right = (h * aspect) / 2;
    // At low angles a portrait crop can see a long way along the
    // foreground water. Back the orthographic rig up without changing size.
    const distance = Math.max(34, 2 + (h * 0.5 - targetY) / Math.tan(pitch));
    camera.far = distance + 82;
    scene.fog.near = distance - 0.8;
    scene.fog.far = distance + mix(21, 87, zoom);
    coast.world.visible = coast.quay.visible = targetX > -20 && targetX < 16 + (h * aspect) / 2;
    const arm = Math.cos(pitch) * distance;
    camera.position.set(
      targetX + arm * Math.sin(yaw),
      targetY + Math.sin(pitch) * distance,
      targetZ + arm * Math.cos(yaw),
    );
    camera.lookAt(targetX, targetY, targetZ);
    camera.updateProjectionMatrix();
    dog.root.visible = g.phase !== 'voyage' && !(g.phase === 'board' && g.age > 2.066);
    dog.root.scale.setScalar(intro || inside ? 1.081 : mix(portrait ? 1.8 : 1.61, 1.038, zoom));
    const pose = -0.71 + Math.sin(t * 0.82) * 0.095;
    const turn = Math.atan2(Math.sin(d.yaw - pose), Math.cos(d.yaw - pose));
    dog.update(
      zoom < 1 && !intro
        ? {
            ...d,
            x: mix(STATION - 0.534, d.x, zoom),
            z: mix(2.233, d.z, zoom),
            yaw: pose + turn * zoom,
          }
        : d,
      t,
      g.time - g.lastBark,
      intro ? 0 : 1 - zoom + win,
      acting(g),
    );
    if (port) dog.root.position.y = d.height || 0;
    if (intro || inside) dog.root.position.y = inside ? 0.127 : 0.052;
    if (doorway(g)) dog.root.position.y = 0.142 * smooth((0.729 - d.z) / 0.61);
    const beats = answer(g);
    echoes.forEach((band, i) => {
      band.visible = beats[i] !== undefined;
      if (!band.visible) return;
      const radius = 0.202 + beats[i] * (win ? 5.31 : 3.214);
      band.position.set(
        win ? -3.253 : STATION + (intro ? -1.137 : inside ? -0.412 : 0),
        inside ? 0.163 : intro ? 0.081 : 0.186,
        win ? -9.023 : intro ? 1.082 : inside ? -1.864 : 0.184,
      );
      band.scale.setScalar(radius);
      band.material.opacity = 0.976 * (1 - smooth(beats[i] / 0.762));
    });
    baker.update(g, t);
    if (title) baker.root.visible = false;
    buildings.forEach((v, i) => {
      const h =
        g.houses[i] ??
        (port && i === 2 ? { id: 'bath', age: g.age, squash: 0, jump: false, ...cart(g) } : undefined);
      v.update(h, t, g.phase, g.age);
      if (!h) return;
      const hidden =
        !title &&
        !win &&
        g.phase !== 'arrival' &&
        h.z > d.z &&
        h.z - d.z < 3.03 &&
        Math.abs(h.x - d.x) < (i === 1 ? 1.14 : 1.41);
      v.shell.material.opacity = hidden ? 0.34 : 1;
    });
    const b = g.houses[0],
      flap = g.phase === 'call' || g.phase === 'return';
    const high = g.phase === 'call' ? 0 : g.phase === 'return' ? smooth(g.age / 1.15) : 1;
    buildings[0].peak.getWorldPosition(ridge);
    const hop =
      Math.max(0, landing(b)) * 0.589 +
      (b.mode === 'bump' ? 0.26 * Math.sin(Math.PI * smooth(b.age / 0.84)) : 0);
    bird.root.position.set(
      -0.31 + Math.sin(t * 2.6) * 0.34,
      1.6 + 0.113 * Math.cos(t * 4.3) + Math.sin(Math.PI * high) * 1.01,
      1.24 + 0.268 * Math.sin(t * 2),
    );
    bird.root.position.lerp(ridge, high);
    bird.root.position.y += hop;
    bird.root.rotation.y = -0.63 + 0.151 * Math.sin(t * 2.91);
    bird.flap(t, (flap && !title) || hop > 0.064);
    bird.root.position.lerp(perch, 1 - zoom);
    observer.flap(t, false);
    observer.root.rotation.y = -0.741 + 0.34 * Math.sin(1.94 * t);
    const smoking = g.houses[2] || (port && targetX > 40) ? buildings[2] : buildings[0];
    const origin = smoking.stack.getWorldPosition(chimney);
    puff.forEach((m, i) => {
      const v = (t * 0.535 + i / 7) % 1;
      const drift = 0.98 * v * v + 0.25 * v;
      m.position.set(
        origin.x - drift,
        origin.y + 0.83 * v + 0.061 * v * Math.sin(t * 4.46 + v * 5),
        origin.z - 0.14 * v,
      );
      m.rotation.z = v * 1.912 + 0.253 * Math.sin(t * 1.66 + i * 7);
      const size = 0.19 * Math.sin(Math.PI * Math.pow(v, 0.826));
      m.scale.set(size * 1.44, size * 0.897, size);
    });
    const barkAge = g.time - g.lastBark;
    barkMarks.visible = barkAge < 0.41;
    if (barkMarks.visible) {
      let side = Math.sin(d.yaw) >= 0 ? 1 : -1;
      barkMarks.position.set(d.x + side * 0.68, 1.49, d.z + 0.08);
      barkMarks.quaternion.copy(camera.quaternion);
      const burst = 1.36 * smooth(barkAge / 0.065) * (1 - smooth((barkAge - 0.239) / 0.171));
      barkMarks.scale.set(side * burst, burst, 1);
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
    if (title) village.home.person.root.visible = false;
    renderer.render(scene, camera);
  }
  if (capture)
    return {
      render,
      renderer,
      scene,
      camera,
      buildings,
      dog,
      baker,
      bird,
      puff,
      village,
      coast,
      sun,
      get east() {
        return east;
      },
    };
  return { render, onEvent };
}
