import { cloth } from '../src/shore.js';
import test from 'node:test';
import assert from 'node:assert/strict';
import { Harbour, DT } from '../src/game.js';
import { checkpoints } from '../src/checkpoint.js';
import { streetLens, eastCamera, direct } from '../src/direction.js';
import { STATION, walkable } from '../src/town.js';
import { highWater } from '../src/story.js';
import { flood } from '../src/weather.js';
import { sailPose, toyPose, catPose, seaWeather, stops, ledge } from '../src/neighbours.js';

function wait(g, seconds) {
  for (let i = 0; i < Math.round(seconds / DT); i++) g.tick();
}
function run(g, x, z = 2.55) {
  for (let i = 0; i < 1200; i++) {
    const dx = x - g.dog.x,
      dz = z - g.dog.z,
      dist = Math.hypot(dx, dz);
    if (dist < 0.042) return;
    g.tick(dx / dist, dz / dist);
  }
  assert.fail('Unexpected obstruction at ' + g.dog.x + ',' + g.dog.z);
}
function town(phase = 'port') {
  const g = new Harbour('quay');
  for (const h of g.houses) Object.assign(h, { mode: 'safe', z: -10.65 });
  g.enter(phase);
  if (phase === 'homeward') g.port.finished.fill(true);
  Object.assign(g.dog, { x: 0, z: 2.55 });
  g.water = highWater(g);
  return g;
}
function session() {
  const values = new Map();
  return () => ({
    getItem: (k) => values.get(k),
    setItem: (k, v) => values.set(k, v),
    removeItem: (k) => values.delete(k),
  });
}
function callMaya(g) {
  run(g, 22);
  assert.match(g.message, /Мая/);
  g.bark();
  assert.equal(g.folk.letter, 1);
}
function tug(g) {
  run(g, cloth.x);
  run(g, cloth.x, cloth.z + 0.28);
  g.bark();
  assert.equal(g.folk.letter, 2);
}
test('A single bark at the striped corner works at any tide, another bark does not duplicate it', () => {
  for (const time of [0, 0.5, 1.3, 1.9, 2.77]) {
    const g = town();
    callMaya(g);
    wait(g, time);
    g.bark();
    assert.equal(g.folk.letter, 1);
    tug(g);
    wait(g, 0.41);
    g.bark();
    assert.equal(g.folk.letter, 2);
    assert.ok(sailPose(g).bark > 0.99);
    wait(g, 0.42);
    assert.ok(sailPose(g).bark < 0.01);
    assert.equal(g.events.filter((e) => e.type === 'rope').length, 1);
    assert.equal(g.port.finished.some(Boolean), false);
  }
});
test('Maya launches one tethered boat, no extra ferry signal, even if the sail was found first', () => {
  for (const first of [false, true]) {
    const g = town();
    if (!first) callMaya(g);
    tug(g);
    wait(g, 1);
    run(g, cloth.x);
    run(g, 22);
    wait(g, 2.5);
    assert.match(g.message, /Мая/);
    assert.equal(g.folk.letter, 5);
    assert.equal(toyPose(g).launch, 1);
    assert.ok(g.folk.delivered > 0);
    assert.ok(Math.abs(sailPose(g).x - toyPose(g).x) < 0.1);
    wait(g, 5);
    run(g, 17);
    run(g, 22);
    g.bark();
    assert.equal(g.events.filter((e) => e.type === 'bell').length, 1);
    assert.equal(g.port.finished.some(Boolean), false);
    run(g, 17);
    run(g, 17, -14.45);
    assert.equal(g.phase, 'port');
  }
});
test('Old letter checkpoints resume on land, the new carried state survives reload and is playable', () => {
  const storage = session();
  for (let i = 0; i <= 5; i++) {
    storage().setItem(
      'vse-doma/port-1',
      JSON.stringify({ phase: 'port', letter: i, onPier: true, lights: [true, false, true, false] }),
    );
    const g = checkpoints(storage).restore();
    assert.equal(g.folk.letter, i === 5 ? 5 : +!!i);
    assert.equal(g.dog.x, 17);
    assert.deepEqual(g.port.finished, [true, false, true, false]);
  }
  const g = town();
  tug(g);
  checkpoints(storage).update(g);
  const copy = checkpoints(storage).restore();
  assert.equal(copy.folk.letter, 2);
  run(copy, 22);
  assert.equal(copy.folk.letter, 5);
});
test('The ferry takes priority. An unreturned sail stays on dry land for the walk', () => {
  const g = town();
  tug(g);
  wait(g, 0.5);
  run(g, cloth.x);
  run(g, 18);
  run(g, 18, 3.37);
  run(g, 38, 3.37);
  run(g, 42.4);
  assert.equal(g.folk.letter, 2);
  g.port.finished.fill(true);
  g.bark();
  assert.equal(g.phase, 'sail');
  assert.equal(g.folk.letter, 1);
  assert.ok(g.folk.dropped);
  g.enter('win');
  g.stroll();
  run(g, -27);
  run(g, 0); // walk the old town, then cross the local datum once
  for (let k = 0; k < 100; k++) g.tick(1, 0);
  assert.ok(g.port.east);
  run(g, 17);
  run(g, 39.34, 3.37);
  g.bark();
  assert.equal(g.folk.letter, 2);
  wait(g, 0.45);
  run(g, 22);
  assert.equal(g.folk.letter, 5);
});
test('Reload at the pier and at each bridge keeps both errands and all signal flags', () => {
  const storage = session(),
    saves = checkpoints(storage);
  const g = town();
  callMaya(g);
  saves.update(g);
  const restore = () => checkpoints(storage).restore();
  const pier = restore();
  assert.equal(pier.dog.x, 17);
  assert.equal(pier.folk.letter, 1);
  const back = town('homeward');
  back.folk.letter = 5;
  run(back, 5.1, 0.82);
  back.bark();
  for (const n of [1, 2, 3, 4]) {
    back.folk.cat = n;
    saves.update(back);
    const copy = restore();
    assert.equal(copy.folk.cat, n);
    assert.equal(copy.folk.letter, 5);
    assert.ok(walkable(copy.dog.x, copy.dog.z, true));
    assert.ok(walkable(copy.folk.kit.x, copy.folk.kit.z, true));
    assert.deepEqual(copy.port.finished, [true, true, true, true]);
  }
  back.enter('win');
  saves.update(back);
  assert.equal(restore(), null);
});
test('The kitten waits at both edges of the flood, jumps, then enters the station', () => {
  const g = town('homeward');
  run(g, ledge.x, 0.75);
  assert.match(g.message, /рыжего/);
  g.bark();
  run(g, ledge.x);
  run(g, -7);
  wait(g, 1);
  g.bark();
  assert.equal(g.folk.cat, 1);
  assert.ok(Math.abs(g.folk.kit.x - stops[0]) < 0.05);
  for (const [i, x] of [-9.55, -23.17].entries()) {
    run(g, x);
    wait(g, 0.5);
    assert.match(g.message, /боится/);
    assert.ok(Math.abs(g.folk.kit.x - stops[i]) < 0.05);
    g.bark();
    assert.equal(g.folk.cat, i + 2);
    let max = 0;
    for (let j = 0; j < 43; j++) {
      g.tick();
      const k = catPose(g);
      max = Math.max(k.y, max);
      assert.ok(walkable(k.x, k.z, true));
    }
    assert.ok(max > 0.4);
  }
  run(g, STATION);
  wait(g, 0.3);
  assert.equal(g.folk.cat, 4);
  g.bark();
  assert.equal(g.phase, 'reply');
  wait(g, 2.1);
  const before = catPose(g);
  wait(g, 0.94);
  assert.ok(before.z > 0 && catPose(g).z < 0);
});
test('The last call counts even when Buksir reaches the door first', () => {
  const g = town('homeward');
  g.folk.cat = 2;
  Object.assign(g.folk.kit, { x: stops[1], z: 2.41 });
  run(g, -22.84);
  g.bark();
  run(g, -25.23);
  g.bark();
  wait(g, 0.1);
  assert.equal(g.phase, 'reply');
  assert.equal(g.folk.cat, 4);
});
test('A missed kitten does not lock the door or block the post-game walk', () => {
  const g = town('homeward');
  run(g, 5.1, 0.81);
  g.bark();
  run(g, 5.1);
  run(g, STATION);
  assert.match(g.message, /позвать станцию/);
  g.bark();
  assert.equal(g.phase, 'reply');
  g.enter('win');
  g.stroll();
  assert.equal(g.folk.cat, 0);
});
test('Storm progression follows signal milestones and the station can wait indefinitely', () => {
  const g = town();
  wait(g, 52);
  assert.equal(seaWeather(g), 0);
  assert.equal(flood(g), 0);
  for (let i = 0; i < 4; i++) {
    const w = seaWeather(g);
    g.port.finished[i] = true;
    wait(g, 4);
    assert.ok(seaWeather(g) > w);
  }
  g.enter('lookout');
  assert.equal(flood(g), 0);
  wait(g, 3.98);
  assert.equal(flood(g), 1);
  g.enter('homeward');
  wait(g, 61);
  assert.equal(g.phase, 'homeward');
  assert.equal(seaWeather(g), 1);
  g.enter('voyage');
  wait(g, 5);
  assert.equal(seaWeather(g), 0);
  wait(g, 2);
  assert.equal(flood(g), 0);
});
test('The handoff keeps the active cloth, boat and dog in frame', () => {
  const g = town();
  callMaya(g);
  tug(g);
  wait(g, 0.5);
  run(g, cloth.x);
  run(g, 22);
  wait(g, 1.5);
  for (const aspect of [9 / 21, 9 / 16, 1, 16 / 9, 21 / 9]) {
    const shot = eastCamera(g, aspect);
    for (const p of [sailPose(g), toyPose(g), g.dog])
      assert.ok(Math.abs(shot.x - p.x) < (shot.h * aspect) / 2 - 0.4);
    const street = town('call');
    const narrow = streetLens(street, aspect, 0, 0, 0, 0);
    street.enter('herd');
    const wide = streetLens(street, aspect, 0, 0, 0, 0);
    assert.ok(wide.h >= narrow.h);
  }
});

test('The bridge and the last shot leave room for the kitten on tall phones', () => {
  const g = town('homeward');
  g.folk.cat = 2;
  Object.assign(g.dog, { x: -23.18, z: 2.55 });
  Object.assign(g.folk.kit, { x: stops[1], z: 2.41 });
  const lens = streetLens(g, 390 / 844, -26, 1, 0, 0);
  for (const x of [g.dog.x, g.folk.kit.x]) assert.ok(Math.abs(lens.x - x) < (lens.h * 390) / 844 / 2 - 0.57);
  g.enter('win');
  for (const aspect of [9 / 21, 390 / 844, 1, 1.25, 1.5, 16 / 9]) {
    const shot = direct(g, aspect, {});
    assert.ok(shot.x - (shot.h * aspect) / 2 < STATION - 2.85);
    assert.ok(shot.x + (shot.h * aspect) / 2 > STATION + 2.03);
  }
});
