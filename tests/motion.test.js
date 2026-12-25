import { test } from 'node:test';
import assert from 'node:assert/strict';
import { Harbour, DT } from '../src/game.js';
import { legPose, bootPose, landing, styles, beat, bridgeFollow, duskAmount, tau } from '../src/motion.js';

const near = (a, b) => assert.ok(Math.abs(a - b) < 1e-6, `${a} vs ${b}`);

test('The dog plants a diagonal pair without sliding and lifts the opposite paws', () => {
  const front = legPose(true, 1, 0.11 * tau, 1, 0, 0.03);
  const back = legPose(false, -1, 0.11 * tau, 1, 0, 0.03);
  const other = legPose(false, 1, 0.11 * tau, 1, 0, 0.03);
  near(front.ankleY, 0.09);
  near(back.ankleY, 0.09);
  assert.ok(other.ankleY > 0.23);
  assert.ok(front.kneeZ < front.ankleZ * 0.5);
  assert.ok(back.kneeZ > back.ankleZ * 0.5);
  const later = legPose(true, 1, 0.11 * tau + 15 * DT, 1, 0, 0.024);
  assert.ok(Math.abs((front.ankleZ - later.ankleZ) * 1.038 - 4.75 * DT) < 0.006);
  const listening = legPose(true, 1, 0, 0, 1, 0);
  assert.ok(listening.ankleY > 0.34);
});

test('All four boots tuck up on a jump. Normal steps keep two soles grounded', () => {
  for (const id of Object.keys(styles)) {
    const h = { id, mode: 'cross', gait: 0.913, height: 0, jump: false };
    for (let i = 0; i < 80; i++) {
      const poses = [0, 1, 2, 3].map((k) => bootPose(h, k));
      assert.ok(poses.filter((p) => p.up === 0).length >= 2);
      near(poses[0].up, poses[3].up);
      near(poses[0].reach, -poses[2].reach);
      h.gait += 13 * DT;
    }
    h.mode = 'step';
    h.jump = true;
    h.height = 1.18;
    for (let i = 0; i < 4; i++) assert.ok(bootPose(h, i).up > 0.12);
    h.mode = 'idle';
    assert.equal(bootPose(h, 1).up, 0);
    h.landed = 0.074;
    assert.ok(landing(h) > 0.5);
    h.landed = 0.65;
    assert.equal(landing(h), 0);
  }
});

test('Footfalls follow each walking cadence, with no phantom steps while airborne', () => {
  const counts = {};
  for (const id of Object.keys(styles)) {
    const g = new Harbour('quay');
    g.phase = 'herd';
    const h = g.houses[0];
    Object.assign(h, { id, mode: 'cross', z: -3.9 });
    for (let i = 0; i < 120; i++) g.tick();
    const steps = g.events.filter((e) => e.type === 'foot');
    counts[id] = steps.length;
    assert.equal(steps.length, Math.floor(beat(h) / Math.PI));
    assert.ok(steps.every((e) => e.id === id));
    g.events.length = 0;
    Object.assign(h, { mode: 'step', jump: true, age: 0, ox: h.x, oz: h.z, tx: 0, tz: 0 });
    for (let i = 0; i < 25; i++) g.tick();
    assert.equal(g.events.length, 0);
  }
  assert.ok(counts.kiosk > counts.bakery && counts.bakery > counts.bath);
});

test('The bridge camera stays on the quay while input is needed, then follows the last crosser', () => {
  const g = new Harbour('quay');
  Object.assign(g.houses[0], { mode: 'cross', age: 2.41 });
  assert.equal(bridgeFollow(g), 0);
  Object.assign(g.houses[1], { mode: 'cross', age: 1.25 });
  near(bridgeFollow(g), 0.5);
  Object.assign(g.houses[0], { mode: 'safe', age: 0 });
  near(bridgeFollow(g), 0.5);
  g.enter('signal');
  near(bridgeFollow(g), 1);
  g.enter('arrival');
  near(bridgeFollow(g), 0);
  g.age = 1.35;
  near(bridgeFollow(g), 0);
  const dusk = duskAmount(g);
  g.enter('bath');
  near(dusk, duskAmount(g));
});

test('Any last bark leads across the planks to the group, even from a corner', () => {
  for (const x of [-5.81, 5.81])
    for (const z of [-3.55, 4.25]) {
      const g = new Harbour('quay');
      g.enter('bath');
      Object.assign(g.dog, { x, z });
      g.houses.forEach((h) => (h.mode = 'safe'));
      g.houses.push({ ...g.houses[1], id: 'bath', mode: 'cross', age: 0, x: 0, z: -3.9 });
      for (let i = 0; i < 270; i++) {
        const prev = { ...g.dog };
        g.tick(1, -1);
        const d = g.dog;
        assert.ok(Math.hypot(d.x - prev.x, d.z - prev.z) < 0.16);
        if (d.z < -4.25) assert.ok(Math.abs(d.x) < 0.998);
      }
      assert.equal(g.phase, 'lookout');
      near(g.dog.x, 0);
      near(g.dog.z, -8.97);
      assert.ok(g.dog.speed < 0.01);
    }
});
