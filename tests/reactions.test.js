import test from 'node:test';
import assert from 'node:assert/strict';
import { Harbour } from '../src/game.js';
import { fishLeap, gullFlight, sellerWave, chickHop, buoyLift, featherDrift } from '../src/reactions.js';

function at(phase, x, z) {
  const g = new Harbour('station');
  g.enter(phase);
  Object.assign(g.dog, { x, z });
  if (phase === 'reply') g.from = { x, z };
  g.tick();
  return g;
}

function advance(g, ticks) {
  for (let i = 0; i < ticks; i++) g.tick();
}

test('A courtyard gull startles, circles once and settles. Rapid barks do not reset its flight', () => {
  const g = at('call', -13.8, 2.55);
  const perch = gullFlight(g);
  g.bark();
  assert.equal(g.reaction.kind, 'gull');
  assert.deepEqual(gullFlight(g), perch);
  const first = g.reaction;
  advance(g, 50);
  assert.ok(gullFlight(g).y > perch.y + 1.41);
  assert.ok(gullFlight(g).flap);
  g.bark();
  assert.equal(g.reaction, first);
  advance(g, 67);
  assert.deepEqual(gullFlight(g), perch);
  advance(g, 84);
  g.bark();
  assert.notEqual(g.reaction, first);
  assert.deepEqual(
    g.events.map((e) => e.type),
    ['bark', 'bark', 'bark'],
  );
});

test('A splash stays at the pier when Buksir moves and follows the rising water', () => {
  const g = at('port', 8.4, 2.55);
  g.bark();
  assert.equal(g.port.range, 0);
  assert.equal(g.reaction.kind, 'fish');
  assert.equal(fishLeap(g), undefined);
  advance(g, 31);
  const p = fishLeap(g);
  assert.ok(p.air && p.y > p.surface + 1);
  g.dog.x += 2;
  g.water += 0.3;
  const higher = fishLeap(g);
  assert.equal(higher.x, p.x);
  assert.ok(higher.y > p.y + 0.15);
  advance(g, 31);
  const hit = fishLeap(g);
  assert.ok(!hit.air && hit.splashX > p.x && hit.drops.some((d) => d.y > 0));
  advance(g, 30);
  assert.equal(fishLeap(g), undefined);
});

test('A neutral bark gets one nearby answer without taking a job or starting a sound cue', () => {
  for (const [x, z, kind, pose] of [
    [16.65, 2.67, 'seller', sellerWave],
    [38.9, 21.46, 'chicks', (g) => chickHop(g, g.port.chicks[1], 1)],
    [27.55, 2.13, 'buoys', (g) => buoyLift(g, 2)],
    [16.39, -14.65, 'feather', featherDrift],
  ]) {
    const g = at('port', x, z);
    g.events.length = 0;
    g.bark();
    assert.equal(g.reaction.kind, kind);
    assert.deepEqual(g.events, [{ type: 'bark', x, z, range: 0 }]);
    advance(g, 32);
    assert.ok(pose(g));
    assert.deepEqual(g.port.finished, [false, false, false, false]);
    if (kind === 'chicks') assert.equal(chickHop(g, g.port.chicks[0], 0), 0);
    advance(g, 83);
    assert.ok(!pose(g));
  }
});

test('No ambient performance during either pair of knocks, a call for help, a photo, or a cut', () => {
  for (const [phase, x, z] of [
    ['call', -5.3, 3.9],
    ['call', -13.8, 0.36],
    ['call', -27, 1.76],
    ['port', 17, 19.55],
    ['port', 38, -14.46],
    ['port', 36, 22.6],
    ['port', 22, 0.92],
    ['call', -1.65, 2.55],
    ['threshold', -27, 2.55],
    ['reply', -27, 2.55],
    ['homeward', 5.2, 0.42],
  ]) {
    const g = at(phase, x, z);
    g.bark();
    assert.equal(g.reaction, undefined, phase + ' at ' + x + ', ' + z);
  }
  const g = at('call', -7.3, 3.65);
  g.bark();
  advance(g, 18);
  assert.ok(fishLeap(g));
  g.dog.x = -5.74;
  g.tick();
  assert.notEqual(g.bakery.start, null);
  assert.equal(fishLeap(g), undefined);
});
