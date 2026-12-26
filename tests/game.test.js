import test from 'node:test';
import assert from 'node:assert/strict';
import { Harbour, DT, RANGE, LINE, WINDUP } from '../src/game.js';

function advance(game, frames, x = 0, z = 0) {
  for (let i = 0; i < frames; i++) game.tick(x, z);
}
function wokeUp() {
  const game = new Harbour('quay');
  game.bark();
  assert.equal(game.phase, 'return');
  advance(game, 125); // Includes the two knocks when barking on the very first tick.
  assert.equal(game.phase, 'herd');
  assert.deepEqual(
    game.houses.map((h) => h.mode),
    ['idle', 'idle'],
  );
  return game;
}
function getToBath() {
  const game = wokeUp();
  game.bark();
  advance(game, 80);
  advance(game, 60, 1);
  game.bark();
  advance(game, 400);
  assert.equal(game.phase, 'signal');
  game.bringBath(); // Isolate the subsequent rope tests from the ferry route.
  advance(game, 85);
  assert.equal(game.phase, 'bath');
  advance(game, 18, -1);
  return game;
}

test('A bark has a limited radius. Calling the baker unlocks both houses', () => {
  const game = new Harbour('quay');
  advance(game, 110, 1);
  game.bark();
  assert.equal(game.phase, 'call');
  assert.ok(game.houses.every((h) => h.mode === 'waiting'));
  advance(game, 110, -1);
  game.bark();
  assert.equal(game.phase, 'return');
  advance(game, 87); // This time the knocks have already sounded.
  assert.equal(game.phase, 'herd');
  assert.deepEqual(
    game.events.filter((e) => e.type === 'land').map((e) => e.x),
    [-1.6],
  );
});
test('Standing directly between the buildings sends both into a recoverable jam', () => {
  const game = wokeUp();
  advance(game, 42, 1);
  assert.ok(game.houses.every((h) => Math.hypot(game.dog.x - h.x, game.dog.z - h.z) < RANGE));
  game.bark();
  advance(game, 65);
  assert.deepEqual(
    game.houses.map((h) => h.mode),
    ['bump', 'bump'],
  );
  assert.equal(game.bumps, 1);
  advance(game, 134);
  assert.deepEqual(
    game.houses.map((h) => [h.mode, h.x, h.z]),
    [
      ['idle', -1.6, 0],
      ['idle', 1.6, 0],
    ],
  );
  advance(game, 21, 1);
  game.bark();
  advance(game, 300);
  assert.deepEqual(
    game.houses.map((h) => h.mode),
    ['idle', 'safe'],
  );
});

test('The bridge queues a late arrival and both houses cross safely', () => {
  const game = wokeUp();
  game.bark();
  advance(game, 60, 1);
  game.bark();
  let queued = false;
  for (let i = 0; i < 480 && game.phase !== 'signal'; i++) {
    game.tick();
    const [a, b] = game.houses;
    if (b.mode === 'queue') queued = true;
    if (a.mode === 'cross' && b.mode === 'cross') assert.ok(b.z - a.z > 2.65);
  }
  assert.ok(queued);
  assert.equal(game.bumps, 0);
  assert.equal(game.phase, 'signal');
  assert.deepEqual(
    game.houses.map((h) => h.mode),
    ['safe', 'safe'],
  );
});
test('A short tap moves a house away from the dog, with no free jump', () => {
  const game = wokeUp();
  const house = game.houses[0];
  game.bark();
  advance(game, Math.ceil(WINDUP / DT) + 1);
  assert.equal(house.mode, 'step');
  assert.equal(house.jump, false);
  assert.ok(house.tx > house.x && house.tz < LINE);
  assert.equal(game.houses[1].mode, 'idle');
});
test('A single bark stops the bathhouse at the rope, a second attempt can still succeed', () => {
  const game = getToBath();
  const bath = game.houses[2];
  game.bark();
  advance(game, 71);
  assert.equal(bath.mode, 'idle');
  assert.ok(bath.z > LINE);
  advance(game, 11, 0, -1);
  game.bark();
  advance(game, 10);
  game.bark();
  advance(game, 310);
  assert.equal(game.phase, 'lookout');
});
test('A double tap inside the windup jumps over the rope. The ending runs only once', () => {
  const game = getToBath();
  game.bark();
  advance(game, 13);
  game.bark();
  advance(game, 30);
  assert.ok(game.houses[2].height > 1);
  advance(game, 300);
  assert.equal(game.phase, 'lookout');
  assert.ok(game.houses.every((h) => h.mode === 'safe'));
  assert.equal(game.events.filter((e) => e.type === 'safe').length, 3);
  const eventCount = game.events.filter((e) => e.type === 'bark').length;
  game.bark();
  advance(game, 90, 1);
  assert.equal(game.events.filter((e) => e.type === 'bark').length, eventCount);
  assert.equal(game.events.filter((e) => e.type === 'safe').length, 3);
});
test('Button bounce and late taps do not queue an unintended jump', () => {
  const game = getToBath();
  game.bark();
  advance(game, 2);
  game.bark();
  advance(game, 25);
  game.bark();
  assert.equal(game.houses[2].jump, false);
  advance(game, 60);
  assert.equal(game.houses[2].mode, 'idle');
});
test('Diagonal input is normalized and the dog stays on the quay', () => {
  const game = new Harbour('quay'),
    { x, z } = game.dog;
  advance(game, 10, 1, 1);
  assert.ok(Math.abs(Math.hypot(game.dog.x - x, game.dog.z - z) - 4.75 * DT * 10) < 1e-8);
  advance(game, 600, 1, 1);
  assert.equal(game.dog.x, 5.81);
  assert.equal(game.dog.z, 4.25);
  advance(game, 600, -1, -1);
  assert.ok(game.dog.x >= -32.12 && game.dog.z >= -3.55);
});

test('After a pause paw prints give a valid starting point for just one house', () => {
  const game = wokeUp();
  assert.equal(game.guide, null);
  advance(game, Math.ceil(4 / DT));
  const marker = game.guide;
  assert.ok(marker);
  assert.equal(game.houses.filter((h) => Math.hypot(marker.x - h.x, marker.z - h.z) <= RANGE).length, 1);
  game.bark();
  assert.equal(game.guide, null);
});

test('Baker sway never moves the call radius or leaves stale instructions', () => {
  const g = new Harbour('quay');
  Object.assign(g.dog, { x: -4.65, z: 2.55 });
  for (let i = 0; i < 165; i++) {
    g.tick();
    assert.match(g.message, /позвать пекаря/);
  }
  g.dog.x = g.baker.x - RANGE - 0.0001;
  g.dog.z = g.baker.z;
  g.bark();
  assert.equal(g.phase, 'call');
  advance(g, 9);
  g.dog.x += 0.0001;
  assert.match(g.message, /позвать пекаря/);
  g.bark();
  assert.equal(g.phase, 'return');
});

test('Even the earliest call lets both knocks, turn, door, lamp and leading toe play in order', async () => {
  const { bakerPose } = await import('../src/market.js');
  const g = new Harbour('quay'),
    cues = [];
  const first = {};
  g.bark();
  for (let i = 0; i < 130; ++i) {
    if (i % 7 === 0 && i < 114) g.bark();
    g.tick(i < 6 ? -1 : 0, 0);
    for (const e of g.events) if (e.type !== 'bark') cues.push([e.type, i]);
    g.events.length = 0;
    const pose = bakerPose(g);
    for (const field of ['knock', 'turn', 'closed', 'lit', 'toe', 'lift', 'ready'])
      if (pose[field] > 0) first[field] ??= i;
    if (!pose.closed) assert.equal(pose.lift, 0);
  }
  assert.ok(g.dog.x < -3.72, 'movement stays live');
  assert.deepEqual(
    cues.map(([type]) => type),
    ['listen', 'knock', 'knock', 'latch', 'foot', 'land'],
  );
  assert.ok(Math.abs((cues[2][1] - cues[1][1]) * DT - 0.43) < DT);
  assert.deepEqual(Object.keys(first), ['knock', 'turn', 'closed', 'lit', 'toe', 'lift', 'ready']);
  assert.equal(first.turn, cues[2][1]);
  assert.equal(first.closed, cues[3][1]);
  assert.equal(g.phase, 'herd');
  assert.ok(g.houses.every((h) => h.mode === 'idle'));
});

test('One bark winds up precisely the houses within earshot, including the boundary', () => {
  const edge = Math.sqrt(RANGE ** 2 - 1.6 ** 2);
  for (const [x, z, heard] of [
    [0, edge + 0.001, []],
    [0, edge - 0.001, ['bakery', 'kiosk']],
    [-1.6, RANGE, ['bakery']],
    [1.6, RANGE, ['kiosk']],
  ]) {
    const g = wokeUp();
    Object.assign(g.dog, { x, z });
    g.bark();
    const listeners = g.houses.filter((h) => h.mode === 'wind');
    assert.deepEqual(
      listeners.map((h) => h.id),
      heard,
    );
    for (const h of listeners) {
      assert.ok(h.dz < 0);
      assert.ok(Math.abs(Math.hypot(h.dx, h.dz) - 1) < 1e-8);
    }
  }
});

test('Canvas has a valid plate during wake, then two raised treads and a distinct first lift', async () => {
  const { bakerPose, bakeryFrame } = await import('../src/market.js');
  const plate = (g) => bakeryFrame(bakerPose(g));
  assert.equal(plate(new Harbour()), 3);
  const g = new Harbour('quay');
  const frames = [plate(g)];
  g.bark();
  for (let i = 0; i < 130; ++i) {
    g.tick();
    if (frames.at(-1) !== plate(g)) frames.push(plate(g));
  }
  assert.deepEqual(frames, [3, 5, 3, 5, 3, 6, 7, 8, 9, 10, 0]);
});

test('The paper reaches the baker, then the kiosk tips its awning and gives way before the retry hint', async () => {
  const { exchange } = await import('../src/market.js');
  const { streetLens } = await import('../src/direction.js');
  const g = wokeUp();
  advance(g, 42, 1);
  const view = () => streetLens(g, 844 / 390, 0, 0, 0, 0);
  const initial = view();
  g.bark();
  advance(g, 60);
  const [bakery, kiosk] = g.houses;
  assert.equal(kiosk.mode, 'bump');
  assert.equal(g.message, '');
  advance(g, 48);
  const catching = exchange(bakery);
  assert.ok(catching.flight > 0.6 && catching.hand > 0.9);
  assert.equal(exchange(kiosk).tip, 0);
  assert.ok(view().h < initial.h);
  advance(g, 29);
  assert.ok(exchange(kiosk).tip > 0.8);
  assert.ok(kiosk.z > bakery.z + 0.45);
  assert.equal(g.message, '');
  advance(g, 47);
  assert.ok(g.houses.every((h) => h.mode === 'idle'));
  assert.match(g.message, /по очереди/);
  assert.deepEqual(view(), initial);
});

test('Boot impact reaches the roof before the loose sign and settles to rest', async () => {
  const { landing } = await import('../src/motion.js');
  const g = new Harbour('quay');
  g.bark();
  advance(g, 116);
  const h = g.houses[0];
  assert.ok(landing(h) > 0);
  assert.ok(landing(h, 0.034) > 0);
  assert.equal(landing(h, 0.114), 0);
  advance(g, 6);
  assert.ok(landing(h, 0.114) > 0);
  advance(g, 36);
  assert.equal(landing(h, 0.114), 0);
});
