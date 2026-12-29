import { duck } from './launch.js';
import { bakerPose } from './market.js';
import { MARKET, eastern, crouch } from './shore.js';
import { steadyShadow } from './shadow.js';
import { southernSky } from './squall.js';
import { viewAcross } from './lookout.js';
import { deck, footing, slope } from './terrain.js';
import { resolution } from './resolution.js';
import { silhouette } from './silhouette.js';
import { harbourLife } from './harbour-life.js';
import { seaWeather, sailPose, maya, ledge } from './neighbours.js';
import { surge } from './surge.js';
import { isPort, cart } from './port.js';
import { archipelago } from './archipelago.js';
import { direct, answer, streetLens, echoFront } from './direction.js';
import { acting, doorway } from './story.js';
import { makeVillage } from './village.js';
import { travelX, STATION } from './town.js';
import * as T from 'three';
import { buildTram, tramVista } from './tram-model.js';
import { coastline } from './coast.js';
import { makeDog, makeBaker, gull } from './cast.js';
import { makeHouse } from './houses.js';
import { milk, ell, group, shape, glow, bake } from './shapes.js';
import { RANGE, clamp, mix } from './game.js';

import { TOWER_HEIGHT, bridgeFollow, duskAmount, landing, smooth } from './motion.js';
const seaDay = new T.Color(0xffffff),
  seaDusk = new T.Color(0xaaa1da);
const sunDay = new T.Color(0xffdeaa),
  sunDusk = new T.Color(0xffad6a);
const fillDay = new T.Color(0xb6cff7),
  fillDusk = new T.Color(0xbfa7ec),
  rainFill = new T.Color(0x9db6ed);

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
  const scene = new T.Scene();
  const camera = capture
    ? new T.OrthographicCamera(-8, 8, 4.5, -4.5, 0.1, 95)
    : new T.PerspectiveCamera(36, 1, 0.1, 150);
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
  let southern;
  const townRoot = group(scene);
  const village = makeVillage(townRoot);
  const life = harbourLife(scene);
  const rising = surge(scene);
  let east, heights, vista;
  const coast = coastline(townRoot),
    dog = makeDog(scene),
    baker = makeBaker(scene);
  const hatch = !capture && silhouette(dog.root);
  const bird = gull(scene),
    observer = gull(townRoot),
    mouth = new T.Vector3(),
    ridge = new T.Vector3(),
    perch = new T.Vector3(-5.71, 0.642, -2.668);
  observer.root.position.set(3.01, 0.798, 4.831);
  const buildings = ['bakery', 'kiosk', 'bath'].map((id) => makeHouse(id === 'bath' ? scene : townRoot, id));
  const beacon = glow(townRoot, 3.8, 3.79 * TOWER_HEIGHT, -11.44, 4.03);
  // A soft revolving shaft cut from the lamp, without costly volumetric fog.
  const lantern = group(townRoot, 3.8, 3.74 * TOWER_HEIGHT, -12.355);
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
  const reach = echoFront(0).angle;
  const crescent = new T.RingGeometry(0.95, 1, 42, 1, -reach, 2 * reach);
  const circle = new T.RingGeometry(0.963, 1, 80);
  const echoes = Array.from({ length: 2 }, () => {
    const band = shape(
      scene,
      circle,
      new T.MeshBasicMaterial({ color: 0xffefb4, transparent: true, side: T.DoubleSide, depthWrite: false }),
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
        s = 0.67 * (1 - smooth((g.time - q.born - 1.644) / 1.603));
      stamp.position.set(
        q.x + Math.cos(q.yaw) * q.side * 0.086,
        (eastern(g) ? deck(q.x, q.z) : 0) + 0.042,
        q.z - Math.sin(q.yaw) * q.side * 0.086,
      );
      const tilting = eastern(g) ? footing(q) : { pitch: 0, roll: 0 };
      stamp.rotation.set(tilting.pitch, q.yaw, tilting.roll, 'XZY');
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
  const rollAxis = new T.Vector3(0, 0, 1);
  const quality = resolution();
  function resize(delta) {
    const w = canvas.clientWidth,
      h = canvas.clientHeight;
    if (!w || !h) return;
    const dpr = capture
      ? 1
      : Math.min(window.devicePixelRatio || 1, quality(delta), Math.sqrt(2300000 / (w * h)));
    if (w === renderWidth && h === renderHeight && dpr === renderer.getPixelRatio()) return;
    renderWidth = w;
    renderHeight = h;
    aspect = w / h;
    portrait = aspect <= 1;
    renderer.setDrawingBufferSize(w, h, dpr);
  }
  function onEvent(e, t) {
    if (e.type === 'bark' && e.range !== 0) {
      const m = waves[ripple++ % waves.length];
      m.position.set(e.x, 0.106 + deck(e.x, e.z), e.z);
      m.userData.range = e.range ?? RANGE;
      m.userData.start = t;
      m.visible = true;
    }
    if (['wetFoot', 'splash'].includes(e.type)) {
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
  function render(g, title, t, zoom, photo, delta = 0) {
    resize(delta);
    const d = g.dog;
    tracks(g);
    const spot = g.guide;
    prints.visible = !!spot && Math.hypot(d.x - spot.x, d.z - spot.z) > 0.96;
    if (prints.visible) {
      prints.position.set(spot.x, deck(spot.x, spot.z), spot.z);
      prints.rotation.x = -Math.atan(slope(spot.x, spot.z));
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
    const offset = eastern(g) ? MARKET : 0;
    townRoot.position.x = offset;
    village.update(g, t, offset ? 0 : center, photo);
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
    const street = streetLens(g, aspect, center, west, follow, widening);
    if (win > 0) {
      street.x = mix(street.x, 0, win);
      street.y = mix(street.y, 1.23, win);
      street.z = mix(street.z, -11.18, win);
      street.h = mix(street.h, Math.max(9.4, 14.18 / aspect), win);
      street.pitch = mix(street.pitch, 0.278, win);
    }
    const cover = {
      x: STATION + (portrait ? -0.75 : -1.43),
      y: portrait ? 0.962 : 0.81,
      z: 2.239,
      pitch: portrait ? 0.221 : 0.186,
      yaw: 0.362 + 0.035 * Math.sin(t * 0.326),
      h: portrait ? Math.max(4.44, 2.95 / aspect) : Math.max(2.94, 5.19 / aspect),
    };
    const shot = title ? cover : direct(g, aspect, street);
    // The fallback room plate has fixed anchors for the photo and barrel.
    if (capture && inside) shot.x = STATION - 0.99;
    const { x: targetX, y: targetY, z: targetZ, pitch, yaw, h } = shot;
    const port = isPort(g);
    const rain = title ? 0 : seaWeather(g);
    const shelter = inside ? 0 : rain;
    const across = viewAcross(g);
    if (across) southern ??= southernSky(scene);
    southern?.(across, rain);
    sun.intensity *= 1 - 0.386 * shelter;
    sky.intensity += shelter * 0.22;
    sky.color.lerp(rainFill, shelter * 0.6);
    coast.ocean.color.multiplyScalar(1 - 0.247 * shelter);
    scene.fog.color.setHex(inside ? 0xde8f4c : rain > 0.55 ? 0x687b97 : 0x879db5);
    if (across) scene.fog.color.setHex(rain > 0.18 ? 0xb6acb2 : 0xe9c9ae);
    scene.background.copy(scene.fog.color);
    rising(g, t, targetX, targetZ);
    if (port || targetX > -6 || capture) {
      east ??= archipelago(scene);
      east.root.visible = true;
      east.root.position.x = port ? 0 : -MARKET;
      east.update(g, t, targetX, targetZ, h * aspect);
    } else if (east) east.root.visible = false;
    if (port) {
      const level = deck(targetX, targetZ);
      sun.target.position.set(targetX, level, targetZ);
      sun.position.set(targetX + 7.7 - dusk * 3, level + 9.18 - 2.85 * dusk, targetZ - 3.27 - 3.77 * dusk);
      coast.horizon.position.x = targetX - offset;
      coast.light.position.x = targetX - offset - 1;
    }
    steadyShadow(sun);
    const onHill = port && (targetZ < 1.7 || g.phase === 'signal') && !across && !capture;
    // Change levels of detail on the steep, downward-looking bend where
    // the viaduct is above the frame, never at the orchard overlook.
    const distant = onHill && targetX < 8.5 && targetZ > -15 && d.z > -17 && g.phase !== 'signal';
    if (distant) {
      vista ??= tramVista(scene);
      vista.car.position.x = g.port.tram.x;
    } else if (onHill) heights ??= buildTram(scene);
    if (vista) vista.root.visible = distant;
    if (heights) {
      heights.root.visible = onHill && !distant;
      if (heights.root.visible) heights.update(g, t);
    }
    const inland = onHill ? smooth((-targetZ - 11) / 9) : 0;
    const distanceEast = smooth((targetX - 1) / 13);
    coast.horizon.position.z = -34 - distanceEast * (4 + 21 * inland);
    coast.light.position.z = -15.8 - distanceEast * (13.2 + 20 * inland);
    // The atlas uses parallel projection. Live shots share its focal plane
    // but give near objects parallax against the town and the far shore.
    const distance = capture
      ? Math.max(34, 2 + (h * 0.5 - targetY) / Math.tan(pitch))
      : inside
        ? 25
        : title
          ? 7.3
          : (shot.distance ?? Math.max(9, h * 1.33 + 5.73));
    if (capture) {
      camera.top = h / 2;
      camera.bottom = -h / 2;
      camera.left = (-h * aspect) / 2;
      camera.right = (h * aspect) / 2;
    } else {
      camera.aspect = aspect;
      camera.fov = (2 * Math.atan(h / (2 * distance)) * 180) / Math.PI;
    }
    camera.far = distance + 118;
    scene.fog.near = distance + 2.9;
    scene.fog.far = distance + (title ? 23 : Math.max(43, h * 1.45));
    if (g.phase === 'bath' && g.leapAt != null) {
      // A low bank of rain beyond the rope separates the roof from the harbour.
      const u = g.time - g.leapAt;
      const focus = smooth(u / 0.41) * (1 - smooth((u - 0.86) / 1.13));
      scene.fog.far = mix(scene.fog.far, distance + 12.8, focus);
    }
    coast.world.visible = coast.quay.visible = Math.abs(targetX - offset) < 27 + h * aspect * 0.7;
    const arm = Math.cos(pitch) * distance;
    camera.position.set(
      targetX + arm * Math.sin(yaw),
      targetY + Math.sin(pitch) * distance,
      targetZ + arm * Math.cos(yaw),
    );
    camera.lookAt(targetX, targetY, targetZ);
    camera.updateProjectionMatrix();
    if (heights?.root.visible) heights.cull(camera);
    dog.root.visible = g.phase !== 'voyage' && !(g.phase === 'board' && g.age > 2.066);

    const pose = -0.71 + Math.sin(t * 0.82) * 0.095;
    const turn = Math.atan2(Math.sin(d.yaw - pose), Math.cos(d.yaw - pose));
    // Follow the sail or glance back at the kitten without steering the player.
    let interest;
    if (g.phase === 'call') interest = g.baker;
    if (g.phase === 'port') interest = g.folk.letter === 1 ? sailPose(g) : maya;
    if (onHill && d.z < -22) interest = heights.person.root.position;
    if (g.phase === 'homeward') interest = g.folk.cat ? g.folk.kit : ledge;
    const distanceToFriend = interest ? Math.hypot(d.x - interest.x, d.z - interest.z) : Infinity;
    const attention = title ? 0 : 1 - smooth((distanceToFriend - 1.6) / 2.86);
    const bearing = attention ? Math.atan2(interest.x - d.x, interest.z - d.z) - d.yaw : 0;
    dog.update(
      zoom < 1 && !intro
        ? {
            ...d,
            x: mix(STATION - 0.474, d.x, zoom),
            z: mix(2.233, d.z, zoom),
            yaw: pose + turn * zoom,
          }
        : d,
      t,
      g.time - g.lastBark,
      intro ? 0 : 1 - zoom,
      {
        notice: attention * (g.phase === 'homeward' ? 0.18 : 0.77),
        glance: attention * Math.sin(bearing) * 0.71,
        ...acting(g),
        crouch: port ? Math.max(duck(g), crouch(d.x, d.z)) : 0,
        rest:
          g.folk.letter === 2 && port
            ? (0.83 - 0.68 * Math.max(duck(g), crouch(d.x, d.z))) *
              Math.sin(Math.PI * smooth((g.time - g.folk.mark - 0.18) / 0.56)) *
              (1 - smooth(d.speed))
            : acting(g).rest,
        ground: port ? footing(d) : null,
      },
    );
    if (onHill && Math.abs(d.z + 25.8) <= 0.63) {
      const tilt = heights.car.rotation.z;
      dog.root.rotateOnWorldAxis(rollAxis, tilt);
      dog.root.position.y += tilt * (d.x - g.port.tram.x);
    }
    if (intro || inside) dog.root.position.y = inside ? 0.127 : 0.052;
    if (doorway(g)) dog.root.position.y = 0.142 * smooth((0.729 - d.z) / 0.61);
    if (east?.root.visible)
      east.sightline(camera.position, !capture && offset && !across ? dog.root.position : null);
    // Use this frame's animated jaw, including head turns and deck pitch.
    const carrying = port && g.folk.letter === 2;
    if (carrying) dog.head.localToWorld(mouth.set(0, -0.163, 0.451));
    life.update(g, t, targetX, targetZ, h * aspect, title, offset, carrying ? mouth : null);
    const beats = answer(g);
    echoes.forEach((band, i) => {
      band.visible = beats[i] !== undefined;
      if (!band.visible) return;
      band.geometry = win ? crescent : circle;
      if (win) {
        const wave = echoFront(beats[i]);
        band.position.set(wave.x, 0.138, wave.z);
        band.scale.setScalar(wave.radius);
        band.material.opacity = wave.opacity;
        return;
      }
      const radius = 0.202 + beats[i] * 3.214;
      band.position.set(
        STATION + (intro ? -1.137 : inside ? -0.412 : 0),
        inside ? 0.163 : intro ? 0.081 : 0.186,
        intro ? 1.082 : inside ? -1.864 : 0.184,
      );
      band.scale.setScalar(radius);
      band.material.opacity = 0.976 * (1 - smooth(beats[i] / 0.762));
    });
    baker.update(g, t);
    if (title) baker.root.visible = baker.hat.visible = false;
    buildings.forEach((v, i) => {
      const h =
        g.houses[i] ??
        (port && i === 2 ? { id: 'bath', age: g.age, squash: 0, jump: false, ...cart(g) } : undefined);
      v.update(h, t, g.phase, g.age, g);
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
    const high = !flap ? 1 : g.bakery.shut === null ? 0 : smooth((g.time - g.bakery.shut) / 0.69);
    buildings[0].peak.getWorldPosition(ridge);
    const hop =
      Math.max(0, landing(b)) * 0.589 +
      (b.mode === 'bump' ? 0.26 * Math.sin(Math.PI * smooth(b.age / 0.84)) : 0);
    const action = bakerPose(g);
    bird.root.position.set(action.gullX, action.gullY, action.gullZ);
    bird.root.position.lerp(ridge, high);
    bird.root.position.y += hop;
    bird.root.rotation.y =
      1.126 - action.swipe * 2.444 * (1 - high) - high * 1.79 + 0.151 * Math.sin(t * 2.91);
    bird.flap(t, (flap && !title) || hop > 0.064);
    bird.root.position.lerp(perch, 1 - zoom);
    observer.flap(t, false);
    observer.root.rotation.y = -0.741 + 0.34 * Math.sin(1.94 * t);
    const smoking = g.houses[2] || (port && targetX > 40) ? buildings[2] : buildings[0];
    const origin = smoking.stack.getWorldPosition(chimney);
    const steam = g.houses[2] ? Math.max(0, landing(g.houses[2], 0.13)) : 0;
    puff.forEach((m, i) => {
      const v = (t * 0.535 + i / 7) % 1;
      const drift = 0.98 * v * v + 0.25 * v;
      m.position.set(
        origin.x - drift,
        origin.y + 0.83 * v + 0.061 * v * Math.sin(t * 4.46 + v * 5),
        origin.z - 0.14 * v,
      );
      m.rotation.z = v * 1.912 + 0.253 * Math.sin(t * 1.66 + i * 7);
      const size = (0.19 + steam * 0.221) * Math.sin(Math.PI * Math.pow(v, 0.826));
      m.scale.set(size * 1.44, size * 0.897, size);
    });
    const barkAge = g.time - g.lastBark;
    barkMarks.visible = barkAge < 0.41;
    if (barkMarks.visible) {
      let side = Math.sin(d.yaw) >= 0 ? 1 : -1;
      barkMarks.position.set(d.x + side * 0.397, 0.845 + dog.root.position.y, d.z + 0.08);
      barkMarks.quaternion.copy(camera.quaternion);
      const burst = 0.86 * smooth(barkAge / 0.065) * (1 - smooth((barkAge - 0.239) / 0.171));
      barkMarks.scale.set(side * burst, burst, 1);
    }
    for (const m of waves) {
      if (!m.visible) continue;
      const v = (g.time - m.userData.start) / 0.53;
      if (v < 0 || v >= 1) {
        m.visible = false;
        continue;
      }
      m.scale.setScalar(0.52 + (m.userData.range - 0.52) * Math.min(1, v * 1.41));
      // Each ripple owns its position buffer. Warp both rims over the deck,
      // including the frame that straddles the beginning or end of a slope.
      const pos = m.geometry.attributes.position,
        r = m.scale.x;
      for (let i = 0; i < pos.count; i++) {
        const x = m.position.x + r * pos.getX(i),
          z = m.position.z - r * pos.getY(i);
        pos.setZ(i, (deck(x, z) + 0.106 - m.position.y) / r);
      }
      pos.needsUpdate = true;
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
    if (hatch)
      hatch.visible =
        !title && ['call', 'return', 'herd', 'port', 'rescue', 'bath', 'walk', 'homeward'].includes(g.phase);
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
      life,
      get east() {
        return east;
      },
    };
  function dispose() {
    renderer.dispose();
    renderer.forceContextLoss();
  }
  return { render, onEvent, dispose };
}
