import { lanes, patch } from '../src/lanes.js';
import { buildTram } from '../src/tram-model.js';
import { PerspectiveCamera } from 'three';
import { acrossCamera } from '../src/direction.js';
import { restoreYard } from '../src/yard.js';
import { cell, ppm, poses, patchW, patchH, glove } from '../src/panorama.js';
import { footing } from '../src/terrain.js';
import { porchShot } from '../src/direction.js';
import { listening } from '../src/story.js';
import { boards, cellW, cellH, plateH, earFrames, patchSize, listeningPatch } from '../src/storyboard.js';
import { STATION } from '../src/town.js';
import { memoryPortrait } from './memory.js';
// Only bundled by render2d.cjs. Use the same meshes, lights and animations
// as the live game to draw cover art, background plates and sprite sheets.
import { createView } from '../src/view.js';
import { Harbour } from '../src/game.js';
import { styles } from '../src/motion.js';
const canvas = document.createElement('canvas');
document.body.appendChild(canvas);
const view = createView(canvas, true);
const { render, renderer, camera, scene, dog, baker, bird, buildings, puff, village, sun, coast } = view;
let g = new Harbour('quay');
const webp = (el, quality = 0.87) => el.toDataURL('image/webp', quality).split(',')[1];
const frame = (w, h) => {
  canvas.style.width = w + 'px';
  canvas.style.height = h + 'px';
};
const setCam = (w, h, anchor, scale) => {
  renderer.setSize(w, h, false);
  camera.position.set(0, 34 * Math.sin(0.592), 34 * Math.cos(0.592));
  camera.lookAt(0, 0, 0);
  Object.assign(camera, {
    left: -w / 2 / scale,
    right: w / 2 / scale,
    top: anchor / scale,
    bottom: (anchor - h) / scale,
  });
  camera.updateProjectionMatrix();
};
window.paintTitle = (w, h) => {
  g = new Harbour('station');
  frame(w, h);
  render(g, true, 0.33, 0);
  return webp(canvas, 0.86);
};
window.paintQuay = () => {
  g = new Harbour('quay');
  frame(1440, 1728);
  render(g, false, 1, 1);
  const removed = [
    view.life.moving,
    dog.root,
    baker.root,
    baker.hat,
    bird.root,
    ...buildings.map((h) => h.root),
    ...puff,
  ];
  removed.forEach((o) => (o.visible = false));
  village.gate.visible = false;
  village.gullModel.root.visible = false;
  setCam(1440, 1728, 864, 48);
  renderer.render(scene, camera);
  return webp(canvas, 0.8);
};
window.paintWest = () => {
  g = new Harbour('station');
  frame(960, 640);
  render(g, false, 1, 1);
  view.life.moving.visible = false;
  dog.root.visible = false;
  baker.root.visible = baker.hat.visible = false;
  bird.root.visible = false;
  buildings.forEach((h) => (h.root.visible = false));
  puff.forEach((o) => (o.visible = false));
  village.gate.visible = false;
  village.gullModel.root.visible = false;
  coast.world.visible = true;
  coast.quay.visible = true;
  const shift = -21.8 - sun.target.position.x;
  sun.target.position.x += shift;
  sun.position.x += shift;
  setCam(2016, 1728, 864, 48);
  camera.position.x = -25.5;
  renderer.render(scene, camera);
  village.gate.visible = true;
  village.gullModel.root.visible = true;
  return webp(canvas, 0.82);
};
window.paintFinal = () => {
  g = new Harbour('quay');
  g.phase = 'lookout';
  g.age = earFrames[0];
  g.water = 1;
  g.dog = { x: 0, z: -8.97, yaw: 0.35, gait: 0, speed: 0 };
  g.houses.push({ ...g.houses[1], id: 'bath' });
  g.houses.forEach((h, i) => Object.assign(h, { x: [-2.95, -0.7, 1.48][i], z: -10.65, mode: 'safe' }));
  dog.root.visible = bird.root.visible = true;
  puff.forEach((o) => (o.visible = true));
  frame(960, 640);
  render(g, false, 15, 1);
  // Overscan both axes for the narrowest portrait and widest landscape crops.
  renderer.setSize(1536, 1920, false);
  Object.assign(camera, { left: -12, right: 12, top: 15, bottom: -15 });
  camera.updateProjectionMatrix();
  // Render the listening poses at the very same scale as the island.
  // Keep the dog off the plate so the first gesture can precede the turn.
  const sheet = document.createElement('canvas');
  sheet.width = 1536;
  sheet.height = 1920 + patchSize;
  const ctx = sheet.getContext('2d');
  dog.root.visible = false;
  renderer.render(scene, camera);
  ctx.drawImage(canvas, 0, 0);
  dog.root.visible = true;
  const { x, y } = listeningPatch;
  for (const [i, age] of earFrames.entries()) {
    const pose = listening(age);
    dog.update({ ...g.dog, yaw: pose.yaw }, 15, 20, 0, pose);
    renderer.render(scene, camera);
    ctx.drawImage(canvas, x, y, patchSize, patchSize, i * patchSize, 1920, patchSize, patchSize);
  }
  return webp(sheet, 0.862);
};
window.paintPort = (x, cutaways) => {
  g = new Harbour('quay');
  g.enter('port');
  g.dog.x = x;
  g.water = 0.656;
  frame(960, 640);
  render(g, false, 1, 1);
  view.life.moving.visible = false;
  view.east.moving.visible = false;
  view.life.boats[1].visible = false;
  coast.world.visible = coast.quay.visible = x < 30;
  for (const a of [dog.root, baker.root, bird.root, ...buildings.map((h) => h.root), ...puff])
    a.visible = false;
  const ppm = x === 58 ? 32 : 48;
  setCam(36 * ppm, 40 * ppm, 20 * ppm, ppm);
  camera.position.x = x;
  const u = x - sun.target.position.x;
  sun.target.position.x += u;
  sun.position.x += u;
  const cam = sun.shadow.camera;
  const prev = [cam.left, cam.right, cam.top, cam.bottom];
  Object.assign(cam, { left: -28, right: 28, top: 28, bottom: -28 });
  cam.updateProjectionMatrix();
  renderer.render(scene, camera);
  if (cutaways) {
    // Capture one building at a time to keep neighbouring roofs, shadows
    // and the trestles in front intact. The patch also contains the road.
    for (const [i, [cx, cy]] of lanes.entries()) {
      if (Math.abs(cx - x) > 18) continue;
      const screen = view.east.screens.find(
        ({ box: { min, max } }) =>
          Math.abs((min.x + max.x) * 0.5 - cx) < 0.6 &&
          Math.abs((min.z + max.z) * Math.sin(0.592) * 0.5 - (min.y + max.y) * Math.cos(0.592) * 0.5 - cy) <
            1.35,
      );
      if (!screen) throw Error('Missing alley behind ' + cx + ', ' + cy);
      const { mesh, solid } = screen;
      const faded = solid.clone();
      faded.transparent = true;
      faded.opacity = 0.166;
      mesh.material = faded;
      renderer.render(scene, camera);
      cutaways.drawImage(
        canvas,
        (cx - x + 15) * ppm,
        (cy + 17) * ppm,
        patch,
        patch,
        (i % 3) * patch,
        Math.floor(i / 3) * patch,
        patch,
        patch,
      );
      mesh.material = solid;
      faded.dispose();
    }
  }
  [cam.left, cam.right, cam.top, cam.bottom] = prev;
  cam.updateProjectionMatrix();
  view.east.moving.visible = true;
  return webp(canvas, 0.86);
};
window.paintLanes = () => {
  const sheet = document.createElement('canvas');
  sheet.width = patch * 3;
  sheet.height = patch * 2;
  for (const x of [-14, 22]) window.paintPort(x, sheet.getContext('2d'));
  return webp(sheet, 0.89);
};
window.paintProps = () => {
  if (!view.east) {
    frame(960, 640);
    render(g, false, 1, 1);
  }
  const rig = view.east,
    items = [rig.rotor, rig.ferryboat, rig.cargo[0], rig.chimes[0], rig.mum.root, rig.flock[0].root];
  const saved = scene.children.map((o) => o.visible);
  const bg = scene.background,
    fog = scene.fog;
  scene.background = null;
  scene.fog = null;
  renderer.setClearColor(0, 0);
  scene.children.forEach((o) => (o.visible = !!o.isLight));
  const sheet = document.createElement('canvas');
  sheet.width = 1152;
  sheet.height = 4032;
  const ctx = sheet.getContext('2d');
  function snap(i, obj, posed = false) {
    const item = obj.clone();
    item.visible = true;
    item.position.set(0, 0, 0);
    if (!posed) item.rotation.set(0, 0, 0);
    scene.add(item);
    renderer.render(scene, camera);
    ctx.drawImage(canvas, (i % 3) * 384, Math.floor(i / 3) * 384);
    scene.remove(item);
  }
  setCam(384, 384, 192, 56);
  for (const [i, obj] of items.entries()) snap(i, obj);

  // The cabin needs extra headroom for the flag. Keep the same ground
  // anchor for all the new sprites, including the signalwoman's walk.
  setCam(384, 384, 272, 56);
  const rest = {
    x: 0,
    z: 0,
    floor: 0,
    turn: 0,
    rock: 0,
    hop: 0,
    landing: 0,
    stride: 0,
    lift: 0,
    toe: 0,
    open: 0,
    knock: 0,
    ripple: 0,
    lit: 0,
    snag: 0,
    flag: 0,
    stage: 'cargo',
    worker: { visible: false },
  };
  const raised = { lit: 1, toe: 1, lift: 1 };
  const turned = { ...raised, turn: 1 };
  const signal = { ...turned, stage: 'lit', flag: 1 };
  const cabin = [
    {},
    { knock: 1 },
    { open: 1 },
    { open: 0.75, snag: 1 },
    { lit: 1 },
    { lit: 1, toe: 1, lift: 0.28 },
    raised,
    { ...raised, stride: 0.96 },
    { ...raised, stride: -0.96 },
    turned,
    { ...turned, stride: 0.96 },
    { ...turned, stride: -0.96 },
    { ...turned, flag: 0.55 },
    signal,
    signal,
  ];
  for (const [i, pose] of cabin.entries()) {
    rig.yard.animate({ ...rest, ...pose }, i === 14 ? 0.857 : 0.295);
    snap(6 + i, rig.yard.root, true);
  }
  const worker = rig.yard.worker;
  for (const [i, yaw] of [0, 0, 1.57, 1.57, 0.69, 3.14].entries()) {
    worker.update(i % 2 ? 0.599 : 0.188, yaw, i < 2 ? 1.18 : 0, i < 2 ? 0 : 1);
    worker.root.rotation.x = i === 5 ? 0.41 : 0;
    snap(21 + i, worker.root, true);
  }
  snap(27, rig.flag);
  snap(28, rig.plank);
  snap(29, rig.answer);
  // One strip of the youngest bird. The same model and wing joints
  // as in WebGL, without a second texture request.
  const young = rig.flock[2];
  setCam(192, 192, 109, 91);
  for (const [i, yaw] of [0, 1.08, 1.02, 1.02, 1.02, 1.02].entries()) {
    young.flap(i < 2 ? 0 : ((i - 3.5) * 0.98) / 14, i >= 2, i >= 2 ? 1 : 0);
    const model = young.root.clone();
    model.position.set(0, 0, 0);
    model.rotation.set(0, yaw, 0);
    scene.add(model);
    renderer.render(scene, camera);
    ctx.drawImage(canvas, i * 192, 3840);
    scene.remove(model);
  }
  scene.children.forEach((o, i) => (o.visible = saved[i]));
  scene.background = bg;
  scene.fog = fog;
  return webp(sheet, 0.91);
};
// Six frames per resident. Keep the same ground anchor for the paper boat.
window.paintNeighbours = () => {
  const { models, paper, breadbox } = view.life;
  const saved = scene.children.map((o) => o.visible);
  const bg = scene.background,
    fog = scene.fog;
  scene.background = null;
  scene.fog = null;
  renderer.setClearColor(0, 0);
  scene.children.forEach((o) => (o.visible = !!o.isLight));
  const sheet = document.createElement('canvas'),
    ctx = sheet.getContext('2d');
  sheet.width = sheet.height = 1152;
  setCam(192, 192, 155, 70);
  for (let i = 0; i < 6; i++) {
    const model = models[i];
    for (let n = 0; n < 6; n++) {
      if (i < 4)
        model.update(
          n * 0.187,
          [0.964, -0.82, 0.711, 1.35][i],
          i === 3 ? 0 : n >= 3 ? 1 : 0,
          i === 3 ? 1 : 0,
          i === 3 ? 1.14 : i === 2 ? 0.75 : i === 1 && n >= 3 ? 0.868 : i === 0 && n < 3 ? 1 : 0,
        );
      if (i === 4) model.update(n * 0.143, n * 1.257, n === 5 ? 0 : 1, n === 5);
      const item = (model?.root || paper).clone();
      item.position.set(0, 0, 0);
      item.visible = true;
      if (i === 3) {
        const crate = breadbox.clone();
        crate.visible = true;
        crate.position.set(0, 0.888, 0.51);
        crate.rotation.y = 0;
        item.add(crate);
      }
      if (i === 4) item.rotation.y = n === 5 ? 0.78 : -1.24;
      if (i === 5) {
        item.scale.setScalar(0.741);
        item.rotation.z = 0.13 * Math.sin(n);
      }
      scene.add(item);
      renderer.render(scene, camera);
      ctx.drawImage(canvas, n * 192, i * 192);
      scene.remove(item);
    }
  }
  scene.children.forEach((o, i) => (o.visible = saved[i]));
  scene.background = bg;
  scene.fog = fog;
  return webp(sheet, 0.91);
};
window.paintAtlas = () => {
  g = new Harbour('quay');
  g.houses.push({ ...g.houses[1], id: 'bath' });
  render(g, false, 1, 1);
  scene.background = null;
  scene.fog = null;
  renderer.setClearColor(0, 0);
  for (const h of buildings) scene.attach(h.root);
  scene.children.forEach((o) => (o.visible = !!o.isLight));
  renderer.shadowMap.enabled = false;
  const sheet = document.createElement('canvas');
  sheet.width = 3840;
  sheet.height = 1664;
  const ctx = sheet.getContext('2d');
  dog.root.visible = false;
  const snap = (x, y) => {
    renderer.render(scene, camera);
    ctx.drawImage(canvas, x, y);
  };
  setCam(256, 288, 228, 50);
  buildings.forEach((b, i) => {
    const house = g.houses[i];
    // Additional frames cover the invitation, hinge, lit window and first
    // boots. Pose the same joints as the live renderer on their real timings.
    const count = [11, 7, 7][i];
    for (let n = 0; n < count; n++) {
      let mode = ['idle', 'step', 'step', 'waiting', i === 2 ? 'safe' : 'bump', 'approach', 'approach'][n];
      if (!i && n >= 5) mode = 'waiting';
      if (i === 1 && n >= 5) mode = n === 5 ? 'waiting' : 'bump';
      Object.assign(house, {
        mode,
        x: 0,
        z: 0,
        height: 0,
        age: i === 1 && n === 5 ? 0.468 : n === 6 ? 1.382 : 0.958,
        gait: (n === 1 || n === 5 ? 1.08 : 4.22) / styles[house.id].cadence,
      });
      // For the live guest the step rises before the baker turns. A shut
      // door, lit window, first toe and lift each have a separate exposure.
      g.bakery.start = 0;
      g.bakery.shut = n >= 7 ? 1.37 : null;
      g.time = [0, 0, 0, 0, 0, 0.112, 1.296, 1.421, 1.578, 1.746, 1.895][n];
      g.phase = n === 6 ? 'return' : 'call';
      g.age = g.time - 0.7;
      b.update(house, 2, 'herd', 2, g);
      bird.root.visible = i === 0 && mode !== 'waiting';
      b.peak.getWorldPosition(bird.root.position);
      bird.flap(1, false);
      snap(256 * n, 288 * i);
    }
    b.root.visible = false;
    bird.root.visible = false;
  });
  dog.root.visible = true;
  setCam(160, 160, 119, 56);
  // The right half of the same sheet holds the poses on the incline.
  for (let ramp = 0; ramp < 3; ramp++)
    for (let j = 0; j < 4; j++)
      for (let k = 0; k < 8; k++) {
        const d = {
          x: 0,
          z: 0,
          yaw: (k * Math.PI) / 4,
          gait: (j === 1 ? 1.113 : 4.255) / 1.396,
          speed: j === 1 || j === 2 ? 1 : 0,
        };
        const ground = ramp === 1 ? footing({ ...d, x: 17, z: -6 }) : null;
        dog.update(d, 1.42, j === 3 ? 0.052 : 3, 0, {
          crouch: ramp === 2 ? 1 : 0,
          ground: ground && { ...ground, y: 0 },
        });
        snap(160 * (ramp * 8 + k), 864 + j * 160);
      }
  dog.root.visible = false;
  baker.root.visible = baker.hat.visible = false;
  const boat = view.life.boats[1];
  scene.attach(boat);
  boat.position.set(0, 0, 0);
  setCam(192, 160, 135, 49);
  for (let i = 0; i < 8; i++) {
    boat.rotation.set(0, (i * Math.PI) / 4, 0);
    snap(1280 + 192 * i, 1504);
  }
  boat.visible = false;
  setCam(160, 160, 119, 56);
  g.bakery = { start: 0, shut: null };
  for (const [i, age] of [0.2, 0.42, 0.71, 0.98, 1.33, 1.5].entries()) {
    g.phase = i >= 4 ? 'return' : 'call';
    g.time = age;
    g.age = age - 1.03;
    baker.update(g, age);
    baker.hat.visible = false;
    baker.root.position.set(0, 0, 0);
    snap(160 * (i < 2 ? i : i + 2), 1504);
  }
  baker.root.visible = baker.hat.visible = false;
  bird.root.visible = true;
  bird.root.position.set(0, 0, 0);
  for (let i = 0; i < 2; i++) {
    bird.flap(0.112 + 0.22 * i, true);
    snap(320 + 160 * i, 1504);
  }
  return webp(sheet, 0.9);
};

window.paintPoses = () => {
  // The lens looks back at the dog from the other side of the square.
  // Alpha is preserved so both renderers can use the same print stock.
  scene.children.forEach((o) => (o.visible = !!o.isLight));
  scene.fog = null;
  scene.background = null;
  renderer.setClearColor(0, 0);
  renderer.shadowMap.enabled = false;
  const sheet = document.createElement('canvas');
  const tile = 256;
  sheet.width = tile * 8;
  sheet.height = tile * 6;
  const ctx = sheet.getContext('2d');
  const frame = (col, row) => {
    renderer.render(scene, camera);
    ctx.drawImage(canvas, col * tile, row * tile);
  };
  sun.position.set(6, 10, 5);
  sun.target.position.set(0, 0, 0);
  dog.root.scale.setScalar(1.038); // Isolated close-up for the photo booth.
  setCam(tile, tile, 216, 98);
  camera.position.set(0, 4.52, 33);
  camera.lookAt(0, 0, 0);
  dog.root.visible = true;
  for (let row = 0; row < 4; row++)
    for (let col = 0; col < 8; col++) {
      dog.update(
        {
          x: 0,
          z: 0,
          gait: row === 1 ? 1.175 : 4.202,
          speed: row === 1 || row === 2 ? 1 : 0,
          yaw: (col * Math.PI) / 4,
        },
        0.202,
        row === 3 ? 0.036 : 4,
        row === 0 ? 0.97 : 0,
      );
      frame(col, row);
    }
  dog.root.visible = false;
  bird.root.visible = true;
  bird.root.position.set(0, 0, 0);
  bird.root.scale.setScalar(1.71);
  for (let i = 0; i < 4; i++) {
    bird.root.rotation.y = -0.693 + 0.158 * i;
    bird.flap(0.106 + i * 0.103, i !== 0);
    frame(i, 4);
  }
  bird.root.visible = false;
  dog.update({ x: 0, z: 0, gait: 0, speed: 0, yaw: 0 }, 0.2, 4, 0);
  memoryPortrait(scene, dog);
  setCam(512, 512, 256, 216);
  camera.position.set(0, 0, 34);
  camera.lookAt(0, 0, 0);
  frame(4, 4);
  return webp(sheet, 0.915);
};

window.paintSequence = (name) => {
  const frames = boards[name],
    sheet = document.createElement('canvas'),
    ctx = sheet.getContext('2d');
  sheet.width = cellW * 2;
  const h = plateH(name);
  sheet.height = h * Math.ceil(frames.length / 2);
  frame(cellW, cellH);
  for (const [index, age] of frames.entries()) {
    const phase = { doorstep: 'reply', boarding: 'board', room: 'win' }[name] || name;
    g = phase === 'wake' ? new Harbour() : new Harbour('station');
    if (phase !== 'wake') {
      g.houses.push({ ...g.houses[1], id: 'bath' });
      g.houses.forEach((h, i) => Object.assign(h, { x: [-2.95, -0.7, 1.48][i], z: -10.65, mode: 'safe' }));
      g.water = 1;
      g.enter(phase);
      Object.assign(g.dog, { x: STATION, z: phase === 'board' ? -0.947 : 2.35, yaw: Math.PI });
      if (phase === 'win') Object.assign(g.dog, { x: STATION + 0.765, z: -2.23, yaw: -0.91 });
      g.from = { ...g.dog };
    }
    for (let i = 0; i < Math.round(age * 60); i++) g.tick();
    // Use a single fixed projection for the interactive cut at the door.
    if (phase === 'reply') g.phase = 'threshold';
    render(g, false, age, 1);
    if (phase === 'reply') {
      g.phase = 'reply';
      village.home.update(g, age);
      dog.root.visible = false;
      renderer.render(scene, camera);
    }
    if (h !== cellH) {
      // Overscan around the original focal plane. This changes neither the
      // projection scale nor the anchors of the interactive sprites.
      camera.top *= h / cellH;
      camera.bottom *= h / cellH;
      camera.updateProjectionMatrix();
      renderer.setSize(cellW, h, false);
      renderer.render(scene, camera);
    }
    ctx.drawImage(canvas, (index % 2) * cellW, Math.floor(index / 2) * h);
    renderer.setSize(cellW, cellH, false);
  }
  if (name === 'doorstep') {
    // Same scale and pitch as the west plate. Only the empty porch changes.
    g.enter('homeward');
    g.water = 0;
    render(g, false, 0.5, 1);
    dog.root.visible = false;
    setCam(cellW, cellH, cellH / 2, 48);
    camera.position.x = STATION;
    renderer.render(scene, camera);
    ctx.drawImage(canvas, cellW, sheet.height - h + (h - cellH) / 2);
  }
  return webp(sheet, 0.818);
};

// Inside the porch close-up Buksir fills twice as many pixels as on the
// street. Bake at the porch pitch, including his small hesitation.
window.paintPorch = () => {
  const sheet = document.createElement('canvas');
  const ctx = sheet.getContext('2d');
  sheet.width = 8 * 160;
  sheet.height = 5 * 160;
  const shot = porchShot(cellW / cellH);
  setCam(160, 160, 125, 116);
  const arm = Math.cos(shot.pitch) * 34;
  camera.position.set(arm * Math.sin(shot.yaw), 34 * Math.sin(shot.pitch), arm * Math.cos(shot.yaw));
  camera.lookAt(0, 0, 0);
  scene.fog = scene.background = null;
  renderer.setClearColor(0, 0);
  renderer.shadowMap.enabled = false;
  scene.children.forEach((o) => (o.visible = !!o.isLight));
  dog.root.visible = true;
  sun.target.position.set(0, 0, 0);
  sun.position.set(4.7, 6.33, -7.04);
  for (let row = 0; row < 5; row++)
    for (let col = 0; col < 8; col++) {
      dog.update(
        {
          x: 0,
          z: 0,
          speed: row === 1 || row === 2 ? 1 : 0,
          yaw: (col * Math.PI) / 4,
          gait: (row === 1 ? 1.11 : 4.25) / 1.396,
        },
        1.42,
        row === 3 ? 0.045 : 4,
        0,
        { notice: 0.87, hesitate: row === 4 ? 1 : 0 },
      );
      renderer.render(scene, camera);
      ctx.drawImage(canvas, col * 160, row * 160);
    }
  return webp(sheet, 0.925);
};

window.paintRidge = () => {
  const sheet = document.createElement('canvas'),
    ctx = sheet.getContext('2d');
  sheet.width = cell * 2;
  sheet.height = cell + patchH;
  frame(600, 600);
  function shoot(job, stage = 'cargo', age = 0.37, t = 12) {
    g = new Harbour('quay');
    g.enter('port');
    g.age = 3;
    g.time = 16;
    g.water = 0.656;
    Object.assign(g.dog, { x: job === 2 ? 25.52 : 29.48, z: -14.45 });
    g.port.survey = { job, age };
    // Keep the baked lighting identical at the boundary of each patch.
    g.port.finished[2] = stage === 'lit';
    restoreYard(g, stage);
    g.port.finished[2] = false;
    g.port.yard.age = 4;
    render(g, false, t, 1);
    const rig = view.east;
    for (const o of [rig.mum, ...rig.flying, ...rig.flock]) o.root.visible = false;
    const { x, y, z, pitch, yaw, distance } = acrossCamera(job, 1);
    const cam = new PerspectiveCamera(
      (Math.atan(cell / ppm / (2 * distance)) * 360) / Math.PI,
      1,
      0.1,
      distance + 118,
    );
    const arm = Math.cos(pitch) * distance;
    cam.position.set(x + Math.sin(yaw) * arm, y + Math.sin(pitch) * distance, z + Math.cos(yaw) * arm);
    cam.lookAt(x, y, z);
    scene.fog.near = distance + 2.9;
    scene.fog.far = distance + 43;
    renderer.setSize(cell, cell, false);
    renderer.render(scene, cam);
  }
  for (const job of [2, 3]) {
    shoot(job);
    ctx.drawImage(canvas, (job - 2) * cell, 0);
  }
  for (const [i, stage] of poses.entries()) {
    shoot(2, stage);
    ctx.drawImage(
      canvas,
      (cell - patchW) / 2,
      (cell - patchH) / 2,
      patchW,
      patchH,
      i * patchW,
      cell,
      patchW,
      patchH,
    );
  }
  for (const [i, t] of [12, 12.519, 12.136].entries()) {
    shoot(2, 'cargo', i === 0 ? 0.67 : 2.33, t);
    const { x, y, w, h } = glove;
    ctx.drawImage(canvas, x, y, w, h, poses.length * patchW + w * i, cell, w, h);
  }
  return webp(sheet, 0.842);
};

// The upper street and independently moving pieces share a single sheet.
// Keep moving actors out of the street plate so that a restored game can
// begin on either side of the viaduct, even without WebGL.
window.paintHeights = () => {
  const sheet = document.createElement('canvas');
  sheet.width = 1920;
  sheet.height = 1600;
  const ctx = sheet.getContext('2d');
  for (const k of scene.children) k.visible = !!k.isLight;
  scene.background = scene.fog = null;
  renderer.setClearColor(0, 0);
  const m = buildTram(scene);
  const { root, house, cabin, car, person, child, feet, steam, tread, lamps, pads, shadow, light } = m;
  const cam = sun.shadow.camera;
  Object.assign(cam, { left: -29, right: 29, top: 26, bottom: -26 });
  cam.updateProjectionMatrix();
  function frameAt(x, y, w, h, foot, scale, object) {
    setCam(w, h, foot, scale);
    const p = object.position;
    camera.position.add(p);
    sun.target.position.copy(p);
    sun.position.set(p.x + 6.6, p.y + 9.18, p.z - 4.1);
    renderer.render(scene, camera);
    ctx.drawImage(canvas, x, y);
  }
  const hide = () => {
    for (const k of root.children) k.visible = false;
  };
  hide();
  for (const k of [m.fixed, ...m.blocks]) k.visible = true;
  setCam(1920, 1024, 1216, 32);
  camera.position.x = 27.5;
  sun.target.position.set(27.5, 3, -26);
  sun.position.set(34.1, 12, -30);
  renderer.render(scene, camera);
  ctx.drawImage(canvas, 0, 0);
  hide();
  car.visible = true;
  for (const k of [...lamps, ...pads]) k.visible = false;
  frameAt(0, 1024, 480, 384, 318, 60, car);
  hide();
  house.visible = true;
  for (const k of [child.root, ...steam, ...feet.map((f) => f.boot), tread, shadow]) k.visible = false;
  light.material.opacity = 0.2;
  frameAt(480, 1024, 480, 384, 318, 60, house);
  light.material.opacity = 0.82;
  frameAt(960, 1024, 480, 384, 318, 60, house);
  cabin.visible = false;
  for (const k of [tread, feet[0].boot]) k.visible = true;
  tread.position.z = 0;
  feet[0].boot.position.set(0, 0, 0);
  tread.position.x = -1.52;
  feet[0].boot.position.x = 1.5;
  frameAt(1440, 1024, 480, 384, 318, 60, house);
  hide();
  person.root.visible = true;
  person.root.position.set(0, 0, 0);
  for (let i = 0; i < 8; i++) {
    const yaw = [-0.52, -0.52, -0.54, -0.98, 0, 0, 2.95, 2.95][i];
    const time = i % 2 ? 0.61 : 0.21;
    person.update(time, yaw, i === 1 ? 1 : 0, i > 3 ? 1 : 0, i === 3 ? 0.85 : 0.34);
    m.lantern.rotation.x = -person.arms[0].rotation.x;
    m.lantern.rotation.z = -person.arms[0].rotation.z;
    m.lantern.visible = i !== 3;
    frameAt(160 * i, 1408, 160, 192, 166, 64, person.root);
  }
  person.root.visible = false;
  root.add(child.root);
  child.root.visible = true;
  for (let i = 0; i < 4; i++) {
    child.update(
      i * 0.36,
      0.657 + (i === 3 ? 0.53 : 0),
      i === 3 ? 0.22 : i === 0 ? 0 : 1,
      0,
      i === 3 ? 0.69 : 0,
    );
    frameAt((i + 8) * 160, 1408, 160, 192, 166, 64, child.root);
  }
  return webp(sheet, 0.891);
};
