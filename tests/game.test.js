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
  advance(game, 105);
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
  advance(game, 70);
  assert.equal(game.phase, 'herd');
  assert.equal(game.events.filter((e) => e.type === 'land').length, 2);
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
  advance(game, 220);
  const marker = game.guide;
  assert.ok(marker);
  assert.equal(game.houses.filter((h) => Math.hypot(marker.x - h.x, marker.z - h.z) <= RANGE).length, 1);
  game.bark();
  assert.equal(game.guide, null);
});
