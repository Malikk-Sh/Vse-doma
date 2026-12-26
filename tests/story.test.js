import { test } from 'node:test';
import assert from 'node:assert/strict';
import { Harbour, DT } from '../src/game.js';
import { STATION } from '../src/town.js';
import { doorPose, acting, startDay, knocks, WAKE, highWater } from '../src/story.js';
import { project } from '../src/storyboard.js';
import { direct, cameraMask, answer } from '../src/direction.js';

function run(g, t, x = 0, z = 0) {
  for (let i = 0; i < Math.round(t / DT); i++) g.tick(x, z);
}
const events = (g, kind) => g.events.filter((e) => e.type === kind);
function returning() {
  const g = new Harbour('station');
  g.houses.push({ ...g.houses[1], id: 'bath' });
  g.houses.forEach((h, i) => Object.assign(h, { mode: 'safe', x: [-2.95, -0.7, 1.48][i], z: -10.65 }));
  g.enter('homeward');
  g.water = 1;
  return g;
}
function sill() {
  const g = returning();
  g.bark();
  run(g, 3.54);
  return g;
}

test('Two mop taps precede the horn. Skipping and watching leave the same playable start', () => {
  const g = new Harbour(),
    skip = new Harbour();
  assert.equal(acting(g).nap, 1);
  g.bark();
  run(g, 1.24, 1, 1);
  assert.equal(events(g, 'knock').length, 1);
  assert.equal(answer(g).length, 1);
  assert.ok(acting(g).flinch > 0);
  run(g, 1.143);
  assert.equal(events(g, 'knock').length, 2);
  assert.equal(acting(g).nap, 1);
  assert.equal(events(g, 'horn').length, 0);
  run(g, WAKE - 2.32);
  assert.deepEqual(
    g.events.map((e) => e.type),
    ['knock', 'knock', 'horn'],
  );
  startDay(skip);
  assert.equal(g.phase, skip.phase);
  assert.equal(g.phase, 'call');
  assert.deepEqual(g.dog, skip.dog);
  assert.match(g.message, /пекарю/);
  assert.equal(skip.events.length, 0);
  assert.equal(cameraMask(g), 0);
});
test('Every crossing raises the water. Waiting on the quay or the doorstep cannot drown the player', () => {
  const g = new Harbour('quay');
  g.enter('herd');
  run(g, 90);
  assert.equal(g.water, 0);
  g.houses[0].mode = 'safe';
  run(g, 3);
  assert.equal(g.water, 0.29);
  run(g, 80);
  assert.equal(g.water, 0.29);
  const door = sill();
  run(door, 130);
  assert.equal(door.water, 1);
  assert.equal(door.phase, 'threshold');
  assert.deepEqual(doorPose(door), { open: 1, lit: 0, lift: 0, beat: 0 });
  assert.equal(highWater(door), 1);
});
test('Buksir stays on the bridge going back, then the player takes over on the quay', () => {
  const g = returning();
  g.enter('lookout');
  g.trail = { time: 3.31, x: 0, z: 2.55 };
  Object.assign(g.dog, { x: 0, z: -8.97 });
  for (let i = 0; i < 430; i++) {
    const prev = { ...g.dog };
    g.bark();
    g.tick(-1, -1);
    assert.ok(Math.hypot(g.dog.x - prev.x, g.dog.z - prev.z) < 0.15);
    assert.equal(g.dog.x, 0);
  }
  assert.equal(events(g, 'knock').length, 2);
  assert.equal(events(g, 'bark').length, 0);
  run(g, 0.41);
  assert.equal(g.phase, 'homeward');
  assert.match(g.message, /станции/);
  assert.equal(g.trail, null);
  run(g, 5.6, -1);
  g.bark();
  assert.equal(g.phase, 'reply');
});
test('Station answers a nearby bark, outside the album. The last step requires fresh player input', () => {
  const g = returning();
  g.dog.x += 4;
  g.bark();
  assert.equal(g.phase, 'homeward');
  run(g, 0.76, -1);
  g.bark();
  assert.equal(g.phase, 'reply');
  run(g, 1.06, 0, -1);
  assert.equal(doorPose(g).open, 0);
  assert.ok(doorPose(g).beat > 0);
  run(g, 12, 0, -1);
  assert.equal(g.phase, 'threshold');
  assert.equal(g.card, null);
  assert.equal(g.dog.z, 2.35);
  assert.equal(events(g, 'knock').length, 2);
  assert.equal(events(g, 'hinge').length, 1);
  for (let i = 0; i < 18; i++) {
    g.bark();
    run(g, 0.21);
  }
  assert.equal(g.phase, 'threshold');
  run(g, 0.6, 0, -1);
  assert.ok(g.dog.z > 0 && g.dog.z < 1);
  run(g, 6);
  assert.equal(g.phase, 'threshold');
  run(g, 0.85, 0, 1);
  assert.ok(g.dog.z > 2);
  run(g, 1.6, 0, -1);
  assert.equal(g.phase, 'board');
});
test('Siding blocks movement beside the door. A paw inside the door can still back out', () => {
  for (const s of [-1, 1]) {
    const g = sill();
    run(g, 1, s);
    run(g, 3, 0, -1);
    assert.equal(g.dog.z, 0.34);
    assert.ok(Math.abs(g.dog.x - STATION) > 1.5);
    run(g, 0.64, -s);
    run(g, 0.3, 0, -1);
    assert.ok(g.dog.z < 0);
    run(g, 2, s, 0);
    assert.ok(Math.abs(g.dog.x - STATION) < 0.51);
    run(g, 1, 0, 1);
    assert.ok(g.dog.z > 1.3);
    assert.equal(g.phase, 'threshold');
  }
});
test('Boarding lights the lamp, closes the door, then lifts the step. One ending per run', () => {
  const g = sill();
  run(g, 1.42, 0, -1);
  assert.equal(g.phase, 'board');
  run(g, 0.49);
  assert.equal(doorPose(g).lit, 1);
  assert.equal(doorPose(g).open, 1);
  run(g, 1.61);
  assert.equal(doorPose(g).open, 0);
  assert.equal(doorPose(g).lift, 0);
  run(g, 0.61);
  assert.ok(doorPose(g).lift > 0.5);
  run(g, 9);
  assert.equal(g.phase, 'win');
  assert.equal(events(g, 'stride').length, 7);
  assert.equal(events(g, 'latch').length, 1);
  assert.equal(events(g, 'creak').length, 1);
  assert.equal(events(g, 'knock').length, 4);
  const count = g.events.length;
  run(g, 12, 1, 1);
  g.bark();
  assert.equal(g.events.length, count);
  assert.equal(g.phase, 'win');
  g.stroll();
  assert.equal(g.phase, 'walk');
  assert.ok(g.houses.every((h) => h.mode === 'safe'));
});
test('Matching porch framings, common knock rhythm and a visible wipe in portrait and landscape', () => {
  const g = sill(),
    opening = new Harbour();
  opening.age = 3.1;
  for (const aspect of [360 / 800, 390 / 844, 1, 16 / 9, 844 / 390, 2.4]) {
    const base = { x: 0, y: 0, z: 0, pitch: 0.6, yaw: 0, h: 8 };
    g.dog.x = STATION;
    const intro = direct(opening, aspect, { ...base });
    const door = direct(g, aspect, { ...base });
    assert.deepEqual(intro, door);
    assert.ok(door.h * aspect >= 4.36 - 1e-5);
    for (const offset of [-1.61, 0, 1.61]) {
      g.dog.x = STATION + offset;
      const frame = direct(g, aspect, { ...base });
      for (const z of [0.34, 3.13]) {
        const feet = project(frame, g.dog.x, 0, z);
        assert.ok(Math.abs(feet.x) + 0.44 < (frame.h * aspect) / 2);
        assert.ok(feet.y + 0.24 < frame.h / 2);
      }
    }
  }
  for (const pair of Object.values(knocks)) assert.ok(Math.abs(pair[1] - pair[0] - 0.43) < 1e-6);
  g.enter('win');
  g.age = 2;
  assert.ok(acting(g).paw > 0.85);
  g.age = 3.05;
  assert.ok(acting(g).paw < -0.8);
});

test('First the ear, then the head. The incoming wave stays off the planks and clear of all boots', async () => {
  const { listening, clearMat } = await import('../src/story.js');
  const { echoFront } = await import('../src/direction.js');
  const [first, second] = knocks.lookout;
  const ear = listening(first + 0.13);
  assert.equal(ear.alertEar, 1);
  assert.equal(ear.glance, 0);
  assert.ok(listening(second).glance < -0.81);
  assert.ok(listening(second + 0.54).yaw < 0);
  for (let t = 0; t < 0.76; t += DT) {
    const arc = echoFront(t);
    assert.ok(arc.x + arc.radius < -1);
    assert.ok(arc.z - arc.radius * Math.sin(arc.angle) > -9);
    assert.ok(arc.radius < echoFront(t + DT).radius);
  }
  assert.equal(clearMat({ phase: 'reply', age: 2.5 }), 0);
  assert.equal(clearMat({ phase: 'reply', age: 3.26 }), 1);
  assert.equal(clearMat(sill()), 1);
});

test('Moving away from a just-lit signal blends back into the same gameplay camera', async () => {
  const { eastCamera } = await import('../src/direction.js');
  const { nodes } = await import('../src/port.js');
  const g = new Harbour('quay');
  g.enter('port');
  for (const aspect of [360 / 800, 390 / 844, 844 / 390, 16 / 9]) {
    for (const node of nodes.filter((n) => n.job != null)) {
      Object.assign(g.dog, { x: node.x, z: node.z });
      Object.assign(g.port, { selected: node.job, stamp: g.time - 1, departure: 0.99999 });
      const near = eastCamera(g, aspect);
      g.port.departure = 1;
      const far = eastCamera(g, aspect);
      for (const k of Object.keys(near)) assert.ok(Math.abs(near[k] - far[k]) < 0.001);
    }
  }
});
