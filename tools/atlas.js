import { boards, cellW, cellH } from '../src/storyboard.js';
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
  baker.root.visible = false;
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
  g.age = 3;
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
  renderer.render(scene, camera);
  return webp(canvas, 0.82);
};
window.paintPort = (x) => {
  g = new Harbour('quay');
  g.enter('port');
  g.dog.x = x;
  g.water = 0.656;
  frame(960, 640);
  render(g, false, 1, 1);
  view.life.moving.visible = false;
  view.east.moving.visible = false;
  coast.world.visible = coast.quay.visible = x < 30;
  for (const a of [dog.root, baker.root, bird.root, ...buildings.map((h) => h.root), ...puff])
    a.visible = false;
  setCam(1152, 1280, 640, 32);
  camera.position.x = x;
  const u = x - sun.target.position.x;
  sun.target.position.x += u;
  sun.position.x += u;
  const cam = sun.shadow.camera;
  const prev = [cam.left, cam.right, cam.top, cam.bottom];
  Object.assign(cam, { left: -28, right: 28, top: 28, bottom: -28 });
  cam.updateProjectionMatrix();
  renderer.render(scene, camera);
  [cam.left, cam.right, cam.top, cam.bottom] = prev;
  cam.updateProjectionMatrix();
  view.east.moving.visible = true;
  return webp(canvas, 0.86);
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
  sheet.height = 768;
  const ctx = sheet.getContext('2d');
  setCam(384, 384, 192, 56);
  for (const [i, obj] of items.entries()) {
    const item = obj.clone();
    item.visible = true;
    item.position.set(0, 0, 0);
    item.rotation.set(0, 0, 0);
    scene.add(item);
    renderer.render(scene, camera);
    ctx.drawImage(canvas, (i % 3) * 384, Math.floor(i / 3) * 384);
    scene.remove(item);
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
  scene.children.forEach((o) => (o.visible = !!o.isLight));
  renderer.shadowMap.enabled = false;
  const sheet = document.createElement('canvas');
  sheet.width = 1792;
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
    for (let n = 0; n < (i === 2 ? 7 : 5); n++) {
      const mode = ['idle', 'step', 'step', 'waiting', i === 2 ? 'safe' : 'bump', 'approach', 'approach'][n];
      Object.assign(house, {
        mode,
        x: 0,
        z: 0,
        height: 0,
        age: 0.84,
        gait: (n === 1 || n === 5 ? 1.08 : 4.22) / styles[house.id].cadence,
      });
      b.update(house, 2, 'herd', 2);
      bird.root.visible = i === 0 && n !== 3;
      b.peak.getWorldPosition(bird.root.position);
      bird.flap(1, false);
      snap(256 * n, 288 * i);
    }
    b.root.visible = false;
    bird.root.visible = false;
  });
  dog.root.visible = true;
  setCam(160, 160, 119, 56);
  for (let j = 0; j < 4; j++)
    for (let k = 0; k < 8; k++) {
      dog.update(
        {
          x: 0,
          z: 0,
          yaw: (k * Math.PI) / 4,
          gait: (j === 1 ? 1.113 : 4.255) / 1.396,
          speed: j === 1 || j === 2 ? 1 : 0,
        },
        1.42,
        j === 3 ? 0.052 : 3,
        0,
      );
      snap(160 * k, 864 + j * 160);
    }
  dog.root.visible = false;
  g.phase = 'call';
  g.baker.x = g.baker.z = 0;
  for (let i = 0; i < 2; i++) {
    baker.update(g, 0.2 + i * 0.4);
    snap(160 * i, 1504);
  }
  baker.root.visible = false;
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
  sheet.height = cellH * Math.ceil(frames.length / 2);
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
    ctx.drawImage(canvas, (index % 2) * cellW, Math.floor(index / 2) * cellH);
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
    ctx.drawImage(canvas, cellW, cellH * 2);
  }
  return webp(sheet, 0.818);
};
