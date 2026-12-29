import test from 'node:test';
import assert from 'node:assert/strict';
import { shoreVisit, checkpoints } from '../src/checkpoint.js';
import { passable, portMove, finish, portHint } from '../src/port.js';
import { footing, pawCorrection, deck } from '../src/terrain.js';
import {
  terrace,
  stairs,
  slipway,
  nook,
  causeway,
  shipPoint,
  boots,
  roads,
  shoreClear,
  shorePath,
} from '../src/living-shore.js';
import { contact, launchPose, launchAge, bootSwing, duck } from '../src/launch.js';
import { spits } from '../src/shore.js';
import { projection } from '../src/panorama.js';
import { district } from '../src/town.js';
import { canvasLens } from '../src/canvas-port.js';
import { eastCamera } from '../src/direction.js';
import { run, wait, crane, bark } from './port-route.js';

function along(g, path) {
  for (const [x, z] of path) run(g, x, z);
}
const reversed = (r) => [...r].reverse();
function reload(g) {
  const data = {};
  const store = () => ({ setItem: (k, v) => (data[k] = v), getItem: (k) => data[k] });
  checkpoints(store, null).update(g);
  return checkpoints(store, null).restore();
}
test('Both branches, stair and cul-de-sac are reversible before launch and after credits', () => {
  const g = shoreVisit();
  for (const post of [false, true]) {
    if (post) {
      g.enter('walk');
      g.port.east = true;
      g.port.finished.fill(true);
    }
    along(g, terrace.slice(1, 6));
    along(g, nook);
    assert.ok(Math.hypot(g.dog.x - boots.x, g.dog.z - boots.z) < 2);
    const awards = [...g.port.finished];
    if (!post) {
      g.bark();
      wait(g, 0.1);
      assert.ok(bootSwing(g, 0) > 0.2);
      assert.equal(bootSwing(g, 1), 0);
      wait(g, 0.14);
      assert.ok(bootSwing(g, 1) < -0.1);
    }
    assert.deepEqual(g.port.finished, awards);
    along(g, reversed(nook));
    along(g, terrace.slice(6, 9));
    along(g, stairs);
    wait(g, 0.53);
    assert.equal(duck(g) > 0.94, !post);
    along(g, reversed(stairs));
    along(g, terrace.slice(9));
    assert.doesNotMatch(portHint(g), /сад|эллинг/);
    along(g, reversed(slipway));
    along(g, slipway);
    along(g, reversed(terrace));
  }
});
test('Old piers are water, frame and bollards are solid, both edges of the slip remain reachable', () => {
  for (const [x, z] of [
    [17, 18.48],
    [24, 19.55],
    [27, 19.55],
    [4.83, 22.26],
  ])
    assert.equal(passable(x, z), false, [x, z].join());
  for (const z of [-1, 0, 1]) {
    const { x, z: v } = shipPoint(2.94, z);
    assert.equal(shoreClear(x, v), false);
  }
  const g = shoreVisit();
  along(g, slipway.slice(1, 7));
  for (let i = 0; i < 60; i++) portMove(g, 0.953, 0.303, 1 / 60);
  assert.ok(g.dog.x < 15.73);
  run(g, ...slipway[6]);
  along(g, slipway.slice(7));
});
test('Land normals and paw corrections stay finite along every segment. The two axes agree with the mesh', () => {
  for (const road of roads)
    for (let i = 1; i < road.length; i++) {
      const [x, z] = road[i - 1],
        [u, v] = road[i];
      for (let j = 0; j <= 30; j++) {
        const d = { x: x + ((u - x) * j) / 30, z: z + ((v - z) * j) / 30, yaw: Math.atan2(u - x, v - z) };
        const h = footing(d),
          [nx, ny, nz] = h.normal;
        assert.ok(ny > 0.63 && Math.abs(Math.hypot(...h.normal) - 1) < 1e-6);
        assert.ok(Math.abs((deck(d.x + 0.003, d.z) - deck(d.x - 0.003, d.z)) / 0.006 + nx / ny) < 0.04);
        assert.ok(Math.abs((deck(d.x, d.z + 0.003) - deck(d.x, d.z - 0.003)) / 0.006 + nz / ny) < 0.04);
        for (const a of [-0.21, 0.21])
          for (const b of [-0.16, 0.16]) assert.ok(Math.abs(pawCorrection(d, h, a, b)) < 0.11);
      }
    }
});
test('Island approach, wrong side, reload before the crate, at corner and during launch', () => {
  let g = shoreVisit();
  along(g, slipway.slice(1));
  along(g, causeway);
  along(g, reversed(causeway));
  g = reload(g);
  assert.equal(g.port.yard.stage, 'cargo');
  assert.ok(g.dog.z > 25);
  const before = g.tick.bind(g);
  let corner, during;
  g.tick = (...args) => {
    before(...args);
    if (!corner && g.port.yard.stage === 'corner') corner = reload(g);
    if (!during && launchAge(g) > 0.72) during = reload(g);
  };
  crane(g, true);
  assert.equal(corner.port.yard.stage, 'corner');
  crane(corner);
  assert.equal(during.port.finished.filter(Boolean).length, 3);
  assert.equal(launchAge(during), 40);
  assert.ok(launchPose(during).travel > 6.8);
  wait(g, 6);
  assert.ok(launchPose(reload(g)).travel > 6.8);
  for (const h of [g, during]) {
    along(h, reversed(slipway));
    along(h, terrace);
    along(h, causeway);
    bark(h);
    assert.deepEqual(h.port.finished, [true, true, true, false]);
  }
});
test('Flag releases the stop exactly once, contact precedes the wave even if Buksir leaves', () => {
  const g = shoreVisit();
  finish(g, 2);
  const start = g.time,
    events = [];
  for (let i = 0; i < 360; i++) {
    if (i === 46) finish(g, 2);
    g.tick(0.1, 0.73);
    const q = launchPose(g);
    if (g.time - start <= contact) assert.equal(q.wave, 0);
    if (g.time - start > contact + 0.05 && g.time - start < contact + 1) assert.ok(q.wave > 0);
    events.push(...g.events.map((e) => e.type));
    g.events = [];
  }
  assert.equal(g.port.launchAt, start);
  for (const name of ['launch', 'chock']) assert.equal(events.filter((e) => e === name).length, 1);
  assert.ok(launchPose(g).travel > 6.87);
});
test('No non-finite lenses on the descent, including a stop, U-turn and the narrowest portrait', () => {
  const g = shoreVisit(),
    tick = g.tick.bind(g);
  g.tick = (...input) => {
    tick(...input);
    for (const a of [844 / 390, 390 / 844, 360 / 812]) {
      const lens = eastCamera(g, a);
      for (const key of ['h', 'pitch', 'x', 'z', 'yaw', 'y']) assert.ok(Number.isFinite(lens[key]));
      assert.ok(Math.abs(g.dog.x - lens.x) < lens.h * a * 0.48);
    }
  };
  along(g, terrace.slice(1));
  wait(g, 0.41);
  along(g, reversed(slipway));
});

test('The corner below the fish stall has no vertical step, even at the edge of usable ground', () => {
  for (let ix = 110; ix <= 210; ix++)
    for (let iz = 55; iz <= 90; iz++) {
      const x = ix / 10,
        z = iz / 10;
      if (!passable(x, z)) continue;
      for (const [u, v] of [
        [x + 0.1, z],
        [x, z + 0.1],
      ])
        if (passable(u, v)) assert.ok(Math.abs(deck(u, v) - deck(x, z)) < 0.122, [x, z, u, v].join());
    }
});
test('Wayfinding follows the exit of the drying yard, the terrace and both flights of stairs', () => {
  const g = shoreVisit();
  along(g, terrace.slice(1, 6));
  along(g, nook);
  for (const [x, z] of shorePath(g.dog, 1, 4)) run(g, x, z);
  assert.ok(g.dog.z > 25);
  along(g, reversed(terrace).slice(0, 4));
  run(g, ...stairs[1]);
  for (const [x, z] of shorePath(g.dog, 4, 1)) run(g, x, z);
  assert.ok(g.dog.z < 3);
});
test('Version 0.11 checkpoint after turning and a lit save without a launch timestamp both remain playable', () => {
  const old = {
    version: 2,
    phase: 'port',
    last: 1,
    sail: 'returned',
    onYard: true,
    lights: [true, true, false, false],
    yard: 'corner',
  };
  const read = () => checkpoints(() => ({ getItem: () => JSON.stringify(old) }), null).restore();
  const g = read();
  assert.equal(g.folk.letter, 5);
  crane(g);
  old.lights[2] = true;
  old.yard = 'lit';
  old.last = 2;
  const h = read();
  assert.equal(h.port.yard.stage, 'lit');
  assert.equal(launchAge(h), 40);
  wait(h, 4);
  assert.ok(h.events.every((e) => e.type !== 'launch'));
});

test('Canvas keeps Buksir and the stern in the shot through water contact on narrow phones', () => {
  const g = shoreVisit();
  along(g, terrace.slice(2));
  crane(g);
  assert.ok(launchAge(g) < contact);
  while (launchAge(g) < 3.13) {
    for (const aspect of [844 / 390, 390 / 844, 360 / 812]) {
      const cam = canvasLens(g, aspect);
      const screen = (x) => 0.5 + (x - cam.x) / (cam.h * aspect);
      const stern = shipPoint(launchPose(g).travel + 6.7);
      assert.ok(screen(g.dog.x) > 0.11 && screen(stern.x) < 0.99);
      const feet = 0.5 + ((g.dog.z - cam.z) * Math.sin(0.592) + cam.y * Math.cos(0.592)) / cam.h;
      assert.ok(feet > 0.1 && feet < 0.85);
    }
    g.tick(0, 0);
  }
});

test('Place titles follow the shore even west of the old boat shed', () => {
  const g = shoreVisit();
  assert.equal(district(g), 'Рыбацкая слобода');
  along(g, terrace.slice(2, 6));
  along(g, nook);
  assert.equal(district(g), 'Двор плотника');
  along(g, reversed(nook));
  along(g, terrace.slice(6));
  assert.equal(district(g), 'Старая верфь');
  along(g, causeway.slice(1, 6));
  run(g, 28.5, 21);
  assert.equal(district(g), 'Протока');
});

test('Follow the tar slip to its bend and back, even on the narrowest portrait', () => {
  const g = shoreVisit();
  along(g, slipway.slice(2));
  const lane = spits.find((s) => s.name === 'Смоляной спуск').path;
  const tick = g.tick.bind(g);
  let samples = 0;
  g.tick = (...args) => {
    tick(...args);
    const { x, z } = g.dog;
    for (const aspect of [844 / 390, 390 / 844, 360 / 812]) {
      const cam = eastCamera(g, aspect);
      const q = projection(cam, x, deck(x, z) + 0.36, z);
      assert.ok(
        Math.abs(q.x) < 0.42 * cam.h * aspect && Math.abs(q.y) < 0.42 * cam.h,
        [x, z, aspect, q.x, q.y].join(','),
      );
    }
    samples++;
  };
  along(g, lane);
  along(g, reversed(lane));
  assert.ok(samples > 300);
});

test('Portrait views at the gate and launch hold both the white band and Buksir', () => {
  const g = shoreVisit();
  function visible() {
    for (const aspect of [390 / 844, 360 / 812]) {
      const cam = eastCamera(g, aspect);
      const q = launchPose(g);
      const band = shipPoint(q.travel + 1.4);
      for (const [pos, y] of [
        [g.dog, deck(g.dog.x, g.dog.z) + 0.35],
        [band, q.y + 1.55],
      ]) {
        const p = projection(cam, pos.x, y, pos.z);
        assert.ok(Math.abs(p.x) < 0.41 * cam.h * aspect && Math.abs(p.y) < 0.4 * cam.h);
      }
    }
  }
  along(g, terrace.slice(2, 8));
  wait(g, 0.55);
  visible();
  along(g, terrace.slice(8));
  crane(g);
  while (launchAge(g) < 3.13) {
    visible();
    g.tick(0, 0);
  }
  along(g, reversed(terrace).slice(1, 5));
  wait(g, 0.55);
  visible();
});
