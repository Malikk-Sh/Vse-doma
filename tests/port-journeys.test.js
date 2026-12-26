import test from 'node:test';
import assert from 'node:assert/strict';
import { Harbour, DT } from '../src/game.js';
import {
  cargoPose,
  Z,
  nodes,
  links,
  sector,
  patterns,
  requiredRounds,
  portTarget,
  gangway,
} from '../src/port.js';
import { checkpoints } from '../src/checkpoint.js';
import { yardPose } from '../src/yard.js';
import { wait, run, bark, mill, bells, crane, birds, stage } from './port-route.js';

// Move between the real junctions, including through previously visited
// and unfinished areas. Never teleport the dog between jobs.
function visit(g, index) {
  const queue = [[sector(g.dog)]],
    seen = new Set();
  while (queue.length) {
    const path = queue.shift(),
      i = path.at(-1);
    if (i === index) {
      for (const j of path) run(g, nodes[j].x, nodes[j].z);
      return;
    }
    if (seen.has(i)) continue;
    seen.add(i);
    for (const pair of links) if (pair.includes(i)) queue.push([...path, pair.find((v) => v !== i)]);
  }
  assert.fail('No route from ' + sector(g.dog) + ' to ' + index);
}
function start() {
  const g = new Harbour('quay');
  g.enter('port');
  for (const h of g.houses) h.mode = 'safe';
  return g;
}
function permutations(values) {
  if (!values.length) return [[]];
  return values.flatMap((v) => permutations(values.filter((x) => x !== v)).map((tail) => [v, ...tail]));
}
for (const order of permutations([2, 3, 4, 5])) {
  test('All four signals by foot, order ' + order.join(' → '), () => {
    const g = start();
    for (const [j, i] of order.entries()) {
      visit(g, i);
      [mill, bells, crane, birds][i - 2](g);
      assert.equal(g.port.finished.filter(Boolean).length, j + 1);
      assert.equal(g.port.finished[nodes[i].job], true);
    }
    visit(g, 6);
    assert.equal(g.events.filter((e) => e.type === 'horn').length, 1);
    run(g, 42.4, Z);
    g.bark();
    assert.equal(g.phase, 'sail');
  });
}
function storage(v) {
  let data = v ? JSON.stringify(v) : null;
  return () => ({ getItem: () => data, setItem: (_, s) => (data = s) });
}
test('A 0.6 checkpoint keeps all earned lights, even the old crane, without replay or duplicate horn', () => {
  const g = checkpoints(storage({ phase: 'port', lights: [false, true, true, false], last: 2 })).restore();
  assert.equal(g.port.round, requiredRounds);
  assert.equal(g.port.yard.stage, 'lit');
  assert.equal(yardPose(g).flag, 1);
  assert.equal(cargoPose(g).line, false);
  visit(g, 1);
  visit(g, 4);
  wait(g, 3);
  assert.deepEqual(g.events, []);
});
test('Knocks are a single pair; crane line, door, boots, two steps and signal occur in order, even after reload', () => {
  const g = start();
  visit(g, 4);
  run(g, 12.45, 19.55);
  run(g, 12.45, 17.46);
  const hits = g.events.filter((e) => e.type === 'knock');
  assert.equal(hits.length, 2);
  assert.equal(yardPose(g).lift, 0);
  const snapshots = new Map(),
    store = storage(),
    saves = checkpoints(store);
  const tick = g.tick.bind(g);
  g.tick = (...args) => {
    tick(...args);
    const y = g.port.yard;
    saves.update(g);
    if (!snapshots.has(y.stage)) snapshots.set(y.stage, checkpoints(store).restore());
    if (y.stage !== 'lit') assert.equal(g.port.finished[2], false);
    if (y.stage === 'returning') assert.equal(cargoPose(g).line, true);
    if (y.stage === 'ready') assert.equal(yardPose(g).lift, 1);
  };
  run(g, 12.45, 19.55);
  run(g, 17, 19.55);
  crane(g, true);
  assert.deepEqual(
    [...snapshots.keys()],
    [
      'cargo',
      'lifting',
      'returning',
      'rising',
      'down',
      'ready',
      'forward',
      'corner',
      'climb',
      'raising',
      'lit',
    ],
  );
  assert.equal(g.events.filter((e) => e.type === 'knock').length, 2);
  assert.equal(g.events.filter((e) => e.type === 'latch').length, 1);
  assert.equal(g.events.filter((e) => e.type === 'bell').length, 1);
  for (const [key, resumed] of snapshots) {
    assert.equal(sector(resumed.dog), 4);
    if (key === 'raising' || key === 'lit') stage(resumed, 'lit');
    else crane(resumed);
    assert.equal(yardPose(resumed).flag, 1);
    assert.equal(resumed.events.filter((e) => e.type === 'bell').length, key === 'lit' ? 0 : 1);
  }
});
test('Leaving before the owner reaches the door never grants a free light; both passages remain open', () => {
  const g = start();
  visit(g, 4);
  run(g, 12.45, 19.55);
  run(g, 12.45, 17.46);
  bark(g);
  run(g, 12.45, 19.55);
  visit(g, 5);
  assert.equal(g.port.yard.stage, 'ready');
  visit(g, 1);
  visit(g, 4);
  bark(g, 12);
  assert.equal(g.port.finished[2], false);
  crane(g);
  visit(g, 5);
});
test('A voluntary encore gets a reply once and does not change order, progress or the ferry', () => {
  const g = start();
  visit(g, 3);
  bells(g);
  assert.equal(g.port.round, requiredRounds);
  assert.equal(g.port.listening, false);
  const stamp = g.port.stamp;
  run(g, 34.1, -15.31);
  bark(g);
  assert.equal(g.port.listening, true);
  visit(g, 6);
  assert.equal(g.port.listening, false);
  visit(g, 3);
  assert.equal(g.port.listening, false);
  run(g, 34.1, -15.31);
  bark(g);
  wait(g, 5);
  for (const i of patterns.at(-1)) {
    run(g, [34.1, 38, 41.9][i], -15.31);
    bark(g);
  }
  bark(g, 3);
  assert.equal(g.port.round, patterns.length);
  assert.equal(g.events.filter((e) => e.type === 'horn').length, 1);
  assert.equal(g.port.stamp, stamp);
  assert.deepEqual(g.port.finished, [false, true, false, false]);
  const saves = checkpoints(storage());
  saves.update(g);
  assert.equal(saves.restore().port.round, patterns.length);
});
test('Bathhouse braces when the gangway rocks; another bark from its starboard side cannot launch it', () => {
  const g = start();
  g.enter('rescue');
  Object.assign(g.dog, { x: 65.56, z: Z });
  bark(g, 1, 1);
  assert.ok(Math.abs(gangway(g)) > 0.01);
  run(g, 62.66, Z);
  bark(g);
  assert.equal(g.port.bath.step, 1);
  assert.match(g.message, /снизу/);
  run(g, 62.66, Z + 2.55);
  run(g, 60.7, Z + 2.55);
  bark(g, 1, 1.8);
  assert.equal(g.phase, 'sailhome');
});
test('Port feedback and action agree on both sides of each radius', () => {
  for (const [i, x, z] of [
    [2, 14, -12],
    [3, 34.1, -14.95],
    [4, 14.05, 17.46],
    [5, 33.9, 17.05],
    [6, 42.4, Z],
    [7, 63.6, Z],
  ]) {
    for (const inside of [false, true]) {
      const g = start();
      if (i === 6) g.port.finished.fill(true);
      if (i === 7) g.enter('rescue');
      if (i === 3) g.port.inTower = true;
      Object.assign(g.dog, { x, z });
      const t = portTarget(g);
      const sign = i === 2 || i === 3 || i === 5 || i === 7 ? 1 : -1;
      const delta = sign * (t.reach + (inside ? -0.01 : 0.01));
      if (i === 2 || i === 3 || i === 5) g.dog.z += delta;
      else g.dog.x += delta;
      g.bark();
      assert.equal(g.port.range, inside ? t.reach : 0, 'region ' + i);
      assert.equal(g.events.find((e) => e.type === 'bark').range, g.port.range);
      for (let n = 0; n < 1 / DT; n++) g.tick();
    }
  }
});
