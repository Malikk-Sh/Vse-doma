import test from 'node:test';
import assert from 'node:assert/strict';
import { birdVisit, checkpoints } from '../src/checkpoint.js';
import {
  northPath,
  southPath,
  tip,
  pole,
  flightPose,
  trailProgress,
  lessonTarget,
  islandEdge,
  islandHeight,
  tipClear,
  sleepSpot,
  chickPose,
} from '../src/rookery.js';
import { distance, portTarget, passable, mooring } from '../src/port.js';
import { deck, footing } from '../src/terrain.js';
import { eastCamera } from '../src/direction.js';
import { project } from '../src/storyboard.js';
import { birds, bark, run, wait } from './port-route.js';
import { drawFlight, firstFlight } from './first-flight-route.js';

function rescued() {
  const g = birdVisit();
  birds(g);
  wait(g, 1);
  return g;
}
function save(g) {
  let data;
  const storage = { getItem: () => data, setItem: (_, s) => (data = s), removeItem: () => (data = null) };
  const open = () => checkpoints(() => storage, null);
  open().update(g);
  return (changes = {}) => {
    data = JSON.stringify({ ...JSON.parse(data), ...changes });
    return open().restore();
  };
}
test('An island visit starts on dry boards and leads to three separate calls', () => {
  const g = birdVisit();
  assert.deepEqual(g.port.finished, [true, true, true, false]);
  assert.ok(passable(g.dog.x, g.dog.z));
  assert.equal(lessonTarget(g), undefined);
  run(g, 34.2, 19.5);
  run(g, 34.8, 17.4);
  bark(g);
  assert.deepEqual(
    g.port.chicks.map((c) => c.found),
    [true, false, false],
  );
  run(g, 40.5, 22.62);
  bark(g);
  const again = save(g)();
  assert.deepEqual(
    again.port.chicks.map((c) => c.follow),
    [1, undefined, 2],
  );
  run(again, 36.8, 22.29);
  bark(again);
  run(again, 41.44, 18.45);
  assert.ok(again.port.finished.every(Boolean));
  assert.equal(again.port.flight.won, false);
});
test('Both rims are walkable with a water gap and no discontinuity at the bridges', () => {
  assert.ok(!passable(47, 19.9));
  assert.ok(!passable(pole.x, pole.z));
  assert.equal(deck(31.5, 19.55), 0);
  assert.equal(deck(38, 14.4), 0);
  for (const path of [northPath, southPath]) {
    for (let i = 1; i < path.length; i++) {
      const [x0, z0] = path[i - 1],
        [x1, z1] = path[i];
      for (let n = 0; n <= 100; n++) {
        const x = x0 + ((x1 - x0) * n) / 100,
          z = z0 + ((z1 - z0) * n) / 100;
        assert.ok(passable(x, z));
        assert.ok(islandEdge(x, z) < -1.11);
        assert.equal(deck(x, z), islandHeight(x, z));
        const foot = footing({ x, z, yaw: 1.6 });
        assert.ok(Math.hypot(foot.roll, foot.pitch) < 0.399);
      }
    }
  }
});
for (const [path, name] of [
  [northPath, 'ridge'],
  [southPath, 'lagoon'],
]) {
  test('Personal flight by the ' + name + ' lifts, banks, joins the dog and returns over water', () => {
    const g = rescued();
    drawFlight(g, path);
    const f = g.port.flight;
    assert.equal(lessonTarget(g).lesson, 'release');
    assert.equal(trailProgress(g), 0);
    assert.ok(f.path.length > 25);
    const points = f.path.length;
    wait(g, 11);
    assert.equal(f.path.length, points);
    g.bark();
    let trail = 0,
      passed = false,
      overWater = false;
    for (let i = 0; i < 660 && f.phase !== 'rest'; i++) {
      const b = flightPose(g);
      if (f.phase === 'soaring') {
        if (b.x > 46.5 && b.x < 47.7) {
          assert.ok(name === 'ridge' ? b.z < 18 : b.z > 22);
          passed = true;
        }
        assert.ok(trailProgress(g) >= trail);
        trail = trailProgress(g);
      }
      if (f.phase === 'perch') {
        assert.ok(distance(g.dog, b) > 1);
        assert.ok(f.won && passable(b.x, b.z));
        assert.equal(b.y, deck(b.x, b.z));
      }
      if (f.phase === 'return' && islandEdge(b.x, b.z) > 0.65) overWater = true;
      for (const aspect of [360 / 812, 390 / 844, 844 / 390, 16 / 9]) {
        const shot = eastCamera(g, aspect);
        for (const q of [g.dog, b]) {
          const v = project(shot, q.x, (q.y ?? deck(q.x, q.z)) + 0.39, q.z);
          const cameraIsFollowing =
            f.phase === 'soaring' ? f.age > 0.43 : f.phase === 'return' ? f.age < 1.46 : true;
          if (q === g.dog || cameraIsFollowing)
            assert.ok(Math.abs(v.x) < 0.47 * aspect * shot.h && Math.abs(v.y) < 0.425 * shot.h);
        }
      }
      g.tick();
    }
    assert.ok(passed && overWater);
    assert.equal(f.phase, 'rest');
    assert.ok(f.won);
    assert.deepEqual(
      [...new Set(g.events.filter((e) => e.type === 'fledge').map((e) => e.call))],
      ['invite', 'push', 'wing', 'land', 'mum'],
    );
    assert.ok(distance(chickPose(g, 2, g.time), sleepSpot(2)) < 0.05);
  });
}
test('A turn back to the pier discards the lesson, leaving the ferry available', () => {
  const g = rescued();
  run(g, 41.3, 18.55);
  bark(g);
  run(g, 38, 19.55);
  run(g, 38, 2.55);
  run(g, mooring.x, mooring.z);
  assert.equal(g.port.flight.phase, 'rest');
  assert.deepEqual(g.port.flight.path, []);
  assert.equal(portTarget(g).at, mooring);
  g.bark();
  assert.equal(g.phase, 'sail');
});
test('Walking during flight never locks Buksir or pulls the dog back to the cape', () => {
  const g = rescued();
  drawFlight(g);
  bark(g);
  run(g, 49.14, 22.84);
  run(g, 46.9, 23.36);
  assert.ok(distance(g.dog, tip) > 4);
  wait(g, 10);
  assert.ok(g.port.flight.won);
  assert.ok(distance(g.dog, tip) > 4);
});
test('A repeated flight and a reload preserve the feather', () => {
  const g = rescued();
  firstFlight(g);
  drawFlight(g, southPath);
  const a = save(g)();
  assert.equal(a.port.flight.phase, 'drawing');
  assert.equal(a.port.flight.won, true);
  assert.equal(lessonTarget(a).lesson, 'release');
  a.bark();
  wait(a, 1);
  const b = save(a)();
  assert.equal(b.port.flight.phase, 'drawing');
  assert.ok(b.port.flight.won);
  b.bark();
  wait(b, 6);
  assert.ok(save(b)().port.flight.won);
});
test('Broken or forged drawings cannot place Buksir over water, in the nest or outside the world', () => {
  for (const bad of [
    [47, 19.9],
    [42, 16.95],
    [900, 0],
    [null, 18],
    [pole.x, pole.z],
  ]) {
    const g = rescued();
    const h = sleepSpot(2);
    const a = save(g)({ birdShore: 'point', drawing: [[h.x, h.z], bad] });
    assert.equal(a.port.flight.phase, 'rest');
    assert.ok(passable(a.dog.x, a.dog.z));
  }
  const g = birdVisit();
  assert.equal(save(g)({ feather: true }).port.flight.won, false);
});
test('All valid calls have a dry and unobstructed landing, including the edge of the circle', () => {
  const g = rescued();
  drawFlight(g);
  for (let i = 0; i < 72; i++) {
    const a = (i * Math.PI) / 36;
    for (const r of [0, 0.5, 1, 1.52]) {
      const x = tip.x + r * Math.sin(a),
        z = tip.z + r * Math.cos(a);
      if (!tipClear(x, z)) continue;
      Object.assign(g.dog, { x, z });
      Object.assign(g.port.flight, { goal: null, phase: 'drawing' });
      wait(g, 0.16);
      g.bark();
      const goal = g.port.flight.goal;
      assert.ok(goal && tipClear(goal.x, goal.z));
      assert.ok(distance(g.dog, goal) > 1);
    }
  }
});
test('Long circuits have bounded storage and resume with increasing arc length', () => {
  const g = rescued();
  run(g, 41.3, 18.55);
  bark(g);
  for (let i = 0; i < 9; i++) {
    for (const [x, z] of northPath) run(g, x, z);
    for (const [x, z] of southPath.slice(0, -1).reverse()) run(g, x, z);
    run(g, 41.3, 18.55);
  }
  assert.equal(g.port.flight.phase, 'drawing');
  const path = save(g)().port.flight.path;
  assert.ok(path.length > 8 && path.length <= 96);
  for (let i = 1; i < path.length; i++) assert.ok(path[i].s > path[i - 1].s);
});

test('After the credits a stroll can revisit the colony without restarting the crossing', () => {
  const g = rescued();
  g.enter('win');
  g.stroll();
  Object.assign(g.dog, { x: 5.79, z: 2.55 });
  wait(g, 0.1);
  for (let i = 0; i < 5; i++) g.tick(1, 0);
  assert.equal(g.port.east, true);
  run(g, -8.67, 2.55);
  run(g, -4.92, 3.63);
  run(g, 1.24, 2.57);
  run(g, 38, 2.55);
  run(g, 38, 19.55);
  firstFlight(g, southPath);
  assert.equal(g.phase, 'walk');
  assert.equal(g.port.flight.won, true);
});
