import assert from 'node:assert/strict';
import { DT } from '../src/game.js';
import { Z, patterns, requiredRounds } from '../src/port.js';

export function wait(g, seconds) {
  for (let i = 0; i < Math.round(seconds / DT); i++) g.tick();
}
export function run(g, x, z) {
  const dog = g.dog;
  for (let i = 0; i < 1700; i++) {
    const dx = x - dog.x,
      dz = z - dog.z;
    const dist = Math.hypot(dx, dz);
    if (dist < 0.042) return;
    g.tick(dx / dist, dz / dist);
  }
  assert.fail('Blocked on the way to ' + [x, z] + ', dog at ' + [dog.x, dog.z] + ' during ' + g.phase);
}
export function bark(g, n = 1, delay = 0.46) {
  for (let i = 0; i < n; i++) {
    g.bark();
    wait(g, delay);
  }
}
export function mill(g) {
  run(g, 14, -13.1);
  bark(g);
  assert.equal(g.port.live, 3);
  run(g, 20, -15.75);
  bark(g, 2);
  assert.equal(g.port.finished[0], true);
  run(g, 17, Z - 17);
}
export function bells(g) {
  for (const row of patterns.slice(g.port.round, requiredRounds)) {
    wait(g, 6);
    for (const i of row) {
      run(g, [34.1, 38, 41.9][i], -15.31);
      bark(g);
    }
  }
  assert.equal(g.port.finished[1], true);
  run(g, 38, Z - 17);
}
export function stage(g, target) {
  for (let i = 0; i < 6 / DT && g.port.yard.stage !== target; i++) g.tick();
  assert.equal(g.port.yard.stage, target);
}
export function crane(g, mistake = false) {
  if (g.port.yard.stage === 'cargo') {
    run(g, 12.45, 19.55);
    run(g, 12.45, 17.46);
    bark(g);
    run(g, 17, 18.3);
  }
  if (g.port.yard.stage !== 'corner') {
    run(g, 17, 16.15);
    stage(g, 'ready');
    run(g, 20.52, 16.15);
    bark(g, 1, 1.15);
    assert.equal(g.port.yard.stage, 'corner');
    run(g, 22.36, 16.15);
    run(g, 22.36, 19.55);
  }
  if (mistake) {
    run(g, 20.52, 19.55);
    bark(g);
    assert.equal(g.port.yard.stage, 'corner');
    assert.match(g.message, /справа/);
  }
  assert.equal(g.port.finished[2], false);
  run(g, 22.36, 19.55);
  run(g, 22.36, 21.98);
  bark(g, 1, 1.45);
  stage(g, 'lit');
  assert.equal(g.port.finished[2], true);
  run(g, 22.36, 19.55);
  run(g, 17, 19.55);
}
export function birds(g) {
  run(g, 34.8, 17.4);
  bark(g);
  run(g, 36.8, 22.29);
  bark(g);
  run(g, 40.5, 22.62);
  bark(g);
  assert.equal(g.port.finished[3], false);
  run(g, 41.44, 18.45);
  assert.equal(g.port.finished[3], true);
  run(g, 38, 19.55);
}
export function cape(g) {
  run(g, 61, Z);
  run(g, 61, 4.92);
  run(g, 65.56, 4.92);
  run(g, 65.56, Z);
  bark(g, 1, 1.1);
  run(g, 60.7, Z + 2.35);
  bark(g, 1, 1.6);
  assert.equal(g.phase, 'sailhome');
}

// A continuous round trip from the mill. See the empty seat first,
// cross the central stop in both directions and come back on foot.
export function lastRide(g) {
  const t = g.port.tram;
  function ride(dir, dest, skip = false) {
    run(g, t.x, -25.8);
    run(g, t.x + dir * 1.52, -25.8);
    wait(g, 0.42);
    bark(g, skip ? 2 : 1);
    wait(g, skip ? 5.3 : 3.26);
    assert.equal(t.stop, dest);
    run(g, t.x, -25.8);
  }
  run(g, 27.5, -14.45);
  run(g, 27.5, -23.73);
  wait(g, 0.6);
  ride(-1, 0);
  run(g, 12.5, -31.12);
  wait(g, 1.52);
  run(g, 12.5, -25.8);
  ride(1, 2, true);
  run(g, 42.5, -32.58);
  wait(g, 0.81);
  bark(g);
  wait(g, 2.52);
  assert.equal(t.story, 'aboard');
  ride(-1, 1);
  ride(-1, 0);
  run(g, 12.5, -30.83);
  bark(g);
  wait(g, 3.54);
  assert.equal(t.story, 'tea');
  bark(g);
  wait(g, 4.14);
  assert.equal(t.story, 'safe');
  ride(1, 1);
  run(g, 27.5, -14.45);
}
