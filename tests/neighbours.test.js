import test from 'node:test';
import assert from 'node:assert/strict';
import { Harbour, DT } from '../src/game.js';
import { checkpoints } from '../src/checkpoint.js';
import { streetLens, eastCamera, direct } from '../src/direction.js';
import { STATION, walkable } from '../src/town.js';
import { highWater } from '../src/story.js';
import { flood } from '../src/weather.js';
import { floats, buoy, ready, letterPose, catPose, seaWeather, stops, ledge } from '../src/neighbours.js';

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
test('Only a bark near the current buoy on the crest advances the boat', () => {
  const g = town();
  callMaya(g);
  run(g, floats[0]);
  g.bark();
  assert.equal(g.folk.letter, 1);
  wait(g, 1.5);
  for (let i = 0; i < 180 && ready(g); i++) g.tick();
  g.bark();
  assert.equal(g.folk.letter, 1);
  assert.match(g.message, /Подожди/);
  run(g, floats[2]);
  wait(g, 2);
  g.bark();
  assert.equal(g.folk.letter, 1);
  assert.match(g.message, /Ближе/);
  assert.equal(g.port.finished.some(Boolean), false);
});
test('Maya’s letter reaches the captain and rings once without supplying a ferry signal', () => {
  const g = town();
  callMaya(g);
  for (const [i, x] of floats.entries()) {
    run(g, x);
    for (let j = 0; j < 260 && !g.message.includes('Сейчас'); j++) g.tick();
    assert.match(g.message, /Сейчас/);
    assert.ok(letterPose(g).x < buoy(i).x);
    assert.ok(letterPose(g).z < buoy(i).z);
    g.bark();
    assert.equal(g.folk.letter, 2 + i);
  }
  wait(g, 1.53);
  assert.match(g.message, /Папа получил/);
  assert.equal(letterPose(g).held, 1);
  assert.ok(g.folk.delivered > 0);
  wait(g, 5);
  assert.equal(g.events.filter((e) => e.type === 'bell').length, 1);
  assert.equal(g.port.finished.some(Boolean), false);
  run(g, 17);
  run(g, 17, -14.45);
  assert.equal(g.phase, 'port');
});
test('Reload at the pier and at each bridge keeps both errands and all signal flags', () => {
  const storage = session(),
    saves = checkpoints(storage);
  const g = town();
  callMaya(g);
  saves.update(g);
  const restore = () => checkpoints(storage).restore();
  const pier = restore();
  assert.equal(pier.dog.x, floats[0]);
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
test('Wide herding lens and follow camera keep both the dog and the active buoy in frame', () => {
  const g = town();
  callMaya(g);
  run(g, floats[1]);
  g.folk.letter = 2;
  wait(g, 1.5);
  for (const aspect of [9 / 21, 9 / 16, 1, 16 / 9, 21 / 9]) {
    const shot = eastCamera(g, aspect);
    for (const p of [letterPose(g), buoy(1), g.dog])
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
