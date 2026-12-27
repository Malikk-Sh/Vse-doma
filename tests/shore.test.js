import test from 'node:test';
import assert from 'node:assert/strict';
import { Harbour, DT } from '../src/game.js';
import { upper, lower, MARKET, crouch, coastClear, cut, spits } from '../src/shore.js';
import { eastern } from '../src/shore.js';
import { deck, footing } from '../src/terrain.js';
import { INSPECT, passable, portMove } from '../src/port.js';
import { eastCamera } from '../src/direction.js';
import { cord } from '../src/passage.js';
import { seabird } from '../src/flock.js';
import { wait, run } from './port-route.js';
import { bakerPose } from '../src/market.js';
function start() {
  const g = new Harbour('quay');
  g.enter('port');
  Object.assign(g.dog, { x: MARKET, z: 2.55 });
  return g;
}
test('Both walks are reversible on foot, with or without the sail, including a pause on each branch', () => {
  for (const route of [lower, upper])
    for (const carrying of [false, true]) {
      const g = start();
      g.folk.letter = carrying ? 2 : 0;
      const t = g.time;
      for (const [x, z] of route) run(g, x, z);
      assert.ok(g.time - t < (route === upper ? 12 : 9));
      assert.ok(g.time - t > (route === upper ? 9 : 7));
      wait(g, 0.51);
      for (const [x, z] of [...route].reverse()) run(g, x, z);
      if (carrying) assert.equal(g.folk.letter, 2);
      assert.equal(g.port.finished.some(Boolean), false);
    }
});
test('Garden shortcut and both ends of all outlying landings are reachable', () => {
  const g = start();
  for (const [x, z] of upper.slice(0, 9)) run(g, x, z);
  for (const [x, z] of cut) run(g, x, z);
  run(g, 17, 2.55);
  for (const q of spits) {
    const b = start();
    b.enter(q.west ? 'walk' : q.name === 'Горячий ключ' ? 'rescue' : 'port');
    b.dog.x = q.path[0][0];
    b.dog.z = q.path[0][1];
    for (const [x, z] of q.path) run(b, x, z);
    for (const [x, z] of [...q.path].reverse()) run(b, x, z);
  }
});
test('A stop, turn and retreat under the same span never intersect a post or straighten early', () => {
  const x = MARKET + cord.x;
  assert.ok(passable(x, 2.83));
  for (const z of cord.ends) {
    assert.ok(!passable(x, z));
    assert.ok(!coastClear(x + 0.19, z + 0.16));
  }
  const g = start();
  run(g, x, 2.55);
  wait(g, 0.8);
  assert.equal(crouch(g.dog.x, g.dog.z), 1);
  for (let i = 0; i < 5; i++) g.tick(-0.54, -0.74);
  assert.equal(crouch(g.dog.x, g.dog.z), 1);
  for (let i = 0; i < 20; i++) g.tick(1, 0.27);
  assert.ok(crouch(g.dog.x, g.dog.z) < 0.5);
  // A deliberately large frame still cannot tunnel across an opening.
  Object.assign(g.dog, { x: x - 0.85, z: 0.78 });
  portMove(g, 1, 0, 0.65);
  assert.ok(g.dog.x < x);
});
test('A round trip across the market seam has no gap, offset or duplicate key action', () => {
  const g = start();
  g.enter('walk');
  g.dog.x = 5.1;
  for (const dir of [1, -1]) {
    for (let j = 0; j < 90; j++) {
      const pos = () => g.dog.x - (eastern(g) ? MARKET : 0),
        x = pos();
      g.tick(dir, 0);
      assert.ok(Math.abs(pos() - x - DT * 4.75 * dir) < 1e-6);
    }
  }
  assert.equal(g.port.east, false);
});
test('Normal and contacts on both axes at every quarter metre of the climb', () => {
  let tilted = 0;
  for (let x = -11; x <= 10; x += 0.25)
    for (let z = -10; z < 1; z += 0.25) {
      if (!coastClear(x, z)) continue;
      const f = footing({ x, z, yaw: 1.04 });
      assert.ok(Math.abs(Math.hypot(...f.normal) - 1) < 1e-7);
      if (Math.abs(f.roll) > 0.035 && Math.abs(f.pitch) > 0.035) tilted++;
      assert.ok(Math.abs(deck(x, z) - deck(x + 0.01, z)) < 0.012);
    }
  assert.ok(tilted > 20);
});
test('Exactly one continuous camera arc, including 4.26 s, end of the outward leg and return, at both frame rates', () => {
  for (const hz of [30, 60])
    for (const aspect of [844 / 390, 390 / 844, 920 / 425]) {
      const g = start();
      g.phase = 'signal';
      const pose = (a) => {
        g.age = a;
        const c = eastCamera(g, aspect);
        const distance = Math.max(9, c.h * 1.33 + 5.73);
        return [
          c.x,
          c.y,
          c.z,
          c.pitch,
          c.yaw,
          c.h,
          c.x + Math.sin(c.yaw) * Math.cos(c.pitch) * distance,
          c.y + Math.sin(c.pitch) * distance,
          c.z + Math.cos(c.yaw) * Math.cos(c.pitch) * distance,
        ];
      };
      let prev = pose(0);
      for (let j = 1; j <= INSPECT * hz; j++) {
        const v = pose(j / hz);
        assert.deepEqual(v, pose(j / hz));
        assert.ok(Math.abs(v[0] - prev[0]) < 69 / hz);
        assert.ok(Math.abs(v[5] - prev[5]) < 215 / hz);
        prev = v;
      }
      for (const a of [4.26, 4.87, INSPECT]) {
        const l = pose(a - 1e-5),
          c = pose(a),
          r = pose(a + 1e-5);
        for (let i = 0; i < c.length; i++) assert.ok(Math.abs(r[i] - c[i] - (c[i] - l[i])) < 1e-6);
      }
      g.phase = 'port';
      g.age = 0;
      assert.equal(eastCamera(g, aspect).x, prev[0]);
    }
});
test('Changing the projection cannot move a bird. All seven flight loops close smoothly', () => {
  const g = start();
  for (let i = 0; i < 7; i++) {
    const period = [17, 15, 16, 13, 16, 13, 19][i];
    for (let t = 0; t <= 20; t += 0.341) {
      const a = seabird(t, i);
      eastCamera(g, 0.462);
      eastCamera(g, 2.17);
      const b = seabird(t + period, i);
      for (const key of ['x', 'y', 'z']) assert.ok(Math.abs(a[key] - b[key]) < 1e-7);
      assert.deepEqual(a, seabird(t, i));
    }
  }
});
test('A late bark catches the thief by the barrel, the same hat slides over the eyes and is straightened', () => {
  const g = new Harbour('quay');
  wait(g, 2.25);
  const b = bakerPose(g);
  assert.ok(b.gullY > b.hatY - 0.27);
  g.dog.x = b.x + 1.6;
  g.dog.z = b.z;
  assert.ok(g.canCallBaker);
  g.bark();
  wait(g, 0.26);
  assert.ok(bakerPose(g).grab > 0.95);
  g.bark();
  wait(g, 0.25);
  assert.ok(bakerPose(g).grab < 0.01);
  wait(g, 1.09);
  assert.equal(g.phase, 'herd');
  assert.equal(g.events.filter((e) => e.type === 'latch').length, 1);
});
import { fishStall } from '../src/reactions.js';
import { checkpoints } from '../src/checkpoint.js';
test('The seller can save the fish with or without a bark, and does not repeat the chase on return', () => {
  for (const bark of [true, false]) {
    const g = start();
    run(g, 13.7, 2.55);
    const cover = g.folk.coverAt;
    assert.ok(cover != null);
    if (bark) g.bark();
    wait(g, 0.3);
    assert.equal(fishStall(g).cover === 1, bark);
    wait(g, 20);
    assert.equal(fishStall(g).cover, 1);
    assert.equal(fishStall(g).visitor, undefined);
    run(g, 9.86, 2.55);
    run(g, 15, 2.55);
    assert.equal(g.folk.coverAt, cover);
    const memory = new Map(),
      storage = () => ({ setItem: (k, v) => memory.set(k, v), getItem: (k) => memory.get(k) });
    checkpoints(storage, null).update(g);
    assert.equal(fishStall(checkpoints(storage, null).restore()).cover, 1);
  }
});
test('Backing out of the slip does not turn the muzzle away from the cloth', () => {
  const g = start();
  run(g, 7.24, 2.55);
  run(g, 7.24, 0.38);
  g.bark();
  const z = g.dog.z;
  for (let j = 0; j < 20; j++) g.tick();
  assert.ok(g.dog.z > z);
  assert.ok(Math.cos(g.dog.yaw) < -0.99);
  assert.ok(!('yaw' in g));
});

import { JOIN } from '../src/shore.js';
import { streetLens } from '../src/direction.js';
test('The lens matches on the walk back through both entrances, even when stopping under the rope', () => {
  for (const z of [-1.55, 2.55])
    for (const aspect of [844 / 390, 390 / 844, 920 / 425]) {
      const g = start();
      g.enter('walk');
      g.port.east = false;
      g.dog.x = JOIN - MARKET - 1e-5;
      g.dog.z = z;
      const left = streetLens(g, aspect, 0, 0, 0, 0);
      g.port.east = true;
      g.dog.x = JOIN + 1e-5;
      const right = eastCamera(g, aspect);
      right.x -= MARKET;
      for (const k of ['x', 'y', 'z', 'yaw', 'pitch', 'h'])
        assert.ok(Math.abs(left[k] - right[k]) < 0.001, k);
    }
});
