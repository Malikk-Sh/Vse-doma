import test from 'node:test';
import assert from 'node:assert/strict';
import { Harbour, DT } from '../src/game.js';
import { locked, highWater } from '../src/story.js';
import { Z, route, ferry, cart, passable, nodes, cargoPose, sector } from '../src/port.js';
import { eastCamera } from '../src/direction.js';

const wait = (g, seconds) => {
  for (let i = 0; i < Math.round(seconds / DT); i++) g.tick();
};
function until(g, phase, max = 15) {
  for (let i = 0; i < max / DT && g.phase !== phase; i++) g.tick();
  assert.equal(g.phase, phase);
}
function run(g, x, z) {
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
function bark(g, n = 1, delay = 0.46) {
  for (let i = 0; i < n; i++) {
    g.bark();
    wait(g, delay);
  }
}
function begin() {
  const g = new Harbour();
  until(g, 'call');
  run(g, -3.25, Z);
  bark(g);
  until(g, 'herd');
  bark(g);
  wait(g, 1.25);
  run(g, 1.5, Z);
  bark(g);
  until(g, 'signal');
  return g;
}
function port() {
  const g = begin();
  until(g, 'port');
  run(g, 17, Z);
  return g;
}
function mill(g) {
  run(g, 14, -15.75);
  bark(g, 2);
  assert.equal(g.port.live, 1);
  run(g, 14, -13.1);
  bark(g, 3);
  run(g, 20, -13.1);
  bark(g, 2);
  run(g, 20, -15.75);
  bark(g, 2);
  assert.equal(g.port.finished[0], true);
  run(g, 17, Z - 17);
}
function bells(g) {
  for (const row of [
    [0, 2],
    [1, 0, 2],
    [2, 0, 1, 0],
  ]) {
    wait(g, 6);
    for (const i of row) {
      run(g, [34.1, 38, 41.9][i], -15.31);
      bark(g);
    }
  }
  assert.equal(g.port.finished[1], true);
  run(g, 38, Z - 17);
}
function crane(g) {
  run(g, 17, 16.16);
  for (const side of [-1, 1]) {
    const x = 17 + side * 3;
    run(g, x, 16.16);
    bark(g);
    run(g, x, 18.05);
    bark(g);
    run(g, x + side * 1.49, 18.05);
    run(g, x + side * 1.49, 21.55);
    bark(g);
    run(g, x + side * 1.49, 18.05);
    run(g, 17, 18.05);
    run(g, 17, 16.16);
  }
  assert.equal(g.port.finished[2], true);
  run(g, 17, 19.55);
}
function birds(g) {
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

test('Two crossings open the eastern story, the whistle and the flight are indivisible', () => {
  const g = begin();
  const pos = { ...g.dog };
  for (let i = 0; i < 393; i++) {
    g.bark();
    g.tick(1, -1);
    assert.ok(locked(g));
    assert.equal(g.dog.x, pos.x);
    assert.equal(g.dog.z, pos.z);
    for (const aspect of [0.46, 2.38]) {
      const shot = eastCamera(g, aspect);
      assert.ok(Object.values(shot).every(Number.isFinite));
      assert.ok(shot.h > 0);
    }
  }
  assert.equal(g.houses.length, 2);
  assert.equal(g.events.filter((e) => e.type === 'horn').length, 2);
  until(g, 'port');
  assert.deepEqual(route(g), [0, 1, 2]);
  assert.equal(highWater(g), 0.58);
});
test('No shortcuts across water or onto the ferry before all four tasks', () => {
  const g = port();
  assert.equal(passable(9, Z + 2), false);
  assert.equal(passable(30, Z - 17), true);
  assert.equal(passable(52, Z), false);
  run(g, 42.4, Z);
  bark(g);
  assert.equal(g.phase, 'port');
  for (let i = 0; i < 120; i++) g.tick(1, 0);
  assert.ok(g.dog.x <= 44.13);
  assert.equal(g.port.finished.some(Boolean), false);
});
test('The bell puzzle replays a missed pattern, keeps completed rounds and ignores barks while demonstrating', () => {
  const g = port();
  run(g, 38, Z);
  run(g, 38, Z - 17);
  assert.equal(g.port.listening, true);
  bark(g, 1, 0.1);
  wait(g, 2.1);
  run(g, 38, -15.31);
  bark(g);
  assert.equal(g.port.listening, true);
  assert.equal(g.port.correct, 0);
  wait(g, 3);
  run(g, 34.1, -15.31);
  bark(g);
  run(g, 41.9, -15.31);
  bark(g);
  assert.equal(g.port.round, 1);
  run(g, 38, Z - 17);
  run(g, 38, Z);
  run(g, 38, Z - 17);
  assert.equal(g.port.round, 1);
  assert.equal(g.port.listening, true);
});
test('The cargo cannot leave its grid. The crane takes both crates after placement', () => {
  const g = port();
  run(g, 17, Z + 17);
  run(g, 14, Z + 17);
  bark(g);
  assert.equal(g.port.crates[0].z, 17.55);
  assert.match(g.message, /другой/);
  run(g, 17, Z + 17);
  crane(g);
  wait(g, 4);
  assert.ok(cargoPose(g, 1).y > cargoPose(g, 0).y + 1.4);
  assert.equal(cargoPose(g, 0).line, false);
  assert.equal(g.port.finished.filter(Boolean).length, 1);
});
test('The chicks follow the player in calling order, then settle next to the nest', () => {
  const g = port();
  run(g, 38, Z);
  run(g, 38, Z + 17);
  birds(g);
  wait(g, 2);
  assert.deepEqual(
    g.port.chicks.map((c) => c.follow),
    [1, 2, 3],
  );
  for (const c of g.port.chicks) assert.ok(Math.hypot(c.x - 42, c.z - 16.95) < 2.06);
  assert.deepEqual(route(g), [5, 4]);
});
for (const reverse of [false, true])
  test(
    'Playable from the sleeping dog to the last knock, ' +
      (reverse ? 'south' : 'north') +
      ' first, including the free walk',
    () => {
      const g = port();
      const start = g.time;
      const tasks = [null, null, mill, bells, crane, birds];
      for (const index of reverse ? [4, 5, 6, 3, 2, 1, 6] : [2, 3, 6, 5, 4, 1, 6]) {
        const n = nodes[index];
        run(g, n.x, n.z);
        const before = highWater(g);
        if (tasks[index]) {
          tasks[index](g);
          assert.ok(highWater(g) > before);
        }
      }
      assert.deepEqual(g.port.finished, [true, true, true, true]);
      assert.deepEqual(route(g), [6]);
      run(g, 42.4, Z);
      bark(g);
      assert.equal(g.phase, 'sail');
      assert.ok(locked(g));
      wait(g, 3.8);
      assert.ok(ferry(g).x > 46.43 && ferry(g).x < 54.04);
      until(g, 'rescue');
      const initial = cart(g).x;
      run(g, 61, Z);
      bark(g);
      assert.equal(cart(g).x, initial);
      assert.match(g.message, /справа/);
      run(g, 61, 4.92);
      run(g, 65.56, 4.92);
      run(g, 65.56, Z);
      for (let i = 0; i < 4; i++) {
        run(g, 65.56 - i * 2.2, Z);
        bark(g, 1, 0.79);
      }
      assert.equal(g.phase, 'sailhome');
      assert.ok(locked(g));
      assert.equal(g.houses.length, 2);
      wait(g, 5);
      assert.equal(ferry(g).x, 0);
      until(g, 'bath');
      assert.ok(g.time - start > 90);
      assert.equal(g.houses.length, 3);
      run(g, 0, Z);
      bark(g, 2, 0.19);
      until(g, 'lookout');
      until(g, 'homeward');
      run(g, -27, Z);
      bark(g);
      until(g, 'threshold');
      wait(g, 0.46);
      for (let i = 0; i < 90; i++) g.tick(0, -1);
      until(g, 'win');
      assert.ok(g.houses.every((h) => h.mode === 'safe'));
      g.stroll();
      run(g, -27, Z);
      run(g, 61, Z);
      assert.equal(sector(g.dog), 7);
      run(g, -27, Z);
      assert.equal(g.phase, 'walk');
      assert.equal(g.houses.length, 3);
    },
  );

test('Reload in the same tab resumes from a completed island and preserves the photo pose', async () => {
  const { checkpoints } = await import('../src/checkpoint.js');
  const data = new Map(),
    storage = () => ({
      setItem: (k, v) => data.set(k, v),
      getItem: (k) => data.get(k),
      removeItem: (k) => data.delete(k),
    });
  const g = port();
  g.photo = { x: 0.41, z: 2.55, time: 3.57, direction: 1, bark: true, gait: 2, seagull: false };
  const saves = checkpoints(storage);
  assert.equal(saves.available, false);
  run(g, 17, Z + 17);
  crane(g);
  saves.update(g);
  const again = checkpoints(storage).restore();
  assert.equal(again.phase, 'port');
  assert.equal(sector(again.dog), 4);
  assert.deepEqual(again.photo, g.photo);
  assert.equal(again.port.finished[2], true);
  assert.equal(again.port.craneStart, 0);
  run(again, 17, Z);
  run(again, 17, Z - 17);
  mill(again);
  run(again, 38, Z - 17);
  bells(again);
  run(again, 38, Z);
  run(again, 38, Z + 17);
  birds(again);
  run(again, 38, Z);
  run(again, 42.4, Z);
  bark(again);
  until(again, 'rescue');
  saves.update(again);
  const cape = checkpoints(storage).restore();
  assert.equal(cape.phase, 'rescue');
  assert.ok(cape.port.finished.every(Boolean));
  again.bringBath();
  until(again, 'bath');
  saves.update(again);
  const square = checkpoints(storage).restore();
  assert.equal(square.houses.length, 3);
  assert.equal(square.phase, 'bath');
  run(square, 0, Z);
  bark(square, 2, 0.19);
  until(square, 'homeward', 19);
  saves.update(square);
  const final = checkpoints(storage).restore();
  run(final, -27, Z);
  bark(final);
  until(final, 'threshold');
  wait(final, 0.5);
  for (let i = 0; i < 80; i++) final.tick(0, -1);
  until(final, 'win');
  saves.update(final);
  assert.equal(checkpoints(storage).restore(), null);
});
test('Storage refusal or stale data does not prevent a new game', async () => {
  const { checkpoints } = await import('../src/checkpoint.js');
  const g = port();
  for (const storage of [
    () => {
      throw Error('disabled');
    },
    () => ({ getItem: () => '{' }),
    () => ({ getItem: () => '{"phase":"rescue","lights":[]}' }),
  ]) {
    const saves = checkpoints(storage);
    assert.equal(saves.restore(), null);
    saves.update(g);
    saves.clear();
  }
});
