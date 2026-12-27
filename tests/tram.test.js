import test from 'node:test';
import assert from 'node:assert/strict';
import { Harbour, DT } from '../src/game.js';
import { deck, slope, HEIGHT, RISE } from '../src/terrain.js';
import { checkpoints, tramVisit } from '../src/checkpoint.js';
import { houseFoot, tramPose, stops, track, tramMark, tramTarget, onLine } from '../src/tram.js';
import { eastCamera } from '../src/direction.js';
import { run, wait, bark, lastRide } from './port-route.js';

function car(stop = 1, story = 'waiting') {
  const g = new Harbour('quay');
  g.enter('port');
  g.age = 2;
  Object.assign(g.port.tram, { stop, story, x: stops[stop] });
  Object.assign(g.dog, { x: stops[stop], z: track });
  return g;
}
function save(g) {
  const storage = new Map();
  const store = () => ({ getItem: (k) => storage.get(k), setItem: (k, v) => storage.set(k, v) });
  const disk = checkpoints(store);
  disk.update(g);
  return checkpoints(store).restore();
}
function pad(g, dir) {
  run(g, g.port.tram.x + dir * 1.52, track);
  bark(g);
}
const events = (g, tag) => g.events.filter((e) => e.type === tag);

test('A complete ride returns on foot with the same four tasks and chart pin', () => {
  const g = car();
  g.port.waypoint = 2;
  g.port.finished[0] = true;
  Object.assign(g.dog, { x: 17, z: -14.45 });
  lastRide(g);
  assert.equal(g.port.waypoint, 2);
  assert.equal(onLine(g.dog), false);
  assert.deepEqual(g.port.finished, [true, false, false, false]);
  assert.equal(events(g, 'through').length, 1);
  assert.equal(events(g, 'punch').length, 1);
  assert.equal(events(g, 'foot').filter((e) => e.id === 'kitchen').length, 4);
  assert.equal(events(g, 'knock').length, 2);
  assert.deepEqual(tramMark(g), { at: null, story: 'safe', seen: true });
});

test('The junction has level tangents and agrees with foot contacts throughout the new rise', () => {
  assert.equal(deck(stops[1], -16.2), RISE);
  assert.equal(deck(stops[1], -23.6), HEIGHT);
  for (const z of [-16.2, -23.6]) assert.equal(Math.abs(slope(stops[1], z)), 0);
  for (let z = -23.59; z < -16.21; z += 0.02) {
    const derivative = (deck(27.5, z + 0.0001) - deck(27.5, z - 0.0001)) / 0.0002;
    assert.ok(Math.abs(derivative - slope(27.5, z)) < 1e-6);
  }
  assert.equal(deck(38, -19.42), RISE);
});

test('A centre bark and a bark outside the carriage cannot move it', () => {
  const g = car();
  bark(g);
  run(g, 27.5, -23.5);
  run(g, 28.96, -23.5);
  bark(g);
  assert.equal(g.port.tram.dest, null);
  assert.equal(events(g, 'dispatch').length, 0);
  assert.equal(g.port.survey, null);
});

test('Both termini stop before the buffer and support a vertical drag from the pedal to the street', () => {
  for (const dir of [-1, 1]) {
    const g = car();
    pad(g, dir);
    for (let j = 0; j < 90; j++) {
      g.tick(0, -1);
      assert.ok(Math.abs(g.dog.z - track) <= 0.63);
      assert.ok(Math.abs(g.dog.x - g.port.tram.x - dir * 1.52) < 0.05);
    }
    wait(g, 2);
    assert.equal(g.port.tram.stop, 1 + dir);
    assert.equal(tramTarget(g), undefined);
    for (let j = 0; j < 53; j++) g.tick(0, -1);
    assert.ok(g.dog.z < -28);
    for (let j = 0; j < 100; j++) g.tick(0, 1);
    assert.ok(Math.abs(g.dog.z - track) <= 0.63);
  }
});

test('A single departure brakes at the centre, a second call on the same pedal goes straight through', () => {
  for (const stop of [0, 2])
    for (const skip of [false, true]) {
      const g = car(stop);
      pad(g, 1 - stop);
      if (skip) bark(g);
      let v = g.port.tram.speed;
      for (let i = 0; i < 355; i++) {
        g.tick();
        assert.ok(g.port.tram.speed <= 6.6);
        assert.ok(g.port.tram.speed - v <= 7.6 * DT + 1e-7);
        v = g.port.tram.speed;
      }
      assert.equal(g.port.tram.stop, skip ? 2 - stop : 1);
      assert.equal(events(g, 'rail').length, skip ? 12 : 6);
      assert.equal(events(g, 'brake').length, 1);
      assert.equal(g.port.tram.speed, 0);
      assert.ok(g.dog.speed < 0.001);
    }
});

test('An express cannot be triggered after leaving the pedal or during braking', () => {
  const g = car(0);
  pad(g, 1);
  for (let j = 0; j < 19; j++) g.tick(-1, 0);
  bark(g);
  assert.equal(g.port.tram.dest, 1);
  for (let j = 0; j < 19; j++) g.tick(1, 0);
  wait(g, 0.81);
  bark(g);
  assert.equal(events(g, 'through').length, 0);
  wait(g, 1);
  assert.equal(g.port.tram.stop, 1);
});

test('The unoccupied place answers with two knocks. Barking cannot send the house without the driver', () => {
  const g = car(0);
  run(g, 12.5, -30.52);
  bark(g, 4, 0.2);
  assert.equal(events(g, 'knock').length, 2);
  assert.equal(events(g, 'foot').length, 0);
  assert.equal(g.port.tram.watch.shut, null);
  assert.equal(g.port.tram.story, 'waiting');
});

test('Going straight to the depot works, the driver has to board and cross the sill before a departure', () => {
  const g = car(2);
  run(g, 42.5, -32.72);
  bark(g);
  run(g, 42.5, track);
  pad(g, -1);
  assert.equal(g.port.tram.dest, null);
  wait(g, 1);
  bark(g, 2);
  wait(g, 5.3);
  assert.equal(g.port.tram.stop, 0);
  assert.equal(g.port.tram.story, 'aboard');
  run(g, 12.5, track);
  run(g, 12.5, -30.65);
  bark(g);
  wait(g, 1.51);
  assert.equal(g.port.tram.watch.shut, null);
  bark(g);
  wait(g, 0.27);
  bark(g, 1, 0.1);
  assert.equal(g.port.tram.story, 'tea');
  wait(g, 0.84);
  bark(g, 1, 1.29);
  const scene = tramPose(g.port.tram, g.time);
  assert.ok(scene.w.ready && scene.travel > 0.32 && scene.travel < 1);
  assert.equal(scene.driver.z, scene.z + 0.34);
  wait(g, 2);
  bark(g, 3);
  assert.equal(g.port.tram.story, 'safe');
  assert.equal(events(g, 'punch').length, 1);
});

test('A save on a moving car reopens at a platform with the passenger and the previous waypoint', () => {
  const g = car(2, 'aboard');
  g.port.waypoint = 3;
  pad(g, -1);
  bark(g);
  wait(g, 2);
  const resumed = save(g);
  assert.equal(resumed.port.tram.stop, 2);
  assert.equal(resumed.port.tram.dest, null);
  assert.equal(resumed.port.tram.story, 'aboard');
  assert.equal(resumed.port.waypoint, 3);
  assert.equal(resumed.dog.x, stops[2]);
  pad(resumed, -1);
  wait(resumed, 3.8);
  run(resumed, 27.5, track);
  run(resumed, 27.5, -14.45);
  const pier = save(resumed);
  assert.equal(onLine(pier.dog), false);
  assert.equal(pier.port.tram.story, 'aboard');
  assert.equal(pier.port.tram.stop, 1);
});

test('No stranded passenger after reload during a walk or the four steps', () => {
  for (const [story, expected] of [
    ['called', 'waiting'],
    ['homebound', 'aboard'],
    ['moving', 'tea'],
    ['safe', 'safe'],
  ]) {
    const g = save(car(story === 'called' ? 2 : 0, story));
    assert.equal(g.port.tram.story, expected);
    if (story === 'moving') {
      run(g, 12.5, -30.6);
      bark(g);
      wait(g, 2);
      assert.equal(g.port.tram.story, 'safe');
    }
  }
});

test('A bad optional save field does not move the dog away from its old harbour milestone', () => {
  const store = () => ({
    getItem: () =>
      JSON.stringify({
        phase: 'port',
        lights: [true, false, false, false],
        last: 0,
        tram: { story: 'other', at: -4 },
      }),
  });
  const g = checkpoints(store).restore();
  assert.equal(g.dog.x, 17);
  assert.equal(g.port.tram.story, 'waiting');
});

test('A bird can follow the dog across the line and back, without completing the nest', () => {
  const g = car();
  const c = g.port.chicks[0];
  Object.assign(c, { x: 27.5, z: track, follow: 1, found: true });
  pad(g, 1);
  wait(g, 3.88);
  assert.ok(Math.abs(c.x - g.port.tram.x) < 2 && Math.abs(c.z - track) < 1);
  assert.equal(g.port.finished[3], false);
});

test('A free walk can complete the line after the credits', () => {
  const g = car();
  g.enter('win');
  g.stroll();
  Object.assign(g.dog, { x: 17, z: -14.45 });
  lastRide(g);
  assert.equal(g.phase, 'walk');
});

test('Landscape and portrait cameras stay continuous as the driver and the dog travel', () => {
  const g = car();
  const simulate = g.tick.bind(g);
  const previous = new Map();
  g.tick = (...input) => {
    simulate(...input);
    for (const a of [390 / 844, 844 / 390]) {
      const shot = eastCamera(g, a);
      const p = previous.get(a) ?? shot;
      assert.ok(Math.abs(shot.x - g.dog.x) < 0.49 * shot.h * a);
      assert.ok(
        Math.hypot(p.x - shot.x, p.z - shot.z, p.y - shot.y) < 0.31,
        JSON.stringify([g.dog.z, p, shot]),
      );
      assert.ok(Math.abs(p.h - shot.h) < 0.49);
      previous.set(a, shot);
    }
  };
  lastRide(g);
});

test('A direct visit can be reset and resumed without reading or overwriting the full game', () => {
  const ordinary = 'vse-doma/port-1',
    slot = 'vse-doma/last-ride';
  const data = new Map([[ordinary, 'prior save']]);
  const store = () => ({
    getItem: (k) => data.get(k),
    setItem: (k, v) => data.set(k, v),
    removeItem: (k) => data.delete(k),
  });
  const visit = () => checkpoints(store, null, slot);
  assert.equal(visit().available, false);
  const g = tramVisit();
  assert.equal(g.phase, 'port');
  assert.equal(g.dog.z, -14.45);
  assert.match(g.message, /трамваю/);
  run(g, 27.5, track);
  pad(g, 1);
  wait(g, 3.8);
  visit().update(g);
  assert.equal(visit().restore().port.tram.stop, 2);
  visit().clear();
  assert.equal(data.size, 1);
  assert.equal(data.get(ordinary), 'prior save');
});

test('A planted diagonal pair holds its world position, and each audible impact is a landing', () => {
  const g = car(0, 'moving');
  const prev = new Map();
  let impacts = 0;
  for (let j = 0; j < 145; j++) {
    const { phase, travel, z } = tramPose(g.port.tram, g.time);
    for (const side of [-1, 1]) {
      const f = houseFoot(phase, travel, side);
      const flat = f.up < 1e-10;
      if (flat && prev.has(side)) assert.ok(Math.abs(z + f.z - prev.get(side)) < 1e-8);
      if (flat) prev.set(side, z + f.z);
      else prev.delete(side);
    }
    const knocks = events(g, 'foot').length;
    if (knocks !== impacts) {
      assert.equal(knocks, impacts + 1);
      assert.equal(Math.floor(phase), knocks);
      assert.ok(phase - knocks < 0.034);
      impacts = knocks;
    }
    g.tick();
  }
  assert.equal(impacts, 4);
});
