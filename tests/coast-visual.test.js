import test from 'node:test';
import assert from 'node:assert/strict';
import { Euler, Vector3 } from 'three';
import { Harbour } from '../src/game.js';
import { catPose, ledge, mayaPose, toyPose, sailPose, steps } from '../src/neighbours.js';
import { shoals } from '../src/reactions.js';
import { clearance, landingHint, lower, MARKET, roads, spits, upper } from '../src/shore.js';
import { passable } from '../src/port.js';
import { walkable, YARD } from '../src/town.js';
import { deck } from '../src/terrain.js';

function setup(phase = 'port') {
  const g = new Harbour('quay');
  g.enter(phase);
  g.time = 8;
  return g;
}

test('Both corners of the red sail clear the surface while turning, barking and ducking', () => {
  const g = setup();
  Object.assign(g.folk, { letter: 2, mark: 2 });
  for (const [x, z] of [[7.4, 0.51], [6.88, 0.71], ...upper, ...lower]) {
    for (let i = 0; i < 36; i++) {
      Object.assign(g.dog, { x, z, yaw: (i * Math.PI) / 18, gait: i });
      for (const since of [0, 0.16, 0.28, 0.435, 0.8, 4, 8]) {
        g.lastBark = g.time - since;
        const a = sailPose(g);
        const turn = new Euler(a.tilt, a.yaw, a.angle, 'YXZ');
        for (const [u, v] of [
          [0, 0],
          [0.654, 0],
          [0, 0.766],
        ]) {
          const corner = new Vector3(u, v, 0).multiplyScalar(a.k).applyEuler(turn).add(a);
          assert.ok(corner.y - deck(corner.x, corner.z) >= 0.0289, 'buried sail at ' + x + ', ' + z);
        }
      }
    }
  }
  // With the jaw above the ground the cloth must stay pinned exactly.
  const mouth = { x: 11.59, y: 0.753, z: 2.24 };
  const held = sailPose(g, mouth);
  for (const key of ['x', 'y', 'z']) assert.equal(held[key], mouth[key]);
});

test('The toy follows the hands in front of Maya during her reach, turn, run and cast', () => {
  const g = setup();
  Object.assign(g.folk, { letter: 1, slip: true, lostAt: 8 });
  for (let i = 0; i <= 415; i++) {
    g.time = 8 + i / 60;
    if (i === 362) Object.assign(g.folk, { letter: 5, mark: g.time });
    const p = mayaPose(g),
      toy = toyPose(g);
    assert.equal(toy.launch, 0);
    const along = (toy.x - p.x) * Math.sin(p.yaw) + (toy.z - p.z) * Math.cos(p.yaw);
    assert.ok(along > 0.25);
    assert.ok(Math.hypot(toy.x - p.grip.x, toy.y - p.grip.y, toy.z - p.grip.z) < 0.021);
  }
  g.time += 3;
  const toy = toyPose(g);
  assert.equal(toy.launch, 1);
  assert.ok(!passable(toy.x, toy.z, true));
});

test('Every shoal has room for a full jump in its own coordinate system', () => {
  for (const [bank, sites] of Object.entries(shoals)) {
    const west = bank === 'west';
    const paths = [...(west ? [] : roads), ...spits.filter((q) => !!q.west === west).map((q) => q.path)];
    for (const { x, z } of sites)
      for (let step = -25; step <= 25; step++) {
        const u = x + step * 0.05;
        assert.ok(!(west ? walkable : passable)(u, z, true), bank + ' ' + x + ',' + z);
        assert.ok(clearance(paths, u, z) > 1);
      }
  }
});

test('Aisle in front of the flour bags, kiosk and side gate stay separate', () => {
  assert.ok(!walkable(-17.11, 0.1, true));
  assert.ok(walkable(-17.11, 0.36, true));
  assert.ok(walkable(YARD, 0.03, true));
  assert.ok(walkable(-10.2, -1.64, true));
  assert.ok(!walkable(-7, -1.64, false));
  assert.ok(walkable(-7, -1.64, true));
});

test('Kitten steps aside in both market coordinate systems and the boots move up off the street', () => {
  for (const phase of ['walk', 'port']) {
    const g = setup(phase);
    Object.assign(g.dog, { x: ledge.x + (phase === 'walk' ? 0 : MARKET), z: -0.93 });
    const cat = catPose(g);
    assert.equal(cat.x, g.dog.x);
    assert.ok(cat.z > 0.34);
  }
  assert.ok(steps.shelf.y > steps.ground.y + 0.45);
  assert.ok(Math.hypot(steps.shelf.x - steps.ground.x, steps.shelf.z - steps.ground.z) < 1);
});

test('Beach hints lead along the next bend, yield at the landing and respect active cues', () => {
  const g = setup('walk');
  for (const [x, z, arrow] of [
    [-8.03, 7.41, '←'],
    [-11.1, 7.24, '←'],
    [-13.32, 6.44, '↑'],
    [-31.67, 7.35, '→'],
  ]) {
    Object.assign(g.dog, { x, z });
    assert.ok(landingHint(g)?.endsWith(arrow));
  }
  Object.assign(g.dog, { x: -27, z: 4.7 });
  assert.equal(landingHint(g), null);
  g.enter('port');
  for (const [x, z, arrow] of [
    [37.99, 26.06, '↑'],
    [45.29, 25.26, '↖︎'],
    [8.65, -18.4, '↙︎'],
  ]) {
    Object.assign(g.dog, { x, z });
    assert.ok(landingHint(g)?.endsWith(arrow), x + ',' + z + ': ' + landingHint(g));
  }
  g.port.toast = 1;
  assert.equal(landingHint(g), null);
});

test('Each landing has a clear path past its scenery, with no passage through the prop', () => {
  for (const q of spits) {
    const canWalk = q.west ? walkable : passable;
    assert.ok(!canWalk(q.prop[0], q.prop[1], true), q.name);
    for (let i = 1; i < q.path.length; i++) {
      const [x, z] = q.path[i - 1],
        [u, v] = q.path[i];
      for (let j = 0; j <= 32; j++)
        assert.ok(canWalk(x + ((u - x) * j) / 32, z + ((v - z) * j) / 32, true), q.name);
    }
  }
});

test('After the chicks return, a bark at the bird beach calls a fish on the seaward side', () => {
  const g = setup();
  g.port.finished[2] = g.port.finished[3] = true;
  g.port.chicks.forEach((c, i) => Object.assign(c, { found: true, follow: i }));
  Object.assign(g.dog, { x: 40.1, z: 27.64 });
  for (let i = 0; i < 99; i++) g.tick();
  g.bark();
  assert.equal(g.reaction?.kind, 'fish');
  assert.ok(g.reaction.z > g.dog.z + 2.5);
  assert.ok(!passable(g.reaction.x, g.reaction.z, true));
});
