import { MARKET, eastern } from '../src/shore.js';
import test from 'node:test';
import assert from 'node:assert/strict';
import { Harbour, DT } from '../src/game.js';
import { FLASH, MARK, STATION, YARD, travelX, openLane, walkable, portrait, district } from '../src/town.js';

function run(g, steps, x = 0, z = 0) {
  for (let i = 0; i < steps; i++) {
    const prev = { ...g.dog };
    const oldOrigin = eastern(g) ? MARKET : 0;
    g.tick(x, z);
    if (!g.trail) {
      assert.ok(walkable(g.dog.x - (eastern(g) ? MARKET : 0), g.dog.z, openLane(g)), JSON.stringify(g.dog));
      assert.ok(
        Math.hypot(g.dog.x - prev.x + oldOrigin - (eastern(g) ? MARKET : 0), g.dog.z - prev.z) < 0.2,
        'No teleport',
      );
    }
  }
}

function startBooth() {
  const g = new Harbour('station');
  run(g, 167, 1);
  assert.equal(district(g), 'Двор за булочной');
  run(g, 26, 0, -1);
  run(g, 10);
  g.bark();
  assert.equal(g.timer, 0);
  assert.equal(g.photo, null);
  return g;
}

test('A direct run from the station reaches the baker. Detours are optional', () => {
  const g = new Harbour('station');
  assert.equal(g.dog.x, STATION);
  assert.equal(travelX(g), STATION);
  run(g, 299, 1);
  assert.equal(travelX(g), 0);
  assert.equal(district(g), 'Рыночная площадь');
  assert.match(g.message, /пекаря/);
  g.bark();
  run(g, 101);
  assert.equal(g.phase, 'herd');
  assert.equal(g.photo, null);
});

test('A bark on the rug opens the old print without calling the baker. A second tap dismisses it', () => {
  const g = new Harbour('station');
  g.bark();
  run(g, 450);
  assert.equal(g.phase, 'call');
  assert.equal(g.card.type, 'memory');
  g.bark();
  assert.equal(g.card, null);
  assert.match(g.message, /пекарю/);
  run(g, 50, 1);
  assert.ok(g.dog.x > STATION + 3);
});

test('Rails block water and the bakery opens the high path in both directions', () => {
  const g = new Harbour('station');
  run(g, 50, 0, -1);
  run(g, 200, 1);
  assert.ok(g.dog.x < -22.04);
  run(g, 28, 0, 1);
  run(g, 153, 1);
  assert.ok(g.dog.x > YARD + 3 && g.dog.x < -9);
  run(g, 54, 0, -1);
  run(g, 67, 1);
  assert.ok(g.dog.x < -8.62 && g.dog.z < -0.83);
  assert.equal(openLane(g), false);
  run(g, 53, 0, 1);
  run(g, 67, 1);
  g.bark();
  run(g, 92);
  g.bark();
  run(g, 153);
  assert.equal(openLane(g), true);
  run(g, 28, -1);
  run(g, 53, 0, -1);
  run(g, 53, -1);
  assert.ok(g.dog.x < -8.9);
  run(g, 53, 1);
  assert.ok(g.dog.x > -5.81);
});

test('The three mechanical ticks lead to one shutter event and a frozen memory', () => {
  const g = startBooth();
  run(g, 26, 0, 1);
  run(g, Math.floor(FLASH / DT) - 26);
  assert.equal(g.photo, null);
  const lens = portrait(g);
  run(g, 1);
  assert.equal(g.timer, null);
  assert.equal(g.card.type, 'print');
  assert.ok(Math.abs(g.photo.z - MARK) < 0.25);
  assert.deepEqual(g.photo, { ...lens, time: FLASH });
  assert.equal(g.photo.seagull, true);
  assert.equal(g.events.filter((e) => e.type === 'click').length, 3);
  assert.equal(g.events.filter((e) => e.type === 'shutter').length, 1);
  const frozen = { ...g.photo };
  run(g, 60);
  g.bark();
  run(g, 167, -1);
  g.bark();
  assert.equal(g.delivered, true);
  assert.equal(g.card.type, 'memory');
  assert.deepEqual(g.photo, frozen);
  assert.equal(g.phase, 'call');
});

test('Barking before exposure changes the pose and scares off the gull. A retake replaces the print only on flash', () => {
  const g = startBooth();
  run(g, 209);
  g.bark();
  run(g, 14);
  assert.equal(g.photo.bark, true);
  assert.equal(g.photo.seagull, false);
  const before = g.photo;
  run(g, 24);
  g.bark();
  run(g, 12);
  g.bark();
  assert.equal(g.timer, 0);
  assert.equal(g.photo, before);
  run(g, 240, 1);
  assert.notEqual(g.photo, before);
  assert.equal(g.photo.bark, false);
  assert.ok(g.photo.x > 2, 'A miss is a valid picture');
  assert.equal(g.photo.seagull, true);
});

test('Flour clings to the paws for a few steps then fades away', () => {
  const g = new Harbour('station');
  run(g, 120, 1);
  run(g, 25, 0, -1);
  run(g, 21, 1);
  assert.ok(g.tracks.some((mark) => mark.white));
  run(g, 124, 1);
  assert.equal(g.flour, 0);
  run(g, 216);
  assert.equal(g.tracks.length, 0);
});

test('Both walks, photography and the original crossing can be played in a single session', () => {
  const g = startBooth();
  run(g, 26, 0, 1);
  run(g, 222);
  const print = g.photo;
  g.bark();
  run(g, 132, 1);
  g.bark();
  run(g, 105);
  g.bark();
  run(g, 106);
  run(g, 60, 1);
  g.bark();
  run(g, 400);
  assert.equal(g.phase, 'signal');
  g.bringBath();
  run(g, 85);
  assert.equal(g.phase, 'bath');
  run(g, 18, -1);
  g.bark();
  run(g, 12);
  g.bark();
  run(g, 470);
  assert.equal(g.phase, 'lookout');
  for (let i = 0; i < 420; i++) g.tick();
  assert.equal(g.phase, 'homeward');
  run(g, 340, -1);
  g.bark();
  assert.equal(g.phase, 'reply');
  for (let i = 0; i < 216; i++) g.tick();
  for (let i = 0; i < 685; i++) g.tick(0, -1);
  assert.equal(g.phase, 'win');
  assert.ok(g.houses.every((h) => h.mode === 'safe'));
  g.stroll();
  g.bark();
  assert.equal(g.phase, 'walk');
  assert.equal(g.card.type, 'memory');
  assert.equal(g.photo, print);
  assert.equal(g.delivered, true);
  run(g, 63);
  g.bark();
  run(g, 300, 1);
  assert.equal(g.phase, 'walk');
  assert.equal(new Harbour('station').photo, null);
});

test('Route hints recede while running and return at rest. The photo countdown stays visible.', async () => {
  const { guidance } = await import('../src/guidance.js');
  const guide = guidance(),
    g = new Harbour('station');
  Object.assign(g, { time: 5, age: 5 });
  Object.assign(g.dog, { x: -20, z: 2.41, speed: 1 });
  assert.ok(g.message);
  assert.equal(guide(g), '');
  g.dog.speed = 0;
  g.time += 1.2;
  assert.equal(guide(g), g.message);
  g.dog.speed = 1;
  g.timer = 1;
  assert.equal(guide(g), g.message);
  assert.ok(guide(g));
});
